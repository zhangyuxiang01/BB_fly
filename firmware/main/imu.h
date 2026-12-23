#pragma once
#include "esp_err.h"
#include "bfly_config.h"

esp_err_t imu_init(void);
bool imu_present(void);
esp_err_t imu_update(float dt);
const imu_data_t *imu_get(void);