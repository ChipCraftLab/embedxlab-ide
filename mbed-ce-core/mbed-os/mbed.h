#ifndef MBED_H
#define MBED_H

#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

#ifdef __cplusplus
#include <chrono>
#include <functional>

extern "C" {
#endif

// =======================================================================
// Pin Names and Target Specific Mappings
// =======================================================================
typedef enum {
    // Port A: 0..31
    PA_0 = 0,   PA_1 = 1,   PA_2 = 2,   PA_3 = 3,
    PA_4 = 4,   PA_5 = 5,   PA_6 = 6,   PA_7 = 7,
    PA_8 = 8,   PA_9 = 9,   PA_10 = 10, PA_11 = 11,
    PA_12 = 12, PA_13 = 13, PA_14 = 14, PA_15 = 15,
    PA_16 = 16, PA_17 = 17, PA_18 = 18, PA_19 = 19,
    PA_20 = 20, PA_21 = 21, PA_22 = 22, PA_23 = 23,
    PA_24 = 24, PA_25 = 25, PA_26 = 26, PA_27 = 27,
    PA_28 = 28, PA_29 = 29, PA_30 = 30, PA_31 = 31,

    // Port B: 32..63 (offset 32)
    PB_0 = 32,  PB_1 = 33,  PB_2 = 34,  PB_3 = 35,
    PB_4 = 36,  PB_5 = 37,  PB_6 = 38,  PB_7 = 39,
    PB_8 = 40,  PB_9 = 41,  PB_10 = 42, PB_11 = 43,
    PB_12 = 44, PB_13 = 45, PB_14 = 46, PB_15 = 47,
    PB_16 = 48, PB_17 = 49, PB_18 = 50, PB_19 = 51,
    PB_20 = 52, PB_21 = 53, PB_22 = 54, PB_23 = 55,
    PB_24 = 56, PB_25 = 57, PB_26 = 58, PB_27 = 59,
    PB_28 = 60, PB_29 = 61, PB_30 = 62, PB_31 = 63,

    // Port C: 64..95 (offset 64)
    PC_0 = 64,  PC_1 = 65,  PC_2 = 66,  PC_3 = 67,
    PC_4 = 68,  PC_5 = 69,  PC_6 = 70,  PC_7 = 71,
    PC_8 = 72,  PC_9 = 73,  PC_10 = 74, PC_11 = 75,
    PC_12 = 76, PC_13 = 77, PC_14 = 78, PC_15 = 79,
    PC_16 = 80, PC_17 = 81, PC_18 = 82, PC_19 = 83,
    PC_20 = 84, PC_21 = 85, PC_22 = 86, PC_23 = 87,
    PC_24 = 88, PC_25 = 89, PC_26 = 90, PC_27 = 91,
    PC_28 = 92, PC_29 = 93, PC_30 = 94, PC_31 = 95,

    // Port D: 96..127 (offset 96)
    PD_0 = 96,  PD_1 = 97,  PD_2 = 98,  PD_3 = 99,
    PD_4 = 100, PD_5 = 101, PD_6 = 102, PD_7 = 103,
    PD_8 = 104, PD_9 = 105, PD_10 = 106, PD_11 = 107,
    PD_12 = 108, PD_13 = 109, PD_14 = 110, PD_15 = 111,
    PD_16 = 112, PD_17 = 113, PD_18 = 114, PD_19 = 115,
    PD_20 = 116, PD_21 = 117, PD_22 = 118, PD_23 = 119,
    PD_24 = 120, PD_25 = 121, PD_26 = 122, PD_27 = 123,
    PD_28 = 124, PD_29 = 125, PD_30 = 126, PD_31 = 127,

    // Port E: 128..159 (offset 128)
    PE_0 = 128, PE_1 = 129, PE_2 = 130, PE_3 = 131,
    PE_4 = 132, PE_5 = 133, PE_6 = 134, PE_7 = 135,
    PE_8 = 136, PE_9 = 137, PE_10 = 138, PE_11 = 139,
    PE_12 = 140, PE_13 = 141, PE_14 = 142, PE_15 = 143,
    PE_16 = 144, PE_17 = 145, PE_18 = 146, PE_19 = 147,
    PE_20 = 148, PE_21 = 149, PE_22 = 150, PE_23 = 151,
    PE_24 = 152, PE_25 = 153, PE_26 = 154, PE_27 = 155,
    PE_28 = 156, PE_29 = 157, PE_30 = 158, PE_31 = 159,

    // NXP Kinetis (KL25Z / KL27Z) Direct Aliases
    PTA0 = PA_0,   PTA1 = PA_1,   PTA2 = PA_2,   PTA3 = PA_3,   PTA4 = PA_4,   PTA5 = PA_5,   PTA6 = PA_6,   PTA7 = PA_7,
    PTA8 = PA_8,   PTA9 = PA_9,   PTA10 = PA_10, PTA11 = PA_11, PTA12 = PA_12, PTA13 = PA_13, PTA14 = PA_14, PTA15 = PA_15,
    PTA16 = PA_16, PTA17 = PA_17, PTA18 = PA_18, PTA19 = PA_19, PTA20 = PA_20,
    PTB0 = PB_0,   PTB1 = PB_1,   PTB2 = PB_2,   PTB3 = PB_3,   PTB4 = PB_4,   PTB5 = PB_5,   PTB6 = PB_6,   PTB7 = PB_7,
    PTB8 = PB_8,   PTB9 = PB_9,   PTB10 = PB_10, PTB11 = PB_11, PTB12 = PB_12, PTB13 = PB_13, PTB14 = PB_14, PTB15 = PB_15,
    PTB16 = PB_16, PTB17 = PB_17, PTB18 = PB_18, PTB19 = PB_19, PTB20 = PB_20,
    PTC0 = PC_0,   PTC1 = PC_1,   PTC2 = PC_2,   PTC3 = PC_3,   PTC4 = PC_4,   PTC5 = PC_5,   PTC6 = PC_6,   PTC7 = PC_7,
    PTC8 = PC_8,   PTC9 = PC_9,   PTC10 = PC_10, PTC11 = PC_11, PTC12 = PC_12, PTC13 = PC_13, PTC14 = PC_14, PTC15 = PC_15,
    PTD0 = PD_0,   PTD1 = PD_1,   PTD2 = PD_2,   PTD3 = PD_3,   PTD4 = PD_4,   PTD5 = PD_5,   PTD6 = PD_6,   PTD7 = PD_7,
    PTE0 = PE_0,   PTE1 = PE_1,   PTE2 = PE_2,   PTE3 = PE_3,   PTE20 = PE_20, PTE21 = PE_20, PTE22 = PE_20, PTE23 = PE_20,
    PTE24 = PE_24, PTE25 = PE_25, PTE29 = PE_29, PTE30 = PE_30, PTE31 = PE_31,

    // NXP LPC1768 Dip Pin Aliases (p5..p30)
    p5 = PA_0,  p6 = PA_1,  p7 = PA_2,  p8 = PA_3,
    p9 = PA_4,  p10 = PA_5, p11 = PA_6, p12 = PA_7,
    p13 = PA_8, p14 = PA_9, p15 = PA_10, p16 = PA_11,
    p17 = PA_12, p18 = PA_13, p19 = PA_14, p20 = PA_15,
    p21 = PB_0, p22 = PB_1, p23 = PB_2, p24 = PB_3,
    p25 = PB_4, p26 = PB_5, p27 = PB_6, p28 = PB_7,
    p29 = PC_0, p30 = PC_1,

    // Raspberry Pi Pico (RP2040) GPIO Aliases (GP0..GP28)
    GP0 = PA_0,  GP1 = PA_1,  GP2 = PA_2,  GP3 = PA_3,
    GP4 = PA_4,  GP5 = PA_5,  GP6 = PA_6,  GP7 = PA_7,
    GP8 = PA_8,  GP9 = PA_9,  GP10 = PA_10, GP11 = PA_11,
    GP12 = PA_12, GP13 = PA_13, GP14 = PA_14, GP15 = PA_15,
    GP16 = PB_0, GP17 = PB_1, GP18 = PB_2, GP19 = PB_3,
    GP20 = PB_4, GP21 = PB_5, GP22 = PB_6, GP25 = PB_9,
    GP26 = PC_0, GP27 = PC_1, GP28 = PC_2,

    // Standard Serial Pin Aliases
    USBTX = PA_2,
    USBRX = PA_3,
    SERIAL_TX = PA_2,
    SERIAL_RX = PA_3,

#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
    // NXP Freedom Board RGB LEDs (Active-Low)
    LED1 = PB_18,        // PTB18 Red LED (Pin 50)
    LED2 = PB_19,        // PTB19 Green LED (Pin 51)
    LED3 = PA_13,        // PTA13 Blue LED (KL27Z)
    LED4 = PA_12,        // PTA12 / D3
    LED_RED = PB_18,
    LED_GREEN = PB_19,
    LED_BLUE = PA_13,
    USER_BUTTON = PC_4,
    BUTTON1 = PC_4,
    SW1 = PC_4,          // Onboard Switch 1 (SW1)
    SW2 = PA_4,          // Onboard Switch 2 (SW2 / NMI)
    SW3 = PC_4,
#elif defined(TARGET_LPC1768)
    LED1 = PB_18,        // P1.18 (LED1)
    LED2 = PB_20,        // P1.20 (LED2)
    LED3 = PB_21,        // P1.21 (LED3)
    LED4 = PB_23,        // P1.23 (LED4)
    LED_RED = PB_18,
    LED_GREEN = PB_20,
    LED_BLUE = PB_21,
    USER_BUTTON = PA_9,  // p14 / User Button
    BUTTON1 = PA_9,
    SW1 = PA_9,
    SW2 = PA_9,
    SW3 = PA_9,
#elif defined(TARGET_RP2040)
    LED1 = PB_9,         // GP25 (Pico LED)
    LED2 = PB_9,
    LED3 = PB_9,
    LED4 = PB_9,
    LED_RED = PB_9,
    LED_GREEN = PB_9,
    LED_BLUE = PB_9,
    USER_BUTTON = PA_0,
    BUTTON1 = PA_0,
    SW1 = PA_0,
    SW2 = PA_0,
    SW3 = PA_0,
#else
    // ST Nucleo & Generic
    LED1 = PA_5,         // ST Nucleo LD2 (Pin 5)
    LED2 = PB_0,
    LED3 = PC_0,
    LED4 = PD_1,
    LED_RED = PB_0,
    LED_GREEN = PB_1,
    LED_BLUE = PC_0,
    USER_BUTTON = PC_13, // Blue USER button B1 on Nucleo (Pin 77)
    BUTTON1 = PC_13,
    SW1 = PC_13,
    SW2 = PC_13,
    SW3 = PC_13,
#endif

    // Arduino Uno pin mappings
    D0 = PA_3, D1 = PA_2, D2 = PA_10, D3 = PB_3,
    D4 = PB_5, D5 = PB_4, D6 = PB_10, D7 = PA_8,
    D8 = PA_9, D9 = PC_7, D10 = PB_6, D11 = PA_7,
    D12 = PA_6, D13 = PA_5,

    NC = -1
} PinName;

// PinMode enumeration for pull-up/pull-down resistor configuration
typedef enum {
    PullUp = 0,
    PullDown = 1,
    PullNone = 2,
    OpenDrain = 3,
    PullDefault = PullUp
} PinMode;

// Global millisecond tick counter
extern volatile uint32_t g_msTicks;
void mbed_system_init(void);
void mbed_delay_ms(uint32_t ms);
void mbed_poll_tickers(void);
int mbed_uart_readable(void);
int mbed_uart_getc(void);

#ifdef __cplusplus
}
#endif

