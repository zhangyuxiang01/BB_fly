/* BIOFLY // X1 — Web 控制台前端
 * 与 ESP32-S3 固件 web.c 对接：
 *   WS  ws://192.168.4.1/ws   ← 20Hz 遥测 JSON；→ 20Hz 控制 JSON
 *   GET /api/config?assist=&fmax=&amp=&t0..t3=
 *   POST /api/arm | /api/disarm | /api/calibrate
 * 无设备连接时自动进入 DEMO 模式（本地生成遥测，方便离线预览与调 UI）。
 */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const STATE = ['DISARMED', 'ARMED', 'FLYING', 'FAILSAFE', 'CALIBRATING'];
  const SRC = ['ESPNOW', 'IBUS', 'WEB', 'NONE'];

  /* ---------------- 本地控制状态 ---------------- */
  const ctl = { thr: 0, roll: 0, pitch: 0, yaw: 0, trim: 0, arm: false, kill: false };
  let ws = null, online = false, demo = false, wsRetry = null;
  let telem = null;          // 最新遥测
  const cfg = { fmin: 1.5, fmax: 11.0, amp: 46, assist: 0.35 };
  let cfgTimer = 0;

  function log(msg, cls = '') {
    const box = $('log');
    const d = document.createElement('div');
    d.textContent = `[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] ${msg}`;
    if (cls) d.className = cls;
    box.appendChild(d);
    while (box.children.length > 40) box.removeChild(box.firstChild);
  }
  let toastTimer = 0;
  function toast(msg, danger = false) {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'toast show' + (danger ? ' danger' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), 1800);
  }

  /* ---------------- WebSocket ---------------- */
  function connect() {
    clearTimeout(wsRetry);
    try {
      ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    } catch (e) { fallbackDemo('WebSocket 创建失败'); return; }
    ws.onopen = () => {
      online = true; demo = false;
      $('pill-link').classList.add('on'); $('v-link').textContent = 'WS ONLINE';
      log('WebSocket 已连接飞控 · 遥测 20Hz', 'ok');
      pushConfig();
    };
    ws.onmessage = (ev) => {
      try { const t = JSON.parse(ev.data); if (t && t.vbat !== undefined) telem = t; } catch (e) { /* ignore */ }
    };
    ws.onclose = () => {
      const was = online;
      online = false;
      $('pill-link').classList.remove('on');
      $('v-link').textContent = 'OFFLINE';
      if (was) log('WebSocket 断开，1s 后重连…', 'warn');
      wsRetry = setTimeout(connect, 1000);
    };
    ws.onerror = () => {
      if (!online && !demo) fallbackDemo('未发现飞控热点，启用本机 DEMO');
    };
  }
  function fallbackDemo(reason) {
    if (demo) return;
    demo = true; online = false;
    $('pill-link').classList.add('on'); $('v-link').textContent = 'DEMO';
    log(reason + '（数据为本地模拟，非真实飞行）', 'warn');
    if (!ctl.thr) { ctl.thr = 0.42; setStickUI(); }
    demoState = 2; // FLYING
  }

  /* ---------------- DEMO 遥测生成 ---------------- */
  let demoState = 0, demoPhase = 0, demoUptime = 0, demoSeq = 0;
  function demoTelemetry(dt) {
    demoUptime += dt; demoSeq++;
    const assist = cfg.assist;
    ctl.arm = demoState >= 1;
    if (ctl.kill) demoState = 0;
    if (demoState === 0) {
      ctl.thr *= 0.96;
    }
    let state = demoState;
    if (state === 1 && ctl.thr > 0.08) state = 2;
    const hz = state === 2 ? cfg.fmin + clamp(ctl.thr, 0, 1) * (cfg.fmax - cfg.fmin) : 0;
    demoPhase += 2 * Math.PI * hz * dt;
    const phase = ((demoPhase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const amp = state === 2 ? clamp(cfg.amp + ctl.trim * 14, 5, 62) : 0;
    const rollAng = state === 2 ? ctl.roll * 26 + Math.sin(demoUptime * 1.3) * 3.2 : Math.sin(demoUptime * 0.4) * 1.5;
    const pitchAng = state === 2 ? ctl.pitch * 18 + Math.sin(demoUptime * 0.9) * 2.0 : Math.cos(demoUptime * 0.3) * 1.2;
    const ampRad = amp * Math.PI / 180;
    const wingL = 1520 + Math.sin(demoPhase) * ampRad * 600 + ctl.roll * 90;
    const wingR = 1520 + Math.sin(demoPhase + Math.PI + ctl.yaw * 0.55) * ampRad * 600 - ctl.roll * 90;
    const tailP = 1520 + pitchAng * 6;
    const tailR = 1520 + rollAng * 4;
    const vbat = 4.18 - 0.20 * clamp(ctl.thr, 0, 1) - 0.07 * (demoState === 2 ? 1 : 0) + Math.sin(demoUptime * 2.1) * 0.008;
    const cur = state === 2 ? 1.1 + Math.abs(Math.sin(demoPhase)) * 0.9 + Math.sin(demoUptime * 4.1) * 0.12 : (state === 1 ? 0.32 : 0);
    return {
      state, src: 2, vbat,
      flap_hz: hz, amp_deg: amp, phase_deg: phase * 180 / Math.PI,
      servo: [wingL, wingR, tailP, tailR], trim: [0, 0, 0, 0],
      roll: rollAng, pitch: pitchAng,
      yaw_rate: state === 2 ? ctl.yaw * 40 + Math.sin(demoUptime * 2.3) * 8 : 0,
      accel_g: 1.0 + (state === 2 ? Math.sin(demoPhase) * 0.25 * (amp / 46) : 0),
      temp_c: 31.5 + Math.sin(demoUptime * 0.05) * 0.6,
      imu_ok: 1, uptime_ms: demoUptime * 1000,
      pkts_ok: demoSeq, pkts_bad: 0, loop_us: 1820 + Math.round(Math.sin(demoUptime * 3) * 60),
      servo_curr: cur, overcurrent: false, stall_trips: 0,
      vbat_full: 4.35, vbat_warn: 3.75, vbat_crit: 3.50, vbat_cutoff: 3.35,
      assist, f_min: cfg.fmin, f_max: cfg.fmax, amp_base: cfg.amp,
      led_mode: led.mode.slice(), led_bright: led.bright.slice(),
    };
  }

  /* ---------------- 控制下发 20Hz ---------------- */
  setInterval(() => {
    if (!online || !ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify({
      thr: +ctl.thr.toFixed(3), roll: +ctl.roll.toFixed(3), pitch: +ctl.pitch.toFixed(3),
      yaw: +ctl.yaw.toFixed(3), trim: +ctl.trim.toFixed(3), arm: ctl.arm, kill: ctl.kill,
    }));
  }, 50);

  /* ---------------- UI 绑定 : 虚拟摇杆 ---------------- */
  const stick = $('stick'), knob = $('knob');
  let dragId = null;
  function setStickUI() {
    const R = 64;
    const x = ctl.roll * R, y = -ctl.thr * R;
    knob.style.transform = `translate(${x}px,${y}px)`;
    $('v-thr').textContent = Math.round(ctl.thr * 100) + '%';
    $('v-roll').textContent = ctl.roll.toFixed(2);
  }
  function stickFromEvent(e) {
    const r = stick.getBoundingClientRect();
    const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2 - 26), -1, 1);
    const ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2 - 26), -1, 1);
    ctl.roll = nx; ctl.thr = clamp(-ny, 0, 1);
    setStickUI();
  }
  stick.addEventListener('pointerdown', (e) => { dragId = e.pointerId; stick.setPointerCapture(dragId); stick.classList.add('active'); stickFromEvent(e); e.preventDefault(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === dragId) stickFromEvent(e); });
  const stickEnd = (e) => {
    if (e.pointerId !== dragId) return;
    dragId = null; stick.classList.remove('active');
    // 松手：横滚回中，油门保留（便于单手操控）
    ctl.roll = 0; setStickUI();
  };
  stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
  setStickUI();

  function bindRange(id, valId, key, fmt) {
    const r = $(id), v = $(valId);
    r.addEventListener('input', () => {
      ctl[key] = parseFloat(r.value);
      v.textContent = fmt ? fmt(ctl[key]) : ctl[key].toFixed(2);
    });
  }
  bindRange('rng-pitch', 'v-pitch', 'pitch'); bindRange('rng-yaw', 'v-yaw', 'yaw'); bindRange('rng-trim', 'v-trim', 'trim');

  /* ---------------- ARM / DISARM / KILL ---------------- */
  function post(path) {
    if (demo) return Promise.resolve();
    return fetch(path, { method: 'POST' }).catch(() => {});
  }
  $('btn-arm').addEventListener('click', () => {
    if (ctl.thr > 0.05) { toast('油门需归零后才能解锁', true); log('解锁被拒绝：油门 ' + Math.round(ctl.thr * 100) + '% 未归零', 'warn'); return; }
    ctl.kill = false; ctl.arm = true;
    if (demo) demoState = 1;
    post('/api/arm'); toast('解锁请求已发送 · 等待飞控确认'); log('ARM 请求已发送（需 L1 开关向上 + 油门 < 5%）');
  });
  $('btn-disarm').addEventListener('click', () => {
    ctl.arm = false; ctl.kill = false;
    if (demo) demoState = 0;
    post('/api/disarm'); toast('已发送锁定 / 断电指令'); log('DISARM 已发送', 'warn');
  });
  $('btn-kill').addEventListener('click', () => {
    ctl.kill = true; ctl.arm = false;
    if (demo) demoState = 0;
    post('/api/disarm'); toast('紧急停机！舵机电源已切断', true); log('KILL SWITCH 触发 · 所有舵机断电', 'err');
    $('btn-kill').classList.add('active');
    setTimeout(() => $('btn-kill').classList.remove('active'), 1200);
  });

  /* ---------------- 参数整定 ---------------- */
  lashConfigUI();
  function lashConfigUI() {
    const map = [['rng-fmin', 'v-fmin', 'fmin', (v) => v.toFixed(1)], ['rng-fmax', 'v-fmax', 'fmax', (v) => v.toFixed(1)],
                 ['rng-amp', 'v-amp', 'amp', (v) => v.toFixed(0)], ['rng-assist', 'v-assist', 'assist', (v) => v.toFixed(2)]];
    map.forEach(([rid, vid, key, fmt]) => {
      $(rid).addEventListener('input', () => {
        cfg[key] = parseFloat($(rid).value);
        if (cfg.fmax < cfg.fmin + 1) { cfg.fmax = cfg.fmin + 1; $('rng-fmax').value = cfg.fmax; $('v-fmax').textContent = cfg.fmax.toFixed(1); }
        $(vid).textContent = fmt(cfg[key]);
        clearTimeout(cfgTimer); cfgTimer = setTimeout(pushConfig, 250);
      });
    });
  }
  function pushConfig() {
    if (!online) return;
    const q = new URLSearchParams({
      assist: cfg.assist.toFixed(2), fmin: cfg.fmin.toFixed(1), fmax: cfg.fmax.toFixed(1), amp: cfg.amp.toFixed(0),
      t0: 0, t1: 0, t2: 0, t3: 0,
    });
    fetch('/api/config?' + q.toString()).then(() => log('参数已写入飞控：F ' + cfg.fmin + '–' + cfg.fmax + 'Hz · AMP ' + cfg.amp + '° · ASSIST ' + cfg.assist)).catch(() => {});
  }

  /* ---------------- 遥测渲染 ---------------- */
  const RING = 2 * Math.PI * 50;
  let lastState = -1, lastSrc = -1;
  function render(t) {
    // 顶栏
    const st = t.state | 0;
    $('v-mode').textContent = STATE[st] || 'UNKNOWN';
    $('pill-mode').className = 'pill ' + (st === 0 || st === 4 ? 'on' : st === 3 ? 'fail' : 'armed');
    $('v-src').textContent = SRC[t.src | 0] || '—';
    $('pill-src').className = 'pill ' + (t.src !== 3 ? 'on' : '');
    if (st !== lastState) {
      if (lastState !== -1) log('状态切换 ' + STATE[lastState] + ' → ' + STATE[st], st === 3 ? 'err' : st === 2 ? 'ok' : '');
      lastState = st;
    }
    if ((t.src | 0) !== lastSrc) { if (lastSrc !== -1) log('控制源 → ' + (SRC[t.src] || '未知')); lastSrc = t.src | 0; }
    if (!t.imu_ok) $('pill-src').classList.add('fail'); else $('pill-src').classList.remove('fail');
    const up = Math.floor((t.uptime_ms || 0) / 1000);
    $('v-up').textContent = String(Math.floor(up / 60)).padStart(2, '0') + ':' + String(up % 60).padStart(2, '0');

    // 电池
    const v = +t.vbat || 0;
    const vFull = t.vbat_full !== undefined ? +t.vbat_full : 4.35;
    const vCut = t.vbat_cutoff !== undefined ? +t.vbat_cutoff : 3.35;
    const pct = clamp((v - vCut) / (vFull - vCut), 0, 1);
    $('v-vbat').textContent = v.toFixed(2);
    $('v-battpct').textContent = (pct * 100).toFixed(0) + '%';
    const ring = $('batt-ring');
    ring.style.strokeDashoffset = RING * (1 - pct);
    ring.style.stroke = pct < 0.25 ? 'var(--danger)' : pct < 0.45 ? 'var(--warn)' : 'var(--cyan)';
    // 舵机电流 / 堵转保护
    const curA = +t.servo_curr || 0;
    if ($('v-curr')) $('v-curr').innerHTML = curA.toFixed(2) + '<i>A</i>';
    if ($('v-trips')) $('v-trips').textContent = String(t.stall_trips | 0);
    const ocCard = $('cur-card'), ocTxt = $('v-oc');
    if (ocCard && ocTxt) {
      const oc = !!t.overcurrent;
      ocCard.classList.toggle('danger', oc);
      ocCard.classList.toggle('warn', !oc && curA > 3.6);
      ocTxt.textContent = oc ? 'OVERCURRENT · CUT' : (curA > 3.6 ? 'HIGH LOAD · WATCH' : 'PROTECT OK');
    }

    // 舞台 HUD
    $('hud-hz').textContent = (+t.flap_hz || 0).toFixed(2);
    $('hud-amp').textContent = Math.round(+t.amp_deg || 0);
    $('hud-phase').textContent = Math.round(+t.phase_deg || 0);
    $('hud-loop').textContent = Math.round(+t.loop_us || 0);
    const sv = t.servo || [1520, 1520, 1520, 1520];
    $('st-wl').textContent = Math.round(sv[0]); $('st-wr').textContent = Math.round(sv[1]);
    $('st-tp').textContent = Math.round(sv[2]); $('st-tr').textContent = Math.round(sv[3]);
    for (let i = 0; i < 4; i++) {
      $('sv' + i).textContent = Math.round(sv[i]);
      const p = clamp((sv[i] - 600) / 1900, 0, 1);
      const bar = $('bar' + i);
      bar.style.left = Math.min(0.5, p) * 100 + '%';
      bar.style.width = Math.abs(p - 0.5) * 100 + '%';
    }
    // IMU
    $('v-rollang').textContent = (+t.roll || 0).toFixed(1) + '°';
    $('v-pitchang').textContent = (+t.pitch || 0).toFixed(1) + '°';
    $('v-gyro').textContent = (+t.yaw_rate || 0).toFixed(1);
    $('v-accel').textContent = (+t.accel_g || 0).toFixed(2);
    $('v-temp').textContent = (+t.temp_c || 0).toFixed(1);
    $('v-pkts').textContent = (t.pkts_ok || 0) + (t.pkts_bad ? '/' + t.pkts_bad : '');
    // 姿态球
    drawAttitude(+t.roll || 0, +t.pitch || 0);
    // 机身姿态
    const body = $('body');
    if (body) body.setAttribute('transform', `rotate(${clamp((+t.roll || 0) * 0.45, -22, 22)} 260 215)`);
    // 输入回显
    $('btn-arm').classList.toggle('active', st === 1 || st === 2);
    // 灯带回读（仅在线且飞控值不同，避免回写循环）
    if (online && Array.isArray(t.led_mode)) {
      for (let i = 0; i < 2; i++) {
        const m = t.led_mode[i] | 0, b = t.led_bright ? t.led_bright[i] | 0 : led.bright[i];
        if (m !== led.mode[i] || b !== led.bright[i]) { led.mode[i] = m; led.bright[i] = b; ledUi(i); }
      }
    }
    if (online) {
      // 飞控侧参数回读
      if (t.f_min !== undefined) { cfg.fmin = t.f_min; $('rng-fmin').value = cfg.fmin; $('v-fmin').textContent = (+cfg.fmin).toFixed(1); }
      if (t.f_max !== undefined) { cfg.fmax = t.f_max; $('rng-fmax').value = cfg.fmax; $('v-fmax').textContent = (+cfg.fmax).toFixed(1); }
      if (t.amp_base !== undefined) { cfg.amp = t.amp_base; $('rng-amp').value = cfg.amp; $('v-amp').textContent = (+cfg.amp).toFixed(0); }
      if (t.assist !== undefined) { cfg.assist = t.assist; $('rng-assist').value = cfg.assist; $('v-assist').textContent = (+cfg.assist).toFixed(2); }
    }
  }

  /* ---------------- 姿态球绘制 ---------------- */
  const att = $('attitude'), actx = att.getContext('2d');
  function drawAttitude(roll, pitch) {
    const W = att.width, H = att.height;
    actx.clearRect(0, 0, W, H);
    actx.save();
    actx.beginPath(); actx.rect(0, 0, W, H); actx.clip();
    actx.translate(W / 2, H / 2 + 8);
    actx.rotate(roll * Math.PI / 180);
    const off = clamp(pitch, -45, 45) * 3.2;
    // 天空 / 地面
    const sky = actx.createLinearGradient(0, -200, 0, 0);
    sky.addColorStop(0, '#0c3fa8'); sky.addColorStop(1, '#1c8cff');
    actx.fillStyle = sky; actx.fillRect(-260, -260 - off + 0, 520, 260 + off);
    const gnd = actx.createLinearGradient(0, 0, 0, 200);
    gnd.addColorStop(0, '#0a2a66'); gnd.addColorStop(1, '#03102a');
    actx.fillStyle = gnd; actx.fillRect(-260, off, 520, 300);
    // 地平线
    actx.strokeStyle = '#9df6ff'; actx.lineWidth = 2; actx.shadowColor = '#00e5ff'; actx.shadowBlur = 10;
    actx.beginPath(); actx.moveTo(-240, off); actx.lineTo(240, off); actx.stroke();
    actx.shadowBlur = 0;
    // 俯仰刻度
    actx.font = '9px Consolas, monospace'; actx.fillStyle = 'rgba(200,245,255,.85)'; actx.strokeStyle = 'rgba(160,235,255,.55)'; actx.lineWidth = 1;
    for (let d = -30; d <= 30; d += 10) {
      if (!d) continue;
      const y = off - d * 3.2, w = d % 20 === 0 ? 44 : 24;
      actx.beginPath(); actx.moveTo(-w, y); actx.lineTo(w, y); actx.stroke();
      if (d % 20 === 0) { actx.textAlign = 'right'; actx.fillText(String(d), -w - 5, y + 3); actx.textAlign = 'left'; actx.fillText(String(d), w + 5, y + 3); }
    }
    actx.restore();
    // 固定准星
    actx.save(); actx.translate(W / 2, H / 2 + 8); actx.strokeStyle = '#ffe066'; actx.lineWidth = 2; actx.shadowColor = '#ffcf40'; actx.shadowBlur = 6;
    actx.beginPath(); actx.moveTo(-46, 0); actx.lineTo(-14, 0); actx.moveTo(14, 0); actx.lineTo(46, 0); actx.moveTo(0, -10); actx.lineTo(0, -4); actx.stroke();
    actx.beginPath(); actx.arc(0, 0, 3.5, 0, Math.PI * 2); actx.stroke(); actx.restore();
    // 边框刻度
    actx.strokeStyle = 'rgba(0,229,255,.45)'; actx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const x = 14 + i * ((W - 28) / 12);
      actx.beginPath(); actx.moveTo(x, H - 8); actx.lineTo(x, H - (i % 3 === 0 ? 17 : 12)); actx.stroke();
    }
  }


  /* ---------------- 灯带控制（J7 / J8 · 1.25/2P · PWM 低边开关） ---------------- */
  const LED_MODES = ['OFF', '常亮', '呼吸', '频闪', '翼律动', '流水'];
  const led = { mode: [2, 2], bright: [60, 60] };
  let ledPaused = false;
  function ledUi(strip) {
    const card = document.querySelector(`.led-card[data-strip="${strip}"]`);
    if (!card) return;
    card.querySelectorAll('.led-modes button').forEach(b => b.classList.toggle('on', +b.dataset.mode === led.mode[strip]));
    $('ledbright-' + strip).value = led.bright[strip];
    $('ledb-' + strip).textContent = led.bright[strip] + '%';
    $('led-state-' + strip).textContent = LED_MODES[led.mode[strip]] || '—';
  }
  function pushLed(strip) {
    ledUi(strip);
    if (online) fetch(`/api/led?strip=${strip}&mode=${led.mode[strip]}&bright=${led.bright[strip]}`).catch(() => {});
    log(`灯带 ${strip ? 'B' : 'A'}：${LED_MODES[led.mode[strip]]} · 亮度 ${led.bright[strip]}%`);
  }
  for (let i = 0; i < 2; i++) {
    $('ledmodes-' + i).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      led.mode[i] = +b.dataset.mode; pushLed(i);
    });
    $('ledbright-' + i).addEventListener('input', (e) => {
      led.bright[i] = +e.target.value; pushLed(i);
    });
    ledUi(i);
  }
  function updateLedVisual(now) {
    const t = now / 1000;
    for (let i = 0; i < 2; i++) {
      const m = led.mode[i], b = led.bright[i] / 100;
      let k = 0;
      if (m === 0) k = 0;
      else if (m === 1) k = 1;
      else if (m === 2) k = 0.5 - 0.5 * Math.cos(2 * Math.PI * 0.3 * t);
      else if (m === 3) k = (t % 0.25) < 0.06 ? 1 : 0;
      else if (m === 4) {
        const hz = telem ? Math.max(0, +telem.flap_hz || 0) : 3.5;
        const amp = telem ? +telem.amp_deg || 0 : 40;
        k = amp > 3 && hz > 0.1 ? 0.18 + 0.82 * Math.abs(Math.sin(2 * Math.PI * hz * t)) : 0.25;
      } else if (m === 5) k = 0.08 + 0.92 * (0.5 - 0.5 * Math.cos(2 * Math.PI * 0.8 * t + (i === 0 ? 0 : Math.PI)));
      const duty = Math.max(0, Math.min(1, b * k));
      const glow = $('ledglow-' + i);
      if (glow) glow.style.opacity = (0.06 + 0.9 * duty).toFixed(3);
      const spans = $('ledstrip-' + i).children;
      for (let j = 0; j < spans.length; j++) {
        const wave = m === 5 ? Math.max(0, Math.sin(2 * Math.PI * 0.8 * t + (i ? Math.PI : 0) - j * 0.6)) : 1;
        spans[j].style.opacity = (0.08 + 0.92 * duty * (m === 5 ? (0.25 + 0.75 * wave) : 1)).toFixed(3);
      }
    }
  }
  setInterval(() => updateLedVisual(performance.now()), 40);

  /* ---------------- 三版电子蝴蝶皮肤（A 霓虹电路 / B 全息仿生 / C 机甲外骨骼） ---------------- */
  const SKIN_NAMES = ['A · 蓝图电路装甲', 'B · 碳纤蜂巢机甲', 'C · 双模融合翼'];
  const skinVariants = Array.from(document.querySelectorAll('.bfly-variant'));
  const skinButtons = Array.from(document.querySelectorAll('.skin-switch button'));
  let skinIndex = 0;
  function setSkin(i, persist = true) {
    if (!skinVariants.length) return;
    skinIndex = ((i % skinVariants.length) + skinVariants.length) % skinVariants.length;
    skinVariants.forEach((g, k) => g.classList.toggle('active', k === skinIndex));
    skinButtons.forEach((b, k) => b.classList.toggle('on', k === skinIndex));
    document.body.dataset.skin = String(skinIndex);
    const label = $('v-skin');
    if (label) label.textContent = SKIN_NAMES[skinIndex] || '';
    if (persist) { try { localStorage.setItem('biofly_skin', String(skinIndex)); } catch (e) { /* ignore */ } }
  }
  (function initSkin() {
    const q = new URLSearchParams(location.search).get('skin');
    let want = 0;
    if (q !== null && q !== '' && !Number.isNaN(+q)) want = +q;
    else { try { const s = localStorage.getItem('biofly_skin'); if (s !== null) want = +s; } catch (e) { /* ignore */ } }
    setSkin(want, false);
    skinButtons.forEach((b, k) => b.addEventListener('click', () => {
      setSkin(k);
      toast('蝴蝶皮肤：' + SKIN_NAMES[k]);
      log('电子蝴蝶样式切换 → ' + SKIN_NAMES[k]);
    }));
  })();

  /* ---------------- 主循环：蝴蝶动画 & DEMO 驱动 ---------------- */
  const wingLs = Array.from(document.querySelectorAll('#butterfly .wing.left'));
  const wingRs = Array.from(document.querySelectorAll('#butterfly .wing.right'));
  let phase = 0, lastT = performance.now(), simAcc = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const t = telem;   // DEMO 遥测由下方 50ms 定时器统一生成，这里只做动画
    if (t) {
      const hz = Math.max(0, +t.flap_hz || 0);
      phase += 2 * Math.PI * hz * dt;
      const amp = Math.max(0, +t.amp_deg || 0);
      const a = Math.sin(phase) * amp;
      const rollBias = clamp((+t.roll || 0) * 0.28, -12, 12);
      const tl = `rotate(${-a - rollBias}deg)`, tr = `rotate(${a - rollBias}deg)`;
      for (const w of wingLs) w.style.transform = tl;
      for (const w of wingRs) w.style.transform = tr;
    }
    requestAnimationFrame(loop);
  }
  // 简化：demo 每帧直接生成（保证姿态球/数字同步 20Hz 视觉）
  const _origLoop = loop;
  requestAnimationFrame((n) => { lastT = n; _origLoop(n); });
  setInterval(() => { if (demo) { telem = demoTelemetry(0.05); render(telem); } }, 50);

  /* ---------------- 粒子背景 ---------------- */
  const fx = $('fx'), fctx = fx.getContext('2d');
  let parts = [];
  function resizeFx() {
    fx.width = innerWidth; fx.height = innerHeight;
    const n = Math.min(110, Math.round(innerWidth / 14));
    parts = Array.from({ length: n }, () => ({
      x: Math.random() * fx.width, y: Math.random() * fx.height,
      r: Math.random() * 1.6 + 0.4, s: Math.random() * 0.22 + 0.04,
      a: Math.random() * 0.55 + 0.15,
    }));
  }
  resizeFx(); addEventListener('resize', resizeFx);
  function drawFx() {
    fctx.clearRect(0, 0, fx.width, fx.height);
    for (const p of parts) {
      p.y -= p.s; if (p.y < -4) { p.y = fx.height + 4; p.x = Math.random() * fx.width; }
      fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fctx.fillStyle = `rgba(90,210,255,${p.a})`; fctx.shadowColor = '#00c8ff'; fctx.shadowBlur = 8; fctx.fill();
    }
    fctx.shadowBlur = 0;
    // 星座连线
    fctx.lineWidth = 0.5;
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const dx = parts[i].x - parts[j].x, dy = parts[i].y - parts[j].y, d = dx * dx + dy * dy;
      if (d < 12000) { fctx.strokeStyle = `rgba(0,180,255,${(1 - d / 12000) * 0.12})`; fctx.beginPath(); fctx.moveTo(parts[i].x, parts[i].y); fctx.lineTo(parts[j].x, parts[j].y); fctx.stroke(); }
    }
    requestAnimationFrame(drawFx);
  }
  requestAnimationFrame(drawFx);

  /* ---------------- 时钟 & 启动 ---------------- */
  setInterval(() => { $('v-clock').textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false }); }, 500);
  log('BIOFLY 控制台就绪 · 目标 ws://192.168.4.1/ws');
  log('提示：ARM 前请将油门摇杆归零，L1 三档开关拨到上档');
  connect();
  // 首次本地渲染（即使 WS 尚未返回也先显示 DEMO 画面）
  setTimeout(() => { if (!telem) fallbackDemo('演示模式'); }, 900);
})();


