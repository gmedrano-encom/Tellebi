import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Target } from 'lucide-react';
import type { BudgetCategory, Currency } from '@/types';
import { useData } from '@/store/DataContext';
import { Modal } from '@/components/Modal';
import { ProgressBar } from '@/components/ProgressBar';
import { Money } from '@/components/Money';
import { monthStats } from '@/lib/calculations';
import { monthKey, monthLabel, toCordobas } from '@/lib/format';

const PALETTE = ['#0ea5e9', '#f59e0b', '#22c55e', '#ec4899', '#6366f1', '#14b8a6', '#a855f7', '#64748b', '#ef4444', '#84cc16'];

const empty = { name: '', currency: 'C$' as Currency, monthlyLimit: '' };

export const BudgetPage: React.FC = () => {
  const { data, addCategory, updateCategory, deleteCategory } = useData();
  const rate = data.settings.exchangeRate;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetCategory | null>(null);
  const [form, setForm] = useState(empty);

  const currentMonth = monthKey(new Date().toISOString().slice(0, 10));
  const stats = useMemo(() => monthStats(data, currentMonth), [data, currentMonth]);

  const rows = data.categories.map((c) => {
    const limitC = toCordobas(c.monthlyLimit, c.currency, rate);
    const real = stats.byCategory[c.id] ?? 0;
    const pct = limitC > 0 ? (real / limitC) * 100 : 0;
    return { cat: c, limitC, real, pct };
  });

  const totalBudgetC = rows.reduce((s, r) => s + r.limitC, 0);
  const totalRealC = rows.reduce((s, r) => s + r.real, 0);

  // Proyección de ganancias: ingreso fijo + extras esperados vs techo de gastos
  const lastIncomeFixed = stats.incomeFixed;
  const avgExtras = useMemo(() => {
    const keys = new Set(data.movements.map((m) => monthKey(m.date)));
    let sum = 0;
    keys.forEach((k) => { sum += monthStats(data, k).incomeExtra; });
    return keys.size > 0 ? sum / keys.size : 0;
  }, [data]);

  const projectedIncome = lastIncomeFixed + avgExtras;
  const projectedSurplus = projectedIncome - totalBudgetC;

  const openModal = (cat?: BudgetCategory) => {
    setEditing(cat ?? null);
    setForm(cat
      ? { name: cat.name, currency: cat.currency, monthlyLimit: String(cat.monthlyLimit) }
      : empty);
    setModalOpen(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim() || 'Categoría',
      currency: form.currency,
      monthlyLimit: parseFloat(form.monthlyLimit) || 0,
      color: editing?.color ?? PALETTE[data.categories.length % PALETTE.length],
    };
    if (editing) updateCategory(editing.id, payload);
    else addCategory(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Proyección de ganancias */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Target size={16} className="text-sky-500" />
          <h3 className="text-sm font-semibold">Proyección de ganancias del mes</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <p className="text-[11px] text-slate-400 font-medium">Ingreso fijo</p>
            <p className="text-sm font-bold"><Money amountC={lastIncomeFixed} /></p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <p className="text-[11px] text-slate-400 font-medium">Extras promedio</p>
            <p className="text-sm font-bold text-emerald-500"><Money amountC={avgExtras} /></p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <p className="text-[11px] text-slate-400 font-medium">Techo de gastos</p>
            <p className="text-sm font-bold text-red-500"><Money amountC={totalBudgetC} /></p>
          </div>
          <div className={`rounded-xl p-3 ${projectedSurplus >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-red-50 dark:bg-red-950/30'}`}>
            <p className="text-[11px] text-slate-400 font-medium">Excedente proyectado</p>
            <p className={`text-sm font-bold ${projectedSurplus >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
              <Money amountC={projectedSurplus} />
            </p>
          </div>
        </div>
      </div>

      {/* Encabezado presupuesto */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {monthLabel(currentMonth)} · Presupuesto total <strong><Money amountC={totalBudgetC} /></strong> ·
          Gastado <strong><Money amountC={totalRealC} /></strong>
        </p>
        <button className="btn-primary" onClick={() => openModal()}>
          <Plus size={15} /> Nueva categoría
        </button>
      </div>

      {/* Tarjetas Presupuesto vs Real */}
      {rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          No hay categorías presupuestadas. Crea la primera para controlar tus gastos.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {rows.map(({ cat, limitC, real, pct }) => {
            const state = pct < 80
              ? { label: 'En presupuesto', cls: 'text-emerald-600 dark:text-emerald-400' }
              : pct < 100
                ? { label: 'Alerta', cls: 'text-amber-600 dark:text-amber-400' }
                : { label: 'Excedido', cls: 'text-red-500' };
            return (
              <div key={cat.id} className="card card-hover p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{cat.name}</p>
                      <p className="text-[11px] text-slate-400">
                        Límite: {cat.currency === 'USD' ? `$${cat.monthlyLimit.toFixed(2)}` : `C$${cat.monthlyLimit.toLocaleString('es-NI')}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition" onClick={() => openModal(cat)} aria-label="Editar">
                      <Pencil size={13} />
                    </button>
                    <button
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                      onClick={() => { if (confirm(`¿Eliminar la categoría "${cat.name}"?`)) deleteCategory(cat.id); }}
                      aria-label="Eliminar"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Real: <strong className="text-slate-700 dark:text-slate-200"><Money amountC={real} compact /></strong></span>
                  <span className={`font-semibold ${state.cls}`}>{pct.toFixed(0)}% · {state.label}</span>
                </div>
                <ProgressBar value={pct / 100} showSemantic />
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Editar categoría' : 'Nueva categoría'} onClose={() => setModalOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Nombre</label>
            <input className="input" placeholder="Ej. Servicios básicos" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Moneda del límite</label>
              <select className="input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as Currency })}>
                <option value="C$">C$</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="label">Límite mensual</label>
              <input type="number" step="0.01" min="0" className="input" value={form.monthlyLimit} onChange={(e) => setForm({ ...form, monthlyLimit: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" className="btn-ghost flex-1" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-primary flex-1">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
