// آزمون: دکمه‌ی به‌روزرسانی لینک GitHub را در مرورگر باز می‌کند.  اجرا: node e2e/update.cjs
const { openApp, reporter } = require('./helpers.cjs');
const t = reporter('update');
const store = JSON.stringify({ v: 1, sample: false, assets: [], txs: [], prices: {}, people: [], debts: [], payments: [], cheques: [], reminders: [], history: [], settings: { unit: 'rial', theme: 'light', font: 'normal', onboarded: true } });
const URL_ = 'https://github.com/hoomantavakoli1997-dev/hooman-finance/releases/download/apk-99/Dara-v0.1.0-build99.apk';

(async () => {
  const app = await openApp({ local: store });
  await app.tab('settings');
  await app.page.evaluate((u) => window.__updateReply({ ok: true, current: 1, latest: 99, url: u, size: 24e6, notes: '', error: '' }), URL_);
  const b = await app.page.innerText('body');
  t.ok(b.includes('دانلود نسخه‌ی جدید') && b.includes('در مرورگر'), 'دکمه‌ی دانلود در مرورگر نمایش داده می‌شود');
  t.ok(!b.includes('دانلود و نصب'), 'دکمه‌ی دانلود داخل برنامه حذف شده');
  await app.page.locator('[data-action="update-browser"]').first().click();
  const sent = await app.sent('open');
  t.ok(sent.length === 1 && sent[0].url === URL_, 'پیام باز کردن لینک مستقیم به بخش بومی رفت');
  t.ok((await app.sent('update-install')).length === 0, 'دانلود داخل برنامه شروع نشد');
  t.ok(app.errors.length === 0, 'بدون خطا: ' + app.errors.join('|'));
  await app.close();
  process.exit(t.done() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
