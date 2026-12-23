#include "flight.h"
#include "servo.h"
#include "imu.h"
#include "battery.h"
#include "rc.h"
#include "nvs_flash.h"
#include "nvs.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include <math.h>
#include <string.h>

static const char *TAG = "flight";

bfly_params_t g_params = {
    .flap_f_min = FLAP_F_MIN_HZ,
    .flap_f_max = FLAP_F_MAX_HZ,
    .amp_base_deg = 46.0f,
    .amp_trim_range_deg = 14.0f,
    .deg_to_us = 8.333f,          /* 120 deg over 1000 us, CLS6336HV 1520 us neutral */
    .phase_gain_deg = 28.0f,
    .roll_diff_deg = 14.0f,
    .tail_pitch_deg = 30.0f,
    .tail_roll_deg = 22.0f,
    .imu_assist = 0.35f,
    .polarity = {+1, -1, +1, -1},
    .vbat_gain = 1.0f,
};

volatile bfly_telem_t g_telem;
static volatile bfly_state_t s_state = BFLY_DISARMED;
static volatile bool s_arm_req = false;
static float s_phase;
static float s_failsafe_ramp = 1.0f;
static float s_flap_hz;
static float s_amp_deg;
static float s_phase_off_deg;
static uint32_t s_state_since;
static int64_t s_last_us;
static bool  s_overcurrent;
static int64_t s_over_since_us;
static int64_t s_under_since_us;
static uint32_t s_stall_trips;
static float s_servo_curr_a;

static void save_trims_nvs(void)
{
    nvs_handle_t h;
    if (nvs_open("bfly", NVS_READWRITE, &h) != ESP_OK) return;
    float trims[SERVO_COUNT];
    for (int i = 0; i < SERVO_COUNT; i++) trims[i] = servo_get_trim_us(i);
    nvs_set_blob(h, "trim", trims, sizeof(trims));
    float p[5] = {g_params.flap_f_min, g_params.flap_f_max, g_params.amp_base_deg,
                  g_params.imu_assist, g_params.vbat_gain};
    nvs_set_blob(h, "params", p, sizeof(p));
    nvs_commit(h);
    nvs_close(h);
}

static void load_nvs(void)
{
    nvs_handle_t h;
    if (nvs_open("bfly", NVS_READONLY, &h) != ESP_OK) return;
    float trims[SERVO_COUNT]; size_t sz = sizeof(trims);
    if (nvs_get_blob(h, "trim", trims, &sz) == ESP_OK && sz == sizeof(trims))
        for (int i = 0; i < SERVO_COUNT; i++) servo_set_trim_us(i, trims[i]);
    float p[5]; sz = sizeof(p);
    if (nvs_get_blob(h, "params", p, &sz) == ESP_OK && sz == sizeof(p)) {
        g_params.flap_f_min = p[0] > 0.5f && p[0] < 8 ? p[0] : g_params.flap_f_min;
        g_params.flap_f_max = p[1] > 2 && p[1] <= 16 ? p[1] : g_params.flap_f_max;
        g_params.amp_base_deg = p[2] > 5 && p[2] < 65 ? p[2] : g_params.amp_base_deg;
        g_params.imu_assist = p[3] >= 0 && p[3] <= 1 ? p[3] : g_params.imu_assist;
        g_params.vbat_gain = p[4] > 0.7f && p[4] < 1.3f ? p[4] : g_params.vbat_gain;
        battery_set_calibration(g_params.vbat_gain);
    }
    nvs_close(h);
}

esp_err_t flight_init(void)
{
    memset((void *)&g_telem, 0, sizeof(g_telem));
    esp_err_t err = servo_init();
    if (err != ESP_OK) return err;
    err = imu_init();
    if (err != ESP_OK) {
        ESP_LOGW(TAG, "IMU unavailable (%s), continuing without attitude", esp_err_to_name(err));
    }
    battery_init();
    rc_init();
    load_nvs();
    g_telem.state = BFLY_DISARMED;
    s_state_since = (uint32_t)(esp_timer_get_time() / 1000);
    return ESP_OK;
}

void flight_request_arm(bool arm) { s_arm_req = arm; }
void flight_kill(void) { s_arm_req = false; s_state = BFLY_DISARMED; servo_power_enable(false); }

void flight_request_calibrate(void)
{
    if (s_state != BFLY_DISARMED) return;
    s_state = BFLY_CALIBRATING;
    s_state_since = (uint32_t)(esp_timer_get_time() / 1000);
}

