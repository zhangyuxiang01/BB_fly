#pragma once
#include "bfly_config.h"

typedef struct {
    float flap_f_min;
    float flap_f_max;
    float amp_base_deg;
    float amp_trim_range_deg;
    float deg_to_us;        /* us per mechanical degree */
    float phase_gain_deg;   /* extra phase (deg) per full yaw */
    float roll_diff_deg;
    float tail_pitch_deg;
    float tail_roll_deg;
    float imu_assist;       /* 0..1 */
    int8_t polarity[SERVO_COUNT];
    float vbat_gain;
} bfly_params_t;

extern bfly_params_t g_params;
extern volatile bfly_telem_t g_telem;

esp_err_t flight_init(void);
void flight_start(void);
void flight_request_arm(bool arm);
void flight_kill(void);
void flight_request_calibrate(void);
bfly_state_t flight_state(void);
void flight_set_attitude_assist(float assist);
void flight_save_trims(void);