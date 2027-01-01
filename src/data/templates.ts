import { StarterTemplate } from '../types/simulator';

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'traffic-light',
    name: 'Traffic Light',
    tagline: 'Red (D13) → Yellow (D12) → Green (D11) sequencer',
    difficulty: 'Beginner',
    code: `// VoltUno — Traffic Light Sequencer
// Cycles Red (D13) -> Yellow (D12) -> Green (D11) LEDs

const int RED_PIN = 13;
const int YELLOW_PIN = 12;
const int GREEN_PIN = 11;

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("VoltUno Traffic Light Ready");
}

void loop() {
  // Red: Stop
  digitalWrite(RED_PIN, HIGH);
  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(GREEN_PIN, LOW);
  Serial.println("PHASE: RED (STOP)");
  delay(2000);

  // Yellow: Get Ready
  digitalWrite(RED_PIN, LOW);
  digitalWrite(YELLOW_PIN, HIGH);
  digitalWrite(GREEN_PIN, LOW);
  Serial.println("PHASE: YELLOW (READY)");
  delay(1000);

  // Green: Go
  digitalWrite(RED_PIN, LOW);
  digitalWrite(YELLOW_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  Serial.println("PHASE: GREEN (GO)");
  delay(2000);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 40, top: 120, rotate: 0 },
        { id: 'rR', type: 'resistor', left: 356, top: 90, rotate: 0, attrs: { value: 220 } },
        { id: 'rY', type: 'resistor', left: 356, top: 184, rotate: 0, attrs: { value: 220 } },
        { id: 'rG', type: 'resistor', left: 356, top: 278, rotate: 0, attrs: { value: 220 } },
        { id: 'ledR', type: 'led', left: 472, top: 64, rotate: 0, attrs: { color: 'red' } },
        { id: 'ledY', type: 'led', left: 472, top: 158, rotate: 0, attrs: { color: 'yellow' } },
        { id: 'ledG', type: 'led', left: 472, top: 252, rotate: 0, attrs: { color: 'green' } },
      ],
      connections: [
        { id: 'w1', from: 'uno:13', to: 'rR:1', color: '#E03B16' },
        { id: 'w2', from: 'rR:2', to: 'ledR:A', color: '#E03B16' },
        { id: 'w3', from: 'uno:12', to: 'rY:1', color: '#CCFF00' },
        { id: 'w4', from: 'rY:2', to: 'ledY:A', color: '#CCFF00' },
        { id: 'w5', from: 'uno:11', to: 'rG:1', color: '#22c55e' },
        { id: 'w6', from: 'rG:2', to: 'ledG:A', color: '#22c55e' },
        { id: 'w7', from: 'ledR:C', to: 'ledY:C', color: '#222222' },
        { id: 'w8', from: 'ledY:C', to: 'ledG:C', color: '#222222' },
        { id: 'w9', from: 'ledG:C', to: 'uno:GND.2', color: '#222222' },
      ],
    },
  },
  {
    id: 'blink',
    name: 'Blink',
    tagline: 'Blinks onboard L & external LED with Serial heartbeat',
    difficulty: 'Beginner',
    code: `// VoltUno — Blink Starter
// Drives both the onboard L LED and an external LED on D13

