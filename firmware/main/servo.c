#include "servo.h"
#include "bfly_config.h"
#include "driver/ledc.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include <math.h>

static const char *TAG = "servo";
static float s_pulse_us[SERVO_COUNT];
static float s_trim_us[SERVO_COUNT];
static bool  s_power = false;

static const ledc_channel_t CH[SERVO_COUNT] = {
    LEDC_CHANNEL_0, LEDC_CHANNEL_1, LEDC_CHANNEL_2, LEDC_CHANNEL_3
};
static const int GPIO[SERVO_COUNT] = {
    PIN_SERVO1, PIN_SERVO2, PIN_SERVO3, PIN_SERVO4
};

esp_err_t servo_init(void)
{
    /* High-side P-MOSFET gate is pulled up by R25 -> servos are off at reset. */
    gpio_config_t io = {
        .pin_bit_mask = 1ULL << PIN_SERVO_PWR_EN,
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_ENABLE,
    };
    gpio_config(&io);
    gpio_set_level(PIN_SERVO_PWR_EN, 0);

    ledc_timer_config_t t = {
        .speed_mode = LEDC_LOW_SPEED_MODE,
        .duty_resolution = SERVO_LEDC_RES,
        .timer_num = LEDC_TIMER_0,
        .freq_hz = SERVO_PWM_HZ,
        .clk_cfg = LEDC_AUTO_CLK,
    };
    esp_err_t err = ledc_timer_config(&t);
    if (err != ESP_OK) { ESP_LOGE(TAG, "timer config: %s", esp_err_to_name(err)); return err; }

    for (int i = 0; i < SERVO_COUNT; i++) {
        ledc_channel_config_t c = {
            .gpio_num = GPIO[i],
            .speed_mode = LEDC_LOW_SPEED_MODE,
            .channel = CH[i],
            .timer_sel = LEDC_TIMER_0,
            .duty = 0,
            .hpoint = 0,
            .intr_type = LEDC_INTR_DISABLE,
        };
        err = ledc_channel_config(&c);
        if (err != ESP_OK) { ESP_LOGE(TAG, "ch%d config: %s", i, esp_err_to_name(err)); return err; }
        s_pulse_us[i] = SERVO_NEUTRAL_US;
        s_trim_us[i] = 0.0f;
        servo_set_pulse_us(i, SERVO_NEUTRAL_US);
    }
    ESP_LOGI(TAG, "servo PWM %d Hz, neutral %.0f us", SERVO_PWM_HZ, SERVO_NEUTRAL_US);
    return ESP_OK;
}

void servo_set_pulse_us(int ch, float pulse_us)
{
    if (ch < 0 || ch >= SERVO_COUNT) return;
    if (pulse_us < SERVO_SAFE_MIN_US) pulse_us = SERVO_SAFE_MIN_US;
    if (pulse_us > SERVO_SAFE_MAX_US) pulse_us = SERVO_SAFE_MAX_US;
    s_pulse_us[ch] = pulse_us;
    float p = pulse_us + s_trim_us[ch];
    if (p < SERVO_MIN_US) p = SERVO_MIN_US;
    if (p > SERVO_MAX_US) p = SERVO_MAX_US;
    uint32_t duty = (uint32_t)lroundf(p / SERVO_PERIOD_US * 65535.0f);
    if (duty > 65535) duty = 65535;
    ledc_set_duty(LEDC_LOW_SPEED_MODE, CH[ch], duty);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, CH[ch]);
}

float servo_get_pulse_us(int ch)
{
    if (ch < 0 || ch >= SERVO_COUNT) return 0;
    return s_pulse_us[ch];
}

void servo_set_trim_us(int ch, float trim_us)
{
    if (ch < 0 || ch >= SERVO_COUNT) return;
    if (trim_us < -150.0f) trim_us = -150.0f;
    if (trim_us >  150.0f) trim_us =  150.0f;
    s_trim_us[ch] = trim_us;
}

float servo_get_trim_us(int ch)
{
    if (ch < 0 || ch >= SERVO_COUNT) return 0;
    return s_trim_us[ch];
}

void servo_power_enable(bool on)
{
    s_power = on;
    gpio_set_level(PIN_SERVO_PWR_EN, on ? 1 : 0);
}

bool servo_power_enabled(void) { return s_power; }