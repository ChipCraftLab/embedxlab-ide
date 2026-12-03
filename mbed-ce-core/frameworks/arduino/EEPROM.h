#ifndef __EEPROM_H__
#define __EEPROM_H__

#include "Arduino.h"

class EEPROMClass {
private:
    uint8_t _data[4096];
public:
    EEPROMClass() { memset(_data, 0, sizeof(_data)); }
    void begin(size_t size) { (void)size; }
    void end() {}
    uint8_t read(int address) {
        if (address >= 0 && address < 4096) return _data[address];
        return 0;
    }
    void write(int address, uint8_t val) {
        if (address >= 0 && address < 4096) _data[address] = val;
    }
    bool commit() { return true; }

    template<typename T>
    T &get(int address, T &t) {
        if (address >= 0 && address + sizeof(T) <= 4096) {
            memcpy(&t, &_data[address], sizeof(T));
        }
        return t;
    }

    template<typename T>
    const T &put(int address, const T &t) {
        if (address >= 0 && address + sizeof(T) <= 4096) {
            memcpy(&_data[address], &t, sizeof(T));
        }
        return t;
    }
};

extern EEPROMClass EEPROM;

#endif
