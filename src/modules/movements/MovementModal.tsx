import React, { useEffect, useState } from 'react';
import type { Currency, Movement, MovementType } from '@/types';
import { Modal } from '@/components/Modal';
import { useData } from '@/store/DataContext';
import { todayISO } from '@/lib/format';

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: Movement | null;
}

const TYPE_OPTIONS: { id: MovementType; label: string }[] = [
  { id: 'GASTO', label: 'Gasto' },
  { id: 'INGRESO_FIJO', label: 'Ingreso Fijo' },
  { id: 'INGRESO_EXTRA', label: 'Ingreso Extra' },
  { id: 'PAGO_DEUDA', label: 'Pago de Deuda' },
  { id: 'TRANSFERENCIA', label: 'Transferencia' },
];

const initial = (editing?: Movement | null) => ({
  date: editing?.date ?? todayISO(),
  type: (editing?.type ?? 'GASTO') as MovementType,
  categoryId: editing?.categoryId ?? '',
  description: editing?.description ?? '',
  method: editing?.method ?? 'Efectivo',
  currency: (editing?.currency ?? 'C$') as Currency,
  amount: editing?.amount?.toString() ?? '',
  tag: (editing?.tag ?? 'Variable') as 'Fijo' | 'Variable',
  fromAccountId: editing?.fromAccountId ?? '',
  toAccountId: editing?.toAccountId ?? '',
});

export const MovementModal: React.FC<Props> = ({ open, onClose, editing }) => {
  const { data, addMovement, updateMovement, deleteMovement } = useData();
  const [form, setForm] = useState(initial(editing));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(initial(editing));
      setError('');
    }
  }, [open, editing]);

  const isTransfer = form.type === 'TRANSFERENCIA';
  const showCategory = form.type === 'GASTO';
  const showTag = form.type === 'GASTO' || form.type === 'INGRESO_FIJO' || form.type === 'INGRESO_EXTRA';

  const methodOptions = () => {
    const opts = [{ v: 'Efectivo', l: 'Efectivo' }, { v: 'Débito', l: 'Débito' }];
    data.cards.forEach((c) => opts.push({ v: `card:${c.id}`, l: `${c.name} (${c.bank})` }));
    data.accounts.forEach((a) => opts.push({ v: `acc:${a.id}`, l: `${a.name} — ${a.bank}` }));
    return opts;
  };

  const set = <K extends keyof ReturnType<typeof initial>>(k: K, v: ReturnType<typeof initial>[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.amount || isNaN(amount) || amount <= 0) {
      setError('Ingresa un monto válido mayor a cero.');
      return;
    }
    if (isTransfer && (!form.fromAccountId || !form.toAccountId)) {
      setError('Selecciona cuenta origen y destino.');
      return;
    }
    if (isTransfer && form.fromAccountId === form.toAccountId) {
      setError('La cuenta origen y destino deben ser distintas.');
      return;
    }
    const payload = {
      date: form.date,
      type: form.type,
      categoryId: showCategory ? (form.categoryId || undefined) : undefined,
      description: form.description || TYPE_OPTIONS.find((t) => t.id === form.type)!.label,
      method: isTransfer ? 'Efectivo' : form.method,
      currency: form.currency,
      amount,
      tag: form.tag,
      fromAccountId: isTransfer ? form.fromAccountId : undefined,
      toAccountId: isTransfer ? form.toAccountId : undefined,
    };
    if (editing) updateMovement(editing.id, payload);
    else addMovement(payload);
    onClose();
  };

  return (
    <Modal open={open} title={editing ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Tipo</label>
            <select className="input" value={form.type} onChange={(e) => set('type', e.target.value as MovementType)}>
              {TYPE_OPTIONS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Fecha</label>
            <input type="date" className="input" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
        </div>

        {isTransfer ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Cuenta origen</label>
              <select className="input" value={form.fromAccountId} onChange={(e) => set('fromAccountId', e.target.value)}>
                <option value="">Seleccionar…</option>
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} — {a.bank}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Cuenta destino</label>
              <select className="input" value={form.toAccountId} onChange={(e) => set('toAccountId', e.target.value)}>
                <option value="">Seleccionar…</option>
                {data.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} — {a.bank}</option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {showCategory && (
              <div>
                <label className="label">Categoría</label>
                <select className="input" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                  <option value="">Sin categoría</option>
                  {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="label">Cuenta / Método de pago</label>
              <select className="input" value={form.method} onChange={(e) => set('method', e.target.value)}>
                {methodOptions().map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>
          </div>
        )}

        <div>
          <label className="label">Descripción / Subcategoría</label>
          <input
            className="input" placeholder="Ej. Compra semanal de supermercado"
            value={form.description} onChange={(e) => set('description', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Moneda</label>
            <select className="input" value={form.currency} onChange={(e) => set('currency', e.target.value as Currency)}>
              <option value="C$">C$ (Córdobas)</option>
              <option value="USD">USD (Dólares)</option>
            </select>
          </div>
          <div>
            <label className="label">Monto original</label>
            <input
              type="number" step="0.01" min="0" className="input" placeholder="0.00"
              value={form.amount} onChange={(e) => set('amount', e.target.value)}
            />
          </div>
          {showTag && (
            <div>
              <label className="label">Etiqueta</label>
              <select className="input" value={form.tag} onChange={(e) => set('tag', e.target.value as 'Fijo' | 'Variable')}>
                <option value="Variable">Variable</option>
                <option value="Fijo">Fijo</option>
              </select>
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-500 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex gap-2 pt-1">
          {editing && (
            <button
              type="button" className="btn-danger flex-1"
              onClick={() => { deleteMovement(editing.id); onClose(); }}
            >
              Eliminar
            </button>
          )}
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary flex-1">
            {editing ? 'Guardar cambios' : 'Registrar'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
