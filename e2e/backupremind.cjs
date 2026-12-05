// آزمون یادآوری پشتیبان‌گیری هر ۱۴ روز.  اجرا: node e2e/backupremind.cjs
const { openApp, reporter } = require('./helpers.cjs');
const t = reporter('backupremind');
const day = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' });
const mk = (lastBackup, withData = true) => JSON.stringify({
  v: 1, sample: false, assets: [{ id: 'gold', name: 'طلا', unit: 'گرم', kind: 'metal', decimals: 3 }],
  txs: withData ? [{ id: 't1', seq: 1, assetId: 'gold', type: 'buy', date: day(3), quantity: '1', unitPrice: '1000', fee: '0', deletedAt: null }] : [],
  prices: {}, people: [], debts: [], payments: [], cheques: [], reminders: [], history: [],
  settings: { unit: 'rial', theme: 'light', font: 'normal', onboarded: true, ...(lastBackup ? { lastBackup } : {}) },
});
const lastNote = async (app) => ((await app.sent('notify-sync')).at(-1)?.notes ?? []).find((n) => n.id === 'backup-reminder');

(async () => {
  let app = await openApp({ local: mk(null) });
  await app.page.waitForTimeout(900);
  let b = await app.page.innerText('body');
  t.ok(b.includes('هنوز از اطلاعات پشتیبان نگرفته‌اید'), 'بدون پشتیبان: هشدار روی صفحه‌ی خانه');
  let n = await lastNote(app);
  t.ok(n && n.at > Date.now(), 'بدون پشتیبان: اعلان آینده زمان‌بندی شد');
  await app.close();

  app = await openApp({ local: mk(new Date(Date.now() - 20 * 864e5).toISOString()) });
  await app.page.waitForTimeout(900);
  b = await app.page.innerText('body');
  t.ok(b.includes('بیش از دو هفته'), 'پشتیبان ۲۰ روزه: هشدار قدیمی بودن');
  await app.close();

  app = await openApp({ local: mk(new Date(Date.now() - 5 * 864e5).toISOString()) });
  await app.page.waitForTimeout(900);
  b = await app.page.innerText('body');
  t.ok(!b.includes('بیش از دو هفته') && !b.includes('هنوز از اطلاعات پشتیبان نگرفته‌اید'), 'پشتیبان ۵ روزه: هشدار نیست');
  n = await lastNote(app);
  const days = Math.round((n.at - Date.now()) / 864e5);
  t.ok(n && days >= 8 && days <= 10, 'اعلان حدود ۹ روز دیگر (روز ۱۴ بعد از پشتیبان): ' + days);
  await app.close();

  app = await openApp({ local: mk(null, false) });
  await app.page.waitForTimeout(900);
  b = await app.page.innerText('body');
  t.ok(!b.includes('پشتیبان نگرفته‌اید') && !(await lastNote(app)), 'بدون داده‌ی واقعی: یادآوری نیست');
  t.ok(app.errors.length === 0, 'بدون خطا: ' + app.errors.join('|'));
  await app.close();
  process.exit(t.done() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
