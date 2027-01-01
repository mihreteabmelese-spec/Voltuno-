import { StarterTemplate } from '../types/simulator';

export const STARTER_TEMPLATES: StarterTemplate[] = [
  // =========================================================================
  // BEGINNER (LEDs & Inputs)
  // =========================================================================
  {
    id: 'traffic-light',
    name: 'Traffic Light',
    tagline: 'Red (D13), Yellow (D12), Green (D11) intersection sequencer',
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
      author: 'Midaso Edasa Busho',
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
    name: 'Blink LED',
    tagline: 'Classic onboard Pin 13 + external LED blinking every 500ms',
    difficulty: 'Beginner',
    code: `// VoltUno — Blink LED
// Drives both the onboard L LED and an external LED on D13 every 500ms

const int LED_PIN = 13;
int pulseCount = 0;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("VoltUno Blink initialized (500ms interval)");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  pulseCount++;
  Serial.print("LED: HIGH | Pulse #");
  Serial.println(pulseCount);
  delay(500);

  digitalWrite(LED_PIN, LOW);
  Serial.println("LED: LOW");
  delay(500);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 150, top: 210, rotate: 0 },
        { id: 'r1', type: 'resistor', left: 146, top: 96, rotate: 0, attrs: { value: 220 } },
        { id: 'led1', type: 'led', left: 268, top: 44, rotate: 0, attrs: { color: 'red' } },
      ],
      connections: [
        { id: 'w1', from: 'uno:13', to: 'r1:1', color: '#E03B16' },
        { id: 'w2', from: 'r1:2', to: 'led1:A', color: '#E03B16' },
        { id: 'w3', from: 'led1:C', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'button-led',
    name: 'Pushbutton Toggle LED',
    tagline: 'Press pushbutton (D2) to toggle LED ON/OFF with debounce',
    difficulty: 'Beginner',
    code: `// VoltUno — Pushbutton Toggle LED (Software Debounce)
// Click the tactile pushbutton on the canvas to latch the LED ON or OFF!

const int BTN_PIN = 2;
const int LED_PIN = 13;

int ledState = LOW;
int lastReading = HIGH;
int stableState = HIGH;
long lastDebounceMs = 0;
const long DEBOUNCE_DELAY = 40;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, ledState);
  Serial.begin(9600);
  Serial.println("Click the pushbutton to toggle LED ON/OFF.");
}

