export interface EmbeddedErrorDiagnostic {
  pattern: RegExp;
  category: 'linker' | 'compiler' | 'runtime' | 'hardware' | 'cmake';
  title: string;
  rootCause: string;
  solutionMarkdown: string;
  proposedCodeFix?: string;
  suggestedFlags?: string[];
}

export const COMMON_EMBEDDED_ERRORS_DB: EmbeddedErrorDiagnostic[] = [
  {
    pattern: /undefined reference to [`']?SysTick_Handler['`]?/i,
    category: 'linker',
    title: 'Undefined reference to SysTick_Handler',
    rootCause: 'In C++ projects, CMSIS vector table handlers like SysTick_Handler, HardFault_Handler, or USART_IRQHandler are looked up with C linkage. If declared in C++ without `extern "C"`, name mangling generates symbols like `_Z15SysTick_Handlerv` which causes linker failures.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Linker Error (\`SysTick_Handler\`)

The ARM Cortex-M interrupt vector table in \`startup_xxx.s\` expects a C-linkage symbol \`SysTick_Handler\`. In C++ source files, you **must wrap the handler in \`extern "C"\`** to disable C++ name mangling:

\`\`\`cpp
extern "C" void SysTick_Handler(void) {
    // Increment millisecond tick counter
    msTicks++;
}
\`\`\`

If using Mbed OS or FreeRTOS, \`SysTick_Handler\` is already defined by the kernel. You should use \`Ticker\` / \`Timeout\` APIs or OS timers instead of overriding the ISR directly.`,
    proposedCodeFix: `extern "C" void SysTick_Handler(void) {\n    msTicks++;\n}`
  },
  {
    pattern: /undefined reference to [`']?HardFault_Handler['`]?/i,
    category: 'linker',
    title: 'Undefined reference to HardFault_Handler',
    rootCause: 'The HardFault exception handler is missing or declared with C++ linkage instead of C linkage.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Linker Error (\`HardFault_Handler\`)

Provide a valid \`extern "C"\` HardFault handler to catch hardware crashes (bus errors, invalid memory access, unaligned memory):

\`\`\`cpp
extern "C" void HardFault_Handler(void) {
    // Disable interrupts and halt
    __disable_irq();
    while (1) {
        // Inspect CFSR, HFSR, and MMAR in registers
    }
}
\`\`\``
  },
  {
    pattern: /uses VFP register arguments,.*does not|target CPU does not support.*-mfloat-abi/i,
    category: 'compiler',
    title: 'ARM GCC -mfloat-abi Floating-Point ABI Mismatch',
    rootCause: 'Incompatible Floating-Point ABI between compiled object files and linked static libraries. Cortex-M0/M0+/M3 have no hardware FPU and require `-mfloat-abi=softfp` or `-mfloat-abi=soft`. Cortex-M4F/M7 with hardware FPU must match between `-mfloat-abi=softfp` (software register passing) and `-mfloat-abi=hard` (hardware FPU registers `s0-s31`).',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Float ABI Mismatch

Your compiler flags have conflicting floating-point configurations:

- **For Cortex-M4F (STM32F401RE / STM32F429ZI / Discovery F407):**
  \`-mcpu=cortex-m4 -mthumb -mfpu=fpv4-sp-d16 -mfloat-abi=softfp\`
- **For Cortex-M0+ / M3 (KL25Z, KL27Z, LPC1768, RP2040):**
  \`-mcpu=cortex-m0plus -mthumb -mfloat-abi=soft\` (or omit \`-mfpu\`)

**Action:** Open **Project Settings (<kbd>Alt+F7</kbd>)** → **Target & Device**, and verify that the target MCU matches your connected board.`,
    suggestedFlags: ['-mfloat-abi=softfp', '-mfpu=fpv4-sp-d16']
  },
  {
    pattern: /region [`']?FLASH['`]? overflowed by \d+ bytes|section [`']?\.text['`]? will not fit in region [`']?FLASH['`]?/i,
    category: 'linker',
    title: 'Flash / ROM Memory Region Overflow',
    rootCause: 'The compiled code and read-only constants (.text + .rodata + initialized .data) exceed the microcontroller Flash capacity (e.g. 512KB on STM32F401, 64KB on KL27Z).',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Flash Region Overflow

Your firmware image is too large for the target Flash partition.

**Immediate Optimization Steps:**
1. **Enable Size Optimization (\`-Os\`)**: Open **Project Settings (<kbd>Alt+F7</kbd>)** → **C/C++ Compiler** → set **Optimization Level** to **\`-Os\` (Size Optimized)**.
2. **Enable Dead Code Removal**:
   - Compiler: \`-ffunction-sections -fdata-sections\`
   - Linker: \`-Wl,--gc-sections\`
3. **Use Newlib Nano Spec**: Link with \`--specs=nano.specs\` (saves ~30-50 KB).
4. **Avoid Heavy C++ Standard Libraries**:
   - Replace \`std::cout\`, \`std::string\`, \`std::vector\` with fixed buffers \`char[]\` and lightweight \`printf\`.
   - Avoid \`std::map\` and virtual table heavy polymorphic hierarchies.
5. **Inspect Memory Map**: Use the **MCU Memory Map** panel to inspect which symbols consume the most ROM.`,
    suggestedFlags: ['-Os', '-fdata-sections', '-ffunction-sections', '-Wl,--gc-sections', '--specs=nano.specs']
  },
  {
    pattern: /undefined reference to [`']?_sbrk['`]?|undefined reference to [`']?_write['`]?|undefined reference to [`']?_read['`]?|undefined reference to [`']?_close['`]?/i,
    category: 'linker',
    title: 'Missing Standard C Library Syscalls (_sbrk, _write, _read)',
    rootCause: 'GCC arm-none-eabi newlib requires low-level system call stubs (for malloc, printf, read) or the nosys spec.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Missing Newlib Syscalls

When using bare-metal standard library functions (like \`printf\` or \`malloc\`), GCC requires the \`nosys.specs\` or \`mbed_syscalls.cpp\` implementation.

**Fix:** Add \`--specs=nosys.specs\` to your linker options in **Project Settings (<kbd>Alt+F7</kbd>)** → **Linker & Memory** → **Custom Linker Options**:

\`\`\`cmake
target_link_options(mbed_app PUBLIC --specs=nano.specs --specs=nosys.specs)
\`\`\``,
    suggestedFlags: ['--specs=nano.specs', '--specs=nosys.specs']
  },
  {
    pattern: /printf.*float.*%f|format [`']?%f['`]? expects argument of type [`']?double['`]?/i,
    category: 'linker',
    title: 'Floating-Point printf prints empty or whitespace',
    rootCause: 'By default, Newlib Nano disables floating point formatting for `printf` to save 12 KB of Flash memory.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Float Printf Support

Newlib Nano disables \`%f\` in \`printf\` by default to minimize memory footprint.

**Fix:** Add \`-u _printf_float\` to the linker flags:
1. Open **Project Settings (<kbd>Alt+F7</kbd>)** → **C/C++ Compiler** tab.
2. Check **Support Floating Point in printf (\`-u _printf_float\`)**.
3. Rebuild with <kbd>F7</kbd>.`,
    suggestedFlags: ['-u _printf_float']
  },
  {
    pattern: /undefined reference to [`']?main['`]?/i,
    category: 'linker',
    title: 'Missing main() Function Entry Point',
    rootCause: 'The linker cannot locate the entry point `main()` function or it was declared inside a namespace/class.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Missing main() Function

The application requires a global entry point:

\`\`\`cpp
#include "mbed.h"

int main() {
    // Your application code here
    while (1) {
        // Main loop
    }
}
\`\`\``
  },
  {
    pattern: /expected [';}\]] before|stray [‘'\\#] in program|error: expected unqualified-id/i,
    category: 'compiler',
    title: 'C/C++ Syntax Error: Missing Semicolon or Bracket Mismatch',
    rootCause: 'A missing closing brace `}`, semicolon `;`, or unbalanced macro definition in the source file.',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: Syntax & Parser Error

Inspect the line number mentioned in the diagnostic log. Look directly at the line **immediately preceding** the reported error for:
- Missing semicolon \`;\` at the end of a statement or struct definition (\`struct Foo { ... };\`).
- Unclosed parenthesis \`)\` or curly brace \`}\`.
- Unbalanced preprocessor macro (\`#ifdef\` without \`#endif\`).`
  },
  {
    pattern: /Guru Meditation Error: Core \d panic'ed \(LoadProhibited|StoreProhibited|InstrFetchProhibited\)/i,
    category: 'runtime',
    title: 'ESP32 Guru Meditation: Null/Illegal Pointer Access (Load/StoreProhibited)',
    rootCause: 'An uninitialized or NULL pointer was dereferenced in Xtensa/RISC-V memory space (address 0x00000000 or invalid MMU region).',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: ESP32 Guru Meditation Panic

The CPU halted due to illegal memory access (\`LoadProhibited\` / \`StoreProhibited\`):

1. **Check for NULL Pointers**: Verify that memory returned from \`malloc()\`, queue handles (\`xQueueCreate\`), or Wi-Fi handles are not \`NULL\` before accessing.
2. **Inspect Backtrace**: Run the backtrace hex addresses through \`xtensa-esp32-elf-addr2line\` or GDB:
   \`\`\`bash
   xtensa-esp32-elf-addr2line -pfia -e build/mbed_app.elf 0x400d1234
   \`\`\`
3. **Stack Overflow**: If happening inside a FreeRTOS task, increase task stack size (e.g. from 2048 to 4096 bytes in \`xTaskCreate\`).`
  },
  {
    pattern: /Task watchdog got triggered.*CPU \d|Interrupt wdt timeout on CPU/i,
    category: 'runtime',
    title: 'ESP32 FreeRTOS Task Watchdog Timer (TWDT) Timeout',
    rootCause: 'A high-priority task ran in an infinite loop without yielding to the FreeRTOS scheduler or IDLE task (blocking CPU 0 or CPU 1 for > 5 seconds).',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: ESP32 Task Watchdog Timeout

A loop ran continuously without giving time to lower-priority tasks and the FreeRTOS IDLE watchdog hook:

**Fix:** Insert a non-blocking yield or delay inside your while loop:
\`\`\`cpp
while (1) {
    // Perform processing...

    // Allow other tasks & IDLE hook to feed the watchdog
    vTaskDelay(pdMS_TO_TICKS(10));
}
\`\`\``
  },
  {
    pattern: /Brownout detector was triggered|rst:0x10 \(RTCWDT_RTC_RESET\)/i,
    category: 'hardware',
    title: 'ESP32 Brownout Detector / Voltage Drop Reset',
    rootCause: 'The 3.3V power supply dropped below 2.8V, typically when Wi-Fi or Bluetooth RF power amplifier initiates high-current bursts (up to 450mA).',
    solutionMarkdown: `### 🛠️ Root Cause & Solution: ESP32 Brownout Detector

The ESP32 supply voltage dropped below the brownout threshold:
1. **Power Supply**: Use an external 5V/1A or 3.3V/1A LDO regulator instead of low-current USB ports.
2. **Decoupling Capacitor**: Solder a 10µF to 100µF electrolytic or ceramic capacitor across \`3V3\` and \`GND\` pins.
3. **USB Cable**: Replace long or thin USB cables causing high series resistance.`
  }
];
