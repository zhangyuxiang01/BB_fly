#pragma once
#include "bfly_config.h"

esp_err_t rc_init(void);
esp_err_t rc_espnow_start(void);
esp_err_t rc_ibus_start(void);
/** Called by transport drivers. Takes ownership of a copy. */
void rc_update(bfly_src_t src, const rc_cmd_t *cmd);
/** Choose highest-priority fresh source. Returns true if any source is fresh. */
bool rc_get_active(uint32_t now_ms, rc_cmd_t *out);
void rc_web_set(const rc_cmd_t *cmd);
uint32_t rc_last_packet_ms(bfly_src_t src);