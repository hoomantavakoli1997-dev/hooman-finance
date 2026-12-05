// آزمون رابط ماشین‌حساب سود ساده و مرکب.  اجرا: node e2e/interest.cjs
const { openApp, reporter } = require('./helpers.cjs');
const t = reporter('interest');
const store = JSON.stringify({ v: 1, sample: false, assets: [], txs: [], prices: {}, people: [], debts: [], payments: [], cheques: [], reminders: [], history: [], settings: { unit: 'rial', theme: 'light', font: 'normal', onboarded: true, inflation: 20 } });
const norm = (s) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٬,٫]/g, '');

(async () => {
  const app = await openApp({ local: store });
  await app.act('int-open');
  let b = await app.page.innerText('body');
  t.ok(b.includes('ماشین‌حساب سود ساده و مرکب') && b.includes('روزشمار') && b.includes('ماه‌شمار'), 'فرم باز شد');

  await app.act('int-counting', 'months');
  await app.act('int-kind', 'simple');
  await app.page.fill('#in-p', '100000000');
  await app.page.fill('#in-r', '20');
  await app.page.fill('#in-m', '12');
  await app.act('int-calc');
  b = norm(await app.page.innerText('body'));
  t.ok(b.includes('120000000') && b.includes('20000000'), 'ساده ماه‌شمار: ۱۲۰ میلیون و سود ۲۰ میلیون');
  t.ok(await app.page.locator('.loantbl tbody tr').count() === 12, 'جدول ۱۲ ردیف دارد');
  t.ok(b.includes('اگر سود مرکب بود'), 'مقایسه با مرکب نمایش داده می‌شود');
  t.ok(b.includes('قدرت خرید امروز'), 'ارزش واقعی با تورم تنظیمات نمایش داده می‌شود');

  await app.act('int-kind', 'compound');
  await app.act('int-every', 'monthly');
  await app.page.fill('#in-p', '100000000');
  await app.page.fill('#in-r', '24');
  await app.page.fill('#in-m', '12');
  await app.act('int-calc');
  b = norm(await app.page.innerText('body'));
  t.ok(b.includes('126824179'), 'مرکب ماهانه ۲۴٪: ۱۲۶٬۸۲۴٬۱۷۹');
  t.ok(b.includes('نرخ مؤثر سالانه') && b.includes('2682'), 'نرخ مؤثر سالانه ۲۶٫۸۲٪');

  await app.act('int-counting', 'days');
  b = await app.page.innerText('body');
  t.ok(b.includes('مبنای سال'), 'در روزشمار مبنای سال انتخاب می‌شود');
  await app.page.fill('#in-y', '');
  await app.page.fill('#in-m', '');
  await app.page.fill('#in-d', '100');
  await app.act('int-kind', 'simple');
  await app.page.fill('#in-p', '100000000');
  await app.page.fill('#in-r', '36');
  await app.page.fill('#in-d', '100');
  await app.act('int-calc');
  b = norm(await app.page.innerText('body'));
  t.ok(b.includes(String(Math.round(100000000 * 0.36 * 100 / 365))), 'روزشمار ساده ۱۰۰ روز: ' + Math.round(100000000 * 0.36 * 100 / 365));

  await app.page.fill('#in-r', '');
  await app.act('int-calc');
  t.ok((await app.page.locator('#ferr').textContent()).includes('نرخ'), 'نرخ خالی: پیام خطا');
  await app.page.fill('#in-r', '10');
  await app.page.fill('#in-d', '0');
  await app.act('int-calc');
  t.ok((await app.page.locator('#ferr').textContent()).includes('مدت'), 'مدت خالی: پیام خطا');

  await app.act('int-counting', 'months');
  await app.act('int-kind', 'simple');
  await app.page.fill('#in-p', '0');
  await app.page.fill('#in-dep', '1000000');
  await app.page.fill('#in-r', '12');
  await app.page.fill('#in-m', '12');
  await app.act('int-calc');
  b = norm(await app.page.innerText('body'));
  t.ok(b.includes('12660000') && b.includes('660000'), 'واریز ماهانه پایان ماه: ۱۲٬۶۶۰٬۰۰۰');
  await app.act('int-when', 'start');
  await app.act('int-calc');
  b = norm(await app.page.innerText('body'));
  t.ok(b.includes('12780000'), 'واریز ابتدای ماه: ۱۲٬۷۸۰٬۰۰۰');
  t.ok(app.errors.length === 0, 'بدون خطای جاوااسکریپت: ' + app.errors.join('|'));
  await app.close();
  process.exit(t.done() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
