import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';
import { Tag, Panel, Kicker, BeatBars, Stat, fadeUp } from '../components/Fx';
import { clamp, beatPulse, rnd, FPB } from '../fx';
import simdata from '../simdata.json';

/* ---------------- 04 · CLI 用法 ---------------- */
const CLI_CMDS = [
  'lceda-pro doctor',
  'lceda-pro session list',
  'lceda-pro invoke --target pcb --script q1.js',
  'lceda-pro doc api --keyword pcb_PrimitiveLine',
  'lceda-pro --mcp stdio',
];
const CLI_OUT = [
  { cmd: CLI_CMDS[0], lines: ['ok: true', 'connected: true', 'versionMatch: true', 'bridgeVersion: 4.1.140.8cc86230'] },
  { cmd: CLI_CMDS[1], lines: ['tab: 7e2079b3... @ 9b9b229d...', 'activated: true   ready: true', 'project: Biomimetic_Butterfly v7 (copy)'] },
  { cmd: CLI_CMDS[2], lines: ['comps: 125   pads: 467', 'lines: 3700  vias: 479  nets: 96', 'durationMs: 6302'] },
  { cmd: CLI_CMDS[3], lines: ['eda_pcb / eda_check / eda_script', 'eda_export / eda_project', 'pcb_PrimitiveLine.create(...)'] },
  { cmd: CLI_CMDS[4], lines: ['MCP stdio server ready', 'tools: 30+ EDA primitives', 'AI agent connected'] },
];
const CAPS = [
  { k: 'SESSION', zh: '会话', en: 'session', d: '连接工程 / 标签页 / 就绪状态' },
  { k: 'INVOKE', zh: '调用', en: 'invoke', d: '在编辑器内跑脚本读写 PCB' },
  { k: 'DOC API', zh: '文档', en: 'doc api', d: '查 API 手册与参数签名' },
  { k: 'MCP STDIO', zh: 'MCP', en: '--mcp stdio', d: '给 AI Agent 的标准工具通道' },
];

