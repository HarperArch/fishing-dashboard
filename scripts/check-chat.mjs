import { chromium, devices } from 'playwright';

const iphone = devices['iPhone 14'];
const browser = await chromium.launch();
const context = await browser.newContext({ ...iphone });
const page = await context.newPage();

const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(String(err)));

await page.goto('https://fishing-dashboard-lilac.vercel.app/chat', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await page.screenshot({ path: '/tmp/chat-live-before.png' });

const input = page.locator('input').first();
await input.fill('What is the bag limit for spotted seatrout?');
await page.locator('button[type="button"]').last().click();

await page.waitForTimeout(20000);
await page.screenshot({ path: '/tmp/chat-live-check.png', fullPage: true });

console.log('--- console errors ---');
console.log(errors.length ? errors.join('\n') : '(none)');

await browser.close();
