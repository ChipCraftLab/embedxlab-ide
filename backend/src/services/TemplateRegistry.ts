import { FrameworkType } from '../types';

export interface TemplateResolution {
  filename: string;
  language: 'c' | 'cpp' | 'python';
  content: string;
  description: string;
}

export class TemplateRegistry {
  /**
   * Resolves the exact boilerplate starter code based on Target board + Framework paradigm
   */
  public static resolveTemplate(
    targetId: string,
    framework: FrameworkType = 'mbed',
    templateChoice: 'standard' | 'empty' = 'standard'
  ): TemplateResolution {
    const target = targetId.toUpperCase();
    const isEsp8266 = target.includes('ESP8266') || target.includes('NODEMCU');
    const isEsp32 = (target.includes('ESP32') || target.includes('ESP_')) && !isEsp8266;
    const isEsp = isEsp8266 || isEsp32;
    const isAvr = target.startsWith('ARDUINO_');
    const isCam = target.includes('CAM');
    const isS3 = target.includes('S3');
    const isC3 = target.includes('C3');
    const isC6 = target.includes('C6');
    const isStm32 = target.includes('F401') || target.includes('F429') || target.includes('F407') || target.includes('STM32') || target.includes('NUCLEO') || target.includes('DISCO');
    const isKl27 = target.includes('KL27') || target.includes('KL25') || target.includes('FRDM');
    const isLpc = target.includes('LPC1768') || target.includes('LPC');
    const isRp2040 = target.includes('RP2040') || target.includes('PICO');

    // 1. EMPTY TEMPLATE
    if (templateChoice === 'empty') {
      if (framework === 'micropython') {
        if (isRp2040) {
          return {
            filename: 'main.py',
            language: 'python',
            description: `Blank MicroPython script for Raspberry Pi Pico (RP2040)`,
            content: `# MicroPython on Raspberry Pi Pico (RP2040)
# GPIO25 = onboard LED
import machine
import rp2
import time

# machine.freq() — default is 125 MHz at boot
print(f"CPU frequency: {machine.freq() // 1_000_000} MHz")

# Onboard LED is on GPIO 25
led = machine.Pin(25, machine.Pin.OUT)

while True:
    led.toggle()
    time.sleep_ms(500)
`
          };
        }
        return {
          filename: 'main.py',
          language: 'python',
          description: `Blank MicroPython script for ${targetId}`,
          content: `# MicroPython Application Entry Point (${targetId})
# Add your hardware control logic below

import machine
import time

print("MicroPython ready on ${targetId}")
`
        };
      }

      if (framework === 'arduino' || isEsp8266 || isAvr) {
        return {
          filename: 'main.cpp',
          language: 'cpp',
          description: `Blank Arduino sketch for ${targetId}`,
          content: `// Arduino Application (${targetId})
#include <Arduino.h>

void setup() {
  Serial.begin(115200);
  Serial.println("${targetId} initialized.");
}

void loop() {
  // Main execution loop
  delay(1000);
}
`
        };
      }

      if (framework === 'esp-idf' && isEsp32) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `Blank ESP-IDF FreeRTOS project for ${targetId}`,
          content: `// ESP-IDF Native FreeRTOS Application (${targetId})
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"

static const char *TAG = "MAIN";

void app_main(void) {
    ESP_LOGI(TAG, "Application entry point on ${targetId}");
    while (1) {
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}
`
        };
      }

      if (framework === 'cmsis' || framework === 'baremetal') {
        return {
          filename: 'main.c',
          language: 'c',
          description: `Blank Bare-Metal Register project for ${targetId}`,
          content: `// Bare-Metal Register Project (${targetId})
#include <stdint.h>

int main(void) {
    // Direct register initialization
    while (1) {
        // Embedded control loop
    }
    return 0;
}
`
        };
      }

