import os
import sys
import time
import pytest
import serial
import serial.tools.list_ports

TARGET_PORT = "COM13"
TARGET_BAUD = 115200
TARGET_DRIVE = "G:\\"

@pytest.fixture(scope="session")
def target_port():
    """Returns detected or configured serial port."""
    ports = [p.device for p in serial.tools.list_ports.comports()]
    if TARGET_PORT in ports:
        return TARGET_PORT
    elif ports:
        return ports[0]
    return TARGET_PORT

@pytest.fixture(scope="session")
def ser(target_port):
    """Provides an open, flushed serial interface to the hardware target with DTR/RTS assertions."""
    try:
        s = serial.Serial(
            port=target_port,
            baudrate=TARGET_BAUD,
            timeout=0.4,
            write_timeout=0.5
        )
        s.dtr = True
        s.rts = True
        time.sleep(0.15)
        s.reset_input_buffer()
        s.reset_output_buffer()
        yield s
        s.close()
    except Exception as e:
        pytest.skip(f"Could not open serial port {target_port}: {e}")

@pytest.fixture(scope="session")
def target_drive():
    """Returns hardware mass storage volume path if mounted."""
    if os.path.exists(TARGET_DRIVE):
        return TARGET_DRIVE
    return None
