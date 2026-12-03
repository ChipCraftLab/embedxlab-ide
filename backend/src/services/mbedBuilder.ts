import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs-extra';
import { BuildJobArtifact, CompilerDiagnostic } from '../types';
import { parseCompilerDiagnostics } from './diagnosticsParser';
import { targetRegistry } from './targets';
import { mapParserService } from './mapParserService';
import { toolchainManager } from './ToolchainManager';

export interface BuildExecutionResult {
  success: boolean;
  exitCode: number | null;
  outputLog: string;
  diagnostics: CompilerDiagnostic[];
  artifacts: BuildJobArtifact[];
  memoryMap?: any;
  errorSummary?: string;
  durationMs: number;
}

export class MbedBuilderService {
  private toolPathsCache: { cmake?: string; ninja?: string; armGcc?: string; arduinoCli?: string } = {};

  constructor() {
    this.detectToolchains();
  }

  public detectToolchains(): { cmake: string; ninja: string; armGcc: string; arduinoCli?: string } {
    // Check system PATH or fallback paths
    const cmake = this.findExecutable('cmake') || 'cmake';
    const ninja = this.findExecutable('ninja') || 'ninja';
    const armGcc = this.findExecutable('arm-none-eabi-gcc') || 'arm-none-eabi-gcc';
    const arduinoCli = this.findExecutable('arduino-cli') || undefined;

    this.toolPathsCache = { cmake, ninja, armGcc, arduinoCli };
    return { cmake, ninja, armGcc, arduinoCli };
  }

  private findExecutable(name: string): string | null {
    if (name === 'arduino-cli') {
      const cli = toolchainManager.findArduinoCli();
      if (cli) return cli;
    }

    // 1. Check direct environment variable override (e.g. ARDUINO_CLI_PATH)
    const envKey = name.toUpperCase().replace(/[^A-Z0-9]/g, '_') + '_PATH';
    if (process.env[envKey] && fs.existsSync(process.env[envKey]!)) {
      return process.env[envKey]!;
    }

    // 2. Check local standalone IDE tools directory (e.g. <workspace>/tools/...)
    const isWin = process.platform === 'win32';
    const ext = isWin ? '.exe' : '';
    const localToolCandidates = [
      path.resolve(process.cwd(), 'tools', 'bin', `${name}${ext}`),
      path.resolve(process.cwd(), 'tools', `${name}${ext}`),
      path.resolve(__dirname, '../../tools/bin', `${name}${ext}`),
      path.resolve(__dirname, '../../../tools/bin', `${name}${ext}`),
      path.resolve(process.cwd(), '../tools', 'bin', `${name}${ext}`),
      path.resolve(process.cwd(), '../tools', `${name}${ext}`)
    ];
    for (const cand of localToolCandidates) {
      if (fs.existsSync(cand)) return cand;
    }

    // 3. Check system PATH directories
    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const candidate = path.join(p, isWin && !name.endsWith('.exe') ? `${name}.exe` : name);
      if (fs.existsSync(candidate)) return candidate;
    }

    // 4. Check standard Linux / Cloud container / macOS paths
    const cloudPaths = [
      `/usr/local/bin/${name}`,
      `/usr/bin/${name}`,
      `/opt/arduino-cli/${name}`,
      `/opt/tools/bin/${name}`,
      `/root/.local/bin/${name}`
    ];
    for (const cp of cloudPaths) {
      if (fs.existsSync(cp)) return cp;
    }

