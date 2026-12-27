import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, FONT } from '../theme';

const JSON_LINES = [
  '{',
  '  "ok": true,',
  '  "value": {',
  '    "endpoint": "JLCEDAPro455cf3f3",',
  '    "connected": true,',
  '    "bridgeVersion": "4.1.140.8cc86230",',
  '    "versionMatch": true,',
  '    "resultChannel": true',
  '  },',
  '  "durationMs": 327',
  '}',
];

const CMD = 'lceda-pro doctor';

export const Scene03Handoff: React.FC = () => {
  const f = useCurrentFrame();

  if (f < 54) {
    const appear = interpolate(f, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
    const zoom = interpolate(f, [0, 54], [1.0, 1.035]);
    return (
      <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: '47% 36%' }}>
          <Img src={staticFile('web/docs_probe.png')} style={{ position: 'absolute', left: 64, top: 36, width: 1792, height: 1008, filter: 'brightness(0.82) saturate(0.95)' }} />
          <div
            style={{
              position: 'absolute',
              left: 433,
              top: 220,
              width: 1076,
              height: 342,
              borderRadius: 16,
              border: `3px solid ${C.amber}`,
              boxShadow: `0 0 0 9999px rgba(4,7,13,${0.34 * appear}), 0 0 44px rgba(255,178,36,0.35)`,
              opacity: appear,
            }}
          >
            <div style={{ position: 'absolute', right: -3, top: -50, padding: '7px 16px', borderRadius: 9, backgroundColor: C.amber, color: '#1a1305', fontFamily: FONT.zh, fontWeight: 700, fontSize: 22 }}>
              官方文档 · 面向 AI Agent 的提示词
            </div>
            <div style={{ position: 'absolute', left: -3, bottom: -44, fontFamily: FONT.mono, fontSize: 19, color: C.dim }}>
              prodocs.lceda.cn/cn/api/guide/cli.html
            </div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(4,7,13,0.5) 0%, transparent 16%, transparent 78%, rgba(4,7,13,0.86) 100%)' }} />
      </AbsoluteFill>
    );
  }

  const g = f - 54;
  const appear = interpolate(g, [0, 10], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const typed = Math.max(0, Math.min(CMD.length, Math.floor((g - 4) * 0.85)));
  const linesShown = Math.max(0, Math.min(JSON_LINES.length, Math.floor((g - 28) / 4)));
  const connected = linesShown >= 5; // "connected": true line revealed
  const pulse = (g % 24) / 24;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(820px 560px at 30% 46%, rgba(53,224,194,0.10), transparent 65%), radial-gradient(700px 500px at 78% 52%, rgba(47,123,255,0.16), transparent 65%)' }} />

      {/* terminal card */}
      <div
        style={{
          position: 'absolute', left: 82, top: 148, width: 1170, height: 700,
          borderRadius: 18, border: `1px solid ${C.line}`, backgroundColor: 'rgba(8,13,23,0.97)',
          boxShadow: '0 36px 90px rgba(0,0,0,0.65)', overflow: 'hidden',
          opacity: appear, transform: `translateY(${(1 - appear) * 26}px)`,
        }}
      >
        <div style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, borderBottom: `1px solid ${C.line}`, backgroundColor: '#0c1424' }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF5F57' }} />
          <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#FEBC2E' }} />
          <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#28C840' }} />
          <div style={{ marginLeft: 14, fontFamily: FONT.mono, fontSize: 19, color: C.dim }}>bash · lceda-pro</div>
          <div style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 17, color: C.ai }}>真实回包 · 327 ms</div>
        </div>
        <div style={{ padding: '26px 32px 0', fontFamily: FONT.mono, fontSize: 22, lineHeight: 1.62 }}>
          <div>
            <span style={{ color: C.ai, fontWeight: 700 }}>{'$ '}</span>
            <span style={{ color: C.text }}>{CMD.slice(0, typed)}</span>
            {typed < CMD.length ? <span style={{ display: 'inline-block', width: 12, height: 24, marginLeft: 4, backgroundColor: C.ai, verticalAlign: 'middle' }} /> : null}
          </div>
          {g >= 28 ? (
            <div style={{ marginTop: 12 }}>
              {JSON_LINES.slice(0, linesShown).map((line, i) => {
                const isConn = line.includes('"connected"');
                const isOk = line.includes('"ok"');
                const isEndpoint = line.includes('"endpoint"');
                return (
                  <div
                    key={i}
                    style={{
                      color: isConn ? C.green : isOk ? C.green : isEndpoint ? C.brandSoft : '#BFCBE0',
                      backgroundColor: isConn ? 'rgba(61,220,132,0.12)' : 'transparent',
                      borderLeft: isConn ? `3px solid ${C.green}` : '3px solid transparent',
                      paddingLeft: 8,
                      whiteSpace: 'pre',
                    }}
                  >
                    {line}
                  </div>
                );
              })}
              {linesShown >= JSON_LINES.length ? (
                <div style={{ marginTop: 4 }}>
                  <span style={{ color: C.ai, fontWeight: 700 }}>{'$ '}</span>
                  <span style={{ display: 'inline-block', width: 12, height: 22, backgroundColor: C.ai, verticalAlign: 'middle' }} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* bridge graphic */}
      <div style={{ position: 'absolute', left: 1320, top: 236, width: 500, height: 520, opacity: appear }}>
        <div style={{ fontFamily: FONT.zh, fontSize: 22, letterSpacing: 3, color: C.dim, marginBottom: 26 }}>终端 ↔ 编辑器 · 本地桥接</div>
        <div style={{ width: 470, padding: '24px 26px', borderRadius: 16, border: `1px solid ${C.ai}`, backgroundColor: 'rgba(53,224,194,0.07)', boxShadow: '0 0 32px rgba(53,224,194,0.14)' }}>
          <div style={{ fontFamily: FONT.zh, fontSize: 30, fontWeight: 700, color: C.text }}>AI 终端</div>
          <div style={{ marginTop: 6, fontFamily: FONT.mono, fontSize: 20, color: C.ai }}>lceda-pro CLI</div>
        </div>
        <div style={{ position: 'relative', height: 120 }}>
          <div style={{ position: 'absolute', left: 46, top: 0, width: 4, height: 120, backgroundColor: connected ? 'rgba(53,224,194,0.35)' : C.line }} />
          <div style={{ position: 'absolute', left: 46, top: 0, width: 4, height: 120, background: `linear-gradient(180deg, ${C.ai}, ${C.brand})`, opacity: connected ? 1 : 0.15 }} />
          {connected ? (
            <>
              <div style={{ position: 'absolute', left: 36, top: 8 + pulse * 86, width: 24, height: 24, borderRadius: 12, backgroundColor: C.ai, boxShadow: `0 0 20px ${C.ai}`, opacity: 0.95 }} />
              <div style={{ position: 'absolute', left: 82, top: 44, padding: '6px 14px', borderRadius: 8, backgroundColor: 'rgba(61,220,132,0.14)', border: `1px solid rgba(61,220,132,0.55)`, color: C.green, fontFamily: FONT.mono, fontSize: 19 }}>connected: true</div>
            </>
          ) : (
            <div style={{ position: 'absolute', left: 82, top: 44, color: C.dimSoft, fontFamily: FONT.mono, fontSize: 19 }}>connecting…</div>
          )}
        </div>
        <div style={{ width: 470, padding: '24px 26px', borderRadius: 16, border: `1px solid ${connected ? C.brand : C.line}`, backgroundColor: connected ? 'rgba(47,123,255,0.10)' : 'rgba(10,16,28,0.7)', boxShadow: connected ? '0 0 32px rgba(47,123,255,0.18)' : 'none' }}>
          <div style={{ fontFamily: FONT.zh, fontSize: 30, fontWeight: 700, color: C.text }}>嘉立创EDA 编辑器</div>
          <div style={{ marginTop: 6, fontFamily: FONT.mono, fontSize: 20, color: C.brandSoft }}>endpoint: JLCEDAPro455cf3f3</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
