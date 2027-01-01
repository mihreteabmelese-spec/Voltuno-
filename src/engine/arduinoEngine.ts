import {
  DiagramData,
  PartRuntimeState,
  PinElectricalState,
  PlotterSample,
  SerialEntry,
  SimulationSnapshot,
  UnoLedState,
} from '../types/simulator';
import { buzzerAudio } from './audioEngine';
import { buildCircuitNets, normalizeUnoPinId, solveOutputStates } from './circuitSolver';

// Cooperative Arduino C++ sketch transpiler & runtime engine.
// Supports setup(), loop(), pinMode, digitalWrite/Read, analogWrite/Read, delay/delayMicroseconds,
// millis/micros, tone/noTone, pulseIn, map/constrain/math, Serial.*, Servo, LiquidCrystal_I2C, DHT, Keypad.

const ALL_UNO_PINS = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
  'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
];

function createDefaultPins(): Record<string, PinElectricalState> {
  const map: Record<string, PinElectricalState> = {};
  for (const p of ALL_UNO_PINS) {
    map[p] = { mode: 'INPUT', digital: 0, pwm: 0, analog: 0 };
  }
  return map;
}

export interface EngineCallbacks {
  onSnapshot: (snap: SimulationSnapshot) => void;
  onSerial: (entry: SerialEntry) => void;
  onPlot: (sample: PlotterSample) => void;
}

function stripCommentsKeepStrings(src: string): string {
  return src.replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match, str) => (str ? str : match.includes('\n') ? '\n' : ' ')
  );
}