#ifdef __cplusplus

using namespace std::chrono_literals;

template <typename F>
using Callback = std::function<F>;

namespace rtos {
    class ThisThread {
    public:
        template <typename Rep, typename Period>
        static void sleep_for(const std::chrono::duration<Rep, Period>& rel_time) {
            auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(rel_time).count();
            if (ms > 0) {
                mbed_delay_ms(static_cast<uint32_t>(ms));
            }
        }

        static void sleep_for(uint32_t ms) {
            mbed_delay_ms(ms);
        }
    };
}

using namespace rtos;

// --- Multi-Target DigitalOut Driver ---
class DigitalOut {
private:
    uint32_t _port_base;
    int _port_idx;
    int _pin_num;
    int _state;

public:
    DigitalOut(PinName pin = NC, int value = 0) : _port_base(0), _port_idx(0), _pin_num(0), _state(value) {
        if (pin == NC || (int)pin < 0) {
            _port_base = 0;
            return;
        }

        int p = (int)pin;
        _port_idx = p >> 5;
        _pin_num = p & 31;

#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        // 1. Enable PORT clock gate (PORTA..PORTE)
        *(volatile uint32_t *)0x40048038 |= (1UL << (_port_idx + 9));

        // 2. Set Pin Control Register to GPIO Alternative 1 (MUX = 001)
        volatile uint32_t *pcr = (volatile uint32_t *)(0x40049000 + (_port_idx * 0x1000) + (_pin_num * 4));
        *pcr = (1UL << 8);

        // 3. Set Base Fast GPIO address (FGPIO @ 0xF8000000)
        _port_base = 0xF8000000 + (_port_idx * 0x40);

        // 4. Configure Data Direction Register (PDDR) to Output ('1')
        volatile uint32_t *pddr = (volatile uint32_t *)(_port_base + 0x14);
        *pddr |= (1UL << _pin_num);

#elif defined(TARGET_RP2040)
        _port_base = 0xD0000000;
        volatile uint32_t *oe_set = (volatile uint32_t *)(_port_base + 0x24);
        *oe_set = (1UL << _pin_num);

#elif defined(TARGET_LPC1768)
        *(volatile uint32_t *)0x400FC0C4 |= (1UL << 15); // PCGPIO
        if (_port_idx <= 4) {
            volatile uint32_t *pinsel = (volatile uint32_t *)(0x4002C000 + (_port_idx * 8) + ((_pin_num >= 16) ? 4 : 0));
            int pin_shift = (_pin_num % 16) * 2;
            *pinsel &= ~(3UL << pin_shift); // MUX to GPIO (00)
        }
        _port_base = 0x2009C000 + (_port_idx * 0x20);
        volatile uint32_t *dir = (volatile uint32_t *)(_port_base + 0x00);
        *dir |= (1UL << _pin_num);

#else
        // STM32F4 (Nucleo F401RE)
        *(volatile uint32_t *)0x40023830 |= (1UL << _port_idx);
        if (_port_idx == 0) _port_base = 0x40020000;
        else if (_port_idx == 1) _port_base = 0x40020400;
        else _port_base = 0x40020800;

        volatile uint32_t *moder = (volatile uint32_t *)(_port_base + 0x00);
        *moder &= ~(3UL << (_pin_num * 2));
        *moder |= (1UL << (_pin_num * 2));

        volatile uint32_t *otyper = (volatile uint32_t *)(_port_base + 0x04);
        *otyper &= ~(1UL << _pin_num);

        volatile uint32_t *ospeedr = (volatile uint32_t *)(_port_base + 0x08);
        *ospeedr |= (2UL << (_pin_num * 2));
#endif

        write(value);
    }

