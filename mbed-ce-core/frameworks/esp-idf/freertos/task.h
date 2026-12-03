#ifndef INC_TASK_H
#define INC_TASK_H

#include "FreeRTOS.h"

#ifdef __cplusplus
extern "C" {
#endif

static inline void vTaskDelay(const TickType_t xTicksToDelay) {
    volatile uint32_t count = xTicksToDelay * 8000;
    while (count--) {
        __asm__ volatile("nop");
    }
}

static inline int xPortGetCoreID(void) {
    return 1;
}

static inline BaseType_t xTaskCreatePinnedToCore(
    TaskFunction_t pxTaskCode,
    const char * const pcName,
    const uint32_t usStackDepth,
    void * const pvParameters,
    UBaseType_t uxPriority,
    TaskHandle_t * const pxCreatedTask,
    const BaseType_t xCoreID
) {
    (void)pcName; (void)usStackDepth; (void)uxPriority; (void)pxCreatedTask; (void)xCoreID;
    if (pxTaskCode) {
        // Task registered
    }
    return pdPASS;
}

static inline BaseType_t xTaskCreate(
    TaskFunction_t pxTaskCode,
    const char * const pcName,
    const uint32_t usStackDepth,
    void * const pvParameters,
    UBaseType_t uxPriority,
    TaskHandle_t * const pxCreatedTask
) {
    return xTaskCreatePinnedToCore(pxTaskCode, pcName, usStackDepth, pvParameters, uxPriority, pxCreatedTask, 0);
}

#ifdef __cplusplus
}
#endif

#endif
