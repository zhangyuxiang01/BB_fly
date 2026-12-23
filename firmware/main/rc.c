#include "rc.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include <string.h>

static rc_cmd_t s_slot[4];
static SemaphoreHandle_t s_mtx;

esp_err_t rc_init(void)
{
    s_mtx = xSemaphoreCreateMutex();
    memset(s_slot, 0, sizeof(s_slot));
    return s_mtx ? ESP_OK : ESP_ERR_NO_MEM;
}

void rc_update(bfly_src_t src, const rc_cmd_t *cmd)
{
    if (src > BFLY_SRC_WEB) return;
    xSemaphoreTake(s_mtx, portMAX_DELAY);
    s_slot[src] = *cmd;
    s_slot[src].src = src;
    xSemaphoreGive(s_mtx);
}

bool rc_get_active(uint32_t now_ms, rc_cmd_t *out)
{
    static const bfly_src_t order[] = {BFLY_SRC_ESPNOW, BFLY_SRC_IBUS, BFLY_SRC_WEB};
    xSemaphoreTake(s_mtx, portMAX_DELAY);
    bool found = false;
    for (int i = 0; i < 3; i++) {
        bfly_src_t s = order[i];
        uint32_t age = now_ms - s_slot[s].stamp_ms;
        if (s_slot[s].stamp_ms != 0 && age < RC_TIMEOUT_MS) {
            *out = s_slot[s];
            out->src = s;
            found = true;
            break;
        }
    }
    xSemaphoreGive(s_mtx);
    return found;
}

void rc_web_set(const rc_cmd_t *cmd) { rc_update(BFLY_SRC_WEB, cmd); }

uint32_t rc_last_packet_ms(bfly_src_t src)
{
    if (src > BFLY_SRC_WEB) return 0;
    return s_slot[src].stamp_ms;
}