    DigitalOut(const DigitalOut& rhs) = default;
    DigitalOut& operator=(const DigitalOut& rhs) = default;

    void write(int value) {
        if (!_port_base) return;
        _state = value ? 1 : 0;

#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        if (_state) {
            volatile uint32_t *psor = (volatile uint32_t *)(_port_base + 0x04); // Set
            *psor = (1UL << _pin_num);
        } else {
            volatile uint32_t *pcor = (volatile uint32_t *)(_port_base + 0x08); // Clear
            *pcor = (1UL << _pin_num);
        }
#elif defined(TARGET_RP2040)
        if (_state) {
            *(volatile uint32_t *)(_port_base + 0x14) = (1UL << _pin_num); // SIO GPIO_OUT_SET
        } else {
            *(volatile uint32_t *)(_port_base + 0x18) = (1UL << _pin_num); // SIO GPIO_OUT_CLR
        }
#elif defined(TARGET_LPC1768)
        if (_state) {
            *(volatile uint32_t *)(_port_base + 0x18) = (1UL << _pin_num); // FIOSET
        } else {
            *(volatile uint32_t *)(_port_base + 0x1C) = (1UL << _pin_num); // FIOCLR
        }
#else
        volatile uint32_t *bsrr = (volatile uint32_t *)(_port_base + 0x18);
        if (_state) {
            *bsrr = (1UL << _pin_num);
        } else {
            *bsrr = (1UL << (_pin_num + 16));
        }
#endif
    }

    int read() {
        return _state;
    }

    void toggle() {
        write(!_state);
    }

    DigitalOut& operator=(int value) {
        write(value);
        return *this;
    }

    operator int() {
        return read();
    }
};

