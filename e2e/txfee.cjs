// آزمون: دکمه‌ی معامله در بالای تب، کارمزد درصدی و اثر خرید/فروش روی نقد.  اجرا: node e2e/txfee.cjs
const { openApp, reporter } = require('./helpers.cjs');
const t = reporter('txfee');
const now = new Date().toISOString();
const store = {
  v: 1, sample: false,
  assets: [{ id: 'gold', name: 'طلا ۱۸ عیار', unit: 'گرم', kind: 'metal', decimals: 3 }],
  txs: [{ id: 't1', seq: 1, assetId: 'cash', type: 'deposit', date: '2026-01-01', quantity: '100000000', unitPrice: '1', fee: '0', deletedAt: null }],
  prices: {}, priceLog: {}, reminders: [], people: [], debts: [], payments: [], cheques: [], history: [],
  settings: { unit: 'rial', theme: 'light', font: 'normal', onboarded: true },
};
(async () => {
  const app = await openApp({ local: JSON.stringify(store) });
  await app.tab('txs');
  const order = await app.page.evaluate(() => {
    const b = document.querySelector('[data-action="new-tx"]'); const l = document.getElementById('txlist');
    return !!b && !!l && (b.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  t.ok(order, 'دکمه‌ی ثبت معامله بالاتر از فهرست است');
  await app.page.locator('[data-action="new-tx"]').first().click();
  await app.page.selectOption('select[data-field="assetId"]', 'gold');
  await app.page.fill('#f-qty', '2');
  await app.page.click('#f-price'); await app.page.fill('#f-price', '');
  await app.page.keyboard.type('10000000');
  t.ok(await app.page.inputValue('#f-price') === '10,000,000', 'ورودی قیمت هنگام تایپ سه‌رقمی جدا می‌شود: ' + await app.page.inputValue('#f-price'));
  await app.page.keyboard.press('Home'); await app.page.keyboard.type('5');
  t.ok(await app.page.inputValue('#f-price') === '510,000,000', 'تایپ وسط عدد درست کار می‌کند');
  await app.page.fill('#f-price', '10000000');
  await app.page.check('input[data-field="feePct"]');
  await app.page.fill('#f-fee', '0.5');
  let info = await app.page.innerText('#feeinfo');
  t.ok(/۱۰۰[٬,]۰۰۰|100[,٬]000/.test(info), 'کارمزد ۰٫۵٪ از ۲۰ میلیون = ۱۰۰ هزار: ' + info);
  await app.page.click('[data-action="form-next"]');
  await app.page.click('[data-action="form-submit"]');
  let st = await app.store();
  const buy = st.txs.find((x) => x.type === 'buy');
  t.ok(buy && buy.fee === '100000' && buy.viaCash === true, 'کارمزد ریالی ذخیره شد و خرید به نقد وصل است');
  // فروش با کارمزد درصدی
  await app.page.locator('[data-action="new-tx"]').first().click();
  await app.page.selectOption('select[data-field="assetId"]', 'gold');
  await app.page.click('[data-action="set-type"][data-v="sell"]');
  await app.page.fill('#f-qty', '1');
  await app.page.fill('#f-price', '12000000');
  await app.page.check('input[data-field="feePct"]');
  await app.page.fill('#f-fee', '1');
  await app.page.click('[data-action="form-next"]');
  await app.page.click('[data-action="form-submit"]');
  st = await app.store();
  const sell = st.txs.find((x) => x.type === 'sell');
  t.ok(sell && sell.fee === '120000' && sell.viaCash === true, 'کارمزد فروش ۱٪ = ۱۲۰ هزار: ' + (sell && sell.fee));
  // نقد: 100,000,000 - 20,100,000 + 11,880,000 = 91,780,000
  await app.tab('home');
  const body = await app.page.innerText('body');
  t.ok(/۹۱[٬,]۷۸۰[٬,]۰۰۰|91[,٬]780[,٬]000/.test(body), 'موجودی نقد ۹۱٬۷۸۰٬۰۰۰ ریال دیده می‌شود');
  t.ok(app.errors.length === 0, 'بدون خطای جاوااسکریپت: ' + app.errors.join('|'));
  await app.close();
  process.exit(t.done() ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
