#ifndef __SERVO_H__
#define __SERVO_H__

#include "Arduino.h"

class Servo {
private:
    int _pin;
    int _angle;
public:
    Servo() : _pin(-1), _angle(90) {}
    uint8_t attach(int pin) { _pin = pin; return 1; }
    uint8_t attach(int pin, int min, int max) { _pin = pin; (void)min; (void)max; return 1; }
    void detach() { _pin = -1; }
    void write(int value) { _angle = value; }
    void writeMicroseconds(int value) { (void)value; }
    int read() { return _angle; }
    int readMicroseconds() { return 1500; }
    bool attached() { return _pin != -1; }
};

#endif
