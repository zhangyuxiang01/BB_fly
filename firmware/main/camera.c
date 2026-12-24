/**
 * @file camera.c
 * @brief ESP32-S3 + OV3660 DVP camera driver for the Biomimetic Butterfly board.
 *
 * Connector J9 (24P, 0.5 mm FPC bottom-contact, OV3660 DVP module):
 *   1 NC        2 AGND     3 SDA       4 AVDD(2.8V)  5 SCL  6 RST
 *   7 VSYNC/IO11 8 PWDN/IO2 9 HREF/IO46 10 DVDD(1.2V) 11 DOVDD(2.8V) 12 XCLK/IO38
 *   13 D9 NC   14 D8 NC   15 DGND   16 D7/IO45  17 PCLK/IO17  18 D6/IO21
 *   19 D2/IO41 20 D5/IO48 21 D3/IO42 22 D4/IO47 23 D1/IO40 24 D0/IO39
 *   P-MOS power switch Q11 (AO3401A) is enabled by PIN_CAM_PWR (GPIO19).
 *
 * The SCCB pins are shared with the MPU6050 (I2C_SDA=8 / I2C_SCL=9).  The IMU
 * uses the new i2c_master driver on port 0; esp32-camera uses the legacy
 * SCCB driver on port 1 with the same physical pins.  camera_init() is called
 * before the flight task starts, so there is no concurrent bus traffic; after
 * init the camera only streams frames and does not poll SCCB.
 */
#include "camera.h"
#include "bfly_config.h"
#include "esp_log.h"
#include "esp_heap_caps.h"
#include "driver/ledc.h"
#include "driver/gpio.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include <string.h>

static const char *TAG = "camera";
static bool s_ready = false;
static bool s_stream_en = false;
static portMUX_TYPE s_lock = portMUX_INITIALIZER_UNLOCKED;

bool camera_is_ready(void) { return s_ready; }

void camera_set_stream_enabled(bool en)
{
    taskENTER_CRITICAL(&s_lock);
    s_stream_en = en;
    taskEXIT_CRITICAL(&s_lock);
}

bool camera_stream_enabled(void)
{
    bool v;
    taskENTER_CRITICAL(&s_lock);
    v = s_stream_en;
    taskEXIT_CRITICAL(&s_lock);
    return v;
}

esp_err_t camera_init(void)
{
    if (s_ready) return ESP_OK;

    /* Turn on the camera 3.3 V high-side switch (Q11/Q12) before esp_camera_init. */
    gpio_config_t pwr_cfg = {
        .pin_bit_mask = 1ULL << PIN_CAM_PWR,
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };
    gpio_config(&pwr_cfg);
    gpio_set_level(PIN_CAM_PWR, 1);
    vTaskDelay(pdMS_TO_TICKS(20));

    camera_config_t cfg;
    memset(&cfg, 0, sizeof(cfg));
    cfg.pin_pwdn    = PIN_CAM_PWDN;
    cfg.pin_reset   = PIN_CAM_RESET;
    cfg.pin_xclk    = PIN_CAM_XCLK;
    cfg.pin_sccb_sda = PIN_I2C_SDA;
    cfg.pin_sccb_scl = PIN_I2C_SCL;
    cfg.pin_d0      = PIN_CAM_D0;
    cfg.pin_d1      = PIN_CAM_D1;
    cfg.pin_d2      = PIN_CAM_D2;
    cfg.pin_d3      = PIN_CAM_D3;
    cfg.pin_d4      = PIN_CAM_D4;
    cfg.pin_d5      = PIN_CAM_D5;
    cfg.pin_d6      = PIN_CAM_D6;
    cfg.pin_d7      = PIN_CAM_D7;
    cfg.pin_vsync   = PIN_CAM_VSYNC;
    cfg.pin_href    = PIN_CAM_HREF;
    cfg.pin_pclk    = PIN_CAM_PCLK;

    cfg.xclk_freq_hz = 20000000;          /* OV3660 DVP reliable at 20 MHz */
    cfg.ledc_timer   = LEDC_TIMER_1;      /* servo uses LEDC_TIMER_0 */
    cfg.ledc_channel = LEDC_CHANNEL_4;    /* servo uses channels 0..3 */
    cfg.pixel_format = PIXFORMAT_JPEG;
    cfg.frame_size   = FRAMESIZE_VGA;     /* 640x480, good balance for WiFi MJPEG */
    cfg.jpeg_quality = 12;                /* 0..63, lower = better */
    cfg.fb_count     = 2;
    cfg.grab_mode    = CAMERA_GRAB_LATEST;
#if CONFIG_SPIRAM
    cfg.fb_location  = CAMERA_FB_IN_PSRAM;
#else
    cfg.fb_location  = CAMERA_FB_IN_DRAM;
    cfg.frame_size   = FRAMESIZE_QVGA;
#endif
    cfg.sccb_i2c_port = 1;                /* legacy SCCB on port 1, shared pins */

    esp_err_t err = esp_camera_init(&cfg);
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "esp_camera_init failed: 0x%x (check J9 / OV3660 module)", err);
        return err;
    }

    sensor_t *s = esp_camera_sensor_get();
    if (s) {
        if (s->id.PID == OV3660_PID) {
            ESP_LOGI(TAG, "OV3660 detected (PID=0x%02x)", s->id.PID);
        } else {
            ESP_LOGW(TAG, "camera PID=0x%02x (expected OV3660 0x%02x)", s->id.PID, OV3660_PID);
        }
        s->set_framesize(s, cfg.frame_size);
        s->set_quality(s, cfg.jpeg_quality);
        s->set_brightness(s, 0);
        s->set_contrast(s, 0);
        s->set_saturation(s, 0);
        s->set_hmirror(s, 0);
        s->set_vflip(s, 0);
    }
    s_ready = true;
    s_stream_en = true;
    ESP_LOGI(TAG, "camera ready, frame=%dx%d, fb=%d, psram=%d",
             cfg.frame_size == FRAMESIZE_VGA ? 640 : 320,
             cfg.frame_size == FRAMESIZE_VGA ? 480 : 240,
             cfg.fb_count, (int)cfg.fb_location);
    return ESP_OK;
}

camera_fb_t *camera_capture(void)
{
    if (!s_ready) {
        if (camera_init() != ESP_OK) return NULL;
    }
    return esp_camera_fb_get();
}

void camera_return_frame(camera_fb_t *fb)
{
    if (fb) esp_camera_fb_return(fb);
}
