/**
 * @file web.c
 * @brief SoftAP + HTTP + WebSocket + UDP control surface for the phone UI.
 *
 *   AP  : Butterfly-XXXX  (WPA2, password butterfly123, channel 1 -> matches ESP-NOW)
 *   Web : http://192.168.4.1/
 *   WS  : /ws   telemetry JSON every 50 ms, accepts {"type":"ctl",...}
 *   UDP : 192.168.4.1:4210  ASCII "thr,roll,pitch,yaw,trim,arm,kill\n"  (arm/kill 0|1)
 */
#include "web.h"
#include "bfly_config.h"
#include "flight.h"
#include "rc.h"
#include "servo.h"
#include "led.h"
#include "camera.h"
#include "esp_wifi.h"
#include "esp_event.h"
#include "esp_netif.h"
#include "esp_http_server.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "esp_mac.h"
#include "lwip/sockets.h"
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

static const char *TAG = "web";
static httpd_handle_t s_server;

extern const char index_html_start[]   asm("_binary_index_html_start");
extern const char style_css_start[]    asm("_binary_style_css_start");
extern const char app_js_start[]       asm("_binary_app_js_start");
extern const char index_html_end[]     asm("_binary_index_html_end");
extern const char style_css_end[]      asm("_binary_style_css_end");
extern const char app_js_end[]         asm("_binary_app_js_end");

static uint32_t ms_now(void) { return (uint32_t)(esp_timer_get_time() / 1000); }

static esp_err_t send_file(httpd_req_t *req, const char *mime, const char *start, const char *end)
{
    httpd_resp_set_type(req, mime);
    httpd_resp_set_hdr(req, "Cache-Control", "no-store");
    return httpd_resp_send(req, start, end - start);
}
static esp_err_t h_index(httpd_req_t *req) { return send_file(req, "text/html; charset=utf-8", index_html_start, index_html_end); }
static esp_err_t h_css(httpd_req_t *req)   { return send_file(req, "text/css", style_css_start, style_css_end); }
static esp_err_t h_js(httpd_req_t *req)    { return send_file(req, "application/javascript", app_js_start, app_js_end); }

static int build_status(char *buf, size_t n)
{
    const bfly_telem_t *t = &g_telem;
    return snprintf(buf, n,
        "{\"state\":%d,\"src\":%d,\"vbat\":%.2f,\"flap_hz\":%.2f,\"amp_deg\":%.1f,\"phase_deg\":%.1f,"
        "\"servo\":[%.1f,%.1f,%.1f,%.1f],\"trim\":[%.1f,%.1f,%.1f,%.1f],"
        "\"roll\":%.2f,\"pitch\":%.2f,\"yaw_rate\":%.2f,\"accel_g\":%.2f,\"temp_c\":%.1f,"
        "\"imu_ok\":%s,\"uptime_ms\":%u,\"pkts_ok\":%u,\"pkts_bad\":%u,\"loop_us\":%u,"
        "\"assist\":%.2f,\"f_min\":%.2f,\"f_max\":%.2f,\"amp_base\":%.1f,"
        "\"servo_curr\":%.2f,\"overcurrent\":%s,\"stall_trips\":%u,\"vbat_full\":%.2f,\"vbat_warn\":%.2f,\"vbat_crit\":%.2f,\"vbat_cutoff\":%.2f,"
        "\"led_mode\":[%d,%d],\"led_bright\":[%d,%d]}",
        (int)t->state, (int)t->src, t->vbat, t->flap_hz, t->amp_deg, t->phase_deg,
        t->servo_us[0], t->servo_us[1], t->servo_us[2], t->servo_us[3],
        servo_get_trim_us(0), servo_get_trim_us(1), servo_get_trim_us(2), servo_get_trim_us(3),
        t->imu.roll_deg, t->imu.pitch_deg, t->imu.yaw_rate_dps, t->imu.accel_g, t->imu.temp_c,
        t->imu.ok ? "true" : "false", (unsigned)t->uptime_ms, (unsigned)t->packets_ok, (unsigned)t->packets_bad,
        (unsigned)t->loop_us, g_params.imu_assist, g_params.flap_f_min, g_params.flap_f_max, g_params.amp_base_deg,
        t->servo_curr_a, t->overcurrent ? "true" : "false", (unsigned)t->stall_trips, VBAT_FULL_V, VBAT_WARN_V, VBAT_CRIT_V, VBAT_CUTOFF_V,
        led_get_mode(0), led_get_mode(1), led_get_bright(0), led_get_bright(1));
}

static esp_err_t h_status(httpd_req_t *req)
{
    char buf[800];
    build_status(buf, sizeof(buf));
    httpd_resp_set_type(req, "application/json");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    return httpd_resp_sendstr(req, buf);
}

