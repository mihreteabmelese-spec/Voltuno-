export type ThemeMode = 'dark' | 'light';

export type ComponentCategory = 'outputs' | 'inputs' | 'sensors' | 'prototyping';

export type ComponentType =
  | 'arduino-uno'
  | 'led'
  | 'rgb-led'
  | 'buzzer'
  | 'seven-seg'
  | 'lcd1602'
  | 'servo'
  | 'dc-motor'
  | 'pushbutton'
  | 'slide-switch'
  | 'potentiometer'
  | 'keypad4x4'
  | 'ultrasonic'
  | 'dht22'
  | 'ldr'
  | 'pir'
  | 'resistor'
  | 'breadboard';

export type LedColor = 'red' | 'green' | 'blue' | 'yellow' | 'white';

export type WireColor =
  | '#E03B16' // Red/Siena Orange
  | '#222222' // Black
  | '#22c55e' // Green
  | '#3b82f6' // Blue
  | '#CCFF00' // Yellow/Lime
  | '#f97316' // Orange
  | '#FFFCFC'; // White

export interface PinDef {
  id: string; // e.g. '13', 'GND.1', 'A', 'C', 'VCC'
  label: string;
  x: number; // local px relative to part top-left
  y: number; // local px relative to part top-left
  side?: 'top' | 'bottom' | 'left' | 'right';
}

export interface ComponentDefinition {
  type: ComponentType;
  name: string;
  shortName: string;
  category: ComponentCategory | 'board';
  description: string;
  width: number;
  height: number;
  pins: PinDef[];
  defaultAttrs?: Record<string, string | number | boolean>;
  keywords: string[];
}

export interface DiagramPart {
  id: string;
  type: ComponentType;
  left: number;
  top: number;
  rotate?: number;
  attrs?: Record<string, string | number | boolean>;
}

export interface WireConnection {
  id: string;
  from: string; // "partId:pinId"
  to: string;   // "partId:pinId"
  color: string;
  waypoints?: Array<{ x: number; y: number }>;
}

export interface DiagramData {
  version: number;
  author: string;
  editor: string;
  parts: DiagramPart[];
  connections: WireConnection[];
}

export interface SerialEntry {
  id: number;
  text: string;
  timestamp: number;
  direction: 'rx' | 'tx' | 'sys' | 'err';
}

export interface PlotterSample {
  time: number; // ms since start
  values: Record<string, number>;
}

export interface StarterTemplate {
  id: string;
  name: string;
  tagline: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Sensors';
  code: string;
  diagram: DiagramData;
}

export interface LibraryItem {
  id: string;
  name: string;
  author: string;
  version: string;
  header: string;
  description: string;
  category: string;
  installedByDefault?: boolean;
}

export interface PartRuntimeState {
  // LEDs
  brightness?: number; // 0..1
  rgb?: [number, number, number]; // each 0..1
  // Buzzer
  toneFreq?: number; // Hz, 0 = off
  // Servo
  angle?: number; // 0..180
  // DC Motor
  speed?: number; // 0..1
  // 7-Segment (bits: a,b,c,d,e,f,g,dp)
  segments?: Record<string, boolean>;
  // LCD 16x2
  lcdLines?: [string, string];
  lcdBacklight?: boolean;
  // Interactive user inputs
  pressed?: boolean; // pushbutton
  switchOn?: boolean; // slide switch
  potValue?: number; // 0..1023
  distanceCm?: number; // HC-SR04: 2..400
  temperature?: number; // DHT22: -40..80
  humidity?: number; // DHT22: 0..100
  lightLevel?: number; // LDR: 0..100
  motionDetected?: boolean; // PIR
  lastKey?: string | null; // Keypad 4x4
  activeKey?: string | null;
}

export interface UnoLedState {
  on: boolean;
  l: number; // 0..1 (pin 13)
  tx: number; // 0..1
  rx: number; // 0..1
}

export interface PinElectricalState {
  mode: 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP';
  digital: 0 | 1;
  pwm: number; // 0..255
  analog: number; // 0..1023
}

export interface SimulationSnapshot {
  running: boolean;
  paused: boolean;
  elapsedMs: number;
  unoLeds: UnoLedState;
  pins: Record<string, PinElectricalState>;
  parts: Record<string, PartRuntimeState>;
  error: string | null;
  errorLine: number | null;
  statusText: string;
}

export const WIRE_COLOR_OPTIONS: Array<{ name: string; hex: string }> = [
  { name: 'Red', hex: '#E03B16' },
  { name: 'Black', hex: '#222222' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Yellow', hex: '#CCFF00' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'White', hex: '#FFFCFC' },
];

export const LED_COLOR_MAP: Record<
  LedColor,
  { core: string; body: string; glow: string; dark: string; label: string }
> = {
  red: {
    core: '#ffece8',
    body: '#ff3b2f',
    glow: '#E03B16',
    dark: '#6e1912',
    label: 'Red',
  },
  green: {
    core: '#ecfff0',
    body: '#22e066',
    glow: '#16c958',
    dark: '#104e28',
    label: 'Green',
  },
  blue: {
    core: '#eaf6ff',
    body: '#2da4ff',
    glow: '#1f8cff',
    dark: '#123d66',
    label: 'Blue',
  },
  yellow: {
    core: '#fbffd6',
    body: '#CCFF00',
    glow: '#c8f500',
    dark: '#576800',
    label: 'Yellow',
  },
  white: {
    core: '#ffffff',
    body: '#f4f6fa',
    glow: '#e5efff',
    dark: '#5a6069',
    label: 'White',
  },
};