void loop() {
  int reading = digitalRead(BTN_PIN);

  if (reading != lastReading) {
    lastDebounceMs = millis();
  }

  if ((millis() - lastDebounceMs) > DEBOUNCE_DELAY) {
    if (reading != stableState) {
      stableState = reading;
      if (stableState == LOW) {
        ledState = !ledState;
        digitalWrite(LED_PIN, ledState);
        Serial.println(ledState ? "Toggled -> LED ON" : "Toggled -> LED OFF");
      }
    }
  }

  lastReading = reading;
  delay(15);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 140, top: 210, rotate: 0 },
        { id: 'r1', type: 'resistor', left: 112, top: 96, rotate: 0, attrs: { value: 220 } },
        { id: 'led1', type: 'led', left: 236, top: 46, rotate: 0, attrs: { color: 'green' } },
        { id: 'btn1', type: 'pushbutton', left: 404, top: 58, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'uno:13', to: 'r1:1', color: '#22c55e' },
        { id: 'w2', from: 'r1:2', to: 'led1:A', color: '#22c55e' },
        { id: 'w3', from: 'led1:C', to: 'uno:GND.1', color: '#222222' },
        { id: 'w4', from: 'uno:2', to: 'btn1:1.l', color: '#3b82f6' },
        { id: 'w5', from: 'btn1:2.r', to: 'uno:GND.2', color: '#222222' },
      ],
    },
  },
  {
    id: 'led-chaser',
    name: 'LED Chaser (Knight Rider)',
    tagline: '5 LEDs wired to D8–D12 sweeping back and forth smoothly',
    difficulty: 'Beginner',
    code: `// VoltUno — LED Chaser (Knight Rider Scanner)
// Sweeps 5 LEDs smoothly across digital pins D8 through D12

int ledPins[] = {8, 9, 10, 11, 12};
int pinCount = 5;

void setup() {
  for (int i = 0; i < pinCount; i++) {
    pinMode(ledPins[i], OUTPUT);
  }
  Serial.begin(9600);
  Serial.println("Knight Rider LED Chaser started (D8-D12)");
}

void loop() {
  for (int i = 0; i < pinCount; i++) {
    digitalWrite(ledPins[i], HIGH);
    Serial.print("Active LED: D");
    Serial.println(ledPins[i]);
    delay(110);
    digitalWrite(ledPins[i], LOW);
  }

  for (int i = pinCount - 2; i >= 1; i--) {
    digitalWrite(ledPins[i], HIGH);
    Serial.print("Active LED: D");
    Serial.println(ledPins[i]);
    delay(110);
    digitalWrite(ledPins[i], LOW);
  }
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 236, rotate: 0 },
        { id: 'led1', type: 'led', left: 82, top: 24, rotate: 0, attrs: { color: 'red' } },
        { id: 'led2', type: 'led', left: 154, top: 24, rotate: 0, attrs: { color: 'red' } },
        { id: 'led3', type: 'led', left: 226, top: 24, rotate: 0, attrs: { color: 'red' } },
        { id: 'led4', type: 'led', left: 298, top: 24, rotate: 0, attrs: { color: 'red' } },
        { id: 'led5', type: 'led', left: 370, top: 24, rotate: 0, attrs: { color: 'red' } },
        { id: 'r1', type: 'resistor', left: 64, top: 126, rotate: 90, attrs: { value: 220 } },
        { id: 'r2', type: 'resistor', left: 136, top: 126, rotate: 90, attrs: { value: 220 } },
        { id: 'r3', type: 'resistor', left: 208, top: 126, rotate: 90, attrs: { value: 220 } },
        { id: 'r4', type: 'resistor', left: 280, top: 126, rotate: 90, attrs: { value: 220 } },
        { id: 'r5', type: 'resistor', left: 352, top: 126, rotate: 90, attrs: { value: 220 } },
      ],
      connections: [
        { id: 'w1', from: 'uno:8', to: 'r1:2', color: '#E03B16' },
        { id: 'w2', from: 'r1:1', to: 'led1:A', color: '#E03B16' },
        { id: 'w3', from: 'uno:9', to: 'r2:2', color: '#f97316' },
        { id: 'w4', from: 'r2:1', to: 'led2:A', color: '#f97316' },
        { id: 'w5', from: 'uno:10', to: 'r3:2', color: '#CCFF00' },
        { id: 'w6', from: 'r3:1', to: 'led3:A', color: '#CCFF00' },
        { id: 'w7', from: 'uno:11', to: 'r4:2', color: '#22c55e' },
        { id: 'w8', from: 'r4:1', to: 'led4:A', color: '#22c55e' },
        { id: 'w9', from: 'uno:12', to: 'r5:2', color: '#3b82f6' },
        { id: 'w10', from: 'r5:1', to: 'led5:A', color: '#3b82f6' },
        { id: 'w11', from: 'led1:C', to: 'led2:C', color: '#222222' },
        { id: 'w12', from: 'led2:C', to: 'led3:C', color: '#222222' },
        { id: 'w13', from: 'led3:C', to: 'led4:C', color: '#222222' },
        { id: 'w14', from: 'led4:C', to: 'led5:C', color: '#222222' },
        { id: 'w15', from: 'led5:C', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'pot-dimmer',
    name: 'Potentiometer LED Dimmer',
    tagline: 'Analog knob dims PWM LED (D9) & logs live readings to Serial',
    difficulty: 'Beginner',
    code: `// VoltUno — Potentiometer LED Dimmer
// Drag the potentiometer slider on the canvas to fade the LED via PWM!

const int POT_PIN = A0;
const int LED_PIN = 9;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Turn the potentiometer knob to dim the LED.");
}

