import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';
import { Tag, Panel, Kicker, Stat, fadeUp } from '../components/Fx';
import { clamp, beatPulse } from '../fx';

/* ---------------- 15 · 复刻 Prompt ---------------- */
const REPLICATE = [
  '复刻「Biomimetic_Butterfly v7」：30×80 mm 四层板，1.6 mm / 1 oz，5/5 mil 线宽间距，12/6 mil 过孔。',
  '125 个器件、467 焊盘、96 网络；ESP32-S3-WROOM-1 主控，MPU6050 IMU，CH9102X USB 转串口，LGS4056H 充电管理。',
  'P1 主控·外设、P2 电源·保护两张原理图；GND 主覆铜，DRC 0 / 飞线 0，导出 Gerber、BOM、坐标与网表。',
];
export const Scene15Recreate: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 640px at 30% 40%, rgba(47,123,255,${0.16 + 0.08 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="10" text="复刻 · 同一份数据" /></div>
      <div style={{ position: 'absolute', left: 88, top: 178, fontFamily: FONT.zh, fontSize: 48, fontWeight: 800, color: C.text, ...fadeUp(f, 4, 12) }}>复刻这块板，只要一段 Prompt</div>
      <Panel w={1170} h={490} glow={C.ai} style={{ position: 'absolute', left: 88, top: 288, ...fadeUp(f, 10, 14) }}>
        <div style={{ height: 50, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.ai, boxShadow: `0 0 14px ${C.ai}` }} />
          <span style={{ fontFamily: FONT.zh, fontSize: 20, color: C.dim }}>复刻 Prompt · 由导出数据生成</span>
          <span style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.brandSoft }}>board → prompt</span>
        </div>
        <div style={{ padding: '26px 32px', fontFamily: FONT.zh, fontSize: 25, lineHeight: 1.85, color: C.text }}>
          {REPLICATE.map((line, i) => {
            const start = 16 + i * 52;
            const typed = Math.max(0, Math.min(line.length, Math.floor((f - start) * 2.2)));
            return <div key={i} style={{ marginBottom: 14, color: i === 0 ? C.text : '#C6D2E6' }}>{line.slice(0, typed)}{typed < line.length && typed > 0 ? <span style={{ display: 'inline-block', width: 10, height: 24, backgroundColor: C.ai, verticalAlign: 'middle' }} /> : null}</div>;
          })}
        </div>
      </Panel>
      <div style={{ position: 'absolute', left: 1300, top: 300, width: 530 }}>
        <div style={{ ...fadeUp(f, 40, 14) }}><Tag text="真实导出数据生成" color={C.green} /></div>
        {[['125', '器件'], ['96', '网络'], ['4', '层'], ['0', 'DRC']].map(([v, l], i) => (
          <div key={l} style={{ marginTop: 16, ...fadeUp(f, 50 + i * 12, 12) }}><Stat value={v} label={l} color={i === 3 ? C.green : C.brandSoft} w={230} /></div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 88, top: 806, fontFamily: FONT.mono, fontSize: 18, color: C.dimSoft }}>数据来源：Gerber / BOM / Pick&Place / Netlist · 97 个属性字段与位号表</div>
    </AbsoluteFill>
  );
};