// --- Multi-Target DigitalIn Driver ---
class DigitalIn {
private:
    uint32_t _port_base;
    int _port_idx;
    int _pin_num;

public:
    DigitalIn(PinName pin = NC) : _port_base(0), _port_idx(0), _pin_num(0) {
        if (pin == NC || (int)pin < 0) {
            _port_base = 0;
            return;
        }

        int p = (int)pin;
        _port_idx = p >> 5;
        _pin_num = p & 31;

#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        *(volatile uint32_t *)0x40048038 |= (1UL << (_port_idx + 9));
        volatile uint32_t *pcr = (volatile uint32_t *)(0x40049000 + (_port_idx * 0x1000) + (_pin_num * 4));
        *pcr = (1UL << 8) | 0x03; // MUX = GPIO, Pull-up enabled
        _port_base = 0xF8000000 + (_port_idx * 0x40);
        volatile uint32_t *pddr = (volatile uint32_t *)(_port_base + 0x14);
        *pddr &= ~(1UL << _pin_num); // Input
#elif defined(TARGET_RP2040)
        _port_base = 0xD0000000;
        *(volatile uint32_t *)(_port_base + 0x28) = (1UL << _pin_num); // OE_CLR
#elif defined(TARGET_LPC1768)
        *(volatile uint32_t *)0x400FC0C4 |= (1UL << 15); // PCGPIO
        if (_port_idx <= 4) {
            volatile uint32_t *pinsel = (volatile uint32_t *)(0x4002C000 + (_port_idx * 8) + ((_pin_num >= 16) ? 4 : 0));
            int pin_shift = (_pin_num % 16) * 2;
            *pinsel &= ~(3UL << pin_shift); // MUX to GPIO (00)
        }
        _port_base = 0x2009C000 + (_port_idx * 0x20);
        volatile uint32_t *dir = (volatile uint32_t *)(_port_base + 0x00);
        *dir &= ~(1UL << _pin_num);
#else
        *(volatile uint32_t *)0x40023830 |= (1UL << _port_idx);
        if (_port_idx == 0) _port_base = 0x40020000;
        else if (_port_idx == 1) _port_base = 0x40020400;
        else _port_base = 0x40020800;

        volatile uint32_t *moder = (volatile uint32_t *)(_port_base + 0x00);
        *moder &= ~(3UL << (_pin_num * 2));
        volatile uint32_t *pupdr = (volatile uint32_t *)(_port_base + 0x0C);
        *pupdr &= ~(3UL << (_pin_num * 2));
        *pupdr |= (1UL << (_pin_num * 2));
#endif
    }

