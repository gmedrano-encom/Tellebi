import React, { useState } from 'react';
import { Plus, Pencil, Trash2, PiggyBank, Banknote, Landmark, Target } from 'lucide-react';
import type { Account, Currency } from '@/types';
import { useData } from '@/store/DataContext';
import { Modal } from '@/components/Modal';
import { ProgressBar } from '@/components/ProgressBar';
import { Money } from '@/components/Money';
import { toCordobas, formatDate } from '@/lib/format';
import { totalSavingsC } from '@/lib/calculations';

const empty = {
  name: '', bank: '', type: 'AHORRO' as Account['type'], currency: 'C$' as Currency,
  balance: '', goalAmount: '', goalDate: '',
};

const TYPE_META: Record<Account['type'], { label: string; icon: React.ElementType; cls: string }> = {
  AHORRO: { label: 'Ahorro', icon: PiggyBank, cls: 'from-emerald-400 to-emerald-600' },
  EFECTIVO: { label: 'Efectivo', icon: Banknote, cls: 'from-amber-400 to-amber-600' },
  DEBITO: { label: 'Débito / Banco', icon: Landmark, cls: 'from-sky-400 to-sky-600' },
};

export const AccountsPage: React.FC = () => {
  const { data, addAccount, updateAccount, deleteAccount } = useData();
  const rate = data.settings.exchangeRate;
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState(empty);

  const total = totalSavingsC(data);

  const openModal = (acc?: Account) => {
    setEditing(acc ?? null);
    setForm(acc
      ? {
          name: acc.name, bank: acc.bank, type: acc.type, currency: acc.currency,
          balance: String(acc.balance), goalAmount: acc.goalAmount?.toString() ?? '',
          goalDate: acc.goalDate ?? '',
        }
      : empty);
    setModalOpen(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim() || 'Cuenta',
      bank: form.bank.trim(),
      type: form.type,
      currency: form.currency,
      balance: parseFloat(form.balance) || 0,
      goalAmount: form.goalAmount ? parseFloat(form.goalAmount) : undefined,
      goalDate: form.goalDate || undefined,
    };
    if (editing) updateAccount(editing.id, payload);
    else addAccount(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Resumen */}
      <div className="card p-5 bg-gradient-to-br from-sky-500 to-sky-600 !border-0 text-white">
        <div className="flex items-center gap-2 mb-1">
          <PiggyBank size={18} />
          <p className="text-sm font-medium opacity-90">Ahorro total acumulado</p>
        </div>
        <p className="text-3xl font-bold"><Money amountC={total} /></p>
        <p className="text-xs opacity-75 mt-1">{data.accounts.length} cuentas · convertido al tipo de cambio configurado</p>
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => openModal()}>
          <Plus size={15} /> Nueva cuenta
        </button>
      </div>

      {data.accounts.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          No hay cuentas registradas. Crea una cuenta de ahorro, efectivo o débito.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {data.accounts.map((a) => {
            const meta = TYPE_META[a.type];
            const goalPct = a.goalAmount && a.goalAmount > 0 ? a.balance / a.goalAmount : null;
            return (
              <div key={a.id} className="card card-hover p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.cls} text-white flex items-center justify-center shadow-sm shrink-0`}>
                      <meta.icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{a.name}</p>
                      <p className="text-xs text-slate-400">{a.bank} · {meta.label}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition" onClick={() => openModal(a)} aria-label="Editar">
                      <Pencil size={13} />
                    </button>
                    <button
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                      onClick={() => { if (confirm(`¿Eliminar la cuenta "${a.name}"?`)) deleteAccount(a.id); }}
                      aria-label="Eliminar"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <p className="text-xl font-bold">{formatMoneySafe(a.balance, a.currency)}</p>
                {a.goalAmount && a.goalAmount > 0 ? (
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] mb-1.5">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Target size={11} /> Meta: {formatMoneySafe(a.goalAmount, a.currency)}
                        {a.goalDate ? ` · ${formatDate(a.goalDate)}` : ''}
                      </span>
                      <span className="font-semibold text-sky-500">{Math.round((goalPct ?? 0) * 100)}%</span>
                    </div>
                    <ProgressBar value={goalPct ?? 0} color="bg-emerald-500" />
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 mt-2">Sin meta de ahorro definida</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Editar cuenta' : 'Nueva cuenta'} onClose={() => setModalOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Nombre</label>
              <input className="input" placeholder="Ej. Cuenta de Ahorro" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Banco / Entidad</label>
              <input className="input" placeholder="Ej. Banco de Finanzas" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Tipo</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Account['type'] })}>
                <option value="AHORRO">Ahorro</option>
                <option value="EFECTIVO">Efectivo</option>
                <option value="DEBITO">Débito / Banco</option>
              </select>
            </div>
            <div>
              <label className="label">Moneda</label>
              <select className="input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as Currency })}>
                <option value="C$">C$</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="label">Saldo actual</label>
              <input type="number" step="0.01" className="input" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Meta de ahorro (opcional)</label>
              <input type="number" step="0.01" min="0" className="input" placeholder="0.00" value={form.goalAmount} onChange={(e) => setForm({ ...form, goalAmount: e.target.value })} />
            </div>
            <div>
              <label className="label">Fecha meta (opcional)</label>
              <input type="date" className="input" value={form.goalDate} onChange={(e) => setForm({ ...form, goalDate: e.target.value })} />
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

const formatMoneySafe = (n: number, cur: Currency) =>
  `${cur === 'USD' ? '$' : 'C$'}${n.toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
