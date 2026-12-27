import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = 'E:/work/Biomimetic_Butterfly/promo-video/public/web';
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto('https://pcb.jlc.com/newOrder/', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(6000);
// close the "请选择板材类别" modal
try {
  const close = page.locator('text=请选择板材类别').first();
  await close.waitFor({ timeout: 4000 });
  // choose FR-4 to dismiss the mandatory material picker
  await page.mouse.click(550, 205);
  await page.waitForTimeout(1500);
  // second welcome modal: click by DOM text
  try {
    await page.getByText('开始体验', { exact: true }).first().click({ timeout: 5000 });
  } catch (e) {
    console.log('dom click err', String(e).slice(0, 140));
  }
  await page.waitForTimeout(1500);
  const still = await page.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((n) => n.children.length === 0 && n.textContent.trim() === '开始体验');
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
  console.log('welcome dismissed, stillVisible=', still);
} catch (e) { console.log('modal close skipped', String(e).slice(0, 120)); }
await page.screenshot({ path: path.join(OUT, 'probe_order_public.png') });
const info = await page.evaluate(() => ({ title: document.title, url: location.href, text: document.body.innerText.slice(0, 260) }));
console.log(JSON.stringify(info));
await browser.close();
