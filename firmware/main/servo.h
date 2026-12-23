#pragma once
#include "esp_err.h"
#include <stdint.h>

esp_err_t servo_init(void);
void servo_set_pulse_us(int ch, float pulse_us);   /* ch 0..3, clamped */
float servo_get_pulse_us(int ch);
void servo_set_trim_us(int ch, float trim_us);     /* NVS calibrated trim */
float servo_get_trim_us(int ch);
void servo_power_enable(bool on);
bool servo_power_enabled(void);