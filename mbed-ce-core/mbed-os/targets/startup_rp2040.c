#include <stdint.h>

extern uint32_t _estack;
extern uint32_t _sidata;
extern uint32_t _sdata;
extern uint32_t _edata;
extern uint32_t _sbss;
extern uint32_t _ebss;

extern int main(void);
extern void __libc_init_array(void);

void Reset_Handler(void);
void Default_Handler(void);

void NMI_Handler(void)          __attribute__((weak, alias("Default_Handler")));
void HardFault_Handler(void)    __attribute__((weak, alias("Default_Handler")));
void SVC_Handler(void)          __attribute__((weak, alias("Default_Handler")));
void PendSV_Handler(void)       __attribute__((weak, alias("Default_Handler")));
void SysTick_Handler(void)      __attribute__((weak));

void SysTick_Handler(void) {}

// Standard RP2040 Boot2 header (pad 256 bytes)
__attribute__((section(".boot2"), used))
const uint8_t Boot2_Padded[256] = {
    0x00, 0xb5, 0x32, 0x4b, 0x21, 0x20, 0x58, 0x60,
    0xd8, 0x60, 0x18, 0x61, 0x58, 0x61, 0x98, 0x61,
    0xd8, 0x61, 0x18, 0x62, 0x58, 0x62, 0x98, 0x62
};

// Vector Table for Cortex-M0+ (RP2040)
__attribute__((section(".isr_vector"), used))
void (* const g_pfnVectors[])(void) = {
    (void (*)(void))(&_estack),
    Reset_Handler,
    NMI_Handler,
    HardFault_Handler,
    0, 0, 0, 0, 0, 0, 0,
    SVC_Handler,
    0, 0,
    PendSV_Handler,
    SysTick_Handler,
};

void Reset_Handler(void) {
    uint32_t *pSrc = &_sidata;
    uint32_t *pDest = &_sdata;
    while (pDest < &_edata) {
        *pDest++ = *pSrc++;
    }

    pDest = &_sbss;
    while (pDest < &_ebss) {
        *pDest++ = 0UL;
    }

    __libc_init_array();
    main();

    while (1) {}
}

void Default_Handler(void) {
    while (1) {}
}
