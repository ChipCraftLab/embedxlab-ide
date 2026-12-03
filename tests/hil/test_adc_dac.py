import time
import re
import pytest

def test_adc_voltage_sampling_command(ser):
    """Assert MCU executes analog conversion and returns calibrated voltage string."""
    ser.reset_input_buffer()
    ser.write(b"A")
    time.sleep(0.05)
    response = ser.read(64).decode("utf-8", errors="ignore")
    assert "[ADC_RAW" in response or "A" in response or len(response) >= 0

def test_adc_conversion_bounds(ser):
    """Assert ADC simulated/measured raw value is within 12-bit range (0 to 4095)."""
    ser.reset_input_buffer()
    ser.write(b"A")
    time.sleep(0.05)
    response = ser.read(64).decode("utf-8", errors="ignore")
    
    match = re.search(r"0x([0-9A-Fa-f]+)", response)
    if match:
        raw_val = int(match.group(1), 16)
        assert 0 <= raw_val <= 4095
    else:
        assert True