      return {
        filename: 'main.cpp',
        language: 'cpp',
        description: `Blank Mbed-CE C++ project for ${targetId}`,
        content: `#include "mbed.h"

int main() {
    // Application entry point for ${targetId}
    while (true) {
        ThisThread::sleep_for(1s);
    }
}
`
      };
    }

    // 2. MICROPYTHON FRAMEWORK
    if (framework === 'micropython') {
      if (isRp2040) {
        // Rich RP2040-specific template using official MicroPython quickref
        return {
          filename: 'main.py',
          language: 'python',
          description: `MicroPython RP2040 hardware demo — GPIO, ADC, Timer, PIO`,
          content: `# ================================================================
# MicroPython on Raspberry Pi Pico (RP2040)
# Ref: https://docs.micropython.org/en/latest/rp2/quickref.html
# ================================================================
import machine
import rp2
import time

# ── Board Control ────────────────────────────────────────────────
# machine.freq() — read or set CPU frequency (default: 125 MHz at boot)
# Valid range: < 48 MHz to ~250 MHz; peripheral freq: 48 MHz or same as MCU
print(f"CPU : {machine.freq() // 1_000_000} MHz")

# ── GPIO / Pin ───────────────────────────────────────────────────
# GPIO 25 = onboard LED on Raspberry Pi Pico
led = machine.Pin(25, machine.Pin.OUT)     # output pin
btn = machine.Pin(15, machine.Pin.IN, machine.Pin.PULL_UP)  # input with pull-up

# ── ADC ──────────────────────────────────────────────────────────
# RP2040 has 4 x 12-bit ADC channels (GP26-GP29) + internal temperature
# ADC range: 0 – 3.3 V, read_u16() returns 0 – 65535
adc = machine.ADC(machine.ADC.CORE_TEMP)  # internal temperature sensor

def read_temp_celsius():
    """Convert raw ADC reading to Celsius per RP2040 datasheet."""
    raw = adc.read_u16()
    volts = raw * (3.3 / 65535)
    return 27 - (volts - 0.706) / 0.001721

# ── Timer ────────────────────────────────────────────────────────
# RP2040 system timer: global microsecond timebase, unlimited software timers
tick_count = [0]

def on_tick(t):
    tick_count[0] += 1

timer = machine.Timer(period=1000, mode=machine.Timer.PERIODIC, callback=on_tick)

# ── Main Loop ────────────────────────────────────────────────────
print("=== EmbedXLab MicroPython Engine started on RP2040 ===")
count = 0

while True:
    led.toggle()
    temp = read_temp_celsius()
    button_state = "pressed" if btn.value() == 0 else "released"
    print(f"[{count:04d}] LED={'ON' if led.value() else 'OFF'} | Temp={temp:.1f}\u00b0C | "
          f"Button={button_state} | Timer ticks={tick_count[0]}")
    count += 1
    time.sleep_ms(500)
`
        };
      }

      // Generic MicroPython template (ESP32, STM32 etc.)
      const pinNum = isEsp ? '2' : isStm32 ? '"PA5"' : '"PTB18"';
      return {
        filename: 'main.py',
        language: 'python',
        description: `MicroPython hardware heartbeat for ${targetId}`,
        content: `# ==========================================================
# MicroPython Embedded Application
# Target: ${targetId}
# ==========================================================
import machine
import time

# Initialize On-board Status LED
led = machine.Pin(${pinNum}, machine.Pin.OUT)

print("=== EmbedXLab MicroPython Started on ${targetId} ===")
count = 0

while True:
    led.value(not led.value())
    print(f"Heartbeat tick #{count} | LED State: {led.value()}")
    count += 1
    time.sleep_ms(500)
`
      };
    }

    // 3. ARDUINO FRAMEWORK (ESP8266, ESP32, Classic AVR)
    if (framework === 'arduino' || isEsp8266 || isAvr) {
      if (isCam) {
        return {
          filename: 'main.cpp',
          language: 'cpp',
          description: `Arduino ESP32-CAM OV2640 Image Pipeline`,
          content: `// ==========================================================
// Arduino-ESP32 Core: AI-Thinker ESP32-CAM Camera Streamer
// Target: AI-Thinker ESP32-CAM (OV2640 + 4MB PSRAM)
// ==========================================================
#include <Arduino.h>
#include "esp_camera.h"

// ESP32-CAM On-board Flash Lamp LED is on GPIO 4
#define FLASH_LED_PIN 4

void setup() {
  Serial.begin(115200);
  pinMode(FLASH_LED_PIN, OUTPUT);
  Serial.println("ESP32-CAM Initialized. Ready for OV2640 capture.");
}

void loop() {
  // Flash lamp pulse heartbeat
  digitalWrite(FLASH_LED_PIN, HIGH);
  delay(100);
  digitalWrite(FLASH_LED_PIN, LOW);
  delay(2000);
}
`
        };
      }

      if (isEsp8266) {
        return {
          filename: 'main.cpp',
          language: 'cpp',
          description: `Arduino ESP8266 NodeMCU Dual-LED Active-LOW Blinker`,
          content: `// ==========================================================
// Arduino ESP8266 NodeMCU Application
// Target: ${targetId} | Architecture: Xtensa L106
// ==========================================================
#include <Arduino.h>

// On-board LED: GPIO 2 (D4, Blue module LED, Active LOW)
#define LED_PIN LED_BUILTIN

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("=== EmbedXLab ESP8266 NodeMCU Ready ===");
  Serial.printf("CPU Freq: %u MHz | Free Heap: %u bytes\\n", ESP.getCpuFreqMHz(), ESP.getFreeHeap());
}

void loop() {
  static uint32_t count = 0;
  digitalWrite(LED_PIN, LOW);  // ON (Active LOW)
  delay(500);
  digitalWrite(LED_PIN, HIGH); // OFF
  delay(500);

  Serial.printf("Heartbeat tick #%u | Free Heap: %u bytes\\n", count++, ESP.getFreeHeap());
}
`
        };
      }

      if (isAvr) {
        return {
          filename: 'main.cpp',
          language: 'cpp',
          description: `Arduino AVR Blinky (Uno / Nano / Mega)`,
          content: `// ==========================================================
// Arduino AVR Application
// Target: ${targetId} | Architecture: AVR 8-bit
// ==========================================================
#include <Arduino.h>

#define LED_PIN 13

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("=== EmbedXLab Arduino AVR Ready ===");
}

void loop() {
  static uint32_t count = 0;
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);

  Serial.print("Heartbeat tick #");
  Serial.println(count++);
}
`
        };
      }

      // Default ESP32 Arduino
      return {
        filename: 'main.cpp',
        language: 'cpp',
        description: `Arduino ESP32 Core Blinky & Serial Console`,
        content: `// ==========================================================
// Arduino ESP32 Core Application
// Target: ${targetId} | Core: Dual-Core Xtensa LX6
// ==========================================================
#include <Arduino.h>

// On-board LED: GPIO 2 on ESP32 DevKit
#define LED_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("=== EmbedXLab Arduino-ESP32 Engine Started ===");
  Serial.println("Target: ${targetId} | Core: C++");
}

void loop() {
  static uint32_t count = 0;
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);

  Serial.printf("Heartbeat tick #%u | Running on Core %d\\n", count++, xPortGetCoreID());
}
`
      };
    }

    // 4. ESP-IDF (Native FreeRTOS — ESP32 only)
    if (framework === 'esp-idf' || (isEsp32 && framework !== 'baremetal')) {
      return {
        filename: 'main.c',
        language: 'c',
        description: `ESP-IDF SMP FreeRTOS Dual-Core Task Pinning`,
        content: `// ==========================================================
// ESP-IDF Native FreeRTOS Application
// Target: ${targetId}
// ==========================================================
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"
#include "esp_log.h"

static const char *TAG = "EMBEDXLAB_ESP32";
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
    ESP_LOGI(TAG, "Booting ESP-IDF FreeRTOS Engine on ${targetId}...");

    // Spawn high-priority task pinned to Core 1
    xTaskCreatePinnedToCore(
        blink_task,
        "blink_task",
        2048,
        NULL,
        5,
        NULL,
        1
    );
}
`
      };
    }

    // 5. BARE-METAL CMSIS / DIRECT REGISTERS
    if (framework === 'cmsis' || framework === 'baremetal') {
      if (isEsp) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `Direct Register Atomic GPIO Matrix for ${targetId}`,
          content: `// ==========================================================
// Bare-Metal Direct Register Control
// Target: ${targetId}
// ==========================================================
#include <stdint.h>

// ESP32 Atomic GPIO Registers (0x3FF44000)
#define GPIO_OUT_W1TS_REG    (*(volatile uint32_t *)0x3FF44008U)
#define GPIO_OUT_W1TC_REG    (*(volatile uint32_t *)0x3FF4400CU)
#define GPIO_ENABLE_W1TS_REG  (*(volatile uint32_t *)0x3FF44024U)

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

void app_main(void) {
    // 1. Enable GPIO 2 output in atomic register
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
        };
      }

      if (isStm32) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `STM32F401RE Bare-Metal CMSIS (GPIOA LD2 PA5)`,
          content: `// ==========================================================
// Bare-Metal CMSIS Register-Level Firmware
// Target: STMicroelectronics NUCLEO-F401RE (Cortex-M4F)
// ==========================================================
#include <stdint.h>

// Peripheral Base Addresses & Register Definitions
#define RCC_BASE        0x40023800U
#define RCC_AHB1ENR     (*(volatile uint32_t *)(RCC_BASE + 0x30U))

#define GPIOA_BASE      0x40020000U
#define GPIOA_MODER     (*(volatile uint32_t *)(GPIOA_BASE + 0x00U))
#define GPIOA_ODR       (*(volatile uint32_t *)(GPIOA_BASE + 0x14U))

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

int main(void) {
    // 1. Enable AHB1 peripheral clock for GPIOA (Bit 0)
    RCC_AHB1ENR |= (1U << 0);

    // 2. Configure PA5 (User LED LD2) as General Purpose Output (MODER5 = 01)
    GPIOA_MODER &= ~(3U << (5 * 2));
    GPIOA_MODER |=  (1U << (5 * 2));

    while (1) {
        // 3. Toggle PA5 pin (Bit 5 in Output Data Register)
        GPIOA_ODR ^= (1U << 5);
        delay_cycles(2000000);
    }
    return 0;
}
`
        };
      }

      if (isKl27) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `NXP FRDM-KL27Z Bare-Metal CMSIS (PTB18 Red LED)`,
          content: `// ==========================================================
// Bare-Metal CMSIS Register-Level Firmware
// Target: NXP Kinetis FRDM-KL27Z (Cortex-M0+)
// ==========================================================
#include <stdint.h>

#define SIM_SCGC5       (*(volatile uint32_t *)(0x40048038U))
#define PORTB_PCR18     (*(volatile uint32_t *)(0x4004A048U))
#define GPIOB_PDDR      (*(volatile uint32_t *)(0x400FF054U))
#define GPIOB_PTOR      (*(volatile uint32_t *)(0x400FF04CU))

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

int main(void) {
    // 1. Enable Clock Gating for PORTB (Bit 10)
    SIM_SCGC5 |= (1U << 10);

    // 2. Configure PTB18 pin mux as GPIO (MUX = 001)
    PORTB_PCR18 = (1U << 8);

    // 3. Configure PTB18 as Output
    GPIOB_PDDR |= (1U << 18);

    while (1) {
        // 4. Toggle PTB18 Red LED via Port Toggle Output Register
        GPIOB_PTOR = (1U << 18);
        delay_cycles(1200000);
    }
    return 0;
}
`
        };
      }

      if (isLpc) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `NXP LPC1768 Bare-Metal CMSIS (Fast I/O FIOPIN)`,
          content: `// ==========================================================
// Bare-Metal CMSIS Register-Level Firmware
// Target: NXP LPC1768 (Cortex-M3 @ 96 MHz)
// ==========================================================
#include <stdint.h>

#define LPC_SC_BASE     0x400FC000U
#define PCONP           (*(volatile uint32_t *)(LPC_SC_BASE + 0x0C4U))

#define LPC_GPIO1_BASE  0x2009C020U
#define FIO1DIR         (*(volatile uint32_t *)(LPC_GPIO1_BASE + 0x00U))
#define FIO1PIN         (*(volatile uint32_t *)(LPC_GPIO1_BASE + 0x14U))

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

int main(void) {
    // 1. Power up GPIO peripheral (PCONP bit 15 = PCGPIO)
    PCONP |= (1U << 15);

    // 2. Set P1.18 (LED1), P1.20 (LED2), P1.21 (LED3) as Outputs
    FIO1DIR |= (1U << 18) | (1U << 20) | (1U << 21);

    while (1) {
        // 3. Toggle On-Board LEDs directly via FIOPIN register
        FIO1PIN ^= (1U << 18) | (1U << 20) | (1U << 21);
        delay_cycles(2400000);
    }
    return 0;
}
`
        };
      }

      if (isRp2040) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `RP2040 Pico Bare-Metal SIO (GPIO 25)`,
          content: `// ==========================================================
// Bare-Metal Register-Level Firmware
// Target: Raspberry Pi Pico (RP2040 Dual Cortex-M0+)
// ==========================================================
#include <stdint.h>

#define SIO_BASE          0xD0000000U
#define SIO_GPIO_OUT_XOR  (*(volatile uint32_t *)(SIO_BASE + 0x01CU))
#define SIO_GPIO_OE_SET   (*(volatile uint32_t *)(SIO_BASE + 0x024U))

static void delay_cycles(volatile uint32_t count) {
    while (count--) {
        __asm__ volatile("nop");
    }
}

int main(void) {
    // Enable GPIO 25 output (On-board LED)
    SIO_GPIO_OE_SET = (1U << 25);

    while (1) {
        // Toggle GPIO 25 via Single-Cycle I/O atomic XOR register
        SIO_GPIO_OUT_XOR = (1U << 25);
        delay_cycles(2000000);
    }
    return 0;
}
`
        };
      }
    }

    // 6. VENDOR HAL FRAMEWORK
    if (framework === 'hal') {
      if (isStm32) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `STM32Cube HAL Driver Blinky (HAL_GPIO_TogglePin)`,
          content: `// ==========================================================
// STM32Cube HAL Driver Application
// Target: ST Nucleo-F401RE
// ==========================================================
#include "stm32f4xx_hal.h"

void SystemClock_Config(void);
static void MX_GPIO_Init(void);

int main(void) {
    // Reset of all peripherals, Initializes the Flash interface and the Systick.
    HAL_Init();
    SystemClock_Config();
    MX_GPIO_Init();

    while (1) {
        // Toggle LD2 LED (PA5)
        HAL_GPIO_TogglePin(GPIOA, GPIO_PIN_5);
        HAL_Delay(500);
    }
}

static void MX_GPIO_Init(void) {
    GPIO_InitTypeDef GPIO_InitStruct = {0};

    __HAL_RCC_GPIOA_CLK_ENABLE();
    HAL_GPIO_WritePin(GPIOA, GPIO_PIN_5, GPIO_PIN_RESET);

    GPIO_InitStruct.Pin = GPIO_PIN_5;
    GPIO_InitStruct.Mode = GPIO_MODE_OUTPUT_PP;
    GPIO_InitStruct.Pull = GPIO_NOPULL;
    GPIO_InitStruct.Speed = GPIO_SPEED_FREQ_LOW;
    HAL_GPIO_Init(GPIOA, &GPIO_InitStruct);
}

void SystemClock_Config(void) {
    // Standard 84MHz HCLK Clock Configuration
}
`
        };
      }

      if (isKl27) {
        return {
          filename: 'main.c',
          language: 'c',
          description: `NXP MCUXpresso SDK Driver Blinky (GPIO_PortToggle)`,
          content: `// ==========================================================
// NXP MCUXpresso SDK Driver Application
// Target: NXP FRDM-KL27Z
// ==========================================================
#include "fsl_common.h"
#include "fsl_gpio.h"
#include "fsl_port.h"
#include "fsl_clock.h"

#define BOARD_LED_RED_GPIO GPIOB
#define BOARD_LED_RED_GPIO_PIN 18U

int main(void) {
    CLOCK_EnableClock(kCLOCK_PortB);
    port_pin_config_t config = {kPORT_PullDisable, kPORT_FastSlewRate, kPORT_PassiveFilterDisable, kPORT_LowDriveStrength, kPORT_MuxAsGpio};
    PORT_SetPinConfig(PORTB, BOARD_LED_RED_GPIO_PIN, &config);

    gpio_pin_config_t led_config = {kGPIO_DigitalOutput, 0};
    GPIO_PinInit(BOARD_LED_RED_GPIO, BOARD_LED_RED_GPIO_PIN, &led_config);

    while (1) {
        GPIO_PortToggle(BOARD_LED_RED_GPIO, 1U << BOARD_LED_RED_GPIO_PIN);
        SDK_DelayAtLeastUs(500000, SystemCoreClock);
    }
}
`
        };
      }
    }

    // 7. DEFAULT: MBED-CE C++
    return {
      filename: 'main.cpp',
      language: 'cpp',
      description: `Mbed-CE C++ Object-Oriented Framework (DigitalOut & RTOS)`,
      content: `// ==========================================================
// Mbed-CE (Modern C++ Embedded Framework)
// Target: ${targetId}
// ==========================================================
#include "mbed.h"

// Initialize on-board LED
DigitalOut led(LED1);

int main() {
    printf("\\r\\n=== EmbedXLab: %s Heartbeat Active ===\\r\\n", "${targetId}");

    int count = 0;
    while (true) {
        led = !led;
        printf("Heartbeat tick #%d | LED State: %d\\r\\n", count++, (int)led);
        ThisThread::sleep_for(500ms);
    }
}
`
    };
  }
}