/* ---------------- 16 · 下单链接（公开未登录页面） ---------------- */
const ORDER_URL = 'pcb.jlc.com/newOrder/#/pcb/edaOrderTransfer?eadLink=2&uuid=628731ae...&from=eda-pro';
export const Scene16Order: React.FC = () => {
  const f = useCurrentFrame();
  const phase = f < 120 ? 0 : 1;
  const g = phase === 0 ? f : f - 120;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at 70% 40%, rgba(47,123,255,${0.14 + 0.07 * beatPulse(f)}), transparent 66%)` }} />
      <div style={{ position: 'absolute', left: 88, top: 116, ...fadeUp(f, 0, 10) }}><Kicker index="11" text="下单链接 · 参数已填，只等你确认" /></div>
      {phase === 0 ? (
        <>
          <Panel w={1400} h={330} glow={C.ai} style={{ position: 'absolute', left: 200, top: 240, ...fadeUp(g, 0, 12) }}>
            <div style={{ height: 50, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
              {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c }} />)}
              <div style={{ marginLeft: 14, fontFamily: FONT.mono, fontSize: 19, color: C.dim }}>bash · lceda-pro invoke</div>
            </div>
            <div style={{ padding: '26px 32px', fontFamily: FONT.mono, fontSize: 23, lineHeight: 1.8 }}>
              <div><span style={{ color: C.ai }}>{'$ '}</span><span style={{ color: C.text }}>{'eda_project.getPcbOrderUrl()'.slice(0, Math.max(0, Math.min(28, Math.floor((g - 4) * 1.5))))}</span></div>
              <div style={{ marginTop: 14, color: C.brandSoft, opacity: clamp((g - 24) / 10) }}>→ {ORDER_URL}</div>
              <div style={{ marginTop: 14, color: C.green, opacity: clamp((g - 40) / 10) }}>orderUrl generated · saved: true</div>
            </div>
          </Panel>
          <div style={{ position: 'absolute', left: 200, top: 610, display: 'flex', flexDirection: 'column', gap: 14, ...fadeUp(g, 50, 14) }}>
            <Tag text="真实 URL 来自 step4_export.out.json" color={C.green} />
            <div style={{ fontFamily: FONT.zh, fontSize: 22, color: C.dim, lineHeight: 1.7, maxWidth: 1100 }}>
              该链接会跳转登录页；为保持公开可访问，片中改用嘉立创 PCB 在线下单的<strong style={{ color: C.amber }}>公开未登录页面</strong>展示，并明确标注。
            </div>
          </div>
        </>
      ) : (
        <>
          <div style={{ position: 'absolute', left: 100, top: 172, width: 1120, height: 630, borderRadius: 14, overflow: 'hidden', border: `1px solid ${C.line}`, boxShadow: '0 34px 90px rgba(0,0,0,0.75)', ...fadeUp(g, 2, 14) }}>
            <Img src={staticFile('web/probe_jlc_home.png')} style={{ width: 1120, transform: `scale(${interpolate(g, [0, 186], [1.0, 1.04])})`, transformOrigin: '50% 20%' }} />
          </div>
          {/* zoomed real quote-strip: parameters already filled */}
          <div style={{ position: 'absolute', left: 770, top: 470, width: 1010, ...fadeUp(g, 22, 14) }}>
            <div style={{ padding: 10, borderRadius: 12, border: `2px solid ${C.amber}`, backgroundColor: 'rgba(6,10,18,0.97)', boxShadow: `0 0 0 4000px rgba(4,7,13,0.30), 0 0 44px ${C.amber}77` }}>
              <Img src={staticFile('web/jlc_quote_strip.png')} style={{ width: 986, display: 'block', borderRadius: 6 }} />
            </div>
            <div style={{ position: 'absolute', right: 0, top: -48, padding: '7px 16px', borderRadius: 9, backgroundColor: C.amber, color: '#1a1305', fontFamily: FONT.zh, fontWeight: 700, fontSize: 21, whiteSpace: 'nowrap' }}>4 层 / FR-4 / 尺寸 / 数量 · 参数已填</div>
          </div>
          <div style={{ position: 'absolute', left: 100, top: 130, display: 'flex', gap: 10 }}>
            <Tag text="公开页面 · 未登录 · 未提交订单" color={C.amber} />
            <Tag text="真实网页实拍 www.jlc.com" color={C.green} />
          </div>
          <div style={{ position: 'absolute', right: 88, top: 700, width: 190, ...fadeUp(g, 40, 12) }}>
            <div style={{ padding: '14px 12px', borderRadius: 10, border: `1px solid ${C.line}`, backgroundColor: 'rgba(10,16,28,0.9)', fontFamily: FONT.mono, fontSize: 16, color: C.dim, lineHeight: 1.9 }}>
              未登录<br />未提交<br />仅展示<br />公开页面
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/* ---------------- 17 · 片尾 ---------------- */
export const Scene17Outro: React.FC = () => {
  const f = useCurrentFrame();
  const fade = Math.min(1, f / 10) * Math.min(1, (90 - f) / 12);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden', opacity: fade }}>
      <AbsoluteFill style={{ background: `radial-gradient(1000px 700px at 50% 44%, rgba(47,123,255,${0.24 + 0.12 * beatPulse(f)}), transparent 68%)` }} />
      <div style={{ position: 'absolute', right: -180, top: 100, width: 1200, height: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.55 }}>
        <Img src={staticFile('ray/hero_960.png')} style={{ width: 1100, objectFit: 'contain', transform: `scale(${interpolate(f, [0, 90], [1.0, 1.1])}) rotate(-3deg)`, filter: 'drop-shadow(0 40px 80px rgba(0,0,0,0.8))', mixBlendMode: 'screen' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center' }}>
        <div style={{ fontFamily: FONT.num, fontSize: 22, letterSpacing: 6, color: C.brandSoft, fontWeight: 600 }}>JLCEDA PRO CLI · 4.1.140</div>
        <div style={{ marginTop: 26, fontFamily: FONT.zh, fontSize: 76, fontWeight: 800, color: C.text, letterSpacing: 2, textShadow: '0 0 60px rgba(47,123,255,0.5)' }}>
          嘉立创EDA CLI <span style={{ color: C.ai }}>·</span> 让 AI 把想法做成板
        </div>
        <div style={{ marginTop: 30, display: 'inline-flex', alignItems: 'center', gap: 16, padding: '16px 30px', borderRadius: 14, border: `1px solid ${C.ai}88`, backgroundColor: 'rgba(6,10,18,0.92)', boxShadow: `0 0 40px rgba(53,224,194,0.22)` }}>
          <span style={{ fontFamily: FONT.mono, fontSize: 26, color: C.ai, fontWeight: 700 }}>{'$ '}</span>
          <span style={{ fontFamily: FONT.mono, fontSize: 28, color: C.text }}>lceda-pro --mcp stdio</span>
        </div>
        <div style={{ marginTop: 34, display: 'flex', justifyContent: 'center', gap: 16 }}>
          {['125 器件', '96 网络', 'DRC 0', '飞线 0', '已导出制造文件'].map((t) => (
            <span key={t} style={{ padding: '9px 18px', borderRadius: 9, border: `1px solid ${C.line}`, backgroundColor: 'rgba(10,16,28,0.85)', fontFamily: FONT.zh, fontSize: 21, color: C.dim }}>{t}</span>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 236, textAlign: 'center', fontFamily: FONT.zh, fontSize: 20, color: C.dimSoft }}>
        真实操作与日志来自工程副本 · 概念图 / 层叠分解 / 配色为示意（画面内已标注）
      </div>
    </AbsoluteFill>
  );
};
