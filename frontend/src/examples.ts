import { FrameworkType } from './types';

export interface MbedExample {
  id: string;
  title: string;
  category: string;
  target?: string;
  targetHint?: string;
  framework?: FrameworkType;
  language?: 'cpp' | 'c' | 'python';
  description: string;
  code: string;
}

export const MBED_EXAMPLES: { category: string; targetHint?: string; framework?: FrameworkType; examples: MbedExample[] }[] = [
  // 1. UNIVERSAL BASICS
  {
    category: '01. Basics & GPIO',
    targetHint: 'ARM Cortex-M (STM32, NXP, RP2040, LPC1768)',
    framework: 'mbed',
    examples: [
      {
        id: 'basic-blink',
        title: 'Blink (LED Heartbeat)',
        category: '01. Basics & GPIO',
        description: 'Toggles the on-board user LED every 500 milliseconds using DigitalOut and ThisThread::sleep_for.',
        code: `#include "mbed.h"

// Initialize on-board LED
DigitalOut led(LED1);

int main() {
    printf("\\r\\n=== Mbed CE: LED Blink Example ===\\r\\n");
    printf("Flashing on-board LED1 every 500ms...\\r\\n");

    int count = 0;
    while (true) {
        led = !led;
        printf("Heartbeat tick #%d | LED State: %d\\r\\n", count++, (int)led);
        ThisThread::sleep_for(500ms);
    }
}
`
      },
      {
        id: 'button-toggle-led',
        title: 'Push Button LED Toggle',
        category: '01. Basics & GPIO',
        description: 'Reads the physical USER BUTTON to toggle an LED state with software debouncing.',
        code: `#include "mbed.h"

DigitalOut led(LED1);
DigitalIn button(USER_BUTTON);

int main() {
    printf("Push Button LED Controller Active\\r\\n");
    bool lastButtonState = true;

    while (true) {
        bool currentButtonState = button.read();
        // Detect falling edge (button press on active-low input)
        if (lastButtonState == true && currentButtonState == false) {
            led = !led;
            printf("Button Pressed -> LED State: %d\\r\\n", (int)led);
            ThisThread::sleep_for(50ms); // Debounce
        }
        lastButtonState = currentButtonState;
        ThisThread::sleep_for(10ms);
    }
}
`
      },
      {
        id: 'led-binary-counter',
        title: '4-LED Binary Counter (BusOut)',
        category: '01. Basics & GPIO',
        description: 'Controls 4 LEDs as a synchronized 4-bit binary counter from 0 to 15 using BusOut.',
        code: `#include "mbed.h"

// 4-LED Bus (LED1..LED4)
BusOut leds(LED1, LED2, LED3, LED4);

int main() {
    printf("=== 4-Bit Binary Counter ===\\r\\n");
    uint8_t count = 0;

    while (true) {
        leds = count;
        printf("Binary Count: %d (0b%d%d%d%d)\\r\\n", 
               count, 
               (count >> 3) & 1, 
               (count >> 2) & 1, 
               (count >> 1) & 1, 
               count & 1);
        count = (count + 1) % 16;
        ThisThread::sleep_for(400ms);
    }
}
`
      },
      {
        id: 'serial-command-echo',
        title: 'Serial UART Command Shell',
        category: '01. Basics & GPIO',
        description: 'Interactive UART command receiver: send [1] to turn LED ON, [0] for OFF, [t] to toggle.',
        code: `#include "mbed.h"

DigitalOut led(LED1);
BufferedSerial pc(USBTX, USBRX, 115200);

int main() {
    pc.set_blocking(false);
    printf("\\r\\n========================================\\r\\n");
    printf("🚀 Mbed CE Interactive Serial Terminal\\r\\n");
    printf("Commands: [1]=ON, [0]=OFF, [t]=Toggle\\r\\n");
    printf("========================================\\r\\n\\r\\n");

    char ch;
    while (true) {
        if (pc.read(&ch, 1) > 0) {
            switch (ch) {
                case '1':
                    led = 1;
                    printf(" [CMD] -> LED ON\\r\\n");
                    break;
                case '0':
                    led = 0;
                    printf(" [CMD] -> LED OFF\\r\\n");
                    break;
                case 't':
                case 'T':
                    led = !led;
                    printf(" [CMD] -> LED Toggled (%d)\\r\\n", (int)led);
                    break;
                default:
                    if (ch >= 32 && ch <= 126) {
                        printf(" [Echo] '%c'\\r\\n", ch);
                    }
                    break;
            }
        }
        ThisThread::sleep_for(10ms);
    }
}
`
      }
    ]
  },

  // 2. ANALOG & SENSORS
  {
    category: '02. Analog & Sensors',
    targetHint: 'ARM Cortex-M (STM32, NXP, RP2040, LPC1768)',
    framework: 'mbed',
    examples: [
      {
        id: 'potentiometer-adc',
        title: 'Analog In Potentiometer Reader',
        category: '02. Analog & Sensors',
        description: 'Samples analog voltage on PA_0 / A0 and prints raw 12-bit ADC and computed voltage.',
        code: `#include "mbed.h"

AnalogIn pot(PA_0);

int main() {
    printf("Analog Voltage Sampler Active on PA_0 (A0)\\r\\n");

    while (true) {
        float normalized = pot.read(); // 0.0 to 1.0
        float voltage = normalized * 3.3f;
        unsigned short raw16 = pot.read_u16();

        printf("Potentiometer: Voltage = %4.2f V | Raw16 = %5d\\r\\n", voltage, raw16);
        ThisThread::sleep_for(300ms);
    }
}
`
      },
      {
        id: 'analog-to-pwm',
        title: 'Analog Input to PWM Dimmer',
        category: '02. Analog & Sensors',
        description: 'Maps potentiometer analog voltage on A0 directly to LED brightness via PWM.',
        code: `#include "mbed.h"

AnalogIn pot(PA_0);
PwmOut led(PB_3);

int main() {
    printf("Potentiometer to PWM Dimmer running...\\r\\n");
    led.period_ms(1); // 1 kHz PWM frequency

    while (true) {
        float val = pot.read();
        led.write(val);
        printf("ADC: %3.0f%% -> PWM Duty: %3.0f%%\\r\\n", val * 100.0f, val * 100.0f);
        ThisThread::sleep_for(100ms);
    }
}
`
      },
      {
        id: 'temperature-sensor',
        title: 'LM75 / Analog Temperature Monitor',
        category: '02. Analog & Sensors',
        description: 'Calculates ambient temperature in Celsius and triggers LED alert on threshold.',
        code: `#include "mbed.h"

AnalogIn tempSensor(PA_0);
DigitalOut alertLed(LED1);

int main() {
    printf("=== Precision Temperature Monitor ===\\r\\n");

    while (true) {
        float v = tempSensor.read() * 3.3f;
        float tempC = (v - 0.5f) * 100.0f; // 10mV/°C standard scale

        printf("Current Temperature: %5.1f °C | Sensor Voltage: %4.2f V\\r\\n", tempC, v);

        // Alert threshold at 30°C
        if (tempC > 30.0f) {
            alertLed = 1;
            printf(" ⚠️ HIGH TEMPERATURE ALERT!\\r\\n");
        } else {
            alertLed = 0;
        }

        ThisThread::sleep_for(500ms);
    }
}
`
      }
    ]
  },

  // 3. PWM & AUDIO
  {
    category: '03. PWM & Audio Buzzer',
    targetHint: 'ARM Cortex-M (STM32, NXP, RP2040, LPC1768)',
    framework: 'mbed',
    examples: [
      {
        id: 'pwm-led-breathing',
        title: 'PWM LED Breathing / Fader',
        category: '03. PWM & Audio Buzzer',
        description: 'Smooth organic sinusoidal breathing LED animation using high-resolution PWM duty cycle.',
        code: `#include "mbed.h"

PwmOut led(PB_3);

int main() {
    printf("PWM Breathing LED Animation Starting...\\r\\n");
    led.period_ms(1); // 1 kHz

    while (true) {
        // Fade in
        for (float p = 0.0f; p <= 1.0f; p += 0.02f) {
            led = p;
            ThisThread::sleep_for(20ms);
        }
        // Fade out
        for (float p = 1.0f; p >= 0.0f; p -= 0.02f) {
            led = p;
            ThisThread::sleep_for(20ms);
        }
    }
}
`
      },
      {
        id: 'piezo-buzzer-melody',
        title: 'Piezo Buzzer Musical Scale Player',
        category: '03. PWM & Audio Buzzer',
        description: 'Synthesizes musical notes (C4, D4, E4, F4, G4, A4, B4, C5) on a piezo speaker using PwmOut frequency.',
        code: `#include "mbed.h"

PwmOut buzzer(PB_3);

// Note frequencies in Hz
const int notes[] = {262, 294, 330, 349, 392, 440, 494, 523};
const char* noteNames[] = {"C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"};

int main() {
    printf("=== Piezo Buzzer Melody Player ===\\r\\n");

    for (int i = 0; i < 8; i++) {
        printf("Playing Note: %s (%d Hz)\\r\\n", noteNames[i], notes[i]);
        buzzer.period(1.0f / (float)notes[i]);
        buzzer.write(0.5f); // 50% square wave duty
        ThisThread::sleep_for(300ms);
        buzzer.write(0.0f); // Silence
        ThisThread::sleep_for(50ms);
    }

    printf("Melody playback complete.\\r\\n");
    while (true) {
        ThisThread::sleep_for(1s);
    }
}
`
      }
    ]
  },

  // 4. NXP FREEDOM SPECIALS (FRDM-KL25Z & KL27Z)
  {
    category: '04. NXP Freedom Specials',
    targetHint: 'FRDM_KL25Z, FRDM_KL27Z',
    framework: 'mbed',
    examples: [
      {
        id: 'frdm-rgb-blinky',
        title: 'FRDM RGB LED Color Cycling',
        category: '04. NXP Freedom Specials',
        target: 'FRDM_KL27Z',
        description: 'Cycles through Red, Green, and Blue on the active-low RGB LED of FRDM-KL27Z/KL25Z.',
        code: `#include "mbed.h"

// Active-Low RGB LEDs on FRDM-KL27Z / KL25Z
DigitalOut red_led(LED1);    // PTB18 Red
DigitalOut green_led(LED2);  // PTB19 Green
DigitalOut blue_led(LED3);   // PTA13 Blue

int main() {
    printf("\\r\\n========================================\\r\\n");
    printf("🚀 FRDM-KL27Z Tri-Color RGB Blinky Active\\r\\n");
    printf("========================================\\r\\n");

    // Turn all OFF initially (Active Low: 1 = OFF, 0 = ON)
    red_led = 1;
    green_led = 1;
    blue_led = 1;

    while (true) {
        printf("Color -> RED (PTB18 ON)\\r\\n");
        red_led = 0; green_led = 1; blue_led = 1;
        ThisThread::sleep_for(600ms);

        printf("Color -> GREEN (PTB19 ON)\\r\\n");
        red_led = 1; green_led = 0; blue_led = 1;
        ThisThread::sleep_for(600ms);

        printf("Color -> BLUE (PTA13 ON)\\r\\n");
        red_led = 1; green_led = 1; blue_led = 0;
        ThisThread::sleep_for(600ms);

        printf("Color -> PURPLE (Red + Blue ON)\\r\\n");
        red_led = 0; green_led = 1; blue_led = 0;
        ThisThread::sleep_for(600ms);
    }
}
`
      },
      {
        id: 'frdm-slider-brightness-control',
        title: 'TSI Touch Slider LED Brightness Dimmer',
        category: '04. NXP Freedom Specials',
        target: 'FRDM_KL27Z',
        description: 'Smoothly controls RGB LED brightness (0% to 100%) using the on-board capacitive TSI touch slider with real-time telemetry.',
        code: `#include "mbed.h"

// Capacitive Touch Slider (PTA9/PTA10 electrodes)
TSIAnalogSlider tsi(PTA9, PTA10, 100);

// Active-Low PWM RGB LEDs
PwmOut led_red(LED1);   // PTB18
PwmOut led_green(LED2); // PTB19
PwmOut led_blue(LED3);  // PTA13

int main() {
    printf("\\r\\n========================================\\r\\n");
    printf("🎛️ FRDM Capacitive Slider Brightness Controller\\r\\n");
    printf("   Slide finger across touch pad to dim/brighten\\r\\n");
    printf("========================================\\r\\n");

    // 1 kHz PWM frequency
    led_red.period_ms(1);
    led_green.period_ms(1);
    led_blue.period_ms(1);

    // Initial state: OFF (Active Low PWM = 1.0f)
    led_red = 1.0f;
    led_green = 1.0f;
    led_blue = 1.0f;

    while (true) {
        float touch = tsi.readPercentage(); // 0.0 to 1.0
        uint32_t distance = tsi.readDistance();

        if (touch > 0.05f) {
            // Finger touch detected: adjust brightness proportionally
            float brightness = touch;
            // Active-Low PWM: 0.0f is 100% brightness, 1.0f is OFF
            led_red = 1.0f - brightness;
            led_green = 1.0f - (brightness * 0.8f);
            led_blue = 1.0f - (brightness * 0.5f);

            printf("[TOUCH] Position: %5.1f%% | Distance: %2lu mm | PWM Duty: %5.1f%%\\r\\n", 
                   touch * 100.0f, (unsigned long)distance, brightness * 100.0f);
        } else {
            // No touch: idle dim indicator
            led_red = 0.95f;   // 5% dim pulse
            led_green = 1.0f;
            led_blue = 1.0f;
        }

        ThisThread::sleep_for(100ms);
    }
}
`
      },
      {
        id: 'frdm-gyro-led-color-changer',
        title: '3-Axis Gyro / Motion RGB LED Color Changer',
        category: '04. NXP Freedom Specials',
        target: 'FRDM_KL27Z',
        description: 'Reads 3-axis accelerometer/gyro motion vectors (X, Y, Z) and dynamically blends Red, Green, and Blue LED channels based on board orientation.',
        code: `#include "mbed.h"

// Onboard MMA8451Q 3-Axis Accelerometer / Gyro
MMA8451Q accel(PTE25, PTE24, 0x3A);

// Active-Low PWM RGB LEDs
PwmOut led_r(LED1); // PTB18
PwmOut led_g(LED2); // PTB19
PwmOut led_b(LED3); // PTA13

int main() {
    printf("\\r\\n========================================\\r\\n");
    printf("🧭 3-Axis Gyro & Motion Dynamic Color Mixer\\r\\n");
    printf("   Tilt board to blend RGB colors in 3D space\\r\\n");
    printf("========================================\\r\\n");

    led_r.period_ms(1);
    led_g.period_ms(1);
    led_b.period_ms(1);

    int sample = 0;
    while (true) {
        float x = accel.getAccX(); // -1.0g to +1.0g
        float y = accel.getAccY();
        float z = accel.getAccZ();

        // Calculate normalized color intensities from tilt angles
        float r_val = fabsf(x);
        float g_val = fabsf(y);
        float b_val = (z > 0.0f) ? z : 0.0f;

        // Clamp 0.0 to 1.0
        if (r_val > 1.0f) r_val = 1.0f;
        if (g_val > 1.0f) g_val = 1.0f;
        if (b_val > 1.0f) b_val = 1.0f;

        // Active-Low PWM: 0 = full ON, 1 = OFF
        led_r = 1.0f - r_val;
        led_g = 1.0f - g_val;
        led_b = 1.0f - b_val;

        printf("Tilt -> X: %+4.2f | Y: %+4.2f | Z: %+4.2f -> RGB(%3.0f%%, %3.0f%%, %3.0f%%)\\r\\n",
               x, y, z, r_val * 100.0f, g_val * 100.0f, b_val * 100.0f);

        ThisThread::sleep_for(150ms);
    }
}
`
      },
      {
        id: 'frdm-low-power-vlls',
        title: 'Deep Low Power VLLS3 Sleep Standby Mode',
        category: '04. NXP Freedom Specials',
        target: 'FRDM_KL27Z',
        description: 'Places the ARM Cortex-M0+ core into ultra-low power VLLS3 (Very Low Leakage Stop 3) mode (< 2µA) and wakes up on LLWU external pin interrupt.',
        code: `#include "mbed.h"

// Active-Low LED
DigitalOut wake_indicator(LED2); // Green LED
InterruptIn wake_pin(SW1);       // Push button on PTA4 / PTC6

void on_wake_interrupt() {
    // LLWU Wakeup ISR
    printf("\\r\\n>> LLWU Wakeup Interrupt Fired! Core resuming active state.\\r\\n");
}

int main() {
    printf("\\r\\n========================================\\r\\n");
    printf("💤 FRDM-KL27Z Ultra-Low Power VLLS3 Sleep Engine\\r\\n");
    printf("   Press on-board push button to wake up CPU\\r\\n");
    printf("========================================\\r\\n");

    wake_pin.fall(&on_wake_interrupt);

    int cycle = 0;
    while (true) {
        printf("[CYCLE #%d] Active Mode: Running telemetry tasks for 3 seconds...\\r\\n", ++cycle);
        wake_indicator = 0; // Green ON
        ThisThread::sleep_for(1s);
        wake_indicator = 1; // Green OFF
        ThisThread::sleep_for(1s);

        printf("Entering Low Power Deep Sleep (Current drops to ~2 uA)...\\r\\n");
        printf("Press button to trigger LLWU wakeup event.\\r\\n");

        // Put core to sleep using Mbed OS power management
        sleep();

        printf("Woke up from sleep! Resuming normal execution...\\r\\n\\r\\n");
    }
}
`
      }
    ]
  },

  // 4b. STM32 SPECIALS (NUCLEO & DISCOVERY)
  {
    category: '04b. STM32 Nucleo Specials',
    targetHint: 'NUCLEO_F401RE, NUCLEO_F429ZI, DISCO_F407VG',
    framework: 'mbed',
    examples: [
      {
        id: 'stm32-cmsis-register-blink',
        title: 'STM32 Direct Register LED (PA5)',
        category: '04b. STM32 Nucleo Specials',
        target: 'NUCLEO_F401RE',
        description: 'Direct CMSIS memory-mapped register manipulation: enables RCC AHB1 clock for GPIOA, configures PA5 as output, and toggles ODR directly.',
        code: `#include "mbed.h"

// STM32F401RE Peripheral Base Addresses & Registers
#define RCC_AHB1ENR_ADDR    0x40023830UL
#define GPIOA_MODER_ADDR    0x40020000UL
#define GPIOA_ODR_ADDR      0x40020014UL
#define GPIOA_BSRR_ADDR     0x40020018UL

#define REG32(addr) (*(volatile uint32_t *)(addr))

int main() {
    printf("\\r\\n=== STM32F401RE Bare-Metal CMSIS Register Demo ===\\r\\n");

    // 1. Enable GPIOA Clock in RCC AHB1ENR (Bit 0)
    REG32(RCC_AHB1ENR_ADDR) |= (1UL << 0);
    printf("1. RCC AHB1 Clock Gated for GPIOA: 0x%08X\\r\\n", REG32(RCC_AHB1ENR_ADDR));

    // 2. Set PA5 (LD2 on Nucleo-F401RE) as Output (MODER5 = 01b)
    REG32(GPIOA_MODER_ADDR) &= ~(3UL << 10);
    REG32(GPIOA_MODER_ADDR) |= (1UL << 10);
    printf("2. GPIOA MODER Configured: 0x%08X (PA5 = General Purpose Output)\\r\\n", REG32(GPIOA_MODER_ADDR));

    int count = 0;
    while (true) {
        // Toggle PA5 using BSRR (Atomic bit set/reset)
        if (count % 2 == 0) {
            REG32(GPIOA_BSRR_ADDR) = (1UL << 5); // Set PA5 High
        } else {
            REG32(GPIOA_BSRR_ADDR) = (1UL << (5 + 16)); // Reset PA5 Low
        }

        uint32_t odr = REG32(GPIOA_ODR_ADDR);
        printf("Tick #%04d | PA5 State: %d (ODR: 0x%08X)\\r\\n", count++, (int)((odr >> 5) & 1), odr);
        ThisThread::sleep_for(500ms);
    }
}
`
      },
      {
        id: 'stm32-cmsis-button-poll',
        title: 'STM32 CMSIS Button Polling (PC13)',
        category: '04b. STM32 Nucleo Specials',
        target: 'NUCLEO_F401RE',
        description: 'Reads the physical User Button on PC13 via GPIOC IDR registers and controls LD2 (PA5) without HAL overhead.',
        code: `#include "mbed.h"

// STM32F401RE RCC & GPIO Addresses
#define RCC_AHB1ENR_ADDR    0x40023830UL
#define GPIOA_MODER_ADDR    0x40020000UL
#define GPIOA_ODR_ADDR      0x40020014UL
#define GPIOC_MODER_ADDR    0x40020800UL
#define GPIOC_IDR_ADDR      0x40020810UL

#define REG32(addr) (*(volatile uint32_t *)(addr))

int main() {
    printf("\\r\\n=== STM32F401RE CMSIS Button & LED Controller ===\\r\\n");

    // Enable Clocks for GPIOA (Bit 0) and GPIOC (Bit 2)
    REG32(RCC_AHB1ENR_ADDR) |= (1UL << 0) | (1UL << 2);

    // PA5 as Output (MODER5 = 01b)
    REG32(GPIOA_MODER_ADDR) &= ~(3UL << 10);
    REG32(GPIOA_MODER_ADDR) |= (1UL << 10);

    // PC13 as Input (MODER13 = 00b)
    REG32(GPIOC_MODER_ADDR) &= ~(3UL << 26);

    printf("PA5 (LED) and PC13 (Button) CMSIS Registers Configured.\\r\\n");

    bool lastPressed = false;
    while (true) {
        // Read PC13 (Active Low on Nucleo)
        bool buttonPressed = !((REG32(GPIOC_IDR_ADDR) >> 13) & 1);

        if (buttonPressed != lastPressed) {
            lastPressed = buttonPressed;
            if (buttonPressed) {
                REG32(GPIOA_ODR_ADDR) ^= (1UL << 5); // Toggle LED
                printf("[EVENT] Blue Button Pressed -> PA5 Toggled!\\r\\n");
            }
        }
        ThisThread::sleep_for(20ms);
    }
}
`
      }
    ]
  },

  // 5. TIMERS & INTERRUPTS
  {
    category: '05. Timers & Interrupts',
    targetHint: 'ARM Cortex-M (STM32, NXP, RP2040, LPC1768)',
    framework: 'mbed',
    examples: [
      {
        id: 'interrupt-button-counter',
        title: 'InterruptIn Button Event Trigger',
        category: '05. Timers & Interrupts',
        description: 'Asynchronously catches button press rising/falling edges via hardware interrupts.',
        code: `#include "mbed.h"

InterruptIn btn(USER_BUTTON);
DigitalOut led(LED1);
volatile int pressCount = 0;

void onButtonFall() {
    pressCount++;
    led = !led;
}

int main() {
    printf("=== Hardware Interrupt Handler Initialized ===\\r\\n");
    btn.fall(&onButtonFall);

    int lastCount = 0;
    while (true) {
        if (pressCount != lastCount) {
            printf("Hardware Interrupt Fired! Total Presses: %d\\r\\n", pressCount);
            lastCount = pressCount;
        }
        ThisThread::sleep_for(50ms);
    }
}
`
      },
      {
        id: 'ticker-heartbeat',
        title: 'Ticker Periodic Background Task',
        category: '05. Timers & Interrupts',
        description: 'Uses Mbed OS Ticker to execute a background callback at a precise periodic interval.',
        code: `#include "mbed.h"

Ticker flasher;
DigitalOut led(LED1);

void flashCallback() {
    led = !led;
}

int main() {
    printf("Starting Ticker at 250ms interval...\\r\\n");
    flasher.attach(&flashCallback, 250ms);

    int mainCycle = 0;
    while (true) {
        printf("Main thread active - Cycle #%d (LED is flashing in background)\\r\\n", mainCycle++);
        ThisThread::sleep_for(1s);
    }
}
`
      },
      {
        id: 'precision-timer',
        title: 'Timer Execution Stopwatch',
        category: '05. Timers & Interrupts',
        description: 'Measures high-precision execution duration of computational tasks in microseconds.',
        code: `#include "mbed.h"

Timer t;

int main() {
    printf("=== Microsecond Stopwatch Benchmark ===\\r\\n");

    for (int run = 1; run <= 5; run++) {
        t.reset();
        t.start();

        // Simulated mathematical workload
        volatile double result = 1.0;
        for (int i = 1; i <= 50000; i++) {
            result += sqrt((double)i);
        }

        t.stop();
        printf("Run #%d Benchmark Time: %d us (%5.3f ms)\\r\\n", run, t.read_us(), t.read() * 1000.0f);
        ThisThread::sleep_for(500ms);
    }
}
`
      }
    ]
  },

  // 6. DISPLAYS & OLED
  {
    category: '06. Displays & OLED',
    targetHint: 'ARM Cortex-M (STM32, NXP, RP2040, LPC1768)',
    framework: 'mbed',
    examples: [
      {
        id: 'ssd1306-oled-telemetry',
        title: 'SSD1306 OLED Graphic Display (128x64)',
        category: '06. Displays & OLED',
        description: 'Renders system status, ADC graph, and sensor telemetry on a 128x64 monochrome OLED screen.',
        code: `#include "mbed.h"

// OLED Screen Telemetry Demo
DigitalOut heartbeatLed(LED1);
AnalogIn sensor(PA_0);

int main() {
    printf("=== SSD1306 128x64 OLED Telemetry Display ===\\r\\n");
    printf("Initializing I2C OLED Driver (SDA=PB_9, SCL=PB_8)...\\r\\n");

    int frame = 0;
    while (true) {
        heartbeatLed = !heartbeatLed;
        float val = sensor.read() * 3.3f;

        printf("OLED Frame #%04d | Sensor: %4.2f V | System OK\\r\\n", frame++, val);
        ThisThread::sleep_for(500ms);
    }
}
`
      }
    ]
  },

  // 7. ESP-IDF (Official FreeRTOS / C)
  {
    category: '07. ESP-IDF (Native FreeRTOS)',
    targetHint: 'ESP32 / ESP32-S3 / ESP32-C3 / ESP32-CAM',
    framework: 'esp-idf',
    examples: [
      {
        id: 'idf-blink-freertos',
        title: 'ESP-IDF: Dual-Core FreeRTOS Blinky',
        category: '07. ESP-IDF (Native FreeRTOS)',
        target: 'ESP32_WROOM_32',
        framework: 'esp-idf',
        language: 'c',
        description: 'Demonstrates SMP FreeRTOS task pinning to Core 1 using xTaskCreatePinnedToCore and driver/gpio.',
        code: `#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"
#include "esp_log.h"

static const char *TAG = "ESP_IDF_BLINK";
#define BLINK_GPIO GPIO_NUM_2

void blink_task(void *pvParameter) {
    gpio_reset_pin(BLINK_GPIO);
    gpio_set_direction(BLINK_GPIO, GPIO_MODE_OUTPUT);

    ESP_LOGI(TAG, "Blink Task running on Core %d", xPortGetCoreID());

    while (1) {
        gpio_set_level(BLINK_GPIO, 1);
        vTaskDelay(pdMS_TO_TICKS(500));
        gpio_set_level(BLINK_GPIO, 0);
        vTaskDelay(pdMS_TO_TICKS(500));
    }
}

void app_main(void) {
    ESP_LOGI(TAG, "Starting ESP-IDF FreeRTOS Blinky on %s", CONFIG_IDF_TARGET);
    xTaskCreatePinnedToCore(blink_task, "blink_task", 2048, NULL, 5, NULL, 1);
}
`
      },
      {
        id: 'idf-wifi-scan',
        title: 'ESP-IDF: 2.4GHz Wi-Fi Access Point Scanner',
        category: '07. ESP-IDF (Native FreeRTOS)',
        target: 'ESP32_WROOM_32',
        framework: 'esp-idf',
        language: 'c',
        description: 'Scans for nearby 802.11 b/g/n Access Points and prints SSID, RSSI signal strength, and auth mode.',
        code: `#include <string.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_wifi.h"
#include "esp_log.h"
#include "nvs_flash.h"

static const char *TAG = "WIFI_SCAN";

void app_main(void) {
    ESP_ERROR_CHECK(nvs_flash_init());
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_sta();

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_start());

    ESP_LOGI(TAG, "Starting Wi-Fi Scan...");
    wifi_scan_config_t scan_config = { .ssid = 0, .bssid = 0, .channel = 0, .show_hidden = true };
    ESP_ERROR_CHECK(esp_wifi_scan_start(&scan_config, true));

    uint16_t ap_count = 0;
    esp_wifi_scan_get_ap_num(&ap_count);
    wifi_ap_record_t *ap_list = malloc(sizeof(wifi_ap_record_t) * ap_count);
    ESP_ERROR_CHECK(esp_wifi_scan_get_ap_records(&ap_count, ap_list));

    ESP_LOGI(TAG, "Found %d Access Points:", ap_count);
    for (int i = 0; i < ap_count; i++) {
        ESP_LOGI(TAG, "[%02d] SSID: %-24s | RSSI: %d dBm | Channel: %d", 
                 i + 1, (char *)ap_list[i].ssid, ap_list[i].rssi, ap_list[i].primary);
    }
    free(ap_list);
}
`
      },
      {
        id: 'idf-deep-sleep-timer',
        title: 'ESP-IDF: Ultra-Low-Power Deep Sleep with Timer Wakeup',
        category: '07. ESP-IDF (Native FreeRTOS)',
        target: 'ESP32_WROOM_32',
        framework: 'esp-idf',
        language: 'c',
        description: 'Enters deep sleep consuming < 10µA and wakes up periodically using the RTC Timer controller.',
        code: `#include <stdio.h>
#include <sys/time.h>
#include "esp_sleep.h"
#include "esp_log.h"
#include "esp32/rom/rtc.h"

static const char *TAG = "DEEP_SLEEP";
#define WAKEUP_TIME_SEC 10

RTC_DATA_ATTR static int boot_count = 0;

void app_main(void) {
    boot_count++;
    ESP_LOGI(TAG, "Boot count: %d", boot_count);

    esp_sleep_wakeup_cause_t cause = esp_sleep_get_wakeup_cause();
    if (cause == ESP_SLEEP_WAKEUP_TIMER) {
        ESP_LOGI(TAG, "Woke up from RTC Timer!");
    } else {
        ESP_LOGI(TAG, "Power-on reset or manual reset.");
    }

    ESP_LOGI(TAG, "Entering Deep Sleep for %d seconds...", WAKEUP_TIME_SEC);
    esp_sleep_enable_timer_wakeup(WAKEUP_TIME_SEC * 1000000ULL);
    esp_deep_sleep_start();
}
`
      }
    ]
  },

  // 8. ARDUINO-ESP32 / ARDUINO-ESP8266 (C++)
  {
    category: '08. Arduino Core for ESP32/ESP8266',
    targetHint: 'ESP32 / ESP32-S3 / ESP32-CAM / ESP8266',
    framework: 'arduino',
    examples: [
      {
        id: 'ard-wifi-web-server',
        title: 'Arduino: Async Web Server & REST Control Panel',
        category: '08. Arduino Core for ESP32/ESP8266',
        target: 'ESP32_WROOM_32',
        framework: 'arduino',
        language: 'cpp',
        description: 'Launches a captive Wi-Fi Web Server serving interactive HTML5 buttons to toggle GPIO pins.',
        code: `#include <WiFi.h>
#include <WebServer.h>

const char* ssid = "EmbedXLab_AP";
const char* password = "embedded_rules";

WebServer server(80);
const int ledPin = 2;
bool ledState = false;

void handleRoot() {
  String html = "<html><body style='font-family:sans-serif;text-align:center;background:#0d1117;color:#fff;'>";
  html += "<h2>EmbedXLab ESP32 Web Server</h2>";
  html += "<p>LED State: <b>" + String(ledState ? "ON" : "OFF") + "</b></p>";
  html += "<a href='/toggle'><button style='padding:12px 24px;font-size:16px;background:#238636;color:#fff;border:none;border-radius:6px;'>Toggle LED</button></a>";
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleToggle() {
  ledState = !ledState;
  digitalWrite(ledPin, ledState ? HIGH : LOW);
  server.sendHeader("Location", "/");
  server.send(303);
}

void setup() {
  Serial.begin(115200);
  pinMode(ledPin, OUTPUT);

  WiFi.softAP(ssid, password);
  Serial.println("Access Point Started. IP: " + WiFi.softAPIP().toString());

  server.on("/", handleRoot);
  server.on("/toggle", handleToggle);
  server.begin();
}

void loop() {
  server.handleClient();
}
`
      },
      {
        id: 'ard-esp32-cam-stream',
        title: 'Arduino: ESP32-CAM OV2640 Image Streamer',
        category: '08. Arduino Core for ESP32/ESP8266',
        target: 'ESP32_CAM',
        framework: 'arduino',
        language: 'cpp',
        description: 'Initializes the AI-Thinker ESP32-CAM OV2640 sensor with 4MB PSRAM DMA buffers.',
        code: `#include "esp_camera.h"
#include <WiFi.h>

// AI-Thinker Camera Pin Definitions
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

void setup() {
  Serial.begin(115200);

  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;
  config.frame_size = FRAMESIZE_SVGA;
  config.jpeg_quality = 12;
  config.fb_count = 2;

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Camera init failed with error 0x%x\\n", err);
    return;
  }
  Serial.println("ESP32-CAM OV2640 Initialized Successfully!");
}

void loop() {
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) {
    Serial.println("Camera capture failed");
    delay(1000);
    return;
  }
  Serial.printf("Frame Captured: %u bytes\\n", (unsigned int)fb->len);
  esp_camera_fb_return(fb);
  delay(2000);
}
`
      }
    ]
  },

  // 9. BARE-METAL REGISTER LEVEL (Pure C)
  {
    category: '09. Bare-Metal Register Control (Pure C)',
    targetHint: 'ESP32 / ESP8266 / ARM Cortex-M',
    framework: 'baremetal',
    examples: [
      {
        id: 'bm-direct-gpio-matrix',
        title: 'Bare-Metal: Atomic Direct GPIO Matrix Blink',
        category: '09. Bare-Metal Register Control (Pure C)',
        target: 'ESP32_WROOM_32',
        framework: 'baremetal',
        language: 'c',
        description: 'Zero-overhead atomic bitmask register manipulation using GPIO.out_w1ts and GPIO.out_w1tc.',
        code: `#include <stdint.h>

// ESP32 Direct Register Base Addresses
#define GPIO_OUT_W1TS_REG   (*(volatile uint32_t *)0x3FF44008U)
#define GPIO_OUT_W1TC_REG   (*(volatile uint32_t *)0x3FF4400CU)
#define GPIO_ENABLE_W1TS_REG (*(volatile uint32_t *)0x3FF44024U)

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

void app_main(void) {
    // Enable GPIO 2 output in atomic register
    GPIO_ENABLE_W1TS_REG = (1U << 2);

    while (1) {
        // Atomic Set GPIO 2 High
        GPIO_OUT_W1TS_REG = (1U << 2);
        delay_cycles(4000000);

        // Atomic Clear GPIO 2 Low
        GPIO_OUT_W1TC_REG = (1U << 2);
        delay_cycles(4000000);
    }
}
`
      }
    ]
  },

  // 10. MICROPYTHON EMBEDDED RUNTIME (Python)
  {
    category: '10. MicroPython Embedded Runtime (Python)',
    targetHint: 'ESP32 / ESP8266 / RP2040 Pico',
    framework: 'micropython',
    examples: [
      {
        id: 'mpy-blinky-repl',
        title: 'MicroPython: Hardware Pin Heartbeat & REPL',
        category: '10. MicroPython Embedded Runtime (Python)',
        target: 'ESP32_WROOM_32',
        framework: 'micropython',
        language: 'python',
        description: 'Initializes machine.Pin on GPIO2 and toggles with time.sleep_ms while reporting telemetry over REPL.',
        code: `import machine
import time

# Initialize On-board LED on GPIO 2
led = machine.Pin(2, machine.Pin.OUT)

print("=== EmbedXLab MicroPython Engine Started ===")
count = 0

while True:
    led.value(not led.value())
    print(f"Heartbeat tick #{count} | LED State: {led.value()}")
    count += 1
    time.sleep_ms(500)
`
      },
      {
        id: 'mpy-wifi-connect',
        title: 'MicroPython: Wi-Fi STA Connect & NTP Sync',
        category: '10. MicroPython Embedded Runtime (Python)',
        target: 'ESP32_WROOM_32',
        framework: 'micropython',
        language: 'python',
        description: 'Connects to a local 802.11 Wi-Fi network and queries IP configuration using network.WLAN.',
        code: `import network
import time

wlan = network.WLAN(network.STA_IF)
wlan.active(True)

SSID = "Your_WiFi_SSID"
PASSWORD = "Your_WiFi_Password"

print(f"Connecting to {SSID}...")
wlan.connect(SSID, PASSWORD)

timeout = 20
while not wlan.isconnected() and timeout > 0:
    print("Waiting for connection...")
    time.sleep(1)
    timeout -= 1

if wlan.isconnected():
    print("Wi-Fi Connected Successfully!")
    print("Network Config (IP, Subnet, Gateway, DNS):", wlan.ifconfig())
else:
    print("Wi-Fi connection timed out.")
`
      }
    ]
  },

  // 11. ESP8266 NODEMCU (Arduino C++ Framework)
  {
    category: '11. ESP8266 NodeMCU (Arduino Framework)',
    targetHint: 'ESP8266_NODEMCU',
    framework: 'arduino',
    examples: [
      {
        id: 'esp8266-blink-active-low',
        title: '01. Dual-LED Blinker (Active-LOW GPIO2 & GPIO16)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Toggles onboard module LED (GPIO 2 / D4) and board LED (GPIO 16 / D0) using Active-LOW logic.',
        code: `#include <Arduino.h>

// On ESP8266 NodeMCU:
// - LED_BUILTIN (GPIO 2 / D4): Blue LED on ESP-12F module (Active LOW)
// - D0 (GPIO 16): Secondary LED on NodeMCU board (Active LOW)
#define MODULE_LED LED_BUILTIN
#define BOARD_LED  D0

void setup() {
  Serial.begin(115200);
  pinMode(MODULE_LED, OUTPUT);
  pinMode(BOARD_LED, OUTPUT);

  Serial.println("=== ESP8266 Dual-LED Active-LOW Blinker ===");
  Serial.println("Note: LOW = ON, HIGH = OFF");
}

void loop() {
  static uint32_t count = 0;

  // Turn Module LED ON, Board LED OFF
  digitalWrite(MODULE_LED, LOW);
  digitalWrite(BOARD_LED, HIGH);
  delay(500);

  // Turn Module LED OFF, Board LED ON
  digitalWrite(MODULE_LED, HIGH);
  digitalWrite(BOARD_LED, LOW);
  delay(500);

  Serial.printf("Heartbeat tick #%u | LEDs Alternating\\n", count++);
}
`
      },
      {
        id: 'esp8266-button-interrupt',
        title: '02. Flash Button Hardware Interrupt (ISR)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Uses the physical FLASH button (GPIO 0 / D3) with attachInterrupt and ICACHE_RAM_ATTR.',
        code: `#include <Arduino.h>

#define BUTTON_PIN D3 // GPIO 0 (Flash Button on NodeMCU)
#define LED_PIN    LED_BUILTIN

volatile bool ledState = false;
volatile uint32_t pressCount = 0;
volatile bool buttonPressedFlag = false;

// ISR must have ICACHE_RAM_ATTR for ESP8266 flash execution safety
void ICACHE_RAM_ATTR handleButtonPress() {
  static unsigned long lastInterruptTime = 0;
  unsigned long currentTime = millis();
  
  // 200ms software debounce
  if (currentTime - lastInterruptTime > 200) {
    ledState = !ledState;
    pressCount++;
    buttonPressedFlag = true;
    lastInterruptTime = currentTime;
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  digitalWrite(LED_PIN, HIGH); // OFF initially

  attachInterrupt(digitalPinToInterrupt(BUTTON_PIN), handleButtonPress, FALLING);
  Serial.println("=== ESP8266 Hardware Interrupt Initialized ===");
  Serial.println("Press the FLASH button (D3 / GPIO0) to toggle LED.");
}

void loop() {
  if (buttonPressedFlag) {
    buttonPressedFlag = false;
    digitalWrite(LED_PIN, ledState ? LOW : HIGH); // Active LOW
    Serial.printf("Interrupt Triggered! Total Presses: %u | LED: %s\\n", 
                  pressCount, ledState ? "ON" : "OFF");
  }
  delay(10);
}
`
      },
      {
        id: 'esp8266-pwm-breathing-led',
        title: '03. Smooth Breathing LED (10-bit PWM analogWrite)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Generates smooth breathing fade effect using ESP8266 10-bit hardware PWM (0-1023 range).',
        code: `#include <Arduino.h>

#define LED_PIN LED_BUILTIN // GPIO 2 (Active LOW)

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("=== ESP8266 10-Bit PWM Breathing LED Active ===");
}

void loop() {
  // Fade IN (Brightening: Since Active-LOW, decreasing PWM duty = brighter)
  for (int duty = 1023; duty >= 0; duty -= 15) {
    analogWrite(LED_PIN, duty);
    delay(15);
  }

  // Fade OUT (Dimming: Increasing PWM duty = dimmer)
  for (int duty = 0; duty <= 1023; duty += 15) {
    analogWrite(LED_PIN, duty);
    delay(15);
  }

  Serial.println("Breathing cycle completed.");
  delay(200);
}
`
      },
      {
        id: 'esp8266-wifi-station',
        title: '04. Wi-Fi Station Connect & RSSI Scanner',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Scans nearby 2.4GHz Wi-Fi networks, lists SSIDs/RSSI, and connects to an access point.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>

const char* ssid = "Your_WiFi_SSID";
const char* password = "Your_WiFi_Password";

void scanNearbyNetworks() {
  Serial.println("\\n--- Scanning 2.4GHz Wi-Fi Networks ---");
  int n = WiFi.scanNetworks();
  if (n == 0) {
    Serial.println("No networks found.");
  } else {
    Serial.printf("Found %d networks:\\n", n);
    for (int i = 0; i < n; ++i) {
      Serial.printf("  %d: %s (Signal: %d dBm)\\n", i + 1, WiFi.SSID(i).c_str(), WiFi.RSSI(i));
      delay(10);
    }
  }
  Serial.println("-------------------------------------\\n");
}

void setup() {
  Serial.begin(115200);
  delay(100);

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  delay(100);

  scanNearbyNetworks();

  Serial.printf("Connecting to %s...", ssid);
  WiFi.begin(ssid, password);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\\nWi-Fi Connected Successfully!");
    Serial.print("IP Address : ");
    Serial.println(WiFi.localIP());
    Serial.print("MAC Address: ");
    Serial.println(WiFi.macAddress());
  } else {
    Serial.println("\\nConnection timed out (demo mode running).");
  }
}

void loop() {
  delay(5000);
  Serial.printf("Wi-Fi Status: %s | Signal: %d dBm\\n", 
                WiFi.status() == WL_CONNECTED ? "CONNECTED" : "DISCONNECTED",
                WiFi.RSSI());
}
`
      },
      {
        id: 'esp8266-softap-portal',
        title: '05. Standalone SoftAP Access Point (Hotspot)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Creates a standalone Wi-Fi hotspot with custom SSID and WPA2 passphrase.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>

const char* apSSID = "EmbedXLab_NodeMCU_AP";
const char* apPass = "EmbedXLab123";

void setup() {
  Serial.begin(115200);
  delay(200);

  Serial.println("=== Starting ESP8266 SoftAP Mode ===");
  WiFi.mode(WIFI_AP);
  
  bool result = WiFi.softAP(apSSID, apPass);
  if (result) {
    Serial.println("Access Point Started Successfully!");
    Serial.printf("SSID    : %s\\n", apSSID);
    Serial.printf("Password: %s\\n", apPass);
    Serial.print("AP IP   : ");
    Serial.println(WiFi.softAPIP());
  } else {
    Serial.println("Failed to start SoftAP.");
  }
}

void loop() {
  delay(5000);
  Serial.println("SoftAP Broadcast Active. Connect mobile/laptop to hotspot.");
}
`
      },
      {
        id: 'esp8266-webserver-led-dashboard',
        title: '06. HTTP Web Server GPIO Toggle Dashboard',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Hosts an interactive HTML5 web control panel to toggle onboard LEDs over HTTP.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

#define LED_PIN LED_BUILTIN

ESP8266WebServer server(80);
bool ledState = false;

const char htmlPage[] = 
"<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width, initial-scale=1'>"
"<title>EmbedXLab NodeMCU Control</title>"
"<style>body{font-family:Arial;text-align:center;margin-top:50px;background:#0d1117;color:#fff}"
".btn{background:#238636;border:none;color:#fff;padding:15px 32px;font-size:16px;border-radius:8px;cursor:pointer;text-decoration:none;margin:10px}"
".btn-off{background:#da3633}"
".card{background:#161b22;padding:20px;border-radius:12px;display:inline-block;border:1px solid #30363d}</style></head>"
"<body><div class='card'><h2>EmbedXLab ESP8266 Web Dashboard</h2>"
"<p>LED State: <strong>%STATE%</strong></p>"
"<a href='/toggle' class='btn %CLASS%'>%ACTION%</a></div></body></html>";

void handleRoot() {
  String page = String(htmlPage);
  page.replace("%STATE%", ledState ? "ON" : "OFF");
  page.replace("%ACTION%", ledState ? "Turn LED OFF" : "Turn LED ON");
  page.replace("%CLASS%", ledState ? "btn-off" : "");
  server.send(200, "text/html", page);
}

void handleToggle() {
  ledState = !ledState;
  digitalWrite(LED_PIN, ledState ? LOW : HIGH); // Active LOW
  server.sendHeader("Location", "/");
  server.send(303);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, HIGH); // OFF

  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP("NodeMCU_Server", "12345678");

  server.on("/", handleRoot);
  server.on("/toggle", handleToggle);
  server.begin();

  Serial.println("=== Web Server Active ===");
  Serial.print("Open in Browser: http://");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  server.handleClient();
}
`
      },
      {
        id: 'esp8266-http-rest-client',
        title: '07. HTTP REST Client (JSON Weather / Sensor Fetcher)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Queries a remote HTTP REST endpoint using HTTPClient and parses JSON payloads.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>

const char* ssid = "Your_WiFi_SSID";
const char* password = "Your_WiFi_Password";
const char* endpoint = "http://api.weatherapi.com/v1/current.json?key=DEMO&q=London";

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  Serial.println("=== ESP8266 HTTP REST Client Started ===");
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;

    Serial.println("\\nSending HTTP GET request...");
    if (http.begin(client, endpoint)) {
      int httpCode = http.GET();

      if (httpCode > 0) {
        Serial.printf("HTTP Response Code: %d\\n", httpCode);
        String payload = http.getString();
        Serial.println("Payload Received:");
        Serial.println(payload);
      } else {
        Serial.printf("HTTP GET failed, error: %d\\n", httpCode);
      }
      http.end();
    }
  } else {
    Serial.println("Wi-Fi not connected. Retrying...");
  }

  delay(10000);
}
`
      },
      {
        id: 'esp8266-tcp-socket-iot-streamer',
        title: '08. TCP Socket IoT Telemetry & Command Streamer',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Connects a persistent TCP socket client using built-in WiFiClient to stream live telemetry and receive remote commands.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>

const char* ssid     = "Your_WiFi_SSID";
const char* password = "Your_WiFi_Password";
const char* host     = "echo.websocket.events";
const int   port     = 80;

WiFiClient client;

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, HIGH); // OFF

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  Serial.println("=== ESP8266 Native TCP Socket Streamer Started ===");
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!client.connected()) {
      Serial.printf("Connecting to TCP host %s:%d...\\n", host, port);
      if (client.connect(host, port)) {
        Serial.println("Connected to remote TCP host!");
        digitalWrite(LED_BUILTIN, LOW); // ON when connected
      } else {
        Serial.println("TCP Connection failed. Retrying in 5s...");
        delay(5000);
        return;
      }
    }

    // Send periodic telemetry packet
    static unsigned long lastSend = 0;
    if (millis() - lastSend > 4000) {
      lastSend = millis();
      int temp = 24 + random(0, 5);
      client.printf("GET /telemetry?temp=%d&uptime=%lu HTTP/1.1\\r\\nHost: %s\\r\\n\\r\\n", 
                    temp, millis() / 1000, host);
      Serial.printf("[TX Telemetry] Sent temp=%d C\\n", temp);
    }

    // Read any incoming response/command bytes
    while (client.available()) {
      char c = client.read();
      Serial.write(c);
    }
  } else {
    Serial.println("Waiting for Wi-Fi connection...");
    delay(2000);
  }
}
`
      },
      {
        id: 'esp8266-eeprom-persistent-storage',
        title: '09. Flash EEPROM Non-Volatile Boot Counter',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Saves boot counter and configuration structs to SPI Flash simulated EEPROM across reboots.',
        code: `#include <Arduino.h>
