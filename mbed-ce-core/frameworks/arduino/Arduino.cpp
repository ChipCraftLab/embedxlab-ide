#include "Arduino.h"
#include "ESP8266WiFi.h"
#include "Wire.h"
#include "EEPROM.h"

HardwareSerial Serial;
ESP8266WiFiClass WiFi;
TwoWire Wire;
EEPROMClass EEPROM;
EspClass ESP;

static volatile uint32_t simulated_millis = 0;

extern "C" {

void pinMode(uint8_t pin, uint8_t mode) {
    (void)pin; (void)mode;
}

void digitalWrite(uint8_t pin, uint8_t val) {
    (void)pin; (void)val;
}

int digitalRead(uint8_t pin) {
    (void)pin;
    return LOW;
}

int analogRead(uint8_t pin) {
    (void)pin;
    return 0;
}

void analogWrite(uint8_t pin, int val) {
    (void)pin; (void)val;
}

void delay(unsigned long ms) {
    volatile uint32_t count = ms * 8000;
    while (count--) {
        __asm__ volatile("nop");
    }
    simulated_millis += ms;
}

void delayMicroseconds(unsigned int us) {
    volatile uint32_t count = us * 8;
    while (count--) {
        __asm__ volatile("nop");
    }
}

unsigned long millis(void) {
    return simulated_millis;
}

unsigned long micros(void) {
    return simulated_millis * 1000;
}

void yield(void) {}

__attribute__((weak)) void setup(void) {}
__attribute__((weak)) void loop(void) {}

// Embedded Arduino Entry point
int main(void) {
    setup();
    while (1) {
        loop();
        yield();
    }
    return 0;
}

}
