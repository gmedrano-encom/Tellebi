import React, { useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Wallet, CreditCard, PiggyBank, Percent,
  AlertCircle, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line, Legend,
} from 'recharts';
import { useData } from '@/store/DataContext';
import { Money } from '@/components/Money';
import { ProgressBar } from '@/components/ProgressBar';
import { monthStats, totalDebtC, totalSavingsC, upcomingCardAlerts } from '@/lib/calculations';
import { formatDate, monthKey, monthLabel } from '@/lib/format';
import type { PageId } from '@/components/Layout';
import { PageProps } from '@/modules/PageProps';

interface Props extends PageProps {
  onNavigate: (page: PageId) => void;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value?.toLocaleString('es-NI', { maximumFractionDigits: 0 })} C$
        </p>
      ))}
    </div>
  );
};

export const DashboardPage: React.FC<Props> = ({ onNavigate }) => {
  const { data } = useData();
  const rate = data.settings.exchangeRate;
  const currentMonth = monthKey(new Date().toISOString().slice(0, 10));
  const stats = useMemo(() => monthStats(data, currentMonth), [data, currentMonth]);
  const debt = useMemo(() => totalDebtC(data), [data]);
  const savings = useMemo(() => totalSavingsC(data), [data]);
  const alerts = useMemo(() => upcomingCardAlerts(data), [data]);

  // Presupuesto vs Real por categoría
  const budgetChart = useMemo(() =>
    data.categories.map((c) => {
      const limitC = c.currency === 'USD' ? c.monthlyLimit * rate : c.monthlyLimit;
      const real = stats.byCategory[c.id] ?? 0;
      return {
        name: c.name.length > 14 ? c.name.slice(0, 13) + '…' : c.name,
        Presupuesto: Math.round(limitC),
        Real: Math.round(real),
      };
    }), [data.categories, stats.byCategory, rate]);

  // Proyección de reducción de deuda a 12 meses (cuotas mensuales actuales)
  const debtProjection = useMemo(() => {
    let balance = debt;
    const monthlyPayments = data.financings.reduce((s, f) => {
      const r = f.annualRate > 0
        ? (f.totalAmount * (f.annualRate / 100 / 12)) / (1 - Math.pow(1 + f.annualRate / 100 / 12, -f.termMonths))
        : f.totalAmount / f.termMonths;
      return s + (f.currency === 'USD' ? r * rate : r);
    }, 0);
    const out = [{ mes: 'Hoy', Deuda: Math.round(balance) }];
    for (let i = 1; i <= 12; i++) {
      balance = Math.max(0, balance - monthlyPayments);
      out.push({ mes: `M${i}`, Deuda: Math.round(balance) });
    }
    return out;
  }, [debt, data.financings, rate]);

  const savingsGoals = data.accounts.filter((a) => a.goalAmount && a.goalAmount > 0);
  const positive = stats.netFlow >= 0;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <KpiCard
          icon={ArrowUpRight} label="Ingresos del mes"
          value={<Money amountC={stats.incomeTotal} />}
          sub={`Fijos ${Math.round((stats.incomeFixed / (stats.incomeTotal || 1)) * 100)}% · Extras ${Math.round((stats.incomeExtra / (stats.incomeTotal || 1)) * 100)}%`}
          tone="text-emerald-500"
        />
        <KpiCard
          icon={ArrowDownRight} label="Gastos y cuotas"
          value={<Money amountC={stats.expenses + stats.debtPayments} />}
          sub={`Consumo ${Math.round(stats.expenses)} C$ · Deuda ${Math.round(stats.debtPayments)} C$`}
          tone="text-red-500"
        />
        <KpiCard
          icon={positive ? TrendingUp : TrendingDown} label="Flujo neto"
          value={<Money amountC={stats.netFlow} />}
          sub={positive ? 'Excedente disponible' : 'Estás gastando más de lo que ingresas'}
          tone={positive ? 'text-emerald-500' : 'text-red-500'}
          highlight={positive ? 'emerald' : 'red'}
        />
        <KpiCard
          icon={CreditCard} label="Deuda total pendiente"
          value={<Money amountC={debt} />}
          sub={`${data.cards.length} tarjetas · ${data.financings.length} financiamientos`}
          tone="text-amber-500"
        />
        <KpiCard
          icon={Percent} label="Tasa de ahorro"
          value={`${stats.savingsRate.toFixed(1)}%`}
          sub={`Ahorro acumulado: ${Math.round(savings).toLocaleString('es-NI')} C$`}
          tone="text-sky-500"
        />
      </div>

      {/* Alertas de tarjetas */}
      {alerts.length > 0 && (
        <div className="card p-4 border-amber-300/60 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle size={16} className="text-amber-500" />
            <h3 className="text-sm font-semibold">Próximas fechas de corte y pago (7 días)</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {alerts.map((a, i) => (
              <span key={i} className="badge bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                {a.card.name} · {a.kind === 'CORTE' ? 'Corte' : 'Límite de pago'}:{' '}
                {formatDate(a.date.toISOString().slice(0, 10))}
                {a.daysAway === 0 ? ' (hoy)' : a.daysAway === 1 ? ' (mañana)' : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">Presupuesto vs. Gasto real</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetChart} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Presupuesto" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Real" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">Proyección de reducción de deuda (12 meses)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={debtProjection} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="Deuda" stroke="#0ea5e9" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Ahorro + metas */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <PiggyBank size={16} className="text-sky-500" /> Ahorro y metas
          </h3>
          <button onClick={() => onNavigate('cuentas')} className="text-xs text-sky-500 hover:underline font-medium">
            Ver cuentas
          </button>
        </div>
        <div className="flex items-baseline gap-2 mb-4">
          <p className="text-2xl font-bold"><Money amountC={savings} /></p>
          <p className="text-xs text-slate-400">Ahorro total acumulado</p>
        </div>
        {savingsGoals.length === 0 ? (
          <p className="text-xs text-slate-400">
            Define una meta de ahorro en una cuenta para ver su progreso aquí.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {savingsGoals.map((a) => {
              const goalC = a.currency === 'USD' ? (a.goalAmount ?? 0) * rate : (a.goalAmount ?? 0);
              return (
                <div key={a.id}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium">{a.name}</span>
                    <span className="text-slate-400">
                      {Math.round((a.balance / (a.goalAmount || 1)) * 100)}%
                    </span>
                  </div>
                  <ProgressBar value={a.balance / (a.goalAmount || 1)} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const KpiCard: React.FC<{
  icon: React.ElementType; label: string; value: React.ReactNode;
  sub?: string; tone: string; highlight?: 'emerald' | 'red';
}> = ({ icon: Icon, label, value, sub, tone, highlight }) => (
  <div className={`card card-hover p-4 ${highlight === 'emerald' ? 'ring-1 ring-emerald-300/60 dark:ring-emerald-800/60' : highlight === 'red' ? 'ring-1 ring-red-300/60 dark:ring-red-800/60' : ''}`}>
    <div className="flex items-center justify-between mb-2">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <Icon size={15} className={tone} />
    </div>
    <p className={`text-lg font-bold leading-tight ${tone}`}>{value}</p>
    {sub && <p className="text-[11px] text-slate-400 mt-1 leading-snug">{sub}</p>}
  </div>
);