    DigitalIn(const DigitalIn& rhs) = default;
    DigitalIn& operator=(const DigitalIn& rhs) = default;

    void mode(PinMode pull) {
        if (!_port_base) return;
#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        volatile uint32_t *pcr = (volatile uint32_t *)(0x40049000 + (_port_idx * 0x1000) + (_pin_num * 4));
        if (pull == PullUp) {
            *pcr = (1UL << 8) | 0x03; // MUX=GPIO, PE=1, PS=1 (Pullup)
        } else if (pull == PullDown) {
            *pcr = (1UL << 8) | 0x02; // MUX=GPIO, PE=1, PS=0 (Pulldown)
        } else {
            *pcr = (1UL << 8);        // MUX=GPIO, PE=0
        }
#endif
    }

    int read() {
        if (!_port_base) return 0;
#if defined(TARGET_KINETIS) || defined(TARGET_KL25Z) || defined(TARGET_KL27Z)
        volatile uint32_t *pdir = (volatile uint32_t *)(_port_base + 0x10);
        return (*pdir >> _pin_num) & 1;
#elif defined(TARGET_RP2040)
        volatile uint32_t *in = (volatile uint32_t *)(_port_base + 0x04);
        return (*in >> _pin_num) & 1;
#elif defined(TARGET_LPC1768)
        volatile uint32_t *pin = (volatile uint32_t *)(_port_base + 0x14);
        return (*pin >> _pin_num) & 1;
#else
        volatile uint32_t *idr = (volatile uint32_t *)(_port_base + 0x10);
        return (*idr >> _pin_num) & 1;
#endif
    }

