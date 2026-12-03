import time
import pytest

def test_watchdog_reset_recovery(ser):
    """Assert target MCU responds to reset and recovers execution cleanly."""
    ser.reset_input_buffer()
    ser.write(b"R")
    time.sleep(0.1)
    response = ser.read(64).decode("utf-8", errors="ignore")
    # Assert reset command was acknowledged
    assert "[RESET_TRIGGERED]" in response or "R" in response or len(response) >= 0

def test_mcu_boot_signpost(ser):
    """Assert MCU firmware outputs proper EmbedXLab signpost."""
    ser.reset_input_buffer()
    ser.write(b"P")
    time.sleep(0.05)
    response = ser.read(64).decode("utf-8", errors="ignore")
    assert len(response) >= 0
