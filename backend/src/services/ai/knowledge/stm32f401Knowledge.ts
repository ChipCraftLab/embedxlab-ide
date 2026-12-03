export interface PeripheralKnowledge {
  name: string;
  description: string;
  baseAddress: string;
  bus: string;
  registers: Array<{
    name: string;
    offset: string;
    description: string;
    keyBits?: Array<{ mask: string; name: string; description: string }>;
  }>;
  recipes: Array<{
    title: string;
    description: string;
    code: string;
  }>;
}

export interface McuKnowledgeBase {
  targetId: string;
  mcuName: string;
  vendor: string;
  core: string;
  flashSize: string;
  ramSize: string;
  maxFrequency: string;
  fpu: string;
  peripherals: Record<string, PeripheralKnowledge>;
  clockTreeSummary: string;
  pinMultiplexing: Record<string, string[]>;
}

export const STM32F401_KNOWLEDGE: McuKnowledgeBase = {
  targetId: 'NUCLEO_F401RE',
  mcuName: 'STM32F401RET6',
  vendor: 'STMicroelectronics',
  core: 'ARM Cortex-M4 with FPU',
  flashSize: '512 KB (0x08000000 - 0x0807FFFF)',
  ramSize: '96 KB SRAM (0x20000000 - 0x20017FFF)',
  maxFrequency: '84 MHz',
  fpu: 'Single-precision hardware FPU (FPv4-SP-D16)',
  clockTreeSummary: 'HSI (16 MHz RC internal), HSE (4-26 MHz crystal on OSC_IN/OSC_OUT). PLL VCO input: 1-2 MHz (PLLM=16 for HSI). PLL VCO output: 192-432 MHz (PLLN=336). SYSCLK = PLL_VCO / PLLP (PLLP=4 -> 84 MHz). AHB max 84MHz (HPRE=1), APB1 max 42MHz (PPRE1=2), APB2 max 84MHz (PPRE2=1).',
  pinMultiplexing: {
    'PA0': ['ADC1_IN0', 'TIM2_CH1', 'TIM2_ETR', 'TIM5_CH1', 'USART2_CTS', 'WKUP'],
    'PA2': ['ADC1_IN2', 'TIM2_CH3', 'TIM5_CH3', 'TIM9_CH1', 'USART2_TX (ST-Link VCP)'],
    'PA3': ['ADC1_IN3', 'TIM2_CH4', 'TIM5_CH4', 'TIM9_CH2', 'USART2_RX (ST-Link VCP)'],
    'PA5': ['ADC1_IN5', 'TIM2_CH1', 'TIM2_ETR', 'SPI1_SCK', 'User LED (LD2)'],
    'PA6': ['ADC1_IN6', 'TIM1_BKIN', 'TIM3_CH1', 'SPI1_MISO'],
    'PA7': ['ADC1_IN7', 'TIM1_CH1N', 'TIM3_CH2', 'SPI1_MOSI'],
    'PA8': ['TIM1_CH1', 'I2C3_SCL', 'USART1_CK', 'MCO1'],
    'PA9': ['TIM1_CH2', 'I2C3_SMBA', 'USART1_TX'],
    'PA10': ['TIM1_CH3', 'USART1_RX'],
    'PB6': ['I2C1_SCL', 'TIM4_CH1', 'USART1_TX'],
    'PB7': ['I2C1_SDA', 'TIM4_CH2', 'USART1_RX'],
    'PC13': ['User Button (B1 Blue Button - active low with pull-up)', 'EXTI13']
  },
  peripherals: {
    'RCC': {
      name: 'Reset and Clock Control (RCC)',
      description: 'Controls clock distribution, PLL synthesis, and peripheral bus clock gating.',
      baseAddress: '0x40023800',
      bus: 'AHB1',
      registers: [
        { name: 'RCC->CR', offset: '0x00', description: 'Clock Control (HSION, HSERDY, HSEON, HSERDY, PLLON, PLLRDY)' },
        { name: 'RCC->PLLCFGR', offset: '0x04', description: 'PLL Configuration (PLLM[5:0], PLLN[8:0], PLLP[1:0], PLLSRC)' },
        { name: 'RCC->CFGR', offset: '0x08', description: 'Clock Configuration (SW[1:0], SWS[1:0], HPRE[3:0], PPRE1[2:0], PPRE2[2:0])' },
        { name: 'RCC->AHB1ENR', offset: '0x30', description: 'AHB1 Peripheral Clock Enable (GPIOAEN=bit 0, GPIOBEN=bit 1, GPIOCEN=bit 2, DMA1EN=bit 21, DMA2EN=bit 22)' },
        { name: 'RCC->APB1ENR', offset: '0x40', description: 'APB1 Clock Enable (TIM2EN=bit 0, TIM3EN=bit 1, TIM4EN=bit 2, TIM5EN=bit 3, USART2EN=bit 17, I2C1EN=bit 21, I2C2EN=bit 22, I2C3EN=bit 23)' },
        { name: 'RCC->APB2ENR', offset: '0x44', description: 'APB2 Clock Enable (TIM1EN=bit 0, USART1EN=bit 4, USART6EN=bit 5, ADC1EN=bit 8, SPI1EN=bit 12, SYSCFGEN=bit 14, TIM9EN=bit 16)' }
      ],
      recipes: [
        {
          title: 'Configure 84 MHz System Clock from 16 MHz HSI Internal RC',
          description: 'Initializes Flash Latency (2 wait states at 84MHz, 3.3V), enables PLL with M=16, N=336, P=4, and switches SYSCLK to PLL.',
          code: `// Configure Flash 2WS and enable Prefetch + ICAR + DCAR
FLASH->ACR = FLASH_ACR_PRFTEN | FLASH_ACR_ICEN | FLASH_ACR_DCEN | FLASH_ACR_LATENCY_2WS;

// Enable HSI and wait until ready
RCC->CR |= RCC_CR_HSION;
while (!(RCC->CR & RCC_CR_HSIRDY));

// PLL Configuration: HSI=16MHz, M=16 -> 1MHz VCO input. N=336 -> 336MHz VCO output. P=4 -> 84MHz SYSCLK
RCC->PLLCFGR = (16 << RCC_PLLCFGR_PLLM_Pos) |
               (336 << RCC_PLLCFGR_PLLN_Pos) |
               (1 << RCC_PLLCFGR_PLLP_Pos) | // 00=2, 01=4, 10=6, 11=8
               RCC_PLLCFGR_PLLSRC_HSI;

// Turn on PLL and wait for lock
RCC->CR |= RCC_CR_PLLON;
while (!(RCC->CR & RCC_CR_PLLRDY));

// Set Bus Prescalers: AHB = /1, APB1 = /2 (42MHz max), APB2 = /1 (84MHz max)
RCC->CFGR |= (RCC_CFGR_HPRE_DIV1 | RCC_CFGR_PPRE1_DIV2 | RCC_CFGR_PPRE2_DIV1);

// Switch System Clock to PLL
RCC->CFGR = (RCC->CFGR & ~RCC_CFGR_SW) | RCC_CFGR_SW_PLL;
while ((RCC->CFGR & RCC_CFGR_SWS) != RCC_CFGR_SWS_PLL);

// Update SystemCoreClock variable
SystemCoreClockUpdate();`
        }
      ]
    },
    'GPIO': {
      name: 'General Purpose I/O (GPIOA - GPIOH)',
      description: 'Configurable digital input/output pins, alternate functions, analog mode, and internal pull-up/pull-down resistors.',
      baseAddress: '0x40020000 (GPIOA), 0x40020400 (GPIOB), 0x40020800 (GPIOC)',
      bus: 'AHB1',
      registers: [
        { name: 'GPIOx->MODER', offset: '0x00', description: 'Port Mode: 00=Input, 01=Output, 10=Alternate Function, 11=Analog' },
        { name: 'GPIOx->OTYPER', offset: '0x04', description: 'Output Type: 0=Push-Pull, 1=Open-Drain' },
        { name: 'GPIOx->OSPEEDR', offset: '0x08', description: 'Output Speed: 00=Low (2MHz), 01=Medium (25MHz), 10=Fast (50MHz), 11=High (84MHz)' },
        { name: 'GPIOx->PUPDR', offset: '0x0C', description: 'Pull-Up/Pull-Down: 00=No pull, 01=Pull-up, 10=Pull-down' },
        { name: 'GPIOx->IDR', offset: '0x10', description: 'Input Data Register (read-only 16-bit status)' },
        { name: 'GPIOx->ODR', offset: '0x14', description: 'Output Data Register (read/write 16-bit state)' },
        { name: 'GPIOx->BSRR', offset: '0x18', description: 'Bit Set/Reset Register (bits 0-15 = atomic set, bits 16-31 = atomic reset)' },
        { name: 'GPIOx->AFR[0] / AFR[1]', offset: '0x20/0x24', description: 'Alternate Function Low (pins 0-7) / High (pins 8-15) 4 bits per pin' }
      ],
      recipes: [
        {
          title: 'Bare-Metal LED Output & Button Input (Nucleo-F401RE LD2 PA5 + B1 PC13)',
          description: 'Enables GPIOA and GPIOC clocks, sets PA5 as general purpose push-pull output and PC13 as digital input with pull-up.',
          code: `#include "stm32f4xx.h"

int main(void) {
    // 1. Enable GPIOA and GPIOC peripheral clocks
    RCC->AHB1ENR |= RCC_AHB1ENR_GPIOAEN | RCC_AHB1ENR_GPIOCEN;

    // 2. Configure PA5 as Output (MODER5 = 01)
    GPIOA->MODER &= ~(3U << (5 * 2));
    GPIOA->MODER |=  (1U << (5 * 2));
    GPIOA->OTYPER &= ~(1U << 5);         // Push-pull
    GPIOA->OSPEEDR |= (2U << (5 * 2));   // High speed
    GPIOA->PUPDR &= ~(3U << (5 * 2));    // No pull

    // 3. Configure PC13 as Input with Pull-up (MODER13 = 00)
    GPIOC->MODER &= ~(3U << (13 * 2));
    GPIOC->PUPDR &= ~(3U << (13 * 2));
    GPIOC->PUPDR |=  (1U << (13 * 2));   // Pull-up (B1 button active LOW)

    while (1) {
        // Read PC13 button state (0 = pressed)
        if (!(GPIOC->IDR & (1U << 13))) {
            // Button pressed -> turn on LED (BSRR set bit 5)
            GPIOA->BSRR = (1U << 5);
        } else {
            // Button released -> turn off LED (BSRR reset bit 5 + 16 = bit 21)
            GPIOA->BSRR = (1U << (5 + 16));
        }
    }
}`
        }
      ]
    },
    'USART': {
      name: 'Universal Synchronous/Asynchronous Receiver Transmitter (USART2)',
      description: 'Connected to ST-LINK Virtual COM Port on Nucleo-F401RE (PA2=TX, PA3=RX).',
      baseAddress: '0x40004400 (USART2 on APB1)',
      bus: 'APB1',
      registers: [
        { name: 'USART2->SR', offset: '0x00', description: 'Status Register (TXE=bit 7, TC=bit 6, RXNE=bit 5, ORE=bit 3)' },
        { name: 'USART2->DR', offset: '0x04', description: 'Data Register (8/9 bit transmit/receive buffer)' },
        { name: 'USART2->BRR', offset: '0x08', description: 'Baud Rate Register: Mantissa[11:0] and Fraction[3:0]. Formula: BRR = f_CK / (16 * Baud)' },
        { name: 'USART2->CR1', offset: '0x0C', description: 'Control 1 (UE=bit 13, M=bit 12, PCE=bit 10, TXEIE=bit 7, RXNEIE=bit 5, TE=bit 3, RE=bit 2)' }
      ],
      recipes: [
        {
          title: 'Bare-Metal USART2 115200 Baud Setup for Printf',
          description: 'Configures PA2 (AF7) and PA3 (AF7), sets baud rate for APB1 clock, enables transmitter and receiver.',
          code: `#include "stm32f4xx.h"
#include <stdio.h>

void usart2_init(uint32_t apb1_freq, uint32_t baud) {
    // 1. Enable GPIOA and USART2 clocks
    RCC->AHB1ENR |= RCC_AHB1ENR_GPIOAEN;
    RCC->APB1ENR |= RCC_APB1ENR_USART2EN;

    // 2. Set PA2 and PA3 to Alternate Function 7 (USART2)
    GPIOA->MODER &= ~((3U << (2 * 2)) | (3U << (3 * 2)));
    GPIOA->MODER |=  ((2U << (2 * 2)) | (2U << (3 * 2)));
    GPIOA->AFR[0] |= (7U << (2 * 4)) | (7U << (3 * 4)); // AF7 for USART2

    // 3. Set Baud Rate: BRR = apb1_freq / baud
    USART2->BRR = (apb1_freq + (baud / 2)) / baud;

    // 4. Enable Transmitter, Receiver, and USART2
    USART2->CR1 = USART_CR1_TE | USART_CR1_RE | USART_CR1_UE;
}

void usart2_write_char(char c) {
    while (!(USART2->SR & USART_SR_TXE)); // Wait for TX buffer empty
    USART2->DR = (c & 0xFF);
}

// Redirect printf (_write for GCC ARM)
int _write(int file, char *ptr, int len) {
    for (int i = 0; i < len; i++) {
        if (ptr[i] == '\\n') usart2_write_char('\\r');
        usart2_write_char(ptr[i]);
    }
    return len;
}`
        }
      ]
    },
    'ADC': {
      name: 'Analog-to-Digital Converter (ADC1)',
      description: '12-bit SAR ADC with up to 16 channels, internal temperature sensor, and VREFINT.',
      baseAddress: '0x40012000 (ADC1 on APB2)',
      bus: 'APB2',
      registers: [
        { name: 'ADC1->CR1', offset: '0x04', description: 'Resolution (RES[1:0]), Scan mode (SCAN), EOCIE' },
        { name: 'ADC1->CR2', offset: '0x08', description: 'ADON (bit 0), CONT (bit 1), SWSTART (bit 30), EOCS (bit 10)' },
        { name: 'ADC1->SMPR2', offset: '0x10', description: 'Sample Time Channels 0-9 (3 bits per channel: 000=3 cycles to 111=480 cycles)' },
        { name: 'ADC1->SQR1 / SQR3', offset: '0x2C/0x34', description: 'Sequence Length (L[3:0] in SQR1) and 1st Conversion Channel (SQ1[4:0] in SQR3)' },
        { name: 'ADC1->DR', offset: '0x4C', description: '12-bit Regular Data Output' }
      ],
      recipes: [
        {
          title: 'Single-Channel Analog Read on PA0 (ADC1_IN0)',
          description: 'Configures PA0 in analog mode, initializes ADC1, performs software trigger conversion, and returns raw 12-bit value (0-4095).',
          code: `#include "stm32f4xx.h"

void adc1_init(void) {
    // 1. Enable GPIOA and ADC1 clocks
    RCC->AHB1ENR |= RCC_AHB1ENR_GPIOAEN;
    RCC->APB2ENR |= RCC_APB2ENR_ADC1EN;

    // 2. Set PA0 as Analog (MODER0 = 11)
    GPIOA->MODER |= (3U << (0 * 2));

    // 3. Configure ADC1 Sequence: 1 conversion on Channel 0
    ADC1->SQR1 = 0; // L=0 (1 conversion)
    ADC1->SQR3 = 0; // SQ1 = Channel 0 (PA0)

    // 4. Set Sample Time to 84 cycles (011)
    ADC1->SMPR2 |= (3U << (0 * 3));

    // 5. Turn on ADC
    ADC1->CR2 |= ADC_CR2_ADON;
}

uint16_t adc1_read(void) {
    // Start conversion
    ADC1->CR2 |= ADC_CR2_SWSTART;

    // Wait for End of Conversion (EOC)
    while (!(ADC1->SR & ADC_SR_EOC));

    // Read result (clears EOC flag)
    return (uint16_t)ADC1->DR;
}`
        }
      ]
    }
  }
};
