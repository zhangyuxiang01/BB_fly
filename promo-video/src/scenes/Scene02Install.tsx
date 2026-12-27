import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';

export const Scene02Install: React.FC = () => {
  const f = useCurrentFrame();

  // Phase A: real download page screenshot with highlight
  if (f < 60) {
    const zoom = interpolate(f, [0, 60], [1.01, 1.05]);
    const appear = interpolate(f, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
    const boxOpacity = interpolate(f, [6, 16], [0, 1], { extrapolateRight: 'clamp' });
    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: C.bg }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 1600,
            height: 900,
            transform: `translate(-50%, -50%) scale(${zoom * 1.12})`,
            transformOrigin: '50% 44%',
          }}
        >
          <Img src={staticFile('web/download_probe.png')} style={{ width: 1600, height: 900, display: 'block', filter: 'brightness(0.9)' }} />
          <div
            style={{
              position: 'absolute',
              left: 548,
              top: 262,
              width: 424,
              height: 172,
              borderRadius: 14,
              border: `3px solid ${C.amber}`,
              boxShadow: `0 0 0 2400px rgba(4,7,13,${0.32 * boxOpacity}), 0 0 36px rgba(255,178,36,0.35)`,
              opacity: boxOpacity,
            }}
          >
            <div style={{ position: 'absolute', right: -3, top: -44, padding: '6px 14px', borderRadius: 8, backgroundColor: C.amber, color: '#1a1305', fontFamily: FONT.zh, fontWeight: 700, fontSize: 21, whiteSpace: 'nowrap' }}>
              客户端 4.1.140 · CLI 已内置
            </div>
          </div>
        </div>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(4,7,13,0.72) 0%, transparent 16%, transparent 74%, rgba(4,7,13,0.9) 100%)' }} />
        <div style={{ position: 'absolute', top: 100, left: 90, display: 'flex', alignItems: 'center', gap: 12, opacity: appear }}>
          <div style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.amber}`, backgroundColor: 'rgba(10,16,28,0.92)', fontFamily: FONT.zh, fontSize: 22, color: C.amber, letterSpacing: 1 }}>
            真实网页 · lceda.cn/page/download
          </div>
        </div>
        <div style={{ position: 'absolute', left: 90, bottom: 226, fontFamily: FONT.zh, fontSize: 28, color: C.text, fontWeight: 600, textShadow: '0 4px 18px rgba(0,0,0,0.85)', opacity: appear }}>
          嘉立创EDA专业版 · Windows x64 安装包
        </div>
      </AbsoluteFill>
    );
  }

  // Phase B: install card (示意)
  if (f < 108) {
    const g = f - 60;
    const appear = interpolate(g, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
    const progress = interpolate(g, [0, 48], [0.38, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
    const pct = Math.round(progress * 100);
    const status = pct < 55 ? '正在写入程序文件…' : pct < 88 ? '正在注册命令行客户端 lceda-pro…' : pct < 100 ? '正在完成安装…' : '安装完成';
    return (
      <AbsoluteFill style={{ backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <AbsoluteFill style={{ opacity: 0.22 }}>
          <Img src={staticFile('web/download_probe.png')} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(8px) brightness(0.5)' }} />
        </AbsoluteFill>
        <div
          style={{
            width: 960,
            borderRadius: 18,
            border: `1px solid ${C.line}`,
            backgroundColor: 'rgba(9,14,24,0.97)',
            boxShadow: '0 40px 100px rgba(0,0,0,0.65)',
            overflow: 'hidden',
            transform: `translateY(${(1 - appear) * 26}px) scale(${0.97 + 0.03 * appear})`,
            opacity: appear,
          }}
        >
          <div style={{ height: 54, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0d1424' }}>
            <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF5F57' }} />
            <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#FEBC2E' }} />
            <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#28C840' }} />
            <div style={{ marginLeft: 14, fontFamily: FONT.zh, fontSize: 20, color: C.dim }}>嘉立创EDA专业版 安装程序</div>
            <div style={{ marginLeft: 'auto', padding: '5px 12px', borderRadius: 6, border: `1px solid ${C.amber}`, color: C.amber, fontSize: 17, fontFamily: FONT.zh }}>安装过程示意</div>
          </div>
          <div style={{ padding: '44px 56px 48px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div style={{ width: 86, height: 86, borderRadius: 22, background: `linear-gradient(135deg, ${C.brand}, #6a5cff)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 36px rgba(47,123,255,0.45)' }}>
                <span style={{ fontFamily: FONT.zh, fontWeight: 800, fontSize: 34, color: '#fff' }}>EDA</span>
              </div>
              <div>
                <div style={{ fontFamily: FONT.zh, fontSize: 38, fontWeight: 700, color: C.text }}>嘉立创EDA专业版 4.1.140</div>
                <div style={{ marginTop: 8, fontFamily: FONT.zh, fontSize: 22, color: C.dim }}>桌面客户端 · 内置 lceda-pro 命令行客户端</div>
              </div>
            </div>
            <div style={{ marginTop: 40, height: 16, borderRadius: 8, backgroundColor: '#121c30', overflow: 'hidden', border: `1px solid ${C.line}` }}>
              <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, ${C.brand}, ${C.ai})`, boxShadow: `0 0 22px rgba(53,224,194,0.55)` }} />
            </div>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontFamily: FONT.zh, fontSize: 22, color: C.text }}>{status}</div>
              <div style={{ fontFamily: FONT.num, fontSize: 30, fontWeight: 700, color: pct === 100 ? C.ai : C.brandSoft }}>{pct}%</div>
            </div>
            <div style={{ marginTop: 34, display: 'flex', gap: 12 }}>
              {['安装程序', '桌面快捷方式', 'lceda-pro CLI', '命令行 PATH'].map((item, i) => {
                const done = pct > [25, 55, 88, 99][i];
                return (
                  <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 8, border: `1px solid ${done ? 'rgba(53,224,194,0.5)' : C.line}`, backgroundColor: done ? 'rgba(53,224,194,0.08)' : 'transparent' }}>
                    <span style={{ fontFamily: FONT.mono, fontSize: 18, color: done ? C.ai : C.dimSoft }}>{done ? '✓' : '·'}</span>
                    <span style={{ fontFamily: FONT.zh, fontSize: 19, color: done ? C.text : C.dimSoft }}>{item}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Phase C: installed client real screenshot
  const g = f - 108;
  const appear = interpolate(g, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const scale = interpolate(g, [0, 54], [1.05, 1.0]);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(900px 600px at 50% 42%, rgba(47,123,255,0.2), transparent 65%)' }} />
      <div
        style={{
          position: 'absolute',
          top: 142,
          width: 1480,
          borderRadius: 14,
          overflow: 'hidden',
          border: `1px solid ${C.line}`,
          boxShadow: '0 40px 100px rgba(0,0,0,0.7)',
          opacity: appear,
          transform: `scale(${scale})`,
        }}
      >
        <Img src={staticFile('gui/client_window.png')} style={{ width: 1480, display: 'block' }} />
      </div>
      <div style={{ position: 'absolute', top: 94, left: 90, display: 'flex', gap: 14, alignItems: 'center', opacity: appear }}>
        <div style={{ padding: '6px 14px', borderRadius: 8, backgroundColor: 'rgba(53,224,194,0.14)', border: `1px solid rgba(53,224,194,0.5)`, color: C.ai, fontFamily: FONT.zh, fontSize: 21 }}>已安装 · V4.1.140</div>
        <div style={{ padding: '6px 14px', borderRadius: 8, backgroundColor: 'rgba(10,16,28,0.82)', border: `1px solid ${C.line}`, color: C.text, fontFamily: FONT.zh, fontSize: 21 }}>当前打开：Biomimetic_Butterfly v7 工程副本</div>
      </div>
    </AbsoluteFill>
  );
};
