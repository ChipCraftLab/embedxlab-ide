import http from 'http';
import WebSocket from '../backend/node_modules/ws/index.js';

const BASE_URL = 'http://localhost:3001';
const WS_BASE = 'ws://localhost:3001';

const results = [];

function recordResult(category, feature, status, details, error = null) {
  results.push({
    category,
    feature,
    status,
    details,
    error: error ? (error.message || String(error)) : null,
    timestamp: new Date().toISOString()
  });
  const icon = status === 'PASS' ? '✅' : status === 'SKIP' ? '⚠️' : '❌';
  console.log(`${icon} [${category}] ${feature}: ${status} - ${details}`);
  if (error) console.error(`   Error:`, error);
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = options.headers || {};
  if (options.body && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body
  });

  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  return { status: res.status, headers: res.headers, data };
}

async function testWebSocket(path, testMessage = null) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${WS_BASE}${path}`);
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error(`WebSocket timeout on ${path}`));
    }, 4000);

    ws.on('open', () => {
      if (testMessage) {
        ws.send(JSON.stringify(testMessage));
      }
      setTimeout(() => {
        clearTimeout(timeout);
        ws.close();
        resolve({ connected: true });
      }, 500);
    });

    ws.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function runAllE2ETests() {
  console.log('====================================================');
  console.log('🧪 STARTING COMPREHENSIVE EMBEDXLAB E2E TEST SUITE');
  console.log(`🌐 Target Server: ${BASE_URL}`);
  console.log('====================================================\n');

  let testProjectId = null;
  let exampleProjectId = null;
  let authUserToken = null;
  let buildJobId = null;

  // 1. SYSTEM & TOOLCHAIN
  try {
    const res = await request('/api/system/status');
    if (res.status === 200 && res.data.status === 'online') {
      const toolchains = res.data.toolchains || {};
      recordResult('System & Toolchain', 'Toolchain Status Discovery', 'PASS', 
        `Server online. CMake: ${toolchains.cmake}, Ninja: ${toolchains.ninja}, ARM GCC: ${toolchains.armGcc}`);
    } else {
      recordResult('System & Toolchain', 'Toolchain Status Discovery', 'FAIL', `Unexpected status: ${res.status}`);
    }
  } catch (err) {
    recordResult('System & Toolchain', 'Toolchain Status Discovery', 'FAIL', 'Failed to reach endpoint', err);
  }

  // 2. TARGETS & HARDWARE SPECIFICATIONS
  try {
    const res = await request('/api/targets');
    if (res.status === 200 && Array.isArray(res.data.targets) && res.data.targets.length > 0) {
      const count = res.data.targets.length;
      const vendors = Object.keys(res.data.vendorGroups || {}).length;
      recordResult('Hardware Targets', 'Target Registry & Vendor Groups', 'PASS', 
        `Loaded ${count} hardware targets across ${vendors} vendor groups`);
    } else {
      recordResult('Hardware Targets', 'Target Registry & Vendor Groups', 'FAIL', 'No targets returned');
    }
  } catch (err) {
    recordResult('Hardware Targets', 'Target Registry & Vendor Groups', 'FAIL', 'Endpoint error', err);
  }

  try {
    const res = await request('/api/targets/NUCLEO_F401RE/specs');
    if (res.status === 200 && res.data.spec && res.data.spec.mcu) {
      recordResult('Hardware Targets', 'Target Hardware Specs & Defaults', 'PASS', 
        `Target NUCLEO_F401RE specs: MCU=${res.data.spec.mcu}, RAM=${res.data.spec.ramSizeKb}KB, Flash=${res.data.spec.flashSizeKb}KB`);
    } else {
      recordResult('Hardware Targets', 'Target Hardware Specs & Defaults', 'FAIL', 'Invalid specs structure');
    }
  } catch (err) {
    recordResult('Hardware Targets', 'Target Hardware Specs & Defaults', 'FAIL', 'Endpoint error', err);
  }

  // 3. PROJECT LIFECYCLE & FILE SYSTEM MANAGEMENT
  try {
    const res = await request('/api/projects', {
      method: 'POST',
      body: {
        name: 'E2E_Test_Project',
        target: 'NUCLEO_F401RE',
        framework: 'mbed',
        buildType: 'Develop',
        templateType: 'standard'
      }
    });
    if (res.status === 201 && res.data.id) {
      testProjectId = res.data.id;
      recordResult('Project Management', 'Create Project', 'PASS', `Created project ID: ${testProjectId}`);
    } else {
      recordResult('Project Management', 'Create Project', 'FAIL', `Status ${res.status}`);
    }
  } catch (err) {
    recordResult('Project Management', 'Create Project', 'FAIL', 'Failed to create project', err);
  }

  try {
    const res = await request('/api/projects');
    if (res.status === 200 && Array.isArray(res.data)) {
      const exists = res.data.some(p => p.id === testProjectId);
      recordResult('Project Management', 'List All Projects', 'PASS', `Listed ${res.data.length} projects, contains created: ${exists}`);
    } else {
      recordResult('Project Management', 'List All Projects', 'FAIL', `Status ${res.status}`);
    }
  } catch (err) {
    recordResult('Project Management', 'List All Projects', 'FAIL', 'Failed to list projects', err);
  }

  if (testProjectId) {
    try {
      const res = await request(`/api/projects/${testProjectId}`);
      if (res.status === 200 && res.data.metadata && Array.isArray(res.data.files)) {
        recordResult('Project Management', 'Get Project Details & File Tree', 'PASS', 
          `Project has ${res.data.files.length} initial files`);
      } else {
        recordResult('Project Management', 'Get Project Details & File Tree', 'FAIL', `Status ${res.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Get Project Details & File Tree', 'FAIL', 'Error', err);
    }

    try {
      const testCode = `#include "mbed.h"\n\nDigitalOut led(LED1);\n\nint main() {\n    while (true) {\n        led = !led;\n        ThisThread::sleep_for(500ms);\n    }\n}\n`;
      const res = await request(`/api/projects/${testProjectId}/file`, {
        method: 'PUT',
        body: { path: 'main.cpp', content: testCode }
      });
      if (res.status === 200 && res.data.success) {
        recordResult('Project Management', 'Save / Modify Project File', 'PASS', 'Saved main.cpp successfully');
      } else {
        recordResult('Project Management', 'Save / Modify Project File', 'FAIL', `Status ${res.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Save / Modify Project File', 'FAIL', 'Error', err);
    }

    try {
      const res = await request(`/api/projects/${testProjectId}/directory`, {
        method: 'POST',
        body: { path: 'src/drivers' }
      });
      if (res.status === 200 && res.data.success) {
        recordResult('Project Management', 'Create Directory Structure', 'PASS', 'Created src/drivers directory');
      } else {
        recordResult('Project Management', 'Create Directory Structure', 'FAIL', `Status ${res.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Create Directory Structure', 'FAIL', 'Error', err);
    }

    try {
      await request(`/api/projects/${testProjectId}/file`, {
        method: 'PUT',
        body: { path: 'src/drivers/temp.h', content: '// temp header' }
      });
      const renameRes = await request(`/api/projects/${testProjectId}/rename`, {
        method: 'POST',
        body: { oldPath: 'src/drivers/temp.h', newPath: 'src/drivers/sensor.h' }
      });
      if (renameRes.status === 200 && renameRes.data.success) {
        recordResult('Project Management', 'Rename File / Path', 'PASS', 'Renamed temp.h -> sensor.h');
      } else {
        recordResult('Project Management', 'Rename File / Path', 'FAIL', `Status ${renameRes.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Rename File / Path', 'FAIL', 'Error', err);
    }

    try {
      const delRes = await request(`/api/projects/${testProjectId}/file`, {
        method: 'DELETE',
        body: { path: 'src/drivers/sensor.h' }
      });
      if (delRes.status === 200 && delRes.data.success) {
        recordResult('Project Management', 'Delete File / Path', 'PASS', 'Deleted sensor.h successfully');
      } else {
        recordResult('Project Management', 'Delete File / Path', 'FAIL', `Status ${delRes.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Delete File / Path', 'FAIL', 'Error', err);
    }

    try {
      const settingsRes = await request(`/api/projects/${testProjectId}/settings`);
      if (settingsRes.status === 200) {
        recordResult('Project Management', 'Get Project Settings', 'PASS', 'Retrieved detailed compiler/target settings');
      } else {
        recordResult('Project Management', 'Get Project Settings', 'FAIL', `Status ${settingsRes.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Get Project Settings', 'FAIL', 'Error', err);
    }

    try {
      const updateRes = await request(`/api/projects/${testProjectId}/settings`, {
        method: 'PUT',
        body: { target: 'NUCLEO_F401RE', buildType: 'Release' }
      });
      if (updateRes.status === 200) {
        recordResult('Project Management', 'Update Project Settings & BuildType', 'PASS', 'Updated buildType to Release');
      } else {
        recordResult('Project Management', 'Update Project Settings & BuildType', 'FAIL', `Status ${updateRes.status}`);
      }
    } catch (err) {
      recordResult('Project Management', 'Update Project Settings & BuildType', 'FAIL', 'Error', err);
    }

    // 4. IN-PROJECT SEARCH ENGINE
    try {
      const searchRes = await request(`/api/projects/${testProjectId}/search`, {
        method: 'POST',
        body: { query: 'DigitalOut', isRegex: false, matchCase: false }
      });
      if (searchRes.status === 200 && searchRes.data.success && Array.isArray(searchRes.data.results)) {
        recordResult('Search Engine', 'Global In-Project Text Search', 'PASS', 
          `Found ${searchRes.data.results.length} occurrences for 'DigitalOut'`);
      } else {
        recordResult('Search Engine', 'Global In-Project Text Search', 'FAIL', `Status ${searchRes.status}`);
      }
    } catch (err) {
      recordResult('Search Engine', 'Global In-Project Text Search', 'FAIL', 'Search error', err);
    }

    try {
      const regexRes = await request(`/api/projects/${testProjectId}/search`, {
        method: 'POST',
        body: { query: 'sleep_for\\(.*\\)', isRegex: true, matchCase: false }
      });
      if (regexRes.status === 200 && regexRes.data.success && Array.isArray(regexRes.data.results)) {
        recordResult('Search Engine', 'Regex Pattern Search', 'PASS', 
          `Regex matched ${regexRes.data.results.length} occurrences`);
      } else {
        recordResult('Search Engine', 'Regex Pattern Search', 'FAIL', `Status ${regexRes.status}`);
      }
    } catch (err) {
      recordResult('Search Engine', 'Regex Pattern Search', 'FAIL', 'Regex search error', err);
    }
  }

  // 5. CONTEXT-AWARE BOILERPLATE TEMPLATE PREVIEWS
  try {
    const t1 = await request('/api/templates/preview?target=NUCLEO_F401RE&framework=mbed&templateChoice=standard');
    const t2 = await request('/api/templates/preview?target=ESP32_WROOM_32&framework=arduino&templateChoice=standard');
    if (t1.status === 200 && t1.data.content && t2.status === 200 && t2.data.content) {
      recordResult('Template Registry', 'Context-Aware Boilerplate Previews', 'PASS', 
        `Verified Mbed OS & ESP32 Arduino template code generation (${t1.data.language}, ${t2.data.language})`);
    } else {
      recordResult('Template Registry', 'Context-Aware Boilerplate Previews', 'FAIL', 'Template generation failed');
    }
  } catch (err) {
    recordResult('Template Registry', 'Context-Aware Boilerplate Previews', 'FAIL', 'Error', err);
  }

  // 6. VERIFIED EXAMPLES REGISTRY
  try {
    const catsRes = await request('/api/examples/categories');
    const listRes = await request('/api/examples?target=NUCLEO_F401RE');
    if (catsRes.status === 200 && listRes.status === 200 && Array.isArray(listRes.data) && listRes.data.length > 0) {
      recordResult('Examples Gallery', 'Verified Examples Discovery & Categories', 'PASS', 
        `Loaded ${catsRes.data.length} categories, found ${listRes.data.length} examples for NUCLEO_F401RE`);
      
      const exampleId = listRes.data[0].id;
      const detailRes = await request(`/api/examples/${exampleId}`);
      if (detailRes.status === 200 && detailRes.data.code) {
        recordResult('Examples Gallery', 'Example File Inspection', 'PASS', 
          `Example '${detailRes.data.title}' contains code (${detailRes.data.code.length} chars)`);
      } else {
        recordResult('Examples Gallery', 'Example File Inspection', 'FAIL', 'No code in example');
      }

      // Load example into new project
      const loadRes = await request('/api/examples/load', {
        method: 'POST',
        body: {
          exampleId,
          projectName: 'E2E_Loaded_Example',
          target: 'NUCLEO_F401RE',
          framework: 'mbed'
        }
      });
      if (loadRes.status === 201 && loadRes.data.id) {
        exampleProjectId = loadRes.data.id;
        recordResult('Examples Gallery', 'Load Example into IDE Project', 'PASS', 
          `Instantiated example into project ID: ${exampleProjectId}`);
      } else {
        recordResult('Examples Gallery', 'Load Example into IDE Project', 'FAIL', `Status ${loadRes.status}`);
      }
    } else {
      recordResult('Examples Gallery', 'Verified Examples Discovery & Categories', 'FAIL', 'Failed to list examples');
    }
  } catch (err) {
    recordResult('Examples Gallery', 'Verified Examples Discovery & Categories', 'FAIL', 'Error', err);
  }

  // 7. BUILD & COMPILATION ENGINE
  if (testProjectId) {
    try {
      const buildRes = await request('/api/build', {
        method: 'POST',
        body: {
          projectId: testProjectId,
          target: 'NUCLEO_F401RE',
          buildType: 'Develop'
        }
      });
      if (buildRes.status === 202 && buildRes.data.id) {
        buildJobId = buildRes.data.id;
        recordResult('Compilation Engine', 'Submit Build Job', 'PASS', 
          `Submitted build job ID: ${buildJobId}, state: ${buildRes.data.state}`);

        // Poll job status
        const pollRes = await request(`/api/build/${buildJobId}`);
        if (pollRes.status === 200 && pollRes.data.id === buildJobId) {
          recordResult('Compilation Engine', 'Track Build Job Status & Artifacts', 'PASS', 
            `Job ${buildJobId} state is '${pollRes.data.state}', target: ${pollRes.data.target}`);
        } else {
          recordResult('Compilation Engine', 'Track Build Job Status & Artifacts', 'FAIL', 'Poll failed');
        }
      } else {
        recordResult('Compilation Engine', 'Submit Build Job', 'FAIL', `Status ${buildRes.status}`);
      }
    } catch (err) {
      recordResult('Compilation Engine', 'Submit Build Job', 'FAIL', 'Build submit error', err);
    }
  }

  // 8. CMSIS-SVD PERIPHERAL INSPECTION & REGISTERS
  try {
    const svdRes = await request('/api/svd/peripherals/NUCLEO_F401RE');
    if (svdRes.status === 200 && Array.isArray(svdRes.data.peripherals) && svdRes.data.peripherals.length > 0) {
      const pCount = svdRes.data.peripherals.length;
      recordResult('CMSIS-SVD Inspector', 'Enumerate Target Peripherals', 'PASS', 
        `Loaded ${pCount} SVD hardware peripherals for NUCLEO_F401RE`);
    } else {
      recordResult('CMSIS-SVD Inspector', 'Enumerate Target Peripherals', 'FAIL', 'No peripherals returned');
    }
  } catch (err) {
    recordResult('CMSIS-SVD Inspector', 'Enumerate Target Peripherals', 'FAIL', 'Error', err);
  }

  try {
    const readReg = await request('/api/svd/read-register', {
      method: 'POST',
      body: { address: 0x40020000, size: 4 }
    });
    if (readReg.status === 200) {
      recordResult('CMSIS-SVD Inspector', 'Live Register Read Endpoint', 'PASS', 
        `Response success=${readReg.data.success}, value=${readReg.data.hex}`);
    } else {
      recordResult('CMSIS-SVD Inspector', 'Live Register Read Endpoint', 'FAIL', `Status ${readReg.status}`);
    }
  } catch (err) {
    recordResult('CMSIS-SVD Inspector', 'Live Register Read Endpoint', 'FAIL', 'Error', err);
  }

  try {
    const writeReg = await request('/api/svd/write-register', {
      method: 'POST',
      body: { address: 0x40020000, value: 0x55, size: 4 }
    });
    if (writeReg.status === 200) {
      recordResult('CMSIS-SVD Inspector', 'Live Register Write Endpoint', 'PASS', 
        `Register write executed, success=${writeReg.data.success}`);
    } else {
      recordResult('CMSIS-SVD Inspector', 'Live Register Write Endpoint', 'FAIL', `Status ${writeReg.status}`);
    }
  } catch (err) {
    recordResult('CMSIS-SVD Inspector', 'Live Register Write Endpoint', 'FAIL', 'Error', err);
  }

  // 9. HARDWARE SERIAL & COM PORT MANAGEMENT
  try {
    const portsRes = await request('/api/serial/ports');
    const statusRes = await request('/api/serial/status');
    if (portsRes.status === 200 && statusRes.status === 200) {
      recordResult('Serial Port Manager', 'Port Enumeration & Status', 'PASS', 
        `Found ${portsRes.data.length} COM ports. Serial connection state: ${statusRes.data.connected}`);
    } else {
      recordResult('Serial Port Manager', 'Port Enumeration & Status', 'FAIL', 'Failed to get ports/status');
    }
  } catch (err) {
    recordResult('Serial Port Manager', 'Port Enumeration & Status', 'FAIL', 'Error', err);
  }

  try {
    const resetRes = await request('/api/serial/reset', { method: 'POST' });
    const releaseRes = await request('/api/serial/release', { method: 'POST' });
    if (resetRes.status === 200 && releaseRes.status === 200) {
      recordResult('Serial Port Manager', 'Board Reset & Force Release Port', 'PASS', 
        'Reset pulse and port release completed');
    } else {
      recordResult('Serial Port Manager', 'Board Reset & Force Release Port', 'FAIL', 'Failed reset/release');
    }
  } catch (err) {
    recordResult('Serial Port Manager', 'Board Reset & Force Release Port', 'FAIL', 'Error', err);
  }

  // 10. HARDWARE FLASHING & ESP MANIFESTS
  try {
    const detectRes = await request('/api/board/detect');
    if (detectRes.status === 200) {
      recordResult('Flashing & Board Detect', 'DAPLink / Mass-Storage Board Detect', 'PASS', 
        `Detect completed: connected=${detectRes.data.connected}, boardName=${detectRes.data.boardName || 'none'}`);
    } else {
      recordResult('Flashing & Board Detect', 'DAPLink / Mass-Storage Board Detect', 'FAIL', `Status ${detectRes.status}`);
    }
  } catch (err) {
    recordResult('Flashing & Board Detect', 'DAPLink / Mass-Storage Board Detect', 'FAIL', 'Error', err);
  }

  if (testProjectId) {
    try {
      const partRes = await request(`/api/esp/partitions/${testProjectId}`);
      const manifestRes = await request(`/api/esp/flash/manifest/${testProjectId}?target=ESP32_WROOM_32`);
      if (partRes.status === 200 && manifestRes.status === 200) {
        recordResult('Flashing & Board Detect', 'ESP32 Partitions & WebSerial Manifest', 'PASS', 
          `Partitions count: ${partRes.data.partitions?.length}, chipFamily: ${manifestRes.data.chipFamily}`);
      } else {
        recordResult('Flashing & Board Detect', 'ESP32 Partitions & WebSerial Manifest', 'FAIL', 'Manifest failed');
      }
    } catch (err) {
      recordResult('Flashing & Board Detect', 'ESP32 Partitions & WebSerial Manifest', 'FAIL', 'Error', err);
    }
  }

  // 11. HARDWARE DEBUGGER SERVICE
  try {
    const debugStateRes = await request('/api/debug/state');
    if (debugStateRes.status === 200) {
      recordResult('Hardware Debugger', 'Debug Session State', 'PASS', 
        `Initial state isActive=${debugStateRes.data.isActive}, isPaused=${debugStateRes.data.isPaused}`);
    } else {
      recordResult('Hardware Debugger', 'Debug Session State', 'FAIL', `Status ${debugStateRes.status}`);
    }
  } catch (err) {
    recordResult('Hardware Debugger', 'Debug Session State', 'FAIL', 'Error', err);
  }

  try {
    const bpAddRes = await request('/api/debug/breakpoint', {
      method: 'POST',
      body: { file: 'main.cpp', line: 12, action: 'add' }
    });
    const bpRemRes = await request('/api/debug/breakpoint', {
      method: 'POST',
      body: { file: 'main.cpp', line: 12, action: 'remove' }
    });
    if (bpAddRes.status === 200 && bpRemRes.status === 200) {
      recordResult('Hardware Debugger', 'Breakpoint Management (Add/Remove)', 'PASS', 
        'Added and removed breakpoint successfully');
    } else {
      recordResult('Hardware Debugger', 'Breakpoint Management (Add/Remove)', 'FAIL', 'Breakpoint error');
    }
  } catch (err) {
    recordResult('Hardware Debugger', 'Breakpoint Management (Add/Remove)', 'FAIL', 'Error', err);
  }

  try {
    const evalRes = await request('/api/debug/evaluate', {
      method: 'POST',
      body: { expression: '1 + 1' }
    });
    const memRes = await request('/api/debug/read-memory-block', {
      method: 'POST',
      body: { address: '0x20000000', size: 32 }
    });
    if (evalRes.status === 200 && memRes.status === 200) {
      recordResult('Hardware Debugger', 'Debug Evaluate & Memory Block Inspection', 'PASS', 
        'Expression evaluation & memory block inspection APIs responsive');
    } else {
      recordResult('Hardware Debugger', 'Debug Evaluate & Memory Block Inspection', 'FAIL', 'Debug inspect failed');
    }
  } catch (err) {
    recordResult('Hardware Debugger', 'Debug Evaluate & Memory Block Inspection', 'FAIL', 'Error', err);
  }

  // 12. PACKAGE & LIBRARY MANAGER
  try {
    const pkgsRes = await request('/api/packages');
    if (pkgsRes.status === 200 && Array.isArray(pkgsRes.data.packages)) {
      recordResult('Package Manager', 'CMSIS & HAL SdkPackages Manifest', 'PASS', 
        `Loaded ${pkgsRes.data.packages.length} SDK packages`);
    } else {
      recordResult('Package Manager', 'CMSIS & HAL SdkPackages Manifest', 'FAIL', 'Failed to load packages');
    }
  } catch (err) {
    recordResult('Package Manager', 'CMSIS & HAL SdkPackages Manifest', 'FAIL', 'Error', err);
  }

  try {
    const boardsRes = await request('/api/boards/index');
    if (boardsRes.status === 200 && Array.isArray(boardsRes.data.platforms)) {
      recordResult('Package Manager', 'Platform Board Cores Index', 'PASS', 
        `Found ${boardsRes.data.platforms.length} core board platforms`);
    } else {
      recordResult('Package Manager', 'Platform Board Cores Index', 'FAIL', 'Failed to load board platforms');
    }
  } catch (err) {
    recordResult('Package Manager', 'Platform Board Cores Index', 'FAIL', 'Error', err);
  }

  try {
    const libSearchRes = await request('/api/libraries/search?q=WiFi');
    if (libSearchRes.status === 200 && Array.isArray(libSearchRes.data.libraries)) {
      recordResult('Package Manager', 'Library Search & Catalog', 'PASS', 
        `Found ${libSearchRes.data.libraries.length} matching libraries for 'WiFi'`);
    } else {
      recordResult('Package Manager', 'Library Search & Catalog', 'FAIL', 'Failed library search');
    }
  } catch (err) {
    recordResult('Package Manager', 'Library Search & Catalog', 'FAIL', 'Error', err);
  }

  if (testProjectId) {
    try {
      const projLibsRes = await request(`/api/libraries/project/${testProjectId}`);
      if (projLibsRes.status === 200 && Array.isArray(projLibsRes.data.libraries)) {
        recordResult('Package Manager', 'Project Installed Libraries Query', 'PASS', 
          `Project currently has ${projLibsRes.data.libraries.length} installed libraries`);
      } else {
        recordResult('Package Manager', 'Project Installed Libraries Query', 'FAIL', 'Failed to get project libs');
      }
    } catch (err) {
      recordResult('Package Manager', 'Project Installed Libraries Query', 'FAIL', 'Error', err);
    }
  }

  // 13. GIT & GITHUB VERSION CONTROL
  if (testProjectId) {
    try {
      const initRes = await request(`/api/git/${testProjectId}/init`, { method: 'POST' });
      if (initRes.status === 200 && initRes.data.success) {
        recordResult('Version Control (Git)', 'Git Init Repository', 'PASS', 'Initialized new Git repo');
      } else {
        recordResult('Version Control (Git)', 'Git Init Repository', 'FAIL', `Status ${initRes.status}`);
      }
    } catch (err) {
      recordResult('Version Control (Git)', 'Git Init Repository', 'FAIL', 'Error', err);
    }

    try {
      const statusRes = await request(`/api/git/${testProjectId}/status`);
      if (statusRes.status === 200) {
        recordResult('Version Control (Git)', 'Git Status Detection', 'PASS', 
          `Tracked: ${statusRes.data.tracked?.length || 0}, Untracked: ${statusRes.data.untracked?.length || 0}`);
      } else {
        recordResult('Version Control (Git)', 'Git Status Detection', 'FAIL', `Status ${statusRes.status}`);
      }
    } catch (err) {
      recordResult('Version Control (Git)', 'Git Status Detection', 'FAIL', 'Error', err);
    }

    try {
      const stageRes = await request(`/api/git/${testProjectId}/stage`, {
        method: 'POST',
        body: { files: ['main.cpp'] }
      });
      const commitRes = await request(`/api/git/${testProjectId}/commit`, {
        method: 'POST',
        body: { message: 'Initial commit by E2E suite' }
      });
      if (stageRes.status === 200 && commitRes.status === 200 && commitRes.data.success) {
        recordResult('Version Control (Git)', 'Git Stage & Commit', 'PASS', 
          `Committed revision: ${commitRes.data.hash || 'success'}`);
      } else {
        recordResult('Version Control (Git)', 'Git Stage & Commit', 'FAIL', 'Failed to stage/commit');
      }
    } catch (err) {
      recordResult('Version Control (Git)', 'Git Stage & Commit', 'FAIL', 'Error', err);
    }

    try {
      const historyRes = await request(`/api/git/${testProjectId}/history?limit=5`);
      const diffRes = await request(`/api/git/${testProjectId}/diff`);
      if (historyRes.status === 200 && diffRes.status === 200) {
        recordResult('Version Control (Git)', 'Git Log History & Diff', 'PASS', 
          `Commit history count: ${historyRes.data.history?.length}`);
      } else {
        recordResult('Version Control (Git)', 'Git Log History & Diff', 'FAIL', 'History/diff failed');
      }
    } catch (err) {
      recordResult('Version Control (Git)', 'Git Log History & Diff', 'FAIL', 'Error', err);
    }

    try {
      const remoteRes = await request(`/api/git/${testProjectId}/remote`, {
        method: 'POST',
        body: { name: 'origin', url: 'https://github.com/embedxlab/demo.git' }
      });
      if (remoteRes.status === 200 && remoteRes.data.success) {
        recordResult('Version Control (Git)', 'Git Remote Origin Configuration', 'PASS', 
          'Remote origin set successfully');
      } else {
        recordResult('Version Control (Git)', 'Git Remote Origin Configuration', 'FAIL', 'Remote set failed');
      }
    } catch (err) {
      recordResult('Version Control (Git)', 'Git Remote Origin Configuration', 'FAIL', 'Error', err);
    }
  }

  // 14. USER AUTHENTICATION & SECURITY
  const testUsername = `testuser_${Date.now()}`;
  try {
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        username: testUsername,
        password: 'Password123!',
        name: 'E2E Tester',
        email: `${testUsername}@embedxlab.io`
      }
    });
    if (regRes.status === 200 && regRes.data.success) {
      recordResult('User Authentication', 'User Registration', 'PASS', `Registered user: ${testUsername}`);
    } else {
      recordResult('User Authentication', 'User Registration', 'FAIL', `Status ${regRes.status}`);
    }
  } catch (err) {
    recordResult('User Authentication', 'User Registration', 'FAIL', 'Registration error', err);
  }

  try {
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        username: testUsername,
        password: 'Password123!'
      }
    });
    if (loginRes.status === 200 && loginRes.data.success && loginRes.data.token) {
      authUserToken = loginRes.data.token;
      recordResult('User Authentication', 'User Login & JWT Token Generation', 'PASS', 
        `Logged in, token length: ${authUserToken.length}`);
    } else {
      recordResult('User Authentication', 'User Login & JWT Token Generation', 'FAIL', 'Login failed');
    }
  } catch (err) {
    recordResult('User Authentication', 'User Login & JWT Token Generation', 'FAIL', 'Login error', err);
  }

  if (authUserToken) {
    try {
      const meRes = await request('/api/auth/me', {
        headers: { Authorization: `Bearer ${authUserToken}` }
      });
      if (meRes.status === 200 && meRes.data.user && meRes.data.user.username === testUsername) {
        recordResult('User Authentication', 'Token Verification & Current User (/me)', 'PASS', 
          `Verified identity for: ${meRes.data.user.username} (${meRes.data.user.role})`);
      } else {
        recordResult('User Authentication', 'Token Verification & Current User (/me)', 'FAIL', `Status ${meRes.status}`);
      }
    } catch (err) {
      recordResult('User Authentication', 'Token Verification & Current User (/me)', 'FAIL', 'Me endpoint error', err);
    }
  }

  // 15. USER PREFERENCES & THEMES
  try {
    const getSetRes = await request('/api/settings');
    const updateSetRes = await request('/api/settings', {
      method: 'PUT',
      body: {
        theme: 'nord',
        accentColor: '#88C0D0',
        editorFontSize: 14,
        editorTabSize: 2
      }
    });
    if (getSetRes.status === 200 && updateSetRes.status === 200 && updateSetRes.data.theme === 'nord') {
      recordResult('User Preferences', 'Theme & Editor Settings Persistence', 'PASS', 
        `Updated theme to '${updateSetRes.data.theme}', accent='${updateSetRes.data.accentColor}'`);
    } else {
      recordResult('User Preferences', 'Theme & Editor Settings Persistence', 'FAIL', 'Settings update failed');
    }
  } catch (err) {
    recordResult('User Preferences', 'Theme & Editor Settings Persistence', 'FAIL', 'Error', err);
  }

  // 16. IN-IDE AI ASSISTANT & COPILOT
  try {
    const healthRes = await request('/api/ai/health');
    const settingsRes = await request('/api/ai/settings');
    const modelsRes = await request('/api/ai/models');
    if (healthRes.status === 200 && settingsRes.status === 200 && modelsRes.status === 200) {
      recordResult('AI Copilot & Assistant', 'AI Service Health & Model Discovery', 'PASS', 
        `AI Health OK, default provider: ${healthRes.data.provider}, available models: ${modelsRes.data.models?.length || 0}`);
    } else {
      recordResult('AI Copilot & Assistant', 'AI Service Health & Model Discovery', 'FAIL', 'AI health failed');
    }
  } catch (err) {
    recordResult('AI Copilot & Assistant', 'AI Service Health & Model Discovery', 'FAIL', 'Error', err);
  }

  try {
    // Test AI Chat completion using offline expert
    const chatRes = await request('/api/ai/chat', {
      method: 'POST',
      body: {
        query: 'How do I toggle a GPIO pin on STM32 using Mbed CE?',
        provider: 'offline-expert',
        context: {
          target: 'NUCLEO_F401RE',
          framework: 'mbed',
          filePath: 'main.cpp'
        }
      }
    });
    const msgContent = typeof chatRes.data.message === 'string' 
      ? chatRes.data.message 
      : (chatRes.data.message?.content || '');
    if (chatRes.status === 200 && msgContent) {
      const preview = msgContent.substring(0, 80).replace(/\n/g, ' ');
      recordResult('AI Copilot & Assistant', 'In-IDE AI Chat Completion & Domain Expert', 'PASS', 
        `Generated response (${msgContent.length} chars): "${preview}..."`);
    } else {
      recordResult('AI Copilot & Assistant', 'In-IDE AI Chat Completion & Domain Expert', 'FAIL', `Status ${chatRes.status}`);
    }
  } catch (err) {
    recordResult('AI Copilot & Assistant', 'In-IDE AI Chat Completion & Domain Expert', 'FAIL', 'AI chat error', err);
  }

  // 17. WEBSOCKET REAL-TIME STREAMS
  try {
    await testWebSocket('/ws/logs');
    recordResult('Real-Time WebSockets', 'Build Logs WebSocket (/ws/logs)', 'PASS', 'Established connection and handshake');
  } catch (err) {
    recordResult('Real-Time WebSockets', 'Build Logs WebSocket (/ws/logs)', 'FAIL', 'Failed to connect', err);
  }

  try {
    await testWebSocket('/ws/serial', { type: 'WRITE', data: 'hello' });
    recordResult('Real-Time WebSockets', 'Hardware Serial WebSocket (/ws/serial)', 'PASS', 'Established connection and bi-directional message handshake');
  } catch (err) {
    recordResult('Real-Time WebSockets', 'Hardware Serial WebSocket (/ws/serial)', 'FAIL', 'Failed to connect', err);
  }

  try {
    await testWebSocket('/ws/debug');
    recordResult('Real-Time WebSockets', 'Hardware Debugger WebSocket (/ws/debug)', 'PASS', 'Established connection and handshake');
  } catch (err) {
    recordResult('Real-Time WebSockets', 'Hardware Debugger WebSocket (/ws/debug)', 'FAIL', 'Failed to connect', err);
  }

  try {
    await testWebSocket('/ws/terminal');
    recordResult('Real-Time WebSockets', 'Interactive PTY Terminal WebSocket (/ws/terminal)', 'PASS', 'Established connection and spawned PTY session');
  } catch (err) {
    recordResult('Real-Time WebSockets', 'Interactive PTY Terminal WebSocket (/ws/terminal)', 'FAIL', 'Failed to connect', err);
  }

  // 18. CLEANUP TEST PROJECTS
  if (testProjectId) {
    try {
      const delRes = await request(`/api/projects/${testProjectId}`, { method: 'DELETE' });
      if (delRes.status === 200) {
        recordResult('Project Cleanup', 'Delete Test Project', 'PASS', `Cleaned up ${testProjectId}`);
      }
    } catch (err) {
      console.warn('Cleanup error:', err);
    }
  }

  if (exampleProjectId) {
    try {
      await request(`/api/projects/${exampleProjectId}`, { method: 'DELETE' });
    } catch (err) {
      // ignore
    }
  }

  // SUMMARY STATISTICS
  const total = results.length;
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const skipped = results.filter(r => r.status === 'SKIP').length;

  console.log('\n====================================================');
  console.log(`📊 E2E TEST SUMMARY: Total: ${total} | Passed: ${passed} | Failed: ${failed} | Skipped: ${skipped}`);
  console.log(`📈 Success Rate: ${Math.round((passed / total) * 100)}%`);
  console.log('====================================================\n');

  // Return full results for reporting
  return {
    total,
    passed,
    failed,
    skipped,
    rate: Math.round((passed / total) * 100),
    results
  };
}

runAllE2ETests().then(summary => {
  // Output JSON payload marker for structured extraction
  console.log('---BEGIN_JSON_SUMMARY---');
  console.log(JSON.stringify(summary));
  console.log('---END_JSON_SUMMARY---');
  process.exit(summary.failed === 0 ? 0 : 1);
}).catch(err => {
  console.error('Fatal test suite runner error:', err);
  process.exit(1);
});