const int LED_PIN = 13;
int pulseCount = 0;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("VoltUno Blink initialized.");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  pulseCount++;
  Serial.print("LED: HIGH | Pulse #");
  Serial.println(pulseCount);
  delay(650);

  digitalWrite(LED_PIN, LOW);
  Serial.println("LED: LOW");
  delay(650);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 160, top: 210, rotate: 0 },
        { id: 'led1', type: 'led', left: 266, top: 44, rotate: 0, attrs: { color: 'red' } },
        { id: 'r1', type: 'resistor', left: 146, top: 96, rotate: 0, attrs: { value: 220 } },
      ],
      connections: [
        { id: 'w1', from: 'uno:13', to: 'led1:A', color: '#E03B16' },
        { id: 'w2', from: 'led1:C', to: 'r1:2', color: '#222222' },
        { id: 'w3', from: 'r1:1', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'servo-sweep',
    name: 'Servo Sweep',
    tagline: 'Smoothly sweeps SG90 servo 0°–180° & plots angle',
    difficulty: 'Beginner',
    code: `// VoltUno — Servo Sweep Demo
// Open Serial Plotter to see the live angle waveform!

#include <Servo.h>

Servo arm;
int pos = 0;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
  Serial.println("Servo sweep started on D9");
}

void loop() {
  for (pos = 0; pos <= 180; pos += 5) {
    arm.write(pos);
    Serial.print("Angle:");
    Serial.println(pos);
    delay(45);
  }
  for (pos = 180; pos >= 0; pos -= 5) {
    arm.write(pos);
    Serial.print("Angle:");
    Serial.println(pos);
    delay(45);
  }
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 120, top: 210, rotate: 0 },
        { id: 'servo1', type: 'servo', left: 320, top: 44, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'servo1:PWM', to: 'uno:9', color: '#f97316' },
        { id: 'w2', from: 'servo1:V+', to: 'uno:5V', color: '#E03B16' },
        { id: 'w3', from: 'servo1:GND', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'ultrasonic-distance',
    name: 'Ultrasonic Distance',
    tagline: 'HC-SR04 sonar distance alert with LED & piezo buzzer',
    difficulty: 'Intermediate',
    code: `// VoltUno — Ultrasonic Proximity Alert
// Adjust the HC-SR04 distance slider while running!

const int TRIG_PIN = 9;
const int ECHO_PIN = 10;
const int LED_PIN = 7;
const int BUZZER_PIN = 6;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH);
  int distanceCm = duration * 0.034 / 2;

  Serial.print("Distance:");
  Serial.println(distanceCm);

  if (distanceCm < 35) {
    digitalWrite(LED_PIN, HIGH);
    int freq = map(distanceCm, 2, 35, 1400, 520);
    tone(BUZZER_PIN, freq, 140);
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
  }

  delay(220);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 150, top: 225, rotate: 0 },
        { id: 'sonar1', type: 'ultrasonic', left: 170, top: 38, rotate: 0 },
        { id: 'ledWarn', type: 'led', left: 376, top: 52, rotate: 0, attrs: { color: 'red' } },
        { id: 'buzz1', type: 'buzzer', left: 454, top: 44, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'sonar1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w2', from: 'sonar1:GND', to: 'uno:GND.1', color: '#222222' },
        { id: 'w3', from: 'sonar1:TRIG', to: 'uno:9', color: '#CCFF00' },
        { id: 'w4', from: 'sonar1:ECHO', to: 'uno:10', color: '#3b82f6' },
        { id: 'w5', from: 'uno:7', to: 'ledWarn:A', color: '#E03B16' },
        { id: 'w6', from: 'ledWarn:C', to: 'uno:GND.2', color: '#222222' },
        { id: 'w7', from: 'uno:6', to: 'buzz1:1', color: '#f97316' },
        { id: 'w8', from: 'buzz1:2', to: 'uno:GND.3', color: '#222222' },
      ],
    },
  },
  {
    id: 'button-led',
    name: 'Button LED',
    tagline: 'Interactive pushbutton toggles glowing green LED',
    difficulty: 'Beginner',
    code: `// VoltUno — Pushbutton LED Control
// Click & hold the tactile button on the canvas while simulating!

const int BTN_PIN = 2;
const int LED_PIN = 13;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Press the pushbutton to light the LED.");
}

void loop() {
  int pressed = (digitalRead(BTN_PIN) == LOW);

  if (pressed) {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("Button: PRESSED -> LED ON");
  } else {
    digitalWrite(LED_PIN, LOW);
  }

  delay(80);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 150, top: 205, rotate: 0 },
        { id: 'btn1', type: 'pushbutton', left: 416, top: 58, rotate: 0 },
        { id: 'led1', type: 'led', left: 222, top: 48, rotate: 0, attrs: { color: 'green' } },
      ],
      connections: [
        { id: 'w1', from: 'uno:2', to: 'btn1:1.l', color: '#3b82f6' },
        { id: 'w2', from: 'btn1:2.r', to: 'uno:GND.2', color: '#222222' },
        { id: 'w3', from: 'uno:13', to: 'led1:A', color: '#22c55e' },
        { id: 'w4', from: 'led1:C', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'pot-dimmer',
    name: 'Potentiometer Dimmer',
    tagline: 'Analog knob smoothly dims PWM LED & drives DC motor',
    difficulty: 'Intermediate',
    code: `// VoltUno — Analog Potentiometer Dimmer & Motor Speed
// Drag the potentiometer knob to control LED glow & rotor speed!

const int POT_PIN = A0;
const int LED_PIN = 9;
const int MOTOR_PIN = 5;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(MOTOR_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int raw = analogRead(POT_PIN);
  int pwm = map(raw, 0, 1023, 0, 255);

  analogWrite(LED_PIN, pwm);
  analogWrite(MOTOR_PIN, pwm);

  Serial.print("Raw:");
  Serial.print(raw);
  Serial.print(" PWM:");
  Serial.println(pwm);

  delay(80);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 150, top: 215, rotate: 0 },
        { id: 'pot1', type: 'potentiometer', left: 468, top: 252, rotate: 0 },
        { id: 'ledBlue', type: 'led', left: 260, top: 44, rotate: 0, attrs: { color: 'blue' } },
        { id: 'motor1', type: 'dc-motor', left: 384, top: 30, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'pot1:SIG', to: 'uno:A0', color: '#CCFF00' },
        { id: 'w2', from: 'pot1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w3', from: 'pot1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w4', from: 'uno:9', to: 'ledBlue:A', color: '#3b82f6' },
        { id: 'w5', from: 'ledBlue:C', to: 'uno:GND.1', color: '#222222' },
        { id: 'w6', from: 'uno:5', to: 'motor1:1', color: '#f97316' },
        { id: 'w7', from: 'motor1:2', to: 'uno:GND.3', color: '#222222' },
      ],
    },
  },
];
