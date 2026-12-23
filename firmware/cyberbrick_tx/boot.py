# CyberBrick standard remote -> Biomimetic Butterfly ESP-NOW relay
# Runs on the CyberBrick Core (ESP32-C3) with the official XA005 standard
# transmitter shield. Deploy as an official MicroPython app (boot.py/main.py);
# do NOT flash third-party base firmware onto the CyberBrick Core.
import network
import config

wlan = network.WLAN(network.STA_IF)
wlan.active(True)
try:
    wlan.disconnect()
except Exception:
    pass

# Best effort: put the STA radio on the same 2.4 GHz channel as the butterfly
# SoftAP (channel 1). Some MicroPython builds reject setting STA channel; the
# receiver peer channel below is still explicitly set to config.ESPNOW_CHANNEL.
try:
    wlan.config('channel', config.ESPNOW_CHANNEL)
except Exception as ex:
    print("WLAN channel set skipped:", ex)

print("CyberBrick relay up, channel", wlan.config('channel'))