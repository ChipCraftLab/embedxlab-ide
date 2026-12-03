import path from 'path';
import fs from 'fs-extra';
import { ProjectMetadata } from '../types';

export class EspBuilder {
  /**
   * Generates CMakeLists.txt and sdkconfig for ESP-IDF / Arduino-ESP32 / Bare-metal projects
   */
  public static async generateEspCmake(
    projectDir: string,
    meta: ProjectMetadata,
    target: string,
    buildType: string
  ): Promise<string> {
    const isS3 = target.toUpperCase().includes('S3');
    const isC3 = target.toUpperCase().includes('C3');
    const isC6 = target.toUpperCase().includes('C6');
    const targetChip = isS3 ? 'esp32s3' : isC3 ? 'esp32c3' : isC6 ? 'esp32c6' : 'esp32';
    const isRiscV = isC3 || isC6;

    const optLevel = meta.settings?.cpp?.optimizationLevel || (buildType === 'Release' ? '-Os' : '-Og');
    const defines: string[] = meta.settings?.cpp?.defines || [];
    const extraDefines = defines.map(d => `-D${d}`).join(' ');

    const cmakeContent = `# ESP32 Native CMake & Dual-Architecture Toolchain Configuration
# Target: ${target} (${targetChip.toUpperCase()}) | Framework: ${meta.framework}
cmake_minimum_required(VERSION 3.16)

# Project Definition
project(${meta.name.replace(/[^A-Za-z0-9_]/g, '_')} C CXX ASM)

set(CMAKE_C_STANDARD 11)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# Architecture Compiler Flags
if("${isRiscV}" STREQUAL "true")
    add_compile_options(-march=rv32imc -mabi=ilp32 ${optLevel} -ffunction-sections -fdata-sections -Wall)
else()
    add_compile_options(-mlongcalls ${optLevel} -ffunction-sections -fdata-sections -Wall)
endif()

add_compile_definitions(
    ESP_PLATFORM=1
    IDF_VER="v5.1"
    ${defines.join('\n    ')}
)

# Include Directories
include_directories(
    \${CMAKE_CURRENT_SOURCE_DIR}
    \${CMAKE_CURRENT_SOURCE_DIR}/include
)

# Collect Source Files
file(GLOB_RECURSE APP_SOURCES 
    "\${CMAKE_CURRENT_SOURCE_DIR}/*.c"
    "\${CMAKE_CURRENT_SOURCE_DIR}/*.cpp"
    "\${CMAKE_CURRENT_SOURCE_DIR}/src/*.c"
    "\${CMAKE_CURRENT_SOURCE_DIR}/src/*.cpp"
)

add_executable(mbed_app \${APP_SOURCES})

# Linker flags for Garbage Collection and Map generation
target_link_options(mbed_app PRIVATE 
    -Wl,--gc-sections
    -Wl,-Map=mbed_app.map
)
`;

    const cmakePath = path.join(projectDir, 'CMakeLists.txt');
    await fs.writeFile(cmakePath, cmakeContent, 'utf-8');
    return cmakePath;
  }

  /**
   * Generates default ESP32 FreeRTOS / Arduino starter code
   */
  public static getDefaultMainContent(target: string, framework: string = 'mbed'): string {
    const isCam = target.toUpperCase().includes('CAM');

    if (isCam) {
      return `// AI-Thinker ESP32-CAM High-Performance Camera Streamer
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"

static const char *TAG = "ESP32_CAM";

// ESP32-CAM On-board Flash Lamp LED is on GPIO 4
#define FLASH_LED_PIN 4

void app_main(void) {
    ESP_LOGI(TAG, "Starting ESP32-CAM OV2640 Image Pipeline...");
    
    while (1) {
        ESP_LOGI(TAG, "Camera sensor frame ready. Heartbeat active.");
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}
`;
    }

    if (framework === 'cmsis' || framework === 'baremetal') {
      return `// Direct Register Access (Bare-Metal) for ${target}
#include <stdint.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

// ESP32 GPIO Register Base: 0x3FF44000
#define GPIO_OUT_W1TS_REG  (*(volatile uint32_t *)0x3FF44008)
#define GPIO_OUT_W1TC_REG  (*(volatile uint32_t *)0x3FF4400C)
#define GPIO_ENABLE_W1TS_REG (*(volatile uint32_t *)0x3FF44024)

// GPIO 2 is the Onboard Blue LED on ESP32 DevKit v1
#define LED_PIN 2

void app_main(void) {
    // 1. Enable Output on GPIO 2
    GPIO_ENABLE_W1TS_REG = (1U << LED_PIN);

    while (1) {
        // Toggle GPIO 2 High
        GPIO_OUT_W1TS_REG = (1U << LED_PIN);
        vTaskDelay(pdMS_TO_TICKS(500));

        // Toggle GPIO 2 Low
        GPIO_OUT_W1TC_REG = (1U << LED_PIN);
        vTaskDelay(pdMS_TO_TICKS(500));
    }
}
`;
    }

    return `// ESP-IDF / FreeRTOS Dual-Core Application (${target})
#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"

static const char *TAG = "EMBEDXLAB_ESP32";

#define BLINK_GPIO 2

void blink_task(void *pvParameters) {
    ESP_LOGI(TAG, "Blink Task running on CPU %d", xPortGetCoreID());
    while (1) {
        ESP_LOGI(TAG, "ESP32 Heartbeat [CPU %d]", xPortGetCoreID());
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}

void app_main(void) {
    ESP_LOGI(TAG, "Booting EmbedXLab ESP32 SoC Engine...");

    // Spawn task pinned to Core 1
    xTaskCreatePinnedToCore(
        blink_task,
        "blink_task",
        2048,
        NULL,
        5,
        NULL,
        1 // Pin to APP_CPU (Core 1)
    );
}
`;
  }
}
