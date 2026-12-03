#include <stdint.h>

/* Top of stack defined in linker script */
extern uint32_t _estack;

/* Data and BSS section boundary symbols from linker script */
extern uint32_t _sidata;
extern uint32_t _sdata;
extern uint32_t _edata;
extern uint32_t _sbss;
extern uint32_t _ebss;

/* libc initialization for static C++ constructors */
extern void __libc_init_array(void);
/* main application entry point */
extern int main(void);

/* Default system initialization */
void SystemInit(void) {
    /* Enable FPU coprocessor CP10 and CP11 Full Access */
    #if (__FPU_PRESENT == 1) || defined(__ARM_FP)
    volatile uint32_t *CPACR = (volatile uint32_t *)0xE000ED88;
    *CPACR |= ((3UL << 20) | (3UL << 22));
    #endif
}

/* Reset Handler */
void Reset_Handler(void) {
    /* 1. Copy initialized data from FLASH to RAM */
    uint32_t *pSrc = &_sidata;
    uint32_t *pDest = &_sdata;
    while (pDest < &_edata) {
        *pDest++ = *pSrc++;
    }

    /* 2. Zero-fill uninitialized BSS section in RAM */
    pDest = &_sbss;
    while (pDest < &_ebss) {
        *pDest++ = 0;
    }

    /* 3. System clock & core initialization */
    SystemInit();

    /* 4. Call static constructors in C++ */
    __libc_init_array();

    /* 5. Branch to main application */
    main();

    /* Infinite loop if main ever returns */
    while (1) {
        __asm volatile ("wfi");
    }
}

/* Default exception handlers */
void Default_Handler(void) {
    while (1) {
    }
}

/* Cortex-M4 Exception Handlers */
void NMI_Handler(void)        __attribute__ ((weak, alias ("Default_Handler")));
void HardFault_Handler(void)  __attribute__ ((weak, alias ("Default_Handler")));
void MemManage_Handler(void)  __attribute__ ((weak, alias ("Default_Handler")));
void BusFault_Handler(void)   __attribute__ ((weak, alias ("Default_Handler")));
void UsageFault_Handler(void) __attribute__ ((weak, alias ("Default_Handler")));
void SVC_Handler(void)        __attribute__ ((weak, alias ("Default_Handler")));
void DebugMon_Handler(void)   __attribute__ ((weak, alias ("Default_Handler")));
void PendSV_Handler(void)     __attribute__ ((weak, alias ("Default_Handler")));
void SysTick_Handler(void)    __attribute__ ((weak, alias ("Default_Handler")));

/* Vector Table placed at 0x08000000 in .isr_vector */
__attribute__ ((section(".isr_vector"), used))
void (* const g_pfnVectors[])(void) = {
    (void (*)(void))(&_estack), /* Initial Stack Pointer */
    Reset_Handler,               /* Reset Handler */
    NMI_Handler,                 /* NMI Handler */
    HardFault_Handler,           /* Hard Fault Handler */
    MemManage_Handler,           /* MPU Fault Handler */
    BusFault_Handler,            /* Bus Fault Handler */
    UsageFault_Handler,          /* Usage Fault Handler */
    0, 0, 0, 0,                  /* Reserved */
    SVC_Handler,                 /* SVCall Handler */
    DebugMon_Handler,            /* Debug Monitor Handler */
    0,                           /* Reserved */
    PendSV_Handler,              /* PendSV Handler */
    SysTick_Handler,             /* SysTick Handler */
};
