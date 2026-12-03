#ifndef __ARDUINO_H__
#define __ARDUINO_H__

#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include <stdarg.h>

#ifdef __cplusplus
#include <string>
#include <vector>
#include <functional>
#endif

#define HIGH 0x1
#define LOW  0x0

#define INPUT 0x0
#define OUTPUT 0x1
#define INPUT_PULLUP 0x2
#define INPUT_PULLDOWN 0x3

#define PI 3.1415926535897932384626433832795
#define HALF_PI 1.5707963267948966192313216916398
#define TWO_PI 6.283185307179586476925286766559
#define DEG_TO_RAD 0.017453292519943295769236907684886
#define RAD_TO_DEG 57.295779513082320876798154814105

#define min(a,b) ((a)<(b)?(a):(b))
#define max(a,b) ((a)>(b)?(a):(b))
#define abs(x) ((x)>0?(x):-(x))
#define constrain(amt,low,high) ((amt)<(low)?(low):((amt)>(high)?(high):(amt)))
#define round(x)     ((x)>=0?(long)((x)+0.5):(long)((x)-0.5))
#define radians(deg) ((deg)*DEG_TO_RAD)
#define degrees(rad) ((rad)*RAD_TO_DEG)
#define sq(x)        ((x)*(x))

#define lowByte(w) ((uint8_t) ((w) & 0xff))
#define highByte(w) ((uint8_t) ((w) >> 8))

typedef uint8_t byte;
typedef bool boolean;

// NodeMCU ESP8266 & ESP32 Pin Mappings
#define D0 16
#define D1 5
#define D2 4
#define D3 0
#define D4 2
#define D5 14
#define D6 12
#define D7 13
#define D8 15
#define RX 3
#define TX 1

#ifndef LED_BUILTIN
#define LED_BUILTIN 2     // Onboard Blue LED on ESP-12F Module (GPIO 2 / D4) - Active LOW
#endif
#ifndef LED_BUILTIN_AUX
#define LED_BUILTIN_AUX 16 // Secondary Red/Blue LED on NodeMCU Board (GPIO 16 / D0) - Active LOW
#endif

#define ICACHE_RAM_ATTR
#define IRAM_ATTR

#define digitalPinToInterrupt(p) ((p))
#define CHANGE 1
#define FALLING 2
#define RISING 3

#define DEC 10
#define HEX 16
#define OCT 8
#define BIN 2

#define WAKE_RF_DEFAULT 0
#define WAKE_RFCAL 1
#define WAKE_NO_RFCAL 2
#define WAKE_RF_DISABLED 3

// ESP FreeRTOS compatibility helper
#ifndef xPortGetCoreID
static inline int xPortGetCoreID(void) { return 0; }
#endif

typedef void (*voidFuncPtr)(void);

static inline void attachInterrupt(uint8_t pin, voidFuncPtr userFunc, int mode) {
    (void)pin; (void)userFunc; (void)mode;
}

static inline void detachInterrupt(uint8_t pin) {
    (void)pin;
}

static inline long random(long howbig) {
    if (howbig == 0) return 0;
    return rand() % howbig;
}

static inline long random(long howsmall, long howbig) {
    if (howsmall >= howbig) return howsmall;
    long diff = howbig - howsmall;
    return howsmall + (rand() % diff);
}

#ifdef __cplusplus
extern "C" {
#endif

void pinMode(uint8_t pin, uint8_t mode);
void digitalWrite(uint8_t pin, uint8_t val);
int digitalRead(uint8_t pin);
int analogRead(uint8_t pin);
void analogWrite(uint8_t pin, int val);

void delay(unsigned long ms);
void delayMicroseconds(unsigned int us);
unsigned long millis(void);
unsigned long micros(void);

void yield(void);
void setup(void);
void loop(void);

#ifdef __cplusplus
}

class String {
private:
    std::string _str;
public:
    String() {}
    String(const char* s) : _str(s ? s : "") {}
    String(const std::string& s) : _str(s) {}
    String(int val) : _str(std::to_string(val)) {}
    String(unsigned int val) : _str(std::to_string(val)) {}
    String(long val) : _str(std::to_string(val)) {}
    String(unsigned long val) : _str(std::to_string(val)) {}
    String(double val, int dec = 2) {
        char buf[32];
        snprintf(buf, sizeof(buf), "%.*f", dec, val);
        _str = buf;
    }
    String(long val, int base) {
        if (base == 16) {
            char buf[32];
            snprintf(buf, sizeof(buf), "%lx", (unsigned long)val);
            _str = buf;
        } else {
            _str = std::to_string(val);
        }
    }

    const char* c_str() const { return _str.c_str(); }
    unsigned int length() const { return (unsigned int)_str.length(); }
    bool isEmpty() const { return _str.empty(); }

    char charAt(unsigned int index) const {
        if (index < _str.length()) return _str[index];
        return 0;
    }
    char operator[](unsigned int index) const { return charAt(index); }

    int toInt() const { return atoi(_str.c_str()); }
    float toFloat() const { return (float)atof(_str.c_str()); }

    int indexOf(char ch, unsigned int fromIndex = 0) const {
        size_t pos = _str.find(ch, fromIndex);
        return pos == std::string::npos ? -1 : (int)pos;
    }
    int indexOf(const String& str, unsigned int fromIndex = 0) const {
        size_t pos = _str.find(str.c_str(), fromIndex);
        return pos == std::string::npos ? -1 : (int)pos;
    }

