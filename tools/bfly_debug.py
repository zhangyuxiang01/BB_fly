#!/usr/bin/env python3
"""
BIOFLY // X1 调试工具 (纯标准库 + 可选 pyserial)
-------------------------------------------------------------------
常用命令：
  python bfly_debug.py web                本地预览 Web 控制台(DEMO 模式) http://127.0.0.1:8080
  python bfly_debug.py status             查询飞控 /api/status
  python bfly_debug.py config --amp 48 --fmax 12 --assist 0.4
  python bfly_debug.py arm | disarm | cal
  python bfly_debug.py ws                 连接 ws://<host>/ws 打印遥测(1Hz 摘要)
  python bfly_debug.py udp --thr 0.2 --roll 0.1 --pitch 0 --yaw 0 --trim 0 --arm   UDP 模拟遥控(20Hz)
  python bfly_debug.py sim --seconds 10   仅发 UDP，不依赖串口，用于桌面联调
  python bfly_debug.py serial -p COM5     桥接 CH9102X 调试串口(115200)，输入 help/status/trim 0 12
  python bfly_debug.py scan               扫描串口
默认飞控地址 192.168.4.1（SoftAP Butterfly-XXXX）。
"""
import argparse
import base64
import hashlib
import json
import os
import socket
import struct
import sys
import threading
import time
import urllib.request

DEFAULT_HOST = "192.168.4.1"
UDP_PORT = 4210


