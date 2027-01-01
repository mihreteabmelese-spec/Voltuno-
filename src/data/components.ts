import { ComponentCategory, ComponentDefinition, ComponentType, PinDef } from '../types/simulator';

// Exact conversion from Arduino Uno SVG viewBox ("-4 0 72.58 53.34") to px (96 dpi)
export const MM_TO_PX = 3.7795275591;
export const UNO_VIEWBOX_MIN_X = -4;
export const UNO_WIDTH = 72.58 * MM_TO_PX; // ~274.32 px
export const UNO_HEIGHT = 53.34 * MM_TO_PX; // ~201.60 px

function unoSvgToPx(svgX: number, svgY: number): { x: number; y: number } {
  return {
    x: Number(((svgX - UNO_VIEWBOX_MIN_X) * MM_TO_PX).toFixed(2)),
    y: Number((svgY * MM_TO_PX).toFixed(2)),
  };
}

// Female pin hole centers inside the SVG headers
const TOP_HEADER_Y = 1.27 + 1.277;
const BOT_HEADER_Y = 49.53 + 1.277;
const PITCH = 2.54;

const TOP_LEFT_LABELS: Array<{ id: string; label: string }> = [
  { id: 'A5.2', label: 'SCL (A5)' },
  { id: 'A4.2', label: 'SDA (A4)' },
  { id: 'AREF', label: 'AREF' },
  { id: 'GND.1', label: 'GND' },
  { id: '13', label: 'D13' },
  { id: '12', label: 'D12' },
  { id: '11', label: 'D11 ~' },
  { id: '10', label: 'D10 ~' },
  { id: '9', label: 'D9 ~' },
  { id: '8', label: 'D8' },
];

const TOP_RIGHT_LABELS: Array<{ id: string; label: string }> = [
  { id: '7', label: 'D7' },
  { id: '6', label: 'D6 ~' },
  { id: '5', label: 'D5 ~' },
  { id: '4', label: 'D4' },
  { id: '3', label: 'D3 ~' },
  { id: '2', label: 'D2' },
  { id: '1', label: 'D1 (TX)' },
  { id: '0', label: 'D0 (RX)' },
];

const BOT_LEFT_LABELS: Array<{ id: string; label: string }> = [
  { id: 'IOREF', label: 'IOREF' },
  { id: 'RESET', label: 'RESET' },
  { id: '3.3V', label: '3.3V' },
  { id: '5V', label: '5V' },
  { id: 'GND.2', label: 'GND' },
  { id: 'GND.3', label: 'GND' },
  { id: 'VIN', label: 'VIN' },
];

const BOT_RIGHT_LABELS: Array<{ id: string; label: string }> = [
  { id: 'A0', label: 'A0' },
  { id: 'A1', label: 'A1' },
  { id: 'A2', label: 'A2' },
  { id: 'A3', label: 'A3' },
  { id: 'A4', label: 'A4' },
  { id: 'A5', label: 'A5' },
];

export const UNO_PINS: PinDef[] = [
  ...TOP_LEFT_LABELS.map((p, i) => {
    const pos = unoSvgToPx(17.497 + i * PITCH + 1.46, TOP_HEADER_Y);
    return { id: p.id, label: p.label, x: pos.x, y: pos.y, side: 'top' as const };
  }),
  ...TOP_RIGHT_LABELS.map((p, i) => {
    const pos = unoSvgToPx(44.421 + i * PITCH + 1.46, TOP_HEADER_Y);
    return { id: p.id, label: p.label, x: pos.x, y: pos.y, side: 'top' as const };
  }),
  ...BOT_LEFT_LABELS.map((p, i) => {
    // Index 0 in bottom-left 8-pin header is NC; IOREF begins at index 1
    const pos = unoSvgToPx(26.641 + (i + 1) * PITCH + 1.46, BOT_HEADER_Y);
    return { id: p.id, label: p.label, x: pos.x, y: pos.y, side: 'bottom' as const };
  }),
  ...BOT_RIGHT_LABELS.map((p, i) => {
    const pos = unoSvgToPx(49.501 + i * PITCH + 1.46, BOT_HEADER_Y);
    return { id: p.id, label: p.label, x: pos.x, y: pos.y, side: 'bottom' as const };
  }),
];

