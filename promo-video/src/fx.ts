export const BPM = 100;
export const FPS = 30;
export const FPB = (FPS * 60) / BPM; // 18 frames per beat

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const beatPhase = (f: number) => (f / FPB) % 1;
export const beatPulse = (f: number) => Math.exp(-6 * beatPhase(f));
export const beatIndex = (f: number) => Math.floor(f / FPB);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// deterministic pseudo random for particle fields
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const fmt = (n: number, d = 0) => n.toFixed(d);
