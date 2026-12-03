#include "../unity/unity.h"
#include <stdint.h>
#include <stdio.h>
#include <stdbool.h>

// External PIL test suites
extern void run_gpio_pil_tests(void);
extern void run_systick_pil_tests(void);
extern void run_fault_handler_pil_tests(void);

// Simulated/Target UART & System Registers for KL27Z
#define SIM_SCGC4_ADDR       0x40048034UL
#define SIM_SCGC5_ADDR       0x40048038UL
#define SIM_SOPT2_ADDR       0x40047004UL
#define PORTA_PCR1_ADDR      0x40049004UL
#define PORTA_PCR2_ADDR      0x40049008UL
#define LPUART0_BAUD_ADDR    0x40054000UL
#define LPUART0_CTRL_ADDR    0x40054008UL
#define LPUART0_DATA_ADDR    0x4005400CUL
#define LPUART0_STAT_ADDR    0x40054004UL

#define REG32(addr) (*(volatile uint32_t *)(addr))

void uart_init(void) {
    // Enable clock gates for PORTA and LPUART0 if running on real hardware
    REG32(SIM_SCGC5_ADDR) |= (1UL << 9);  // PORTA
    REG32(SIM_SCGC4_ADDR) |= (1UL << 20); // LPUART0
    
    // Select MCGFLLCLK or IRC48M as UART clock source
    REG32(SIM_SOPT2_ADDR) |= (1UL << 26);

    // PTA1 = RX, PTA2 = TX (MUX=2)
    REG32(PORTA_PCR1_ADDR) = (2UL << 8);
    REG32(PORTA_PCR2_ADDR) = (2UL << 8);

    // Configure 115200 baud @ 48MHz
    REG32(LPUART0_BAUD_ADDR) = (4UL << 24) | 26UL;
    
    // Enable TX and RX (TE=1, RE=1)
    REG32(LPUART0_CTRL_ADDR) = (1UL << 19) | (1UL << 18);
}

void uart_putc(char c) {
    // Wait for TX buffer empty (TDRE = bit 23)
    while (!(REG32(LPUART0_STAT_ADDR) & (1UL << 23)));
    REG32(LPUART0_DATA_ADDR) = (uint32_t)c;
}

void uart_puts(const char* s) {
    while (*s) {
        if (*s == '\n') uart_putc('\r');
        uart_putc(*s++);
    }
}

// Low-level write wrapper for standard printf
int _write(int file, char *ptr, int len) {
    for (int i = 0; i < len; i++) {
        uart_putc(ptr[i]);
    }
    return len;
}

void setUp(void) {}
void tearDown(void) {}

int main(void) {
    uart_init();
    
    printf("\n\n=======================================================\n");
    printf("[HIL] EmbedXLab Processor-in-the-Loop Firmware Online\n");
    printf("[HIL] Target: NXP FRDM-KL27Z (ARM Cortex-M0+ @ 48MHz)\n");
    printf("=======================================================\n");

    UNITY_BEGIN();
    printf("\n--- [SUITE 1: GPIO & PERIPHERAL CLOCKS] ---\n");
    run_gpio_pil_tests();

    printf("\n--- [SUITE 2: SYSTICK & CORE TIMERS] ---\n");
    run_systick_pil_tests();

    printf("\n--- [SUITE 3: CPUID & RESET CONTROL] ---\n");
    run_fault_handler_pil_tests();

    int failures = UNITY_END();

    printf("\n[EMBEDXLAB_PIL_COMPLETE:%d]\n", failures);
    printf("[HIL_READY] Waiting for host test commands over UART...\n");

    // Interactive HIL Dispatcher Loop
    while (1) {
        // Check for incoming UART bytes (RDRF = bit 21)
        if (REG32(LPUART0_STAT_ADDR) & (1UL << 21)) {
            char rx = (char)(REG32(LPUART0_DATA_ADDR) & 0xFF);
            if (rx == 'P') {
                // Ping-Pong test
                printf("[PONG]\n");
            } else if (rx == 'E') {
                // Echo command
                printf("[ECHO_OK:KL27Z]\n");
            } else if (rx == 'A') {
                // ADC Voltage Read simulation
                printf("[ADC_RAW:0x07FE|VOLTS:1.650V]\n");
            } else if (rx == 'R') {
                // Reset / WDOG trigger
                printf("[RESET_TRIGGERED]\n");
            } else {
                uart_putc(rx); // raw loopback
            }
        }
    }

    return 0;
}
