import { McuKnowledgeBase } from './stm32f401Knowledge';

export const KL27Z_KNOWLEDGE: McuKnowledgeBase = {
  targetId: 'FRDM_KL27Z',
  mcuName: 'MKL27Z64VLH4',
  vendor: 'NXP Semiconductors',
  core: 'ARM Cortex-M0+ (ARMv6-M)',
  flashSize: '64 KB Flash (0x00000000 - 0x0000FFFF)',
  ramSize: '16 KB SRAM (0x1FFFF000 - 0x20002FFF)',
  maxFrequency: '48 MHz',
  fpu: 'None (Software Floating Point softfp / msoft-float)',
  clockTreeSummary: 'MCG Lite module. Internal reference clock (IRC48M 48MHz for high-speed core), Fast IRC (4MHz), Low Power IRC (32kHz). Core clock = 48MHz, Bus/Flash clock = 24MHz (OUTDIV2=2). SIM_CLKDIV1 controls OUTDIV1 and OUTDIV2.',
  pinMultiplexing: {
    'PTB18': ['GPIO (Red LED)', 'TPM2_CH0', 'I2C0_SDA'],
    'PTB19': ['GPIO (Green LED)', 'TPM2_CH1', 'I2C0_SCL'],
    'PTD1': ['GPIO (Blue LED)', 'TPM0_CH1', 'SPI0_SCK'],
    'PTA1': ['LPUART0_RX (OpenSDA VCP)', 'TPM2_CH0'],
    'PTA2': ['LPUART0_TX (OpenSDA VCP)', 'TPM2_CH1'],
    'PTA4': ['NMI_b', 'SWD_DIO', 'SWD_CLK'],
    'PTC1': ['ADC0_SE15', 'I2C1_SCL', 'RTC_CLKIN'],
    'PTC2': ['ADC0_SE11', 'I2C1_SDA', 'TPM0_CH1']
  },
  peripherals: {
    'SIM': {
      name: 'System Integration Module (SIM)',
      description: 'Clock gating control for PORT modules and peripheral clock selection.',
      baseAddress: '0x40047000',
      bus: 'System Bus',
      registers: [
        { name: 'SIM->SCGC5', offset: '0x1038', description: 'Port Clock Gating: PORTA=bit 9, PORTB=bit 10, PORTC=bit 11, PORTD=bit 12, PORTE=bit 13' },
        { name: 'SIM->SCGC6', offset: '0x103C', description: 'Peripheral Clock Gating: LPUART0=bit 20, TPM0=bit 24, TPM1=bit 25, TPM2=bit 26, ADC0=bit 27' },
        { name: 'SIM->SOPT2', offset: '0x1004', description: 'System Options 2: LPUART0SRC[1:0] (01=MCGIRCLK, 10=OSCERCLK, 11=IRC48M)' }
      ],
      recipes: [
        {
          title: 'Enable Peripheral Port & Timer Clocks',
          description: 'Enables clocks for PORTB, PORTD, and TPM0 timer in SIM registers.',
          code: `// Enable clock gate for PORTB and PORTD (LEDs)
SIM->SCGC5 |= SIM_SCGC5_PORTB_MASK | SIM_SCGC5_PORTD_MASK;

// Select IRC48M as clock source for TPM and LPUART
SIM->SOPT2 = (SIM->SOPT2 & ~SIM_SOPT2_TPMSRC_MASK) | SIM_SOPT2_TPMSRC(1); // 1 = IRC48M`
        }
      ]
    },
    'PORT_GPIO': {
      name: 'PORT Pin Control & General Purpose I/O (GPIO)',
      description: 'NXP pin routing requires setting PORTx_PCRn multiplexer (MUX) and GPIOB/GPIOD registers.',
      baseAddress: '0x4004A000 (PORTB), 0x400FF040 (GPIOB)',
      bus: 'System Bus',
      registers: [
        { name: 'PORTx->PCR[n]', offset: '0x00 + 4*n', description: 'Pin Control Register: MUX[10:8] (001=GPIO, 010=Alt2, 011=Alt3), PE=bit 1 (Pull enable), PS=bit 0 (Pull select)' },
        { name: 'GPIOx->PDDR', offset: '0x14', description: 'Port Data Direction: 0=Input, 1=Output' },
        { name: 'GPIOx->PSOR', offset: '0x04', description: 'Port Set Output Register (1 = write high)' },
        { name: 'GPIOx->PCOR', offset: '0x08', description: 'Port Clear Output Register (1 = write low)' },
        { name: 'GPIOx->PTOR', offset: '0x0C', description: 'Port Toggle Output Register (1 = toggle)' },
        { name: 'GPIOx->PDIR', offset: '0x10', description: 'Port Data Input Register (read logic levels)' }
      ],
      recipes: [
        {
          title: 'Bare-Metal RGB LED Blink on FRDM-KL27Z (PTB18 Red, PTB19 Green, PTD1 Blue)',
          description: 'Enables PORTB/PORTD, sets MUX=001 (GPIO), sets PDDR as output, toggles LED via PTOR (Active-low LEDs).',
          code: `#include "MKL27Z644.h"

int main(void) {
    // 1. Enable clock gate for PORTB and PORTD
    SIM->SCGC5 |= SIM_SCGC5_PORTB_MASK | SIM_SCGC5_PORTD_MASK;

    // 2. Set Pin MUX to GPIO (MUX = 001) for PTB18 (Red), PTB19 (Green), PTD1 (Blue)
    PORTB->PCR[18] = PORT_PCR_MUX(1);
    PORTB->PCR[19] = PORT_PCR_MUX(1);
    PORTD->PCR[1]  = PORT_PCR_MUX(1);

    // 3. Set GPIO direction to output
    GPIOB->PDDR |= (1U << 18) | (1U << 19);
    GPIOD->PDDR |= (1U << 1);

    // 4. Turn off all LEDs initially (FRDM-KL27Z LEDs are active-LOW -> set 1 to turn OFF)
    GPIOB->PSOR = (1U << 18) | (1U << 19);
    GPIOD->PSOR = (1U << 1);

    while (1) {
        // Toggle Red LED (PTB18)
        GPIOB->PTOR = (1U << 18);
        for (volatile int i = 0; i < 500000; i++);
    }
}`
        }
      ]
    }
  }
};