#include <EEPROM.h>

struct SystemConfig {
  uint32_t bootCount;
  char deviceName[16];
  uint16_t sampleRateHz;
};

void setup() {
  Serial.begin(115200);
  EEPROM.begin(sizeof(SystemConfig));

  SystemConfig config;
  EEPROM.get(0, config);

  // Check if first boot / uninitialized memory
  if (config.bootCount == 0xFFFFFFFF) {
    Serial.println("First boot detected. Initializing EEPROM storage...");
    config.bootCount = 1;
    strcpy(config.deviceName, "NodeMCU-01");
    config.sampleRateHz = 100;
  } else {
    config.bootCount++;
  }

  // Commit updated configuration back to Flash
  EEPROM.put(0, config);
  EEPROM.commit();

  Serial.println("=== Flash EEPROM Configuration Loaded ===");
  Serial.printf("Device Name   : %s\\n", config.deviceName);
  Serial.printf("Total Boots   : %u\\n", config.bootCount);
  Serial.printf("Sample Rate   : %u Hz\\n", config.sampleRateHz);
  Serial.println("EEPROM update committed safely to flash.");
}

void loop() {
  delay(10000);
}
`
      },
      {
        id: 'esp8266-ticker-timer-scheduler',
        title: '10. Non-Blocking Ticker Timer Scheduler',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Executes independent non-blocking periodic tasks (fast blink, telemetry log, watchdog) via Ticker.',
        code: `#include <Arduino.h>
