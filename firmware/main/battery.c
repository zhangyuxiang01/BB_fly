#include "battery.h"
#include "bfly_config.h"
#include "esp_adc/adc_oneshot.h"
#include "esp_adc/adc_cali.h"
#include "esp_adc/adc_cali_scheme.h"
#include "esp_log.h"

static const char *TAG = "batt";
static adc_oneshot_unit_handle_t s_adc;
static adc_cali_handle_t s_cali;
static adc_channel_t s_ch = ADC_CHANNEL_3;   /* GPIO4 = ADC1_CH3, VBAT divider */
static adc_channel_t s_curr_ch = ADC_CHANNEL_0; /* GPIO1 = ADC1_CH0, INA180 SERVO_CURR */
static float s_gain = 1.0f;
static float s_last;

esp_err_t battery_init(void)
{
    adc_oneshot_unit_init_cfg_t ucfg = {.unit_id = ADC_UNIT_1};
    ESP_ERROR_CHECK(adc_oneshot_new_unit(&ucfg, &s_adc));
    adc_oneshot_chan_cfg_t ccfg = {
        .atten = ADC_ATTEN_DB_12,
        .bitwidth = ADC_BITWIDTH_12,
    };
    ESP_ERROR_CHECK(adc_oneshot_config_channel(s_adc, s_ch, &ccfg));
    ESP_ERROR_CHECK(adc_oneshot_config_channel(s_adc, s_curr_ch, &ccfg));
#if ADC_CALI_SCHEME_CURVE_FITTING_SUPPORTED
    adc_cali_curve_fitting_config_t cal = {
        .unit_id = ADC_UNIT_1, .chan = s_ch, .atten = ADC_ATTEN_DB_12, .bitwidth = ADC_BITWIDTH_12,
    };
    if (adc_cali_create_scheme_curve_fitting(&cal, &s_cali) != ESP_OK) s_cali = NULL;
#else
    s_cali = NULL;
#endif
    s_last = battery_read_volts();
    ESP_LOGI(TAG, "VBAT=%.2f V (ratio %.3f)", s_last, VBAT_DIVIDER_RATIO);
    return ESP_OK;
}

static float adc_channel_volts(adc_channel_t ch, int n)
{
    int sum = 0, good = 0;
    for (int i = 0; i < n; i++) {
        int raw = 0;
        if (adc_oneshot_read(s_adc, ch, &raw) != ESP_OK) continue;
        if (s_cali) {
            int mv = 0;
            adc_cali_raw_to_voltage(s_cali, raw, &mv);
            sum += mv;
        } else {
            sum += (int)(raw * 3100 / 4095);
        }
        good++;
    }
    if (good == 0) return 0.0f;
    return (sum / (float)good) / 1000.0f;
}

float battery_adc_raw_volts(void)
{
    return adc_channel_volts(s_ch, 16);
}

/** INA180A2 (50 V/V) on 10 mOhm shunt => 0.5 V/A. Returns amps, 0 when idle. */
float battery_read_servo_current(void)
{
    float v = adc_channel_volts(s_curr_ch, 8);
    float amps = v * SERVO_CURR_A_PER_V;
    if (amps < SERVO_CURR_ZERO_A) amps = 0.0f;
    return amps;
}

float battery_read_volts(void)
{
    float v = battery_adc_raw_volts() * VBAT_DIVIDER_RATIO * s_gain;
    s_last = v;
    return v;
}

float battery_last_volts(void) { return s_last; }
void battery_set_calibration(float gain) { if (gain > 0.5f && gain < 1.5f) s_gain = gain; }
