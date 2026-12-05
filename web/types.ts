/** نوع‌های وضعیت برنامه (فقط نوع؛ هیچ کد اجرایی ندارد) */
import type { PinRecord } from '../src/core/lock';
import type { Asset, PriceEntry, Tx } from '../src/core/types';
import type { Cheque } from '../src/core/checks';
import type { MarketEntry } from '../src/core/market';
import type { PriceLog } from '../src/core/realreturn';
import type { Reminder, ReminderSettings } from '../src/core/reminders';
import type { Debt, DebtPayment, Person } from '../src/core/people';

export type Tab = 'home' | 'assets' | 'txs' | 'people' | 'settings';
export interface Settings {
  /** پنهان کردن مبلغ‌ها (برای وقتی دیگران نگاه می‌کنند) */
  hide?: boolean;
  /** نمایش سرمایه‌ی خالص روی ویجت صفحه‌ی اصلی گوشی (پیش‌فرض خاموش) */
  widgetWorth?: boolean;
  /** راهنمای اول کار نشان داده شده یا رد شده است */
  onboarded?: boolean;
  /** نرخ تورم سالانه‌ی واردشده‌ی کاربر (٪)؛ تخمین دستی است */
  inflation?: number;
  /** نرخ سود سالانه‌ی سپرده‌ی بانکی (٪) برای مقایسه با دارایی‌ها؛ دستی */
  bankRate?: number;
  /** کلید قیمت‌های منتخب برای نمایش در خانه (اگر نباشد، فهرست پیش‌فرض) */
  favs?: string[];
  /** آخرین باری که فایل پشتیبان ساخته شد (ISO) */
  lastBackup?: string;
  /** قفل برنامه: هش رمز، اثر انگشت و مدت قفل خودکار (ثانیه) */
  lock?: PinRecord & { bio?: boolean; after?: number };
  /** تنظیم یادآورها (اقساط، ساعت اعلان) */
  rem?: Partial<ReminderSettings>;
  unit: 'toman' | 'rial';
  theme: 'system' | 'light' | 'dark';
  font: 'small' | 'normal' | 'large';
}
export interface MarketSnapshot {
  source: 'sample' | 'tgju' | 'pasted';
  entries: MarketEntry[];
}
export interface HistoryPoint { at: string; value: string }
export interface Store {
  v: 1;
  sample: boolean;
  market?: MarketSnapshot;
  assets: Asset[];
  txs: Tx[];
  prices: Record<string, PriceEntry>;
  people: Person[];
  debts: Debt[];
  payments: DebtPayment[];
  settings: Settings;
  /** یادآورهای دلخواه: تاریخ و هشدار قیمت */
  reminders?: Reminder[];
  /** تاریخچه‌ی ارزش کل سرمایه؛ فقط از زمان نصب نسخه‌ی دارای این قابلیت ثبت می‌شود. */
  history?: HistoryPoint[];
  cheques?: Cheque[];
  /** قیمت‌های خودکار روزانه‌ی دلار و طلا برای مقایسه‌ی سود واقعی */
  priceLog?: PriceLog;
}

