#include <stdint.h>
#include <sys/stat.h>
#include <stddef.h>
#include "mbed.h"

#ifdef __cplusplus
extern "C" {
#endif

// Universal SysTick Registers
#define SYST_CSR   (*(volatile uint32_t *)0xE000E010)
#define SYST_RVR   (*(volatile uint32_t *)0xE000E014)
#define SYST_CVR   (*(volatile uint32_t *)0xE000E018)

// STM32 Hardware Registers
#define RCC_AHB1ENR (*(volatile uint32_t *)0x40023830)
#define RCC_APB1ENR (*(volatile uint32_t *)0x40023840)
#define GPIOA_MODER (*(volatile uint32_t *)0x40020000)
#define GPIOA_AFRL  (*(volatile uint32_t *)0x40020020)
#define USART2_SR   (*(volatile uint32_t *)0x40004400)
#define USART2_DR   (*(volatile uint32_t *)0x40004404)
#define USART2_BRR  (*(volatile uint32_t *)0x40004408)
#define USART2_CR1  (*(volatile uint32_t *)0x4000440C)

volatile uint32_t g_msTicks = 0;
static int g_hardware_initialized = 0;

#if defined(TARGET_KL27Z)
void BOARD_InitPins(void);
void BOARD_BootClockRUN(void);
void BOARD_InitDebugConsole(void);
int DbgConsole_Putchar(uint8_t ch);
#endif

void mbed_system_init(void) {
    if (g_hardware_initialized) return;
    g_hardware_initialized = 1;

#if defined(TARGET_KL27Z)
    BOARD_InitPins();
    BOARD_BootClockRUN();
    BOARD_InitDebugConsole();

#elif defined(TARGET_KL25Z)
    // NXP FRDM-KL25Z OpenSDA Debug Console uses UART0 @ 0x4006A000
    *(volatile uint32_t *)0x40048034 |= (1UL << 10); // SIM_SCGC4 UART0 clock
    *(volatile uint32_t *)0x40048038 |= (1UL << 9);  // SIM_SCGC5 PORTA clock
    *(volatile uint32_t *)0x40048004 |= (1UL << 26); // SIM_SOPT2 UART0SRC
    *(volatile uint32_t *)0x40049004 = (2UL << 8);   // PORTA_PCR1 ALT2 (UART0_RX)
    *(volatile uint32_t *)0x40049008 = (2UL << 8);   // PORTA_PCR2 ALT2 (UART0_TX)
    *(volatile uint8_t *)0x4006A000 = 0x00;          // UART0_BDH
    *(volatile uint8_t *)0x4006A001 = 0x1A;          // UART0_BDL = 26
    *(volatile uint8_t *)0x4006A003 = (1 << 3) | (1 << 2); // UART0_C2 TE | RE

#elif defined(TARGET_LPC1768)
    // NXP LPC1768 96 MHz PLL0 Core Clock Setup
    *(volatile uint32_t *)0x400FC000 = 0x403A; // FLASHCFG: 5 CPU clocks for Flash access

    // Enable Main Oscillator (12 MHz crystal on LPC1768 mbed board)
    *(volatile uint32_t *)0x400FC1A0 = 0x20;   // SCS: OSCRANGE=0, OSCEN=1
    while (!(*(volatile uint32_t *)0x400FC1A0 & (1UL << 6))) {} // Wait for OSCSTAT

    *(volatile uint32_t *)0x400FC10C = 0x01;   // CLKSRCSEL: Select Main Oscillator (12 MHz)

    // PLL0CFG: M=12 (multiplier 12), N=1 (pre-divider 1) -> Fcco = (2 * 12 * 12MHz) / 1 = 288 MHz
    *(volatile uint32_t *)0x400FC084 = (11 << 0) | (0 << 16);
    *(volatile uint32_t *)0x400FC08C = 0xAA;
    *(volatile uint32_t *)0x400FC08C = 0x55;

    *(volatile uint32_t *)0x400FC080 = 0x01;   // PLL0CON: Enable PLL0
    *(volatile uint32_t *)0x400FC08C = 0xAA;
    *(volatile uint32_t *)0x400FC08C = 0x55;

    // CCLKCFG: Divide 288 MHz by 3 = 96 MHz CPU Clock
    *(volatile uint32_t *)0x400FC104 = 2;

    // Wait for PLL0 Lock (PLOCK0 bit 26 in PLL0STAT)
    while (!(*(volatile uint32_t *)0x400FC088 & (1UL << 26))) {}

    *(volatile uint32_t *)0x400FC080 = 0x03;   // PLL0CON: Enable & Connect PLL0
    *(volatile uint32_t *)0x400FC08C = 0xAA;
    *(volatile uint32_t *)0x400FC08C = 0x55;

    // Enable Power for GPIO (bit 15) and UART0 (bit 3) in PCONP
    *(volatile uint32_t *)0x400FC0C4 |= (1UL << 15) | (1UL << 3);

    // Configure UART0 for 115200 Baud @ 96 MHz (PCLK = CCLK / 4 = 24 MHz)
    *(volatile uint32_t *)0x400FC1A8 &= ~(3UL << 6); // PCLKSEL0: UART0 = CCLK / 4
    *(volatile uint32_t *)0x4002C000 &= ~0x000000F0;
    *(volatile uint32_t *)0x4002C000 |= 0x00000050;  // PINSEL0: P0.2=TXD0, P0.3=RXD0
    *(volatile uint32_t *)0x4000C00C = 0x83;         // LCR: 8 bits, 1 stop bit, DLAB=1
    *(volatile uint32_t *)0x4000C000 = 13;           // DLL = 13 (24MHz / (16 * 115200) = 13)
    *(volatile uint32_t *)0x4000C004 = 0;            // DLM = 0
    *(volatile uint32_t *)0x4000C00C = 0x03;         // LCR: DLAB=0
    *(volatile uint32_t *)0x4000C008 = 0x07;         // FCR: Enable and reset FIFO
#else
    // STM32F4 (Nucleo F401RE @ 16 MHz)
    RCC_AHB1ENR |= (1UL << 0);  // GPIOAEN
    RCC_APB1ENR |= (1UL << 17); // USART2EN

    GPIOA_MODER &= ~((3UL << 4) | (3UL << 6));
    GPIOA_MODER |= ((2UL << 4) | (2UL << 6));
    GPIOA_AFRL &= ~((0xFUL << 8) | (0xFUL << 12));
    GPIOA_AFRL |= ((7UL << 8) | (7UL << 12));

    USART2_BRR = 0x8B; // 115200 baud @ 16MHz
    USART2_CR1 = (1UL << 13) | (1UL << 3) | (1UL << 2);
#endif
}

// Robust software delay loop
void mbed_delay_ms(uint32_t ms) {
    while (ms--) {
        g_msTicks++;
#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        // 48 MHz Cortex-M0+ : ~4800 iterations of 10-cycle loop = 1.0ms
        for (volatile uint32_t i = 0; i < 4800U; i++) {
            __asm__ volatile ("nop");
        }
#elif defined(TARGET_LPC1768)
        // 96 MHz Cortex-M3 : ~9600 iterations
        for (volatile uint32_t i = 0; i < 9600U; i++) {
            __asm__ volatile ("nop");
        }
#elif defined(TARGET_RP2040)
        // 133 MHz Cortex-M0+ : ~13300 iterations
        for (volatile uint32_t i = 0; i < 13300U; i++) {
            __asm__ volatile ("nop");
        }
#else
        // 84 MHz Cortex-M4 (STM32F401)
        for (volatile uint32_t i = 0; i < 7000U; i++) {
            __asm__ volatile ("nop");
        }
#endif
    }
}

static void uart_send_char(char c) {
#if defined(TARGET_KL27Z)
    DbgConsole_Putchar((uint8_t)c);
#elif defined(TARGET_KL25Z)
    volatile uint8_t *s1 = (volatile uint8_t *)0x4006A004;
    volatile uint8_t *d = (volatile uint8_t *)0x4006A007;
    int timeout = 50000;
    while (!(*s1 & (1 << 7)) && --timeout > 0) {}
    *d = (uint8_t)c;
#elif defined(TARGET_LPC1768)
    volatile uint32_t *lsr = (volatile uint32_t *)0x4000C014;
    volatile uint32_t *thr = (volatile uint32_t *)0x4000C000;
    int timeout = 50000;
    while (!(*lsr & (1 << 5)) && --timeout > 0) {}
    *thr = (uint8_t)c;
#else
    int timeout = 50000;
    while (!(USART2_SR & (1UL << 7)) && --timeout > 0) {}
    USART2_DR = (uint32_t)(uint8_t)c;
#endif
}

int mbed_uart_readable(void) {
    if (!g_hardware_initialized) mbed_system_init();
#if defined(TARGET_KL27Z)
    return (*(volatile uint32_t *)0x40054004 & (1UL << 21)) != 0; // RDRF
#elif defined(TARGET_KL25Z)
    return (*(volatile uint8_t *)0x4006A004 & (1 << 5)) != 0;
#elif defined(TARGET_LPC1768)
    return (*(volatile uint32_t *)0x4000C014 & (1 << 0)) != 0;
#else
    return (USART2_SR & (1UL << 5)) != 0;
#endif
}

int mbed_uart_getc(void) {
    if (!g_hardware_initialized) mbed_system_init();
    while (!mbed_uart_readable()) {}
#if defined(TARGET_KL27Z)
    return (int)(*(volatile uint32_t *)0x4005400C & 0xFF);
#elif defined(TARGET_KL25Z)
    return (int)*(volatile uint8_t *)0x4006A007;
#elif defined(TARGET_LPC1768)
    return (int)*(volatile uint32_t *)0x4000C000;
#else
    return (int)(USART2_DR & 0xFF);
#endif
}

// Retarget newlib standard I/O (printf, puts) to hardware UART
int _write(int file, char *ptr, int len) {
    (void)file;
    if (!g_hardware_initialized) {
        mbed_system_init();
    }

    for (int i = 0; i < len; i++) {
        if (ptr[i] == '\n') {
            uart_send_char('\r');
        }
        uart_send_char(ptr[i]);
    }
    return len;
}

int _read(int file, char *ptr, int len) {
    (void)file;
    (void)ptr;
    (void)len;
    return 0;
}

int _close(int file) {
    (void)file;
    return -1;
}

int _fstat(int file, struct stat *st) {
    (void)file;
    st->st_mode = S_IFCHR;
    return 0;
}

int _isatty(int file) {
    (void)file;
    return 1;
}

int _lseek(int file, int ptr, int dir) {
    (void)file;
    (void)ptr;
    (void)dir;
    return 0;
}

int _getpid(void) {
    return 1;
}

int _kill(int pid, int sig) {
    (void)pid;
    (void)sig;
    return -1;
}

void *_sbrk(ptrdiff_t incr) {
    extern char _end; // Defined by linker script
    static char *heap_end = 0;
    char *prev_heap_end;

    if (heap_end == 0) {
        heap_end = &_end;
    }
    prev_heap_end = heap_end;
    heap_end += incr;

    return (void *)prev_heap_end;
}

#ifdef __cplusplus
}
#endif

// --- Ticker Registration Implementation ---
static Ticker *g_active_tickers[8] = {nullptr, nullptr, nullptr, nullptr, nullptr, nullptr, nullptr, nullptr};

void Ticker::register_ticker_instance(Ticker *t) {
    for (int i = 0; i < 8; i++) {
        if (g_active_tickers[i] == nullptr || g_active_tickers[i] == t) {
            g_active_tickers[i] = t;
            return;
        }
    }
}

void Ticker::unregister_ticker_instance(Ticker *t) {
    for (int i = 0; i < 8; i++) {
        if (g_active_tickers[i] == t) {
            g_active_tickers[i] = nullptr;
            return;
        }
    }
}

extern "C" void mbed_poll_tickers(void) {
    uint32_t now = g_msTicks;
    for (int i = 0; i < 8; i++) {
        Ticker *t = g_active_tickers[i];
        if (t != nullptr) {
            t->poll(now);
        }
    }
}
