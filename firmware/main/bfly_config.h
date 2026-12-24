/**
 * @file bfly_config.h
 * @brief Biomimetic Butterfly — hardware map, shared types and tunables.
 *
 * Target : ESP32-S3-WROOM-1 (N16R8 recommended) + MPU6050 + CH9102X + 1S LiPo (3.8V 720mAh)
 * Servo  : PTK 7465 Plus MG-D (330 Hz, 1500 us neutral, 5.0-8.4 V; board V6 = 6.0 V)
 */
#pragma once
#include <stdint.h>
#include <stdbool.h>
#include "esp_err.h"

/* ---------------- Pin map (must match hardware/pinout.md) ---------------- */
#define PIN_I2C_SDA         GPIO_NUM_8
#define PIN_I2C_SCL         GPIO_NUM_9
#define PIN_IMU_INT         GPIO_NUM_10
#define PIN_VBAT_ADC        GPIO_NUM_4   /* ADC1_CH3: 1S battery divider 100k/100k */
#define PIN_SERVO_CURR      GPIO_NUM_1   /* ADC1_CH0: INA180A2 (50V/V) + 10mΩ shunt -> 0.5V/A */

#define PIN_SERVO1          GPIO_NUM_5   /* left wing  */
#define PIN_SERVO2          GPIO_NUM_6   /* right wing */
#define PIN_SERVO3          GPIO_NUM_7   /* tail pitch / aux */
#define PIN_SERVO4          GPIO_NUM_15  /* tail roll  / aux */
#define PIN_SERVO_PWR_EN    GPIO_NUM_16  /* high-side P-MOSFET Q4 enable (active high) */

#define PIN_IBUS_RX         GPIO_NUM_18  /* UART1 RX, 115200 8N1 */
#define PIN_STATUS_LED      GPIO_NUM_12

/* LED strips: J7/J8 1.25mm-2P, 5V high side, low-side AO3400 (Q6/Q7) PWM */
#define PIN_LED_STRIP1      GPIO_NUM_13  /* LED1_PWM -> R27 100R -> Q6 gate -> J7 pin2 LED_A */
#define PIN_LED_STRIP2      GPIO_NUM_14  /* LED2_PWM -> R29 100R -> Q7 gate -> J8 pin2 LED_B */

#define PIN_U0_TXD          GPIO_NUM_43  /* CH9102X RXD */
#define PIN_U0_RXD          GPIO_NUM_44  /* CH9102X TXD */
#define PIN_BOOT_BTN        GPIO_NUM_0

/* ---------------- OV3660 DVP camera on J9 (24P 0.5 mm FPC, bottom contact) ----------------
 * SCCB reuses I2C_SDA(8)/I2C_SCL(9) on connector pins 3/4.
 * GPIO45/GPIO46 are ESP32-S3 strapping pins used as camera D7/HREF inputs;
 * keep the camera module seated so they are not left floating at reset. */
#define PIN_CAM_PWR         GPIO_NUM_19  /* Q12 NPN + Q11 P-MOS high-side switch (active high) */
#define PIN_CAM_XCLK        GPIO_NUM_38
#define PIN_CAM_PCLK        GPIO_NUM_17
#define PIN_CAM_VSYNC       GPIO_NUM_11
#define PIN_CAM_HREF        GPIO_NUM_46
#define PIN_CAM_PWDN        GPIO_NUM_2
#define PIN_CAM_RESET       GPIO_NUM_3
#define PIN_CAM_D0          GPIO_NUM_39
#define PIN_CAM_D1          GPIO_NUM_40
#define PIN_CAM_D2          GPIO_NUM_41
#define PIN_CAM_D3          GPIO_NUM_42
#define PIN_CAM_D4          GPIO_NUM_47
#define PIN_CAM_D5          GPIO_NUM_48
#define PIN_CAM_D6          GPIO_NUM_21
#define PIN_CAM_D7          GPIO_NUM_45
#define CAMERA_WEB_WIDTH    640
#define CAMERA_WEB_HEIGHT   480

