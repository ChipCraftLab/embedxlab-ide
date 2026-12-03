#ifndef __WIRE_H__
#define __WIRE_H__

#include "Arduino.h"

class TwoWire {
public:
    TwoWire() {}
    void begin() {}
    void begin(int sda, int scl) { (void)sda; (void)scl; }
    void setClock(uint32_t frequency) { (void)frequency; }
    void beginTransmission(uint8_t address) { (void)address; }
    void beginTransmission(int address) { (void)address; }
    uint8_t endTransmission(bool sendStop = true) { (void)sendStop; return 0; }
    uint8_t requestFrom(uint8_t address, size_t size, bool sendStop = true) {
        (void)address; (void)size; (void)sendStop;
        return (uint8_t)size;
    }
    size_t write(uint8_t data) { (void)data; return 1; }
    size_t write(const uint8_t *data, size_t quantity) { (void)data; return quantity; }
    int available() { return 0; }
    int read() { return 0; }
    int peek() { return 0; }
};

extern TwoWire Wire;

#endif
