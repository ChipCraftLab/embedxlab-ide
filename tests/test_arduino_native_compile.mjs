import { mbedBuilder } from '../backend/src/services/mbedBuilder.js';
import { projectManager } from '../backend/src/services/projectManager.js';
import fs from 'fs-extra';
import path from 'path';

async function run() {
  console.log('=== Testing Native Arduino Compilation ===');
  
  const status = mbedBuilder.detectToolchains();
  console.log('Detected Toolchains:', status);

  // 1. Create a temporary Arduino Uno project
  console.log('\nCreating Arduino Uno test project...');
  const project = await projectManager.createProject(
    'Test_Arduino_Uno_Blink',
    'ARDUINO_UNO',
    'Release',
    'arduino',
    'standard'
  );
  console.log(`Created Project: ID=${project.id}, target=${project.target}`);

  // Write a real Arduino sketch to main.cpp
  const sketch = `
#include <Arduino.h>

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("EmbedXLab Native Arduino Engine Initialized");
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(250);
  digitalWrite(LED_BUILTIN, LOW);
  delay(250);
}
`;
  await projectManager.saveFile(project.id, 'main.cpp', sketch);

  // 2. Compile project
  const projectDir = projectManager.getProjectPath(project.id);
  console.log(`Compiling project in: ${projectDir}`);

  const result = await mbedBuilder.compileProject(
    project.id,
    projectDir,
    project.target,
    'Release',
    'arduino',
    (chunk) => process.stdout.write(chunk)
  );

  console.log('\n=== Compilation Result ===');
  console.log('Success:', result.success);
  console.log('Exit Code:', result.exitCode);
  console.log('Artifacts:', result.artifacts);

  // 3. Clean up
  await projectManager.deleteProject(project.id);
  console.log(`Cleaned up temporary project ${project.id}`);

  if (!result.success) {
    console.error('FAIL: Arduino compilation failed');
    process.exit(1);
  } else {
    console.log('PASS: Native Arduino compilation verified successfully!');
  }
}

run().catch((err) => {
  console.error('Execution error:', err);
  process.exit(1);
});
