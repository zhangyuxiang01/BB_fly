#pragma once
#include "esp_err.h"

esp_err_t battery_init(void);
/** Sample averaged battery voltage (V) and update low-battery flags. */
float battery_read_volts(void);
float battery_last_volts(void);
float battery_adc_raw_volts(void);
/** Read servo bus current (A) from INA180 + 10 mOhm shunt on GPIO1/ADC1_CH0. */
float battery_read_servo_current(void);
void  battery_set_calibration(float gain);
