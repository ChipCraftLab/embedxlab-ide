#ifndef __ESP_LOG_H__
#define __ESP_LOG_H__

#include <stdio.h>

#define ESP_LOGI(tag, format, ...) printf("[I][%s] " format "\r\n", tag, ##__VA_ARGS__)
#define ESP_LOGW(tag, format, ...) printf("[W][%s] " format "\r\n", tag, ##__VA_ARGS__)
#define ESP_LOGE(tag, format, ...) printf("[E][%s] " format "\r\n", tag, ##__VA_ARGS__)
#define ESP_LOGD(tag, format, ...) printf("[D][%s] " format "\r\n", tag, ##__VA_ARGS__)

#endif
