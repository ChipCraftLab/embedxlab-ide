import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { ProjectFile, ProjectMetadata, FrameworkType, IncludeNode } from '../types';
import { targetRegistry } from './targets';
import { EspBuilder } from './EspBuilder';
import { TemplateRegistry } from './TemplateRegistry';

const PROJECTS_DIR = fs.existsSync(path.resolve(process.cwd(), 'projects'))
  ? path.resolve(process.cwd(), 'projects')
  : (fs.existsSync(path.resolve(process.cwd(), '../projects'))
      ? path.resolve(process.cwd(), '../projects')
      : path.resolve(__dirname, '../../../projects'));

const CORE_DIR = fs.existsSync(path.resolve(process.cwd(), 'mbed-ce-core'))
  ? path.resolve(process.cwd(), 'mbed-ce-core')
  : path.resolve(process.cwd(), '../mbed-ce-core');

export class ProjectManagerService {
  constructor() {
    fs.ensureDirSync(PROJECTS_DIR);
    fs.ensureDirSync(CORE_DIR);
    this.ensureDefaultCoreStructure();
  }

  public validateProjectId(projectId: string): void {
    if (!projectId || typeof projectId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(projectId)) {
      throw new Error(`Invalid project identifier: "${projectId}". Must contain only alphanumeric characters, dashes, or underscores.`);
    }
  }

  private ensureDefaultCoreStructure(): void {
    // Ensures central Mbed CE Core directory exists with fallback stub or real path
    const mbedOsPath = path.join(CORE_DIR, 'mbed-os');
    if (!fs.existsSync(mbedOsPath)) {
      fs.ensureDirSync(mbedOsPath);
      // Create stub files for offline setup verification
      fs.ensureDirSync(path.join(mbedOsPath, 'tools', 'cmake'));
      const cmakeSetupFile = path.join(mbedOsPath, 'tools', 'cmake', 'mbed_setup.cmake');
      if (!fs.existsSync(cmakeSetupFile)) {
        fs.writeFileSync(
          cmakeSetupFile,
          '# Mbed CE Setup Stub for Lab Server\nmessage(STATUS "Mbed CE Lab Server CMake Engine Active")\n'
        );
      }
    }
  }

  public async getAllProjects(): Promise<ProjectMetadata[]> {
    const entries = await fs.readdir(PROJECTS_DIR, { withFileTypes: true });
    const projects: ProjectMetadata[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const metaPath = path.join(PROJECTS_DIR, entry.name, 'project.json');
        if (await fs.pathExists(metaPath)) {
          try {
            const meta: ProjectMetadata = await fs.readJson(metaPath);
            projects.push(meta);
          } catch (e) {
            console.error(`Error reading metadata for project ${entry.name}:`, e);
          }
        }
      }
    }

    return projects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public getProjectsDir(): string {
    return PROJECTS_DIR;
  }

  public async getProject(projectId: string): Promise<ProjectMetadata | null> {
    return this.getProjectMetadata(projectId);
  }

  public async getProjectMetadata(projectId: string): Promise<ProjectMetadata | null> {
    this.validateProjectId(projectId);
    const metaPath = path.join(PROJECTS_DIR, projectId, 'project.json');
    if (await fs.pathExists(metaPath)) {
      return await fs.readJson(metaPath);
    }
    return null;
  }