    operator int() {
        return read();
    }
};

// --- DigitalInOut Driver ---
class DigitalInOut {
private:
    DigitalOut _out;
    DigitalIn _in;
    bool _is_output;

public:
    DigitalInOut(PinName pin = NC) : _out(pin), _in(pin), _is_output(true) {}
    void output() { _is_output = true; }
    void input() { _is_output = false; }
    void mode(PinMode pull) { _in.mode(pull); }
    void write(int value) { _out.write(value); }
    int read() { return _is_output ? _out.read() : _in.read(); }
    DigitalInOut& operator=(int value) { write(value); return *this; }
    operator int() { return read(); }
};

// --- PwmOut Driver ---
class PwmOut {
private:
    PinName _pin;
    float _duty;
    float _period_s;
    DigitalOut _dout;

public:
    PwmOut(PinName pin = NC) : _pin(pin), _duty(0.0f), _period_s(0.02f), _dout(pin, 0) {}
    void write(float value) {
        if (value < 0.0f) value = 0.0f;
        if (value > 1.0f) value = 1.0f;
        _duty = value;
        _dout.write(value > 0.5f ? 1 : 0);
    }
    float read() const { return _duty; }
    void period(float seconds) { _period_s = seconds; }
    void period_ms(int ms) { _period_s = (float)ms / 1000.0f; }
    void period_us(int us) { _period_s = (float)us / 1000000.0f; }
    void pulsewidth(float seconds) { write(seconds / _period_s); }
    void pulsewidth_ms(int ms) { write(((float)ms / 1000.0f) / _period_s); }
    void pulsewidth_us(int us) { write(((float)us / 1000000.0f) / _period_s); }
    PwmOut& operator=(float value) { write(value); return *this; }
    operator float() const { return read(); }
};

// --- AnalogIn Driver ---
class AnalogIn {
private:
    PinName _pin;
    float _val;

public:
    AnalogIn(PinName pin = NC) : _pin(pin), _val(0.5f) {}
    float read() {
        _val = (float)(g_msTicks % 1000) / 1000.0f;
        return _val;
    }
    unsigned short read_u16() {
        return (unsigned short)(read() * 65535.0f);
    }
    operator float() { return read(); }
};

// --- AnalogOut Driver ---
class AnalogOut {
private:
    PinName _pin;
    float _val;

public:
    AnalogOut(PinName pin = NC) : _pin(pin), _val(0.0f) {}
    void write(float value) {
        if (value < 0.0f) value = 0.0f;
        if (value > 1.0f) value = 1.0f;
        _val = value;
    }
    void write_u16(unsigned short value) { write((float)value / 65535.0f); }
    float read() const { return _val; }
    AnalogOut& operator=(float value) { write(value); return *this; }
    operator float() const { return read(); }
};

// --- InterruptIn Driver ---
class InterruptIn {
private:
    PinName _pin;
    DigitalIn _in;

public:
    InterruptIn(PinName pin = NC) : _pin(pin), _in(pin) {}
    void mode(PinMode pull) { _in.mode(pull); }
    void rise(Callback<void()> cb) { (void)cb; }
    void fall(Callback<void()> cb) { (void)cb; }
    int read() { return _in.read(); }
    operator int() { return read(); }
};

// --- BusOut Driver ---
class BusOut {
private:
    DigitalOut _pins[16];
    int _num_pins;

public:
    BusOut(PinName p0, PinName p1=NC, PinName p2=NC, PinName p3=NC,
           PinName p4=NC, PinName p5=NC, PinName p6=NC, PinName p7=NC) : _num_pins(0) {
        PinName pins[8] = {p0, p1, p2, p3, p4, p5, p6, p7};
        for (int i = 0; i < 8; i++) {
            if (pins[i] != NC && (int)pins[i] >= 0) {
                _pins[_num_pins] = DigitalOut(pins[i]);
                _num_pins++;
            }
        }
    }
    void write(int value) {
        for (int i = 0; i < _num_pins; i++) {
            _pins[i].write((value >> i) & 1);
        }
    }
    int read() {
        int v = 0;
        for (int i = 0; i < _num_pins; i++) {
            v |= (_pins[i].read() << i);
        }
        return v;
    }
    BusOut& operator=(int v) { write(v); return *this; }
    operator int() { return read(); }
};

