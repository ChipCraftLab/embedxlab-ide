#ifndef _DRIVER_GPIO_H_
#define _DRIVER_GPIO_H_

#include <stdint.h>
#include <stdbool.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    GPIO_NUM_NC = -1,
    GPIO_NUM_0 = 0,
    GPIO_NUM_1 = 1,
    GPIO_NUM_2 = 2,
    GPIO_NUM_3 = 3,
    GPIO_NUM_4 = 4,
    GPIO_NUM_5 = 5,
    GPIO_NUM_12 = 12,
    GPIO_NUM_13 = 13,
    GPIO_NUM_14 = 14,
    GPIO_NUM_15 = 15,
    GPIO_NUM_16 = 16,
    GPIO_NUM_MAX = 40
} gpio_num_t;

typedef enum {
    GPIO_MODE_DISABLE = 0,
    GPIO_MODE_INPUT = 1,
    GPIO_MODE_OUTPUT = 2,
    GPIO_MODE_OUTPUT_OD = 3,
    GPIO_MODE_INPUT_OUTPUT_OD = 4,
    GPIO_MODE_INPUT_OUTPUT = 5
} gpio_mode_t;

static inline int gpio_reset_pin(gpio_num_t gpio_num) {
    (void)gpio_num;
    return 0;
}

static inline int gpio_set_direction(gpio_num_t gpio_num, gpio_mode_t mode) {
    (void)gpio_num; (void)mode;
    return 0;
}

static inline int gpio_set_level(gpio_num_t gpio_num, uint32_t level) {
    (void)gpio_num; (void)level;
    return 0;
}

static inline int gpio_get_level(gpio_num_t gpio_num) {
    (void)gpio_num;
    return 0;
}

#ifdef __cplusplus
}
#endif

#endif