  public async createProject(
    name: string,
    target = 'NUCLEO_F401RE',
    buildType: 'Develop' | 'Debug' | 'Release' = 'Develop',
    framework: FrameworkType = 'mbed',
    templateType: 'standard' | 'empty' = 'standard',
    userId?: string,
    ownerUsername?: string
  ): Promise<ProjectMetadata> {
    const projectId = uuidv4();
    const projDir = path.join(PROJECTS_DIR, projectId);
    await fs.ensureDir(projDir);

    const now = new Date().toISOString();
    const settings = targetRegistry.getDefaultProjectSettings(target, framework, buildType);
    const metadata: ProjectMetadata = {
      id: projectId,
      name,
      target,
      framework,
      buildType,
      settings,
      ownerId: userId,
      userId: userId,
      ownerUsername: ownerUsername || 'Developer',
      createdAt: now,
      updatedAt: now
    };

    await fs.writeJson(path.join(projDir, 'project.json'), metadata, { spaces: 2 });

    // 1. Resolve starter code and entry filename via TemplateRegistry matrix
    const resolved = TemplateRegistry.resolveTemplate(target, framework, templateType);
    await fs.writeFile(path.join(projDir, resolved.filename), resolved.content, 'utf-8');

    const tUpper = target.toUpperCase();
    const isEsp8266 = tUpper.includes('ESP8266') || tUpper.includes('NODEMCU');
    const isEsp32 = (tUpper.includes('ESP32') || tUpper.includes('ESP_')) && !isEsp8266;
    const isAvr = tUpper.startsWith('ARDUINO_');

    // 2. Strict Target-Scoped Scaffolding (Zero Irrelevant Cross-Architecture Files)
    if (framework === 'arduino' || isAvr || isEsp8266) {
      // Pure Arduino Paradigm: No CMake or Mbed JSON needed
      await fs.ensureDir(path.join(projDir, 'include'));
      await fs.ensureDir(path.join(projDir, 'src'));
    } else if (framework === 'micropython') {
      // Pure MicroPython Paradigm: main.py runs application, boot.py runs first on power-up
      // Per MicroPython RP2040 docs: boot.py is executed before main.py on every reset
      const isRp2040Target = tUpper.includes('RP2040') || tUpper.includes('PICO');
      const bootPy = isRp2040Target
        ? `# boot.py -- runs on every power-up/reset, before main.py
# Ref: https://docs.micropython.org/en/latest/rp2/quickref.html
import gc
import machine

# CPU defaults to 125 MHz at boot. Optionally overclock (max ~250 MHz):
# machine.freq(240_000_000)  # set to 240 MHz (keep peripheral freq at 48 MHz)

# Enable garbage collection to keep memory usage low
gc.enable()

print(f"Boot: CPU {machine.freq() // 1_000_000} MHz | Free RAM {gc.mem_free()} bytes")
`
        : `# boot.py -- executed on power-up\nimport gc\ngc.enable()\n`;
      await fs.writeFile(path.join(projDir, 'boot.py'), bootPy, 'utf-8');

    } else if (framework === 'esp-idf' || (isEsp32 && framework !== 'baremetal')) {
      // ESP-IDF FreeRTOS Paradigm
      await EspBuilder.generateEspCmake(projDir, metadata, target, buildType);
      await fs.ensureDir(path.join(projDir, 'main'));
    } else if (framework === 'mbed') {
      // Mbed-CE Paradigm
      const mbedAppJsonContent = `{
  "target_overrides": {
    "*": {
      "target.stdio_baud_rate": 115200,
      "platform.stdio-buffered-serial": true,
      "platform.stdio-baud-rate": 115200
    }
  }
}
`;
      await fs.writeFile(path.join(projDir, 'mbed_app.json5'), mbedAppJsonContent, 'utf-8');

      const coreMbedOsPosix = path.join(CORE_DIR, 'mbed-os').replace(/\\/g, '/');
      const cpuFlags = targetRegistry.getCpuFlags(target);
      const linkerScript = targetRegistry.getLinkerScript(target, coreMbedOsPosix);
      const startupSrc = targetRegistry.getStartupSrc(target, coreMbedOsPosix);
      const targetDefines = targetRegistry.getTargetDefines(target);
      const targetIncludes = targetRegistry.getTargetIncludes(target, coreMbedOsPosix);

      const mainSource = resolved.filename;

      const cmakeContent = `cmake_minimum_required(VERSION 3.19)

# Standard EmbedXLab Project CMake Configuration
set(MBED_PATH "${coreMbedOsPosix}" CACHE PATH "Path to Mbed OS Core")

project(mbed_app C CXX ASM)

if(EXISTS "\${MBED_PATH}/tools/cmake/mbed_setup.cmake")
    include("\${MBED_PATH}/tools/cmake/mbed_setup.cmake")
endif()

if(EXISTS "\${MBED_PATH}/CMakeLists.txt")
    add_subdirectory("\${MBED_PATH}" mbed-os)
endif()

add_executable(mbed_app
    ${mainSource}
    "\${MBED_PATH}/mbed_syscalls.cpp"
    ${startupSrc}
)

target_include_directories(mbed_app PUBLIC "\${MBED_PATH}" ${targetIncludes.join(' ')} "\${CMAKE_CURRENT_SOURCE_DIR}/include")
target_compile_definitions(mbed_app PUBLIC ${targetDefines.join(' ')})
target_compile_options(mbed_app PUBLIC ${cpuFlags} -Wall -fdata-sections -ffunction-sections)
target_link_options(mbed_app PUBLIC -T "${linkerScript}" -u _printf_float --specs=nano.specs --specs=nosys.specs -Wl,-Map=mbed_app.map,--gc-sections ${cpuFlags})

# Apply Mbed configuration if functions available
if(COMMAND mbed_configure_app_target)
    mbed_configure_app_target(mbed_app)
endif()
`;
      await fs.writeFile(path.join(projDir, 'CMakeLists.txt'), cmakeContent, 'utf-8');
      await fs.ensureDir(path.join(projDir, 'include'));
      await fs.ensureDir(path.join(projDir, 'src'));
    } else {
      // Bare-Metal / CMSIS / Vendor-HAL
      const coreMbedOsPosix = path.join(CORE_DIR, 'mbed-os').replace(/\\/g, '/');
      const cpuFlags = targetRegistry.getCpuFlags(target);
      const linkerScript = targetRegistry.getLinkerScript(target, coreMbedOsPosix);
      const targetDefines = targetRegistry.getTargetDefines(target);
      const targetIncludes = targetRegistry.getTargetIncludes(target, coreMbedOsPosix);

      const cmakeContent = `cmake_minimum_required(VERSION 3.19)
project(mbed_app C CXX ASM)

add_executable(mbed_app ${resolved.filename})
target_include_directories(mbed_app PUBLIC ${targetIncludes.join(' ')} "\${CMAKE_CURRENT_SOURCE_DIR}/include")
target_compile_definitions(mbed_app PUBLIC ${targetDefines.join(' ')})
target_compile_options(mbed_app PUBLIC ${cpuFlags} -Wall -fdata-sections -ffunction-sections)
target_link_options(mbed_app PUBLIC -T "${linkerScript}" -u _printf_float --specs=nano.specs --specs=nosys.specs -Wl,-Map=mbed_app.map,--gc-sections ${cpuFlags})
`;
      await fs.writeFile(path.join(projDir, 'CMakeLists.txt'), cmakeContent, 'utf-8');
      await fs.ensureDir(path.join(projDir, 'include'));
      await fs.ensureDir(path.join(projDir, 'src'));
    }

    return metadata;
  }

  public async createProjectFromExample(
    exampleId: string,
    customName?: string,
    targetOverride?: string,
    frameworkOverride?: FrameworkType
  ): Promise<ProjectMetadata> {
    const { exampleRegistry } = await import('./ExampleRegistryService');
    const example = exampleRegistry.getExampleById(exampleId);
    if (!example) {
      throw new Error(`Example with id "${exampleId}" not found in verified registry.`);
    }

    // Determine target board (Target override > example.target > default)
    let target = targetOverride && targetOverride !== 'ALL' ? targetOverride : (example.target || 'NUCLEO_F401RE');

    // If target is ESP8266 or Arduino AVR or ESP32, make sure framework matches
    const isEsp8266 = target.toUpperCase().includes('ESP8266') || target.toUpperCase().includes('NODEMCU');
    const isAvr = target.toUpperCase().startsWith('ARDUINO_');

    let framework: FrameworkType = (frameworkOverride && (frameworkOverride as any) !== 'ALL')
      ? frameworkOverride 
      : (example.framework || (isEsp8266 || isAvr ? 'arduino' : 'mbed'));

    // Strict compatibility check: ESP8266 or AVR cannot run mbed
    if ((isEsp8266 || isAvr) && framework === 'mbed') {
      framework = 'arduino';
    }

    const name = customName || `Example: ${example.title.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim()}`;

    // 1. Create base clean project with target-scoped scaffolding
    const meta = await this.createProject(name, target, 'Develop', framework, 'empty');
    const projDir = path.join(PROJECTS_DIR, meta.id);

    // 2. Write exact example source code
    const filename = example.language === 'python' ? 'main.py' : example.language === 'c' ? 'main.c' : 'main.cpp';
    await fs.writeFile(path.join(projDir, filename), example.code, 'utf-8');

    return meta;
  }