static void parse_query_float(httpd_req_t *req, const char *key, float *out)
{
    char q[256]; char val[32];
    if (httpd_req_get_url_query_len(req) <= 0) return;
    if (httpd_req_get_url_query_str(req, q, sizeof(q)) != ESP_OK) return;
    if (httpd_query_key_value(q, key, val, sizeof(val)) == ESP_OK) *out = strtof(val, NULL);
}

static esp_err_t h_arm(httpd_req_t *req)   { flight_request_arm(true);  httpd_resp_sendstr(req, "{\"ok\":true}"); return ESP_OK; }
static esp_err_t h_disarm(httpd_req_t *req){ flight_request_arm(false); flight_kill(); httpd_resp_sendstr(req, "{\"ok\":true}"); return ESP_OK; }
static esp_err_t h_cal(httpd_req_t *req)   { flight_request_calibrate(); httpd_resp_sendstr(req, "{\"ok\":true}"); return ESP_OK; }

static esp_err_t h_config(httpd_req_t *req)
{
    float v;
    if (req->method == HTTP_POST || req->method == HTTP_GET) {
        v = g_params.imu_assist; parse_query_float(req, "assist", &v); if (v >= 0 && v <= 1) flight_set_attitude_assist(v);
        v = g_params.flap_f_max; parse_query_float(req, "fmax", &v); if (v > 2 && v <= 16) g_params.flap_f_max = v;
        v = g_params.flap_f_min; parse_query_float(req, "fmin", &v); if (v >= 1 && v < g_params.flap_f_max) g_params.flap_f_min = v;
        v = g_params.amp_base_deg; parse_query_float(req, "amp", &v); if (v > 5 && v < 65) g_params.amp_base_deg = v;
        float tr; int ch = 0;
        for (int i = 0; i < 4; i++) {
            char k[8]; snprintf(k, sizeof(k), "t%d", i);
            tr = servo_get_trim_us(i); parse_query_float(req, k, &tr); servo_set_trim_us(i, tr);
        }
        (void)ch;
    }
    char buf[800]; build_status(buf, sizeof(buf));
    httpd_resp_set_type(req, "application/json");
    return httpd_resp_sendstr(req, buf);
}

static esp_err_t h_led(httpd_req_t *req)
{
    /* /api/led?strip=0|1|all&mode=0..5&bright=0..100  (partial updates allowed) */
    float mode = -1, bright = -1, strip = -1;
    parse_query_float(req, "mode", &mode);
    parse_query_float(req, "bright", &bright);
    parse_query_float(req, "strip", &strip);
    for (int i = 0; i < 2; i++) {
        if (strip == 0 && i != 0) continue;
        if (strip == 1 && i != 1) continue;
        int m = (mode >= 0) ? (int)mode : led_get_mode(i);
        int b = (bright >= 0) ? (int)bright : led_get_bright(i);
        led_set(i, m, b);
    }
    char buf[800]; build_status(buf, sizeof(buf));
    httpd_resp_set_type(req, "application/json");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    return httpd_resp_sendstr(req, buf);
}

/* ---------------- OV3660 camera / MJPEG image transmission ---------------- */
static esp_err_t h_camera(httpd_req_t *req)
{
    /* /api/camera?cmd=start|stop|status */
    char q[96] = {0}, cmd[16] = {0};
    if (httpd_req_get_url_query_len(req) > 0 &&
        httpd_req_get_url_query_str(req, q, sizeof(q)) == ESP_OK) {
        httpd_query_key_value(q, "cmd", cmd, sizeof(cmd));
    }
    if (!strcmp(cmd, "start")) camera_set_stream_enabled(true);
    else if (!strcmp(cmd, "stop")) camera_set_stream_enabled(false);

    char buf[256];
    snprintf(buf, sizeof(buf),
             "{\"ok\":%s,\"ready\":%s,\"stream\":%s,\"width\":%d,\"height\":%d,\"jpeg\":\"/capture\",\"mjpeg\":\"/stream\"}",
             camera_is_ready() ? "true" : "false",
             camera_is_ready() ? "true" : "false",
             camera_stream_enabled() ? "true" : "false",
             CAMERA_WEB_WIDTH, CAMERA_WEB_HEIGHT);
    httpd_resp_set_type(req, "application/json");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store");
    return httpd_resp_sendstr(req, buf);
}

