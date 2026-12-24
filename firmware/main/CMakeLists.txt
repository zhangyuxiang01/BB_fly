idf_component_register(
    SRCS "main.c" "flight.c" "servo.c" "imu.c" "battery.c" "rc.c" "rc_espnow.c" "rc_ibus.c" "web.c" "led.c" "camera.c"
    INCLUDE_DIRS "."
    REQUIRES driver esp_wifi esp_netif esp_http_server esp_adc nvs_flash esp_timer esp_event lwip esp32-camera
    EMBED_FILES "www/index.html" "www/style.css" "www/app.js"
)