export const Scene04CLI: React.FC = () => {
  const f = useCurrentFrame();
  const seg = Math.min(4, Math.floor(f / 44));
  const local = f - seg * 44;
  const typed = Math.max(0, Math.min(CLI_CMDS[seg].length, Math.floor((local - 2) * 1.9)));
  const shown = Math.max(0, Math.min(CLI_OUT[seg].lines.length, Math.floor((local - 12) / 5)));
  const pulse = beatPulse(f);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 640px at 26% 46%, rgba(47,123,255,${0.18 + 0.08 * pulse}), transparent 66%), radial-gradient(760px 560px at 88% 74%, rgba(53,224,194,0.13), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 12) }}><Kicker index="02" text="CLI 用法 · 一个 CLI 全接管" /></div>
      <div style={{ position: 'absolute', left: 88, top: 166, fontFamily: FONT.zh, fontSize: 54, fontWeight: 800, color: C.text, ...fadeUp(f, 4, 12) }}>
        会话、调用、文档、MCP
      </div>
      <div style={{ position: 'absolute', left: 88, top: 240 }}><Tag text="真实 CLI 命令 · 文档与回包" /></div>

      <Panel w={1090} h={492} glow={C.ai} style={{ position: 'absolute', left: 88, top: 304 }}>
        <div style={{ height: 50, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c }} />)}
          <div style={{ marginLeft: 14, fontFamily: FONT.mono, fontSize: 19, color: C.dim }}>bash · lceda-pro</div>
          <div style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.ai }}>STEP {seg + 1}/5</div>
        </div>
        <div style={{ padding: '26px 32px', fontFamily: FONT.mono, fontSize: 23, lineHeight: 1.65 }}>
          <div><span style={{ color: C.ai, fontWeight: 700 }}>{'$ '}</span><span style={{ color: C.text }}>{CLI_CMDS[seg].slice(0, typed)}</span>{typed < CLI_CMDS[seg].length ? <span style={{ display: 'inline-block', width: 12, height: 24, marginLeft: 4, backgroundColor: C.ai, verticalAlign: 'middle' }} /> : null}</div>
          <div style={{ marginTop: 14 }}>
            {CLI_OUT[seg].lines.slice(0, shown).map((l, i) => (
              <div key={i} style={{ color: i === 0 ? C.green : '#BFCBE0', backgroundColor: i === 0 ? 'rgba(61,220,132,0.10)' : 'transparent', borderLeft: `3px solid ${i === 0 ? C.green : 'transparent'}`, paddingLeft: 10 }}>{l}</div>
            ))}
          </div>
        </div>
        <div style={{ position: 'absolute', left: 32, bottom: 24 }}><BeatBars count={40} f={f} color={C.ai} /></div>
      </Panel>

      <div style={{ position: 'absolute', left: 1220, top: 168, width: 620 }}>
        {CAPS.map((c, i) => {
          const on = f > 10 + i * 44;
          const activeCard = i === [0, 0, 1, 2, 3][seg];
          return (
            <div key={c.k} style={{ marginBottom: 16, padding: '16px 22px', borderRadius: 12, border: `1px solid ${activeCard ? C.ai : C.line}`, backgroundColor: activeCard ? 'rgba(53,224,194,0.09)' : 'rgba(10,16,28,0.88)', boxShadow: activeCard ? `0 0 34px rgba(53,224,194,0.28)` : 'none', opacity: on ? 1 : 0.28, transform: `translateX(${(1 - clamp((f - (10 + i * 44)) / 12)) * 30}px)` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: activeCard ? C.ai : C.dimSoft, boxShadow: activeCard ? `0 0 16px ${C.ai}` : 'none' }} />
                <span style={{ fontFamily: FONT.num, fontSize: 20, fontWeight: 700, letterSpacing: 2, color: activeCard ? C.ai : C.dim }}>{c.k}</span>
                <span style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 18, color: C.brandSoft }}>{c.en}</span>
              </div>
              <div style={{ marginTop: 8, fontFamily: FONT.zh, fontSize: 21, color: C.text, fontWeight: 600 }}>{c.zh}</div>
              <div style={{ marginTop: 4, fontFamily: FONT.zh, fontSize: 18, color: C.dim }}>{c.d}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 88, top: 828, fontFamily: FONT.mono, fontSize: 19, color: C.dimSoft }}>lceda-pro 4.1.140 · doctor / session / invoke / doc api / --mcp stdio</div>
    </AbsoluteFill>
  );
};

/* ---------------- 05 · 一句话需求 ---------------- */
const BRIEF = '做一块 30×80 mm 的四层仿生蝴蝶飞控板，ESP32-S3 主控，带 IMU、电源与保护、LED 指示，DRC 0 可打样。';
export const Scene05Brief: React.FC = () => {
  const f = useCurrentFrame();
  const typed = Math.max(0, Math.min(BRIEF.length, Math.floor((f - 8) * 1.35)));
  const stats = [
    { v: '125', l: '器件 / 467 焊盘', c: C.brandSoft },
    { v: '96', l: '网络 / 38 个 NC 空焊盘', c: C.ai },
    { v: '4', l: '层 · 1 Top / 15 / 16 / 2', c: C.amber },
    { v: '30×80', l: 'mm 板框 · 1.6 mm', c: C.green },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at 50% 30%, rgba(47,123,255,${0.16 + 0.08 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 130, textAlign: 'center', ...fadeUp(f, 0, 12) }}>
        <Kicker index="03" text="一句话需求" color={C.brandSoft} />
        <div style={{ marginTop: 18, fontFamily: FONT.zh, fontSize: 58, fontWeight: 800, color: C.text }}>把整块板，交给 AI</div>
      </div>
      <Panel w={1500} h={190} glow={C.brand} style={{ position: 'absolute', left: 210, top: 300, ...fadeUp(f, 6, 14) }}>
        <div style={{ height: 46, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.ai, boxShadow: `0 0 14px ${C.ai}` }} />
          <span style={{ fontFamily: FONT.zh, fontSize: 20, color: C.dim }}>AI Agent · 需求输入</span>
          <span style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.brandSoft }}>prompt → board</span>
        </div>
        <div style={{ padding: '24px 32px', fontFamily: FONT.zh, fontSize: 30, fontWeight: 600, color: C.text, lineHeight: 1.5 }}>
          {BRIEF.slice(0, typed)}
          {typed < BRIEF.length ? <span style={{ display: 'inline-block', width: 14, height: 32, backgroundColor: C.ai, marginLeft: 5, verticalAlign: 'middle' }} /> : null}
        </div>
      </Panel>
      <div style={{ position: 'absolute', left: 210, top: 528, display: 'flex', gap: 18 }}>
        {stats.map((s, i) => (
          <div key={s.v} style={{ ...fadeUp(f, 26 + i * 9, 12) }}><Stat value={s.v} label={s.l} color={s.c} w={352} /></div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 210, top: 726, display: 'flex', alignItems: 'center', gap: 20, ...fadeUp(f, 70, 14) }}>
        <Tag text="规格取自真实工程：125 器件 / 467 焊盘 / 96 网络 / 4 层" color={C.green} />
        <span style={{ fontFamily: FONT.mono, fontSize: 19, color: C.dimSoft }}>step1_read.out.json · lceda-pro invoke</span>
      </div>
      <div style={{ position: 'absolute', left: 210, top: 800 }}><BeatBars count={64} height={40} f={f} /></div>
    </AbsoluteFill>
  );
};

