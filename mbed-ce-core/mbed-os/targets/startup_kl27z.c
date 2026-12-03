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

// -----------------------------------------------------------------------
// Vector Table (48 vectors)
// -----------------------------------------------------------------------
__attribute__((section(".isr_vector"), used))
void (* const g_pfnVectors[48])(void) = {
    (void (*)(void))(&_estack), // 0:  Initial Stack Pointer (0x20003000)
    Reset_Handler,              // 1:  Reset Handler
    NMI_Handler,                // 2:  NMI
    HardFault_Handler,          // 3:  HardFault
    0, 0, 0, 0, 0, 0, 0,        // 4-10: Reserved
    Default_Handler,            // 11: SVCall
    0, 0,                       // 12-13: Reserved
    Default_Handler,            // 14: PendSV
    SysTick_Handler,            // 15: SysTick
    // External Peripheral Interrupts (16 to 47)
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler,
    Default_Handler, Default_Handler, Default_Handler, Default_Handler
};

// -----------------------------------------------------------------------
// Flash Configuration Field at 0x400
// -----------------------------------------------------------------------
__attribute__((section(".FlashConfig"), used))
const uint8_t Flash_Config[16] = {
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFF, 0xFF, 0xFF, 0xFF,
    0xFE, 0x3D, 0xFF, 0xFF
};

#define PMC_REGSC_REG       (*(volatile uint8_t  *)0x4007D002)
#define SCB_VTOR_REG        (*(volatile uint32_t *)0xE000ED08)
#define SIM_COPC_REG        (*(volatile uint32_t *)0x40048100)
#define SIM_SCGC4_REG       (*(volatile uint32_t *)0x40048034)
#define SIM_SCGC5_REG       (*(volatile uint32_t *)0x40048038)
#define SIM_CLKDIV1_REG     (*(volatile uint32_t *)0x40048044)
#define USB0_CLK_IRC_EN_REG (*(volatile uint8_t  *)0x40072144)
#define MCG_MC_REG          (*(volatile uint8_t  *)0x40064018)
#define MCG_C1_REG          (*(volatile uint8_t  *)0x40064000)

void SystemInit_C(void) {
    // 1. Relocate Vector Table to Flash Base (0x00000000)
    SCB_VTOR_REG = 0x00000000U;

    // 2. Acknowledge I/O isolation if waking from low power mode
    if (PMC_REGSC_REG & (1U << 3)) {
        PMC_REGSC_REG |= (1U << 3);
    }

    // 3. Disable COP Watchdog
    SIM_COPC_REG = 0x00U;

    // 4. Power up IRC48M oscillator (via USB clock recovery block)
    SIM_SCGC4_REG |= (1UL << 18);   // Enable USB0 clock gate to access registers
    USB0_CLK_IRC_EN_REG = 0x03U;     // Enable IRC48M oscillator (IRC_EN | IRC_ST_EN)

    // 5. Configure MCGLite for 48MHz HIRC mode
    MCG_MC_REG = 0x80U;             // HIRCEN = 1
    MCG_C1_REG = 0x00U;             // CLKS = 0 (HIRC)
    SIM_CLKDIV1_REG = 0x00010000U;  // OUTDIV1=/1 (48MHz Core), OUTDIV4=/2 (24MHz Flash/Bus)

    // 6. Enable GPIO Port Clocks (PORTA..PORTE)
    SIM_SCGC5_REG |= (0x1FUL << 9);

    // 7. Copy .data section from Flash to RAM
    uint32_t *pSrc  = &_sidata;
    uint32_t *pDest = &_sdata;
    while (pDest < &_edata) {
        *pDest++ = *pSrc++;
    }

    // 8. Zero-fill .bss section
    pDest = &_sbss;
    while (pDest < &_ebss) {
        *pDest++ = 0UL;
    }

    // 9. Run C++ constructors & call main()
    __libc_init_array();
    main();

    while (1) {
        __asm__ volatile ("nop");
    }
}

// Naked Reset Handler to initialize SP before any C function call
__attribute__((naked)) void Reset_Handler(void) {
    __asm__ volatile (
        "cpsid i \n"
        "ldr   r0, =_estack \n"
        "msr   msp, r0 \n"
        "bl    SystemInit_C \n"
        "cpsie i \n"
        "1: b  1b \n"
    );
}

void NMI_Handler(void)       {}
void HardFault_Handler(void) { while (1) { __asm__ volatile ("nop"); } }
void SysTick_Handler(void)   {}
void Default_Handler(void)   {}
