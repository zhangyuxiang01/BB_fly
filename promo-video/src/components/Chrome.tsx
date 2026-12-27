import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C, FONT } from '../theme';
import timeline from '../timeline.json';
import { beatPulse, beatIndex } from '../fx';

export const STEPS = ['安装', '交给 AI', 'CLI 用法', '一句话', '原理图', '仿真', '布局布线', '版图检查', 'DRC', '出板 · 下单'];

export const Background: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 620px at 12% -8%, rgba(47,123,255,0.20), transparent 62%),
                       radial-gradient(900px 700px at 100% 108%, rgba(53,224,194,0.12), transparent 60%),
                       linear-gradient(180deg, #04070D 0%, #050A14 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.lineSoft} 1px, transparent 1px), linear-gradient(90deg, ${C.lineSoft} 1px, transparent 1px)`,
          backgroundSize: '96px 96px',
          opacity: 0.35,
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const stepOfScene = (id: string): number => {
  if (id === 'hook') return -1;
  if (id === 'install') return 0;
  if (id === 'handoff') return 1;
  if (id === 'cli') return 2;
  if (id === 'brief') return 3;
  if (id === 'schematic') return 4;
  if (id === 'sim') return 5;
  if (id === 'layout') return 6;
  if (id === 'stackup') return 7;
  if (id === 'drc') return 8;
  return 9;
};

export const StepBar: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = timeline.scenes.find((s) => frame >= s.start && frame < s.start + s.dur) ?? timeline.scenes[timeline.scenes.length - 1];
  const active = stepOfScene(scene.id);
  const pulse = beatPulse(frame);
  const prog = Math.min(1, frame / timeline.totalFrames);
  const sceneIdx = timeline.scenes.findIndex((s) => s.id === scene.id);
  return (
    <>
      <div style={{ position: 'absolute', top: 0, left: 0, width: `${prog * 100}%`, height: 3, background: `linear-gradient(90deg, ${C.brand}, ${C.ai})`, boxShadow: `0 0 18px ${C.ai}`, zIndex: 41 }} />
      <div
        style={{
          position: 'absolute',
          top: 34,
          left: 60,
          right: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 40,
          fontFamily: FONT.zh,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: `linear-gradient(135deg, ${C.brand}, #6a5cff)`, boxShadow: `0 0 ${20 + 22 * pulse}px rgba(47,123,255,${0.4 + 0.4 * pulse})` }} />
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1.5, color: C.text }}>
            嘉立创EDA <span style={{ color: C.brandSoft }}>CLI</span> · 能力宣发片
          </div>
          <div style={{ marginLeft: 6, padding: '3px 10px', borderRadius: 6, border: `1px solid ${C.line}`, fontFamily: FONT.mono, fontSize: 15, color: C.dimSoft }}>
            SCENE {String(sceneIdx + 1).padStart(2, '0')}/{timeline.scenes.length}
          </div>
        </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '8px 10px',
          borderRadius: 999,
          backgroundColor: 'rgba(10,16,28,0.82)',
          border: `1px solid ${C.line}`,
        }}
      >
        {STEPS.map((label, i) => {
          const isActive = i === active;
          const isDone = active > i;
          return (
            <div
              key={label}
              style={{
                padding: '5px 14px',
                borderRadius: 999,
                fontSize: 17,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#FFFFFF' : isDone ? C.dim : C.dimSoft,
                background: isActive ? `linear-gradient(135deg, ${C.brand}, #4a8cff)` : 'transparent',
                boxShadow: isActive ? '0 0 20px rgba(47,123,255,0.45)' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              {label}
            </div>
          );
        })}
      </div>
      <div style={{ width: 300, textAlign: 'right', fontSize: 16, letterSpacing: 2, color: C.dimSoft, fontFamily: FONT.num, fontWeight: 600, whiteSpace: 'nowrap' }}>
        BIOMIMETIC BUTTERFLY v7
      </div>
      </div>
    </>
  );
};

export const Subtitle: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = timeline.scenes.find((s) => frame >= s.start && frame < s.start + s.dur);
  if (!scene) return null;
  const local = frame - scene.start;
  const fadeIn = Math.min(1, local / 8);
  const fadeOut = Math.min(1, (scene.dur - local) / 8);
  const opacity = Math.max(0, Math.min(fadeIn, fadeOut));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 210,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: 30,
        background: 'linear-gradient(180deg, rgba(4,7,13,0) 0%, rgba(4,7,13,0.78) 46%, rgba(4,7,13,0.96) 100%)',
        opacity,
      }}
    >
      <div style={{ position: 'absolute', left: 74, bottom: 44, width: 3, height: 104, background: `linear-gradient(180deg, ${C.ai}, ${C.brand})`, boxShadow: `0 0 20px ${C.ai}77` }} />
      <div
        style={{
          fontFamily: FONT.zh,
          fontWeight: 700,
          fontSize: 44,
          lineHeight: 1.25,
          color: C.text,
          letterSpacing: 0.5,
          textShadow: '0 4px 24px rgba(0,0,0,0.85)',
        }}
      >
        {scene.zh}
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: FONT.sans,
          fontWeight: 400,
          fontSize: 25,
          lineHeight: 1.25,
          color: '#B7C3D9',
          letterSpacing: 0.2,
        }}
      >
        {scene.en}
      </div>
      {scene.sub ? (
        <div
          style={{
            marginTop: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: FONT.mono,
            fontSize: 19,
            color: C.ai,
            opacity: 0.9,
          }}
        >
          <span style={{ display: 'inline-block', width: 26, height: 2, backgroundColor: C.ai, opacity: 0.7 }} />
          {scene.sub}
        </div>
      ) : null}
    </div>
  );
};