/* ---------------- 06 · 原理图 ---------------- */
const AGENT_NAMES = ['SCH_P1', 'MCU', 'IMU', 'USB', 'PWR', 'PROT', 'LED', 'SILK'];
const DROPS = [
  { x: 330, y: 250, l: 'U1 ESP32-S3' }, { x: 690, y: 330, l: 'U2 MPU6050' },
  { x: 1020, y: 232, l: 'U3 CH9102X' }, { x: 480, y: 560, l: 'U17 LGS4056H' },
  { x: 860, y: 620, l: 'U6 Type-C' }, { x: 1260, y: 470, l: 'Q1 AOD4185' },
  { x: 1160, y: 700, l: 'LED1-3' }, { x: 700, y: 760, l: 'NET LABEL' },
];
export const Scene06Schematic: React.FC = () => {
  const f = useCurrentFrame();
  const sheet = f < 180 ? 0 : 1;
  const local = f - sheet * 180;
  const zoom = interpolate(local, [0, 180], [1.02, 1.08]);
  const appear = clamp(local / 10);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 60, top: 118, width: 1800, height: 790, overflow: 'hidden', borderRadius: 14, border: `1px solid ${C.line}`, boxShadow: '0 30px 90px rgba(0,0,0,0.7)' }}>
        <Img src={staticFile('gui/sch_p1_window.png')} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(0.72) saturate(0.9)' }} />
        {sheet === 1 ? <Img src={staticFile('gui/sch_p2_window.png')} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`, filter: 'brightness(0.72) saturate(0.9)', opacity: appear }} /> : null}
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(4,7,13,0.55) 0%, transparent 22%, transparent 70%, rgba(4,7,13,0.72) 100%)' }} />
        {/* agent cursors */}
        {AGENT_NAMES.map((name, i) => {
          const t = clamp((local - i * 14 - 6) / 24);
          if (t <= 0) return null;
          const d = DROPS[i];
          const x = interpolate(t, [0, 1], [d.x + 260, d.x], { easing: Easing.out(Easing.cubic) });
          const y = interpolate(t, [0, 1], [d.y - 190, d.y], { easing: Easing.out(Easing.cubic) });
          const col = C.agents[i];
          return (
            <div key={name} style={{ position: 'absolute', left: x, top: y, opacity: t }}>
              <svg width="22" height="26" viewBox="0 0 22 26"><path d="M1 1 L1 21 L7 16 L11 25 L15 23 L11 15 L19 15 Z" fill={col} stroke="#04070D" strokeWidth="1.4" /></svg>
              <div style={{ marginLeft: 16, marginTop: -4, padding: '3px 9px', borderRadius: 5, backgroundColor: col, color: '#04070D', fontFamily: FONT.mono, fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap' }}>{name}</div>
              {t > 0.85 ? <div style={{ marginTop: 8, marginLeft: 16, padding: '5px 10px', borderRadius: 6, border: `1px solid ${col}`, backgroundColor: 'rgba(6,10,18,0.9)', fontFamily: FONT.mono, fontSize: 16, color: col, whiteSpace: 'nowrap', boxShadow: `0 0 18px ${col}55` }}>＋ {d.l}</div> : null}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="04" text="原理图 · 八个 Agent 光标" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112, display: 'flex', gap: 10 }}>
        <Tag text={sheet === 0 ? 'P1 主控 · 外设' : 'P2 电源 · 保护'} color={sheet === 0 ? C.brandSoft : C.amber} />
        <Tag text="真实客户端原理图截图" color={C.green} />
      </div>
      <div style={{ position: 'absolute', left: 88, bottom: 236, display: 'flex', gap: 12 }}>
        {AGENT_NAMES.map((n, i) => (
          <div key={n} style={{ padding: '7px 12px', borderRadius: 7, border: `1px solid ${C.agents[i]}88`, backgroundColor: `${C.agents[i]}18`, fontFamily: FONT.mono, fontSize: 16, color: C.agents[i], opacity: local > i * 14 + 6 ? 1 : 0.28 }}>{n}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 07 · NGspice 仿真（真实波形投屏） ---------------- */
export const Scene07Sim: React.FC = () => {
  const f = useCurrentFrame();
  // Phase B: full real waveform chart, projected large
  if (f >= 132) {
    const g = f - 132;
    return (
      <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
        <Img src={staticFile('gui/ngspice_window.png')} style={{ position: 'absolute', width: 1920, filter: 'brightness(0.32) saturate(0.6) blur(2px)' }} />
        <AbsoluteFill style={{ background: 'radial-gradient(900px 640px at 50% 45%, rgba(53,224,194,0.14), transparent 68%)' }} />
        <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(g, 0, 10) }}><Kicker index="05" text="NGspice 真实输出 · 完整波形" /></div>
        <div style={{ position: 'absolute', left: 330, top: 156, width: 1260, ...fadeUp(g, 4, 14) }}>
          <Img src={staticFile('sim/waveform_real.png')} style={{ width: 1260, borderRadius: 14, border: `1px solid ${C.ai}88`, boxShadow: `0 0 70px rgba(53,224,194,0.22), 0 34px 90px rgba(0,0,0,0.75)` }} />
        </div>
        <div style={{ position: 'absolute', left: 88, top: 300, width: 220, ...fadeUp(g, 16, 12) }}>
          <Tag text="真实数据" color={C.green} />
          <div style={{ marginTop: 16, fontFamily: FONT.zh, fontSize: 20, color: C.dim, lineHeight: 1.7 }}>1534 行瞬态<br />121 点 DC 扫描<br />初始解 1.5 V</div>
        </div>
        <div style={{ position: 'absolute', right: 88, top: 300, width: 220, textAlign: 'right', ...fadeUp(g, 22, 12) }}>
          <Tag text="批处理运行" color={C.amber} />
          <div style={{ marginTop: 16, fontFamily: FONT.mono, fontSize: 17, color: C.dimSoft, lineHeight: 1.7 }}>ngspice -b<br />ASCII raw<br />v7 netlist</div>
        </div>
      </AbsoluteFill>
    );
  }
  const appear = fadeUp(f, 10, 16);
  const sweep = interpolate(f, [20, 180], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const pts = simdata.tran;
  const n = Math.max(2, Math.floor(sweep * pts.length));
  const drawn = pts.slice(0, n);
  const W = 1080, H = 300, X0 = 20, Y0 = 20;
  const path = drawn.map((p, i) => `${i === 0 ? 'M' : 'L'} ${X0 + (p.t / 75) * (W - 40)} ${Y0 + (1 - (p.adc - 1.2) / 3.3) * (H - 40)}`).join(' ');
  const head = drawn[drawn.length - 1];
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      {/* real editor window as backdrop */}
      <Img src={staticFile('gui/ngspice_window.png')} style={{ position: 'absolute', width: 1920, filter: 'brightness(0.42) saturate(0.7) blur(1px)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(4,7,13,0.86), rgba(4,7,13,0.55), rgba(4,7,13,0.86))' }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="05" text="先仿真，再画板" /></div>
      <div style={{ position: 'absolute', right: 88, top: 112, display: 'flex', gap: 10 }}>
        <Tag text="NGspice 41 真实批处理 · 1534 点波形" color={C.green} />
        <Tag text="副本窗口已真实运行仿真" color={C.amber} />
      </div>

      {/* projected waveform screen */}
      <div style={{ position: 'absolute', left: 120, top: 186, width: 1680, ...appear }}>
        <div style={{ borderRadius: 16, border: `1px solid ${C.ai}88`, boxShadow: `0 0 70px rgba(53,224,194,0.25), 0 34px 90px rgba(0,0,0,0.75)`, overflow: 'hidden', backgroundColor: 'rgba(6,11,20,0.97)' }}>
          <div style={{ height: 50, display: 'flex', alignItems: 'center', padding: '0 22px', gap: 12, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0b1424' }}>
            <span style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.ai, boxShadow: `0 0 14px ${C.ai}` }} />
            <span style={{ fontFamily: FONT.zh, fontSize: 21, color: C.text }}>波形投屏 · VBAT_ADC</span>
            <span style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.dim }}>ngspice -b · ASCII raw → chart</span>
          </div>
          <div style={{ display: 'flex', gap: 24, padding: '22px 26px 20px' }}>
            <div style={{ width: W, height: H, border: `1px solid ${C.line}`, backgroundColor: '#080e19', borderRadius: 8, position: 'relative' }}>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: Y0 + (i / 6) * (H - 40), height: 1, backgroundColor: C.lineSoft }} />)}
              {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: X0 + (i / 5) * (W - 40), width: 1, backgroundColor: C.lineSoft }} />)}
              <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
                <defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={C.ai} /><stop offset="1" stopColor={C.brandSoft} /></linearGradient></defs>
                <path d={path} fill="none" stroke="rgba(53,224,194,0.22)" strokeWidth={13} strokeLinejoin="round" />
                <path d={path} fill="none" stroke="url(#wg)" strokeWidth={3.5} strokeLinejoin="round" />
                {head ? <circle cx={X0 + (head.t / 75) * (W - 40)} cy={Y0 + (1 - (head.adc - 1.2) / 3.3) * (H - 40)} r={7} fill={C.ai} style={{ filter: `drop-shadow(0 0 10px ${C.ai})` }} /> : null}
              </svg>
              {[1.5, 2.1, 3.0, 4.2].map((v) => (
                <div key={v} style={{ position: 'absolute', left: -46, top: Y0 + (1 - (v - 1.2) / 3.3) * (H - 40) - 10, fontFamily: FONT.mono, fontSize: 15, color: C.dimSoft }}>{v.toFixed(1)}</div>
              ))}
              <div style={{ position: 'absolute', left: 14, top: 8, fontFamily: FONT.mono, fontSize: 16, color: C.ai }}>Transient Analysis · 0 → 75 ms</div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                ['电池电压', '3.0 → 4.2 V', C.amber],
                ['ADC 采样', '1.5 → 2.1 V', C.ai],
                ['分压比', 'R10/(R9+R10) = 0.500', C.brandSoft],
                ['RC 时间常数', '(R9//R10)×C15 = 5.0 ms', C.green],
              ].map(([a, b, c], i) => (
                <div key={a as string} style={{ padding: '11px 16px', borderRadius: 9, border: `1px solid ${C.line}`, backgroundColor: 'rgba(13,21,36,0.9)', opacity: clamp((f - 30 - i * 12) / 10) }}>
                  <div style={{ fontFamily: FONT.zh, fontSize: 18, color: C.dim }}>{a}</div>
                  <div style={{ marginTop: 3, fontFamily: FONT.num, fontSize: 25, fontWeight: 700, color: c as string }}>{b}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* small honest note */}
        <div style={{ marginTop: 14, display: 'flex', gap: 18, alignItems: 'center', fontFamily: FONT.zh, fontSize: 18, color: C.dim }}>
          <span>电路取自 v7 导出网表：R9 100k (VBAT→VBAT_ADC)、R10 100k (→GND)、C15 100nF</span>
          <span style={{ color: C.amber }}>· 副本窗口内已真实安装 NGspice 扩展并执行运行检查</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