static esp_err_t h_capture(httpd_req_t *req)
{
    camera_fb_t *fb = camera_capture();
    if (!fb) {
        httpd_resp_set_status(req, "503 Service Unavailable");
        httpd_resp_set_type(req, "application/json");
        return httpd_resp_sendstr(req, "{\"ok\":false,\"error\":\"camera_offline\"}");
    }
    httpd_resp_set_type(req, "image/jpeg");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store, no-cache, must-revalidate");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    esp_err_t err = httpd_resp_send(req, (const char *)fb->buf, fb->len);
    camera_return_frame(fb);
    return err;
}

static esp_err_t h_stream(httpd_req_t *req)
{
    /* multipart/x-mixed-replace MJPEG stream consumed by <img src="/stream"> */
    httpd_resp_set_type(req, "multipart/x-mixed-replace;boundary=frame");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store, no-cache, must-revalidate");
    httpd_resp_set_hdr(req, "Pragma", "no-cache");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    httpd_resp_set_hdr(req, "Connection", "close");

    char part[160];
    while (camera_stream_enabled()) {
        camera_fb_t *fb = camera_capture();
        if (!fb) break;
        int n = snprintf(part, sizeof(part),
                         "--frame\r\nContent-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n",
                         (unsigned)fb->len);
        esp_err_t err = httpd_resp_send_chunk(req, part, n);
        if (err == ESP_OK) err = httpd_resp_send_chunk(req, (const char *)fb->buf, fb->len);
        if (err == ESP_OK) err = httpd_resp_send_chunk(req, "\r\n", 2);
        camera_return_frame(fb);
        if (err != ESP_OK) break;             /* phone closed the page */
        vTaskDelay(pdMS_TO_TICKS(45));        /* ~20 fps ceiling, leaves WiFi airtime for telemetry */
    }
    httpd_resp_send_chunk(req, NULL, 0);      /* terminate chunked response */
    return ESP_OK;
}

/* ---------------- WebSocket ---------------- */
#define WS_MAX_FDS 4
static int s_ws_fds[WS_MAX_FDS];
static bool s_ws_busy;

static float jget(const char *s, const char *key, float def)
{
    char pat[32]; snprintf(pat, sizeof(pat), "\"%s\"", key);
    const char *p = strstr(s, pat);
    if (!p) return def;
    p = strchr(p + strlen(pat), ':');
    if (!p) return def;
    return strtof(p + 1, NULL);
}
static bool jget_bool(const char *s, const char *key, bool def)
{
    char pat[32]; snprintf(pat, sizeof(pat), "\"%s\"", key);
    const char *p = strstr(s, pat);
    if (!p) return def;
    p = strchr(p + strlen(pat), ':');
    if (!p) return def;
    while (*p == ':' || *p == ' ') p++;
    return strncmp(p, "true", 4) == 0 || *p == '1';
}

static esp_err_t ws_handler(httpd_req_t *req)
{
    if (req->method == HTTP_GET) {
        int fd = httpd_req_to_sockfd(req);
        for (int i = 0; i < WS_MAX_FDS; i++) if (s_ws_fds[i] == 0) { s_ws_fds[i] = fd; break; }
        ESP_LOGI(TAG, "WS client fd=%d", fd);
        return ESP_OK;
    }
    httpd_ws_frame_t frame = {0};
    uint8_t buf[256] = {0};
    frame.payload = buf;
    esp_err_t err = httpd_ws_recv_frame(req, &frame, sizeof(buf) - 1);
    if (err != ESP_OK) return err;
    if (frame.type != HTTPD_WS_TYPE_TEXT) return ESP_OK;

    rc_cmd_t c = {0};
    c.throttle = jget((char *)buf, "thr", 0);
    c.roll = jget((char *)buf, "roll", 0);
    c.pitch = jget((char *)buf, "pitch", 0);
    c.yaw = jget((char *)buf, "yaw", 0);
    c.amp_trim = jget((char *)buf, "trim", 0);
    c.arm = jget_bool((char *)buf, "arm", false);
    c.kill = jget_bool((char *)buf, "kill", false);
    if (c.throttle < 0) c.throttle = 0;
    if (c.throttle > 1) c.throttle = 1;
    c.stamp_ms = ms_now();
    rc_update(BFLY_SRC_WEB, &c);
    return ESP_OK;
}

static void ws_broadcast_telem(void)
{
    char buf[800];
    int len = build_status(buf, sizeof(buf));
    httpd_ws_frame_t f = {.final = true, .type = HTTPD_WS_TYPE_TEXT, .payload = (uint8_t *)buf, .len = len};
    for (int i = 0; i < WS_MAX_FDS; i++) {
        if (s_ws_fds[i] == 0) continue;
        if (httpd_ws_send_frame_async(s_server, s_ws_fds[i], &f) != ESP_OK) s_ws_fds[i] = 0;
    }
}

