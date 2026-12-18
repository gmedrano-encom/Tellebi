import type {
  AppData, Financing, FinancingComputed, Movement, CreditCard,
} from '@/types';
import { monthKey, toCordobas } from './format';

export const financingComputed = (f: Financing): FinancingComputed => {
  const remainingInstallments = Math.max(f.termMonths - f.paidInstallments, 0);
  const monthly = f.totalAmount / f.termMonths;
  const withInterest = f.annualRate > 0
    ? (f.totalAmount * (f.annualRate / 100 / 12)) / (1 - Math.pow(1 + f.annualRate / 100 / 12, -f.termMonths))
    : f.totalAmount / f.termMonths;
  const remainingBalance = Math.max(
    f.totalAmount - monthly * f.paidInstallments,
    0,
  );
  return {
    monthlyInstallment: withInterest,
    remainingBalance,
    remainingInstallments,
    progress: f.termMonths > 0 ? f.paidInstallments / f.termMonths : 0,
  };
};

export const cardDebt = (card: CreditCard, financings: Financing[]): number =>
  financings
    .filter((f) => f.cardId === card.id)
    .reduce((sum, f) => sum + financingComputed(f).remainingBalance, 0);

export interface MonthStats {
  incomeFixed: number; // en C$
  incomeExtra: number;
  incomeTotal: number;
  expenses: number; // consumo (gastos + cuotas), sin pagos de deuda ni transferencias
  debtPayments: number;
  transfers: number; // neutro, informativo
  netFlow: number;
  savingsRate: number; // %
  byCategory: Record<string, number>; // en C$
  cardConsumption: Record<string, number>; // consumo por tarjeta en C$
}

export const monthStats = (data: AppData, key: string): MonthStats => {
  const rate = data.settings.exchangeRate;
  const mv = data.movements.filter((m) => monthKey(m.date) === key);
  const res: MonthStats = {
    incomeFixed: 0, incomeExtra: 0, incomeTotal: 0, expenses: 0,
    debtPayments: 0, transfers: 0, netFlow: 0, savingsRate: 0,
    byCategory: {}, cardConsumption: {},
  };
  for (const m of mv) {
    const amountC = toCordobas(m.amount, m.currency, rate);
    switch (m.type) {
      case 'INGRESO_FIJO': res.incomeFixed += amountC; break;
      case 'INGRESO_EXTRA': res.incomeExtra += amountC; break;
      case 'GASTO': {
        res.expenses += amountC;
        if (m.categoryId) res.byCategory[m.categoryId] = (res.byCategory[m.categoryId] ?? 0) + amountC;
        if (m.method.startsWith('card:')) {
          const cardId = m.method.slice(5);
          res.cardConsumption[cardId] = (res.cardConsumption[cardId] ?? 0) + amountC;
        }
        break;
      }
      case 'PAGO_DEUDA': res.debtPayments += amountC; break;
      case 'TRANSFERENCIA': res.transfers += amountC; break;
    }
  }
  res.incomeTotal = res.incomeFixed + res.incomeExtra;
  res.netFlow = res.incomeTotal - res.expenses - res.debtPayments;
  res.savingsRate = res.incomeTotal > 0
    ? Math.max(0, ((res.incomeTotal - res.expenses - res.debtPayments) / res.incomeTotal) * 100)
    : 0;
  return res;
};

export const totalDebtC = (data: AppData): number => {
  const rate = data.settings.exchangeRate;
  const cards = data.cards.reduce((s, c) => s + toCordobas(c.balance, c.currency, rate), 0);
  const fins = data.financings.reduce(
    (s, f) => s + toCordobas(financingComputed(f).remainingBalance, f.currency, rate),
    0,
  );
  return cards + fins;
};

export const totalSavingsC = (data: AppData): number => {
  const rate = data.settings.exchangeRate;
  return data.accounts.reduce((s, a) => s + toCordobas(a.balance, a.currency, rate), 0);
};

/** Fechas de corte y pago próximas (próximos 7 días) */
export interface CardAlert {
  card: CreditCard;
  kind: 'CORTE' | 'PAGO';
  day: number;
  date: Date;
  daysAway: number;
}

const nextOccurrence = (day: number): Date => {
  const today = new Date();
  const d = new Date(today.getFullYear(), today.getMonth(), day);
  if (d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    d.setMonth(d.getMonth() + 1);
  }
  return d;
};

export const upcomingCardAlerts = (data: AppData, days = 7): CardAlert[] => {
  const today = new Date();
  const alerts: CardAlert[] = [];
  for (const card of data.cards) {
    for (const kind of ['CORTE', 'PAGO'] as const) {
      const day = kind === 'CORTE' ? card.cutDay : card.paymentDay;
      const date = nextOccurrence(day);
      const daysAway = Math.round((date.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000);
      if (daysAway <= days) {
        alerts.push({ card, kind, day, date, daysAway });
      }
    }
  }
  return alerts.sort((a, b) => a.daysAway - b.daysAway);
};
