export interface PinoutDocEntry {
  pin: string;
  type: 'Digital' | 'PWM' | 'Analog' | 'Power' | 'Control';
  voltage: string;
  function: string;
  notes: string;
}

export const UNO_PINOUT_DOCS: PinoutDocEntry[] = [
  { pin: 'D0 (RX)', type: 'Digital', voltage: '5V', function: 'Serial Receive', notes: 'Connected to USB-Serial bridge; avoid while debugging.' },
  { pin: 'D1 (TX)', type: 'Digital', voltage: '5V', function: 'Serial Transmit', notes: 'Flickers onboard TX LED during Serial.print().' },
  { pin: 'D2', type: 'Digital', voltage: '5V', function: 'INT0 Interrupt', notes: 'General I/O, buttons, HC-SR04, or DHT22 data.' },
  { pin: 'D3 ~', type: 'PWM', voltage: '5V', function: 'PWM / INT1', notes: '8-bit analogWrite() (0–255), tone(), or motor speed.' },
  { pin: 'D4', type: 'Digital', voltage: '5V', function: 'General I/O', notes: 'LEDs, switches, relays, keypad rows.' },
  { pin: 'D5 ~', type: 'PWM', voltage: '5V', function: 'PWM Timer0', notes: 'Smooth LED dimming or DC motor control.' },
  { pin: 'D6 ~', type: 'PWM', voltage: '5V', function: 'PWM Timer0', notes: 'Great for RGB LED channels and piezo tones.' },
  { pin: 'D7', type: 'Digital', voltage: '5V', function: 'General I/O', notes: 'Digital input or output pin.' },
  { pin: 'D8', type: 'Digital', voltage: '5V', function: 'General I/O', notes: 'Digital I/O, ultrasonic echo, or 7-seg.' },
  { pin: 'D9 ~', type: 'PWM', voltage: '5V', function: 'PWM Timer1', notes: 'Recommended pin for Servo.attach(9).' },
  { pin: 'D10 ~', type: 'PWM', voltage: '5V', function: 'PWM / SPI SS', notes: 'Servo, RGB LED, or SPI chip select.' },
  { pin: 'D11 ~', type: 'PWM', voltage: '5V', function: 'PWM / MOSI', notes: '8-bit PWM output or SPI data out.' },
  { pin: 'D12', type: 'Digital', voltage: '5V', function: 'MISO', notes: 'General I/O or SPI data in.' },
  { pin: 'D13', type: 'Digital', voltage: '5V', function: 'LED_BUILTIN / SCK', notes: 'Drives the onboard amber L LED directly.' },
  { pin: 'A0–A3', type: 'Analog', voltage: '0–5V', function: '10-bit ADC', notes: 'Reads 0–1023 via analogRead(). Also usable as digital.' },
  { pin: 'A4 (SDA)', type: 'Analog', voltage: '5V', function: 'I2C Data', notes: 'Connects to 16x2 I2C LCD SDA pin.' },
  { pin: 'A5 (SCL)', type: 'Analog', voltage: '5V', function: 'I2C Clock', notes: 'Connects to 16x2 I2C LCD SCL pin.' },
  { pin: '5V / 3.3V', type: 'Power', voltage: '5V / 3.3V', function: 'Regulated Supply', notes: 'Powers sensors, servos, LCDs, and logic rails.' },
  { pin: 'GND', type: 'Power', voltage: '0V', function: 'Ground Reference', notes: 'Common return path for every circuit.' },
  { pin: 'RESET', type: 'Control', voltage: 'Active LOW', function: 'Hardware Reset', notes: 'Restarts setup() from scratch.' },
];

export const API_REFERENCE = [
  { sig: 'pinMode(pin, mode)', desc: 'Configures pin as INPUT, OUTPUT, or INPUT_PULLUP.' },
  { sig: 'digitalWrite(pin, val)', desc: 'Writes HIGH (1) or LOW (0) to a digital pin.' },
  { sig: 'digitalRead(pin)', desc: 'Reads HIGH or LOW from a connected button, switch, or sensor.' },
  { sig: 'analogRead(pin)', desc: 'Reads 0–1023 from A0–A5 (Potentiometer, LDR, or voltage).' },
  { sig: 'analogWrite(pin, val)', desc: 'Outputs 0–255 PWM duty cycle for LED dimming & motor speed.' },
  { sig: 'delay(ms) / millis()', desc: 'Non-blocking simulated pause and elapsed milliseconds.' },
  { sig: 'tone(pin, freq, dur)', desc: 'Drives a piezo buzzer at freq Hz with sound wave animation.' },
  { sig: 'pulseIn(pin, HIGH)', desc: 'Returns pulse duration in µs (HC-SR04 echo distance).' },
  { sig: 'Serial.println(val)', desc: 'Prints live text or numbers to Serial Monitor & Plotter.' },
  { sig: 'servo.write(angle)', desc: 'Moves attached servo motor smoothly to 0°–180°.' },
  { sig: 'lcd.print(text)', desc: 'Writes characters at cursor position on 16x2 I2C LCD.' },
  { sig: 'map(v, fL, fH, tL, tH)', desc: 'Re-maps a value linearly from one range to another.' },
];