// Generate mini breadboard pins (10 columns × 2 main banks of 5 tied rows + top/bottom power rails)
function generateBreadboardPins(): PinDef[] {
  const pins: PinDef[] = [];
  const startX = 24;
  const pitch = 14;
  // Power rails top (+, -)
  for (let i = 0; i < 10; i++) {
    pins.push({ id: `TP${i + 1}`, label: `+`, x: startX + i * pitch, y: 16, side: 'top' });
    pins.push({ id: `TN${i + 1}`, label: `-`, x: startX + i * pitch, y: 28, side: 'top' });
  }
  // Upper bank (rows A-E)
  const topRows = ['A', 'B', 'C', 'D', 'E'];
  topRows.forEach((r, ri) => {
    for (let i = 0; i < 10; i++) {
      pins.push({ id: `${i + 1}${r}`, label: `${i + 1}${r}`, x: startX + i * pitch, y: 48 + ri * 12 });
    }
  });
  // Lower bank (rows F-J)
  const botRows = ['F', 'G', 'H', 'I', 'J'];
  botRows.forEach((r, ri) => {
    for (let i = 0; i < 10; i++) {
      pins.push({ id: `${i + 1}${r}`, label: `${i + 1}${r}`, x: startX + i * pitch, y: 120 + ri * 12 });
    }
  });
  // Power rails bottom (+, -)
  for (let i = 0; i < 10; i++) {
    pins.push({ id: `BP${i + 1}`, label: `+`, x: startX + i * pitch, y: 186, side: 'bottom' });
    pins.push({ id: `BN${i + 1}`, label: `-`, x: startX + i * pitch, y: 198, side: 'bottom' });
  }
  return pins;
}