static void ws_close_cb(httpd_handle_t hd, int fd)
{
    for (int i = 0; i < WS_MAX_FDS; i++) if (s_ws_fds[i] == fd) s_ws_fds[i] = 0;
}

static void ws_telem_task(void *arg)
{
    while (1) {
        ws_broadcast_telem();
        vTaskDelay(pdMS_TO_TICKS(1000 / TELEM_HZ));
    }
}

/* ---------------- UDP control ---------------- */
static void udp_task(void *arg)
{
    int sock = socket(AF_INET, SOCK_DGRAM, IPPROTO_UDP);
    struct sockaddr_in addr = {.sin_family = AF_INET, .sin_port = htons(4210), .sin_addr.s_addr = htonl(INADDR_ANY)};
    bind(sock, (struct sockaddr *)&addr, sizeof(addr));
    char line[128];
    while (1) {
        struct sockaddr_in src; socklen_t sl = sizeof(src);
        int n = recvfrom(sock, line, sizeof(line) - 1, 0, (struct sockaddr *)&src, &sl);
        if (n <= 0) continue;
        line[n] = 0;
        float thr, roll, pitch, yaw, trim; int arm, kill;
        if (sscanf(line, "%f,%f,%f,%f,%f,%d,%d", &thr, &roll, &pitch, &yaw, &trim, &arm, &kill) >= 6) {
            rc_cmd_t c = {0};
            c.throttle = thr; c.roll = roll; c.pitch = pitch; c.yaw = yaw; c.amp_trim = trim;
            c.arm = arm != 0; c.kill = kill != 0; c.stamp_ms = ms_now();
            rc_update(BFLY_SRC_WEB, &c);
        }
    }
}

static void wifi_event(void *arg, esp_event_base_t base, int32_t id, void *data)
{
    if (base == WIFI_EVENT && id == WIFI_EVENT_AP_STACONNECTED) ESP_LOGI(TAG, "phone joined SoftAP");
}

esp_err_t web_start(void)
{
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_ap();
    wifi_init_config_t wi = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&wi));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, wifi_event, NULL, NULL));

    uint8_t mac[6] = {0};
    esp_read_mac(mac, ESP_MAC_WIFI_SOFTAP);
    char ssid[32];
    snprintf(ssid, sizeof(ssid), "Butterfly-%02X%02X", mac[4], mac[5]);

    wifi_config_t wc = {0};
    strncpy((char *)wc.ap.ssid, ssid, sizeof(wc.ap.ssid));
    wc.ap.ssid_len = strlen(ssid);
    strncpy((char *)wc.ap.password, "butterfly123", sizeof(wc.ap.password));
    wc.ap.channel = 1;                 /* MUST match ESP-NOW channel */
    wc.ap.max_connection = 4;
    wc.ap.authmode = WIFI_AUTH_WPA2_PSK;
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_AP));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &wc));
    ESP_ERROR_CHECK(esp_wifi_start());
    ESP_LOGI(TAG, "SoftAP %s  http://192.168.4.1", ssid);

    httpd_config_t hc = HTTPD_DEFAULT_CONFIG();
    hc.stack_size = 8192;
    hc.max_uri_handlers = 20;
    hc.lru_purge_enable = true;
    ESP_ERROR_CHECK(httpd_start(&s_server, &hc));

    static const httpd_uri_t uris[] = {
        {"/", HTTP_GET, h_index, NULL},
        {"/index.html", HTTP_GET, h_index, NULL},
        {"/style.css", HTTP_GET, h_css, NULL},
        {"/app.js", HTTP_GET, h_js, NULL},
        {"/api/status", HTTP_GET, h_status, NULL},
        {"/api/config", HTTP_ANY, h_config, NULL},
        {"/api/arm", HTTP_POST, h_arm, NULL},
        {"/api/disarm", HTTP_POST, h_disarm, NULL},
        {"/api/calibrate", HTTP_POST, h_cal, NULL},
        {"/api/led", HTTP_ANY, h_led, NULL},
        {"/api/camera", HTTP_ANY, h_camera, NULL},
        {"/capture", HTTP_GET, h_capture, NULL},
        {"/stream", HTTP_GET, h_stream, NULL},
        {"/ws", HTTP_GET, ws_handler, NULL, .is_websocket = true},
    };
    for (size_t i = 0; i < sizeof(uris) / sizeof(uris[0]); i++) httpd_register_uri_handler(s_server, &uris[i]);

    xTaskCreatePinnedToCore(udp_task, "udp_ctl", 4096, NULL, 8, NULL, 1);
    xTaskCreatePinnedToCore(ws_telem_task, "ws_telem", 4096, NULL, 7, NULL, 1);
    return ESP_OK;
}
