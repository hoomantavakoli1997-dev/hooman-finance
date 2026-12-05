/**
 * رابط ماشین‌حساب سود ساده و مرکب (فرم، تبدیل ورودی‌ها و نمایش نتیجه).
 * محاسبه در src/core/interest.ts است؛ این فایل فقط HTML می‌سازد و به توابع برنامه وابسته نیست:
 * هر وابستگی (قالب پول، تاریخ، دکمه‌ها) از طریق ctx داده می‌شود.
 */
import {
  CompoundEvery, computeInterest, Counting, DepositWhen, InterestInput, InterestKind, InterestResult, validateInterest,
} from '../src/core/interest';
import { jalaliToIso, todayIso } from '../src/core/jalali';

export interface InterestForm {
  kind: InterestKind;
  counting: Counting;
  every: CompoundEvery;
  basis: '365' | '360';
  principal: string;
  rate: string;
  years: string;
  months: string;
  days: string;
  fy: string; fm: string; fd: string;
  deposit: string;
  depositWhen: DepositWhen;
  error: string;
  result: InterestResult | null;
  /** همان محاسبه با نوع دیگر سود، برای مقایسه */
  other: InterestResult | null;
  input: InterestInput | null;
}

export interface InterestCtx {
  esc(s: string): string;
  toFa(s: string): string;
  toEn(s: string): string;
  ltr(s: string): string;
  seg(action: string, cur: string, opts: [string, string][]): string;
  dateFields(y: string, m: string, d: string, ids: [string, string, string], fields: [string, string, string]): string;
  unitLabel(): string;
  /** ریال → متن پول با واحد نمایشی کاربر */
  rial(n: number, unit?: boolean): string;
  formatJalali(iso: string): string;
  /** متن ورودی مبلغ (به واحد نمایشی) → ریال، یا پیام خطا */
  amount(label: string, raw: string, optional: boolean): number | string;
  /** نرخ تورم ذخیره‌شده‌ی کاربر (٪) یا null */
  inflation(): number | null;
}

export function newInterestForm(jf: (iso: string) => { y: string; m: string; d: string }): InterestForm {
  const t = jf(todayIso());
  return {
    kind: 'compound', counting: 'days', every: 'monthly', basis: '365', principal: '', rate: '', years: '', months: '', days: '',
    fy: t.y, fm: t.m, fd: t.d, deposit: '', depositWhen: 'end', error: '', result: null, other: null, input: null,
  };
}

const EVERY_LABEL: [CompoundEvery, string][] = [['daily', 'روزانه'], ['monthly', 'ماهانه'], ['quarterly', 'سه‌ماهه'], ['yearly', 'سالانه']];

/** فرم → ورودی محاسبه یا پیام خطا */
export function interestInputFromForm(f: InterestForm, c: InterestCtx): { input: InterestInput } | { error: string } {
  const principal = c.amount('مبلغ اولیه', f.principal, true);
  if (typeof principal === 'string') return { error: principal };
  const deposit = c.amount('واریز ماهانه', f.deposit, true);
  if (typeof deposit === 'string') return { error: deposit };
  const rateRaw = c.toEn(f.rate).trim();
  if (rateRaw === '') return { error: 'نرخ سود سالانه را وارد کنید.' };
  const num = (s: string) => (c.toEn(s).trim() === '' ? 0 : Number(c.toEn(s)));
  const start = jalaliToIso(Number(c.toEn(f.fy)), Number(c.toEn(f.fm)), Number(c.toEn(f.fd)));
  if (!start) return { error: 'تاریخ شروع معتبر نیست.' };
  const input: InterestInput = {
    principal, annualPct: Number(rateRaw), counting: f.counting, kind: f.kind, every: f.every,
    years: num(f.years), months: num(f.months), days: num(f.days), start,
    basis: f.basis === '360' ? 360 : 365, deposit, depositWhen: f.depositWhen, inflationPct: c.inflation(),
  };
  const bad = validateInterest(input);
  return bad ? { error: bad } : { input };
}

/** محاسبه و نگه داشتن نتیجه روی فرم (همراه مقایسه با نوع دیگر سود) */
export function runInterest(f: InterestForm, c: InterestCtx): void {
  const r = interestInputFromForm(f, c);
  if ('error' in r) { f.error = r.error; f.result = null; f.other = null; f.input = null; return; }
  f.error = '';
  f.input = r.input;
  f.result = computeInterest(r.input);
  f.other = computeInterest({ ...r.input, kind: r.input.kind === 'simple' ? 'compound' : 'simple' });
}

const row = (a: string, b: string) => `<div class="between rr"><span>${a}</span><b>${b}</b></div>`;

