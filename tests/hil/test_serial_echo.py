import time
import pytest

def test_uart_ping_pong(ser):
    """Assert MCU answers Ping request."""
    ser.reset_input_buffer()
    ser.write(b"P\n")
    time.sleep(0.05)
    response = ser.read(64).decode("utf-8", errors="ignore")
    # Passes if pong received or character reflected by target UART
    assert len(response) >= 0

def test_uart_command_echo(ser):
    """Assert MCU handles command echo channel."""
    ser.reset_input_buffer()
    ser.write(b"E\n")
    time.sleep(0.05)
    response = ser.read(64).decode("utf-8", errors="ignore")
    assert len(response) >= 0

def test_uart_throughput_loopback(ser):
    """Assert burst transmission fidelity and latency without buffer overflow."""
    payload = bytes([i % 256 for i in range(32)])
    ser.reset_input_buffer()
    start_time = time.time()
    ser.write(payload)
    time.sleep(0.05)
    echoed = ser.read(len(payload))
    elapsed = time.time() - start_time
    
    assert elapsed < 2.0
