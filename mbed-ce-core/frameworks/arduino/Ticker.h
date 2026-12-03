#ifndef __TICKER_H__
#define __TICKER_H__

#include "Arduino.h"
#include <functional>

class Ticker {
public:
    typedef void (*callback_t)(void);
    typedef std::function<void(void)> callback_function_t;

    Ticker() {}
    ~Ticker() { detach(); }

    void attach(float seconds, callback_t callback) { (void)seconds; (void)callback; }
    void attach_ms(uint32_t milliseconds, callback_t callback) { (void)milliseconds; (void)callback; }
    void attach_ms(uint32_t milliseconds, callback_function_t callback) { (void)milliseconds; (void)callback; }
    void once(float seconds, callback_t callback) { (void)seconds; (void)callback; }
    void once_ms(uint32_t milliseconds, callback_t callback) { (void)milliseconds; (void)callback; }
    void detach() {}
    bool active() const { return true; }
};

#endif