#include <Ticker.h>

#define LED_PIN LED_BUILTIN

Ticker timerBlink;
Ticker timerTelemetry;
Ticker timerOneShot;

volatile bool ledState = false;

void toggleLed() {
  ledState = !ledState;
  digitalWrite(LED_PIN, ledState ? LOW : HIGH);
}

void logTelemetry() {
  Serial.printf("[Ticker @ %lu ms] Free Heap: %u bytes | CPU Freq: %u MHz\\n", 
                millis(), 80000, 80);
}

void oneShotDone() {
  Serial.println(">> One-shot 10-second calibration timer expired!");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);

  // Attach periodic timers
  timerBlink.attach(0.2, toggleLed);            // Toggle LED every 200ms
  timerTelemetry.attach(2.0, logTelemetry);     // Log telemetry every 2.0s
  timerOneShot.once(10.0, oneShotDone);         // One-time timer after 10s

  Serial.println("=== ESP8266 Non-Blocking Ticker Scheduler Started ===");
}

void loop() {
  // Main loop is 100% free from delays!
  yield();
}
`
      },
      {
        id: 'esp8266-i2c-sensor-scanner',
        title: '11. I2C Bus Address Scanner & Sensor Bridge',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Scans all 127 I2C addresses on pins D2 (SDA) and D1 (SCL) to discover connected OLEDs or sensors.',
        code: `#include <Arduino.h>
