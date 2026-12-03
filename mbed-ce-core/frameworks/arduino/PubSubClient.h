#ifndef __PUBSUBCLIENT_H__
#define __PUBSUBCLIENT_H__

#include "Arduino.h"
#include "WiFiClient.h"

typedef void (*MQTT_CALLBACK_SIGNATURE)(char*, uint8_t*, unsigned int);

class PubSubClient {
private:
    WiFiClient* _client;
public:
    PubSubClient() : _client(NULL) {}
    PubSubClient(WiFiClient& client) : _client(&client) {}

    PubSubClient& setServer(const char * domain, uint16_t port) { (void)domain; (void)port; return *this; }
    PubSubClient& setServer(IPAddress ip, uint16_t port) { (void)ip; (void)port; return *this; }
    PubSubClient& setCallback(MQTT_CALLBACK_SIGNATURE callback) { (void)callback; return *this; }

    bool connect(const char *id) { (void)id; return true; }
    bool connect(const char *id, const char *user, const char *pass) { (void)id; (void)user; (void)pass; return true; }
    void disconnect() {}
    bool publish(const char* topic, const char* payload) { (void)topic; (void)payload; return true; }
    bool publish(const char* topic, const uint8_t * payload, unsigned int plength) { (void)topic; (void)payload; (void)plength; return true; }
    bool subscribe(const char* topic) { (void)topic; return true; }
    bool loop() { return true; }
    bool connected() { return true; }
    int state() { return 0; }
};

#endif
