import { DiagramData, PartRuntimeState, PinElectricalState } from '../types/simulator';

// Union-Find graph solver for electrical nets across wires, resistors, breadboard rows/rails,
// closed pushbuttons, and slide switches.

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(ra, rb);
    }
  }
}

export interface CircuitNetInfo {
  uf: UnionFind;
  // For each root net, list of Arduino Uno pin IDs connected to it
  netToUnoPins: Map<string, string[]>;
  // Helper: find Uno pins connected to a given partId:pinId
  getUnoPinsFor: (partId: string, pinId: string) => string[];
  // Helper: check if node A and node B share the same net
  areConnected: (a: string, b: string) => boolean;
}

export function buildCircuitNets(
  diagram: DiagramData,
  partStates: Record<string, PartRuntimeState>
): CircuitNetInfo {
  const uf = new UnionFind();

  // Internal connections for breadboard, resistors, buttons, and switches
  for (const part of diagram.parts) {
    if (part.type === 'resistor') {
      // Conductive for logical signal tracing
      uf.union(`${part.id}:1`, `${part.id}:2`);
    } else if (part.type === 'breadboard') {
      // Top power rails
      for (let i = 1; i < 10; i++) {
        uf.union(`${part.id}:TP${i}`, `${part.id}:TP${i + 1}`);
        uf.union(`${part.id}:TN${i}`, `${part.id}:TN${i + 1}`);
        uf.union(`${part.id}:BP${i}`, `${part.id}:BP${i + 1}`);
        uf.union(`${part.id}:BN${i}`, `${part.id}:BN${i + 1}`);
      }
      // Columns A-E and F-J
      for (let col = 1; col <= 10; col++) {
        for (const r of ['B', 'C', 'D', 'E']) {
          uf.union(`${part.id}:${col}A`, `${part.id}:${col}${r}`);
        }
        for (const r of ['G', 'H', 'I', 'J']) {
          uf.union(`${part.id}:${col}F`, `${part.id}:${col}${r}`);
        }
      }
    } else if (part.type === 'pushbutton') {
      // Side pairs are always internally shorted
      uf.union(`${part.id}:1.l`, `${part.id}:1.r`);
      uf.union(`${part.id}:2.l`, `${part.id}:2.r`);
      if (partStates[part.id]?.pressed) {
        uf.union(`${part.id}:1.l`, `${part.id}:2.l`);
      }
    } else if (part.type === 'slide-switch') {
      const on = Boolean(partStates[part.id]?.switchOn);
      if (on) {
        uf.union(`${part.id}:2`, `${part.id}:3`);
      } else {
        uf.union(`${part.id}:2`, `${part.id}:1`);
      }
    } else if (part.type === 'seven-seg') {
      uf.union(`${part.id}:COM.1`, `${part.id}:COM.2`);
    } else if (part.type === 'arduino-uno') {
      // All GND pins share ground
      uf.union(`${part.id}:GND.1`, `${part.id}:GND.2`);
      uf.union(`${part.id}:GND.2`, `${part.id}:GND.3`);
      // A4/A5 duplicated headers
      uf.union(`${part.id}:A4`, `${part.id}:A4.2`);
      uf.union(`${part.id}:A5`, `${part.id}:A5.2`);
    }
  }

  // User wires
  for (const wire of diagram.connections) {
    uf.union(wire.from, wire.to);
  }

  const netToUnoPins = new Map<string, string[]>();
  const unoPart = diagram.parts.find((p) => p.type === 'arduino-uno');
  if (unoPart) {
    const unoPinIds = [
      '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
      'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A4.2', 'A5.2',
      '5V', '3.3V', 'VIN', 'GND.1', 'GND.2', 'GND.3', 'AREF', 'IOREF', 'RESET',
    ];
    for (const pid of unoPinIds) {
      const root = uf.find(`${unoPart.id}:${pid}`);
      if (!netToUnoPins.has(root)) netToUnoPins.set(root, []);
      netToUnoPins.get(root)!.push(pid);
    }
  }

  return {
    uf,
    netToUnoPins,
    getUnoPinsFor(partId: string, pinId: string): string[] {
      const root = uf.find(`${partId}:${pinId}`);
      return netToUnoPins.get(root) || [];
    },
    areConnected(a: string, b: string): boolean {
      return uf.find(a) === uf.find(b);
    },
  };
}

export function normalizeUnoPinId(pin: number | string): string {
  const s = String(pin).trim().toUpperCase();
  if (s === 'LED_BUILTIN') return '13';
  if (s.startsWith('A') && /^A[0-5]$/.test(s)) return s;
  const num = parseInt(s, 10);
  if (!Number.isNaN(num)) {
    if (num >= 14 && num <= 19) return `A${num - 14}`;
    return String(num);
  }
  return s;
}

export function getPinPwmFraction(pinState: PinElectricalState | undefined): number {
  if (!pinState) return 0;
  if (pinState.mode === 'OUTPUT') {
    if (pinState.pwm > 0) return Math.min(1, pinState.pwm / 255);
    return pinState.digital ? 1 : 0;
  }
  return 0;
}

export function isGroundPinList(unoPins: string[]): boolean {
  return unoPins.some((p) => p.startsWith('GND'));
}

