#include "../unity/unity.h"
#include <stdint.h>
#include <stdbool.h>

// Reset Control Module (RCM) & System Control Space (SCS) for Cortex-M0+
#define RCM_SRS0_ADDR    0x4007F000UL
#define RCM_SRS1_ADDR    0x4007F001UL
#define SCB_CPUID_ADDR   0xE000ED00UL
#define SCB_ICSR_ADDR    0xE000ED04UL

#define REG32(addr) (*(volatile uint32_t *)(addr))
#define REG8(addr)  (*(volatile uint8_t *)(addr))

void test_arm_cortex_cpuid_register(void) {
    uint32_t cpuid = REG32(SCB_CPUID_ADDR);
    // ARM Implementer (0x41)
    uint32_t implementer = (cpuid >> 24) & 0xFF;
    TEST_ASSERT_EQUAL_HEX32(0x41, implementer);

    // Part number 0xC60 for Cortex-M0+ / 0xC20 for Cortex-M0
    uint32_t partNo = (cpuid >> 4) & 0xFFF;
    TEST_ASSERT_TRUE(partNo == 0xC60 || partNo == 0xC20 || partNo == 0xC24);
}

void test_system_reset_source_register(void) {
    // Assert Reset Status Register 0 is readable
    uint8_t srs0 = REG8(RCM_SRS0_ADDR);
    // Bit 7: Power-on reset (POR), Bit 6: Pin reset (PIN), Bit 5: Watchdog (WDOG), Bit 2: Low-voltage detect (LVD)
    TEST_ASSERT_TRUE(srs0 != 0 || REG8(RCM_SRS1_ADDR) != 0);
}

void run_fault_handler_pil_tests(void) {
    RUN_TEST(test_arm_cortex_cpuid_register);
    RUN_TEST(test_system_reset_source_register);
}