export const COMPONENT_CATALOG: Record<ComponentType, ComponentDefinition> = {
  'arduino-uno': {
    type: 'arduino-uno',
    name: 'Arduino Uno R3',
    shortName: 'Arduino Uno',
    category: 'board',
    description: 'ATmega328P microcontroller board with 14 digital I/O pins (6 PWM) and 6 analog inputs.',
    width: UNO_WIDTH,
    height: UNO_HEIGHT,
    pins: UNO_PINS,
    keywords: ['board', 'uno', 'atmega328p', 'arduino'],
  },
  led: {
    type: 'led',
    name: 'LED',
    shortName: 'LED',
    category: 'outputs',
    description: '5mm translucent light-emitting diode with realistic PWM brightness glow.',
    width: 48,
    height: 70,
    pins: [
      { id: 'A', label: 'Anode (+)', x: 30, y: 66, side: 'bottom' },
      { id: 'C', label: 'Cathode (−)', x: 18, y: 66, side: 'bottom' },
    ],
    defaultAttrs: { color: 'red' },
    keywords: ['light', 'diode', 'output', 'pwm', 'red', 'green', 'blue', 'yellow', 'white'],
  },
  'rgb-led': {
    type: 'rgb-led',
    name: 'RGB LED',
    shortName: 'RGB LED',
    category: 'outputs',
    description: 'Common-cathode tri-color LED capable of full PWM color mixing.',
    width: 68,
    height: 74,
    pins: [
      { id: 'R', label: 'Red', x: 14, y: 70, side: 'bottom' },
      { id: 'COM', label: 'GND', x: 28, y: 70, side: 'bottom' },
      { id: 'G', label: 'Green', x: 42, y: 70, side: 'bottom' },
      { id: 'B', label: 'Blue', x: 54, y: 70, side: 'bottom' },
    ],
    keywords: ['rgb', 'color', 'led', 'pwm', 'output'],
  },
  buzzer: {
    type: 'buzzer',
    name: 'Piezo Buzzer',
    shortName: 'Buzzer',
    category: 'outputs',
    description: 'Piezoelectric sounder driven by tone() with expanding sound-wave animation and optional audio.',
    width: 72,
    height: 82,
    pins: [
      { id: '1', label: 'Signal (+)', x: 26, y: 78, side: 'bottom' },
      { id: '2', label: 'GND (−)', x: 46, y: 78, side: 'bottom' },
    ],
    keywords: ['sound', 'tone', 'audio', 'alarm', 'speaker', 'piezo'],
  },
  'seven-seg': {
    type: 'seven-seg',
    name: '7-Segment Display',
    shortName: '7-Seg',
    category: 'outputs',
    description: 'Single-digit common-cathode 7-segment LED display with decimal point.',
    width: 76,
    height: 102,
    pins: [
      { id: 'G', label: 'G', x: 14, y: 6, side: 'top' },
      { id: 'F', label: 'F', x: 26, y: 6, side: 'top' },
      { id: 'COM.1', label: 'COM', x: 38, y: 6, side: 'top' },
      { id: 'A', label: 'A', x: 50, y: 6, side: 'top' },
      { id: 'B', label: 'B', x: 62, y: 6, side: 'top' },
      { id: 'E', label: 'E', x: 14, y: 96, side: 'bottom' },
      { id: 'D', label: 'D', x: 26, y: 96, side: 'bottom' },
      { id: 'COM.2', label: 'COM', x: 38, y: 96, side: 'bottom' },
      { id: 'C', label: 'C', x: 50, y: 96, side: 'bottom' },
      { id: 'DP', label: 'DP', x: 62, y: 96, side: 'bottom' },
    ],
    keywords: ['display', 'digit', 'number', 'led', 'segment'],
  },
  lcd1602: {
    type: 'lcd1602',
    name: '16x2 I2C LCD',
    shortName: 'LCD 16x2',
    category: 'outputs',
    description: 'Backlit 16-column by 2-row character LCD with I2C backpack (addr 0x27).',
    width: 210,
    height: 92,
    pins: [
      { id: 'GND', label: 'GND', x: 6, y: 26, side: 'left' },
      { id: 'VCC', label: 'VCC', x: 6, y: 40, side: 'left' },
      { id: 'SDA', label: 'SDA', x: 6, y: 54, side: 'left' },
      { id: 'SCL', label: 'SCL', x: 6, y: 68, side: 'left' },
    ],
    defaultAttrs: { backlightColor: 'green' },
    keywords: ['screen', 'lcd', 'text', 'display', 'i2c', '1602'],
  },
  servo: {
    type: 'servo',
    name: 'Servo Motor',
    shortName: 'Servo',
    category: 'outputs',
    description: 'SG90 micro positional servo rotating smoothly from 0° to 180° via Servo.write().',
    width: 112,
    height: 96,
    pins: [
      { id: 'GND', label: 'GND (Brown)', x: 22, y: 92, side: 'bottom' },
      { id: 'V+', label: '5V (Red)', x: 36, y: 92, side: 'bottom' },
      { id: 'PWM', label: 'SIG (Orange)', x: 50, y: 92, side: 'bottom' },
    ],
    keywords: ['motor', 'angle', 'sg90', 'robotics', 'actuator'],
  },
  'dc-motor': {
    type: 'dc-motor',
    name: 'DC Motor',
    shortName: 'DC Motor',
    category: 'outputs',
    description: 'Brushed DC motor whose rotor speed scales proportionally with PWM duty cycle.',
    width: 96,
    height: 96,
    pins: [
      { id: '1', label: 'M+ (PWM)', x: 34, y: 92, side: 'bottom' },
      { id: '2', label: 'M− (GND)', x: 62, y: 92, side: 'bottom' },
    ],
    keywords: ['motor', 'spin', 'fan', 'pwm', 'wheel', 'robotics'],
  },
  pushbutton: {
    type: 'pushbutton',
    name: 'Pushbutton',
    shortName: 'Button',
    category: 'inputs',
    description: 'Momentary tactile switch. Click and hold during simulation to close contacts.',
    width: 60,
    height: 60,
    pins: [
      { id: '1.l', label: '1L', x: 6, y: 16, side: 'left' },
      { id: '1.r', label: '1R', x: 54, y: 16, side: 'right' },
      { id: '2.l', label: '2L', x: 6, y: 44, side: 'left' },
      { id: '2.r', label: '2R', x: 54, y: 44, side: 'right' },
    ],
    keywords: ['button', 'switch', 'tactile', 'press', 'input'],
  },
  'slide-switch': {
    type: 'slide-switch',
    name: 'Slide Switch',
    shortName: 'Switch',
    category: 'inputs',
    description: 'SPDT latching slide switch to toggle digital signals between two rails.',
    width: 66,
    height: 44,
    pins: [
      { id: '1', label: 'Left', x: 16, y: 40, side: 'bottom' },
      { id: '2', label: 'COM', x: 33, y: 40, side: 'bottom' },
      { id: '3', label: 'Right', x: 50, y: 40, side: 'bottom' },
    ],
    keywords: ['switch', 'toggle', 'spdt', 'slide', 'input'],
  },
  potentiometer: {
    type: 'potentiometer',
    name: 'Potentiometer',
    shortName: 'Potentiometer',
    category: 'inputs',
    description: '10kΩ rotary analog dial. Drag the knob during simulation to vary voltage (0–1023).',
    width: 72,
    height: 82,
    pins: [
      { id: 'GND', label: 'GND', x: 18, y: 78, side: 'bottom' },
      { id: 'SIG', label: 'SIG (Wiper)', x: 36, y: 78, side: 'bottom' },
      { id: 'VCC', label: 'VCC (5V)', x: 54, y: 78, side: 'bottom' },
    ],
    keywords: ['knob', 'dial', 'analog', 'resistor', 'dimmer', 'pot'],
  },
  keypad4x4: {
    type: 'keypad4x4',
    name: '4x4 Keypad',
    shortName: 'Keypad',
    category: 'inputs',
    description: '16-key matrix membrane keypad readable via Keypad.getKey().',
    width: 124,
    height: 152,
    pins: [
      { id: 'R1', label: 'R1', x: 16, y: 148, side: 'bottom' },
      { id: 'R2', label: 'R2', x: 29, y: 148, side: 'bottom' },
      { id: 'R3', label: 'R3', x: 42, y: 148, side: 'bottom' },
      { id: 'R4', label: 'R4', x: 55, y: 148, side: 'bottom' },
      { id: 'C1', label: 'C1', x: 69, y: 148, side: 'bottom' },
      { id: 'C2', label: 'C2', x: 82, y: 148, side: 'bottom' },
      { id: 'C3', label: 'C3', x: 95, y: 148, side: 'bottom' },
      { id: 'C4', label: 'C4', x: 108, y: 148, side: 'bottom' },
    ],
    keywords: ['keypad', 'matrix', 'keyboard', 'buttons', 'pin'],
  },
  ultrasonic: {
    type: 'ultrasonic',
    name: 'Ultrasonic Sensor (HC-SR04)',
    shortName: 'HC-SR04',
    category: 'sensors',
    description: 'Distance sensor (2–400 cm) with interactive distance slider during simulation.',
    width: 124,
    height: 78,
    pins: [
      { id: 'VCC', label: 'VCC', x: 35, y: 74, side: 'bottom' },
      { id: 'TRIG', label: 'TRIG', x: 53, y: 74, side: 'bottom' },
      { id: 'ECHO', label: 'ECHO', x: 71, y: 74, side: 'bottom' },
      { id: 'GND', label: 'GND', x: 89, y: 74, side: 'bottom' },
    ],
    keywords: ['distance', 'sonar', 'range', 'ultrasonic', 'hc-sr04', 'sensor'],
  },
  dht22: {
    type: 'dht22',
    name: 'DHT22 Sensor',
    shortName: 'DHT22',
    category: 'sensors',
    description: 'Digital temperature and humidity sensor with interactive sliders.',
    width: 74,
    height: 98,
    pins: [
      { id: 'VCC', label: 'VCC', x: 18, y: 94, side: 'bottom' },
      { id: 'SDA', label: 'DATA', x: 31, y: 94, side: 'bottom' },
      { id: 'NC', label: 'NC', x: 43, y: 94, side: 'bottom' },
      { id: 'GND', label: 'GND', x: 56, y: 94, side: 'bottom' },
    ],
    keywords: ['temperature', 'humidity', 'climate', 'weather', 'dht', 'sensor'],
  },
  ldr: {
    type: 'ldr',
    name: 'Photoresistor (LDR)',
    shortName: 'LDR',
    category: 'sensors',
    description: 'Light-dependent resistor module with interactive ambient light slider.',
    width: 68,
    height: 74,
    pins: [
      { id: 'VCC', label: 'VCC', x: 18, y: 70, side: 'bottom' },
      { id: 'AO', label: 'AO', x: 34, y: 70, side: 'bottom' },
      { id: 'GND', label: 'GND', x: 50, y: 70, side: 'bottom' },
    ],
    keywords: ['light', 'photo', 'brightness', 'lux', 'ldr', 'sensor'],
  },
  pir: {
    type: 'pir',
    name: 'PIR Motion Sensor',
    shortName: 'PIR Sensor',
    category: 'sensors',
    description: 'Passive infrared motion detector with an interactive motion trigger button.',
    width: 82,
    height: 90,
    pins: [
      { id: 'VCC', label: 'VCC', x: 24, y: 86, side: 'bottom' },
      { id: 'OUT', label: 'OUT', x: 41, y: 86, side: 'bottom' },
      { id: 'GND', label: 'GND', x: 58, y: 86, side: 'bottom' },
    ],
    keywords: ['motion', 'infrared', 'security', 'presence', 'pir', 'sensor'],
  },
  resistor: {
    type: 'resistor',
    name: 'Resistor',
    shortName: 'Resistor',
    category: 'prototyping',
    description: 'Through-hole axial resistor with dynamic 4-band color codes computed from Ω value.',
    width: 96,
    height: 36,
    pins: [
      { id: '1', label: '1', x: 6, y: 18, side: 'left' },
      { id: '2', label: '2', x: 90, y: 18, side: 'right' },
    ],
    defaultAttrs: { value: 220 },
    keywords: ['ohm', 'current', 'limit', 'pullup', 'passive', 'resistor'],
  },
  breadboard: {
    type: 'breadboard',
    name: 'Mini Breadboard',
    shortName: 'Breadboard',
    category: 'prototyping',
    description: 'Solderless prototyping board with 2 power rails and 10 tied terminal columns.',
    width: 174,
    height: 214,
    pins: generateBreadboardPins(),
    keywords: ['proto', 'board', 'solderless', 'rails', 'breadboard'],
  },
};