void flight_set_attitude_assist(float assist)
{
    if (assist < 0) assist = 0;
    if (assist > 1) assist = 1;
    g_params.imu_assist = assist;
    save_trims_nvs();
}

void flight_save_trims(void) { save_trims_nvs(); }
bfly_state_t flight_state(void) { return s_state; }

static float clampf(float v, float lo, float hi) { return v < lo ? lo : (v > hi ? hi : v); }

static void set_all_neutral(void)
{
    for (int i = 0; i < SERVO_COUNT; i++) servo_set_pulse_us(i, SERVO_NEUTRAL_US);
}

static void update_telem(uint32_t now, int64_t loop_us)
{
    g_telem.state = s_state;
    g_telem.flap_hz = s_flap_hz;
    g_telem.amp_deg = s_amp_deg;
    g_telem.phase_deg = s_phase_off_deg;
    for (int i = 0; i < SERVO_COUNT; i++) g_telem.servo_us[i] = servo_get_pulse_us(i);
    const imu_data_t *im = imu_get();
    g_telem.imu = *im;
    g_telem.vbat = battery_last_volts();
    g_telem.servo_curr_a = s_servo_curr_a;
    g_telem.overcurrent = s_overcurrent;
    g_telem.stall_trips = s_stall_trips;
    g_telem.uptime_ms = now;
    g_telem.loop_us = (uint32_t)loop_us;
}

