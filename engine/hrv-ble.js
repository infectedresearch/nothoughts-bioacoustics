/**
 * Closed-Loop Acoustic Stimulation (CLAS) — Web Bluetooth HRV Module
 * Connects 100% client-side (zero server PHI) to standard BLE Heart Rate monitors
 * (Service 0x180D / Char 0x2A37: Polar H10, Garmin HRM-Pro, Wahoo TICKR, etc.)
 * Extracts raw R-R intervals (1/1024s resolution), computes rolling vagal RMSSD (ms),
 * and adaptively tunes the baroreflex resonance frequency (0.085 – 0.115 Hz).
 * Includes a physiological simulator so labs/users can test closed-loop tracking without hardware.
 */

export function createHrvController(onUpdate) {
  let device = null;
  let char = null;
  let simTimer = 0;
  let connected = false;
  let simulated = false;

  // Rolling buffer of recent valid R-R intervals (ms)
  const rrWindow = [];
  const MAX_RR = 45; // ~35-45 seconds of heartbeats

  // Adaptive resonance frequency optimizer (0.085 .. 0.115 Hz, starts at 0.100 Hz = 6.0 bpm)
  let resonanceHz = 0.100;
  let bestHz = 0.100;
  let bestRmssd = 0;
  let probeDir = 1;
  let lastHr = null;
  let lastRmssd = null;
  let simPhase = 0;

  function pushRR(rrMs) {
    // Reject ectopic / artifactual intervals outside physiological resting bounds
    if (rrMs < 350 || rrMs > 1600) return;
    if (rrWindow.length > 0) {
      const prev = rrWindow[rrWindow.length - 1];
      if (Math.abs(rrMs - prev) > prev * 0.32) return;
    }
    rrWindow.push(rrMs);
    if (rrWindow.length > MAX_RR) rrWindow.shift();

    if (rrWindow.length >= 6) {
      let sumSq = 0;
      for (let i = 1; i < rrWindow.length; i++) {
        const d = rrWindow[i] - rrWindow[i - 1];
        sumSq += d * d;
      }
      lastRmssd = Math.sqrt(sumSq / (rrWindow.length - 1));

      // Gentle hill-climbing toward individual peak vagal RMSSD (Lehrer & Vaschillo)
      if (rrWindow.length >= 16) {
        if (lastRmssd > bestRmssd) {
          bestRmssd = lastRmssd;
          bestHz = resonanceHz;
        } else if (lastRmssd < bestRmssd * 0.96) {
          probeDir *= -1;
        }
        resonanceHz = Math.max(0.085, Math.min(0.115, resonanceHz + probeDir * 0.00045));
      }
    }
  }

  function parseHeartRateMeasurement(dataView) {
    const flags = dataView.getUint8(0);
    const hr16 = (flags & 0x01) !== 0;
    const eePresent = (flags & 0x08) !== 0;
    const rrPresent = (flags & 0x10) !== 0;

    let offset = 1;
    lastHr = hr16 ? dataView.getUint16(offset, true) : dataView.getUint8(offset);
    offset += hr16 ? 2 : 1;
    if (eePresent) offset += 2;

    if (rrPresent) {
      while (offset + 1 < dataView.byteLength) {
        const raw = dataView.getUint16(offset, true);
        offset += 2;
        pushRR((raw / 1024) * 1000);
      }
    } else if (lastHr > 35 && lastHr < 180) {
      // Fallback if strap omits RR field
      pushRR(60000 / lastHr);
    }

    emit();
  }

  function emit(statusMsg) {
    onUpdate?.({
      connected,
      simulated,
      hr: lastHr ? Math.round(lastHr) : null,
      rmssd: lastRmssd != null ? Number(lastRmssd.toFixed(1)) : null,
      resonanceHz: Number(resonanceHz.toFixed(4)),
      breathsPerMin: Number((resonanceHz * 60).toFixed(2)),
      bestHz: Number(bestHz.toFixed(4)),
      samples: rrWindow.length,
      status: statusMsg || (connected ? (simulated ? 'Simulated Polar H10 active' : `Live BLE: ${device?.name || 'HR Sensor'}`) : 'Idle'),
    });
  }

  function resetStats() {
    rrWindow.length = 0;
    lastHr = null;
    lastRmssd = null;
    bestRmssd = 0;
    resonanceHz = 0.100;
    bestHz = 0.100;
  }

  return {
    get isSupported() { return typeof navigator !== 'undefined' && !!navigator.bluetooth; },
    get isConnected() { return connected; },
    get resonanceHz() { return resonanceHz; },
    get snapshot() {
      return {
        connected,
        simulated,
        hr: lastHr ? Math.round(lastHr) : null,
        rmssd: lastRmssd != null ? Number(lastRmssd.toFixed(1)) : null,
        resonanceHz: Number(resonanceHz.toFixed(4)),
      };
    },

    async connectBle() {
      this.disconnect();
      if (!navigator.bluetooth) {
        emit('Web Bluetooth requires Chrome or Edge');
        return false;
      }
      try {
        emit('Scanning for BLE Heart Rate sensor...');
        device = await navigator.bluetooth.requestDevice({
          filters: [{ services: [0x180d] }],
        });
        device.addEventListener('gattserverdisconnected', () => this.disconnect());
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService(0x180d);
        char = await service.getCharacteristic(0x2a37);
        char.addEventListener('characteristicvaluechanged', e => parseHeartRateMeasurement(e.target.value));
        await char.startNotifications();
        connected = true;
        simulated = false;
        resetStats();
        emit();
        return true;
      } catch (err) {
        emit(err?.name === 'NotFoundError' ? 'Sensor selection cancelled' : 'BLE connection unavailable');
        return false;
      }
    },

    startSimulation() {
      this.disconnect();
      connected = true;
      simulated = true;
      resetStats();
      simPhase = 0;
      emit();

      // Synthesizes realistic Respiratory Sinus Arrhythmia (RSA) peaking near 0.094 Hz (5.6 bpm)
      const step = () => {
        if (!connected || !simulated) return;
        const distFromPersonal = Math.abs(resonanceHz - 0.094);
        const rsaAmpMs = Math.max(22, 78 - distFromPersonal * 1800);
        simPhase += 0.58;
        const rr = 960 + Math.sin(simPhase) * rsaAmpMs + (Math.random() - 0.5) * 14;
        lastHr = 60000 / rr;
        pushRR(rr);
        emit();
        simTimer = setTimeout(step, Math.max(600, Math.min(1250, rr)));
      };
      step();
    },

    disconnect() {
      clearTimeout(simTimer);
      if (char) {
        try { char.stopNotifications(); } catch {}
        char = null;
      }
      if (device?.gatt?.connected) {
        try { device.gatt.disconnect(); } catch {}
      }
      device = null;
      connected = false;
      simulated = false;
      emit('Disconnected');
    },
  };
}
