import { McuKnowledgeBase } from './stm32f401Knowledge';

export const LPC1768_KNOWLEDGE: McuKnowledgeBase = {
  targetId: 'LPC1768',
  mcuName: 'LPC1768FBD100',
  vendor: 'NXP Semiconductors',
  core: 'ARM Cortex-M3 (ARMv7-M)',
  flashSize: '512 KB Flash (0x00000000 - 0x0007FFFF)',
  ramSize: '64 KB SRAM (32KB Main SRAM 0x10000000 + 2x16KB AHB SRAM 0x2007C000)',
  maxFrequency: '100 MHz',
  fpu: 'None (Software float)',
  clockTreeSummary: 'Main oscillator (12 MHz typical crystal). Phase Locked Loop 0 (PLL0) generates 100-500 MHz CCLK. CCLK divider (CCLKCFG) divides to 100 MHz. Peripheral Clock Selection (PCLKSEL0, PCLKSEL1) selects CCLK/4 (default), CCLK, CCLK/2, or CCLK/8 for each peripheral.',
  pinMultiplexing: {
    'P1.18': ['GPIO (LED1 on mbed LPC1768)', 'PWM1.1', 'CAP1.0'],
    'P1.20': ['GPIO (LED2 on mbed LPC1768)', 'PWM1.2', 'SCK0', 'CAP1.2'],
    'P1.21': ['GPIO (LED3 on mbed LPC1768)', 'PWM1.3', 'SSEL0', 'CAP1.3'],
    'P1.23': ['GPIO (LED4 on mbed LPC1768)', 'PWM1.4', 'MISO0', 'CAP1.4'],
    'P0.2':  ['TXD0 (UART0 TX - USB Virtual COM)', 'AD0.7'],
    'P0.3':  ['RXD0 (UART0 RX - USB Virtual COM)', 'AD0.6'],
    'P0.9':  ['MOSI1', 'MAT2.3', 'TXD2'],
    'P0.8':  ['MISO1', 'MAT2.2', 'RXD2']
  },
  peripherals: {
    'PINCONNECT': {
      name: 'Pin Connect Block (PINSEL & PINMODE)',
      description: 'Configures pin function multiplexing across Port 0 to Port 4.',
      baseAddress: '0x4002C000',
      bus: 'APB0',
      registers: [
        { name: 'LPC_PINCON->PINSEL0 - PINSEL9', offset: '0x00 - 0x24', description: '2 bits per pin: 00=GPIO, 01=First Alt, 10=Second Alt, 11=Third Alt' },
        { name: 'LPC_PINCON->PINMODE0 - PINMODE9', offset: '0x40 - 0x64', description: 'Pin Pull-Up/Down: 00=Pull-up, 10=No pull, 11=Pull-down' }
      ],
      recipes: [
        {
          title: 'Configure P1.18 to P1.23 as Fast GPIO for Onboard LEDs',
          description: 'Clears PINSEL3 bits for P1.18-P1.23 to select GPIO mode, sets FIODIR output direction, and toggles LEDs.',
          code: `#include "LPC17xx.h"

int main(void) {
    // 1. Configure P1.18, P1.20, P1.21, P1.23 as GPIO (PINSEL3 bits 4-15 = 00)
    LPC_PINCON->PINSEL3 &= ~((3U << 4) | (3U << 8) | (3U << 10) | (3U << 14));

    // 2. Set direction to Output in Fast I/O register (FIODIR)
    LPC_GPIO1->FIODIR |= (1U << 18) | (1U << 20) | (1U << 21) | (1U << 23);

    while (1) {
        // Turn ON LED1 (P1.18) and LED2 (P1.20)
        LPC_GPIO1->FIOSET = (1U << 18) | (1U << 20);
        for (volatile int i = 0; i < 2000000; i++);

        // Turn OFF LED1 and LED2 via FIOCLR
        LPC_GPIO1->FIOCLR = (1U << 18) | (1U << 20);
        for (volatile int i = 0; i < 2000000; i++);
    }
}`
        }
      ]
    },
    'UART0': {
      name: 'Universal Asynchronous Receiver Transmitter 0 (UART0)',
      description: 'Standard serial console interface connected to the LPC1768 USB interface chip.',
      baseAddress: '0x4000C000',
      bus: 'APB0',
      registers: [
        { name: 'LPC_UART0->LCR', offset: '0x0C', description: 'Line Control: DLAB=bit 7 (Divisor Latch Access), WLS[1:0]=8-bit word length' },
        { name: 'LPC_UART0->DLL / DLM', offset: '0x00/0x04', description: 'Baud Rate Divisor LSB and MSB' },
        { name: 'LPC_UART0->FDR', offset: '0x28', description: 'Fractional Divider: DivAddVal[3:0], MulVal[7:4]' },
        { name: 'LPC_UART0->LSR', offset: '0x14', description: 'Line Status: RDR=bit 0, THRE=bit 5 (Transmitter Holding Register Empty)' },
        { name: 'LPC_UART0->THR / RBR', offset: '0x00', description: 'Transmit Holding / Receiver Buffer Register' }
      ],
      recipes: [
        {
          title: 'Bare-Metal UART0 9600 Baud Setup for LPC1768',
          description: 'Powers UART0 in PCONP, configures P0.2 (TXD0) and P0.3 (RXD0), sets baud rate for PCLK=25MHz.',
          code: `#include "LPC17xx.h"

void uart0_init(uint32_t baud) {
    // 1. Power up UART0 (PCUART0 in PCONP bit 3)
    LPC_SC->PCONP |= (1U << 3);

    // 2. Select P0.2 as TXD0 and P0.3 as RXD0 (PINSEL0 bits 4-7 = 0101)
    LPC_PINCON->PINSEL0 &= ~((3U << 4) | (3U << 6));
    LPC_PINCON->PINSEL0 |=  ((1U << 4) | (1U << 6));

    // 3. Set PCLK to CCLK/4 = 25 MHz (PCLKSEL0 bits 6-7 = 00)
    LPC_SC->PCLKSEL0 &= ~(3U << 6);

    // 4. Enable DLAB to write baud rate divisor
    LPC_UART0->LCR = (1U << 7) | 3U; // DLAB=1, 8-bit characters
    uint32_t fdiv = (25000000 / (16 * baud));
    LPC_UART0->DLM = (fdiv >> 8) & 0xFF;
    LPC_UART0->DLL = fdiv & 0xFF;
    LPC_UART0->LCR = 3U;             // DLAB=0, 8-bit, 1 stop bit, no parity

    // 5. Enable FIFO
    LPC_UART0->FCR = 1U;
}

void uart0_putc(char c) {
    while (!(LPC_UART0->LSR & (1U << 5))); // Wait for THRE
    LPC_UART0->THR = (uint8_t)c;
}`
        }
      ]
    }
  }
};