export const COMPONENT_CATEGORIES: Array<{
  id: ComponentCategory;
  label: string;
  description: string;
}> = [
  { id: 'outputs', label: 'Outputs', description: 'LEDs, displays, buzzers, and motors' },
  { id: 'inputs', label: 'Inputs', description: 'Buttons, switches, dials, and keypads' },
  { id: 'sensors', label: 'Sensors', description: 'Distance, climate, light, and motion' },
  { id: 'prototyping', label: 'Prototyping', description: 'Resistors and breadboards' },
];

export function getComponentDef(type: ComponentType): ComponentDefinition {
  return COMPONENT_CATALOG[type];
}

export function getPinAbsolutePos(
  part: { type: ComponentType; left: number; top: number; rotate?: number },
  pinId: string
): { x: number; y: number } | null {
  const def = COMPONENT_CATALOG[part.type];
  if (!def) return null;
  const pin = def.pins.find((p) => p.id === pinId);
  if (!pin) return null;

  const rot = ((part.rotate || 0) * Math.PI) / 180;
  if (rot === 0) {
    return { x: part.left + pin.x, y: part.top + pin.y };
  }
  const cx = def.width / 2;
  const cy = def.height / 2;
  const dx = pin.x - cx;
  const dy = pin.y - cy;
  const rx = dx * Math.cos(rot) - dy * Math.sin(rot);
  const ry = dx * Math.sin(rot) + dy * Math.cos(rot);
  return { x: part.left + cx + rx, y: part.top + cy + ry };
}