    // 5. Fallback: Standard Windows installation paths
    const commonWindowsPaths: { [key: string]: string[] } = {
      cmake: [
        'C:\\Program Files\\CMake\\bin\\cmake.exe',
        'C:\\Program Files (x86)\\CMake\\bin\\cmake.exe',
        path.join(process.env.USERPROFILE || '', '.vcpkg\\artifacts\\2139c4c6\\tools.kitware.cmake\\3.31.5\\bin\\cmake.exe')
      ],
      ninja: [
        'C:\\Program Files\\Ninja\\ninja.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python311\\Scripts\\ninja.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python313\\Scripts\\ninja.exe')
      ],
      'arm-none-eabi-gcc': [
        'C:\\Program Files (x86)\\Arm GNU Toolchain arm-none-eabi\\13.2 Rel1\\bin\\arm-none-eabi-gcc.exe',
        'C:\\Program Files (x86)\\GNU Toolchain Arm Embedded\\9 2019-q4-major\\bin\\arm-none-eabi-gcc.exe',
        path.join(process.env.USERPROFILE || '', '.vcpkg\\artifacts\\2139c4c6\\compilers.arm.arm.none.eabi.gcc\\14.2.1\\bin\\arm-none-eabi-gcc.exe')
      ],
      'arduino-cli': [
        'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe',
        'C:\\Program Files (x86)\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe',
        'C:\\Program Files\\Arduino\\arduino-cli.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Programs\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe')
      ]
    };

    const candidates = commonWindowsPaths[name] || [];
    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        return cand;
      }
    }
    return null;
  }

  private async ensureCMakeLists(projectDir: string, target: string, buildType: 'Develop' | 'Debug' | 'Release'): Promise<void> {
    const cmakePath = path.join(projectDir, 'CMakeLists.txt');
    const corePath = path.resolve(process.cwd(), '../mbed-ce-core/mbed-os').replace(/\\/g, '/');

    // Read project settings from project.json if available
    let settings: any = null;
    const projectJsonPath = path.join(projectDir, 'project.json');
    if (await fs.pathExists(projectJsonPath)) {
      try {
        const meta = await fs.readJson(projectJsonPath);
        settings = meta.settings;
      } catch (_) {}
    }

    if (!settings) {
      settings = targetRegistry.getDefaultProjectSettings(target, 'mbed', buildType);
    }

    const cpuFlags = targetRegistry.getCpuFlags(target);
    const linkerScript = (settings.linker?.linkerScriptMode === 'custom' && settings.linker?.customLinkerScript)
      ? settings.linker.customLinkerScript
      : targetRegistry.getLinkerScript(target, corePath);

    const startupSrc = targetRegistry.getStartupSrc(target, corePath);

    // 1. Preprocessor Defines
    const targetDefines = targetRegistry.getTargetDefines(target);
    const userDefines = (settings.cpp?.defines || []).filter((d: string) => 
      !d.startsWith('TARGET_') && d !== 'ESP8266' && d !== 'ESP32'
    );
    const definesList: string[] = [...targetDefines, ...userDefines];
    const definesBlock = definesList.map(d => d.trim()).filter(Boolean).join(' ');

    // 2. Includes
    const targetIncludes = targetRegistry.getTargetIncludes(target, corePath);
    const userIncludes = (settings.cpp?.includePaths || ['include'])
      .map((p: string) => `"\${CMAKE_CURRENT_SOURCE_DIR}/${p.replace(/^[\/\\]/, '')}"`);
    const allIncludes = [`"\${MBED_PATH}"`, ...targetIncludes, ...userIncludes].join(' ');

    // 3. Compiler Options (Optimization, Warnings, Standards)
    const optLevel = settings.cpp?.optimizationLevel || (buildType === 'Release' ? '-Os' : buildType === 'Debug' ? '-O0' : '-Og');
    const warningFlags = [];
    if (settings.cpp?.warnings?.all !== false) warningFlags.push('-Wall');
    if (settings.cpp?.warnings?.extra) warningFlags.push('-Wextra');
    if (settings.cpp?.warnings?.error) warningFlags.push('-Werror');
    if (settings.cpp?.warnings?.pedantic) warningFlags.push('-Wpedantic');
    if (settings.cpp?.warnings?.shadow) warningFlags.push('-Wshadow');

    const miscFlags = [];
    if (settings.cpp?.strictIso) miscFlags.push('-fstrict-volatile-bitfields');
    if (settings.cpp?.enableExceptions) miscFlags.push('-fexceptions');
    else miscFlags.push('-fno-exceptions');
    if (settings.cpp?.enableRtti) miscFlags.push('-frtti');
    else miscFlags.push('-fno-rtti');
    if (settings.cpp?.charIsSigned) miscFlags.push('-fsigned-char');
    if (settings.user?.customCompilerFlags) miscFlags.push(settings.user.customCompilerFlags);

    const debugFlags = (buildType === 'Debug' || buildType === 'Develop') ? '-g3 -gdwarf-4' : '';

    const compilerOptions = [
      cpuFlags,
      optLevel,
      debugFlags,
      '-fdata-sections',
      '-ffunction-sections',
      ...warningFlags,
      ...miscFlags
    ].filter(Boolean).join(' ');

    // 4. Linker Options
    const linkerFlags = [
      `-T "${linkerScript}"`,
      settings.cpp?.floatPrintf !== false ? '-u _printf_float' : '',
      settings.linker?.nanoSpecs !== false ? '--specs=nano.specs' : '',
      settings.linker?.enableSemihosting ? '--specs=rdimon.specs' : '--specs=nosys.specs',
      settings.linker?.generateMapFile !== false ? '-Wl,-Map=mbed_app.map' : '',
      settings.linker?.garbageCollectSections !== false ? '-Wl,--gc-sections' : '',
      settings.linker?.printMemoryUsage !== false ? '-Wl,--print-memory-usage' : '',
      settings.linker?.linkMathLib !== false ? '-lm' : '',
      cpuFlags,
      settings.linker?.customLinkerFlags || ''
    ].filter(Boolean).join(' ');

    // 5. C/C++ Standards
    const cStd = (settings.cpp?.cStandard || 'c11').replace(/^c/, '').replace(/^gnu/, '');
    const cppStd = (settings.cpp?.cppStandard || 'c++14').replace(/^c\+\+/, '').replace(/^gnu\+\+/, '');

    // 6. Custom Pre/Post Build steps
    let postBuildSteps = '';
    if (settings.user?.generateBin !== false) {
      postBuildSteps += `
add_custom_command(TARGET mbed_app POST_BUILD
    COMMAND arm-none-eabi-objcopy -O binary $<TARGET_FILE:mbed_app> $<TARGET_FILE_DIR:mbed_app>/mbed_app.bin
    COMMENT "Generating raw binary artifact mbed_app.bin"
)`;
    }
    if (settings.user?.generateHex) {
      postBuildSteps += `
add_custom_command(TARGET mbed_app POST_BUILD
    COMMAND arm-none-eabi-objcopy -O ihex $<TARGET_FILE:mbed_app> $<TARGET_FILE_DIR:mbed_app>/mbed_app.hex
    COMMENT "Generating Intel HEX artifact mbed_app.hex"
)`;
    }
    if (settings.user?.generateDisassembly) {
      postBuildSteps += `
add_custom_command(TARGET mbed_app POST_BUILD
    COMMAND arm-none-eabi-objdump -d -S $<TARGET_FILE:mbed_app> > $<TARGET_FILE_DIR:mbed_app>/mbed_app.asm
    COMMENT "Generating disassembly mbed_app.asm"
)`;
    }

    const hasMainCpp = await fs.pathExists(path.join(projectDir, 'main.cpp'));
    const hasMainC = await fs.pathExists(path.join(projectDir, 'main.c'));
    const mainSource = hasMainCpp ? 'main.cpp' : (hasMainC ? 'main.c' : 'main.cpp');

    const isEsp = target.toUpperCase().includes('ESP') || target.toUpperCase().includes('NODEMCU');
    const extraMbedSources = isEsp ? '' : '"${MBED_PATH}/mbed_syscalls.cpp"';

    const cmakeContent = `cmake_minimum_required(VERSION 3.19)

# Standard Mbed CE Project CMake Configuration
set(MBED_PATH "${corePath}" CACHE PATH "Path to Mbed OS Core")
set(CMAKE_C_STANDARD ${cStd || '11'})
set(CMAKE_CXX_STANDARD ${cppStd || '14'})
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

project(mbed_app C CXX ASM)

if(EXISTS "\${MBED_PATH}/tools/cmake/mbed_setup.cmake")
    include("\${MBED_PATH}/tools/cmake/mbed_setup.cmake")
endif()

if(EXISTS "\${MBED_PATH}/CMakeLists.txt" AND NOT "${isEsp}")
    add_subdirectory("\${MBED_PATH}" mbed-os)
endif()

add_executable(mbed_app
    ${mainSource}
    ${extraMbedSources}
    ${startupSrc}
)

target_include_directories(mbed_app PUBLIC ${allIncludes})
target_compile_definitions(mbed_app PUBLIC ${definesBlock})
target_compile_options(mbed_app PUBLIC ${compilerOptions})
target_link_options(mbed_app PUBLIC ${linkerFlags})

# Apply Mbed configuration if functions available
if(COMMAND mbed_configure_app_target)
    mbed_configure_app_target(mbed_app)
endif()
${postBuildSteps}
`;
    await fs.writeFile(cmakePath, cmakeContent, 'utf-8');
  }

  /** Maps an EmbedXLab target ID to an arduino-cli FQBN for any Arduino-framework board.
   *  Returns null for targets that use the CMake/Mbed build path instead.
   */
  public getArduinoFqbn(target: string): string | null {
    const t = target.toUpperCase();
    // ── ESP8266 ──────────────────────────────────────────────
    if (t === 'ESP8266_NODEMCU')          return 'esp8266:esp8266:nodemcuv2';
    if (t === 'ESP8266_ESP01')            return 'esp8266:esp8266:generic';
    if (t === 'ESP8266_WEMOS_D1')         return 'esp8266:esp8266:d1_mini';
    if (t.includes('ESP8266'))            return 'esp8266:esp8266:nodemcuv2';
    // ── ESP32 ────────────────────────────────────────────────
    if (t === 'ESP32_DEVKIT')             return 'esp32:esp32:esp32';
    if (t === 'ESP32_WROOM_32')           return 'esp32:esp32:esp32';
    if (t === 'ESP32_CAM')               return 'esp32:esp32:esp32';
    if (t === 'ESP32_S3_DEVKITC')         return 'esp32:esp32:esp32s3';
    if (t === 'ESP32_C3_DEVKITM')         return 'esp32:esp32:esp32c3';
    if (t === 'ESP32_C6_DEVKITC')         return 'esp32:esp32:esp32c6';
    if (t.includes('ESP32'))              return 'esp32:esp32:esp32';
    // ── Arduino UNO R4 (Renesas RA4M1) ───────────────────────
    if (t.includes('UNO_R4_WIFI') || t.includes('UNOR4WIFI'))   return 'arduino:renesas_uno:unor4wifi';
    if (t.includes('UNO_R4') || t.includes('UNOR4') || t.includes('MINIMA')) return 'arduino:renesas_uno:minima';
    if (t.includes('RENESAS_UNO'))                               return 'arduino:renesas_uno:minima';
    // ── Raspberry Pi RP2040 ───────────────────────────────────
    if (t === 'RP2040' || t.includes('PICO'))                    return 'rp2040:rp2040:rpipico';
    // ── Classic Arduino AVR ───────────────────────────────────
    if (t === 'ARDUINO_UNO' || t === 'ARDUINO_AVR_UNO')          return 'arduino:avr:uno';
    if (t === 'ARDUINO_NANO' || t === 'ARDUINO_AVR_NANO')        return 'arduino:avr:nano:cpu=atmega328old';
    if (t === 'ARDUINO_MEGA' || t === 'ARDUINO_AVR_MEGA')        return 'arduino:avr:mega:cpu=atmega2560';
    if (t === 'ARDUINO_NANO_EVERY')                              return 'arduino:megaavr:nona4809';
    if (t === 'ARDUINO_LEONARDO' || t === 'ARDUINO_AVR_LEONARDO') return 'arduino:avr:leonardo';
    if (t === 'ARDUINO_MICRO')                                   return 'arduino:avr:micro';
    if (t === 'ARDUINO_PRO_MINI_5V')                             return 'arduino:avr:pro:cpu=16MHzatmega328';
    if (t === 'ARDUINO_PRO_MINI_3V3')                            return 'arduino:avr:pro:cpu=8MHzatmega328';
    return null;
  }

  /** @deprecated Use getArduinoFqbn instead */
  public getEspFqbn(target: string): string | null {
    return this.getArduinoFqbn(target);
  }

  private async compileArduinoProject(
    projectId: string,
    projectDir: string,
    target: string,
    fqbn: string,
    buildType: 'Develop' | 'Debug' | 'Release',
    onLogChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<BuildExecutionResult> {
    const startTime = Date.now();
    const buildDir = path.join(projectDir, 'build', target.toLowerCase());
    await fs.ensureDir(buildDir);

    let outputLog = '';
    const appendLog = (data: string) => {
      outputLog += data;
      onLogChunk(data);
    };

    const isAvr  = fqbn.startsWith('arduino:avr') || fqbn.startsWith('arduino:megaavr');
    const isEsp8266 = fqbn.startsWith('esp8266');
    const isEsp32 = fqbn.startsWith('esp32');
    const isRenesas = fqbn.includes('renesas');
    
    let archLabel = fqbn;
    if (isAvr) archLabel = 'AVR 8-bit (Arduino Core)';
    else if (isEsp8266) archLabel = 'Xtensa LX106 (ESP8266 Arduino Core)';
    else if (isEsp32) archLabel = 'Xtensa / RISC-V (ESP32 Arduino Core)';
    else if (isRenesas) archLabel = 'ARM Cortex-M4 (Renesas Arduino Core)';
    else archLabel = `${fqbn.split(':')[0].toUpperCase()} Architecture (Arduino Core)`;

    appendLog(`========== EmbedXLab Arduino Build Engine ==========\n`);
    appendLog(`Project Path : ${projectDir}\n`);
    appendLog(`Target Board : ${target} (FQBN: ${fqbn})\n`);
    appendLog(`Architecture : ${archLabel}\n`);
    appendLog(`Build Type   : ${buildType}\n`);
    appendLog(`Build Dir    : ${buildDir}\n`);
    appendLog(`Timestamp    : ${new Date().toLocaleString()}\n`);
    appendLog(`=====================================================\n\n`);

    // ── Ensure Arduino sketch anchor (.ino) exists ─────────────────────
    // arduino-cli requires a folder-named .ino file as the sketch entry point.
    // When main.cpp supplies setup()/loop(), the .ino must be a stub-only file.
    const folderName   = path.basename(projectDir);
    const inoPath      = path.join(projectDir, `${folderName}.ino`);
    const mainCppPath  = path.join(projectDir, 'main.cpp');
    const mainCPath    = path.join(projectDir, 'main.c');

    if (await fs.pathExists(mainCppPath)) {
      // ── Auto-inject #include <Arduino.h> if absent ─────────────────
      // arduino-cli auto-prepends this for .ino files but NOT for .cpp files.
      let content = await fs.readFile(mainCppPath, 'utf-8');
      // Strip UTF-8 BOM (0xEF 0xBB 0xBF) if present — avr-gcc chokes on it
      if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);
      if (!content.includes('<Arduino.h>') && !content.includes('"Arduino.h"')) {
        appendLog(`[INFO] Auto-injecting #include <Arduino.h> into main.cpp\n`);
        await fs.writeFile(mainCppPath, '#include <Arduino.h>  // Auto-injected by EmbedXLab build engine\n\n' + content, 'utf-8');
      }
      // Stub .ino avoids duplicate symbol errors at link time
      await fs.writeFile(inoPath, '// EmbedXLab Arduino Sketch Anchor — do not delete\n', 'utf-8');
    } else if (await fs.pathExists(mainCPath)) {
      // .c file — inject Arduino.h as C-compatible include
      let content = await fs.readFile(mainCPath, 'utf-8');
      if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);
      if (!content.includes('<Arduino.h>') && !content.includes('"Arduino.h"')) {
        appendLog(`[INFO] Auto-injecting #include <Arduino.h> into main.c\n`);
        await fs.writeFile(mainCPath, '#include <Arduino.h>  // Auto-injected by EmbedXLab build engine\n\n' + content, 'utf-8');
      }
      await fs.writeFile(inoPath, '// EmbedXLab Arduino Sketch Anchor — do not delete\n', 'utf-8');
    } else if (!(await fs.pathExists(inoPath))) {
      // No source at all — create a minimal blink stub so the build doesn't crash
      await fs.writeFile(
        inoPath,
        '// EmbedXLab Arduino Sketch Anchor\nvoid setup() {}\nvoid loop() {}\n',
        'utf-8'
      );
    }

    const arduinoCli = this.toolPathsCache.arduinoCli || 'arduino-cli';
    const cliArgs    = ['compile', '--fqbn', fqbn, '--export-binaries'];

    // Auto-link project lib/ directory if present
    const libDir = path.join(projectDir, 'lib');
    if (await fs.pathExists(libDir)) {
      cliArgs.push('--libraries', libDir);
      appendLog(`[INFO] Auto-linked project libraries directory: ${libDir}\n`);
    }

    cliArgs.push(projectDir);

    appendLog(`[STEP 1/1] Compiling with Arduino CLI...\n$ ${arduinoCli} ${cliArgs.join(' ')}\n\n`);

    const result      = await this.runProcess(arduinoCli, cliArgs, projectDir, appendLog, signal);
    const success     = result.exitCode === 0;
    const diagnostics = parseCompilerDiagnostics(outputLog, projectDir);

    const artifacts: BuildJobArtifact[] = [];

    if (success) {
      // ── Collect exported binaries ─────────────────────────────────
      // arduino-cli exports to <projectDir>/build/<fqbn_sanitized>/
      // e.g.  build/esp8266.esp8266.nodemcuv2/
      //       build/arduino.avr.uno/
      const exportedBase = path.join(projectDir, 'build');
      if (await fs.pathExists(exportedBase)) {
        const subDirs = await fs.readdir(exportedBase);
        for (const sub of subDirs) {
          const fullSub = path.join(exportedBase, sub);
          const stat    = await fs.stat(fullSub);
          if (!stat.isDirectory()) continue;

          // Match any arduino-cli export directory (esp*, arduino*, etc.)
          const isArduinoExport = sub.startsWith('esp') || sub.startsWith('arduino');
          if (!isArduinoExport) continue;

          const files = await fs.readdir(fullSub);
          for (const f of files) {
            const srcFile = path.join(fullSub, f);
            if (f.endsWith('.bin')) {
              const dst = path.join(buildDir, 'mbed_app.bin');
              await fs.copyFile(srcFile, dst);
            } else if (f.endsWith('.hex')) {
              const dst = path.join(buildDir, 'mbed_app.hex');
              await fs.copyFile(srcFile, dst);
            } else if (f.endsWith('.elf')) {
              const dst = path.join(buildDir, 'mbed_app.elf');
              await fs.copyFile(srcFile, dst);
            } else if (f.endsWith('.map')) {
              const dst = path.join(buildDir, 'mbed_app.map');
              await fs.copyFile(srcFile, dst);
            }
          }
        }
      }

      // Collect from buildDir
      if (await fs.pathExists(buildDir)) {
        const files = await fs.readdir(buildDir);
        for (const file of files) {
          const ext = path.extname(file).toLowerCase();
          if (['.elf', '.hex', '.bin', '.map'].includes(ext)) {
            const filePath = path.join(buildDir, file);
            const stat     = await fs.stat(filePath);
            if (!stat.isDirectory()) {
              artifacts.push({
                name: file,
                type: ext.substring(1) as BuildJobArtifact['type'],
                path: filePath,
                sizeBytes: stat.size
              });
            }
          }
        }
      }
    }

    appendLog(`\n=====================================================\n`);
    appendLog(`Binary Output: ${artifacts.map(a => `${a.name} (${(a.sizeBytes / 1024).toFixed(1)} KB)`).join(', ') || 'None'}\n`);
    appendLog(`=====================================================\n`);

    return {
      success,
      exitCode: result.exitCode,
      outputLog,
      diagnostics,
      artifacts,
      errorSummary: success ? undefined : `Compilation failed with exit code ${result.exitCode}`,
      durationMs: Date.now() - startTime
    };
  }


  // ──────────────────────────────────────────────────────────────────────────
  // MicroPython Build Path
  // No C toolchain involved. We validate Python syntax and package .py files.
  // ──────────────────────────────────────────────────────────────────────────
  private async compileMicroPythonProject(
    projectId: string,
    projectDir: string,
    target: string,
    buildType: 'Develop' | 'Debug' | 'Release',
    onLogChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<BuildExecutionResult> {
    const startTime = Date.now();
    const buildDir = path.join(projectDir, 'build', target.toLowerCase());
    await fs.ensureDir(buildDir);

    let outputLog = '';
    const appendLog = (data: string) => {
      outputLog += data;
      onLogChunk(data);
    };

    appendLog(`========== EmbedXLab MicroPython Engine ==========\n`);
    appendLog(`Project Path : ${projectDir}\n`);
    appendLog(`Target Board : ${target} (Raspberry Pi RP2040)\n`);
    appendLog(`Language     : MicroPython (Python 3)\n`);
    appendLog(`Build Type   : ${buildType}\n`);
    appendLog(`Build Dir    : ${buildDir}\n`);
    appendLog(`Timestamp    : ${new Date().toLocaleString()}\n`);
    appendLog(`==================================================\n\n`);

    // 1. Collect all .py files in the project root
    const allFiles = await fs.readdir(projectDir);
    const pyFiles = allFiles.filter(f => f.endsWith('.py') && !f.startsWith('.'));

    if (pyFiles.length === 0) {
      appendLog(`[ERROR] No Python (.py) source files found in ${projectDir}\n`);
      appendLog(`        Create a main.py to get started.\n`);
      return {
        success: false,
        exitCode: 1,
        outputLog,
        diagnostics: [],
        artifacts: [],
        errorSummary: 'No .py source files found. Create main.py in your project.',
        durationMs: Date.now() - startTime
      };
    }

    appendLog(`[INFO] Found ${pyFiles.length} Python source file(s): ${pyFiles.join(', ')}\n\n`);

    // 2. Syntax-check each .py file using Python interpreter
    const pythonCmd = this.findExecutable('python3') || this.findExecutable('python') || 'python3';
    let syntaxErrors = 0;
    const diagnostics: any[] = [];

    appendLog(`[STEP 1/2] Validating Python syntax...\n`);

    for (const pyFile of pyFiles) {
      const srcPath = path.join(projectDir, pyFile);
      const content = await fs.readFile(srcPath, 'utf-8');

      // Write to a temp validate script
      const validateScript = [
        `import ast, sys`,
        `try:`,
        `    with open(${JSON.stringify(srcPath)}, 'r', encoding='utf-8') as f:`,
        `        src = f.read()`,
        `    ast.parse(src, filename=${JSON.stringify(pyFile)})`,
        `    print(f"[OK] ${pyFile} — syntax valid")`,
        `except SyntaxError as e:`,
        `    print(f"[ERROR] ${pyFile}:{e.lineno}:{e.offset}: {e.msg}", file=sys.stderr)`,
        `    sys.exit(1)`,
      ].join('\n');

      const tmpScript = path.join(buildDir, '_validate_syntax.py');
      await fs.writeFile(tmpScript, validateScript, 'utf-8');

      const result = await this.runProcess(pythonCmd, [tmpScript], buildDir, appendLog, signal);
      if (result.exitCode !== 0) {
        syntaxErrors++;
        diagnostics.push({
          file: pyFile,
          line: 0,
          column: 0,
          severity: 'error',
          message: `Syntax error in ${pyFile}`,
          raw: `${pyFile}: syntax error`
        });
      }

      // Cleanup temp script
      await fs.remove(tmpScript).catch(() => {});
    }

    if (syntaxErrors > 0) {
      appendLog(`\n[FAILED] ${syntaxErrors} file(s) have syntax errors. Fix them and rebuild.\n`);
      return {
        success: false,
        exitCode: 1,
        outputLog,
        diagnostics,
        artifacts: [],
        errorSummary: `Python syntax check failed: ${syntaxErrors} error(s)`,
        durationMs: Date.now() - startTime
      };
    }

    appendLog(`[OK] All Python files passed syntax validation.\n\n`);

    // 3. Copy .py files to build dir as deployment artifacts
    appendLog(`[STEP 2/2] Packaging MicroPython deployment bundle...\n`);
    const artifacts: BuildJobArtifact[] = [];

    for (const pyFile of pyFiles) {
      const srcPath = path.join(projectDir, pyFile);
      const destPath = path.join(buildDir, pyFile);
      await fs.copyFile(srcPath, destPath);
      const stat = await fs.stat(destPath);
      artifacts.push({
        name: pyFile,
        type: 'bin',  // repurpose 'bin' slot for .py deployment bundle
        path: destPath,
        sizeBytes: stat.size
      });
      appendLog(`  [+] ${pyFile} (${stat.size} bytes)\n`);
    }

    appendLog(`\n==================================================\n`);
    appendLog(`Build Result : SUCCESS\n`);
    appendLog(`Files Ready  : ${artifacts.map(a => a.name).join(', ')}\n`);
    appendLog(`\n`);
    appendLog(`NEXT STEP: Connect your Raspberry Pi Pico and click "Flash" to deploy.\n`);
    appendLog(`  • REPL mode (USB connected, not in bootloader): mpremote will copy files\n`);
    appendLog(`  • Bootloader mode (hold BOOTSEL while plugging USB): drag-and-drop copy to RPI-RP2 drive\n`);
    appendLog(`==================================================\n`);

    return {
      success: true,
      exitCode: 0,
      outputLog,
      diagnostics: [],
      artifacts,
      durationMs: Date.now() - startTime
    };
  }


  public async compileProject(
    projectId: string,
    projectDir: string,
    target: string,
    buildType: 'Develop' | 'Debug' | 'Release',
    framework?: string,
    onLogChunk?: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<BuildExecutionResult>;

  public async compileProject(
    projectId: string,
    projectDir: string,
    target: string,
    buildType: 'Develop' | 'Debug' | 'Release',
    onLogChunkOrFramework?: ((chunk: string) => void) | string,
    signalOrOnLogChunk?: AbortSignal | ((chunk: string) => void),
    maybeSignal?: AbortSignal
  ): Promise<BuildExecutionResult> {
    // Normalize overloaded arguments
    let framework: string | undefined;
    let onLogChunk: (chunk: string) => void;
    let signal: AbortSignal | undefined;

    if (typeof onLogChunkOrFramework === 'string') {
      // New call: (projectId, projectDir, target, buildType, framework, onLogChunk, signal)
      framework = onLogChunkOrFramework;
      onLogChunk = (signalOrOnLogChunk as (chunk: string) => void) || (() => {});
      signal = maybeSignal;
    } else {
      // Legacy call: (projectId, projectDir, target, buildType, onLogChunk, signal)
      framework = undefined;
      onLogChunk = (onLogChunkOrFramework as (chunk: string) => void) || (() => {});
      signal = signalOrOnLogChunk as AbortSignal | undefined;
    }

    // ── MicroPython: no compiler needed — validate & package .py files ──────
    if (framework === 'micropython') {
      return this.compileMicroPythonProject(projectId, projectDir, target, buildType, onLogChunk, signal);
    }

    // Route Arduino-framework builds (ESP8266, ESP32, classic AVR, RP2040 arduino) through arduino-cli
    const arduinoFqbn = this.getArduinoFqbn(target);
    const arduinoCli = this.toolPathsCache.arduinoCli || this.findExecutable('arduino-cli') || undefined;
    if (arduinoCli) {
      this.toolPathsCache.arduinoCli = arduinoCli;
    }

    if (arduinoFqbn && (framework === 'arduino' || !framework)) {
      if (arduinoCli) {
        return this.compileArduinoProject(
          projectId,
          projectDir,
          target,
          arduinoFqbn,
          buildType,
          onLogChunk,
          signal
        );
      } else {
        const errorMsg = `[ERROR] Target "${target}" (FQBN: ${arduinoFqbn}) requires the Arduino CLI toolchain.\n` +
                         `        arduino-cli is not installed or detected.\n` +
                         `        Please install arduino-cli into the tools/bin directory or run setup-toolchains script.\n`;
        onLogChunk(errorMsg);
        return {
          success: false,
          exitCode: 1,
          outputLog: errorMsg,
          diagnostics: [{
            file: 'project.json',
            line: 0,
            column: 0,
            severity: 'error',
            message: `arduino-cli toolchain missing for target ${target}`,
            raw: errorMsg
          }],
          artifacts: [],
          errorSummary: `Missing toolchain: arduino-cli required for ${target}`,
          durationMs: 0
        };
      }
    }

    const startTime = Date.now();
    await this.ensureCMakeLists(projectDir, target, buildType);

    const buildDir = path.join(projectDir, 'build', target.toLowerCase());
    await fs.ensureDir(buildDir);

    let outputLog = '';
    const appendLog = (data: string) => {
      outputLog += data;
      onLogChunk(data);
    };

    appendLog(`========== EmbedXLab Mbed CE Build Engine ==========\n`);
    appendLog(`Project Path : ${projectDir}\n`);
    appendLog(`Target Board : ${target}\n`);
    appendLog(`Build Type   : ${buildType}\n`);
    appendLog(`Build Dir    : ${buildDir}\n`);
    appendLog(`Timestamp    : ${new Date().toLocaleString()}\n`);
    appendLog(`====================================================\n\n`);

    // 1. CMake Configure Step
    const cmakeCmd = this.toolPathsCache.cmake || 'cmake';
    const armGcc = this.toolPathsCache.armGcc;
    const cmakeArgs = [
      '-S', projectDir,
      '-B', buildDir,
      '-GNinja',
      `-DCMAKE_BUILD_TYPE=${buildType}`,
      `-DMBED_TARGET=${target}`,
      '-DCMAKE_SYSTEM_NAME=Generic',
      '-DCMAKE_SYSTEM_PROCESSOR=arm',
      '-DCMAKE_TRY_COMPILE_TARGET_TYPE=STATIC_LIBRARY'
    ];

    if (buildType === 'Debug') {
      cmakeArgs.push('-DCMAKE_C_FLAGS_DEBUG=-g3 -O0 -gdwarf-4');
      cmakeArgs.push('-DCMAKE_CXX_FLAGS_DEBUG=-g3 -O0 -gdwarf-4');
    }

    if (armGcc) {
      const armGxx = armGcc.replace('arm-none-eabi-gcc', 'arm-none-eabi-g++');
      cmakeArgs.push(`-DCMAKE_C_COMPILER=${armGcc.replace(/\\/g, '/')}`);
      cmakeArgs.push(`-DCMAKE_CXX_COMPILER=${armGxx.replace(/\\/g, '/')}`);
    }

    appendLog(`[STEP 1/2] Configuring CMake...\n$ ${cmakeCmd} ${cmakeArgs.join(' ')}\n\n`);

    const cmakeResult = await this.runProcess(cmakeCmd, cmakeArgs, buildDir, appendLog, signal);
    if (cmakeResult.exitCode !== 0) {
      const diagnostics = parseCompilerDiagnostics(outputLog, projectDir);
      return {
        success: false,
        exitCode: cmakeResult.exitCode,
        outputLog,
        diagnostics,
        artifacts: [],
        errorSummary: `CMake Configuration Failed with exit code ${cmakeResult.exitCode}`,
        durationMs: Date.now() - startTime
      };
    }

    // 2. Ninja Build Step
    const ninjaCmd = this.toolPathsCache.ninja || 'ninja';
    const ninjaArgs = ['-C', buildDir];

    appendLog(`\n[STEP 2/2] Building Firmware Binary with Ninja...\n$ ${ninjaCmd} ${ninjaArgs.join(' ')}\n\n`);

    const ninjaResult = await this.runProcess(ninjaCmd, ninjaArgs, buildDir, appendLog, signal);

    const diagnostics = parseCompilerDiagnostics(outputLog, projectDir);
    const success = ninjaResult.exitCode === 0;

    // 3. Post-Build Objcopy for HEX & BIN firmware generation
    const objcopyCmd = this.toolPathsCache.armGcc?.replace('arm-none-eabi-gcc', 'arm-none-eabi-objcopy');
    const elfPath = path.join(buildDir, 'mbed_app');
    const elfPathWithExt = path.join(buildDir, 'mbed_app.elf');

    // Ensure mbed_app.elf is always updated from newly built executable
    if (await fs.pathExists(elfPath)) {
      await fs.copyFile(elfPath, elfPathWithExt);
    }

    const sourceElf = (await fs.pathExists(elfPathWithExt)) ? elfPathWithExt : elfPath;
    if (objcopyCmd && (await fs.pathExists(sourceElf))) {
      const hexPath = path.join(buildDir, 'mbed_app.hex');
      const binPath = path.join(buildDir, 'mbed_app.bin');
      await this.runProcess(objcopyCmd, ['-O', 'ihex', sourceElf, hexPath], buildDir, () => {});
      await this.runProcess(objcopyCmd, ['-O', 'binary', sourceElf, binPath], buildDir, () => {});
    }

    // Collect produced binary artifacts
    const artifacts: BuildJobArtifact[] = [];
    if (await fs.pathExists(buildDir)) {
      const files = await fs.readdir(buildDir);
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (['.elf', '.hex', '.bin', '.map'].includes(ext)) {
          const filePath = path.join(buildDir, file);
          const stat = await fs.stat(filePath);
          if (!stat.isDirectory()) {
            artifacts.push({
              name: file,
              type: ext.substring(1) as BuildJobArtifact['type'],
              path: filePath,
              sizeBytes: stat.size
            });
          }
        }
      }
    }

    appendLog(`\n=================================================\n`);
    // Parse Memory Map if .map artifact exists
    let memoryMap: any = undefined;
    const mapFile = artifacts.find(a => a.type === 'map');
    if (mapFile && success) {
      memoryMap = await mapParserService.parseMapFile(mapFile.path, target);
      if (memoryMap) {
        appendLog(`Memory Map   : Flash ${memoryMap.flashPercent}% (${(memoryMap.usedFlash / 1024).toFixed(1)} KB / ${(memoryMap.totalFlash / 1024).toFixed(0)} KB) | RAM ${memoryMap.ramPercent}% (${(memoryMap.usedRam / 1024).toFixed(1)} KB / ${(memoryMap.totalRam / 1024).toFixed(0)} KB)\n`);
      }
    }

    appendLog(`=================================================\n`);

    return {
      success,
      exitCode: ninjaResult.exitCode,
      outputLog,
      diagnostics,
      artifacts,
      memoryMap,
      errorSummary: success ? undefined : `Build failed with exit code ${ninjaResult.exitCode}`,
      durationMs: Date.now() - startTime
    };
  }

  private runProcess(
    command: string,
    args: string[],
    cwd: string,
    onData: (str: string) => void,
    signal?: AbortSignal
  ): Promise<{ exitCode: number | null }> {
    return new Promise((resolve) => {
      let proc: ChildProcess;
      try {
        // Use direct process execution without cmd.exe shell wrapper to avoid space splitting issues
        proc = spawn(command, args, { cwd, shell: false });
      } catch (err: any) {
        onData(`\n[ERROR] Failed to spawn process '${command}': ${err?.message || err}\n`);
        return resolve({ exitCode: 127 });
      }

      if (signal) {
        signal.addEventListener('abort', () => {
          if (proc && !proc.killed) {
            proc.kill('SIGKILL');
          }
        });
      }

      proc.stdout?.on('data', (data) => {
        onData(data.toString());
      });

      proc.stderr?.on('data', (data) => {
        onData(data.toString());
      });

      proc.on('error', (err) => {
        onData(`\n[PROCESS ERROR] ${err.message}\n`);
        resolve({ exitCode: 127 });
      });

      proc.on('close', (code) => {
        resolve({ exitCode: code });
      });
    });
  }
}


export const mbedBuilder = new MbedBuilderService();
