import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = 'E:/work/Biomimetic_Butterfly/promo-video/public/web';
fs.mkdirSync(OUT, { recursive: true });

const pages = [
  { key: 'jlc_home', url: 'https://www.jlc.com/' },
  { key: 'pcb_home', url: 'https://pcb.jlc.com/' },
  { key: 'quote', url: 'https://www.jlc.com/portal/quote' },
];

const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
for (const p of pages) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  try {
    await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(6000);
    const info = await page.evaluate(() => ({ title: document.title, url: location.href, bodyLen: document.body.innerText.length, text: document.body.innerText.slice(0, 220) }));
    console.log(p.key, JSON.stringify(info));
    await page.screenshot({ path: path.join(OUT, `probe_${p.key}.png`) });
  } catch (e) {
    console.log(p.key, 'ERR', String(e).slice(0, 200));
  }
  await ctx.close();
}
await browser.close();