static void flight_task(void *arg)
{
    int64_t last = esp_timer_get_time();
    s_last_us = last;
    uint32_t telem_div = 0;
    while (1) {
        int64_t now_us = esp_timer_get_time();
        float dt = (now_us - last) * 1e-6f;
        if (dt < 0.0005f) dt = 0.0005f;
        if (dt > 0.05f) dt = 0.05f;
        last = now_us;
        int64_t t0 = now_us;
        uint32_t now = (uint32_t)(now_us / 1000);

        /* ---- sensors ---- */
        if (imu_present()) imu_update(dt);
        if (telem_div % 10 == 0) battery_read_volts();
        float vbat = battery_last_volts();

        /* ---- servo current / stall protection (INA180A2 + 10 mOhm shunt) ---- */
        s_servo_curr_a = servo_power_enabled() ? battery_read_servo_current() : 0.0f;
        if (s_servo_curr_a >= SERVO_STALL_CURRENT_A) {
            if (s_over_since_us == 0) s_over_since_us = now_us;
            if (!s_overcurrent && (now_us - s_over_since_us) >= (int64_t)SERVO_STALL_DEBOUNCE_MS * 1000) {
                s_overcurrent = true;
                s_stall_trips++;
                s_arm_req = false;
                s_state = BFLY_DISARMED;
                s_state_since = now;
                servo_power_enable(false);
                ESP_LOGE(TAG, "STALL %.2f A -> servo power cut (trip #%u)", s_servo_curr_a, (unsigned)s_stall_trips);
            }
        } else {
            s_over_since_us = 0;
        }
        if (s_overcurrent) {
            if (s_servo_curr_a < SERVO_STALL_RESET_A) {
                if (s_under_since_us == 0) s_under_since_us = now_us;
                else if ((now_us - s_under_since_us) >= (int64_t)SERVO_STALL_RESET_MS * 1000) {
                    s_overcurrent = false;
                    s_under_since_us = 0;
                    ESP_LOGI(TAG, "overcurrent cleared, re-arm allowed");
                }
            } else {
                s_under_since_us = 0;
            }
        }

        /* ---- pilot command ---- */
        rc_cmd_t cmd;
        bool fresh = rc_get_active(now, &cmd);
        if (!fresh) {
            memset(&cmd, 0, sizeof(cmd));
            cmd.src = BFLY_SRC_NONE;
        }
        if (cmd.kill) s_arm_req = false;
        if (s_arm_req && cmd.arm) { /* external request keeps it armed */ }
        else if (!cmd.arm && fresh) s_arm_req = false;

        /* ---- state machine ---- */
        switch (s_state) {
        case BFLY_DISARMED:
            if (s_arm_req && cmd.arm && fresh && cmd.throttle < 0.05f && vbat > VBAT_CUTOFF_V && !s_overcurrent) {
                s_state = BFLY_ARMED; s_state_since = now; s_failsafe_ramp = 1.0f;
                s_phase = 0;
                ESP_LOGI(TAG, "ARMED (src=%d, vbat=%.2f)", cmd.src, vbat);
            }
            break;
        case BFLY_ARMED:
            if (cmd.kill || vbat < VBAT_CUTOFF_V || s_overcurrent || !cmd.arm) { s_state = BFLY_DISARMED; s_state_since = now; ESP_LOGW(TAG, "DISARMED from ARMED"); }
            else if (cmd.throttle > 0.08f) { s_state = BFLY_FLYING; s_state_since = now; ESP_LOGI(TAG, "FLYING"); }
            break;
        case BFLY_FLYING:
            if (cmd.kill || vbat < VBAT_CUTOFF_V || s_overcurrent) { s_state = BFLY_DISARMED; s_state_since = now; ESP_LOGW(TAG, "DISARMED (kill/lowbat/overcurrent)"); }
            else if (!fresh) { s_state = BFLY_FAILSAFE; s_state_since = now; s_failsafe_ramp = 1.0f; ESP_LOGW(TAG, "FAILSAFE: signal lost"); }
            else if (!cmd.arm) { s_state = BFLY_DISARMED; s_state_since = now; ESP_LOGI(TAG, "DISARMED by pilot"); }
            break;
        case BFLY_FAILSAFE:
            s_failsafe_ramp -= dt / 0.6f;
            if (fresh && cmd.arm) { s_state = BFLY_FLYING; s_state_since = now; s_failsafe_ramp = 1.0f; ESP_LOGI(TAG, "RECOVERED"); }
            else if (s_failsafe_ramp <= 0.0f) { s_state = BFLY_DISARMED; s_state_since = now; ESP_LOGW(TAG, "FAILSAFE -> DISARMED"); }
            break;
        case BFLY_CALIBRATING:
            set_all_neutral();
            if (now - s_state_since > 1500) { s_state = BFLY_DISARMED; s_state_since = now; ESP_LOGI(TAG, "Calibration done"); }
            break;
        }

        bool power = (s_state != BFLY_DISARMED);
        if (servo_power_enabled() != power) servo_power_enable(power);

        /* ---- mixer ---- */
        const imu_data_t *im = imu_get();
        if (s_state == BFLY_ARMED || s_state == BFLY_FLYING || s_state == BFLY_FAILSAFE) {
            float thr = clampf(cmd.throttle, 0, 1) * s_failsafe_ramp;
            float hz = g_params.flap_f_min + thr * (g_params.flap_f_max - g_params.flap_f_min);
            float amp = g_params.amp_base_deg + cmd.amp_trim * g_params.amp_trim_range_deg
                        + 6.0f * thr + im->roll_deg * 0.0f;
            amp = clampf(amp, 8.0f, FLAP_AMP_MAX_DEG);
            s_phase += 2.0f * (float)M_PI * hz * dt;
            if (s_phase > 2.0f * (float)M_PI) s_phase -= 2.0f * (float)M_PI;
            float phase_off = cmd.yaw * g_params.phase_gain_deg * (float)M_PI / 180.0f;
            float roll_deg = cmd.roll * g_params.roll_diff_deg;
            float left_deg  = g_params.polarity[0] * (amp * sinf(s_phase) + roll_deg);
            float right_deg = g_params.polarity[1] * (amp * sinf(s_phase + (float)M_PI + phase_off) - roll_deg);

            float assist = g_params.imu_assist;
            float tail_pitch = cmd.pitch * g_params.tail_pitch_deg + assist * im->pitch_deg * 0.6f;
            float tail_roll  = -assist * im->roll_deg * 0.6f + cmd.roll * 4.0f;

            servo_set_pulse_us(0, SERVO_NEUTRAL_US + left_deg  * g_params.deg_to_us);
            servo_set_pulse_us(1, SERVO_NEUTRAL_US + right_deg * g_params.deg_to_us);
            servo_set_pulse_us(2, SERVO_NEUTRAL_US + g_params.polarity[2] * tail_pitch * g_params.deg_to_us);
            servo_set_pulse_us(3, SERVO_NEUTRAL_US + g_params.polarity[3] * tail_roll  * g_params.deg_to_us);
            s_flap_hz = hz; s_amp_deg = amp; s_phase_off_deg = phase_off * 57.29578f;
        } else {
            set_all_neutral();
            s_flap_hz = 0; s_amp_deg = 0; s_phase_off_deg = 0;
        }

        if (++telem_div % (LOOP_HZ / TELEM_HZ) == 0) {
            update_telem(now, esp_timer_get_time() - t0);
            telem_div = 0;
        }
        vTaskDelay(pdMS_TO_TICKS(1000 / LOOP_HZ));
    }
}

void flight_start(void)
{
    xTaskCreatePinnedToCore(flight_task, "flight", 6144, NULL, 18, NULL, 0);
}
