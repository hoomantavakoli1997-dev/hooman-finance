/**
 * ماشین‌حساب سود ساده و مرکب (سپرده‌ی بانکی، قرض‌الحسنه، سرمایه‌گذاری).
 *
 * شیوه‌ی شمارش:
 *  - روزشمار: سود هر بخش = مبلغ × نرخ سالانه × (روزهای واقعی ÷ مبنای سال)؛ مبنا ۳۶۵ یا ۳۶۰ روز.
 *    ماه‌ها طبق تقویم شمسی جلو می‌روند و تعداد روز هر ماه واقعی است.
 *  - ماه‌شمار: هر ماه ۱۲/۱ سال است (روز اضافه به نسبت ۳۰ روز)؛ ماه‌ها همه ۳۰ روزه و مبنا ۳۶۰.
 *
 * نوع سود:
 *  - ساده: سود روی اصل (و واریزها) می‌ماند و به مبلغ اضافه نمی‌شود تا سود تازه بزاید.
 *  - مرکب: سود در پایان هر دوره (روزانه، ماهانه، سه‌ماهه، سالانه) به مبلغ اضافه می‌شود.
 *    سودِ دوره‌ی نیمه‌تمام (مثلاً ماه پنجمِ یک سپرده‌ی سه‌ماهه‌مرکب) به مبلغ نمی‌چسبد و فقط در پایان می‌آید.
 *
 * واریز ماهانه (اختیاری) در ابتدا یا انتهای هر ماه‌ی کامل اضافه می‌شود؛ ماه نیمه‌تمام واریز ندارد.
 * مبالغ بر حسب ریال، با محاسبه‌ی اعشاری و گردشدن فقط هنگام نمایش.
 */
import { addJalaliMonths } from './people';
import { addDaysIso, daysBetween } from './reminders';

export type Counting = 'days' | 'months';
export type InterestKind = 'simple' | 'compound';
export type CompoundEvery = 'daily' | 'monthly' | 'quarterly' | 'yearly';
export type DepositWhen = 'start' | 'end';

export const MAX_TOTAL_MONTHS = 600;

export interface InterestInput {
  principal: number;
  annualPct: number;
  counting: Counting;
  kind: InterestKind;
  every: CompoundEvery;
  years: number;
  months: number;
  days: number;
  /** تاریخ شروع (میلادی ISO که برنامه برای تاریخ‌ها نگه می‌دارد) */
  start: string;
  /** مبنای سال برای روزشمار: ۳۶۵ یا ۳۶۰ */
  basis: 365 | 360;
  /** واریز ماهانه‌ی اضافه (اختیاری) */
  deposit: number;
  depositWhen: DepositWhen;
  /** تورم سالانه‌ی کاربر برای ارزش واقعی (اختیاری) */
  inflationPct?: number | null;
}

export interface InterestRow {
  index: number;
  from: string;
  to: string;
  days: number;
  opening: number;
  deposit: number;
  interest: number;
  closing: number;
}

export interface InterestResult {
  rows: InterestRow[];
  end: string;
  totalDays: number;
  /** اصل + همه‌ی واریزها */
  invested: number;
  totalInterest: number;
  final: number;
  /** نرخ مؤثر سالانه؛ فقط بدون واریز ماهانه معنی دارد */
  effectiveAnnualPct: number | null;
  /** ارزش نهایی با قدرت خرید امروز اگر تورم وارد شده باشد */
  realFinal: number | null;
}

const EVERY_MONTHS: Record<Exclude<CompoundEvery, 'daily'>, number> = { monthly: 1, quarterly: 3, yearly: 12 };

export function validateInterest(i: InterestInput): string | null {
  const nums = [i.principal, i.annualPct, i.years, i.months, i.days, i.deposit];
  if (nums.some((n) => !Number.isFinite(n))) return 'مقدارها باید عدد باشند.';
  if (i.principal < 0 || i.deposit < 0) return 'مبلغ نمی‌تواند منفی باشد.';
  if (i.principal === 0 && i.deposit === 0) return 'مبلغ اولیه یا واریز ماهانه را وارد کنید.';
  if (i.annualPct < 0 || i.annualPct > 1000) return 'نرخ سود سالانه باید بین ۰ و ۱۰۰۰ باشد.';
  if ([i.years, i.months, i.days].some((n) => !Number.isInteger(n) || n < 0)) return 'سال، ماه و روز باید عدد صحیح و نامنفی باشند.';
  if (i.years * 12 + i.months > MAX_TOTAL_MONTHS) return 'مدت بیش از ۵۰ سال پشتیبانی نمی‌شود.';
  if (i.years + i.months + i.days === 0) return 'مدت را وارد کنید (سال، ماه یا روز).';
  if (i.days > 3650) return 'تعداد روز بیش از حد است؛ آن را به ماه و سال تبدیل کنید.';
  if (i.counting === 'days' && !/^\d{4}-\d{2}-\d{2}$/.test(i.start)) return 'تاریخ شروع معتبر نیست.';
  return null;
}

