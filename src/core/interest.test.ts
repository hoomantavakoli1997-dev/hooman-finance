import test from 'node:test';
import assert from 'node:assert/strict';
import { computeInterest, InterestInput, validateInterest } from './interest';

const base: InterestInput = {
  principal: 100_000_000, annualPct: 20, counting: 'months', kind: 'simple', every: 'monthly',
  years: 0, months: 12, days: 0, start: '2026-01-01', basis: 365, deposit: 0, depositWhen: 'end',
};
const calc = (o: Partial<InterestInput>) => computeInterest({ ...base, ...o })!;

test('ماه‌شمار ساده: ۱۲ ماه ۲۰٪ = ۲۰ میلیون', () => {
  const r = calc({});
  assert.equal(r.totalInterest, 20_000_000);
  assert.equal(r.final, 120_000_000);
  assert.equal(r.rows.length, 12);
  assert.equal(r.totalDays, 360);
});
test('ماه‌شمار مرکب ماهانه: ۲۴٪ در ۱۲ ماه = ۱٫۰۲^۱۲', () => {
  const r = calc({ kind: 'compound', every: 'monthly', annualPct: 24 });
  assert.equal(r.final, Math.round(100_000_000 * Math.pow(1.02, 12)));
  assert.ok(Math.abs(r.effectiveAnnualPct! - (Math.pow(1.02, 12) - 1) * 100) < 1e-6);
});
test('مرکب روزانه با مبنای ۳۶۰ روز', () => {
  const r = calc({ kind: 'compound', every: 'daily', annualPct: 24 });
  assert.equal(r.final, Math.round(100_000_000 * Math.pow(1 + 0.24 / 360, 360)));
});
test('مرکب سه‌ماهه: سود دوره‌ی نیمه‌تمام به اصل نمی‌چسبد', () => {
  const r = calc({ kind: 'compound', every: 'quarterly' });
  assert.equal(r.final, 121_550_625);
  const r5 = calc({ kind: 'compound', every: 'quarterly', months: 5 });
  // یک سه‌ماهه‌ی کامل: ۵ میلیون؛ دو ماه بعد روی ۱۰۵ میلیون ساده: ۳٫۵ میلیون
  assert.equal(r5.final, 108_500_000);
});
test('مرکب سالانه دو ساله', () => {
  const r = calc({ kind: 'compound', every: 'yearly', annualPct: 10, months: 0, years: 2 });
  assert.equal(r.final, 121_000_000);
});
test('واریز ماهانه: پایان ماه و ابتدای ماه (ساده)', () => {
  const end = calc({ principal: 0, deposit: 1_000_000, annualPct: 12, depositWhen: 'end' });
  assert.equal(end.invested, 12_000_000);
  assert.equal(end.totalInterest, 660_000);
  assert.equal(end.final, 12_660_000);
  const start = calc({ principal: 0, deposit: 1_000_000, annualPct: 12, depositWhen: 'start' });
  assert.equal(start.totalInterest, 780_000);
});
test('روزشمار: ۱۰۰ روز ۳۶٪ ساده با مبنای ۳۶۵', () => {
  const r = calc({ counting: 'days', months: 0, days: 100, annualPct: 36 });
  assert.equal(r.totalDays, 100);
  assert.equal(r.totalInterest, Math.round(100_000_000 * 0.36 * 100 / 365));
  assert.ok(r.rows.length >= 3);
  assert.equal(r.rows.reduce((s, x) => s + x.days, 0), 100);
});
test('روزشمار با مبنای ۳۶۰ بیشتر از ۳۶۵ می‌دهد', () => {
  const a = calc({ counting: 'days', months: 0, days: 100, basis: 365 }).totalInterest;
  const b = calc({ counting: 'days', months: 0, days: 100, basis: 360 }).totalInterest;
  assert.ok(b > a);
});
test('روز اضافه در ماه‌شمار به نسبت ۳۰ روز', () => {
  const r = calc({ months: 1, days: 15 });
  assert.equal(r.totalInterest, Math.round(100_000_000 * 0.2 * 45 / 360));
});
test('ارزش واقعی با تورم', () => {
  const r = calc({ inflationPct: 20 });
  assert.ok(Math.abs(r.realFinal! - Math.round(120_000_000 / Math.pow(1.2, 360 / 365))) <= 1);
  assert.equal(calc({}).realFinal, null);
});
test('مرکب همیشه ≥ ساده و با نرخ صفر سود صفر', () => {
  assert.ok(calc({ kind: 'compound', every: 'monthly' }).final > calc({}).final);
  assert.equal(calc({ annualPct: 0 }).totalInterest, 0);
});
test('اعتبارسنجی ورودی', () => {
  assert.ok(validateInterest({ ...base, principal: 0 }));
  assert.ok(validateInterest({ ...base, annualPct: -1 }));
  assert.ok(validateInterest({ ...base, months: 0 }));
  assert.ok(validateInterest({ ...base, years: 60 }));
  assert.ok(validateInterest({ ...base, months: 1.5 }));
  assert.equal(validateInterest(base), null);
  assert.equal(computeInterest({ ...base, principal: NaN }), null);
});