/* ---------------- OV3660 camera / MJPEG ---------------- */
(() => {
  const img = document.getElementById('cam-img');
  const view = img ? img.closest('.cam-view') : null;
  if (!img || !view) return;
  const badge = document.getElementById('cam-badge');
  const stateEl = document.getElementById('cam-state');
  const startBtn = document.getElementById('cam-start');
  const stopBtn = document.getElementById('cam-stop');
  const snapBtn = document.getElementById('cam-snap');
  let streaming = false;

  function setUi(mode, text) {
    view.classList.toggle('live', mode === 'live');
    badge.classList.remove('live', 'err');
    if (mode === 'live') badge.classList.add('live');
    if (mode === 'err') badge.classList.add('err');
    badge.textContent = mode === 'live' ? '● LIVE' : (mode === 'err' ? 'ERROR' : 'OFFLINE');
    if (stateEl) stateEl.textContent = text || (mode === 'live' ? 'MJPEG LIVE' : 'STANDBY');
  }

  async function cameraCmd(cmd) {
    const r = await fetch('/api/camera?cmd=' + encodeURIComponent(cmd), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  async function refreshStatus() {
    try {
      const j = await cameraCmd('status');
      if (!j.ready) setUi('idle', 'NO SENSOR');
      else if (!streaming) setUi('idle', 'READY');
    } catch (_) { setUi('err', 'UNREACHABLE'); }
  }

  if (startBtn) startBtn.addEventListener('click', async () => {
    try {
      const j = await cameraCmd('start');
      if (!j.ready) { setUi('err', 'NO SENSOR'); return; }
      streaming = true;
      img.src = '/stream?t=' + Date.now();
      setUi('live', 'MJPEG LIVE');
    } catch (_) { setUi('err', 'START FAILED'); }
  });

  if (stopBtn) stopBtn.addEventListener('click', async () => {
    streaming = false;
    try { await cameraCmd('stop'); } catch (_) {}
    img.removeAttribute('src');
    setUi('idle', 'STOPPED');
  });

  if (snapBtn) snapBtn.addEventListener('click', async () => {
    try {
      const r = await fetch('/capture?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'butterfly_' + new Date().toISOString().replace(/[:.]/g, '-') + '.jpg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (_) { setUi('err', 'SNAPSHOT FAILED'); }
  });

  img.addEventListener('load', () => { if (streaming) setUi('live', 'MJPEG LIVE'); });
  img.addEventListener('error', () => { if (streaming) { streaming = false; setUi('err', 'STREAM LOST'); } });

  refreshStatus();
})();