    String substring(unsigned int from, unsigned int to = 0) const {
        if (to == 0 || to > _str.length()) return String(_str.substr(from));
        return String(_str.substr(from, to - from));
    }

    void replace(const String& find, const String& replace) {
        size_t pos = 0;
        while ((pos = _str.find(find.c_str(), pos)) != std::string::npos) {
            _str.replace(pos, find.length(), replace.c_str());
            pos += replace.length();
        }
    }

    void replace(const char* find, const char* replace) {
        if (!find || !replace) return;
        size_t pos = 0;
        size_t findLen = strlen(find);
        size_t repLen = strlen(replace);
        while ((pos = _str.find(find, pos)) != std::string::npos) {
            _str.replace(pos, findLen, replace);
            pos += repLen;
        }
    }

    String& operator+=(const String& rhs) { _str += rhs._str; return *this; }
    String& operator+=(const char* rhs) { if (rhs) _str += rhs; return *this; }
    String& operator+=(char c) { _str += c; return *this; }
    bool operator==(const String& rhs) const { return _str == rhs._str; }
    bool operator==(const char* rhs) const { return rhs && _str == rhs; }
    bool operator!=(const String& rhs) const { return _str != rhs._str; }
};

static inline String operator+(const String& lhs, const String& rhs) {
    return String(std::string(lhs.c_str()) + rhs.c_str());
}
static inline String operator+(const String& lhs, const char* rhs) {
    return String(std::string(lhs.c_str()) + (rhs ? rhs : ""));
}
static inline String operator+(const char* lhs, const String& rhs) {
    return String(std::string(lhs ? lhs : "") + rhs.c_str());
}
static inline String operator+(const String& lhs, char rhs) {
    return String(std::string(lhs.c_str()) + rhs);
}
static inline String operator+(const String& lhs, int rhs) {
    return String(std::string(lhs.c_str()) + std::to_string(rhs));
}
static inline String operator+(const String& lhs, unsigned int rhs) {
    return String(std::string(lhs.c_str()) + std::to_string(rhs));
}
static inline String operator+(const String& lhs, unsigned long rhs) {
    return String(std::string(lhs.c_str()) + std::to_string(rhs));
}

class EspClass {
public:
    void deepSleep(uint64_t time_us, int mode = WAKE_RF_DEFAULT) {
        (void)time_us; (void)mode;
    }
    void restart() {}
    void reset() {}
    uint32_t getFreeHeap() { return 80000; }
    uint32_t getChipId() { return 0x56B771; }
    uint8_t getCpuFreqMHz() { return 80; }
    uint32_t getFlashChipSize() { return 4 * 1024 * 1024; }
    uint32_t getFlashChipSpeed() { return 40000000; }
};

extern EspClass ESP;

class IPAddress {
private:
    uint8_t _address[4];
public:
    IPAddress() { _address[0] = 0; _address[1] = 0; _address[2] = 0; _address[3] = 0; }
    IPAddress(uint8_t a, uint8_t b, uint8_t c, uint8_t d) {
        _address[0] = a; _address[1] = b; _address[2] = c; _address[3] = d;
    }
    uint8_t operator[](int index) const { return _address[index]; }
    uint8_t& operator[](int index) { return _address[index]; }
    String toString() const {
        char buf[32];
        sprintf(buf, "%d.%d.%d.%d", _address[0], _address[1], _address[2], _address[3]);
        return String(buf);
    }
};

class HardwareSerial {
public:
    void begin(unsigned long baud) { (void)baud; }
    void end() {}
    int available() { return 0; }
    int read() { return -1; }
    int peek() { return -1; }
    void flush() {}

    size_t write(uint8_t c) {
        putchar((char)c);
        return 1;
    }
    size_t write(const char *str) {
        if (!str) return 0;
        return write((const uint8_t *)str, strlen(str));
    }
    size_t write(const uint8_t *buffer, size_t size) {
        size_t n = 0;
        while (size--) {
            if (write(*buffer++)) n++;
            else break;
        }
        return n;
    }

    void print(const String &s) { printf("%s", s.c_str()); }
    void print(const IPAddress &ip) { printf("%s", ip.toString().c_str()); }
    void print(const char* s) { if (s) printf("%s", s); }
    void print(char c) { putchar(c); }
    void print(int n) { printf("%d", n); }
    void print(unsigned int n) { printf("%u", n); }
    void print(long n) { printf("%ld", n); }
    void print(unsigned long n) { printf("%lu", n); }
    void print(double n, int digits = 2) { (void)digits; printf("%f", n); }

    void println(const String &s) { printf("%s\r\n", s.c_str()); }
    void println(const IPAddress &ip) { printf("%s\r\n", ip.toString().c_str()); }
    void println(const char* s = "") { if (s) printf("%s\r\n", s); else printf("\r\n"); }
    void println(char c) { printf("%c\r\n", c); }
    void println(int n) { printf("%d\r\n", n); }
    void println(unsigned int n) { printf("%u\r\n", n); }
    void println(long n) { printf("%ld\r\n", n); }
    void println(unsigned long n) { printf("%lu\r\n", n); }
    void println(double n, int digits = 2) { (void)digits; printf("%f\r\n", n); }

    int printf(const char* format, ...) {
        va_list arg;
        va_start(arg, format);
        int len = vprintf(format, arg);
        va_end(arg);
        return len;
    }
};

extern HardwareSerial Serial;

#endif // __cplusplus

#endif // __ARDUINO_H__
