async function testArduinoBuild() {
  console.log('1. Creating Arduino Uno Project via API...');
  const createRes = await fetch('http://localhost:3001/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'API_Arduino_Test',
      target: 'ARDUINO_UNO',
      buildType: 'Release',
      framework: 'arduino'
    })
  });

  const project = await createRes.json();
  console.log('Project created:', project.id, project.target);

  console.log('2. Writing Arduino Sketch...');
  const sketch = `
#include <Arduino.h>

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(100);
  digitalWrite(LED_BUILTIN, LOW);
  delay(100);
}
`;
  await fetch(`http://localhost:3001/api/projects/${project.id}/file`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: 'main.cpp', content: sketch })
  });

  console.log('3. Triggering Build...');
  const buildRes = await fetch('http://localhost:3001/api/build', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: project.id })
  });
  const job = await buildRes.json();
  console.log('Build job submitted:', job.id, 'status:', job.status);

  console.log('4. Polling build completion...');
  let completedJob = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const pollRes = await fetch(`http://localhost:3001/api/build/${job.id}`);
    const data = await pollRes.json();
    if (data.status === 'successful' || data.status === 'failed') {
      completedJob = data;
      break;
    }
  }

  console.log('\n--- Build Result ---');
  console.log('Final Status:', completedJob?.status);
  console.log('Exit Code:', completedJob?.exitCode);
  console.log('Artifacts:', completedJob?.artifacts);
  console.log('Error Summary:', completedJob?.errorSummary);
  console.log('\nLog snippet:\n', completedJob?.outputLog?.slice(0, 500));

  // Clean up
  await fetch(`http://localhost:3001/api/projects/${project.id}`, { method: 'DELETE' });
  console.log('Cleaned up project.');

  if (completedJob?.status !== 'successful') {
    throw new Error('Arduino build did not succeed');
  }
}

testArduinoBuild()
  .then(() => console.log('\n[SUCCESS] Native Arduino Build Verified Over API!'))
  .catch((err) => {
    console.error('\n[FAILURE]:', err);
    process.exit(1);
  });