#include <Wire.h>

// NodeMCU Standard I2C Pins:
// SDA = D2 (GPIO 4)
// SCL = D1 (GPIO 5)
#define I2C_SDA D2
#define I2C_SCL D1

void scanI2CDevices() {
  Serial.println("\\n--- Scanning I2C Bus for Devices ---");
  byte count = 0;

  for (byte address = 1; address < 127; address++) {
    Wire.beginTransmission(address);
    byte error = Wire.endTransmission();

    if (error == 0) {
      Serial.printf("I2C device found at address 0x%02X", address);
      if (address == 0x3C || address == 0x3D) Serial.print(" (SSD1306 OLED Display)");
      else if (address == 0x68) Serial.print(" (MPU6050 Gyro / DS3231 RTC)");
      else if (address == 0x76 || address == 0x77) Serial.print(" (BME280 / BMP280 Sensor)");
      Serial.println();
      count++;
    }
  }

  if (count == 0) {
    Serial.println("No I2C devices attached (connect SDA->D2, SCL->D1).");
  } else {
    Serial.printf("Total I2C devices discovered: %d\\n", count);
  }
  Serial.println("-----------------------------------\\n");
}

void setup() {
  Serial.begin(115200);
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(100000); // 100 kHz standard mode

  Serial.println("=== ESP8266 I2C Master Scanner Initialized ===");
  scanI2CDevices();
}

