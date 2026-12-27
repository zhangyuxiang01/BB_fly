import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = 'E:/work/Biomimetic_Butterfly/promo-video/public/web';
fs.mkdirSync(OUT, { recursive: true });

const pages = [
  { key: 'download', url: 'https://lceda.cn/page/download' },
  { key: 'docs_cli', url: 'https://prodocs.lceda.cn/cn/api/guide/cli.html' },
  { key: 'order', url: 'https://pcb.jlc.com/newOrder/#/pcb/edaOrderTransfer?eadLink=2&uuid=628731aee594444caee0de427cf4c58c&from=eda-pro&edaActivity=null&source=eda_menu_export_pcb' },
];

const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
for (const p of pages) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  try {
    await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    const info = await page.evaluate(() => ({ title: document.title, url: location.href, bodyLen: document.body.innerText.length, text: document.body.innerText.slice(0, 300) }));
    console.log(p.key, JSON.stringify(info));
    await page.screenshot({ path: path.join(OUT, `probe_${p.key}.png`) });
  } catch (e) {
    console.log(p.key, 'ERR', String(e).slice(0, 200));
  }
  await ctx.close();
}
await browser.close();
