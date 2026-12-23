#include "led.h"
#include "bfly_config.h"
#include "driver/ledc.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include <math.h>

static const char *TAG = "led";
static const ledc_channel_t CH[2] = {LEDC_CHANNEL_4, LEDC_CHANNEL_5};
static const int GPIO_PIN[2] = {PIN_LED_STRIP1, PIN_LED_STRIP2};
static int s_mode[2] = {LED_MODE_BREATHE, LED_MODE_BREATHE};
static int s_bright[2] = {60, 60};
static bool s_enable = true;

esp_err_t led_init(void)
{
    ledc_timer_config_t t = {
        .speed_mode = LEDC_LOW_SPEED_MODE,
        .duty_resolution = LEDC_TIMER_10_BIT,
        .timer_num = LEDC_TIMER_1,
        .freq_hz = 5000,
        .clk_cfg = LEDC_AUTO_CLK,
    };
    esp_err_t err = ledc_timer_config(&t);
    if (err != ESP_OK) return err;
    for (int i = 0; i < 2; i++) {
        ledc_channel_config_t c = {
            .gpio_num = GPIO_PIN[i],
            .speed_mode = LEDC_LOW_SPEED_MODE,
            .channel = CH[i],
            .timer_sel = LEDC_TIMER_1,
            .duty = 0,
            .hpoint = 0,
            .intr_type = LEDC_INTR_DISABLE,
        };
        err = ledc_channel_config(&c);
        if (err != ESP_OK) return err;
    }
    ESP_LOGI(TAG, "2x LED strip PWM 5 kHz on GPIO%d/GPIO%d", GPIO_PIN[0], GPIO_PIN[1]);
    return ESP_OK;
}

static void apply_duty(int strip, float duty01)
{
    if (duty01 < 0) duty01 = 0;
    if (duty01 > 1) duty01 = 1;
    uint32_t d = (uint32_t)(duty01 * 1023.0f);
    ledc_set_duty(LEDC_LOW_SPEED_MODE, CH[strip], d);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, CH[strip]);
}

static void led_task(void *arg)
{
    float t = 0;
    while (1) {
        float dt = 0.02f;
        t += dt;
        for (int i = 0; i < 2; i++) {
            float b = s_bright[i] / 100.0f;
            float k = 0.0f;
            if (!s_enable || s_mode[i] == LED_MODE_OFF) k = 0.0f;
            else switch (s_mode[i]) {
            case LED_MODE_STEADY: k = 1.0f; break;
            case LED_MODE_BREATHE: k = 0.5f - 0.5f * cosf(2.0f * (float)M_PI * 0.30f * t); break;
            case LED_MODE_STROBE: k = fmodf(t, 0.25f) < 0.06f ? 1.0f : 0.0f; break;
            case LED_MODE_WING: {
                float a = 0.0f;
                if (g_telem.state == BFLY_FLYING || g_telem.state == BFLY_ARMED) {
                    float ph = g_telem.phase_deg * (float)M_PI / 180.0f;
                    a = 0.18f + 0.82f * fabsf(sinf(ph));
                    if (g_telem.amp_deg < 3.0f) a = 0.12f;
                }
                k = a;
                break;
            }
            case LED_MODE_FLOW: {
                float p = 0.5f - 0.5f * cosf(2.0f * (float)M_PI * 0.8f * t + (i == 0 ? 0.0f : (float)M_PI));
                k = 0.08f + 0.92f * p;
                break;
            }
            default: k = 0.0f; break;
            }
            apply_duty(i, b * k);
        }
        vTaskDelay(pdMS_TO_TICKS(20));
    }
}

void led_start(void)
{
    xTaskCreatePinnedToCore(led_task, "led_strip", 3072, NULL, 3, NULL, 0);
}

void led_set(int strip, int mode, int bright_pct)
{
    if (strip < 0 || strip > 1) return;
    if (mode < 0) mode = 0;
    if (mode >= LED_MODE_COUNT) mode = LED_MODE_COUNT - 1;
    if (bright_pct < 0) bright_pct = 0;
    if (bright_pct > 100) bright_pct = 100;
    s_mode[strip] = mode;
    s_bright[strip] = bright_pct;
}

int led_get_mode(int strip) { return (strip >= 0 && strip < 2) ? s_mode[strip] : 0; }
int led_get_bright(int strip) { return (strip >= 0 && strip < 2) ? s_bright[strip] : 0; }
void led_set_enable(bool on) { s_enable = on; }