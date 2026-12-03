#ifndef __ESP8266WEBSERVER_H__
#define __ESP8266WEBSERVER_H__

#include "ESP8266WiFi.h"
#include <functional>
#include <map>

typedef enum {
    HTTP_GET = 1,
    HTTP_POST = 2,
    HTTP_DELETE = 4,
    HTTP_PUT = 8,
    HTTP_ANY = 15
} HTTPMethod;

class ESP8266WebServer {
public:
    typedef std::function<void(void)> THandlerFunction;

    ESP8266WebServer(int port = 80) { (void)port; }
    void begin() {}
    void stop() {}
    void handleClient() {}
    void on(const String &uri, THandlerFunction handler) { (void)uri; (void)handler; }
    void on(const char *uri, THandlerFunction handler) { (void)uri; (void)handler; }
    void on(const String &uri, HTTPMethod method, THandlerFunction handler) { (void)uri; (void)method; (void)handler; }
    void on(const char *uri, HTTPMethod method, THandlerFunction handler) { (void)uri; (void)method; (void)handler; }
    void onNotFound(THandlerFunction fn) { (void)fn; }
    void send(int code, const char* content_type = NULL, const String& content = String("")) {
        (void)code; (void)content_type; (void)content;
    }
    void sendHeader(const String& name, const String& value, bool first = false) {
        (void)name; (void)value; (void)first;
    }
    void sendHeader(const char* name, const char* value, bool first = false) {
        (void)name; (void)value; (void)first;
    }
    bool hasArg(const String& name) { (void)name; return false; }
    String arg(const String& name) { (void)name; return ""; }
    String arg(int i) { (void)i; return ""; }
    String argName(int i) { (void)i; return ""; }
    int args() { return 0; }
    String uri() { return "/"; }
};

#endif // __ESP8266WEBSERVER_H__
