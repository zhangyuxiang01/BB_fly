/**
 * @file rc_espnow.c
 * @brief ESP-NOW receiver for the CyberBrick remote running our relay firmware
 *        (firmware/cyberbrick_tx/*.py).
 *
 * Wire format (little-endian, packed, 22 bytes):
 *   u8  magic[2] = 'C','B'
 *   u8  version   = 1
 *   u8  flags     bit0 arm, bit1 kill
 *   i16 l1, l2, l3, r1, r2, r3   (l2/l3/r2/r3 sticks -1000..1000, r1 slider 0..1000, l1 -1/0/1)
 *   u8  k1
 *   u8  reserved
 *   u16 seq
 *   u16 crc16     CRC-16/CCITT-FALSE over first 20 bytes (including seq)
 */
#include "rc.h"
#include "esp_now.h"
#include "esp_wifi.h"
#include "esp_log.h"
#include "esp_timer.h"
#include <string.h>

static const char *TAG = "rc_espnow";

typedef struct __attribute__((packed)) {
    uint8_t  magic[2];
    uint8_t  version;
    uint8_t  flags;
    int16_t  l1, l2, l3, r1, r2, r3;
    uint8_t  k1;
    uint8_t  reserved;
    uint16_t seq;
    uint16_t crc16;
} cb_packet_t;

_Static_assert(sizeof(cb_packet_t) == 22, "CyberBrick ESP-NOW packet must stay 22 bytes");

static uint16_t crc16_ccitt(const uint8_t *d, size_t n)
{
    uint16_t crc = 0xFFFF;
    for (size_t i = 0; i < n; i++) {
        crc ^= (uint16_t)d[i] << 8;
        for (int b = 0; b < 8; b++)
            crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : (crc << 1);
    }
    return crc;
}

static float axis(int16_t v)
{
    float f = v / 1000.0f;
    if (f > 1.0f) f = 1.0f;
    if (f < -1.0f) f = -1.0f;
    if (f > -0.04f && f < 0.04f) f = 0.0f;   /* dead zone */
    return f;
}

static void on_recv(const esp_now_recv_info_t *info, const uint8_t *data, int len)
{
    if (len != sizeof(cb_packet_t)) { g_telem.packets_bad++; return; }
    cb_packet_t p;
    memcpy(&p, data, sizeof(p));
    if (p.magic[0] != 'C' || p.magic[1] != 'B' || p.version != 1) { g_telem.packets_bad++; return; }
    if (crc16_ccitt((const uint8_t *)&p, 20) != p.crc16) { g_telem.packets_bad++; return; }

    rc_cmd_t c = {0};
    /* CyberBrick standard remote layout:
     *   L3 = left stick vertical   -> throttle
     *   L2 = left stick horizontal -> yaw
     *   R2 = right stick horizontal-> roll (steering)
     *   R3 = right stick vertical  -> pitch
     *   R1 = right slider          -> amplitude trim
     *   L1 = left 3-position switch: +1 arm, 0 safe, -1 disarm request
     *   K1 = button                -> kill / panic
     */
    c.throttle = axis(p.l3);
    if (c.throttle < 0) c.throttle = 0;
    c.roll      = axis(p.r2);
    c.pitch     = axis(p.r3);
    c.yaw       = axis(p.l2);
    c.amp_trim  = axis(p.r1);
    c.arm       = (p.l1 > 0) && !(p.flags & 0x02);
    c.kill      = (p.flags & 0x02) || p.k1;
    c.stamp_ms  = (uint32_t)(esp_timer_get_time() / 1000);
    rc_update(BFLY_SRC_ESPNOW, &c);
    g_telem.packets_ok++;
    (void)info;
}

esp_err_t rc_espnow_start(void)
{
    esp_err_t err = esp_now_init();
    if (err != ESP_OK) { ESP_LOGE(TAG, "esp_now_init: %s", esp_err_to_name(err)); return err; }
    ESP_ERROR_CHECK(esp_now_register_recv_cb(on_recv));

    esp_now_peer_info_t peer = {0};
    memset(peer.peer_addr, 0xFF, 6);  /* broadcast: no pairing needed */
    peer.channel = 1;                 /* must equal SoftAP channel */
    peer.ifidx = ESP_IF_WIFI_AP;
    peer.encrypt = false;
    err = esp_now_add_peer(&peer);
    if (err != ESP_OK && err != ESP_ERR_ESPNOW_EXIST) {
        /* Broadcast peers are not required for receiving unencrypted frames;
         * keep the receiver running even if the IDF rejects this peer entry. */
        ESP_LOGW(TAG, "add broadcast peer skipped: %s", esp_err_to_name(err));
    }
    ESP_LOGI(TAG, "ESP-NOW ready on channel 1 (broadcast receive, CyberBrick packet v1)");
    return ESP_OK;
}