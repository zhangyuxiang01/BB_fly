/**
 * Biomimetic Butterfly — main entry
 * ESP32-S3-WROOM-1 | MPU6050 | CH9102X | CLS6336HV x4 | 1S LiPo 720mAh
 */
#include "bfly_config.h"
#include "flight.h"
#include "servo.h"
#include "imu.h"
#include "battery.h"
#include "rc.h"
#include "web.h"
#include "led.h"
#include "camera.h"
#include "nvs_flash.h"
#include "driver/gpio.h"
#include "driver/uart.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include <stdio.h>
#include <string.h>
#include <stdlib.h>

static const char *TAG = "main";

static void led_task(void *arg)
{
    gpio_config_t io = {.pin_bit_mask = 1ULL << PIN_STATUS_LED, .mode = GPIO_MODE_OUTPUT};
    gpio_config(&io);
    while (1) {
        bfly_state_t st = flight_state();
        int period = (st == BFLY_DISARMED) ? 1000 : (st == BFLY_FLYING ? 100 : 250);
        gpio_set_level(PIN_STATUS_LED, 1); vTaskDelay(pdMS_TO_TICKS(period / 2));
        gpio_set_level(PIN_STATUS_LED, 0); vTaskDelay(pdMS_TO_TICKS(period / 2));
    }
}

static void console_task(void *arg)
{
    char line[96]; int n = 0;
    printf("\nButterfly> ");
    while (1) {
        int c = getchar();
        if (c == EOF) { vTaskDelay(pdMS_TO_TICKS(20)); continue; }
        if (c == '\r' || c == '\n') {
            line[n] = 0; printf("\n");
            if (n > 0) {
                if (!strcmp(line, "help")) {
                    printf("commands: status arm disarm kill cal trim <ch 0-3> <us> save servo <ch> <us> neutral batt curr imu reboot\n");
                } else if (!strcmp(line, "status")) {
                    const bfly_telem_t *t = &g_telem;
                    printf("state=%d src=%d vbat=%.2fV cur=%.2fA oc=%d trips=%u hz=%.2f amp=%.1f roll=%.1f pitch=%.1f servo=[%.0f %.0f %.0f %.0f] pkts=%u/%u loop=%uus\n",
                           t->state, t->src, t->vbat, t->servo_curr_a, t->overcurrent ? 1 : 0, (unsigned)t->stall_trips, t->flap_hz, t->amp_deg, t->imu.roll_deg, t->imu.pitch_deg,
                           t->servo_us[0], t->servo_us[1], t->servo_us[2], t->servo_us[3],
                           (unsigned)t->packets_ok, (unsigned)t->packets_bad, (unsigned)t->loop_us);
                } else if (!strcmp(line, "arm")) { flight_request_arm(true); printf("arm requested\n"); }
                else if (!strcmp(line, "disarm") || !strcmp(line, "kill")) { flight_kill(); printf("disarmed\n"); }
                else if (!strcmp(line, "cal")) { flight_request_calibrate(); printf("calibrating\n"); }
                else if (!strcmp(line, "save")) { flight_save_trims(); printf("saved to NVS\n"); }
                else if (!strcmp(line, "neutral")) { for (int i = 0; i < 4; i++) servo_set_pulse_us(i, SERVO_NEUTRAL_US); printf("neutral\n"); }
                else if (!strcmp(line, "batt")) { printf("vbat=%.2fV adc=%.3fV (1S 3.0-4.35V, cutoff %.2fV)\n", battery_read_volts(), battery_adc_raw_volts(), VBAT_CUTOFF_V); }
                else if (!strcmp(line, "curr")) { printf("servo current=%.2fA overcurrent=%d trips=%u threshold=%.2fA\n", battery_read_servo_current(), g_telem.overcurrent ? 1 : 0, (unsigned)g_telem.stall_trips, SERVO_STALL_CURRENT_A); }
                else if (!strcmp(line, "imu")) { const imu_data_t *d = imu_get(); printf("roll=%.2f pitch=%.2f yaw_rate=%.2f T=%.1f\n", d->roll_deg, d->pitch_deg, d->yaw_rate_dps, d->temp_c); }
                else if (!strncmp(line, "trim ", 5)) { int ch; float us; if (sscanf(line + 5, "%d %f", &ch, &us) == 2) { servo_set_trim_us(ch, us); printf("trim ch%d = %+.1f us (save to persist)\n", ch, us); } }
                else if (!strncmp(line, "servo ", 6)) { int ch; float us; if (sscanf(line + 6, "%d %f", &ch, &us) == 2) { servo_power_enable(true); servo_set_pulse_us(ch, us); printf("servo ch%d = %.0f us\n", ch, us); } }
                else if (!strcmp(line, "reboot")) { esp_restart(); }
                else printf("unknown: %s (try help)\n", line);
            }
            n = 0; printf("Butterfly> ");
        } else if (c == 0x7f || c == '\b') { if (n > 0) n--; }
        else if (n < (int)sizeof(line) - 1) { line[n++] = (char)c; putchar(c); }
    }
}

void app_main(void)
{
    esp_err_t err = nvs_flash_init();
    if (err == ESP_ERR_NVS_NO_FREE_PAGES || err == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        err = nvs_flash_init();
    }
    ESP_ERROR_CHECK(err);

    ESP_LOGI(TAG, "=== Biomimetic Butterfly boot ===");
    ESP_ERROR_CHECK(flight_init());
    ESP_ERROR_CHECK(led_init());
    led_start();
    ESP_ERROR_CHECK(web_start());       /* WiFi AP first, channel 1 */
    if (camera_init() != ESP_OK) ESP_LOGW(TAG, "OV3660 camera not detected; web UI will show offline");
    rc_espnow_start();                  /* default: CyberBrick remote */
    rc_ibus_start();                    /* optional: FlySky i6X on iBUS */
    flight_start();
    xTaskCreate(led_task, "led", 2048, NULL, 4, NULL);
    xTaskCreate(console_task, "console", 4096, NULL, 6, NULL);
    ESP_LOGI(TAG, "ready: getchar console on CH9102X (115200), web http://192.168.4.1");
}
