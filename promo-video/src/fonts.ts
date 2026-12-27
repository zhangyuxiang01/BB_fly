import { continueRender, delayRender, staticFile } from 'remotion';

type FontDef = { family: string; file: string; weight: string };

const FONTS: FontDef[] = [
  { family: 'NotoSC', file: 'fonts/NotoSansSC-VF.ttf', weight: '100 900' },
  { family: 'SourceSans', file: 'fonts/SourceSans3-VF.ttf', weight: '200 900' },
  { family: 'Barlow', file: 'fonts/Barlow-Regular.ttf', weight: '400' },
  { family: 'Barlow', file: 'fonts/Barlow-Medium.ttf', weight: '500' },
  { family: 'Barlow', file: 'fonts/Barlow-SemiBold.ttf', weight: '600' },
  { family: 'Barlow', file: 'fonts/Barlow-Bold.ttf', weight: '700' },
  { family: 'Cascadia', file: 'fonts/CascadiaCode-Regular.ttf', weight: '400' },
  { family: 'Cascadia', file: 'fonts/CascadiaCode-SemiBold.ttf', weight: '600' },
  { family: 'Cascadia', file: 'fonts/CascadiaCode-Bold.ttf', weight: '700' },
  { family: 'Symbols2', file: 'fonts/NotoSansSymbols2-Regular.ttf', weight: '400' },
  { family: 'Math', file: 'fonts/NotoSansMath-Regular.ttf', weight: '400' },
];

let started = false;

export function ensureFonts() {
  if (started || typeof document === 'undefined') return;
  started = true;
  for (const def of FONTS) {
    const handle = delayRender(`font:${def.family}:${def.weight}`);
    try {
      const face = new FontFace(def.family, `url(${staticFile(def.file)})`, {
        weight: def.weight,
        style: 'normal',
      });
      face
        .load()
        .then((loaded) => {
          (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
          continueRender(handle);
        })
        .catch((err) => {
          console.error('font load failed', def, err);
          continueRender(handle);
        });
    } catch (err) {
      console.error('font construct failed', def, err);
      continueRender(handle);
    }
  }
}
