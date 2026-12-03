const BASE_URL = 'http://localhost:3001';

async function run() {
  console.log('Testing STM32 ARM GCC / Mbed CE Regression...');

  // 1. SuperAdmin Login
  let loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'adminpassword' })
  });
  let auth = await loginRes.json();
  if (!auth.token) {
    loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    auth = await loginRes.json();
  }
  const token = auth.token;
  if (!token) throw new Error(`Superadmin login failed: ${JSON.stringify(auth)}`);

  // 2. Create STM32 project
  const createRes = await fetch(`${BASE_URL}/api/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: 'Regression_STM32_Blink',
      target: 'NUCLEO_F401RE',
      buildType: 'Develop',
      framework: 'mbed',
      templateType: 'standard'
    })
  });
  const project = await createRes.json();
  console.log('Created project:', project.id, project.target);

  // 3. Build project
  const buildRes = await fetch(`${BASE_URL}/api/build`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ projectId: project.id })
  });
  const job = await buildRes.json();
  console.log('Build submitted:', job.id);

  let finishedJob = null;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const poll = await fetch(`${BASE_URL}/api/build/${job.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await poll.json();
    if (data.status === 'successful' || data.status === 'failed') {
      finishedJob = data;
      break;
    }
  }

  console.log('Status:', finishedJob?.status);
  console.log('ExitCode:', finishedJob?.exitCode);
  console.log('Artifacts:', finishedJob?.artifacts);

  // Clean up
  await fetch(`${BASE_URL}/api/projects/${project.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (finishedJob?.status !== 'successful') {
    console.error('STM32 Regression build failed:', finishedJob?.errorSummary);
    process.exit(1);
  } else {
    console.log('[SUCCESS] ARM Cortex-M / Mbed CE native compilation verified!');
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