// Convert Arduino C++ subset into async JavaScript executed with injected runtime API
function transpileArduinoToJS(rawCode: string): string {
  let code = stripCommentsKeepStrings(rawCode);

  // Remove preprocessor includes & pragmas
  code = code.replace(/^\s*#include[^\n]*$/gm, '');
  // Convert #define NAME value
  code = code.replace(
    /^\s*#define\s+([A-Za-z_][A-Za-z0-9_]*)\s+([^\n]+)$/gm,
    'const $1 = $2;'
  );

  // Convert class instantiations: Servo arm; / LiquidCrystal_I2C lcd(0x27,16,2); / DHT dht(2, DHT22);
  code = code.replace(
    /\bServo\s+([A-Za-z_][A-Za-z0-9_]*)\s*;/g,
    'let $1 = __createServo();'
  );
  code = code.replace(
    /\bLiquidCrystal_I2C\s+([A-Za-z_][A-Za-z0-9_]*)\s*\([^)]*\)\s*;/g,
    'let $1 = __createLCD();'
  );
  code = code.replace(
    /\bDHT\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*;/g,
    'let $1 = __createDHT($2);'
  );
  code = code.replace(
    /\bKeypad\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*Keypad\s*\([^)]*\)\s*;/g,
    'let $1 = __createKeypad();'
  );

  // Handle brace array initializers: int pins[] = {2, 3, 4}; -> let pins = [2, 3, 4];
  code = code.replace(
    /(?:const\s+|static\s+)?(?:unsigned\s+|signed\s+)?(?:int|long|short|float|double|bool|boolean|char|byte|word|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\[\s*\d*\s*\]\s*=\s*\{([^}]*)\}\s*;/g,
    'let $1 = [$2];'
  );

  // Protect strings while transforming C++ syntax
  const strings: string[] = [];
  code = code.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (m) => {
    const idx = strings.length;
    strings.push(m);
    return `__STR_${idx}__`;
  });

  // Transform function definitions: void setup() { / int readDist(int pin) {
  code = code.replace(
    /\b(?:unsigned\s+|signed\s+)?(?:void|int|long|short|float|double|bool|boolean|char|byte|word|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/g,
    (_m, name, params) => {
      const cleanParams = params
        .split(',')
        .map((p: string) => {
          const trimmed = p.trim();
          if (!trimmed || trimmed === 'void') return '';
          const parts = trimmed.replace(/\[\s*\]/g, '').trim().split(/\s+/);
          return parts[parts.length - 1];
        })
        .filter(Boolean)
        .join(', ');
      return `async function ${name}(${cleanParams}) {`;
    }
  );

  // Transform C++ type declarations inside statements & for-loops
  const typePrefix =
    '(?:(?:const|static)\\s+)?(?:(?:unsigned|signed)\\s+)?(?:int|long|short|float|double|bool|boolean|char|byte|word|String|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t)';
  code = code.replace(
    new RegExp(`\\b${typePrefix}\\s+([A-Za-z_][A-Za-z0-9_]*)\\s*(?=([=,;\\)]))`, 'g'),
    (_m, name, follow) => {
      // keep `const` only when assigned with = and not mutated; using `let` avoids loop const errors
      if (follow === ',' || follow === ';') return `let ${name}`;
      return `let ${name}`;
    }
  );

  // Handle C-style casts like (int)x or (float)x or (long)x
  code = code.replace(
    /\(\s*(?:int|long|float|double|byte|char|unsigned\s+long|uint8_t|uint16_t)\s*\)\s*/g,
    ''
  );

  // Make delay / delayMicroseconds / pulseIn awaitable
  code = code.replace(/\bdelay\s*\(/g, 'await __delay(');
  code = code.replace(/\bdelayMicroseconds\s*\(/g, 'await __delayMicros(');
  code = code.replace(/\bpulseIn\s*\(/g, 'await __pulseIn(');

  // Inject cooperative cancellation guard inside loops so tight while/for loops never hang
  code = code.replace(/\b(while\s*\([^)]*\)\s*\{)/g, '$1 await __tick();');
  code = code.replace(/\b(for\s*\([^;]*;[^;]*;[^)]*\)\s*\{)/g, '$1 await __tick();');

  // Restore string literals
  code = code.replace(/__STR_(\d+)__/g, (_m, i) => strings[Number(i)]);

  return `${code}
if (typeof setup === 'function') {
  await setup();
}
while (await __shouldContinue()) {
  if (typeof loop === 'function') {
    await loop();
  }
  await __yieldLoop();
}
`;
}

function validateArduinoSyntax(rawCode: string): { line: number; message: string } | null {
  const lines = rawCode.split('\n');
  let braceDepth = 0;
  let lastOpenBraceLine = 1;
  let parenDepth = 0;
  let lastOpenParenLine = 1;
  let inBlockComment = false;

  const typos: Array<{ pattern: RegExp; hint: string }> = [
    { pattern: /\bdigialWrite\b|\bdigitalwrite\b/, hint: 'Did you mean digitalWrite(pin, HIGH/LOW)? (case-sensitive)' },
    { pattern: /\bdigialRead\b|\bdigitalread\b/, hint: 'Did you mean digitalRead(pin)? (case-sensitive)' },
    { pattern: /\bpinmode\b|\bPinMode\b/, hint: 'Did you mean pinMode(pin, OUTPUT/INPUT)? (case-sensitive)' },
    { pattern: /\banalogwrite\b|\bAnalogWrite\b/, hint: 'Did you mean analogWrite(pin, 0..255)? (case-sensitive)' },
    { pattern: /\banalogread\b|\bAnalogRead\b/, hint: 'Did you mean analogRead(A0)? (case-sensitive)' },
    { pattern: /\bserial\.(begin|print|println|read|available)\b/, hint: 'Capitalize Serial (e.g., Serial.println(...)).' },
    { pattern: /\bdelat\s*\(|\bdealy\s*\(/, hint: 'Did you mean delay(ms)?' },
  ];

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    let clean = lines[i];

    // Strip block comments cleanly while tracking multi-line comments
    let stripped = '';
    for (let c = 0; c < clean.length; c++) {
      if (inBlockComment) {
        if (clean[c] === '*' && clean[c + 1] === '/') {
          inBlockComment = false;
          c++;
        }
        continue;
      }
      if (clean[c] === '/' && clean[c + 1] === '/') break;
      if (clean[c] === '/' && clean[c + 1] === '*') {
        inBlockComment = true;
        c++;
        continue;
      }
      stripped += clean[c];
    }

    // Remove string/char literals before structural checks
    const noStrings = stripped.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
    const trimmed = noStrings.trim();

    if (!trimmed || trimmed.startsWith('#')) continue;

    for (const t of typos) {
      if (t.pattern.test(noStrings)) {
        return { line: lineNum, message: `Line ${lineNum}: ${t.hint}` };
      }
    }

    // Check balanced braces/parens
    for (const ch of noStrings) {
      if (ch === '{') {
        braceDepth++;
        lastOpenBraceLine = lineNum;
      } else if (ch === '}') {
        braceDepth--;
        if (braceDepth < 0) {
          return { line: lineNum, message: `Line ${lineNum}: Extra closing brace "}" without a matching "{".` };
        }
      } else if (ch === '(') {
        parenDepth++;
        lastOpenParenLine = lineNum;
      } else if (ch === ')') {
        parenDepth--;
        if (parenDepth < 0) {
          return { line: lineNum, message: `Line ${lineNum}: Extra closing parenthesis ")" without a matching "(".` };
        }
      }
    }

    // Detect missing semicolon on common Arduino statement lines
    if (
      !trimmed.endsWith(';') &&
      !trimmed.endsWith('{') &&
      !trimmed.endsWith('}') &&
      !trimmed.endsWith(',') &&
      !trimmed.endsWith(':') &&
      !trimmed.startsWith('if') &&
      !trimmed.startsWith('else') &&
      !trimmed.startsWith('for') &&
      !trimmed.startsWith('while') &&
      !trimmed.startsWith('switch') &&
      !trimmed.startsWith('case') &&
      !trimmed.startsWith('default') &&
      !/^(?:void|int|long|float|double|bool|char|byte|String)\s+[A-Za-z_]\w*\s*\(/.test(trimmed)
    ) {
      if (
        /^(?:pinMode|digitalWrite|analogWrite|delay|delayMicroseconds|tone|noTone|Serial\.[A-Za-z]+|[A-Za-z_]\w*\.(?:attach|write|begin|init|clear|setCursor|print|println))\s*\(.*\)$/.test(
          trimmed
        ) ||
        /^(?:const\s+)?(?:int|long|float|double|bool|char|byte|String)\s+[A-Za-z_]\w*\s*=/.test(trimmed) ||
        /^[A-Za-z_]\w*\s*(?:\+\+|--|[+\-*/]?=\s*.+)$/.test(trimmed)
      ) {
        return { line: lineNum, message: `Line ${lineNum}: Missing semicolon ";" at end of statement.` };
      }
    }
  }

  if (parenDepth > 0) {
    return { line: lastOpenParenLine, message: `Line ${lastOpenParenLine}: Unclosed parenthesis "(". Add a matching ")".` };
  }
  if (braceDepth > 0) {
    return { line: lastOpenBraceLine, message: `Line ${lastOpenBraceLine}: Unclosed curly brace "{". Add a matching "}".` };
  }

  if (!/\bvoid\s+setup\s*\(/.test(rawCode) && !/\bvoid\s+loop\s*\(/.test(rawCode)) {
    return { line: 1, message: 'Sketch must define void setup() and void loop() functions.' };
  }

  return null;
}

export class ArduinoSimulationEngine {
  private callbacks: EngineCallbacks;
  private runId = 0;
  private running = false;
  private paused = false;
  private stepResolver: (() => void) | null = null;
  private startTime = 0;
  private pausedAccumMs = 0;
  private pauseStartedAt = 0;
  private serialSeq = 1;
  private serialRxBuffer = '';
  private serialLineBuffer = '';
  private txPulseUntil = 0;
  private rxPulseUntil = 0;
  private pins: Record<string, PinElectricalState> = createDefaultPins();
  private servoAnglesByPin: Record<string, number> = {};
  private buzzerFreqByPin: Record<string, number> = {};
  private buzzerTimeout: number | null = null;
  private lcdText: [string, string] = ['', ''];
  private lcdCursor: [number, number] = [0, 0];
  private lcdBacklight = true;
  private diagram: DiagramData;
  private partStates: Record<string, PartRuntimeState> = {};
  private error: string | null = null;
  private errorLine: number | null = null;
  private statusText = 'Ready';
  private rafId: number | null = null;
  private lastUiEmit = 0;
  private dirty = false;

  constructor(initialDiagram: DiagramData, callbacks: EngineCallbacks) {
    this.diagram = initialDiagram;
    this.callbacks = callbacks;
  }

  updateDiagram(diagram: DiagramData): void {
    this.diagram = diagram;
    this.dirty = true;
    this.emitSnapshot(true);
  }

  updatePartInput(partId: string, patch: Partial<PartRuntimeState>): void {
    this.partStates[partId] = { ...(this.partStates[partId] || {}), ...patch };
    this.dirty = true;
    this.emitSnapshot(true);
  }

  sendSerialInput(text: string): void {
    this.serialRxBuffer += `${text}\n`;
    this.rxPulseUntil = performance.now() + 260;
    this.callbacks.onSerial({
      id: this.serialSeq++,
      text,
      timestamp: this.getElapsedMs(),
      direction: 'tx',
    });
    this.dirty = true;
    this.emitSnapshot(true);
  }

  private getElapsedMs(): number {
    if (!this.running) return 0;
    if (this.paused) {
      return Math.max(0, this.pauseStartedAt - this.startTime - this.pausedAccumMs);
    }
    return Math.max(0, performance.now() - this.startTime - this.pausedAccumMs);
  }

  private emitSerialLine(chunk: string, newline: boolean): void {
    this.txPulseUntil = performance.now() + 200;
    const text = this.serialLineBuffer + chunk;
    if (newline) {
      this.serialLineBuffer = '';
      this.callbacks.onSerial({
        id: this.serialSeq++,
        text,
        timestamp: this.getElapsedMs(),
        direction: 'rx',
      });
      this.parsePlotterLine(text);
    } else {
      this.serialLineBuffer = text;
      if (this.serialLineBuffer.length > 160) {
        this.callbacks.onSerial({
          id: this.serialSeq++,
          text: this.serialLineBuffer,
          timestamp: this.getElapsedMs(),
          direction: 'rx',
        });
        this.parsePlotterLine(this.serialLineBuffer);
        this.serialLineBuffer = '';
      }
    }
  }

  private parsePlotterLine(line: string): void {
    const values: Record<string, number> = {};
    // Match Label:Number pairs (e.g. "Raw:512 PWM:128" or "Distance:42")
    const pairRe = /([A-Za-z_][A-Za-z0-9_]*)\s*[:=]\s*(-?\d+(?:\.\d+)?)/g;
    let match: RegExpExecArray | null;
    while ((match = pairRe.exec(line)) !== null) {
      const v = Number(match[2]);
      if (Number.isFinite(v)) values[match[1]] = v;
    }
    if (Object.keys(values).length === 0) {
      // Fallback: bare comma/space-separated numbers
      const trimmed = line.trim();
      if (/^-?\d+(?:\.\d+)?(?:\s*[,\s]\s*-?\d+(?:\.\d+)?)*$/.test(trimmed)) {
        const nums = trimmed.split(/[,\s]+/).map(Number).filter(Number.isFinite);
        nums.forEach((n, idx) => {
          values[`CH${idx + 1}`] = n;
        });
      }
    }
    if (Object.keys(values).length > 0) {
      this.callbacks.onPlot({ time: this.getElapsedMs(), values });
    }
  }

  private computeSnapshot(): SimulationSnapshot {
    const now = performance.now();
    const solvedParts = solveOutputStates(
      this.diagram,
      this.pins,
      this.partStates,
      this.servoAnglesByPin,
      this.buzzerFreqByPin,
      this.lcdText,
      this.lcdBacklight,
      this.running
    );

    const p13 = this.pins['13'];
    const lLevel = this.running
      ? p13.pwm > 0
        ? p13.pwm / 255
        : p13.digital
      : 0;

    const unoLeds: UnoLedState = {
      on: this.running,
      l: lLevel,
      tx: this.running && now < this.txPulseUntil ? 1 : 0,
      rx: this.running && now < this.rxPulseUntil ? 1 : 0,
    };

    // Update audio synthesizer if any connected buzzer is emitting a tone
    let activeToneFreq = 0;
    if (this.running && !this.paused) {
      for (const p of this.diagram.parts) {
        if (p.type === 'buzzer' && (solvedParts[p.id]?.toneFreq || 0) > 0) {
          activeToneFreq = solvedParts[p.id].toneFreq || 0;
          break;
        }
      }
    }
    if (activeToneFreq > 0) {
      buzzerAudio.play(activeToneFreq);
    } else {
      buzzerAudio.stop();
    }

    return {
      running: this.running,
      paused: this.paused,
      elapsedMs: this.getElapsedMs(),
      unoLeds,
      pins: { ...this.pins },
      parts: solvedParts,
      error: this.error,
      errorLine: this.errorLine,
      statusText: this.statusText,
    };
  }

  private emitSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastUiEmit < 32) return;
    this.lastUiEmit = now;
    this.dirty = false;
    this.callbacks.onSnapshot(this.computeSnapshot());
  }

  private startUiLoop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const loop = () => {
      if (!this.running) return;
      this.emitSnapshot(this.dirty);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private stopUiLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private waitIfPaused(activeRunId: number): Promise<void> {
    if (!this.paused || activeRunId !== this.runId) return Promise.resolve();
    return new Promise<void>((resolve) => {
      this.stepResolver = resolve;
    });
  }

  private async sleepMs(ms: number, activeRunId: number): Promise<void> {
    await this.waitIfPaused(activeRunId);
    if (activeRunId !== this.runId) return;
    const clamped = Math.max(0, Math.min(ms, 30000));
    if (clamped < 4) {
      await new Promise((r) => setTimeout(r, 0));
      return;
    }
    const targetEnd = performance.now() + clamped;
    while (performance.now() < targetEnd) {
      if (activeRunId !== this.runId) return;
      await this.waitIfPaused(activeRunId);
      if (activeRunId !== this.runId) return;
      const remaining = targetEnd - performance.now();
      await new Promise((r) => setTimeout(r, Math.min(25, Math.max(1, remaining))));
    }
  }

  private readDigitalFromCircuit(pinId: string): 0 | 1 {
    const pinState = this.pins[pinId];
    if (!pinState) return 0;
    if (pinState.mode === 'OUTPUT') return pinState.digital;

    const nets = buildCircuitNets(this.diagram, this.partStates);
    const uno = this.diagram.parts.find((p) => p.type === 'arduino-uno');
    if (!uno) return pinState.mode === 'INPUT_PULLUP' ? 1 : 0;

    // Check connected power / ground
    const target = `${uno.id}:${pinId}`;
    const hasGnd =
      nets.areConnected(target, `${uno.id}:GND.1`) ||
      nets.areConnected(target, `${uno.id}:GND.2`) ||
      nets.areConnected(target, `${uno.id}:GND.3`);
    const has5V = nets.areConnected(target, `${uno.id}:5V`) || nets.areConnected(target, `${uno.id}:3.3V`);

    if (hasGnd && !has5V) return 0;
    if (has5V) return 1;

    // Check PIR motion sensor OUT pin
    for (const p of this.diagram.parts) {
      if (p.type === 'pir' && nets.areConnected(`${p.id}:OUT`, target)) {
        return this.partStates[p.id]?.motionDetected ? 1 : 0;
      }
      if (p.type === 'potentiometer' && nets.areConnected(`${p.id}:SIG`, target)) {
        const val = this.partStates[p.id]?.potValue ?? 512;
        return val >= 512 ? 1 : 0;
      }
      if (p.type === 'ldr' && nets.areConnected(`${p.id}:AO`, target)) {
        const light = this.partStates[p.id]?.lightLevel ?? 60;
        return light >= 50 ? 1 : 0;
      }
    }

    return pinState.mode === 'INPUT_PULLUP' ? 1 : 0;
  }

  private readAnalogFromCircuit(pinId: string): number {
    const nets = buildCircuitNets(this.diagram, this.partStates);
    const uno = this.diagram.parts.find((p) => p.type === 'arduino-uno');
    if (!uno) return 0;
    const target = `${uno.id}:${pinId}`;

    for (const p of this.diagram.parts) {
      if (p.type === 'potentiometer' && nets.areConnected(`${p.id}:SIG`, target)) {
        return Math.round(this.partStates[p.id]?.potValue ?? 512);
      }
      if (p.type === 'ldr' && nets.areConnected(`${p.id}:AO`, target)) {
        const light = this.partStates[p.id]?.lightLevel ?? 60;
        return Math.round((light / 100) * 1023);
      }
    }

    if (nets.areConnected(target, `${uno.id}:5V`)) return 1023;
    if (nets.areConnected(target, `${uno.id}:3.3V`)) return 675;
    return 0;
  }

  private measurePulseInUs(pinId: string): number {
    const nets = buildCircuitNets(this.diagram, this.partStates);
    const uno = this.diagram.parts.find((p) => p.type === 'arduino-uno');
    if (!uno) return 0;
    const target = `${uno.id}:${pinId}`;
    for (const p of this.diagram.parts) {
      if (p.type === 'ultrasonic' && nets.areConnected(`${p.id}:ECHO`, target)) {
        const cm = this.partStates[p.id]?.distanceCm ?? 42;
        return Math.round((cm * 2) / 0.034);
      }
    }
    return 2400; // default ~40cm fallback if unwired
  }

  start(code: string): void {
    this.stop();
    const myRunId = ++this.runId;
    this.running = true;
    this.paused = false;
    this.error = null;
    this.errorLine = null;
    this.statusText = 'Running';
    this.startTime = performance.now();
    this.pausedAccumMs = 0;
    this.serialRxBuffer = '';
    this.serialLineBuffer = '';
    this.pins = createDefaultPins();
    this.servoAnglesByPin = {};
    this.buzzerFreqByPin = {};
    this.lcdText = ['                ', '                '];
    this.lcdCursor = [0, 0];
    this.lcdBacklight = true;
    this.dirty = true;

    const syntaxIssue = validateArduinoSyntax(code);
    if (syntaxIssue) {
      this.handleRuntimeError(syntaxIssue.message, syntaxIssue.line);
      return;
    }

    this.callbacks.onSerial({
      id: this.serialSeq++,
      text: 'VoltUno simulation started.',
      timestamp: 0,
      direction: 'sys',
    });

    this.startUiLoop();
    this.emitSnapshot(true);

    let jsSource = '';
    try {
      jsSource = transpileArduinoToJS(code);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transpile error';
      this.handleRuntimeError(msg, 1);
      return;
    }

    const api = {
      HIGH: 1,
      LOW: 0,
      INPUT: 'INPUT',
      OUTPUT: 'OUTPUT',
      INPUT_PULLUP: 'INPUT_PULLUP',
      LED_BUILTIN: 13,
      A0: 'A0',
      A1: 'A1',
      A2: 'A2',
      A3: 'A3',
      A4: 'A4',
      A5: 'A5',
      DHT22: 22,
      DHT11: 11,
      pinMode: (pin: number | string, mode: string) => {
        const pid = normalizeUnoPinId(pin);
        if (this.pins[pid]) {
          this.pins[pid].mode = mode as PinElectricalState['mode'];
          this.dirty = true;
        }
      },
      digitalWrite: (pin: number | string, val: number | boolean) => {
        const pid = normalizeUnoPinId(pin);
        if (this.pins[pid]) {
          const d: 0 | 1 = val ? 1 : 0;
          this.pins[pid].digital = d;
          this.pins[pid].pwm = d ? 255 : 0;
          this.dirty = true;
        }
      },
      digitalRead: (pin: number | string) => {
        const pid = normalizeUnoPinId(pin);
        return this.readDigitalFromCircuit(pid);
      },
      analogWrite: (pin: number | string, val: number) => {
        const pid = normalizeUnoPinId(pin);
        const clamped = Math.max(0, Math.min(255, Math.round(Number(val) || 0)));
        if (this.pins[pid]) {
          this.pins[pid].pwm = clamped;
          this.pins[pid].digital = clamped > 127 ? 1 : 0;
          this.dirty = true;
        }
      },
      analogRead: (pin: number | string) => {
        const pid = normalizeUnoPinId(pin);
        return this.readAnalogFromCircuit(pid);
      },
      tone: (pin: number | string, freq: number, duration?: number) => {
        const pid = normalizeUnoPinId(pin);
        this.buzzerFreqByPin[pid] = Math.max(0, Number(freq) || 0);
        this.dirty = true;
        if (this.buzzerTimeout) {
          window.clearTimeout(this.buzzerTimeout);
          this.buzzerTimeout = null;
        }
        if (duration && duration > 0) {
          this.buzzerTimeout = window.setTimeout(() => {
            if (myRunId === this.runId) {
              this.buzzerFreqByPin[pid] = 0;
              this.dirty = true;
            }
          }, duration);
        }
      },
      noTone: (pin: number | string) => {
        const pid = normalizeUnoPinId(pin);
        this.buzzerFreqByPin[pid] = 0;
        this.dirty = true;
      },
      millis: () => Math.floor(this.getElapsedMs()),
      micros: () => Math.floor(this.getElapsedMs() * 1000),
      map: (x: number, inMin: number, inMax: number, outMin: number, outMax: number) => {
        if (inMax === inMin) return outMin;
        return Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin);
      },
      constrain: (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)),
      min: Math.min,
      max: Math.max,
      abs: Math.abs,
      sq: (x: number) => x * x,
      sqrt: Math.sqrt,
      pow: Math.pow,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      random: (a: number, b?: number) => {
        if (typeof b === 'number') return Math.floor(a + Math.random() * (b - a));
        return Math.floor(Math.random() * a);
      },
      Serial: {
        begin: (_baud: number) => {
          this.dirty = true;
        },
        print: (val: unknown) => this.emitSerialLine(String(val ?? ''), false),
        println: (val?: unknown) => this.emitSerialLine(String(val ?? ''), true),
        available: () => this.serialRxBuffer.length,
        read: () => {
          if (!this.serialRxBuffer.length) return -1;
          const ch = this.serialRxBuffer.charCodeAt(0);
          this.serialRxBuffer = this.serialRxBuffer.slice(1);
          return ch;
        },
        parseInt: () => {
          const m = this.serialRxBuffer.match(/-?\d+/);
          if (!m) return 0;
          this.serialRxBuffer = this.serialRxBuffer.slice((m.index || 0) + m[0].length);
          return parseInt(m[0], 10);
        },
      },
      __delay: (ms: number) => this.sleepMs(ms, myRunId),
      __delayMicros: async () => {
        if (myRunId !== this.runId) return;
      },
      __pulseIn: async (pin: number | string) => {
        const pid = normalizeUnoPinId(pin);
        return this.measurePulseInUs(pid);
      },
      __shouldContinue: async () => myRunId === this.runId && this.running,
      __yieldLoop: async () => {
        await this.sleepMs(16, myRunId);
      },
      __tick: async () => {
        if (myRunId !== this.runId) throw new Error('__VOLTUNO_ABORT__');
        await this.waitIfPaused(myRunId);
      },
      __createServo: () => {
        let attachedPin = '9';
        let angle = 90;
        return {
          attach: (pin: number | string) => {
            attachedPin = normalizeUnoPinId(pin);
            this.servoAnglesByPin[attachedPin] = angle;
            this.dirty = true;
          },
          write: (deg: number) => {
            angle = Math.max(0, Math.min(180, Number(deg) || 0));
            this.servoAnglesByPin[attachedPin] = angle;
            this.dirty = true;
          },
          read: () => angle,
          detach: () => {
            delete this.servoAnglesByPin[attachedPin];
          },
        };
      },
      __createLCD: () => ({
        init: () => {
          this.lcdBacklight = true;
          this.dirty = true;
        },
        begin: () => {
          this.lcdBacklight = true;
          this.dirty = true;
        },
        backlight: () => {
          this.lcdBacklight = true;
          this.dirty = true;
        },
        noBacklight: () => {
          this.lcdBacklight = false;
          this.dirty = true;
        },
        clear: () => {
          this.lcdText = ['                ', '                '];
          this.lcdCursor = [0, 0];
          this.dirty = true;
        },
        setCursor: (col: number, row: number) => {
          this.lcdCursor = [
            Math.max(0, Math.min(15, Math.floor(col))),
            Math.max(0, Math.min(1, Math.floor(row))),
          ];
        },
        print: (val: unknown) => {
          const str = String(val ?? '');
          const [col, row] = this.lcdCursor;
          const line = this.lcdText[row].split('');
          for (let i = 0; i < str.length && col + i < 16; i++) {
            line[col + i] = str[i];
          }
          const updated: [string, string] = [...this.lcdText] as [string, string];
          updated[row] = line.join('');
          this.lcdText = updated;
          this.lcdCursor = [Math.min(15, col + str.length), row];
          this.dirty = true;
        },
        println: (val: unknown) => {
          const str = String(val ?? '');
          const [col, row] = this.lcdCursor;
          const line = this.lcdText[row].split('');
          for (let i = 0; i < str.length && col + i < 16; i++) {
            line[col + i] = str[i];
          }
          const updated: [string, string] = [...this.lcdText] as [string, string];
          updated[row] = line.join('');
          this.lcdText = updated;
          this.lcdCursor = [0, row === 0 ? 1 : 0];
          this.dirty = true;
        },
      }),
      __createDHT: () => ({
        begin: () => {},
        readTemperature: () => {
          const dht = this.diagram.parts.find((p) => p.type === 'dht22');
          return dht ? this.partStates[dht.id]?.temperature ?? 24.5 : 24.5;
        },
        readHumidity: () => {
          const dht = this.diagram.parts.find((p) => p.type === 'dht22');
          return dht ? this.partStates[dht.id]?.humidity ?? 52.0 : 52.0;
        },
      }),
      __createKeypad: () => ({
        getKey: () => {
          const kp = this.diagram.parts.find((p) => p.type === 'keypad4x4');
          if (!kp) return 0;
          const k = this.partStates[kp.id]?.lastKey;
          if (k) {
            this.partStates[kp.id] = { ...this.partStates[kp.id], lastKey: null };
            return k;
          }
          return 0;
        },
      }),
    };

    const keys = Object.keys(api);
    const vals = Object.values(api);

    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const runner = new AsyncFunction(...keys, jsSource);
      void runner(...vals).catch((err: unknown) => {
        if (myRunId !== this.runId) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg === '__VOLTUNO_ABORT__') return;
        const stackMatch = err instanceof Error && err.stack ? err.stack.match(/<anonymous>:(\d+):\d+/) : null;
        const approxLine = stackMatch ? Math.max(1, Number(stackMatch[1]) - 2) : null;
        const friendly = approxLine
          ? `Line ${approxLine}: ${msg}`
          : msg;
        this.handleRuntimeError(friendly, approxLine);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sketch compile error';
      this.handleRuntimeError(`Syntax error: ${msg}`, 1);
    }
  }

  private handleRuntimeError(msg: string, line: number | null = null): void {
    this.error = msg;
    this.errorLine = line;
    this.statusText = 'Error';
    this.running = false;
    this.paused = false;
    this.stopUiLoop();
    buzzerAudio.stop();
    this.callbacks.onSerial({
      id: this.serialSeq++,
      text: `⚠ ${msg}`,
      timestamp: this.getElapsedMs(),
      direction: 'err',
    });
    this.emitSnapshot(true);
  }

  togglePause(): void {
    if (!this.running) return;
    if (this.paused) {
      this.paused = false;
      this.pausedAccumMs += performance.now() - this.pauseStartedAt;
      this.statusText = 'Running';
      const r = this.stepResolver;
      this.stepResolver = null;
      if (r) r();
    } else {
      this.paused = true;
      this.pauseStartedAt = performance.now();
      this.statusText = 'Paused';
    }
    this.emitSnapshot(true);
  }

  stepOnce(): void {
    if (!this.running) return;
    if (!this.paused) {
      this.paused = true;
      this.pauseStartedAt = performance.now();
      this.statusText = 'Stepping';
    }
    const r = this.stepResolver;
    this.stepResolver = null;
    if (r) {
      r();
      // Auto re-pause shortly after executing one tick
      window.setTimeout(() => {
        if (this.running) {
          this.paused = true;
          this.pauseStartedAt = performance.now();
          this.statusText = 'Paused';
          this.emitSnapshot(true);
        }
      }, 60);
    }
    this.emitSnapshot(true);
  }

  stop(): void {
    this.runId++;
    this.running = false;
    this.paused = false;
    if (this.stepResolver) {
      const r = this.stepResolver;
      this.stepResolver = null;
      r();
    }
    if (this.buzzerTimeout) {
      window.clearTimeout(this.buzzerTimeout);
      this.buzzerTimeout = null;
    }
    this.stopUiLoop();
    buzzerAudio.stop();
    this.pins = createDefaultPins();
    this.servoAnglesByPin = {};
    this.buzzerFreqByPin = {};
    this.error = null;
    this.errorLine = null;
    this.statusText = 'Stopped';
    this.emitSnapshot(true);
  }
}
