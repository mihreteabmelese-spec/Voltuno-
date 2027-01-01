// Arduino C++ syntax highlighting, formatter, and autocomplete helpers

export interface HighlightToken {
  text: string;
  kind:
    | 'plain'
    | 'comment'
    | 'string'
    | 'number'
    | 'keyword'
    | 'type'
    | 'function'
    | 'preproc'
    | 'const';
}

const KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break',
  'continue', 'return', 'const', 'static', 'sizeof', 'struct', 'class', 'new',
  'delete', 'true', 'false', 'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP',
  'LED_BUILTIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'Serial',
]);

const TYPES = new Set([
  'void', 'int', 'long', 'short', 'unsigned', 'signed', 'float', 'double',
  'bool', 'boolean', 'char', 'byte', 'word', 'String', 'uint8_t', 'uint16_t',
  'uint32_t', 'int8_t', 'int16_t', 'int32_t', 'size_t', 'Servo',
  'LiquidCrystal_I2C', 'DHT', 'Keypad',
]);

const FUNCTIONS = new Set([
  'setup', 'loop', 'pinMode', 'digitalWrite', 'digitalRead', 'analogWrite',
  'analogRead', 'delay', 'delayMicroseconds', 'millis', 'micros', 'tone',
  'noTone', 'pulseIn', 'map', 'constrain', 'min', 'max', 'abs', 'sqrt', 'pow',
  'sin', 'cos', 'random', 'randomSeed', 'begin', 'print', 'println', 'write',
  'read', 'available', 'attach', 'setCursor', 'clear', 'init', 'backlight',
  'noBacklight', 'readTemperature', 'readHumidity', 'getKey', 'parseInt',
]);

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*#[a-zA-Z_]+[^\n]*|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/gm;

export function tokenizeArduinoLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), kind: 'plain' });
    }
    const text = match[0];
    let kind: HighlightToken['kind'] = 'plain';
    if (text.startsWith('//') || text.startsWith('/*')) {
      kind = 'comment';
    } else if (text.trimStart().startsWith('#')) {
      kind = 'preproc';
    } else if (text.startsWith('"') || text.startsWith("'")) {
      kind = 'string';
    } else if (/^\d|^0x/.test(text)) {
      kind = 'number';
    } else if (text === 'HIGH' || text === 'LOW' || text === 'INPUT' || text === 'OUTPUT' || text === 'INPUT_PULLUP' || text === 'LED_BUILTIN' || /^A[0-5]$/.test(text)) {
      kind = 'const';
    } else if (KEYWORDS.has(text)) {
      kind = 'keyword';
    } else if (TYPES.has(text)) {
      kind = 'type';
    } else if (FUNCTIONS.has(text)) {
      kind = 'function';
    }
    tokens.push({ text, kind });
    lastIndex = match.index + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: 'plain' });
  }
  return tokens;
}

export function formatArduinoCode(raw: string): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let indent = 0;
  let prevBlank = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (!prevBlank && out.length > 0) {
        out.push('');
        prevBlank = true;
      }
      continue;
    }
    prevBlank = false;

    const leadingCloses = trimmed.startsWith('}') ? 1 : 0;
    const lineIndent = Math.max(0, indent - leadingCloses);
    out.push(`${'  '.repeat(lineIndent)}${trimmed}`);

    // Update indent counting braces outside strings/comments
    const stripped = trimmed
      .replace(/\/\/.*$/, '')
      .replace(/"(?:\\.|[^"\\])*"/g, '""')
      .replace(/'(?:\\.|[^'\\])*'/g, "''");
    const opens = (stripped.match(/{/g) || []).length;
    const closes = (stripped.match(/}/g) || []).length;
    indent = Math.max(0, indent + opens - closes);
  }

  // Ensure trailing newline
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return `${out.join('\n')}\n`;
}

export interface AutocompleteSuggestion {
  label: string;
  insertText: string;
  detail: string;
}

export const ARDUINO_AUTOCOMPLETE: AutocompleteSuggestion[] = [
  { label: 'void setup()', insertText: 'void setup() {\n  \n}', detail: 'Runs once on startup' },
  { label: 'void loop()', insertText: 'void loop() {\n  \n}', detail: 'Runs repeatedly forever' },
  { label: 'pinMode()', insertText: 'pinMode(13, OUTPUT);', detail: 'Configure pin I/O mode' },
  { label: 'digitalWrite()', insertText: 'digitalWrite(13, HIGH);', detail: 'Write HIGH (5V) or LOW (0V)' },
  { label: 'digitalRead()', insertText: 'digitalRead(2)', detail: 'Read digital pin state' },
  { label: 'analogWrite()', insertText: 'analogWrite(9, 128);', detail: 'Write PWM duty (0–255)' },
  { label: 'analogRead()', insertText: 'analogRead(A0)', detail: 'Read analog pin (0–1023)' },
  { label: 'delay()', insertText: 'delay(500);', detail: 'Pause simulation (ms)' },
  { label: 'delayMicroseconds()', insertText: 'delayMicroseconds(10);', detail: 'Short sensor pulse delay' },
  { label: 'millis()', insertText: 'millis()', detail: 'Elapsed ms since start' },
  { label: 'tone()', insertText: 'tone(6, 880, 200);', detail: 'Play buzzer frequency (Hz)' },
  { label: 'noTone()', insertText: 'noTone(6);', detail: 'Stop buzzer tone' },
  { label: 'pulseIn()', insertText: 'pulseIn(10, HIGH)', detail: 'Measure ultrasonic echo µs' },
  { label: 'map()', insertText: 'map(val, 0, 1023, 0, 255)', detail: 'Scale numeric range' },
  { label: 'constrain()', insertText: 'constrain(val, 0, 255)', detail: 'Clamp value to range' },
  { label: 'Serial.begin()', insertText: 'Serial.begin(9600);', detail: 'Start serial monitor' },
  { label: 'Serial.println()', insertText: 'Serial.println("Hello VoltUno");', detail: 'Print line to Serial' },
  { label: 'Serial.print()', insertText: 'Serial.print("Value:");', detail: 'Print inline to Serial' },
  { label: 'Serial.available()', insertText: 'Serial.available()', detail: 'Bytes waiting on RX' },
  { label: 'Serial.read()', insertText: 'Serial.read()', detail: 'Read byte from Serial input' },
  { label: 'HIGH', insertText: 'HIGH', detail: '5V logic level (1)' },
  { label: 'LOW', insertText: 'LOW', detail: '0V logic level (0)' },
  { label: 'INPUT', insertText: 'INPUT', detail: 'Pin input mode' },
  { label: 'OUTPUT', insertText: 'OUTPUT', detail: 'Pin output mode' },
  { label: 'INPUT_PULLUP', insertText: 'INPUT_PULLUP', detail: 'Internal pull-up resistor' },
  { label: 'LED_BUILTIN', insertText: 'LED_BUILTIN', detail: 'Onboard amber LED (D13)' },
  { label: 'Servo', insertText: 'Servo myServo;', detail: 'Servo motor object' },
  { label: 'LiquidCrystal_I2C', insertText: 'LiquidCrystal_I2C lcd(0x27, 16, 2);', detail: '16x2 I2C LCD display' },
  { label: 'DHT', insertText: 'DHT dht(2, DHT22);', detail: 'Temp & humidity sensor' },
];
