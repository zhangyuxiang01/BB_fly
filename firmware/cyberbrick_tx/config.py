"""CyberBrick standard remote — Butterfly relay firmware settings.

Deploy with the official CyberBrick file workflow (see README.md). Only the
MicroPython application is replaced; the factory bootloader/firmware is kept.
"""

# Destination. b'\xff'*6 = broadcast (no pairing needed). Replace with your
# Butterfly receiver MAC (shown on serial console / web UI) for a private link.
RECEIVER_MAC = b'\xff\xff\xff\xff\xff\xff'
ESPNOW_CHANNEL = 1          # must equal the receiver SoftAP channel

# Standard CyberBrick transmitter shield input map (from official ESP-NOW demo)
PIN_L2 = 3   # left stick horizontal  (ADC1_CH3) -> yaw
PIN_L3 = 4   # left stick vertical    (ADC1_CH4) -> throttle
PIN_R2 = 1   # right stick horizontal (ADC1_CH1) -> roll
PIN_R3 = 2   # right stick vertical   (ADC1_CH2) -> pitch
PIN_L1_A = 5 # 3-position switch contact A
PIN_L1_B = 6 # 3-position switch contact B
PIN_R1 = 0   # right slider           (ADC1_CH0) -> amplitude trim
PIN_K1 = 7   # push button                         -> kill / panic

# Raw ADC calibration (12-bit). Run the calibration helper or edit by hand.
CAL = {
    "L2": [230, 3860], "L3": [230, 3860],
    "R2": [230, 3860], "R3": [230, 3860],
    "R1": [230, 3860],
}
DEADZONE = 0.05
SEND_HZ = 50