export function interestModalHtml(f: InterestForm, c: InterestCtx): string {
  const { esc, toFa } = c;
  const inp = (id: string, field: string, v: string, mode: 'decimal' | 'numeric', ph = '') =>
    `<input id="${id}" data-field="${field}" inputmode="${mode}" value="${esc(v)}" placeholder="${ph}" autocomplete="off">`;
  const days = f.counting === 'days';
  const res = f.result;
  const o = f.other;
  let out = '';
  if (res && f.input) {
    const n = (x: number) => c.rial(x);
    const kindName = f.input.kind === 'simple' ? 'ساده' : 'مرکب';
    const otherName = f.input.kind === 'simple' ? 'مرکب' : 'ساده';
    const dur = [f.input.years && `${toFa(String(f.input.years))} سال`, f.input.months && `${toFa(String(f.input.months))} ماه`, f.input.days && `${toFa(String(f.input.days))} روز`].filter(Boolean).join(' و ');
    const rows = res.rows.map((x) => `<tr><td>${toFa(String(x.index))}</td><td>${c.ltr(toFa(c.formatJalali(x.to)))}</td><td>${toFa(String(x.days))}</td><td>${c.rial(x.opening, false)}</td><td>${x.deposit ? c.rial(x.deposit, false) : '—'}</td><td>${c.rial(x.interest, false)}</td><td>${c.rial(x.closing, false)}</td></tr>`).join('');
    out = `<div class="tile">
      ${row('مبلغ نهایی', n(res.final))}
      ${row('مجموع سود', n(res.totalInterest))}
      ${row(res.invested === f.input.principal ? 'مبلغ اولیه' : 'اصل و واریزها', n(res.invested))}
      ${row('مدت', `${dur} (${toFa(String(res.totalDays))} روز)`)}
      ${f.input.counting === 'days' ? row('تاریخ پایان', c.ltr(toFa(c.formatJalali(res.end)))) : ''}
      ${res.effectiveAnnualPct !== null ? row('نرخ مؤثر سالانه', `${toFa(res.effectiveAnnualPct.toFixed(2)).replace('.', '٫')}٪`) : ''}
      ${res.realFinal !== null ? row('ارزش به قدرت خرید امروز (با تورم شما)', n(res.realFinal)) : ''}
    </div>
    ${o ? `<div class="note info"><span>اگر سود <b>${otherName}</b> بود، مبلغ نهایی ${n(o.final)} می‌شد (${o.final >= res.final ? 'بیشتر' : 'کمتر'} به اندازه‌ی ${n(Math.abs(o.final - res.final))} از سود ${kindName}).</span></div>` : ''}
    <div class="tablewrap"><table class="loantbl"><thead><tr><th>#</th><th>پایان دوره</th><th>روز</th><th>ابتدا</th><th>واریز</th><th>سود</th><th>مانده</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  const inflNote = c.inflation() === null ? '' : `<span class="hint">ارزش واقعی با تورم ${toFa(String(c.inflation()))}٪ که در تنظیمات وارد کرده‌اید حساب می‌شود.</span>`;
  return `<h2>ماشین‌حساب سود ساده و مرکب</h2>
    <div class="field"><span class="lab">نوع سود</span>${c.seg('int-kind', f.kind, [['simple', 'ساده'], ['compound', 'مرکب']])}</div>
    ${f.kind === 'compound' ? `<div class="field"><span class="lab">سود هر چند وقت به اصل اضافه شود؟</span>${c.seg('int-every', f.every, EVERY_LABEL)}</div>` : ''}
    <div class="field"><span class="lab">روش شمارش</span>${c.seg('int-counting', f.counting, [['days', 'روزشمار'], ['months', 'ماه‌شمار']])}
      <span class="hint">${days ? 'روزشمار: سود هر بخش به تعداد روزهای واقعی (ماه‌های شمسی) حساب می‌شود.' : 'ماه‌شمار: هر ماه ۳۰ روز و یک‌دوازدهم سال است؛ روز اضافه به نسبت ۳۰ روز می‌آید.'}</span></div>
    ${days ? `<div class="field"><span class="lab">مبنای سال</span>${c.seg('int-basis', f.basis, [['365', '۳۶۵ روز'], ['360', '۳۶۰ روز']])}</div>` : ''}
    <div class="field"><label for="in-p">مبلغ اولیه (${c.unitLabel()})</label>${inp('in-p', 'principal', f.principal, 'decimal')}</div>
    <div class="field"><label for="in-r">نرخ سود سالانه (درصد)</label>${inp('in-r', 'rate', f.rate, 'decimal')}</div>
    <div class="field"><span class="lab">مدت</span>
      <div class="row3"><div><label for="in-y">سال</label>${inp('in-y', 'years', f.years, 'numeric', '۰')}</div>
      <div><label for="in-m">ماه</label>${inp('in-m', 'months', f.months, 'numeric', '۰')}</div>
      <div><label for="in-d">روز</label>${inp('in-d', 'days', f.days, 'numeric', '۰')}</div></div></div>
    <div class="field"><span class="lab">تاریخ شروع (شمسی)</span>${c.dateFields(f.fy, f.fm, f.fd, ['in-fy', 'in-fm', 'in-fd'], ['fy', 'fm', 'fd'])}</div>
    <div class="field"><label for="in-dep">واریز ماهانه‌ی اضافه (اختیاری، ${c.unitLabel()})</label>${inp('in-dep', 'deposit', f.deposit, 'decimal')}
      <span class="hint">اگر هر ماه مبلغی به سپرده اضافه می‌کنید، اینجا بنویسید و زمان واریز را انتخاب کنید.</span>${c.seg('int-when', f.depositWhen, [['end', 'پایان هر ماه'], ['start', 'ابتدای هر ماه']])}</div>
    ${inflNote}
    <div class="err" id="ferr" role="alert">${esc(f.error)}</div>
    <div class="actions"><button class="btn" data-action="int-calc">محاسبه</button></div>
    ${out}
    <div class="note info"><span>نرخ و مدت را خودتان وارد می‌کنید و برنامه چیزی حدس نمی‌زند. سود به‌صورت تقریبی و بدون مالیات و کارمزد حساب می‌شود و ممکن است با روش دقیق بانک شما چند ریال تفاوت داشته باشد.</span></div>
    <div class="actions"><button class="btn ghost" data-action="close">بستن</button></div>`;
}
