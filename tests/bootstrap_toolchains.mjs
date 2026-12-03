import { toolchainManager } from '../backend/src/services/ToolchainManager.js';

console.log('=== Starting Native Toolchain Bootstrap ===');

try {
  let existing = toolchainManager.findArduinoCli();
  if (!existing) {
    console.log('Arduino CLI not found locally. Installing native binary...');
    existing = await toolchainManager.downloadAndInstallArduinoCli((msg) => console.log('  ' + msg));
  } else {
    console.log('Arduino CLI already found at:', existing);
  }

  console.log('\nVerifying toolchain status...');
  const status = await toolchainManager.getComprehensiveStatus();
  console.log(JSON.stringify(status, null, 2));

  console.log('\nEnsuring arduino:avr core is installed for AVR / Uno / Mega / Nano boards...');
  const hasAvr = status.installedCores.some(c => c.id.includes('avr'));
  if (!hasAvr) {
    console.log('Installing arduino:avr core...');
    const installed = await toolchainManager.installCore('arduino:avr', (chunk) => process.stdout.write(chunk));
    console.log('arduino:avr install result:', installed);
  } else {
    console.log('arduino:avr core is already installed.');
  }

  console.log('\n=== Native Toolchain Setup Complete ===');
} catch (err) {
  console.error('Bootstrap failed:', err);
  process.exit(1);
}
