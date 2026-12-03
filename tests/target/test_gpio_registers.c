#include "../unity/unity.h"
#include <stdint.h>
#include <stdbool.h>

// On-Target CMSIS Peripheral Register Addresses for FRDM-KL27Z
#define SIM_SCGC5_ADDR       0x40048038UL
#define PORTB_PCR18_ADDR     0x4004A048UL
#define GPIOB_PDDR_ADDR      0x400FF054UL
#define GPIOB_PDOR_ADDR      0x400FF040UL
#define GPIOB_PSOR_ADDR      0x400FF044UL
#define GPIOB_PCOR_ADDR      0x400FF048UL
#define GPIOB_PTOR_ADDR      0x400FF04CUL

#define REG32(addr) (*(volatile uint32_t *)(addr))

void test_gpio_clock_gating_enable(void) {
    // Assert SIM_SCGC5 clock gate register is accessible
    uint32_t val = REG32(SIM_SCGC5_ADDR);
    // Enable Port B clock gate (bit 10)
    REG32(SIM_SCGC5_ADDR) = val | (1UL << 10);
    
    uint32_t updated = REG32(SIM_SCGC5_ADDR);
    TEST_ASSERT_BITS(1UL << 10, 1UL << 10, updated);
}

void test_gpio_direction_and_output_toggle(void) {
    // Set Port B Pin 18 (Red LED on FRDM-KL27Z) as GPIO output
    REG32(PORTB_PCR18_ADDR) = (1UL << 8); // MUX = 1 (GPIO)
    
    // Set Direction Output (bit 18)
    REG32(GPIOB_PDDR_ADDR) |= (1UL << 18);
    TEST_ASSERT_BITS(1UL << 18, 1UL << 18, REG32(GPIOB_PDDR_ADDR));

    // Test PSOR (Set Output)
    REG32(GPIOB_PSOR_ADDR) = (1UL << 18);
    TEST_ASSERT_BITS(1UL << 18, 1UL << 18, REG32(GPIOB_PDOR_ADDR));

    // Test PCOR (Clear Output)
    REG32(GPIOB_PCOR_ADDR) = (1UL << 18);
    TEST_ASSERT_EQUAL(0, REG32(GPIOB_PDOR_ADDR) & (1UL << 18));

    // Test PTOR (Toggle Output)
    REG32(GPIOB_PTOR_ADDR) = (1UL << 18);
    TEST_ASSERT_BITS(1UL << 18, 1UL << 18, REG32(GPIOB_PDOR_ADDR));
}

void run_gpio_pil_tests(void) {
    RUN_TEST(test_gpio_clock_gating_enable);
    RUN_TEST(test_gpio_direction_and_output_toggle);
}
