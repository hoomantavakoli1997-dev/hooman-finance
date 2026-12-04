// آزمون: پنهان‌شدن دارایی فروخته‌شده و حذف کامل دارایی اشتباه.  اجرا: node e2e/assetdelete.cjs
const { openApp, reporter } = require('./helpers.cjs');
const t = reporter('assetdelete');
const day = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' });
const now = new Date().toISOString();
const store = {
  v: 1, sample: false,
  assets: [
    { id: 'gold', name: 'طلا ۱۸ عیار', unit: 'گرم', kind: 'metal', decimals: 3 },
    { id: 'usd', name: 'دلار', unit: 'دلار', kind: 'currency', decimals: 2 },
    { id: 'axsold', name: 'سهم فروخته‌شده', unit: 'سهم', kind: 'stock_ir', decimals: 0 },
    { id: 'axbad', name: 'سهم اشتباهی', unit: 'سهم', kind: 'stock_ir', decimals: 0 },
  ],
  txs: [
    { id: 't1', seq: 1, assetId: 'gold', type: 'buy', date: day(30), quantity: '5', unitPrice: '1000', fee: '0', deletedAt: null },
    { id: 't2', seq: 2, assetId: 'axsold', type: 'buy', date: day(20), quantity: '10', unitPrice: '100', fee: '0', deletedAt: null },
    { id: 't3', seq: 3, assetId: 'axsold', type: 'sell', date: day(10), quantity: '10', unitPrice: '120', fee: '0', deletedAt: null },
    { id: 't4', seq: 4, assetId: 'axbad', type: 'buy', date: day(5), quantity: '3', unitPrice: '50', fee: '0', deletedAt: null },
  ],
  prices: { gold: { assetId: 'gold', price: '1500', source: 'auto', at: now }, axbad: { assetId: 'axbad', price: '60', source: 'manual', at: now } },
  priceLog: { [day(1)]: { gold: '1400', axbad: '55' } },
  reminders: [{ id: 'r1', kind: 'price', assetId: 'axbad', side: 'buy', cond: 'above', target: '100', createdAt: now }],
  people: [], debts: [], payments: [], cheques: [], history: [], settings: { unit: 'rial', theme: 'light', font: 'normal', onboarded: true },
};

(async () => {
  const app = await openApp({ local: JSON.stringify(store) });
  await app.tab('assets');
  let b = await app.page.innerText('body');
  t.ok(!b.includes('سهم فروخته‌شده'), 'دارایی فروخته‌شده در فهرست نیست');
  t.ok(b.includes('سهم اشتباهی') && b.includes('طلا ۱۸ عیار'), 'دارایی‌های دارای موجودی هستند');
  t.ok(b.includes('پنهان است'), 'توضیح پنهان‌بودن نمایش داده می‌شود');
  await app.act('toggle-sold');
  b = await app.page.innerText('body');
  t.ok(b.includes('سهم فروخته‌شده'), 'با «نمایش بده» دارایی فروخته‌شده دیده می‌شود');
  await app.act('toggle-sold');

  await app.act('open-asset', 'gold');
  t.ok(await app.page.locator('[data-action="del-asset-ask"]').count() === 0, 'دارایی پایه دکمه‌ی حذف ندارد');
  await app.act('back');
  await app.act('open-asset', 'axbad');
  t.ok(await app.page.locator('[data-action="del-asset-ask"]').count() === 1, 'دارایی دلخواه دکمه‌ی حذف دارد');
  await app.act('del-asset-ask', 'axbad');
  b = await app.page.innerText('body');
  t.ok(b.includes('حذف کامل سهم اشتباهی') && b.includes('معامله'), 'پیام تأیید نمایش داده شد');
  await app.act('close');
  t.ok((await app.store()).assets.some((a) => a.id === 'axbad'), 'انصراف: چیزی حذف نشد');
  await app.act('del-asset-ask', 'axbad');
  await app.act('ask-yes', 'del-asset');
  const st = await app.store();
  t.ok(!st.assets.some((a) => a.id === 'axbad'), 'دارایی حذف شد');
  t.ok(!st.txs.some((x) => x.assetId === 'axbad') && st.txs.length === 3, 'معاملات همان دارایی حذف شد و بقیه ماند');
  t.ok(!st.prices.axbad && !Object.values(st.priceLog).some((d) => 'axbad' in d), 'قیمت و تاریخچه‌ی آن پاک شد');
  t.ok(!(st.reminders || []).some((r) => r.assetId === 'axbad'), 'هشدار قیمت آن پاک شد');
  t.ok(st.assets.some((a) => a.id === 'gold') && st.txs.some((x) => x.assetId === 'gold'), 'دارایی‌های دیگر دست‌نخورده ماند');
  b = await app.page.innerText('body');
  t.ok(!b.includes('سهم اشتباهی'), 'در صفحه دیگر دیده نمی‌شود');
  await app.tab('assets');
  await app.page.locator('[data-action="new-tx"]').first().click();
  const opts = await app.page.locator('select[data-field="assetId"] option').allTextContents();
  t.ok(opts.length >= 3 && opts.some((o) => o.includes('طلا')), 'فرم معامله باز شد و دارایی‌ها در آن هست: ' + opts.length);
  t.ok(!opts.some((o) => o.includes('سهم اشتباهی')), 'در فرم معامله گزینه‌ی دارایی اشتباهی نیست');
  t.ok(app.errors.length === 0, 'بدون خطای جاوااسکریپت: ' + app.errors.join('|'));
  await app.close();
  process.exit(t.done() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
