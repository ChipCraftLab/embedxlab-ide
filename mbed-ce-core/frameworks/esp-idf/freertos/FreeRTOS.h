#ifndef INC_FREERTOS_H
#define INC_FREERTOS_H

#include <stdint.h>
#include <stddef.h>

#define pdMS_TO_TICKS(ms) ((ms))
#define portTICK_PERIOD_MS 1
#define pdPASS 1
#define pdFAIL 0

typedef void * TaskHandle_t;
typedef void (*TaskFunction_t)(void *);
typedef uint32_t TickType_t;
typedef long BaseType_t;
typedef unsigned long UBaseType_t;

#endif
