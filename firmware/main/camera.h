/**
 * @file camera.h
 * @brief OV3660 DVP camera on J9 (2x9P 2.54 mm), shared SCCB with MPU6050.
 */
#pragma once
#include "esp_err.h"
#include "esp_camera.h"
#include <stdbool.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Initialise SCCB + OV3660 and allocate 2 JPEG frame buffers (PSRAM preferred). */
esp_err_t camera_init(void);

/** True once the sensor has been detected and configured. */
bool camera_is_ready(void);

/** Capture one JPEG frame; caller must call camera_return_frame(). NULL on error. */
camera_fb_t *camera_capture(void);
void camera_return_frame(camera_fb_t *fb);

/** Runtime enable flag used by the Web UI (sensor stays initialised). */
void camera_set_stream_enabled(bool en);
bool camera_stream_enabled(void);

#ifdef __cplusplus
}
#endif