# CyberBrick -> Butterfly relay transmitter (MicroPython, official Core API)
# Samples the official CyberBrick standard remote (XA005 shield) at 50 Hz and
# sends a compact 22-byte packet over ESP-NOW to the ESP32-S3 butterfly using
# the standard `espnow.ESPNow()` interface (NOT a third-party AsyncESPNow lib).
import time
import struct
import network
import espnow
from machine import Pin, ADC
import config

MAGIC = b"CB"
VERSION = 1


def _adc(pin):
    a = ADC(Pin(pin))
    try:
        a.atten(ADC.ATTN_11DB)
    except Exception:
        pass
    return a


adc_l2 = _adc(config.PIN_L2)
adc_l3 = _adc(config.PIN_L3)
adc_r2 = _adc(config.PIN_R2)
adc_r3 = _adc(config.PIN_R3)
adc_r1 = _adc(config.PIN_R1)
l1a = Pin(config.PIN_L1_A, Pin.IN, Pin.PULL_UP)
l1b = Pin(config.PIN_L1_B, Pin.IN, Pin.PULL_UP)
k1 = Pin(config.PIN_K1, Pin.IN, Pin.PULL_UP)


def read_adc(a):
    try:
        return a.read_u16() >> 4      # 0..4095
    except Exception:
        return a.read()


def axis(a, name):
    lo, hi = config.CAL[name]
    raw = read_adc(a)
    v = (raw - (lo + hi) / 2.0) / ((hi - lo) / 2.0)
    if v > 1.0:
        v = 1.0
    if v < -1.0:
        v = -1.0
    if -config.DEADZONE < v < config.DEADZONE:
        v = 0.0
    return int(v * 1000)


def crc16(data):
    crc = 0xFFFF
    for b in data:
        crc ^= b << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if (crc & 0x8000) else (crc << 1) & 0xFFFF
    return crc


def read_l1():
    a = l1a.value()
    b = l1b.value()
    if a == 0 and b == 1:
        return 1       # switch up   -> arm request
    if a == 1 and b == 0:
        return -1      # switch down -> disarm
    return 0


# A WLAN interface must be active before ESP-NOW send/recv.
wlan = network.WLAN(network.STA_IF)
if not wlan.active():
    wlan.active(True)
try:
    wlan.disconnect()
except Exception:
    pass
try:
    wlan.config('channel', config.ESPNOW_CHANNEL)
except Exception:
    pass

e = espnow.ESPNow()
e.active(True)
PEER = config.RECEIVER_MAC
try:
    # ESP32 MicroPython accepts channel/ifidx/encrypt keywords.
    e.add_peer(PEER, channel=config.ESPNOW_CHANNEL, ifidx=network.STA_IF, encrypt=False)
except TypeError:
    try:
        e.add_peer(PEER)
    except Exception as ex:
        print("ESP-NOW add_peer:", ex)
except Exception as ex:
    # Already-registered peer or broadcast limitation: keep running; send()
    # below is the final source of truth and reports any real link failure.
    print("ESP-NOW add_peer:", ex)

print("Butterfly relay TX ready, ch", wlan.config('channel'), "peer", PEER)

period = 1.0 / config.SEND_HZ
seq = 0
last = time.ticks_ms()
while True:
    l1 = read_l1()
    l2 = axis(adc_l2, "L2")
    l3 = axis(adc_l3, "L3")
    r1 = axis(adc_r1, "R1")
    r2 = axis(adc_r2, "R2")
    r3 = axis(adc_r3, "R3")
    k = 1 if k1.value() == 0 else 0
    flags = (0x01 if l1 > 0 else 0) | (0x02 if k else 0)
    body = struct.pack("<2sBB6hBBH", MAGIC, VERSION, flags, l1, l2, l3, r1, r2, r3, k, 0, seq & 0xFFFF)
    pkt = body + struct.pack("<H", crc16(body))
    try:
        # sync=False: fire-and-forget broadcast, do not wait for a response.
        e.send(PEER, pkt, False)
    except Exception as ex:
        if seq % 100 == 0:
            print("ESP-NOW send:", ex)
    seq += 1
    # fixed-rate schedule
    nt = time.ticks_add(last, int(period * 1000))
    while time.ticks_diff(nt, time.ticks_ms()) > 0:
        time.sleep_ms(1)
    last = nt