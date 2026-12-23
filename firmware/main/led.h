/**
 * @file led.h
 * @brief Two PWM low-side switched 1.25mm 2P LED strip outputs (5 V).
 *   Strip A: GPIO13 -> R27 100R -> Q6 AO3400 gate, R28 10k pull-down, J7 pin2 = LED_A
 *   Strip B: GPIO14 -> R29 100R -> Q7 AO3400 gate, R30 10k pull-down, J8 pin2 = LED_B
 */
#pragma once
#include "esp_err.h"

typedef enum {
    LED_MODE_OFF = 0,
    LED_MODE_STEADY,
    LED_MODE_BREATHE,
    LED_MODE_STROBE,
    LED_MODE_WING,     /* brightness follows flapping envelope */
    LED_MODE_FLOW,     /* alternating chase between strip A / B */
    LED_MODE_COUNT
} led_mode_t;

esp_err_t led_init(void);
void led_start(void);
void led_set(int strip, int mode, int bright_pct);
int  led_get_mode(int strip);
int  led_get_bright(int strip);
void led_set_enable(bool on);