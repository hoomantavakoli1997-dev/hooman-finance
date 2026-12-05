/** داده‌ی آزمایشی («بازگشت به داده‌ی آزمایشی» و اولین اجرا)؛ همه‌ی مبلغ‌ها فرضی است و فقط برای دیدن شکل برنامه */
import type { Asset, PriceEntry, Tx, TxType } from '../src/core/types';
import { CASH_ID } from '../src/core/types';
import type { DebtPayment } from '../src/core/people';
import { jalaliToIso } from '../src/core/jalali';
import type { MarketSnapshot, Store } from './types';

const jd = (y: number, m: number, d: number) => jalaliToIso(y, m, d)!;

export function makeSeed(assets: Asset[], market: MarketSnapshot): Store {
  let seq = 0;
  const t = (
    assetId: string, type: TxType, date: string, quantity: string, unitPrice: string, fee = '0',
  ): Tx => {
    seq += 1;
    return { id: `t${seq}`, seq, assetId, type, date, quantity, unitPrice, fee, deletedAt: null };
  };
  const at = new Date().toISOString();
  const p = (assetId: string, price: string): PriceEntry => ({ assetId, price, source: 'manual', at });
  return {
    v: 1,
    sample: true,
    market,
    assets: assets.map((a) => ({ ...a })),
    txs: [
      t(CASH_ID, 'deposit', '2026-08-25', '10000000000', '1'),
      t('gold', 'buy', '2026-09-05', '10', '240000000', '2000000'),
      t('gold', 'buy', '2026-09-20', '5', '250000000'),
      t('usd', 'buy', '2026-10-01', '1000', '2600000'),
      t('usdt', 'buy', '2026-10-03', '500', '2650000'),
      t('gold', 'sell', '2026-10-10', '3', '258000000', '1000000'),
    ],
    prices: { gold: p('gold', '258000000'), usd: p('usd', '2680000'), usdt: p('usdt', '2690000') },
    people: [{ id: 'p1', name: 'علی' }, { id: 'p2', name: 'بلو بانک' }],
    debts: [
      { id: 'd1', personId: 'p1', direction: 'lent', title: 'قرض', amount: '100000000', date: jd(1405, 2, 10) },
      {
        id: 'd2', personId: 'p2', direction: 'borrowed', title: 'وام بلو بانک', amount: '150000000', date: jd(1405, 4, 1),
        plan: { count: 8, installment: '20000000', firstDate: jd(1405, 5, 1), everyMonths: 1 },
      },
    ],
    payments: [
      ...[3, 4, 5, 6, 7].map((m, i): DebtPayment => ({ id: `q${i}`, debtId: 'd1', date: jd(1405, m, 10), amount: '10000000' })),
      ...[5, 6, 7].map((m, i): DebtPayment => ({ id: `r${i}`, debtId: 'd2', date: jd(1405, m, 1), amount: '20000000' })),
    ],
    settings: { unit: 'toman', theme: 'system', font: 'normal' },
  };
}
