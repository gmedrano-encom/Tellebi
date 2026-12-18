import React, { useMemo, useState } from 'react';
import { Snowflake, Zap, CalendarCheck, PiggyBank, TrendingDown } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { Money } from '@/components/Money';
import { ProgressBar } from '@/components/ProgressBar';
import { monthStats } from '@/lib/calculations';
import { monthKey, toCordobas, fromCordobas } from '@/lib/format';

type Strategy = 'bola' | 'avalancha';

interface SimDebt {
  id: string;
  label: string;
  rateMonthly: number;
  balanceC: number;
  minPaymentC: number;
}

interface SimRow {
  month: number;
  start: number;
  extra: number;
  interest: number;
  payments: number;
  end: number;
  perDebt: { label: string; end: number }[];
}

interface SimResult {
  rows: SimRow[];
  months: number;
  totalInterest: number;
  debtFreeDate: string;
}

export const ProjectionsPage: React.FC = () => {
  const { data } = useData();
  const rate = data.settings.exchangeRate;
  const [horizon, setHorizon] = useState<12 | 24>(12);
  const [strategy, setStrategy] = useState<Strategy>('bola');
  const [extraInput, setExtraInput] = useState<string>('');
  const currentMonth = monthKey(new Date().toISOString().slice(0, 10));
  const stats = useMemo(() => monthStats(data, currentMonth), [data, currentMonth]);

  // Ingresos fijos + extras esperados (promedio histórico) editables
  const [extraIncome, setExtraIncome] = useState<number | null>(null);
  const [basicExpenses, setBasicExpenses] = useState<number | null>(null);

  const avgExtras = useMemo(() => {
    const keys = new Set(data.movements.map((m) => monthKey(m.date)));
    let sum = 0;
    keys.forEach((k) => { sum += monthStats(data, k).incomeExtra; });
    return keys.size > 0 ? sum / keys.size : 0;
  }, [data]);

  const budgetTotal = data.categories.reduce((s, c) => s + toCordobas(c.monthlyLimit, c.currency, rate), 0);

  const incomeFixedC = stats.incomeFixed;
  const extrasC = extraIncome ?? avgExtras;
  const expensesC = basicExpenses ?? budgetTotal;

  // Deudas: tarjetas + financiamientos (saldos convertidos a C$)
  const debts: SimDebt[] = useMemo(() => {
    const list: SimDebt[] = [];
    for (const c of data.cards) {
      const bal = toCordobas(c.balance, c.currency, rate);
      if (bal > 0.5) {
        // cuota mínima estimada: 5% del saldo o 2% + interés
        const min = bal * 0.05;
        list.push({
          id: `card-${c.id}`, label: `${c.name} (saldo)`,
          rateMonthly: 0.02, balanceC: bal, minPaymentC: min,
        });
      }
    }
    for (const f of data.financings) {
      const remaining = Math.max(f.termMonths - f.paidInstallments, 0);
      if (remaining <= 0) continue;
      const monthly = f.currency === 'USD' ? f.totalAmount / f.termMonths * rate : f.totalAmount / f.termMonths;
      const bal = monthly * remaining;
      const rateM = f.annualRate / 100 / 12;
      const min = f.annualRate > 0
        ? (monthly * (rateM)) / (1 - Math.pow(1 + rateM, -remaining)) * (f.currency === 'USD' ? rate : 1)
        : monthly;
      list.push({
        id: `fin-${f.id}`, label: `${f.concept} (${remaining} cuotas)`,
        rateMonthly: rateM, balanceC: bal, minPaymentC: min,
      });
    }
    return list;
  }, [data.cards, data.financings, rate]);

  // Presupuesto de cuotas fijas de financiamientos del usuario: se asumen obligatorias
  const mandatoryC = debts.reduce((s, d) => s + d.minPaymentC, 0);

  // Excedente disponible para abono extra
  const surplus = incomeFixedC + extrasC - expensesC - mandatoryC;
  const extraPay = extraInput === '' ? Math.max(surplus, 0) : Math.max(parseFloat(extraInput) || 0, 0);

  const simulate = (strategy: Strategy): SimResult => {
    const list = debts.map((d) => ({ ...d }));
    const order = [...list].sort((a, b) =>
      strategy === 'bola' ? a.balanceC - b.balanceC : b.rateMonthly - a.rateMonthly);
    const rows: SimRow[] = [];
    const startDate = new Date();
    let totalInterest = 0;
    let month = 0;
    const budget = incomeFixedC + extrasC - expensesC; // presupuesto mensual total para deuda

    while (list.some((d) => d.balanceC > 0.5) && month < horizon) {
      month++;
      const start = list.reduce((s, d) => s + d.balanceC, 0);
      const perDebt: { label: string; end: number }[] = [];
      let interestMonth = 0;
      let pool = budget; // presupuesto total mensual para deudas

      // pagar mínimos/intereses en orden
      for (const d of order) {
        if (d.balanceC <= 0.5) { perDebt.push({ label: d.label, end: 0 }); continue; }
        const interest = d.balanceC * d.rateMonthly;
        interestMonth += interest;
        let pay = Math.min(d.minPaymentC + (extraPay > 0 && d === order.find((x) => x.balanceC > 0.5) ? extraPay : 0), pool, d.balanceC + interest);
        // el abono extra va a la primera deuda viva según estrategia
        pay = Math.min(Math.max(d.minPaymentC, 0) + (d === order.find((x) => x.balanceC > 0.5) ? extraPay : 0), pool, d.balanceC + interest);
        d.balanceC = Math.max(0, d.balanceC + interest - pay);
        pool -= pay;
        perDebt.push({ label: d.label, end: d.balanceC });
      }
      totalInterest += interestMonth;
      const end = list.reduce((s, d) => s + d.balanceC, 0);
      rows.push({
        month, start, extra: extraPay, interest: interestMonth,
        payments: start + interestMonth - end, end, perDebt,
      });
      if (end <= 0.5) break;
    }

    const debtFree = new Date(startDate.getFullYear(), startDate.getMonth() + month, 1);
    return {
      rows,
      months: month,
      totalInterest,
      debtFreeDate: debtFree.toLocaleDateString('es-NI', { month: 'long', year: 'numeric' }),
    };
  };

  const result = useMemo(() => simulate(strategy), [strategy, debts, extraPay, incomeFixedC, extrasC, expensesC, horizon]);

  const otherStrategy: Strategy = strategy === 'bola' ? 'avalancha' : 'bola';
  const otherResult = useMemo(() => simulate(otherStrategy), [strategy, debts, extraPay, incomeFixedC, extrasC, expensesC, horizon]);
  const interestSaved = Math.max(0, otherResult.totalInterest - result.totalInterest);

  return (
    <div className="space-y-4">
      {/* Controles */}
      <div className="card p-5 space-y-5">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div>
            <label className="label">Ingreso fijo mensual</label>
            <div className="text-sm font-semibold py-2"><Money amountC={incomeFixedC} /></div>
            <p className="text-[11px] text-slate-400">Basado en tus ingresos registrados</p>
          </div>
          <div>
            <label className="label">Ingresos extras proyectados (C$)</label>
            <input
              type="number" min="0" className="input"
              value={extrasC ? Math.round(extrasC) : ''}
              placeholder="0"
              onChange={(e) => setExtraIncome(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="label">Gastos básicos presupuestados (C$)</label>
            <input
              type="number" min="0" className="input"
              value={Math.round(expensesC)}
              onChange={(e) => setBasicExpenses(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="label">Cuotas fijas obligatorias</label>
            <div className="text-sm font-semibold py-2"><Money amountC={mandatoryC} /></div>
            <p className="text-[11px] text-slate-400">Mínimos de tarjetas y financiamientos</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="label">
              Abono extra a deuda (C$) — Excedente: {Math.round(surplus).toLocaleString('es-NI')} C$
            </label>
            <input
              type="range" min={0} max={Math.max(Math.round(surplus), 1000)} step={50}
              value={extraPay} className="w-full accent-sky-500"
              onChange={(e) => setExtraInput(e.target.value)}
            />
            <input
              type="number" min="0" className="input mt-2"
              value={extraInput === '' ? Math.round(extraPay) : extraInput}
              onChange={(e) => setExtraInput(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Horizonte</label>
            <div className="flex gap-2">
              {[12, 24].map((h) => (
                <button
                  key={h} className={`btn flex-1 ${horizon === h ? 'bg-sky-500 text-white' : 'btn-ghost'}`}
                  onClick={() => setHorizon(h as 12 | 24)}
                >
                  {h} meses
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Estrategia</label>
            <div className="flex gap-2">
              <button
                className={`btn flex-1 ${strategy === 'bola' ? 'bg-sky-500 text-white' : 'btn-ghost'}`}
                onClick={() => setStrategy('bola')}
              >
                <Snowflake size={14} /> Bola de Nieve
              </button>
              <button
                className={`btn flex-1 ${strategy === 'avalancha' ? 'bg-sky-500 text-white' : 'btn-ghost'}`}
                onClick={() => setStrategy('avalancha')}
              >
                <Zap size={14} /> Avalancha
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Resultados */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <CalendarCheck size={15} className="text-emerald-500" />
            <p className="text-xs text-slate-400 font-medium">Libertad de deudas</p>
          </div>
          <p className="text-sm font-bold text-emerald-500 capitalize">
            {result.months > 0 ? result.debtFreeDate : 'Sin deudas'}
          </p>
          <p className="text-[11px] text-slate-400">{result.months > 0 ? `en ${result.months} meses` : ''}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <PiggyBank size={15} className="text-sky-500" />
            <p className="text-xs text-slate-400 font-medium">Intereses ahorrados vs. {otherStrategy === 'bola' ? 'Bola de Nieve' : 'Avalancha'}</p>
          </div>
          <p className="text-sm font-bold text-sky-500"><Money amountC={interestSaved} /></p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown size={15} className="text-amber-500" />
            <p className="text-xs text-slate-400 font-medium">Intereses totales a pagar</p>
          </div>
          <p className="text-sm font-bold text-amber-500"><Money amountC={result.totalInterest} /></p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-1">
            <Zap size={15} className="text-red-500" />
            <p className="text-xs text-slate-400 font-medium">Abono extra mensual</p>
          </div>
          <p className="text-sm font-bold"><Money amountC={extraPay} /></p>
        </div>
      </div>

      {/* Tabla mes a mes */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold">Plan de pagos mes a mes ({strategy === 'bola' ? 'Bola de Nieve' : 'Avalancha'})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3 font-medium">Mes</th>
                <th className="px-4 py-3 font-medium text-right">Saldo inicial</th>
                <th className="px-4 py-3 font-medium text-right">Intereses</th>
                <th className="px-4 py-3 font-medium text-right">Abono extra</th>
                <th className="px-4 py-3 font-medium text-right">Saldo final</th>
                <th className="px-4 py-3 font-medium">Progreso</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => {
                const initialDebt = result.rows[0]?.start ?? 0;
                return (
                  <tr key={r.month} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="px-4 py-2.5 font-medium">Mes {r.month}</td>
                    <td className="px-4 py-2.5 text-right"><Money amountC={r.start} compact /></td>
                    <td className="px-4 py-2.5 text-right text-amber-500"><Money amountC={r.interest} compact /></td>
                    <td className="px-4 py-2.5 text-right text-sky-500"><Money amountC={r.extra} compact /></td>
                    <td className="px-4 py-2.5 text-right font-semibold"><Money amountC={r.end} compact /></td>
                    <td className="px-4 py-2.5 w-40">
                      <ProgressBar value={initialDebt > 0 ? 1 - r.end / initialDebt : 1} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {result.rows.length === 0 && (
          <div className="py-10 text-center text-sm text-slate-400">
            No hay deudas activas para simular. ¡Felicidades!
          </div>
        )}
      </div>

      {/* Desglose por deuda en la última fila */}
      {result.rows.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-3">Saldos por deuda al final del plan</h3>
          <div className="space-y-2">
            {result.rows[result.rows.length - 1].perDebt.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">{p.label}</span>
                <span className={`font-semibold ${p.end <= 0.5 ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {p.end <= 0.5 ? 'Pagada' : <Money amountC={p.end} compact />}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