void loop() {
  int raw = analogRead(POT_PIN);
  int pwm = map(raw, 0, 1023, 0, 255);

  analogWrite(LED_PIN, pwm);

  Serial.print("Raw:");
  Serial.print(raw);
  Serial.print(" PWM:");
  Serial.println(pwm);

  delay(80);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 140, top: 210, rotate: 0 },
        { id: 'r1', type: 'resistor', left: 144, top: 94, rotate: 0, attrs: { value: 220 } },
        { id: 'ledBlue', type: 'led', left: 266, top: 44, rotate: 0, attrs: { color: 'blue' } },
        { id: 'pot1', type: 'potentiometer', left: 458, top: 252, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'pot1:SIG', to: 'uno:A0', color: '#CCFF00' },
        { id: 'w2', from: 'pot1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w3', from: 'pot1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w4', from: 'uno:9', to: 'r1:1', color: '#3b82f6' },
        { id: 'w5', from: 'r1:2', to: 'ledBlue:A', color: '#3b82f6' },
        { id: 'w6', from: 'ledBlue:C', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'rgb-mood-lamp',
    name: 'RGB Mood Lamp',
    tagline: 'RGB LED smoothly cycling rainbow colors via PWM on D9, D10, D11',
    difficulty: 'Beginner',
    code: `// VoltUno — RGB Mood Lamp
// Smoothly cross-fades Red (D9), Green (D10), and Blue (D11) channels via PWM

const int RED_PIN = 9;
const int GREEN_PIN = 10;
const int BLUE_PIN = 11;

int stepIdx = 0;

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("RGB Rainbow Mood Lamp Active");
}

void setColor(int r, int g, int b) {
  analogWrite(RED_PIN, r);
  analogWrite(GREEN_PIN, g);
  analogWrite(BLUE_PIN, b);
}

void loop() {
  // Smooth rainbow wheel (0..255 phase)
  int phase = (stepIdx % 256);
  int r = 0;
  int g = 0;
  int b = 0;

  if (phase < 85) {
    r = 255 - phase * 3;
    g = phase * 3;
    b = 0;
  } else if (phase < 170) {
    int p = phase - 85;
    r = 0;
    g = 255 - p * 3;
    b = p * 3;
  } else {
    int p = phase - 170;
    r = p * 3;
    g = 0;
    b = 255 - p * 3;
  }

  setColor(r, g, b);

  if (stepIdx % 16 == 0) {
    Serial.print("R:");
    Serial.print(r);
    Serial.print(" G:");
    Serial.print(g);
    Serial.print(" B:");
    Serial.println(b);
  }

  stepIdx += 4;
  delay(45);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 140, top: 228, rotate: 0 },
        { id: 'rgb1', type: 'rgb-led', left: 244, top: 32, rotate: 0 },
        { id: 'rR', type: 'resistor', left: 162, top: 132, rotate: 90, attrs: { value: 220 } },
        { id: 'rG', type: 'resistor', left: 236, top: 132, rotate: 90, attrs: { value: 220 } },
        { id: 'rB', type: 'resistor', left: 310, top: 132, rotate: 90, attrs: { value: 220 } },
      ],
      connections: [
        { id: 'w1', from: 'rgb1:R', to: 'rR:1', color: '#E03B16' },
        { id: 'w2', from: 'rR:2', to: 'uno:9', color: '#E03B16' },
        { id: 'w3', from: 'rgb1:G', to: 'rG:1', color: '#22c55e' },
        { id: 'w4', from: 'rG:2', to: 'uno:10', color: '#22c55e' },
        { id: 'w5', from: 'rgb1:B', to: 'rB:1', color: '#3b82f6' },
        { id: 'w6', from: 'rB:2', to: 'uno:11', color: '#3b82f6' },
        { id: 'w7', from: 'rgb1:COM', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },

  // =========================================================================
  // INTERMEDIATE (Sound, Motion & Displays)
  // =========================================================================
  {
    id: 'piezo-melody',
    name: 'Piezo Buzzer Melody',
    tagline: 'Multi-note Ode to Joy melody with tone() & sound-wave pulses',
    difficulty: 'Intermediate',
    code: `// VoltUno — Piezo Buzzer Melody (Ode to Joy)
// Unmute the speaker icon on the canvas toolbar to hear the synth audio!

const int BUZZER_PIN = 8;

// Frequencies in Hz (E4, F4, G4, D4, C4)
int melody[] = {
  330, 330, 349, 392,
  392, 349, 330, 294,
  262, 262, 294, 330,
  330, 294, 294
};

int noteDurations[] = {
  300, 300, 300, 300,
  300, 300, 300, 300,
  300, 300, 300, 300,
  450, 180, 550
};

int totalNotes = 15;

void setup() {
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Playing Ode to Joy on Piezo Buzzer (D8)...");
}

void loop() {
  for (int i = 0; i < totalNotes; i++) {
    int freq = melody[i];
    int dur = noteDurations[i];
    tone(BUZZER_PIN, freq, dur);
    Serial.print("NoteHz:");
    Serial.println(freq);
    delay(dur + 80);
    noTone(BUZZER_PIN);
  }
  delay(900);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 140, top: 210, rotate: 0 },
        { id: 'buzz1', type: 'buzzer', left: 242, top: 46, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'uno:8', to: 'buzz1:1', color: '#f97316' },
        { id: 'w2', from: 'buzz1:2', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'servo-sweep',
    name: 'Servo Sweep',
    tagline: 'Smoothly sweeps SG90 servo 0°–180° & plots live angle',
    difficulty: 'Intermediate',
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
      author: 'Midaso Edasa Busho',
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
    id: 'knob-servo',
    name: 'Knob-Controlled Servo',
    tagline: 'Potentiometer directly steers SG90 Servo angle (0°–180°)',
    difficulty: 'Intermediate',
    code: `// VoltUno — Knob-Controlled Servo
// Drag the potentiometer dial on the canvas to steer the Servo horn in real time!

#include <Servo.h>

Servo arm;
const int POT_PIN = A0;

void setup() {
  arm.attach(9);
  Serial.begin(9600);
  Serial.println("Knob-Controlled Servo Ready (A0 -> D9)");
}

void loop() {
  int raw = analogRead(POT_PIN);
  int angle = map(raw, 0, 1023, 0, 180);

  arm.write(angle);

  Serial.print("Raw:");
  Serial.print(raw);
  Serial.print(" Angle:");
  Serial.println(angle);

  delay(55);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 120, top: 215, rotate: 0 },
        { id: 'servo1', type: 'servo', left: 276, top: 44, rotate: 0 },
        { id: 'pot1', type: 'potentiometer', left: 454, top: 252, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'pot1:SIG', to: 'uno:A0', color: '#CCFF00' },
        { id: 'w2', from: 'pot1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w3', from: 'pot1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w4', from: 'servo1:PWM', to: 'uno:9', color: '#f97316' },
        { id: 'w5', from: 'servo1:V+', to: 'uno:5V', color: '#E03B16' },
        { id: 'w6', from: 'servo1:GND', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'seven-seg-countdown',
    name: '7-Segment Countdown Timer',
    tagline: 'Counts down 9 → 0 on 7-segment display & beeps at zero',
    difficulty: 'Intermediate',
    code: `// VoltUno — 7-Segment Countdown Timer (9 -> 0)
// Displays digits 9 down to 0 on pins D2..D8 and sounds buzzer on D10 at 0

int segPins[] = {2, 3, 4, 5, 6, 7, 8}; // A, B, C, D, E, F, G
// Bitmasks for digits 0..9 (bit0=A .. bit6=G)
int digitMasks[] = {63, 6, 91, 79, 102, 109, 125, 7, 127, 111};
const int BUZZER_PIN = 10;

void showDigit(int d) {
  int mask = digitMasks[d];
  for (int i = 0; i < 7; i++) {
    digitalWrite(segPins[i], (mask >> i) & 1);
  }
}

void setup() {
  for (int i = 0; i < 7; i++) {
    pinMode(segPins[i], OUTPUT);
  }
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("7-Segment Countdown Timer Ready");
}

void loop() {
  for (int count = 9; count >= 0; count--) {
    showDigit(count);
    Serial.print("Countdown: ");
    Serial.println(count);

    if (count == 0) {
      tone(BUZZER_PIN, 1046, 380);
      Serial.println("TIME UP! Beep!");
      delay(1100);
      noTone(BUZZER_PIN);
    } else {
      delay(750);
    }
  }
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 224, rotate: 0 },
        { id: 'seg1', type: 'seven-seg', left: 210, top: 38, rotate: 0 },
        { id: 'buzz1', type: 'buzzer', left: 374, top: 48, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'uno:2', to: 'seg1:A', color: '#E03B16' },
        { id: 'w2', from: 'uno:3', to: 'seg1:B', color: '#f97316' },
        { id: 'w3', from: 'uno:4', to: 'seg1:C', color: '#CCFF00' },
        { id: 'w4', from: 'uno:5', to: 'seg1:D', color: '#22c55e' },
        { id: 'w5', from: 'uno:6', to: 'seg1:E', color: '#3b82f6' },
        { id: 'w6', from: 'uno:7', to: 'seg1:F', color: '#FFFCFC' },
        { id: 'w7', from: 'uno:8', to: 'seg1:G', color: '#E03B16' },
        { id: 'w8', from: 'seg1:COM.2', to: 'uno:GND.1', color: '#222222' },
        { id: 'w9', from: 'uno:10', to: 'buzz1:1', color: '#CCFF00' },
        { id: 'w10', from: 'buzz1:2', to: 'uno:GND.2', color: '#222222' },
      ],
    },
  },
  {
    id: 'lcd-welcome-counter',
    name: '16x2 I2C LCD Welcome & Counter',
    tagline: 'Displays "VoltUno Ready!" & live uptime seconds over I2C',
    difficulty: 'Intermediate',
    code: `// VoltUno — 16x2 I2C LCD Welcome & Live Uptime Counter
// Wired over I2C (SDA -> A4, SCL -> A5)

#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
int seconds = 0;

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("VoltUno Ready!  ");

  Serial.begin(9600);
  Serial.println("16x2 I2C LCD initialized at 0x27");
}

void loop() {
  lcd.setCursor(0, 1);
  lcd.print("Uptime: ");
  lcd.print(seconds);
  lcd.print("s     ");

  Serial.print("Uptime:");
  Serial.println(seconds);

  seconds++;
  delay(1000);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 100, top: 205, rotate: 0 },
        { id: 'lcd1', type: 'lcd1602', left: 184, top: 38, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'lcd1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w2', from: 'lcd1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w3', from: 'lcd1:SDA', to: 'uno:A4', color: '#22c55e' },
        { id: 'w4', from: 'lcd1:SCL', to: 'uno:A5', color: '#3b82f6' },
      ],
    },
  },

  // =========================================================================
  // SENSORS & SMART SYSTEMS
  // =========================================================================
  {
    id: 'ultrasonic-parking',
    name: 'Ultrasonic Parking Sensor',
    tagline: 'HC-SR04 zone LEDs (Green/Yellow/Red) + fast buzzer beeps',
    difficulty: 'Sensors',
    code: `// VoltUno — Ultrasonic Parking Sensor (HC-SR04)
// Drag the HC-SR04 distance slider while simulating:
// > 30cm: Green SAFE | 15-30cm: Yellow CAUTION | < 15cm: Red + Fast Beeps

const int TRIG_PIN = 9;
const int ECHO_PIN = 10;
const int GREEN_PIN = 4;
const int YELLOW_PIN = 5;
const int RED_PIN = 6;
const int BUZZER_PIN = 7;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(RED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Ultrasonic Parking Sensor Ready");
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
  Serial.print(distanceCm);
  Serial.println(" cm");

  if (distanceCm > 30) {
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(RED_PIN, LOW);
    noTone(BUZZER_PIN);
    delay(220);
  } else if (distanceCm >= 15) {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(YELLOW_PIN, HIGH);
    digitalWrite(RED_PIN, LOW);
    tone(BUZZER_PIN, 680, 90);
    delay(280);
  } else {
    digitalWrite(GREEN_PIN, LOW);
    digitalWrite(YELLOW_PIN, LOW);
    digitalWrite(RED_PIN, HIGH);
    tone(BUZZER_PIN, 1320, 70);
    delay(130);
  }
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 230, rotate: 0 },
        { id: 'sonar1', type: 'ultrasonic', left: 130, top: 44, rotate: 0 },
        { id: 'ledG', type: 'led', left: 300, top: 48, rotate: 0, attrs: { color: 'green' } },
        { id: 'ledY', type: 'led', left: 358, top: 48, rotate: 0, attrs: { color: 'yellow' } },
        { id: 'ledR', type: 'led', left: 416, top: 48, rotate: 0, attrs: { color: 'red' } },
        { id: 'buzz1', type: 'buzzer', left: 484, top: 42, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'sonar1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w2', from: 'sonar1:GND', to: 'uno:GND.1', color: '#222222' },
        { id: 'w3', from: 'sonar1:TRIG', to: 'uno:9', color: '#CCFF00' },
        { id: 'w4', from: 'sonar1:ECHO', to: 'uno:10', color: '#3b82f6' },
        { id: 'w5', from: 'uno:4', to: 'ledG:A', color: '#22c55e' },
        { id: 'w6', from: 'uno:5', to: 'ledY:A', color: '#CCFF00' },
        { id: 'w7', from: 'uno:6', to: 'ledR:A', color: '#E03B16' },
        { id: 'w8', from: 'ledG:C', to: 'ledY:C', color: '#222222' },
        { id: 'w9', from: 'ledY:C', to: 'ledR:C', color: '#222222' },
        { id: 'w10', from: 'ledR:C', to: 'uno:GND.2', color: '#222222' },
        { id: 'w11', from: 'uno:7', to: 'buzz1:1', color: '#f97316' },
        { id: 'w12', from: 'buzz1:2', to: 'uno:GND.3', color: '#222222' },
      ],
    },
  },
  {
    id: 'ldr-night-light',
    name: 'Smart Night Light (LDR)',
    tagline: 'Auto-activates bright LED when LDR ambient light drops low',
    difficulty: 'Sensors',
    code: `// VoltUno — Smart Night Light (LDR Photoresistor)
// Drag the LDR light slider below 40% to automatically switch on the night light!

const int LDR_PIN = A0;
const int LED_PIN = 13;
const int THRESHOLD = 420; // ~41% ambient light

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Smart Night Light active. Lower LDR slider to simulate dusk.");
}

void loop() {
  int lightRaw = analogRead(LDR_PIN);
  int lightPct = map(lightRaw, 0, 1023, 0, 100);

  if (lightRaw < THRESHOLD) {
    digitalWrite(LED_PIN, HIGH);
    Serial.print("LightPct:");
    Serial.print(lightPct);
    Serial.println(" -> DARK (Night Light ON)");
  } else {
    digitalWrite(LED_PIN, LOW);
    Serial.print("LightPct:");
    Serial.print(lightPct);
    Serial.println(" -> BRIGHT (Night Light OFF)");
  }

  delay(180);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 215, rotate: 0 },
        { id: 'r1', type: 'resistor', left: 132, top: 94, rotate: 0, attrs: { value: 220 } },
        { id: 'led1', type: 'led', left: 264, top: 44, rotate: 0, attrs: { color: 'white' } },
        { id: 'ldr1', type: 'ldr', left: 454, top: 256, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'ldr1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w2', from: 'ldr1:AO', to: 'uno:A0', color: '#CCFF00' },
        { id: 'w3', from: 'ldr1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w4', from: 'uno:13', to: 'r1:1', color: '#FFFCFC' },
        { id: 'w5', from: 'r1:2', to: 'led1:A', color: '#FFFCFC' },
        { id: 'w6', from: 'led1:C', to: 'uno:GND.1', color: '#222222' },
      ],
    },
  },
  {
    id: 'pir-security-alarm',
    name: 'Motion-Activated Security Alarm',
    tagline: 'PIR sensor triggers flashing Red LED, siren & Serial alert',
    difficulty: 'Sensors',
    code: `// VoltUno — Motion-Activated Security Alarm (PIR)
// Click "Trigger PIR" above the motion sensor while simulating!

const int PIR_PIN = 2;
const int LED_PIN = 13;
const int BUZZER_PIN = 8;

void setup() {
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Security System Armed. Monitoring PIR on D2...");
}

void loop() {
  int motion = digitalRead(PIR_PIN);

  if (motion == HIGH) {
    Serial.println("MOTION DETECTED! Triggering alarm...");
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 960, 140);
    delay(160);

    digitalWrite(LED_PIN, LOW);
    tone(BUZZER_PIN, 640, 140);
    delay(160);
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
    delay(120);
  }
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 222, rotate: 0 },
        { id: 'pir1', type: 'pir', left: 146, top: 44, rotate: 0 },
        { id: 'r1', type: 'resistor', left: 268, top: 96, rotate: 0, attrs: { value: 220 } },
        { id: 'ledAlarm', type: 'led', left: 386, top: 46, rotate: 0, attrs: { color: 'red' } },
        { id: 'buzz1', type: 'buzzer', left: 468, top: 44, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'pir1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w2', from: 'pir1:OUT', to: 'uno:2', color: '#CCFF00' },
        { id: 'w3', from: 'pir1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w4', from: 'uno:13', to: 'r1:1', color: '#E03B16' },
        { id: 'w5', from: 'r1:2', to: 'ledAlarm:A', color: '#E03B16' },
        { id: 'w6', from: 'ledAlarm:C', to: 'uno:GND.1', color: '#222222' },
        { id: 'w7', from: 'uno:8', to: 'buzz1:1', color: '#f97316' },
        { id: 'w8', from: 'buzz1:2', to: 'uno:GND.3', color: '#222222' },
      ],
    },
  },
  {
    id: 'dht22-weather-lcd',
    name: 'Digital Weather Station',
    tagline: 'Reads DHT22 Temp & Humidity sliders onto 16x2 I2C LCD & Serial',
    difficulty: 'Sensors',
    code: `// VoltUno — Digital Weather Station (DHT22 + 16x2 I2C LCD)
// Drag the Temperature and Humidity sliders on the DHT22 while running!

#include <DHT.h>
#include <LiquidCrystal_I2C.h>

DHT dht(2, DHT22);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  dht.begin();
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
  Serial.println("VoltUno Weather Station Initialized");
}

void loop() {
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(temp);
  lcd.print(" C     ");

  lcd.setCursor(0, 1);
  lcd.print("Hum:  ");
  lcd.print(hum);
  lcd.print(" %     ");

  Serial.print("Temp:");
  Serial.print(temp);
  Serial.print(" Humidity:");
  Serial.println(hum);

  delay(450);
}
`,
    diagram: {
      version: 1,
      author: 'Midaso Edasa Busho',
      editor: 'voltuno',
      parts: [
        { id: 'uno', type: 'arduino-uno', left: 130, top: 222, rotate: 0 },
        { id: 'dht1', type: 'dht22', left: 106, top: 48, rotate: 0 },
        { id: 'lcd1', type: 'lcd1602', left: 266, top: 42, rotate: 0 },
      ],
      connections: [
        { id: 'w1', from: 'dht1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w2', from: 'dht1:SDA', to: 'uno:2', color: '#CCFF00' },
        { id: 'w3', from: 'dht1:GND', to: 'uno:GND.1', color: '#222222' },
        { id: 'w4', from: 'lcd1:GND', to: 'uno:GND.2', color: '#222222' },
        { id: 'w5', from: 'lcd1:VCC', to: 'uno:5V', color: '#E03B16' },
        { id: 'w6', from: 'lcd1:SDA', to: 'uno:A4', color: '#22c55e' },
        { id: 'w7', from: 'lcd1:SCL', to: 'uno:A5', color: '#3b82f6' },
      ],
    },
  },
];
