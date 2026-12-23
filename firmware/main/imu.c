#include "imu.h"
#include "driver/i2c_master.h"
#include "esp_log.h"
#include <math.h>
#include <string.h>

static const char *TAG = "imu";
#define MPU_ADDR 0x68
#define REG_SMPLRT_DIV   0x19
#define REG_CONFIG       0x1A
#define REG_GYRO_CONFIG  0x1B
#define REG_ACCEL_CONFIG 0x1C
#define REG_ACCEL_XOUT_H 0x3B
#define REG_PWR_MGMT_1   0x6B
#define REG_WHO_AM_I     0x75

static i2c_master_bus_handle_t s_bus;
static i2c_master_dev_handle_t s_dev;
static imu_data_t s_data;
static bool s_ok;
static float s_roll, s_pitch;
static float s_gx_bias, s_gy_bias, s_gz_bias;

static esp_err_t wr(uint8_t reg, uint8_t val)
{
    uint8_t b[2] = {reg, val};
    return i2c_master_transmit(s_dev, b, 2, 50);
}
static esp_err_t rd(uint8_t reg, uint8_t *out, size_t n)
{
    return i2c_master_transmit_receive(s_dev, &reg, 1, out, n, 50);
}

esp_err_t imu_init(void)
{
    i2c_master_bus_config_t bus_cfg = {
        .i2c_port = I2C_NUM_0,
        .sda_io_num = PIN_I2C_SDA,
        .scl_io_num = PIN_I2C_SCL,
        .clk_source = I2C_CLK_SRC_DEFAULT,
        .glitch_ignore_cnt = 7,
        .flags.enable_internal_pullup = true,
    };
    esp_err_t err = i2c_new_master_bus(&bus_cfg, &s_bus);
    if (err != ESP_OK) return err;

    i2c_device_config_t dev_cfg = {
        .dev_addr_length = I2C_ADDR_BIT_LEN_7,
        .device_address = MPU_ADDR,
        .scl_speed_hz = 400000,
    };
    err = i2c_master_bus_add_device(s_bus, &dev_cfg, &s_dev);
    if (err != ESP_OK) return err;

    uint8_t who = 0;
    if (rd(REG_WHO_AM_I, &who, 1) != ESP_OK) {
        ESP_LOGW(TAG, "MPU6050 not answering at 0x%02X", MPU_ADDR);
        return ESP_ERR_NOT_FOUND;
    }
    ESP_LOGI(TAG, "WHO_AM_I=0x%02X", who);
    wr(REG_PWR_MGMT_1, 0x01);      /* wake, PLL with X gyro */
    wr(REG_SMPLRT_DIV, 0x04);      /* 1 kHz / (1+4) = 200 Hz */
    wr(REG_CONFIG, 0x03);          /* DLPF 44 Hz */
    wr(REG_GYRO_CONFIG, 0x08);     /* +/- 500 dps   */
    wr(REG_ACCEL_CONFIG, 0x08);    /* +/- 4 g       */
    s_ok = true;
    s_data.ok = true;
    return ESP_OK;
}

bool imu_present(void) { return s_ok; }
const imu_data_t *imu_get(void) { return &s_data; }

esp_err_t imu_update(float dt)
{
    if (!s_ok) return ESP_ERR_INVALID_STATE;
    uint8_t raw[14];
    if (rd(REG_ACCEL_XOUT_H, raw, 14) != ESP_OK) return ESP_FAIL;
    int16_t ax = (int16_t)((raw[0] << 8) | raw[1]);
    int16_t ay = (int16_t)((raw[2] << 8) | raw[3]);
    int16_t az = (int16_t)((raw[4] << 8) | raw[5]);
    int16_t t  = (int16_t)((raw[6] << 8) | raw[7]);
    int16_t gx = (int16_t)((raw[8] << 8) | raw[9]);
    int16_t gy = (int16_t)((raw[10] << 8) | raw[11]);
    int16_t gz = (int16_t)((raw[12] << 8) | raw[13]);

    float af = 4.0f / 32768.0f;      /* g per LSB */
    float gf = 500.0f / 32768.0f;    /* dps per LSB */
    float axg = ax * af, ayg = ay * af, azg = az * af;
    float gxd = gx * gf - s_gx_bias;
    float gyd = gy * gf - s_gy_bias;
    float gzd = gz * gf - s_gz_bias;

    float roll_acc  = atan2f(ayg, azg) * 57.29578f;
    float pitch_acc = atan2f(-axg, sqrtf(ayg * ayg + azg * azg)) * 57.29578f;
    float k = 0.02f;
    s_roll  += (gxd * dt) + (roll_acc  - s_roll)  * k;
    s_pitch += (gyd * dt) + (pitch_acc - s_pitch) * k;

    s_data.roll_deg = s_roll;
    s_data.pitch_deg = s_pitch;
    s_data.yaw_rate_dps = gzd;
    s_data.accel_g = sqrtf(axg * axg + ayg * ayg + azg * azg);
    s_data.temp_c = t / 340.0f + 36.53f;
    return ESP_OK;
}