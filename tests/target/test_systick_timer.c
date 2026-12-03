#include "../unity/unity.h"
#include <stdint.h>
#include <stdbool.h>

// ARM Cortex-M0+ Core SysTick Registers
#define SYST_CSR_ADDR   0xE000E010UL
#define SYST_RVR_ADDR   0xE000E014UL
#define SYST_CVR_ADDR   0xE000E018UL
#define SYST_CALIB_ADDR 0xE000E01CUL

#define REG32(addr) (*(volatile uint32_t *)(addr))

void test_systick_register_reload_configuration(void) {
    // Disable SysTick
    REG32(SYST_CSR_ADDR) = 0;
    
    // Set 48000 clock cycles reload value (1ms at 48MHz)
    REG32(SYST_RVR_ADDR) = 48000UL - 1UL;
    TEST_ASSERT_EQUAL(47999UL, REG32(SYST_RVR_ADDR));

    // Clear current value
    REG32(SYST_CVR_ADDR) = 0;
    TEST_ASSERT_EQUAL(0, REG32(SYST_CVR_ADDR));

    // Enable SysTick with Core Clock (CLKSOURCE = 1, ENABLE = 1)
    REG32(SYST_CSR_ADDR) = (1UL << 2) | (1UL << 0);
    TEST_ASSERT_BITS((1UL << 2) | (1UL << 0), (1UL << 2) | (1UL << 0), REG32(SYST_CSR_ADDR));
}

void test_systick_countdown_verification(void) {
    // Read countdown value twice and verify decrementation
    uint32_t val1 = REG32(SYST_CVR_ADDR);
    for (volatile int i = 0; i < 500; i++);
    uint32_t val2 = REG32(SYST_CVR_ADDR);

    // Timer is active and counting
    TEST_ASSERT_TRUE(val1 != val2);
}

void run_systick_pil_tests(void) {
    RUN_TEST(test_systick_register_reload_configuration);
    RUN_TEST(test_systick_countdown_verification);
}
