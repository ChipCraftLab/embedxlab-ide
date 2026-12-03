import { TerminalService } from './src/services/TerminalService';

async function runTest() {
  console.log("Starting TerminalService test...");
  const terminal = new TerminalService();
  
  let output = "";
  terminal.on('data', (data) => {
    output += data;
    console.log(`[RCV] ${JSON.stringify(data)}`);
  });

  terminal.start(80, 24);
  
  // Wait for initial prompt
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  if (output.length === 0) {
    console.error("❌ FAIL: No initial prompt received. This indicates a buffering issue because stdout is not a TTY.");
  } else {
    console.log("✅ PASS: Initial prompt received:", JSON.stringify(output));
  }

  // Clear output and test simple echo command
  output = "";
  console.log("Sending 'echo Hello' command...");
  terminal.write("echo Hello\r\n");

  await new Promise(resolve => setTimeout(resolve, 2000));

  if (!output.includes("Hello")) {
    console.error("❌ FAIL: Did not receive 'Hello' in response. Shell may be buffered or unresponsive.");
  } else {
    console.log("✅ PASS: Received 'Hello' in response.");
  }

  console.log("Sending 'Get-Location' command...");
  output = "";
  terminal.write("Get-Location\r\n");

  await new Promise(resolve => setTimeout(resolve, 2000));
  if (output.length === 0) {
    console.error("❌ FAIL: No output received for Get-Location.");
  } else {
    console.log("✅ PASS: Get-Location returned:", JSON.stringify(output));
  }
  
  terminal.kill();
  console.log("Test finished.");
  process.exit(0);
}

runTest();
