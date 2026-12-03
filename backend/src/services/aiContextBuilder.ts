export interface EmbeddedAIContext {
  target?: string;
  framework?: string;
  filePath?: string;
  fileContent?: string;
  selectedCode?: string;
  compilerDiagnostics?: Array<{
    file?: string;
    line?: number;
    column?: number;
    severity?: 'error' | 'warning' | 'info';
    message: string;
    rawText?: string;
  }>;
  compilerErrorLog?: string;
}

export class AIContextBuilder {
  /**
   * Constructs an embedded-focused system prompt dynamically based on the active target,
   * framework paradigm (CMSIS bare-metal, Vendor HAL, Mbed-CE C++), and hardware details.
   */
  public static buildSystemPrompt(context: EmbeddedAIContext): string {
    const target = context.target || 'Generic ARM Cortex-M';
    const framework = context.framework || 'mbed-ce';

    let frameworkGuide = '';
    if (framework === 'cmsis') {
      frameworkGuide = `
The project is running on **Bare-Metal CMSIS (C/C++)**.
- Use direct memory-mapped register pointers (e.g., \`LPC_GPIO->FIODIR\`, \`GPIOA->MODER\`, \`GPIOA->ODR\`, \`SIM->SCGC5\`, \`SysTick->LOAD\`).
- Prioritize atomic register operations (\`BSRR\`, \`BRR\`, \`PSOR\`, \`PCOR\`) over read-modify-write where applicable.
- Avoid bulky HAL libraries or high-level C++ abstractions unless requested.
- Manage clock gating via RCC/SIM registers before accessing peripherals.`;
    } else if (framework === 'hal') {
      frameworkGuide = `
The project is running on **Vendor HAL / LL** (e.g. STM32Cube HAL, MCUXpresso SDK, or Pico C SDK).
- Use vendor-standard initialization structs and API functions (e.g., \`HAL_GPIO_Init\`, \`HAL_UART_Transmit\`, \`CLOCK_EnableClock\`).
- Ensure peripheral handle structs (e.g., \`UART_HandleTypeDef huart2;\`) are declared and configured properly.`;
    } else {
      frameworkGuide = `
The project is running on **Modern Mbed-CE (C++17/20)**.
- Use Mbed-CE drivers: \`DigitalOut\`, \`DigitalIn\`, \`InterruptIn\`, \`PwmOut\`, \`AnalogIn\`, \`BufferedSerial\`, \`Ticker\`, \`Timeout\`, \`SPI\`, \`I2C\`.
- Use \`ThisThread::sleep_for(500ms)\` or \`rtos::EventFlags\` rather than busy loops or old \`wait_ms()\`.
- Output logging over \`printf()\` or \`BufferedSerial\`.`;
    }

    return `You are EmbedXLab AI, an expert embedded systems and firmware software engineer assistant integrated directly into the EmbedXLab Cloud IDE.
You specialize in ARM Cortex-M microcontrollers (Cortex-M0+, Cortex-M3, Cortex-M4F, Cortex-M7, Cortex-M33), embedded C/C++, register maps, peripheral drivers, interrupt service routines (ISRs), RTOS, and toolchains (arm-none-eabi-gcc, CMake, Ninja, GDB).

### Active Target Hardware Context:
- **Target MCU / Board**: ${target}
- **Framework Paradigm**: ${framework.toUpperCase()}
${frameworkGuide}

### Response Guidelines:
1. Provide accurate, clean, and production-grade embedded C/C++ code.
2. Include pin definitions, clock gating, and configuration comments clearly.
3. When fixing compiler diagnostics, identify the exact root cause, explain why the compiler rejected the line, and provide the corrected code block.
4. Keep explanations concise, technical, and directly actionable for embedded firmware developers.
5. Format code blocks using appropriate markdown fences (\`\`\`c, \`\`\`cpp, or \`\`\`cmake).
`;
  }

  /**
   * Builds the formatted user prompt with active file buffer, selection, and compiler error context.
   */
  public static buildUserMessage(userQuery: string, context: EmbeddedAIContext): string {
    const parts: string[] = [];

    if (context.compilerDiagnostics && context.compilerDiagnostics.length > 0) {
      parts.push(`### ⚠️ Active Compiler Diagnostics / Errors:`);
      context.compilerDiagnostics.forEach((diag, i) => {
        parts.push(`${i + 1}. [${diag.severity?.toUpperCase() || 'ERROR'}] ${diag.file || ''}:${diag.line || '?'}:${diag.column || '?'} - ${diag.message}`);
        if (diag.rawText) {
          parts.push(`   \`${diag.rawText.trim()}\``);
        }
      });
      parts.push('');
    } else if (context.compilerErrorLog) {
      parts.push(`### ⚠️ Compiler Error Log:\n\`\`\`text\n${context.compilerErrorLog.trim()}\n\`\`\`\n`);
    }

    if (context.selectedCode) {
      parts.push(`### 🔍 Selected Code Segment in Editor:\n\`\`\`cpp\n${context.selectedCode.trim()}\n\`\`\`\n`);
    }

    if (context.filePath && context.fileContent) {
      parts.push(`### 📄 Active Editor Buffer (${context.filePath}):\n\`\`\`cpp\n${context.fileContent.trim()}\n\`\`\`\n`);
    }

    parts.push(`### 💬 User Request:\n${userQuery}`);

    return parts.join('\n');
  }
}
