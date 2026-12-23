/**
 * @file rc_ibus.c
 * @brief FlySky i6X + FS-iA6B / FS-iA10B receiver, FlySky iBUS protocol.
 *
 *        UART 115200 8N1, 32-byte frame:
 *          0x20 0x40 | 14 channels x 16-bit little-endian (bytes 2..29)
 *          | checksum low (byte 30) | checksum high (byte 31)
 *        checksum = 0xFFFF - sum(bytes[0..29])
 *
 *        AETR channel map (i6X default):
 *          ch1 roll, ch2 pitch, ch3 throttle, ch4 yaw,
 *          ch5 arm (>1500), ch6 kill (low <1150 = emergency stop)
 *          amp_trim = 0 (optional ch7 can be mapped later for iA10B).
 */
#include "rc.h"
#include "driver/uart.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"
#include "esp_timer.h"
#include <string.h>

static const char *TAG = "rc_ibus";

#define IBUS_FRAME_LEN 32

static uint8_t s_buf[IBUS_FRAME_LEN];
static int s_len;
static uint16_t s_ch[14];
static volatile bool s_fresh;
static portMUX_TYPE s_mux = portMUX_INITIALIZER_UNLOCKED;

static void ibus_task(void *arg)
{
    (void)arg;
    uint8_t b;
    while (1) {
        int n = uart_read_bytes(UART_NUM_1, &b, 1, pdMS_TO_TICKS(20));
        if (n <= 0) continue;

        if (s_len == 0) {
            if (b == 0x20) s_buf[s_len++] = b;
            continue;
        }
        if (s_len == 1) {
            if (b == 0x40) {
                s_buf[s_len++] = b;
            } else {
                s_len = 0;
                if (b == 0x20) { s_buf[0] = 0x20; s_len = 1; }
            }
            continue;
        }

        s_buf[s_len++] = b;
        if (s_len < IBUS_FRAME_LEN) continue;

        uint16_t sum = 0;
        for (int i = 0; i < 30; i++) sum += s_buf[i];
        uint16_t crc_expected = (uint16_t)(0xFFFF - sum);
        uint16_t crc_rx = (uint16_t)s_buf[30] | ((uint16_t)s_buf[31] << 8);
        if (crc_rx == crc_expected) {
            uint16_t ch[14];
            for (int i = 0; i < 14; i++) {
                ch[i] = (uint16_t)s_buf[2 + i * 2] | ((uint16_t)s_buf[3 + i * 2] << 8);
            }
            portENTER_CRITICAL(&s_mux);
            memcpy(s_ch, ch, sizeof(s_ch));
            s_fresh = true;
            portEXIT_CRITICAL(&s_mux);
        } else {
            g_telem.packets_bad++;
        }
        s_len = 0;
    }
}

static float norm_ch(uint16_t v)
{
    float f = ((float)v - 1500.0f) / 500.0f;
    if (f > 1.0f) f = 1.0f;
    if (f < -1.0f) f = -1.0f;
    if (f > -0.04f && f < 0.04f) f = 0.0f;
    return f;
}

static void ibus_poll_task(void *arg)
{
    (void)arg;
    while (1) {
        bool fresh = false;
        uint16_t ch[14];
        portENTER_CRITICAL(&s_mux);
        if (s_fresh) {
            s_fresh = false;
            memcpy(ch, s_ch, sizeof(ch));
            fresh = true;
        }
        portEXIT_CRITICAL(&s_mux);

        if (fresh) {
            rc_cmd_t c = {0};
            c.roll     = norm_ch(ch[0]);
            c.pitch    = norm_ch(ch[1]);
            c.throttle = ((float)ch[2] - 1000.0f) / 1000.0f;
            if (c.throttle < 0.0f) c.throttle = 0.0f;
            if (c.throttle > 1.0f) c.throttle = 1.0f;
            c.yaw      = norm_ch(ch[3]);
            c.arm      = ch[4] > 1500;
            c.kill     = ch[5] < 1150;          /* ch6 low = emergency stop */
            c.amp_trim = 0.0f;
            c.stamp_ms = (uint32_t)(esp_timer_get_time() / 1000);
            rc_update(BFLY_SRC_IBUS, &c);
            g_telem.packets_ok++;
        }
        vTaskDelay(pdMS_TO_TICKS(10));
    }
}

esp_err_t rc_ibus_start(void)
{
    uart_config_t cfg = {
        .baud_rate = 115200,
        .data_bits = UART_DATA_8_BITS,
        .parity = UART_PARITY_DISABLE,
        .stop_bits = UART_STOP_BITS_1,
        .flow_ctrl = UART_HW_FLOWCTRL_DISABLE,
        .source_clk = UART_SCLK_DEFAULT,
    };
    ESP_ERROR_CHECK(uart_driver_install(UART_NUM_1, 512, 0, 0, NULL, 0));
    ESP_ERROR_CHECK(uart_param_config(UART_NUM_1, &cfg));
    ESP_ERROR_CHECK(uart_set_pin(UART_NUM_1, UART_PIN_NO_CHANGE, PIN_IBUS_RX, UART_PIN_NO_CHANGE, UART_PIN_NO_CHANGE));
    xTaskCreate(ibus_task, "ibus_rx", 3072, NULL, 12, NULL);
    xTaskCreate(ibus_poll_task, "ibus_map", 2560, NULL, 10, NULL);
    ESP_LOGI(TAG, "iBUS 32-byte UART1 RX=GPIO%d @115200", PIN_IBUS_RX);
    return ESP_OK;
}