/* ---------------- Servo timing (PTK 7465 Plus MG-D; 333 Hz max, 500-2500 us) ---------------- */
#define SERVO_PWM_HZ        330
#define SERVO_PERIOD_US     (1000000.0f / SERVO_PWM_HZ)   /* 3030.3 us */
#define SERVO_NEUTRAL_US    1500.0f
#define SERVO_MIN_US        600.0f
#define SERVO_MAX_US        2500.0f
#define SERVO_SAFE_MIN_US   900.0f
#define SERVO_SAFE_MAX_US   2100.0f
#define SERVO_COUNT         4
#define SERVO_LEDC_RES      LEDC_TIMER_16_BIT

/* ---------------- Battery (1S 720mAh 100C, PH2.0, 3.0-4.35 V) ---------------- */
#define VBAT_DIVIDER_TOP_K      100.0f   /* R9 100k  */
#define VBAT_DIVIDER_BOT_K      100.0f   /* R10 100k (1S divider ratio = 2.0) */
#define VBAT_DIVIDER_RATIO      ((VBAT_DIVIDER_TOP_K + VBAT_DIVIDER_BOT_K) / VBAT_DIVIDER_BOT_K)
#define VBAT_FULL_V             4.35f    /* 1S LiPo charge cutoff (LGS4056HEP-4.35) */
#define VBAT_WARN_V             3.75f
#define VBAT_CRIT_V             3.50f
#define VBAT_CUTOFF_V           3.35f    /* 1S low-voltage cutoff */
#define VBAT_CELLS              1

/* ---------------- Servo current / stall protection ---------------- */
/* R31 10mΩ 2W + INA180A2IDBVT (gain 50) => 0.5 V/A; ADC saturates near 6.2 A.
 * Hardware: R42 100R + C38 100nF RC filter on SERVO_CURR (GPIO1). */
#define SERVO_CURR_A_PER_V        2.0f
#define SERVO_CURR_ZERO_A        0.05f
#define SERVO_STALL_CURRENT_A     4.50f
#define SERVO_STALL_RESET_A       1.00f
#define SERVO_STALL_DEBOUNCE_MS   120
#define SERVO_STALL_RESET_MS      500
/* ---------------- Flight envelope ---------------- */
#define FLAP_F_MIN_HZ       1.5f
#define FLAP_F_MAX_HZ       11.0f
#define FLAP_AMP_MAX_DEG    62.0f
#define FLAP_CENTER_DEG     0.0f
#define LOOP_HZ             200
#define TELEM_HZ            20
#define RC_TIMEOUT_MS       350

/* ---------------- Shared runtime state ---------------- */
typedef enum {
    BFLY_SRC_NONE = 0,
    BFLY_SRC_ESPNOW,     /* CyberBrick relay firmware (ESP-NOW) — default */
    BFLY_SRC_IBUS,       /* FlySky i6X + FS-iA6B/iA10B */
    BFLY_SRC_WEB,        /* phone web / UDP */
} bfly_src_t;

typedef enum {
    BFLY_DISARMED = 0,
    BFLY_ARMED,
    BFLY_FLYING,
    BFLY_FAILSAFE,
    BFLY_CALIBRATING,
} bfly_state_t;

/** Normalised pilot command, sticks in [-1, +1]. */
typedef struct {
    float throttle;   /* 0..1 mapped to flap frequency        */
    float roll;       /* -1..1 differential flap / tail roll  */
    float pitch;      /* -1..1 tail pitch                     */
    float yaw;        /* -1..1 phase offset (turn)            */
    float amp_trim;   /* -1..1 amplitude trim (CyberBrick R1) */
    bool  arm;        /* arm request                          */
    bool  kill;       /* immediate disarm                     */
    bfly_src_t src;
    uint32_t stamp_ms;
} rc_cmd_t;

/** MPU6050 attitude estimate. */
typedef struct {
    float roll_deg;
    float pitch_deg;
    float yaw_rate_dps;
    float accel_g;
    float temp_c;
    bool  ok;
} imu_data_t;

/** Telemetry snapshot shared with web / console. */
typedef struct {
    bfly_state_t state;
    bfly_src_t   src;
    float vbat;
    float servo_curr_a;
    float servo_us[SERVO_COUNT];
    float flap_hz;
    float amp_deg;
    float phase_deg;
    imu_data_t imu;
    uint32_t uptime_ms;
    uint32_t packets_ok;
    uint32_t packets_bad;
    uint32_t loop_us;
    bool  overcurrent;
    uint32_t stall_trips;
} bfly_telem_t;

extern volatile bfly_telem_t g_telem;