export function isPowerPinList(unoPins: string[]): boolean {
  return unoPins.some((p) => p === '5V' || p === '3.3V' || p === 'VIN');
}

// Compute live brightness / motor speed / 7-seg / LED state from Uno pin voltages & nets
export function solveOutputStates(
  diagram: DiagramData,
  pins: Record<string, PinElectricalState>,
  partStates: Record<string, PartRuntimeState>,
  servoAnglesByPin: Record<string, number>,
  buzzerFreqByPin: Record<string, number>,
  lcdText: [string, string],
  lcdBacklight: boolean,
  active: boolean
): Record<string, PartRuntimeState> {
  const next: Record<string, PartRuntimeState> = {};
  for (const p of diagram.parts) {
    next[p.id] = { ...(partStates[p.id] || {}) };
  }

  if (!active) {
    for (const p of diagram.parts) {
      if (p.type === 'led') next[p.id].brightness = 0;
      if (p.type === 'rgb-led') next[p.id].rgb = [0, 0, 0];
      if (p.type === 'buzzer') next[p.id].toneFreq = 0;
      if (p.type === 'dc-motor') next[p.id].speed = 0;
      if (p.type === 'seven-seg') next[p.id].segments = {};
      if (p.type === 'lcd1602') {
        next[p.id].lcdLines = ['', ''];
        next[p.id].lcdBacklight = false;
      }
    }
    return next;
  }

  const nets = buildCircuitNets(diagram, partStates);

  const readSignal = (partId: string, pinId: string): number => {
    const unoPins = nets.getUnoPinsFor(partId, pinId);
    if (unoPins.some((p) => p === '5V' || p === 'VIN')) return 1;
    if (unoPins.some((p) => p === '3.3V')) return 0.66;
    let maxVal = 0;
    for (const pid of unoPins) {
      if (pid.startsWith('GND')) continue;
      const baseId = pid.replace('.2', '');
      const st = pins[baseId];
      if (st) {
        maxVal = Math.max(maxVal, getPinPwmFraction(st));
      }
    }
    return maxVal;
  };

  const hasGround = (partId: string, pinId: string): boolean => {
    const unoPins = nets.getUnoPinsFor(partId, pinId);
    if (isGroundPinList(unoPins)) return true;
    // Allow driving LED cathode low via digital pin OUTPUT LOW
    return unoPins.some((p) => {
      const st = pins[p.replace('.2', '')];
      return st && st.mode === 'OUTPUT' && st.digital === 0 && st.pwm === 0;
    });
  };

  for (const p of diagram.parts) {
    if (p.type === 'led') {
      const a = readSignal(p.id, 'A');
      const gnd = hasGround(p.id, 'C');
      next[p.id].brightness = gnd ? a : 0;
    } else if (p.type === 'rgb-led') {
      const gnd = hasGround(p.id, 'COM');
      if (gnd) {
        next[p.id].rgb = [readSignal(p.id, 'R'), readSignal(p.id, 'G'), readSignal(p.id, 'B')];
      } else {
        next[p.id].rgb = [0, 0, 0];
      }
    } else if (p.type === 'buzzer') {
      const sigPins = nets.getUnoPinsFor(p.id, '1');
      const gnd = hasGround(p.id, '2');
      let freq = 0;
      if (gnd) {
        for (const sp of sigPins) {
          const base = sp.replace('.2', '');
          if (buzzerFreqByPin[base] && buzzerFreqByPin[base] > 0) {
            freq = buzzerFreqByPin[base];
            break;
          }
        }
        // Fallback: if driven HIGH via plain digitalWrite
        if (freq === 0 && readSignal(p.id, '1') > 0.5) {
          freq = 900;
        }
      }
      next[p.id].toneFreq = freq;
    } else if (p.type === 'servo') {
      const sigPins = nets.getUnoPinsFor(p.id, 'PWM');
      let targetAngle = next[p.id].angle ?? 90;
      for (const sp of sigPins) {
        const base = sp.replace('.2', '');
        if (typeof servoAnglesByPin[base] === 'number') {
          targetAngle = servoAnglesByPin[base];
          break;
        }
      }
      next[p.id].angle = targetAngle;
    } else if (p.type === 'dc-motor') {
      const fwd = readSignal(p.id, '1');
      const gnd = hasGround(p.id, '2');
      next[p.id].speed = gnd ? fwd : 0;
    } else if (p.type === 'seven-seg') {
      const comGnd = hasGround(p.id, 'COM.1') || hasGround(p.id, 'COM.2');
      const segs: Record<string, boolean> = {};
      for (const s of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP']) {
        segs[s] = comGnd && readSignal(p.id, s) > 0.3;
      }
      next[p.id].segments = segs;
    } else if (p.type === 'lcd1602') {
      const powered = isPowerPinList(nets.getUnoPinsFor(p.id, 'VCC'));
      const gnd = isGroundPinList(nets.getUnoPinsFor(p.id, 'GND'));
      if (powered && gnd) {
        next[p.id].lcdLines = lcdText;
        next[p.id].lcdBacklight = lcdBacklight;
      } else {
        next[p.id].lcdLines = ['', ''];
        next[p.id].lcdBacklight = false;
      }
    }
  }

  return next;
}
