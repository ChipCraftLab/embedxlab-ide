#ifndef __ESP8266HTTPCLIENT_H__
#define __ESP8266HTTPCLIENT_H__

#include "ESP8266WiFi.h"
#include "WiFiClient.h"

#define HTTP_CODE_OK 200

class HTTPClient {
public:
    HTTPClient() {}
    ~HTTPClient() {}

    bool begin(WiFiClient &client, const String &url) { (void)client; (void)url; return true; }
    bool begin(const String &url) { (void)url; return true; }
    void end() {}

    int GET() { return HTTP_CODE_OK; }
    int POST(const String &payload) { (void)payload; return HTTP_CODE_OK; }
    void addHeader(const String &name, const String &value) { (void)name; (void)value; }
    String getString() { return "{\"status\":\"ok\",\"temperature\":24.5,\"humidity\":55.0}"; }
};

#endif