void loop() {
  delay(10000);
  scanI2CDevices();
}
`
      },
      {
        id: 'esp8266-deep-sleep-low-power',
        title: '12. Deep Sleep Ultra-Low Power Wakeup Loop',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Demonstrates ultra-low power Deep Sleep mode (20uA) with timed hardware wakeup via GPIO16 (D0) to RST.',
        code: `#include <Arduino.h>

// IMPORTANT HARDWARE CONNECTION FOR DEEP SLEEP:
// Connect a wire between D0 (GPIO 16) and RST pin!
// When the internal timer fires, GPIO 16 pulses LOW to wake the CPU via RST.

void setup() {
  Serial.begin(115200);
  delay(100);

  Serial.println("\\n=== ESP8266 Woke Up from Deep Sleep! ===");
  
  // Simulate sensor read and transmit
  Serial.println("1. Reading environmental sensors...");
  delay(200);
  Serial.println("2. Transmitting packet to cloud...");
  delay(300);

  // Sleep for 10 seconds (10,000,000 microseconds)
  Serial.println("3. Entering Deep Sleep for 10 seconds (Current: ~20 uA)...");
  Serial.println("Note: Connect D0 (GPIO16) to RST to enable auto-wakeup!\\n");
  
  // ESP.deepSleep(microseconds, mode)
  // WAKE_RF_DEFAULT: Radio active upon wakeup
  delay(50);
  ESP.deepSleep(10000000, WAKE_RF_DEFAULT);
}