export function getResistorColorBands(ohms: number): [string, string, string, string] {
  const digitColors = [
    '#1f1f1f', // 0 Black
    '#7c3f1d', // 1 Brown
    '#d62828', // 2 Red
    '#f77f00', // 3 Orange
    '#fcbf49', // 4 Yellow
    '#2a9d4f', // 5 Green
    '#277da1', // 6 Blue
    '#7b2cbf', // 7 Violet
    '#8d99ae', // 8 Grey
    '#f8f9fa', // 9 White
  ];
  const value = Math.max(1, Math.round(ohms));
  const exp = Math.floor(Math.log10(value));
  const normalized = value / Math.pow(10, Math.max(0, exp - 1));
  const twoDigits = Math.min(99, Math.max(10, Math.round(normalized)));
  const d1 = Math.floor(twoDigits / 10);
  const d2 = twoDigits % 10;
  const multIndex = Math.max(0, Math.min(9, exp - 1));
  return [
    digitColors[d1] || digitColors[2],
    digitColors[d2] || digitColors[2],
    digitColors[multIndex] || digitColors[1],
    '#d4a843', // 5% Gold tolerance band
  ];
}

export function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(ohms % 1_000_000 === 0 ? 0 : 1)}MΩ`;
  if (ohms >= 1_000) return `${(ohms / 1_000).toFixed(ohms % 1_000 === 0 ? 0 : 1)}kΩ`;
  return `${Math.round(ohms)}Ω`;
}
