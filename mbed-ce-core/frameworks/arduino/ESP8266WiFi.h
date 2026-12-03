#ifndef __ESP8266WIFI_H__
#define __ESP8266WIFI_H__

#include "Arduino.h"

typedef enum {
    WL_NO_SHIELD = 255,
    WL_IDLE_STATUS = 0,
    WL_NO_SSID_AVAIL = 1,
    WL_SCAN_COMPLETED = 2,
    WL_CONNECTED = 3,
    WL_CONNECT_FAILED = 4,
    WL_CONNECTION_LOST = 5,
    WL_WRONG_PASSWORD = 6,
    WL_DISCONNECTED = 7
} wl_status_t;

typedef enum {
    WIFI_OFF = 0,
    WIFI_STA = 1,
    WIFI_AP = 2,
    WIFI_AP_STA = 3
} WiFiMode_t;

class WiFiClient {
public:
    int connect(const char *host, uint16_t port) { (void)host; (void)port; return 1; }
    int connect(IPAddress ip, uint16_t port) { (void)ip; (void)port; return 1; }
    int connected() { return 1; }
    void stop() {}
    size_t write(uint8_t c) { (void)c; return 1; }
    size_t write(const uint8_t *buf, size_t size) { (void)buf; return size; }
    int available() { return 0; }
    int read() { return -1; }
    String readStringUntil(char terminator) { (void)terminator; return ""; }
    void print(const String &s) { (void)s; }
    void print(const char* s) { (void)s; }
    void println(const String &s = "") { (void)s; }
    void println(const char* s) { (void)s; }
};

class ESP8266WiFiClass {
public:
    void mode(WiFiMode_t m) { (void)m; }
    wl_status_t begin(const char* ssid, const char *passphrase = NULL) {
        (void)ssid; (void)passphrase;
        return WL_CONNECTED;
    }
    bool softAP(const char* ssid, const char* passphrase = NULL, int channel = 1) {
        (void)ssid; (void)passphrase; (void)channel;
        return true;
    }
    wl_status_t status() { return WL_CONNECTED; }
    IPAddress localIP() { return IPAddress(192, 168, 4, 1); }
    IPAddress softAPIP() { return IPAddress(192, 168, 4, 1); }
    int8_t scanNetworks() { return 3; }
    String SSID(uint8_t i) {
        if (i == 0) return "EmbedXLab_5G";
        if (i == 1) return "NodeMCU_AP";
        return "Home_WiFi";
    }
    int32_t RSSI(uint8_t i = 0) { (void)i; return -65; }
    void disconnect(bool wifioff = false) { (void)wifioff; }
    String macAddress() { return "CC:50:E3:56:B7:71"; }
};

extern ESP8266WiFiClass WiFi;

#endif // __ESP8266WIFI_H__