  public async getProjectFiles(projectId: string): Promise<ProjectFile[]> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    if (!(await fs.pathExists(projDir))) {
      throw new Error(`Project ${projectId} not found`);
    }

    const readDirectory = async (dirPath: string): Promise<ProjectFile[]> => {
      const items = await fs.readdir(dirPath, { withFileTypes: true });
      const result: ProjectFile[] = [];

      for (const item of items) {
        if (item.name === 'build' || item.name === 'project.json' || item.name.startsWith('.')) {
          continue; // skip internal build and metadata folders
        }

        const fullPath = path.join(dirPath, item.name);
        const relPath = path.relative(projDir, fullPath).replace(/\\/g, '/');

        if (item.isDirectory()) {
          const children = await readDirectory(fullPath);
          result.push({
            name: item.name,
            path: relPath,
            isDir: true,
            children
          });
        } else {
          const content = await fs.readFile(fullPath, 'utf-8');
          result.push({
            name: item.name,
            path: relPath,
            isDir: false,
            content
          });
        }
      }

      return result.sort((a, b) => (b.isDir ? 1 : 0) - (a.isDir ? 1 : 0) || a.name.localeCompare(b.name));
    };

    return await readDirectory(projDir);
  }

  public async saveFile(projectId: string, filePath: string, content: string): Promise<void> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    const targetPath = path.resolve(projDir, filePath);

    // Prevent path traversal outside project directory
    if (!targetPath.startsWith(projDir + path.sep) && targetPath !== projDir) {
      throw new Error('Path traversal attempt detected: file path escapes project directory');
    }

    await fs.ensureDir(path.dirname(targetPath));
    await fs.writeFile(targetPath, content, 'utf-8');

    // Update project metadata timestamp
    const meta = await this.getProjectMetadata(projectId);
    if (meta) {
      meta.updatedAt = new Date().toISOString();
      await fs.writeJson(path.join(projDir, 'project.json'), meta, { spaces: 2 });
    }
  }

  public async createDirectory(projectId: string, dirPath: string): Promise<void> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    const targetPath = path.resolve(projDir, dirPath);

    if (!targetPath.startsWith(projDir + path.sep) && targetPath !== projDir) {
      throw new Error('Path traversal attempt detected: directory path escapes project directory');
    }

    await fs.ensureDir(targetPath);
  }

  public async deleteProject(projectId: string): Promise<void> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    if (!projDir.startsWith(PROJECTS_DIR + path.sep)) {
      throw new Error('Cannot delete workspace root directory');
    }

    if (await fs.pathExists(projDir)) {
      await fs.remove(projDir);
    }
  }

  public async deletePath(projectId: string, targetRelPath: string): Promise<void> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    const targetPath = path.resolve(projDir, targetRelPath);

    if (!targetPath.startsWith(projDir + path.sep)) {
      throw new Error('Cannot delete outside project root');
    }

    if (path.basename(targetPath) === 'project.json') {
      throw new Error('Cannot delete project configuration file');
    }

    if (await fs.pathExists(targetPath)) {
      await fs.remove(targetPath);
    }
  }

  public async renamePath(projectId: string, oldRelPath: string, newRelPath: string): Promise<void> {
    this.validateProjectId(projectId);
    const projDir = path.resolve(PROJECTS_DIR, projectId);
    const oldPath = path.resolve(projDir, oldRelPath);
    const newPath = path.resolve(projDir, newRelPath);

    if (!oldPath.startsWith(projDir + path.sep) || !newPath.startsWith(projDir + path.sep)) {
      throw new Error('Invalid rename path: escapes project root');
    }

    if (await fs.pathExists(oldPath)) {
      await fs.ensureDir(path.dirname(newPath));
      await fs.move(oldPath, newPath, { overwrite: true });
    }
  }

  public async updateMetadata(projectId: string, updates: Partial<ProjectMetadata>): Promise<ProjectMetadata> {
    const meta = await this.getProjectMetadata(projectId);
    if (!meta) throw new Error('Project not found');

    const updated = { ...meta, ...updates, updatedAt: new Date().toISOString() };
    const projDir = path.join(PROJECTS_DIR, projectId);
    await fs.writeJson(path.join(projDir, 'project.json'), updated, { spaces: 2 });
    return updated;
  }

  public async getProjectSettings(projectId: string): Promise<any> {
    const meta = await this.getProjectMetadata(projectId);
    if (!meta) throw new Error('Project not found');

    if (meta.settings) {
      return meta.settings;
    }

    // Generate defaults from current target
    const defaults = targetRegistry.getDefaultProjectSettings(meta.target, meta.framework, meta.buildType);
    meta.settings = defaults;
    const projDir = path.join(PROJECTS_DIR, projectId);
    await fs.writeJson(path.join(projDir, 'project.json'), meta, { spaces: 2 });
    return defaults;
  }

  public async updateProjectSettings(projectId: string, settings: any): Promise<ProjectMetadata> {
    const meta = await this.getProjectMetadata(projectId);
    if (!meta) throw new Error('Project not found');

    const updatedTarget = settings?.target?.target || meta.target;
    const updatedFramework = settings?.framework || meta.framework;
    let updatedBuildType = meta.buildType;
    if (settings?.cpp?.optimizationLevel) {
      if (settings.cpp.optimizationLevel === '-Os') updatedBuildType = 'Release';
      else if (settings.cpp.optimizationLevel === '-O0') updatedBuildType = 'Debug';
      else if (settings.cpp.optimizationLevel === '-Og') updatedBuildType = 'Develop';
    }

    const updated: ProjectMetadata = {
      ...meta,
      target: updatedTarget,
      framework: updatedFramework,
      buildType: updatedBuildType,
      settings,
      updatedAt: new Date().toISOString()
    };

    const projDir = path.join(PROJECTS_DIR, projectId);
    await fs.writeJson(path.join(projDir, 'project.json'), updated, { spaces: 2 });
    return updated;
  }


  public async getProjectIncludeTree(projectId: string): Promise<IncludeNode[]> {
    const projDir = path.join(PROJECTS_DIR, projectId);
    const meta = await this.getProjectMetadata(projectId);
    const mbedOsDir = path.join(CORE_DIR, 'mbed-os');
    const framework = (meta?.framework || 'mbed').toLowerCase();
    const target = (meta?.target || 'NUCLEO_F401RE').toUpperCase();
    const result: IncludeNode[] = [];

    // 1. User Project Includes (include/)
    const userIncDir = path.join(projDir, 'include');
    if (await fs.pathExists(userIncDir)) {
      const userFiles = await fs.readdir(userIncDir);
      const userNodes: IncludeNode[] = [];
      for (const file of userFiles) {
        const stat = await fs.stat(path.join(userIncDir, file));
        if (!stat.isDirectory()) {
          userNodes.push({
            name: file,
            path: `project-include/${projectId}/${file}`,
            isDir: false,
            category: 'user',
            description: 'User Application Header'
          });
        }
      }
      if (userNodes.length > 0) {
        result.push({
          name: 'Project Include Headers (include/)',
          path: `project-include/${projectId}`,
          isDir: true,
          category: 'user',
          description: 'Project-level header files',
          children: userNodes
        });
      }
    }

    // 2. Arduino Core & Framework Libraries (ONLY if framework is 'arduino')
    if (framework === 'arduino') {
      const isEsp8266 = target.includes('ESP8266') || target.includes('NODEMCU');
      const isEsp32 = target.includes('ESP32');
      const isRenesas = target.includes('RENESAS') || target.includes('UNOR4');
      const isAvr = target.startsWith('ARDUINO_') && !isRenesas;

      if (isEsp8266) {
        const esp8266CoreNodes: IncludeNode[] = [
          { name: 'Arduino.h', path: 'arduino-esp8266/cores/esp8266/Arduino.h', isDir: false, category: 'driver', description: 'Main ESP8266 Arduino Core Gateway' },
          { name: 'pins_arduino.h', path: 'arduino-esp8266/variants/nodemcu/pins_arduino.h', isDir: false, category: 'target', description: 'NodeMCU Pin Mapping & Macro Definitions' },
          { name: 'core_esp8266_features.h', path: 'arduino-esp8266/cores/esp8266/core_esp8266_features.h', isDir: false, category: 'driver', description: 'ESP8266 Hardware Architectural Features' },
          { name: 'HardwareSerial.h', path: 'arduino-esp8266/cores/esp8266/HardwareSerial.h', isDir: false, category: 'driver', description: 'Hardware UART Serial Controller' },
          { name: 'IPAddress.h', path: 'arduino-esp8266/cores/esp8266/IPAddress.h', isDir: false, category: 'driver', description: 'TCP/IP Address Encapsulation' }
        ];

        const esp8266NetworkNodes: IncludeNode[] = [
          { name: 'ESP8266WiFi.h', path: 'arduino-esp8266/libraries/ESP8266WiFi/src/ESP8266WiFi.h', isDir: false, category: 'driver', description: 'ESP8266 Wi-Fi Station & SoftAP Driver' },
          { name: 'ESP8266WebServer.h', path: 'arduino-esp8266/libraries/ESP8266WebServer/src/ESP8266WebServer.h', isDir: false, category: 'driver', description: 'HTTP 1.1 Web Server Engine' },
          { name: 'ESP8266HTTPClient.h', path: 'arduino-esp8266/libraries/ESP8266HTTPClient/src/ESP8266HTTPClient.h', isDir: false, category: 'driver', description: 'REST API HTTP & HTTPS Client' },
          { name: 'WiFiClient.h', path: 'arduino-esp8266/libraries/ESP8266WiFi/src/WiFiClient.h', isDir: false, category: 'driver', description: 'TCP Client Stream Socket' },
          { name: 'WiFiServer.h', path: 'arduino-esp8266/libraries/ESP8266WiFi/src/WiFiServer.h', isDir: false, category: 'driver', description: 'TCP Server Socket Listener' },
          { name: 'WiFiUdp.h', path: 'arduino-esp8266/libraries/ESP8266WiFi/src/WiFiUdp.h', isDir: false, category: 'driver', description: 'UDP Datagram & NTP Sync Socket' }
        ];

        const esp8266DriverNodes: IncludeNode[] = [
          { name: 'Wire.h', path: 'arduino-esp8266/libraries/Wire/Wire.h', isDir: false, category: 'driver', description: 'Two-Wire I2C Bus Master/Slave Controller' },
          { name: 'SPI.h', path: 'arduino-esp8266/libraries/SPI/SPI.h', isDir: false, category: 'driver', description: 'Serial Peripheral Interface (SPI) Master' },
          { name: 'LittleFS.h', path: 'arduino-esp8266/libraries/LittleFS/src/LittleFS.h', isDir: false, category: 'driver', description: 'On-Chip SPI LittleFS Flash File System' },
          { name: 'Ticker.h', path: 'arduino-esp8266/libraries/Ticker/Ticker.h', isDir: false, category: 'driver', description: 'Hardware Timer Callback Scheduler' },
          { name: 'EEPROM.h', path: 'arduino-esp8266/libraries/EEPROM/EEPROM.h', isDir: false, category: 'driver', description: 'Flash Emulated Non-Volatile Memory' },
          { name: 'Servo.h', path: 'arduino-esp8266/libraries/Servo/src/Servo.h', isDir: false, category: 'driver', description: 'PWM RC Servo Motor Controller' },
          { name: 'SoftwareSerial.h', path: 'arduino-esp8266/libraries/SoftwareSerial/src/SoftwareSerial.h', isDir: false, category: 'driver', description: 'Bit-Banged Asynchronous Serial Driver' }
        ];

        result.push({
          name: 'Arduino Core (ESP8266 Core v3.1.2)',
          path: 'arduino-esp8266/core',
          isDir: true,
          category: 'driver',
          description: 'Official ESP8266 Arduino Core Runtime & Headers',
          children: esp8266CoreNodes
        });

        result.push({
          name: 'Networking & Web Libraries (ESP8266WiFi)',
          path: 'arduino-esp8266/network',
          isDir: true,
          category: 'driver',
          description: 'Wi-Fi, HTTP Web Server, REST Client & UDP Libraries',
          children: esp8266NetworkNodes
        });

        result.push({
          name: 'Peripherals & Hardware Libraries (ESP8266)',
          path: 'arduino-esp8266/drivers',
          isDir: true,
          category: 'driver',
          description: 'I2C Wire, SPI, LittleFS Flash, Ticker & EEPROM Drivers',
          children: esp8266DriverNodes
        });
      } else if (isRenesas) {
        const renesasCoreNodes: IncludeNode[] = [
          { name: 'Arduino.h', path: 'arduino-renesas/cores/arduino/Arduino.h', isDir: false, category: 'driver', description: 'Main Arduino Renesas Core Header' },
          { name: 'pins_arduino.h', path: 'arduino-renesas/variants/MINIMA/pins_arduino.h', isDir: false, category: 'target', description: 'RA4M1 Digital/Analog Pin Mappings' },
          { name: 'HardwareSerial.h', path: 'arduino-renesas/cores/arduino/HardwareSerial.h', isDir: false, category: 'driver', description: 'Hardware UART/USART Serial Controller' },
          { name: 'FspTimer.h', path: 'arduino-renesas/cores/arduino/FspTimer.h', isDir: false, category: 'driver', description: 'Renesas FSP Hardware Timer Interface' }
        ];

        const renesasLibNodes: IncludeNode[] = [
          { name: 'Wire.h', path: 'arduino-renesas/libraries/Wire/Wire.h', isDir: false, category: 'driver', description: 'Hardware I2C Bus Driver' },
          { name: 'SPI.h', path: 'arduino-renesas/libraries/SPI/SPI.h', isDir: false, category: 'driver', description: 'Hardware SPI Bus Driver' },
          { name: 'WiFiS3.h', path: 'arduino-renesas/libraries/WiFiS3/src/WiFiS3.h', isDir: false, category: 'driver', description: 'ESP32-S3 Co-Processor Wi-Fi Interface' },
          { name: 'RTC.h', path: 'arduino-renesas/libraries/RTC/src/RTC.h', isDir: false, category: 'driver', description: 'Real-Time Clock Interface' },
          { name: 'AnalogWaveform.h', path: 'arduino-renesas/libraries/AnalogWaveform/src/AnalogWaveform.h', isDir: false, category: 'driver', description: 'True 12-bit DAC Waveform Generator' }
        ];

        result.push({
          name: 'Arduino Core (Renesas RA4M1 / Uno R4)',
          path: 'arduino-renesas/core',
          isDir: true,
          category: 'driver',
          description: 'Official Arduino Renesas Core Runtime & Headers',
          children: renesasCoreNodes
        });

        result.push({
          name: 'Arduino Standard Libraries (Renesas)',
          path: 'arduino-renesas/libraries',
          isDir: true,
          category: 'driver',
          description: 'Wire, SPI, WiFiS3, RTC & DAC Drivers',
          children: renesasLibNodes
        });
      } else if (isAvr) {
        const avrCoreNodes: IncludeNode[] = [
          { name: 'Arduino.h', path: 'arduino-avr/cores/arduino/Arduino.h', isDir: false, category: 'driver', description: 'Main Arduino AVR Core Header' },
          { name: 'pins_arduino.h', path: 'arduino-avr/variants/standard/pins_arduino.h', isDir: false, category: 'target', description: 'ATmega328P Digital/Analog Pin Mappings' },
          { name: 'HardwareSerial.h', path: 'arduino-avr/cores/arduino/HardwareSerial.h', isDir: false, category: 'driver', description: 'Hardware USART Serial Controller' },
          { name: 'binary.h', path: 'arduino-avr/cores/arduino/binary.h', isDir: false, category: 'driver', description: 'Binary Constants & Macros' }
        ];

        const avrLibNodes: IncludeNode[] = [
          { name: 'Wire.h', path: 'arduino-avr/libraries/Wire/src/Wire.h', isDir: false, category: 'driver', description: 'Hardware TWI / I2C Bus Driver' },
          { name: 'SPI.h', path: 'arduino-avr/libraries/SPI/src/SPI.h', isDir: false, category: 'driver', description: 'Hardware SPI Bus Driver' },
          { name: 'EEPROM.h', path: 'arduino-avr/libraries/EEPROM/src/EEPROM.h', isDir: false, category: 'driver', description: 'Internal AVR EEPROM Read/Write' },
          { name: 'SoftwareSerial.h', path: 'arduino-avr/libraries/SoftwareSerial/src/SoftwareSerial.h', isDir: false, category: 'driver', description: 'Software Bit-Bang Serial UART' },
          { name: 'Servo.h', path: 'arduino-avr/libraries/Servo/src/Servo.h', isDir: false, category: 'driver', description: '16-bit Timer1 PWM RC Servo Driver' }
        ];

        result.push({
          name: 'Arduino Core (AVR ATmega328P / 2560)',
          path: 'arduino-avr/core',
          isDir: true,
          category: 'driver',
          description: 'Official Arduino AVR Core Runtime & Headers',
          children: avrCoreNodes
        });

        result.push({
          name: 'Arduino Standard Libraries (AVR)',
          path: 'arduino-avr/libraries',
          isDir: true,
          category: 'driver',
          description: 'Wire, SPI, EEPROM, SoftwareSerial & Servo Drivers',
          children: avrLibNodes
        });
      } else {
        // Generic ESP32 / Arduino Core
        const esp32CoreNodes: IncludeNode[] = [
          { name: 'Arduino.h', path: 'arduino-esp32/Arduino.h', isDir: false, category: 'driver', description: 'Main ESP32 Arduino Core Gateway' },
          { name: 'WiFi.h', path: 'arduino-esp32/WiFi.h', isDir: false, category: 'driver', description: 'ESP32 Wi-Fi & Bluetooth Network Driver' },
          { name: 'WebServer.h', path: 'arduino-esp32/WebServer.h', isDir: false, category: 'driver', description: 'ESP32 HTTP Web Server' },
          { name: 'HTTPClient.h', path: 'arduino-esp32/HTTPClient.h', isDir: false, category: 'driver', description: 'ESP32 HTTP/HTTPS REST Client' },
          { name: 'Wire.h', path: 'arduino-esp32/Wire.h', isDir: false, category: 'driver', description: 'ESP32 I2C TwoWire Interface' },
          { name: 'SPI.h', path: 'arduino-esp32/SPI.h', isDir: false, category: 'driver', description: 'ESP32 SPI Bus Interface' },
          { name: 'FS.h', path: 'arduino-esp32/FS.h', isDir: false, category: 'driver', description: 'ESP32 VFS File System Interface' },
          { name: 'LittleFS.h', path: 'arduino-esp32/LittleFS.h', isDir: false, category: 'driver', description: 'ESP32 LittleFS Flash File System' }
        ];

        result.push({
          name: 'Arduino Core (ESP32 Framework)',
          path: 'arduino-esp32/core',
          isDir: true,
          category: 'driver',
          description: 'ESP32 Arduino Core & Hardware Peripheral Headers',
          children: esp32CoreNodes
        });
      }
      return result;
    }

    // 3. Framework-Specific Headers: ONLY show Mbed-CE if project framework is 'mbed'
    if (framework === 'mbed' || framework === 'mbed-ce') {
      const mbedNodes: IncludeNode[] = [];
      if (await fs.pathExists(path.join(mbedOsDir, 'mbed.h'))) {
        mbedNodes.push({
          name: 'mbed.h',
          path: 'mbed-os/mbed.h',
          isDir: false,
          category: 'mbed',
          description: 'Main Mbed OS Community Edition C++ API Gateway'
        });
      }

      const standardMbedApis = [
        { name: 'DigitalOut.h', desc: 'Digital Output GPIO Pin Interface' },
        { name: 'DigitalIn.h', desc: 'Digital Input GPIO Pin Interface' },
        { name: 'InterruptIn.h', desc: 'Hardware GPIO Edge Interrupt Callback Interface' },
        { name: 'PwmOut.h', desc: 'Pulse-Width Modulated Output Channel' },
        { name: 'AnalogIn.h', desc: '12-bit Analog-to-Digital Converter Channel' },
        { name: 'UARTSerial.h', desc: 'Asynchronous Buffered Serial Communication' },
        { name: 'I2C.h', desc: 'Inter-Integrated Circuit Master/Slave Interface' },
        { name: 'SPI.h', desc: 'Serial Peripheral Interface Master/Slave' },
        { name: 'EventQueue.h', desc: 'Non-blocking Event-Driven Execution Loop' },
        { name: 'Thread.h', desc: 'RTOS Thread & Task Scheduling Interface' },
        { name: 'Ticker.h', desc: 'Recurring Microsecond/Millisecond Hardware Timer' },
        { name: 'Timeout.h', desc: 'One-shot Non-blocking Delayed Callback' }
      ];

      for (const item of standardMbedApis) {
        mbedNodes.push({
          name: item.name,
          path: `mbed-os/drivers/${item.name}`,
          isDir: false,
          category: 'mbed',
          description: item.desc
        });
      }

      result.push({
        name: 'Mbed-CE Framework APIs',
        path: 'mbed-os/api',
        isDir: true,
        category: 'mbed',
        description: 'Mbed OS Community Edition C++ Drivers & Platform Headers',
        children: mbedNodes
      });
    }

    // 4. ONLY show Vendor HAL Driver Headers if project framework is 'hal' or 'vendor-hal'
    if (framework === 'hal' || framework === 'vendor-hal') {
      const halNodes: IncludeNode[] = [];
      if (target.includes('STM32') || target.includes('F401')) {
        const stm32HalHeaders = [
          { name: 'stm32f4xx_hal.h', desc: 'STMicroelectronics HAL Core Initialization' },
          { name: 'stm32f4xx_hal_gpio.h', desc: 'STM32 GPIO Mode & Alternate Function Driver' },
          { name: 'stm32f4xx_hal_rcc.h', desc: 'STM32 Reset & Clock Control Configuration' },
          { name: 'stm32f4xx_hal_uart.h', desc: 'STM32 USART/UART Serial Peripheral Driver' },
          { name: 'stm32f4xx_hal_spi.h', desc: 'STM32 SPI Master/Slave Communication Driver' },
          { name: 'stm32f4xx_hal_i2c.h', desc: 'STM32 I2C Communication Driver' },
          { name: 'stm32f4xx_hal_tim.h', desc: 'STM32 Advanced & General Purpose Timer Driver' },
          { name: 'stm32f4xx_hal_adc.h', desc: 'STM32 12-Bit Analog-to-Digital Converter Driver' }
        ];
        for (const h of stm32HalHeaders) {
          halNodes.push({
            name: h.name,
            path: `hal-headers/${h.name}`,
            isDir: false,
            category: 'driver',
            description: h.desc
          });
        }
      } else if (target.includes('KL27') || target.includes('KL25')) {
        const nxpHalHeaders = [
          { name: 'fsl_common.h', desc: 'NXP MCUXpresso Common HAL Definitions & Status' },
          { name: 'fsl_gpio.h', desc: 'NXP Kinetis GPIO Pin Mode & Logic Driver' },
          { name: 'fsl_clock.h', desc: 'NXP System Core Clock & PLL Configuration' },
          { name: 'fsl_uart.h', desc: 'NXP Low-Power UART Peripheral Driver' }
        ];
        for (const h of nxpHalHeaders) {
          halNodes.push({
            name: h.name,
            path: `hal-headers/${h.name}`,
            isDir: false,
            category: 'driver',
            description: h.desc
          });
        }
      } else if (target.includes('LPC1768')) {
        const lpcHalHeaders = [
          { name: 'lpc17xx_pinsel.h', desc: 'NXP LPC1768 Pin Function Selection Driver' },
          { name: 'lpc17xx_gpio.h', desc: 'NXP LPC1768 Fast I/O Port Driver' },
          { name: 'lpc17xx_uart.h', desc: 'NXP LPC1768 UART Serial Communication' },
          { name: 'lpc17xx_timer.h', desc: 'NXP LPC1768 Match & Capture Timer Driver' },
          { name: 'lpc17xx_ssp.h', desc: 'NXP LPC1768 Synchronous Serial Port Driver' }
        ];
        for (const h of lpcHalHeaders) {
          halNodes.push({
            name: h.name,
            path: `hal-headers/${h.name}`,
            isDir: false,
            category: 'driver',
            description: h.desc
          });
        }
      } else if (target.includes('RP2040')) {
        const picoHalHeaders = [
          { name: 'pico/stdlib.h', desc: 'Raspberry Pi Pico Standard C/C++ SDK Gateway' },
          { name: 'hardware/gpio.h', desc: 'Pico Hardware GPIO Control & Interrupts' },
          { name: 'hardware/uart.h', desc: 'Pico Hardware UART Serial Controller' },
          { name: 'hardware/spi.h', desc: 'Pico Hardware SPI Master/Slave Controller' },
          { name: 'hardware/i2c.h', desc: 'Pico Hardware I2C Controller' },
          { name: 'hardware/pwm.h', desc: 'Pico Hardware 8-Slice PWM Controller' }
        ];
        for (const h of picoHalHeaders) {
          halNodes.push({
            name: h.name,
            path: `hal-headers/${h.name}`,
            isDir: false,
            category: 'driver',
            description: h.desc
          });
        }
      }

      const vendorName = target.includes('STM32') ? 'STM32Cube HAL' : target.includes('KL') ? 'NXP MCUXpresso HAL' : target.includes('LPC') ? 'LPC Open HAL' : 'Pico SDK HAL';
      result.push({
        name: `Vendor HAL Driver Headers (${vendorName})`,
        path: 'hal-headers/root',
        isDir: true,
        category: 'driver',
        description: 'Vendor Hardware Abstraction Layer Peripheral Drivers',
        children: halNodes
      });
    }

    // 5. CMSIS Core Standard Headers (For ARM Cortex-M projects)
    if (framework === 'mbed' || framework === 'mbed-ce' || framework === 'cmsis' || framework === 'baremetal' || framework === 'hal') {
      const cmsisCoreFile = target.includes('STM32') || target.includes('F401')
        ? { name: 'core_cm4.h', desc: 'ARM Cortex-M4 Core with FPU & NVIC Definitions' }
        : target.includes('LPC1768')
        ? { name: 'core_cm3.h', desc: 'ARM Cortex-M3 Core & SysTick/NVIC Definitions' }
        : { name: 'core_cm0plus.h', desc: 'ARM Cortex-M0+ Core & SysTick/NVIC Definitions' };

      const cmsisFiles = [
        { name: 'cmsis_gcc.h', desc: 'CMSIS compiler intrinsics for GNU GCC' },
        { name: 'cmsis_compiler.h', desc: 'CMSIS compiler macro abstractions' },
        { name: 'cmsis_version.h', desc: 'ARM CMSIS core architecture version' },
        cmsisCoreFile
      ];

      const cmsisNodes: IncludeNode[] = [];
      for (const item of cmsisFiles) {
        cmsisNodes.push({
          name: item.name,
          path: `mbed-os/${item.name}`,
          isDir: false,
          category: 'cmsis',
          description: item.desc
        });
      }

      result.push({
        name: 'CMSIS Core Headers (ARM)',
        path: 'mbed-os/cmsis',
        isDir: true,
        category: 'cmsis',
        description: 'ARM Cortex-M Standard Core Peripheral & System Headers',
        children: cmsisNodes
      });

      // 6. Target Specific & Device Register Headers
      const targetNodes: IncludeNode[] = [];
      if (target.includes('STM32') || target.includes('F401')) {
        const stm32Regs = [
          { name: 'stm32f401xe.h', desc: 'STM32F401RE Peripheral Memory Map & Register Structs' },
          { name: 'stm32f4xx.h', desc: 'STM32F4 Family Common Architecture Inclusions' },
          { name: 'system_stm32f4xx.h', desc: 'System Oscillator Frequency & Clock Init' }
        ];
        for (const item of stm32Regs) {
          targetNodes.push({
            name: item.name,
            path: `target-headers/${item.name}`,
            isDir: false,
            category: 'target',
            description: item.desc
          });
        }
      } else if (target.includes('KL27') || target.includes('KL25')) {
        const klRegs = [
          { name: 'MKL27Z644.h', desc: 'NXP Kinetis KL27Z Peripheral Register Structs' },
          { name: 'MKL27Z644_features.h', desc: 'NXP KL27Z Hardware Features & Clock Config' },
          { name: 'system_MKL27Z644.h', desc: 'Device System Initialization & Clock Update' },
          { name: 'board.h', desc: 'Target Board Pin Mapping & LED Definitions' }
        ];
        for (const item of klRegs) {
          targetNodes.push({
            name: item.name,
            path: `mbed-os/${item.name}`,
            isDir: false,
            category: 'target',
            description: item.desc
          });
        }
      } else if (target.includes('LPC1768')) {
        const lpcRegs = [
          { name: 'LPC17xx.h', desc: 'NXP LPC1768 Peripheral Register Structures' },
          { name: 'system_LPC17xx.h', desc: 'LPC1768 System Clock Initialization & Vector Table' }
        ];
        for (const item of lpcRegs) {
          targetNodes.push({
            name: item.name,
            path: `target-headers/${item.name}`,
            isDir: false,
            category: 'target',
            description: item.desc
          });
        }
      } else if (target.includes('RP2040')) {
        const rpRegs = [
          { name: 'sio.h', desc: 'RP2040 Single-Cycle I/O Register Layout' },
          { name: 'io_bank0.h', desc: 'RP2040 GPIO Bank 0 Pinmux Control Registers' },
          { name: 'addressmap.h', desc: 'RP2040 Complete Memory Address Mapping' }
        ];
        for (const item of rpRegs) {
          targetNodes.push({
            name: item.name,
            path: `target-headers/${item.name}`,
            isDir: false,
            category: 'target',
            description: item.desc
          });
        }
      }

      result.push({
        name: `Target Register Headers (${meta?.target || 'Microcontroller'})`,
        path: 'target-headers/root',
        isDir: true,
        category: 'target',
        description: 'MCU-specific memory mapped register headers and pin multiplexing',
        children: targetNodes
      });
    }

    return result;
  }

  private resolveSafeIncludePath(baseDir: string, relPath: string): string {
    const resolvedBase = path.resolve(baseDir);
    const resolvedTarget = path.resolve(resolvedBase, relPath);
    if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
      throw new Error('Security violation: Path traversal detected in include path');
    }
    return resolvedTarget;
  }

  public async getIncludeFileContent(includePath: string): Promise<string> {
    if (!includePath || typeof includePath !== 'string' || includePath.includes('\0')) {
      throw new Error('Invalid include path');
    }

    // 1. Check if user project include
    if (includePath.startsWith('project-include/')) {
      const parts = includePath.replace('project-include/', '').split('/');
      const projectId = parts[0];
      this.validateProjectId(projectId);
      const filename = parts.slice(1).join('/');
      const includeDir = path.join(PROJECTS_DIR, projectId, 'include');
      const filePath = this.resolveSafeIncludePath(includeDir, filename);
      if (await fs.pathExists(filePath)) {
        return await fs.readFile(filePath, 'utf-8');
      }
    }

    // 2. Check if Arduino ESP8266 header
    if (includePath.startsWith('arduino-esp8266/')) {
      const rel = includePath.replace('arduino-esp8266/', '');
      const userHome = process.env.USERPROFILE || process.env.HOME || '';
      const baseDir = path.join(userHome, 'AppData', 'Local', 'Arduino15', 'packages', 'esp8266', 'hardware', 'esp8266', '3.1.2');
      const diskPath = this.resolveSafeIncludePath(baseDir, rel);
      if (await fs.pathExists(diskPath)) {
        return await fs.readFile(diskPath, 'utf-8');
      }
      const fileName = path.basename(rel);
      return `/**\n * @file ${fileName}\n * @brief Official ESP8266 Arduino Core Header\n * EmbedXLab ESP8266 Embedded Development Environment\n */\n\n#ifndef _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n#define _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n\n#include <Arduino.h>\n\n// Native ESP8266 Xtensa LX106 C++ API Gateway\n\n#endif\n`;
    }

    // 3. Check if Arduino AVR header
    if (includePath.startsWith('arduino-avr/')) {
      const rel = includePath.replace('arduino-avr/', '');
      const userHome = process.env.USERPROFILE || process.env.HOME || '';
      const baseDir = path.join(userHome, 'AppData', 'Local', 'Arduino15', 'packages', 'arduino', 'hardware', 'avr', '1.8.7');
      const diskPath = this.resolveSafeIncludePath(baseDir, rel);
      if (await fs.pathExists(diskPath)) {
        return await fs.readFile(diskPath, 'utf-8');
      }
      const fileName = path.basename(rel);
      return `/**\n * @file ${fileName}\n * @brief Official Arduino AVR Core Header (ATmega328P / 2560)\n * EmbedXLab Embedded Development Environment\n */\n\n#ifndef _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n#define _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n\n#include <Arduino.h>\n\n#endif\n`;
    }

    // 4. Check if generic ESP32 Arduino header
    if (includePath.startsWith('arduino-esp32/')) {
      const fileName = path.basename(includePath);
      return `/**\n * @file ${fileName}\n * @brief Official ESP32 Arduino Core Interface\n * EmbedXLab ESP32 Dual-Core Xtensa / RISC-V Runtime\n */\n\n#ifndef _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n#define _${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}_\n\n#include <Arduino.h>\n\n#endif\n`;
    }

    // 5. Check if mbed-os framework header
    if (includePath.startsWith('mbed-os/')) {
      const rel = includePath.replace('mbed-os/', '');
      const baseDir = path.join(CORE_DIR, 'mbed-os');
      const filePath = this.resolveSafeIncludePath(baseDir, rel);
      if (await fs.pathExists(filePath)) {
        return await fs.readFile(filePath, 'utf-8');
      }
      const fileName = path.basename(rel);
      return `/**\n * @file ${fileName}\n * @brief Mbed OS Community Edition API Interface\n * Autogenerated header definition for EmbedXLab IDE\n */\n\n#ifndef MBED_${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n#define MBED_${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n\n#include "mbed.h"\n\nnamespace mbed {\n    // Core Driver Class & Methods\n}\n\n#endif // MBED_${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n`;
    }

    // 6. Check if vendor HAL header
    if (includePath.startsWith('hal-headers/')) {
      const fileName = path.basename(includePath);
      return `/**\n * @file ${fileName}\n * @brief Vendor Hardware Abstraction Layer (HAL) Header\n * EmbedXLab Embedded Driver SDK\n */\n\n#ifndef __${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n#define __${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n\n#ifdef __cplusplus\nextern "C" {\n#endif\n\n#include <stdint.h>\n#include <stdbool.h>\n\n// Peripheral handle & configuration structures\n\n#ifdef __cplusplus\n}\n#endif\n\n#endif\n`;
    }

    // 7. Check if target register header
    if (includePath.startsWith('target-headers/')) {
      const fileName = path.basename(includePath);
      return `/**\n * @file ${fileName}\n * @brief Microcontroller Device Register Header\n * Peripheral Memory Mapped Registers & Interrupt Definitions\n */\n\n#ifndef __${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n#define __${fileName.replace(/[^A-Za-z0-9]/g, '_').toUpperCase()}\n\n#ifdef __cplusplus\nextern "C" {\n#endif\n\n#include <stdint.h>\n\n// Device Interrupt Numbers (IRQn_Type)\n// Memory-Mapped Peripheral Base Addresses & Register Layouts\n\n#ifdef __cplusplus\n}\n\n#endif\n\n#endif\n`;
    }

    throw new Error(`Include file '${includePath}' not found`);
  }

  public getProjectPath(projectId: string): string {
    return path.join(PROJECTS_DIR, projectId);
  }

  public async ensureDemoProject(): Promise<ProjectMetadata> {
    const projects = await this.getAllProjects();
    if (projects.length > 0) {
      return projects[0];
    }
    return await this.createProject('Mbed CE Lab 01 - Hello World', 'NUCLEO_F401RE', 'Develop');
  }
}

export const projectManager = new ProjectManagerService();
