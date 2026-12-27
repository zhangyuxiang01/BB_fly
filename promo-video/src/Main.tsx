import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import timeline from './timeline.json';
import { Background, StepBar, Subtitle } from './components/Chrome';
import { FxLayer } from './components/Fx';
import { C, FONT } from './theme';
import { Scene01Hook } from './scenes/Scene01Hook';
import { Scene02Install } from './scenes/Scene02Install';
import { Scene03Handoff } from './scenes/Scene03Handoff';
import { Scene04CLI, Scene05Brief, Scene06Schematic, Scene07Sim } from './scenes/ScenesA';
import { Scene08Layout, Scene09Stackup, Scene10DRC, Scene11Finished } from './scenes/ScenesB';
import { Scene12Details, Scene13Raytracer, Scene14Colors } from './scenes/ScenesC';
import { Scene15Recreate, Scene16Order, Scene17Outro } from './scenes/ScenesD';

const IMPLEMENTED: Record<string, React.FC> = {
  hook: Scene01Hook,
  install: Scene02Install,
  handoff: Scene03Handoff,
  cli: Scene04CLI,
  brief: Scene05Brief,
  schematic: Scene06Schematic,
  sim: Scene07Sim,
  layout: Scene08Layout,
  stackup: Scene09Stackup,
  drc: Scene10DRC,
  finished: Scene11Finished,
  details: Scene12Details,
  raytracer: Scene13Raytracer,
  colors: Scene14Colors,
  recreate: Scene15Recreate,
  order: Scene16Order,
  outro: Scene17Outro,
};

const Soon: React.FC<{ id: string; zh: string; en: string }> = ({ id, zh, en }) => {
  const frame = useCurrentFrame();
  const pulse = 0.5 + 0.5 * Math.sin(frame / 10);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18 }}>
      <div style={{ fontFamily: FONT.mono, fontSize: 22, color: C.dimSoft, letterSpacing: 4 }}>SCENE·{id.toUpperCase()}</div>
      <div style={{ fontFamily: FONT.zh, fontSize: 56, fontWeight: 700, color: C.text, opacity: 0.85 }}>{zh}</div>
      <div style={{ fontFamily: FONT.sans, fontSize: 26, color: C.dim }}>{en}</div>
      <div style={{ marginTop: 14, width: 260, height: 4, backgroundColor: C.line, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${30 + 40 * pulse}%`, height: '100%', background: `linear-gradient(90deg, ${C.brand}, ${C.ai})` }} />
      </div>
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: FONT.zh }}>
      <Background />
      {timeline.scenes.map((s) => {
        const Cmp = IMPLEMENTED[s.id];
        return (
          <Sequence key={s.id} from={s.start} durationInFrames={s.dur} name={`${s.id}`}>
            {Cmp ? <Cmp /> : <Soon id={s.id} zh={s.zh} en={s.en} />}
          </Sequence>
        );
      })}
      <FxLayer />
      <StepBar />
      <Subtitle />
      <Audio src={staticFile('audio/score.wav')} volume={0.55} />
    </AbsoluteFill>
  );
};
