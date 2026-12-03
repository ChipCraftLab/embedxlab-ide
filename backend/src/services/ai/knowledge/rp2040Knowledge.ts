import { McuKnowledgeBase } from './stm32f401Knowledge';

export const RP2040_KNOWLEDGE: McuKnowledgeBase = {
  targetId: 'RP2040',
  mcuName: 'RP2040',
  vendor: 'Raspberry Pi',
  core: 'Dual-core ARM Cortex-M0+ (ARMv6-M)',
  flashSize: '2 MB Quad-SPI External Flash (Execute-In-Place XIP 0x10000000)',
  ramSize: '264 KB Multi-banked SRAM (SRAM0-SRAM5: 0x20000000 - 0x20041FFF)',
  maxFrequency: '133 MHz (Default)',
  fpu: 'None (Hardware floating-point accelerator via ROM routines)',
  clockTreeSummary: 'XOSC (12 MHz external crystal). PLL_SYS synthesizes 125/133 MHz clk_sys. PLL_USB synthesizes 48 MHz clk_usb and clk_adc. Fractional integer clock dividers per peripheral.',
  pinMultiplexing: {
    'GPIO25': ['SIO (Onboard Green LED on standard Pico)', 'PWM4_B'],
    'GPIO0':  ['UART0_TX', 'SPI0_RX', 'I2C0_SDA', 'PWM0_A'],
    'GPIO1':  ['UART0_RX', 'SPI0_CSn', 'I2C0_SCL', 'PWM0_B'],
    'GPIO4':  ['UART1_TX', 'SPI0_RX', 'I2C0_SDA', 'PWM2_A'],
    'GPIO5':  ['UART1_RX', 'SPI0_CSn', 'I2C0_SCL', 'PWM2_B'],
    'GPIO16': ['SPI0_RX', 'UART0_TX', 'I2C0_SDA', 'PWM0_A'],
    'GPIO17': ['SPI0_CSn', 'UART0_RX', 'I2C0_SCL', 'PWM0_B'],
    'GPIO18': ['SPI0_SCK', 'UART0_CTS', 'I2C1_SDA', 'PWM1_A'],
    'GPIO19': ['SPI0_TX', 'UART0_RTS', 'I2C1_SCL', 'PWM1_B']
  },
  peripherals: {
    'SIO': {
      name: 'Single-Cycle I/O Block (SIO)',
      description: 'Ultra-fast dedicated single-cycle bus for Cortex-M0+ core GPIO manipulation and inter-core hardware FIFO communication.',
      baseAddress: '0xD0000000',
      bus: 'Processor Direct Bus',
      registers: [
        { name: 'SIO->GPIO_OUT', offset: '0x10', description: 'Set all 30 GPIO output levels directly' },
        { name: 'SIO->GPIO_OUT_SET', offset: '0x14', description: 'Atomic bitwise set output high' },
        { name: 'SIO->GPIO_OUT_CLR', offset: '0x18', description: 'Atomic bitwise clear output low' },
        { name: 'SIO->GPIO_OUT_XOR', offset: '0x1C', description: 'Atomic bitwise toggle output' },
        { name: 'SIO->GPIO_OE', offset: '0x20', description: 'GPIO Output Enable register' },
        { name: 'SIO->GPIO_OE_SET', offset: '0x24', description: 'Atomic enable pin as output' },
        { name: 'SIO->FIFO_ST', offset: '0x50', description: 'Inter-core FIFO status: VLD=bit 0 (Data ready to read), RDY=bit 1 (Ready to write)' },
        { name: 'SIO->FIFO_WR', offset: '0x54', description: 'Write 32-bit word to other core FIFO' },
        { name: 'SIO->FIFO_RD', offset: '0x58', description: 'Read 32-bit word from other core FIFO' }
      ],
      recipes: [
        {
          title: 'Direct SIO Register LED Blink on Raspberry Pi Pico (GPIO 25)',
          description: 'Initializes IO_BANK0 function to SIO (F5), enables Output in SIO_GPIO_OE, and toggles SIO_GPIO_OUT_XOR.',
          code: `#include "pico/stdlib.h"
#include "hardware/regs/addressmap.h"
#include "hardware/regs/sio.h"
#include "hardware/regs/io_bank0.h"

int main(void) {
    // 1. Release RESETS for IO_BANK0 and PADS_BANK0 (handled by standard runtime)
    // 2. Configure GPIO 25 function as SIO (Function 5)
    volatile uint32_t *io_ctrl = (volatile uint32_t *)(IO_BANK0_BASE + 8 * 25 + 4);
    *io_ctrl = 5; // Function 5 = SIO

    // 3. Set GPIO 25 Output Enable in SIO
    volatile uint32_t *sio_oe_set = (volatile uint32_t *)(SIO_BASE + SIO_GPIO_OE_SET_OFFSET);
    *sio_oe_set = (1U << 25);

    // 4. Toggle via SIO_GPIO_OUT_XOR
    volatile uint32_t *sio_xor = (volatile uint32_t *)(SIO_BASE + SIO_GPIO_OUT_XOR_OFFSET);

    while (1) {
        *sio_xor = (1U << 25);
        for (volatile int i = 0; i < 1000000; i++);
    }
}`
        }
      ]
    },
    'PIO': {
      name: 'Programmable I/O (PIO0 & PIO1)',
      description: '8 independent state machines capable of deterministic cycle-accurate bit-banging (WS2812B LEDs, VGA, DVI, I2S, custom protocols).',
      baseAddress: '0x50200000 (PIO0), 0x50300000 (PIO1)',
      bus: 'System AHB',
      registers: [
        { name: 'PIOx->CTRL', offset: '0x00', description: 'State machine enable (SM_ENABLE[3:0]), restart, clkdiv restart' },
        { name: 'PIOx->FSTAT', offset: '0x04', description: 'FIFO status: RXEMPTY, RXFULL, TXEMPTY, TXFULL' },
        { name: 'PIOx->SM[n].CLKDIV', offset: '0xC8 + 24*n', description: '16-bit integer and 8-bit fractional clock divider' },
        { name: 'PIOx->SM[n].EXECCTRL', offset: '0xCC + 24*n', description: 'Wrap top/bottom, side-set, status sel' },
        { name: 'PIOx->SM[n].PINCTRL', offset: '0xD4 + 24*n', description: 'Out base/count, set base/count, side-set base/count, in base' }
      ],
      recipes: [
        {
          title: 'PIO WS2812B Protocol State Machine Concept',
          description: 'Uses PIO state machine instructions (out, set, jmp, side-set) to generate 800kHz non-blocking WS2812 timing.',
          code: `// PIO Assembly instructions for WS2812B (800 kHz, 1.25us per bit)
// .program ws2812
// .side_set 1
// bitloop:
//     out x, 1       side 0 [2] ; Shift 1 bit into X, drive low for 2 cycles
//     jmp !x do_zero side 1 [1] ; Drive high, jump if 0
// do_one:
//     jmp bitloop    side 1 [4] ; Continue high for logic '1'
// do_zero:
//     nop            side 0 [4] ; Drive low for logic '0'`
        }
      ]
    }
  }
};