def http(host, path, method="GET", timeout=2.0):
    url = f"http://{host}{path}"
    req = urllib.request.Request(url, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read().decode("utf-8", "replace")
        try:
            return json.loads(body)
        except Exception:
            return body


# ----------------------------- WebSocket 最小客户端 -----------------------------
class MiniWS:
    def __init__(self, host, port=80, path="/ws", timeout=3.0):
        self.sock = socket.create_connection((host, port), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (f"GET {path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\n"
               f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n")
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(1024)
        if b"101" not in buf.split(b"\r\n", 1)[0]:
            raise RuntimeError("WebSocket 握手失败: " + buf[:120].decode("latin1"))
        self.buf = buf.split(b"\r\n\r\n", 1)[1]

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text):
        data = text.encode()
        mask = os.urandom(4)
        hdr = bytes([0x81])
        if len(data) < 126:
            hdr += bytes([0x80 | len(data)])
        elif len(data) < 65536:
            hdr += bytes([0x80 | 126]) + struct.pack(">H", len(data))
        else:
            hdr += bytes([0x80 | 127]) + struct.pack(">Q", len(data))
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
        self.sock.sendall(hdr + mask + masked)

    def recv(self):
        while True:
            b0, b1 = self._read(2)
            op = b0 & 0x0F
            ln = b1 & 0x7F
            if ln == 126:
                ln = struct.unpack(">H", self._read(2))[0]
            elif ln == 127:
                ln = struct.unpack(">Q", self._read(8))[0]
            payload = self._read(ln)
            if op == 1:
                return payload.decode("utf-8", "replace")
            if op == 8:
                raise ConnectionError("ws close")
            if op == 9:  # ping -> pong
                self.sock.sendall(bytes([0x8A, 0]))


STATE = ["DISARMED", "ARMED", "FLYING", "FAILSAFE", "CALIBRATING"]
SRC = ["ESPNOW", "IBUS", "WEB", "NONE"]


def cmd_status(a):
    s = http(a.host, "/api/status")
    if isinstance(s, dict):
        print(json.dumps(s, ensure_ascii=False, indent=2))
        print(f"\n状态={STATE[s.get('state', 0)]}  控制源={SRC[s.get('src', 3)]}  电池={s.get('vbat', 0):.2f}V  "
              f"频率={s.get('flap_hz', 0):.2f}Hz  振幅={s.get('amp_deg', 0):.0f}°")
    else:
        print(s)


def cmd_config(a):
    q = []
    for k in ("assist", "fmin", "fmax", "amp"):
        v = getattr(a, k)
        if v is not None:
            q.append(f"{k}={v}")
    for i, v in enumerate(a.trim or []):
        q.append(f"t{i}={v}")
    path = "/api/config" + ("?" + "&".join(q) if q else "")
    print(http(a.host, path))


def cmd_led(a):
    q = [f"strip={a.strip}"]
    if a.mode is not None:
        q.append(f"mode={a.mode}")
    if a.bright is not None:
        q.append(f"bright={a.bright}")
    print(http(a.host, "/api/led?" + "&".join(q)))


def cmd_ws(a):
    ws = MiniWS(a.host, path="/ws")
    t0, n = time.time(), 0
    print(f"已连接 ws://{a.host}/ws，Ctrl-C 退出")
    while True:
        d = json.loads(ws.recv())
        n += 1
        if a.raw or time.time() - t0 >= 1.0:
            t0 = time.time()
            print(f"[{time.strftime('%H:%M:%S')}] {STATE[d.get('state', 0)]:<9} src={SRC[d.get('src', 3)]:<6} "
                  f"vbat={d.get('vbat', 0):.2f}V hz={d.get('flap_hz', 0):5.2f} amp={d.get('amp_deg', 0):4.0f}° "
                  f"roll={d.get('roll', 0):+5.1f} pitch={d.get('pitch', 0):+5.1f} "
                  f"sv=[{d.get('servo', [0, 0, 0, 0])[0]:.0f} {d.get('servo', [0, 0, 0, 0])[1]:.0f} "
                  f"{d.get('servo', [0, 0, 0, 0])[2]:.0f} {d.get('servo', [0, 0, 0, 0])[3]:.0f}] "
                  f"pkts={d.get('pkts_ok', 0)}/{d.get('pkts_bad', 0)} msgs/s={n}")


def cmd_udp(a):
    """向飞控 UDP 4210 发送控制帧: 'thr,roll,pitch,yaw,trim,arm,kill' (见 web.c)"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    period = 1.0 / a.rate
    print(f"UDP -> {a.host}:{UDP_PORT} @ {a.rate}Hz  thr={a.thr} roll={a.roll} pitch={a.pitch} yaw={a.yaw} trim={a.trim} arm={int(a.arm)} kill={int(a.kill)}")
    t0, n = time.time(), 0
    try:
        while a.seconds == 0 or time.time() - t0 < a.seconds:
            msg = f"{a.thr:.3f},{a.roll:.3f},{a.pitch:.3f},{a.yaw:.3f},{a.trim:.3f},{int(a.arm)},{int(a.kill)}"
            s.sendto(msg.encode(), (a.host, UDP_PORT))
            n += 1
            if n % a.rate == 0 and a.verbose:
                print(f"  sent {n} frames  ({msg})")
            time.sleep(period)
    except KeyboardInterrupt:
        pass
    print(f"完成：共发送 {n} 帧")


def cmd_web(a):
    import functools
    import http.server
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "firmware", "main", "www")
    root = os.path.abspath(root)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
    print(f"本地预览: http://127.0.0.1:{a.port}/  (离线 DEMO 模式，目录 {root})")
    http.server.ThreadingHTTPServer(("127.0.0.1", a.port), handler).serve_forever()


def cmd_serial(a):
    try:
        import serial
        from serial.tools import list_ports
    except ImportError:
        sys.exit("需要 pyserial：pip install pyserial")
    if a.list:
        for p in list_ports.comports():
            print(f"{p.device:<12} {p.description}  [{p.vid or '-'}:{p.pid or '-'}]")
        return
    if not a.port:
        sys.exit("请用 -p 指定串口，例如 -p COM5（或 --list 扫描）")
    ser = serial.Serial(a.port, a.baud, timeout=0.1)
    print(f"已打开 {a.port} @ {a.baud}。输入命令后回车（help 查看），Ctrl-C 退出")
    stop = False

    def reader():
        buf = b""
        while not stop:
            try:
                data = ser.read(256)
            except Exception:
                break
            if data:
                buf += data
                sys.stdout.write(data.decode("utf-8", "replace"))
                sys.stdout.flush()
    threading.Thread(target=reader, daemon=True).start()
    try:
        while True:
            line = sys.stdin.readline()
            if not line:
                break
            ser.write(line.encode())
    except KeyboardInterrupt:
        pass
    stop = True
    ser.close()


def main():
    p = argparse.ArgumentParser(description="BIOFLY 仿生蝴蝶调试工具")
    p.add_argument("--host", default=DEFAULT_HOST)
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("status")
    c = sub.add_parser("config"); c.add_argument("--assist", type=float); c.add_argument("--fmin", type=float)
    c.add_argument("--fmax", type=float); c.add_argument("--amp", type=float); c.add_argument("--trim", type=float, nargs=4)
    sub.add_parser("arm"); sub.add_parser("disarm"); sub.add_parser("cal")
    l = sub.add_parser("led"); l.add_argument("--strip", type=int, choices=(0, 1), default=0)
    l.add_argument("--mode", type=int, choices=range(0, 6), help="0 OFF/1 常亮/2 呼吸/3 频闪/4 翼律动/5 流水")
    l.add_argument("--bright", type=int, choices=range(0, 101), help="亮度 0-100")
    w = sub.add_parser("ws"); w.add_argument("--raw", action="store_true")
    u = sub.add_parser("udp")
    u.add_argument("--thr", type=float, default=0.0); u.add_argument("--roll", type=float, default=0.0)
    u.add_argument("--pitch", type=float, default=0.0); u.add_argument("--yaw", type=float, default=0.0)
    u.add_argument("--trim", type=float, default=0.0); u.add_argument("--arm", action="store_true")
    u.add_argument("--kill", action="store_true"); u.add_argument("--rate", type=int, default=20)
    u.add_argument("--seconds", type=float, default=0, help="0=一直发送直到 Ctrl-C")
    u.add_argument("--verbose", action="store_true")
    v = sub.add_parser("web"); v.add_argument("--port", type=int, default=8080)
    s = sub.add_parser("serial"); s.add_argument("-p", "--port"); s.add_argument("--baud", type=int, default=115200)
    s.add_argument("--list", action="store_true")
    sub.add_parser("scan")

    a = p.parse_args()
    if a.cmd in ("status", "arm", "disarm", "cal"):
        path = {"status": "/api/status", "arm": "/api/arm", "disarm": "/api/disarm", "cal": "/api/calibrate"}[a.cmd]
        print(http(a.host, path, "POST" if a.cmd != "status" else "GET"))
    elif a.cmd == "config":
        cmd_config(a)
    elif a.cmd == "led":
        cmd_led(a)
    elif a.cmd == "ws":
        cmd_ws(a)
    elif a.cmd == "udp":
        cmd_udp(a)
    elif a.cmd == "web":
        cmd_web(a)
    elif a.cmd == "serial":
        cmd_serial(a)
    elif a.cmd == "scan":
        a.list = True; a.port = None; a.baud = 115200
        cmd_serial(a)


if __name__ == "__main__":
    main()