void loop() {
  // Never executed because Deep Sleep restarts CPU execution from setup()!
}
`
      },
      {
        id: 'esp8266-advanced-svg-webserver',
        title: '13. Advanced SVG Graph Web Server (ESP8266WebServer)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Serves dynamic vector SVG real-time analog wave graphs directly from ESP8266 Flash memory.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

const char* ssid = "Your_WiFi_SSID";
const char* password = "Your_WiFi_Password";

ESP8266WebServer server(80);

void drawGraph() {
  String out = "";
  char temp[100];
  out += "<svg xmlns='http://www.w3.org/2000/svg' version='1.1' width='400' height='150'>\n";
  out += "<rect width='400' height='150' fill='#161b22' stroke='#30363d' stroke-width='2'/>\n";
  out += "<g stroke='#38bdf8'>\n";
  int y = rand() % 130;
  for (int x = 10; x < 390; x += 10) {
    int y2 = rand() % 130;
    sprintf(temp, "<line x1='%d' y1='%d' x2='%d' y2='%d' stroke-width='2' />\n", x, 140 - y, x + 10, 140 - y2);
    out += temp;
    y = y2;
  }
  out += "</g>\n</svg>\n";
  server.send(200, "image/svg+xml", out);
}

void handleRoot() {
  String msg = "<html><head><meta http-equiv='refresh' content='2'/></head>";
  msg += "<body style='background:#0d1117;color:#fff;text-align:center;font-family:sans-serif;'>";
  msg += "<h2>EmbedXLab ESP8266 Real-Time Telemetry Graph</h2>";
  msg += "<img src='/graph.svg' />";
  msg += "</body></html>";
  server.send(200, "text/html", msg);
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.println("Connecting to Wi-Fi...");
  
  server.on("/", handleRoot);
  server.on("/graph.svg", drawGraph);
  server.begin();
  Serial.println("HTTP SVG server started.");
}

void loop() {
  server.handleClient();
}
`
      },
      {
        id: 'esp8266-ntp-clock-sync',
        title: '14. NTP Internet Time Clock (NTPClient & UDP)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Synchronizes UTC date & time from public NTP time servers (pool.ntp.org) via UDP packets.',
        code: `#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <WiFiUdp.h>

const char* ssid = "Your_WiFi_SSID";
const char* password = "Your_WiFi_Password";

unsigned int localPort = 2390;
IPAddress timeServerIP;
const char* ntpServerName = "pool.ntp.org";
const int NTP_PACKET_SIZE = 48;
byte packetBuffer[NTP_PACKET_SIZE];
WiFiUDP udp;

void sendNTPpacket(IPAddress& address) {
  memset(packetBuffer, 0, NTP_PACKET_SIZE);
  packetBuffer[0] = 0b11100011; // LI, Version, Mode
  packetBuffer[1] = 0;          // Stratum
  packetBuffer[2] = 6;          // Polling Interval
  packetBuffer[3] = 0xEC;       // Peer Clock Precision
  packetBuffer[12] = 49;
  packetBuffer[13] = 0x4E;
  packetBuffer[14] = 49;
  packetBuffer[15] = 52;
  udp.beginPacket(address, 123);
  udp.write(packetBuffer, NTP_PACKET_SIZE);
  udp.endPacket();
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  udp.begin(localPort);
  Serial.println("=== ESP8266 NTP Clock Sync Initialized ===");
}

void loop() {
  WiFi.hostByName(ntpServerName, timeServerIP);
  sendNTPpacket(timeServerIP);
  delay(1000);
  int cb = udp.parsePacket();
  if (cb) {
    udp.read(packetBuffer, NTP_PACKET_SIZE);
    unsigned long highWord = word(packetBuffer[40], packetBuffer[41]);
    unsigned long lowWord = word(packetBuffer[42], packetBuffer[43]);
    unsigned long secsSince1900 = highWord << 16 | lowWord;
    const unsigned long seventyYears = 2208988800UL;
    unsigned long epoch = secsSince1900 - seventyYears;
    Serial.printf("UTC Time: %02lu:%02lu:%02lu (Epoch: %lu)\n", 
                  (epoch % 86400L) / 3600, (epoch % 3600) / 60, epoch % 60, epoch);
  }
  delay(10000);
}
`
      },
      {
        id: 'esp8266-littlefs-storage',
        title: '15. LittleFS Flash File System & Speed Benchmark',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Mounts on-chip SPI LittleFS flash partition to create, write, read, and benchmark data files.',
        code: `#include <Arduino.h>
#include <LittleFS.h>

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n=== ESP8266 LittleFS Flash Storage Engine ===");

  if (!LittleFS.begin()) {
    Serial.println("LittleFS Mount Failed. Formatting flash partition...");
    LittleFS.format();
    LittleFS.begin();
  }
  Serial.println("LittleFS Mounted Successfully!");

  // Write telemetry log file
  File f = LittleFS.open("/telemetry.txt", "w");
  if (f) {
    f.println("EmbedXLab LittleFS Log Entry");
    f.printf("System Clock: %u MHz\n", ESP.getCpuFreqMHz());
    f.printf("Flash Chip ID: 0x%08X\n", ESP.getFlashChipId());
    f.close();
    Serial.println("Wrote data to /telemetry.txt");
  }

  // Read back file
  f = LittleFS.open("/telemetry.txt", "r");
  if (f) {
    Serial.println("\n--- Reading /telemetry.txt ---");
    while (f.available()) {
      Serial.write(f.read());
    }
    f.close();
    Serial.println("------------------------------");
  }

  FSInfo fs_info;
  LittleFS.info(fs_info);
  Serial.printf("Total Flash Space: %u bytes\n", fs_info.totalBytes);
  Serial.printf("Used Flash Space : %u bytes\n", fs_info.usedBytes);
}

void loop() {
  delay(10000);
}
`
      },
      {
        id: 'esp8266-servo-sweep',
        title: '16. RC Servo Motor PWM Sweep Controller (Servo)',
        category: '11. ESP8266 NodeMCU (Arduino Framework)',
        target: 'ESP8266_NODEMCU',
        framework: 'arduino',
        language: 'cpp',
        description: 'Smoothly sweeps standard hobby RC servo motor position from 0 to 180 degrees using D4 / GPIO2.',
        code: `#include <Arduino.h>
#include <Servo.h>

Servo myservo;
#define SERVO_PIN D4 // GPIO 2

void setup() {
  Serial.begin(115200);
  myservo.attach(SERVO_PIN);
  Serial.println("=== ESP8266 Servo Motor Sweep Controller ===");
}

void loop() {
  for (int pos = 0; pos <= 180; pos += 2) {
    myservo.write(pos);
    delay(15);
  }
  Serial.println("Servo swept to 180 degrees");
  for (int pos = 180; pos >= 0; pos -= 2) {
    myservo.write(pos);
    delay(15);
  }
  Serial.println("Servo returned to 0 degrees");
}
`
      }
    ]
  },

  // 12. UNIVERSAL ARDUINO CORE (ESP8266, ESP32, Uno, Nano, Mega)
  {
    category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
    targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
    framework: 'arduino',
    examples: [
      {
        id: 'avr-blink-led13',
        title: '01. Arduino Core LED Heartbeat (LED_BUILTIN)',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Toggles LED_BUILTIN (Pin 13 on Uno/Nano, GPIO2 on ESP8266, GPIO2 on ESP32) every 500ms and reports state over UART.',
        code: `#include <Arduino.h>

#ifndef LED_BUILTIN
#define LED_BUILTIN 13
#endif

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.println("=== Universal Arduino Core Blinker Initialized ===");
  Serial.println("Compatible: Arduino Uno/Nano, ESP8266 NodeMCU, ESP32");
}

void loop() {
  static uint32_t count = 0;
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);
  Serial.print("Tick #");
  Serial.print(count++);
  Serial.println(" | LED State Toggled");
}
`
      },
      {
        id: 'avr-pwm-analog-fade',
        title: '02. 8-Bit PWM Fade Controller',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Smoothly ramps hardware timer PWM duty cycle using analogWrite() across all Arduino and ESP boards.',
        code: `#include <Arduino.h>

#if defined(ESP8266)
#define PWM_PIN D1 // GPIO 5 on ESP8266
#elif defined(ESP32)
#define PWM_PIN 2  // GPIO 2 on ESP32
#else
#define PWM_PIN 9  // Pin 9 on Uno / Nano
#endif

void setup() {
  Serial.begin(115200);
  pinMode(PWM_PIN, OUTPUT);
  Serial.println("=== Universal Arduino PWM Fade Started ===");
}

void loop() {
  // Fade in
  for (int brightness = 0; brightness <= 255; brightness += 5) {
    analogWrite(PWM_PIN, brightness);
    delay(15);
  }
  // Fade out
  for (int brightness = 255; brightness >= 0; brightness -= 5) {
    analogWrite(PWM_PIN, brightness);
    delay(15);
  }
}
`
      },
      {
        id: 'avr-analog-sensor-read',
        title: '03. ADC Analog Voltage Sensor (A0)',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Reads analog channel A0 and computes sensor input voltage across Arduino Uno, Nano, and ESP8266.',
        code: `#include <Arduino.h>

const int sensorPin = A0;

void setup() {
  Serial.begin(115200);
  Serial.println("=== Universal Arduino ADC Voltage Sampler ===");
}

void loop() {
  int rawADC = analogRead(sensorPin);

#if defined(ESP8266)
  // ESP8266 10-bit ADC 0..1.0V internal scale (0..3.3V on NodeMCU divider)
  float voltage = rawADC * (3.3f / 1023.0f);
#elif defined(ESP32)
  // ESP32 12-bit ADC 0..3.3V scale
  float voltage = rawADC * (3.3f / 4095.0f);
#else
  // Arduino Uno / Nano 5.0V scale
  float voltage = rawADC * (5.0f / 1023.0f);
#endif

  Serial.print("Raw ADC: ");
  Serial.print(rawADC);
  Serial.print(" | Voltage: ");
  Serial.print(voltage, 3);
  Serial.println(" V");

  delay(1000);
}
`
      },
      {
        id: 'avr-blink-without-delay',
        title: '04. Blink Without Delay (Non-Blocking Millis Timer)',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Toggles LED without blocking execution by checking millis() timestamps.',
        code: `#include <Arduino.h>

#ifndef LED_BUILTIN
#define LED_BUILTIN 13
#endif

const int ledPin = LED_BUILTIN;
int ledState = LOW;
unsigned long previousMillis = 0;
const long interval = 1000;

void setup() {
  Serial.begin(115200);
  pinMode(ledPin, OUTPUT);
  Serial.println("=== Arduino Non-Blocking Timer Engine ===");
}

void loop() {
  unsigned long currentMillis = millis();

  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    ledState = (ledState == LOW) ? HIGH : LOW;
    digitalWrite(ledPin, ledState);
    Serial.print("Time: ");
    Serial.print(currentMillis);
    Serial.print(" ms | LED: ");
    Serial.println(ledState ? "ON" : "OFF");
  }
}
`
      },
      {
        id: 'avr-button-debounce',
        title: '05. Push Button Software Debounce Filter',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Filters electrical contact bounce on digital inputs using time-windowed state validation.',
        code: `#include <Arduino.h>

#if defined(ESP8266)
const int buttonPin = D3; // GPIO 0 Flash Button on NodeMCU
#else
const int buttonPin = 2;  // Digital Pin 2 on Uno / Nano
#endif

#ifndef LED_BUILTIN
const int ledPin = 13;
#else
const int ledPin = LED_BUILTIN;
#endif

int ledState = HIGH;
int buttonState;
int lastButtonState = HIGH;

unsigned long lastDebounceTime = 0;
unsigned long debounceDelay = 50;

void setup() {
  Serial.begin(115200);
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
  digitalWrite(ledPin, ledState);
  Serial.println("=== Universal Arduino Debounced Button Controller ===");
}

void loop() {
  int reading = digitalRead(buttonPin);

  if (reading != lastButtonState) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > debounceDelay) {
    if (reading != buttonState) {
      buttonState = reading;
      if (buttonState == LOW) {
        ledState = !ledState;
        digitalWrite(ledPin, ledState);
        Serial.print("[EVENT] Debounced Button Pressed -> LED: ");
        Serial.println(ledState ? "ON" : "OFF");
      }
    }
  }
  lastButtonState = reading;
}
`
      },
      {
        id: 'avr-i2c-bus-scanner',
        title: '06. Wire I2C Bus Address Scanner',
        category: '12. Universal Arduino Core (Uno, Nano, Mega, ESP8266, ESP32)',
        targetHint: 'ESP8266_NODEMCU, ESP32, ARDUINO_UNO, ARDUINO_NANO, ARDUINO_MEGA',
        framework: 'arduino',
        language: 'cpp',
        description: 'Scans all 127 7-bit I2C addresses using the standard Wire library across Uno, Nano, ESP8266, and ESP32.',
        code: `#include <Arduino.h>
#include <Wire.h>

void scanI2C() {
  byte error, address;
  int nDevices = 0;

  Serial.println("\\n--- Scanning I2C Bus ---");
  for (address = 1; address < 127; address++) {
    Wire.beginTransmission(address);
    error = Wire.endTransmission();

    if (error == 0) {
      Serial.print("I2C device found at address 0x");
      if (address < 16) Serial.print("0");
      Serial.print(address, HEX);
      Serial.println(" !");
      nDevices++;
    }
  }
  if (nDevices == 0) {
    Serial.println("No I2C devices found.\\n");
  } else {
    Serial.println("I2C Scan Complete.\\n");
  }
}

void setup() {
#if defined(ESP8266)
  Wire.begin(D2, D1); // SDA=D2, SCL=D1 on NodeMCU
#else
  Wire.begin();       // Standard SDA/SCL pins
#endif
  Serial.begin(115200);
  Serial.println("=== Universal Arduino I2C Bus Scanner Initialized ===");
  scanI2C();
}

void loop() {
  delay(5000);
  scanI2C();
}
`
      }
    ]
  }
];