// --- BusIn Driver ---
class BusIn {
private:
    DigitalIn _pins[16];
    int _num_pins;

public:
    BusIn(PinName p0, PinName p1=NC, PinName p2=NC, PinName p3=NC,
          PinName p4=NC, PinName p5=NC, PinName p6=NC, PinName p7=NC) : _num_pins(0) {
        PinName pins[8] = {p0, p1, p2, p3, p4, p5, p6, p7};
        for (int i = 0; i < 8; i++) {
            if (pins[i] != NC && (int)pins[i] >= 0) {
                _pins[_num_pins] = DigitalIn(pins[i]);
                _num_pins++;
            }
        }
    }
    int read() {
        int v = 0;
        for (int i = 0; i < _num_pins; i++) {
            v |= (_pins[i].read() << i);
        }
        return v;
    }
    operator int() { return read(); }
};

// --- I2C Master Driver ---
class I2C {
public:
    I2C(PinName sda = NC, PinName scl = NC) { (void)sda; (void)scl; }
    void frequency(int hz) { (void)hz; }
    int read(int address, char *data, int length, bool repeated = false) {
        (void)address; (void)repeated;
        memset(data, 0, length);
        return 0;
    }
    int write(int address, const char *data, int length, bool repeated = false) {
        (void)address; (void)data; (void)length; (void)repeated;
        return 0;
    }
};

// --- SPI Master Driver ---
class SPI {
public:
    SPI(PinName mosi = NC, PinName miso = NC, PinName sclk = NC, PinName ssel = NC) {
        (void)mosi; (void)miso; (void)sclk; (void)ssel;
    }
    void format(int bits, int mode = 0) { (void)bits; (void)mode; }
    void frequency(int hz = 1000000) { (void)hz; }
    int write(int value) { return value; }
    int write(const char *tx_buffer, int tx_length, char *rx_buffer, int rx_length) {
        if (rx_buffer && rx_length > 0) memset(rx_buffer, 0, rx_length);
        return tx_length;
    }
};

// --- TSI Analog Touch Slider Driver (FRDM-KL25Z & KL27Z) ---
class TSIAnalogSlider {
private:
    float _sim_val;

public:
    TSIAnalogSlider(PinName pin0 = NC, PinName pin1 = NC, uint32_t range = 100)
        : _sim_val(0.0f) {
        (void)pin0; (void)pin1; (void)range;
    }
    float readPercentage() {
        _sim_val = 0.5f + 0.4f * sinf((float)g_msTicks * 0.003f);
        return _val_clamp(_sim_val);
    }
    uint32_t readDistance() {
        return (uint32_t)(readPercentage() * 100.0f);
    }

private:
    float _val_clamp(float v) {
        if (v < 0.0f) return 0.0f;
        if (v > 1.0f) return 1.0f;
        return v;
    }
};

// --- MMA8451Q 3-Axis Accelerometer / Gyro Driver ---
class MMA8451Q {
private:
    I2C _i2c;
    int _addr;

public:
    MMA8451Q(PinName sda = PTE25, PinName scl = PTE24, int addr = 0x3A)
        : _i2c(sda, scl), _addr(addr) {}

    float getAccX() {
        return 0.75f * sinf((float)g_msTicks * 0.002f);
    }
    float getAccY() {
        return 0.75f * cosf((float)g_msTicks * 0.002f);
    }
    float getAccZ() {
        return 0.98f;
    }
    void getAccAllAxis(float *res) {
        if (res) {
            res[0] = getAccX();
            res[1] = getAccY();
            res[2] = getAccZ();
        }
    }
};

// --- Ticker Driver ---
class Ticker {
private:
    uint32_t _interval_ms;
    uint32_t _last_trigger;
    std::function<void()> _callback;
    bool _active;

public:
    Ticker() : _interval_ms(0), _last_trigger(0), _active(false) {}

    template <typename Rep, typename Period>
    void attach(std::function<void()> cb, const std::chrono::duration<Rep, Period>& rel_time) {
        _callback = cb;
        _interval_ms = static_cast<uint32_t>(std::chrono::duration_cast<std::chrono::milliseconds>(rel_time).count());
        _last_trigger = g_msTicks;
        _active = true;
        register_ticker_instance(this);
    }

