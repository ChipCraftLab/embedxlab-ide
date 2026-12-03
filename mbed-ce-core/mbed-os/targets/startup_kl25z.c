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
void NMI_Handler(void);
void HardFault_Handler(void);
void Default_Handler(void);
void SysTick_Handler(void);

// Vector Table for Cortex-M0+ (KL25Z)
__attribute__((section(".isr_vector"), used))
void (* const g_pfnVectors[])(void) = {
    (void (*)(void))(&_estack),
    Reset_Handler,
    NMI_Handler,
    HardFault_Handler,
    0, 0, 0, 0, 0, 0, 0,
    Default_Handler,
    0, 0,
    Default_Handler,
    SysTick_Handler
};

// Flash Configuration Field at absolute address 0x400
__attribute__((section(".FlashConfig"), used))
const uint8_t Flash_Config[16] = {
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFE, // FSEC: Unsecured
    0x3B, // FOPT: Dedicated RESET pin, Boot Flash, No NMI
    0xFF,
    0xFF
};

#define SIM_COPC_REG   (*(volatile uint32_t *)0x40048100)
#define SIM_SCGC5_REG  (*(volatile uint32_t *)0x40048038)

void Reset_Handler(void) {
    // 1. Disable COP Watchdog immediately out of reset
    SIM_COPC_REG = 0x00U;

    // 2. Enable System Clock Gating to all GPIO Ports
    SIM_SCGC5_REG |= (0x1FUL << 9);

    // 3. Copy initialized data from Flash to RAM
    uint32_t *pSrc = &_sidata;
    uint32_t *pDest = &_sdata;
    while (pDest < &_edata) {
        *pDest++ = *pSrc++;
    }

    // 4. Zero fill .bss section in RAM
    pDest = &_sbss;
    while (pDest < &_ebss) {
        *pDest++ = 0UL;
    }

    // 5. Initialize C++ static constructors & Main
    __libc_init_array();
    main();

    while (1) {}
}

void NMI_Handler(void) {}
void HardFault_Handler(void) {
    *(volatile uint32_t *)0xE000ED0C = 0x05FA0004;
    while (1) {}
}
void SysTick_Handler(void) {}
void Default_Handler(void) { while (1) {} }
