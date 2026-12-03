import { McuKnowledgeBase } from './stm32f401Knowledge';

export const ESP32_KNOWLEDGE: McuKnowledgeBase = {
  targetId: 'ESP32_WROOM_32',
  mcuName: 'ESP32 (Xtensa Dual-Core LX6)',
  vendor: 'Espressif Systems',
  core: 'Dual-core 32-bit Xtensa LX6 (PRO_CPU Core 0 & APP_CPU Core 1)',
  flashSize: '4 MB SPI Flash (0x3F400000 / 0x400D0000 via Memory MMU)',
  ramSize: '520 KB Internal SRAM (SRAM0/1/2 0x3FFAE000 - 0x3FFFFFFF)',
  maxFrequency: '240 MHz (Configurable 80 / 160 / 240 MHz)',
  fpu: 'Hardware IEEE-754 Single Precision Floating-Point Unit',
  clockTreeSummary: 'Main oscillator: 40 MHz crystal (XTL). Main PLL synthesizes 480 MHz BBPLL. CPU_CLK can be PLL_480M / 2 (240 MHz), PLL_480M / 3 (160 MHz), or XTAL (40 MHz). APB_CLK is fixed at 80 MHz. RTC_SLOW_CLK: 150 kHz internal RC or 32.768 kHz external crystal.',
  pinMultiplexing: {
    'GPIO2': ['Onboard User LED (Blue)', 'Strapping Pin (Boot to SPI Flash)', 'ADC2_CH2', 'TOUCH2', 'HSPI_WP'],
    'GPIO0': ['Boot Mode Strap (Hold LOW during Reset to enter UART Download Mode)', 'ADC2_CH1', 'TOUCH1', 'CLK_OUT1'],
    'GPIO1': ['U0TXD (Default UART0 Serial Console TX)', 'CLK_OUT3'],
    'GPIO3': ['U0RXD (Default UART0 Serial Console RX)'],
    'GPIO4': ['ADC2_CH0', 'TOUCH0', 'HSPI_HD', 'Flash Lamp on ESP32-CAM'],
    'GPIO5': ['VSPICS0 (Default SPI Chip Select)', 'SD_DATA2'],
    'GPIO18': ['VSPICLK (Default SPI Clock)', 'SD_CMD'],
    'GPIO19': ['VSPIQ (Default SPI MISO)'],
    'GPIO21': ['Default I2C SDA (Wire)', 'VSPIHD'],
    'GPIO22': ['Default I2C SCL (Wire)', 'VSPIWP'],
    'GPIO23': ['VSPID (Default SPI MOSI)'],
    'GPIO25': ['DAC_1 (8-bit Analog Output)', 'ADC2_CH8', 'RTCIO_6'],
    'GPIO26': ['DAC_2 (8-bit Analog Output)', 'ADC2_CH9', 'RTCIO_7'],
    'GPIO34': ['Input-Only (GPI) ADC1_CH6', 'No internal Pull-up/down'],
    'GPIO35': ['Input-Only (GPI) ADC1_CH7', 'No internal Pull-up/down']
  },
  peripherals: {
    'GPIO_MATRIX': {
      name: 'GPIO Matrix & Direct Low-Level Registers',
      description: 'Espressif full crossbar GPIO Matrix routing and atomic single-cycle register control.',
      baseAddress: '0x3FF44000',
      bus: 'APB Bus (80 MHz)',
      registers: [
        { name: 'GPIO.out_w1ts', offset: '0x08', description: 'Bitwise atomic Set GPIO 0-31 High' },
        { name: 'GPIO.out_w1tc', offset: '0x0C', description: 'Bitwise atomic Clear GPIO 0-31 Low' },
        { name: 'GPIO.enable_w1ts', offset: '0x24', description: 'Atomic Output Enable for GPIO 0-31' },
        { name: 'GPIO.in', offset: '0x3C', description: 'Input logic levels for GPIO 0-31' },
        { name: 'GPIO.status_w1tc', offset: '0x4C', description: 'Interrupt status clear register' },
        { name: 'GPIO.pin[n]', offset: '0x88 + 4*n', description: 'Pin Configuration: PAD_DRIVER, INT_TYPE' }
      ],
      recipes: [
        {
          title: 'Direct Register GPIO Blink on ESP32 (GPIO 2 Onboard Blue LED)',
          description: 'Zero-overhead register manipulation bypassing HAL for ultra-fast pin toggling.',
          code: `#include "soc/gpio_reg.h"
#include "soc/gpio_struct.h"
#include "rom/gpio.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

void app_main(void) {
    // 1. Route GPIO 2 to output function in IO MUX
    gpio_pad_select_gpio(2);

    // 2. Enable GPIO 2 output in direct register
    GPIO.enable_w1ts = (1U << 2);

    while (1) {
        // Set GPIO 2 High (Atomic W1TS)
        GPIO.out_w1ts = (1U << 2);
        vTaskDelay(pdMS_TO_TICKS(500));

        // Set GPIO 2 Low (Atomic W1TC)
        GPIO.out_w1tc = (1U << 2);
        vTaskDelay(pdMS_TO_TICKS(500));
    }
}`
        }
      ]
    },
    'FREERTOS_DUAL_CORE': {
      name: 'SMP FreeRTOS Dual-Core Architecture',
      description: 'Pin high-priority tasks (e.g. control loops or sensor DSP) to Core 1 while Wi-Fi/Bluetooth protocol stack runs on Core 0.',
      baseAddress: '0x3FF00000',
      bus: 'Internal DPORT / CPU Crossbar',
      registers: [
        { name: 'DPORT_PRO_CPU_RECORD_PID', offset: '0x00', description: 'Core 0 Process ID' },
        { name: 'DPORT_APP_CPU_RECORD_PID', offset: '0x04', description: 'Core 1 Process ID' }
      ],
      recipes: [
        {
          title: 'Dedicated Dual-Core Task Pinning (xTaskCreatePinnedToCore)',
          description: 'Runs real-time DSP computation on Core 1 without being preempted by the Wi-Fi/BT stack on Core 0.',
          code: `#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"

static const char *TAG = "DUAL_CORE";

void sensor_task_core1(void *pvParameters) {
    ESP_LOGI(TAG, "Core 1 Task running on CPU %d", xPortGetCoreID());
    while (1) {
        // High-frequency sensor sampling or DSP filter computation
        vTaskDelay(pdMS_TO_TICKS(100));
    }
}

void app_main(void) {
    ESP_LOGI(TAG, "app_main running on CPU %d", xPortGetCoreID());

    // Create Task pinned specifically to Core 1
    xTaskCreatePinnedToCore(
        sensor_task_core1,   // Task function
        "sensor_core1",      // Name
        4096,                // Stack size in words
        NULL,                // Parameter
        5,                   // Priority (High)
        NULL,                // Task handle
        1                    // Core ID (1 = APP_CPU)
    );
}`
        }
      ]
    },
    'WIFI_STATION': {
      name: 'Wi-Fi 802.11 b/g/n Protocol Subsystem',
      description: 'Hardware MAC/BB baseband accelerator with hardware AES/WPA2/WPA3 encryption.',
      baseAddress: '0x3FF70000',
      bus: 'Internal Direct Bus',
      registers: [],
      recipes: [
        {
          title: 'Non-Blocking Wi-Fi Station (STA) Connect with Event Loop',
          description: 'Initializes NVS, default network interface, Wi-Fi event handler, and connects to an AP.',
          code: `#include "esp_wifi.h"
#include "esp_event.h"
#include "nvs_flash.h"
#include "esp_log.h"

static const char *TAG = "WIFI_STA";

static void wifi_event_handler(void* arg, esp_event_base_t event_base, int32_t event_id, void* event_data) {
    if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_START) {
        esp_wifi_connect();
    } else if (event_base == IP_EVENT && event_id == IP_EVENT_STA_GOT_IP) {
        ip_event_got_ip_t* event = (ip_event_got_ip_t*) event_data;
        ESP_LOGI(TAG, "Got IP Address: " IPSTR, IP2STR(&event->ip_info.ip));
    }
}

void wifi_init_sta(const char *ssid, const char *password) {
    ESP_ERROR_CHECK(nvs_flash_init());
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_sta();

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));

    esp_event_handler_instance_t instance_any_id;
    esp_event_handler_instance_t instance_got_ip;
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_handler, NULL, &instance_any_id));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(IP_EVENT, IP_EVENT_STA_GOT_IP, &wifi_event_handler, NULL, &instance_got_ip));

    wifi_config_t wifi_config = { 0 };
    snprintf((char *)wifi_config.sta.ssid, sizeof(wifi_config.sta.ssid), "%s", ssid);
    snprintf((char *)wifi_config.sta.password, sizeof(wifi_config.sta.password), "%s", password);

    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &wifi_config));
    ESP_ERROR_CHECK(esp_wifi_start());
}`
        }
      ]
    }
  }
};