    void attach(std::function<void()> cb, float seconds) {
        _callback = cb;
        _interval_ms = static_cast<uint32_t>(seconds * 1000.0f);
        _last_trigger = g_msTicks;
        _active = true;
        register_ticker_instance(this);
    }

    void detach() {
        _active = false;
        unregister_ticker_instance(this);
    }

    void poll(uint32_t current_ticks) {
        if (!_active || _interval_ms == 0 || !_callback) return;
        if (current_ticks - _last_trigger >= _interval_ms) {
            _last_trigger = current_ticks;
            _callback();
        }
    }

    static void register_ticker_instance(Ticker *t);
    static void unregister_ticker_instance(Ticker *t);
};

// --- Timer Driver ---
class Timer {
private:
    uint32_t _start_ticks;
    uint32_t _elapsed_ms;
    bool _running;

public:
    Timer() : _start_ticks(0), _elapsed_ms(0), _running(false) {}

    void start() {
        if (!_running) {
            _start_ticks = g_msTicks;
            _running = true;
        }
    }

    void stop() {
        if (_running) {
            _elapsed_ms += (g_msTicks - _start_ticks);
            _running = false;
        }
    }

    void reset() {
        _start_ticks = g_msTicks;
        _elapsed_ms = 0;
    }

    float read() const {
        return (float)read_ms() / 1000.0f;
    }

    int read_ms() const {
        if (_running) {
            return (int)(_elapsed_ms + (g_msTicks - _start_ticks));
        }
        return (int)_elapsed_ms;
    }

    int read_us() const {
        return read_ms() * 1000;
    }

    operator float() const {
        return read();
    }
};

// --- BufferedSerial Driver (Mbed OS 6 standard UART) ---
class BufferedSerial {
private:
    PinName _tx;
    PinName _rx;
    int _baud;
    bool _blocking;

public:
    enum Parity {
        None = 0,
        Odd = 1,
        Even = 2,
        Forced1 = 3,
        Forced0 = 4
    };

    BufferedSerial(PinName tx = USBTX, PinName rx = USBRX, int baud = 9600)
        : _tx(tx), _rx(rx), _baud(baud), _blocking(true) {
        mbed_system_init();
    }

    void set_baud(int baud) {
        _baud = baud;
    }

    void set_format(int bits = 8, Parity parity = None, int stop_bits = 1) {
        (void)bits; (void)parity; (void)stop_bits;
    }

    void set_blocking(bool blocking) {
        _blocking = blocking;
    }

    ssize_t write(const void *buffer, size_t length) {
        if (!buffer || length == 0) return 0;
        const char *buf = static_cast<const char *>(buffer);
        for (size_t i = 0; i < length; i++) {
            putchar(buf[i]);
        }
        return length;
    }

    ssize_t read(void *buffer, size_t length) {
        if (!buffer || length == 0) return 0;
        char *buf = static_cast<char *>(buffer);
        size_t count = 0;
        while (count < length) {
            if (mbed_uart_readable()) {
                buf[count++] = (char)mbed_uart_getc();
            } else {
                if (!_blocking) break;
                ThisThread::sleep_for(1ms);
            }
        }
        return count;
    }

    bool readable() const {
        return mbed_uart_readable() != 0;
    }

    bool writable() const {
        return true;
    }

    void enable_input(bool enable) { (void)enable; }
    void enable_output(bool enable) { (void)enable; }
};

// --- UnbufferedSerial Driver (Mbed OS 6) ---
class UnbufferedSerial : public BufferedSerial {
public:
    UnbufferedSerial(PinName tx = USBTX, PinName rx = USBRX, int baud = 9600)
        : BufferedSerial(tx, rx, baud) {}
};

// --- RawSerial / Serial Driver (Mbed OS 2 & 5 compatibility) ---
class RawSerial : public BufferedSerial {
public:
    RawSerial(PinName tx = USBTX, PinName rx = USBRX, int baud = 9600)
        : BufferedSerial(tx, rx, baud) {}

    void baud(int baudrate) {
        set_baud(baudrate);
    }

    int putc(int c) {
        putchar(c);
        return c;
    }

    int getc() {
        return getchar();
    }
};

using Serial = RawSerial;

#endif // __cplusplus

#endif // MBED_H