interface Span { from: string; to: string; len: number; full: boolean }

function buildSpans(i: InterestInput): { spans: Span[]; end: string; totalDays: number } {
  const totalMonths = i.years * 12 + i.months;
  const at = (k: number) => addJalaliMonths(i.start, k);
  if (i.counting === 'months') {
    const spans: Span[] = [];
    for (let k = 0; k < totalMonths; k++) spans.push({ from: at(k), to: at(k + 1), len: 30, full: true });
    const monthsEnd = at(totalMonths);
    const end = addDaysIso(monthsEnd, i.days);
    if (i.days > 0) spans.push({ from: monthsEnd, to: end, len: i.days, full: false });
    return { spans, end, totalDays: totalMonths * 30 + i.days };
  }
  const end = addDaysIso(at(totalMonths), i.days);
  const spans: Span[] = [];
  for (let k = 0; ; k++) {
    const from = at(k);
    if (daysBetween(from, end) <= 0) break;
    const next = at(k + 1);
    const full = daysBetween(next, end) >= 0;
    const to = full ? next : end;
    spans.push({ from, to, len: daysBetween(from, to), full });
  }
  return { spans, end, totalDays: daysBetween(i.start, end) };
}

export function computeInterest(i: InterestInput): InterestResult | null {
  if (validateInterest(i)) return null;
  const { spans, end, totalDays } = buildSpans(i);
  const basis = i.counting === 'months' ? 360 : i.basis;
  const R = i.annualPct / 100;
  const rows: InterestRow[] = [];
  let capital = i.principal;
  let pending = 0;
  let invested = i.principal;
  let totalInterest = 0;
  let fullCount = 0;
  let prevClosing = i.principal;

  spans.forEach((sp, idx) => {
    const opening = prevClosing;
    let dep = 0;
    if (sp.full && i.deposit > 0) {
      dep = i.deposit;
      invested += dep;
    }
    if (dep && i.depositWhen === 'start') capital += dep;
    let interest: number;
    if (i.kind === 'simple') {
      interest = capital * R * (sp.len / basis);
      pending += interest;
    } else if (i.every === 'daily') {
      interest = capital * (Math.pow(1 + R / basis, sp.len) - 1);
      capital += interest;
    } else if (i.every === 'monthly') {
      interest = capital * R * (sp.len / basis);
      capital += interest;
    } else {
      interest = capital * R * (sp.len / basis);
      pending += interest;
    }
    if (sp.full) fullCount++;
    if (dep && i.depositWhen === 'end') capital += dep;
    if (i.kind === 'compound' && i.every !== 'daily' && i.every !== 'monthly' && sp.full && fullCount % EVERY_MONTHS[i.every] === 0) {
      capital += pending;
      pending = 0;
    }
    totalInterest += interest;
    const closing = capital + pending;
    rows.push({ index: idx + 1, from: sp.from, to: sp.to, days: sp.len, opening, deposit: dep, interest, closing });
    prevClosing = closing;
  });

  const final = capital + pending;
  const eff = i.deposit === 0 && i.principal > 0 && totalDays > 0 ? (Math.pow(final / i.principal, basis / totalDays) - 1) * 100 : null;
  const infl = i.inflationPct;
  const real = typeof infl === 'number' && Number.isFinite(infl) && infl >= 0 && totalDays > 0
    ? final / Math.pow(1 + infl / 100, totalDays / 365)
    : null;
  const r = Math.round;
  return {
    rows: rows.map((x) => ({ ...x, opening: r(x.opening), deposit: r(x.deposit), interest: r(x.interest), closing: r(x.closing) })),
    end, totalDays, invested: r(invested), totalInterest: r(totalInterest), final: r(final),
    effectiveAnnualPct: eff, realFinal: real === null ? null : r(real),
  };
}
