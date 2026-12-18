import React, { useMemo, useState } from 'react';
import { Plus, Search, Download, Pencil } from 'lucide-react';
import type { Movement } from '@/types';
import { useData } from '@/store/DataContext';
import { Money } from '@/components/Money';
import { MovementModal } from './MovementModal';
import { formatDate, monthKey, monthLabel, toCordobas } from '@/lib/format';

const TYPE_LABEL: Record<Movement['type'], string> = {
  INGRESO_FIJO: 'Ingreso Fijo',
  INGRESO_EXTRA: 'Ingreso Extra',
  GASTO: 'Gasto',
  PAGO_DEUDA: 'Pago de Deuda',
  TRANSFERENCIA: 'Transferencia',
};

const typeStyle = (t: Movement['type']) =>
  t.startsWith('INGRESO')
    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
    : t === 'GASTO'
      ? 'bg-red-50 text-red-500 dark:bg-red-950/50 dark:text-red-400'
      : t === 'PAGO_DEUDA'
        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
        : 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400';

export const MovementsPage: React.FC = () => {
  const { data } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Movement | null>(null);
  const [month, setMonth] = useState(monthKey(new Date().toISOString().slice(0, 10)));
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [currency, setCurrency] = useState('');
  const [method, setMethod] = useState('');
  const [search, setSearch] = useState('');

  const monthOptions = useMemo(() => {
    const keys = new Set(data.movements.map((m) => monthKey(m.date)));
    keys.add(monthKey(new Date().toISOString().slice(0, 10)));
    return Array.from(keys).sort().reverse();
  }, [data.movements]);

  const filtered = useMemo(() => {
    return data.movements
      .filter((m) => (month ? monthKey(m.date) === month : true))
      .filter((m) => (type ? m.type === type : true))
      .filter((m) => (category ? m.categoryId === category : true))
      .filter((m) => (currency ? m.currency === currency : true))
      .filter((m) => {
        if (!method) return true;
        if (method === 'Efectivo' || method === 'Débito') return m.method === method;
        return m.method === method;
      })
      .filter((m) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return m.description.toLowerCase().includes(q)
          || TYPE_LABEL[m.type].toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [data.movements, month, type, category, currency, method, search]);

  const totals = useMemo(() => {
    const rate = data.settings.exchangeRate;
    let ing = 0, gas = 0, pag = 0, trans = 0;
    for (const m of filtered) {
      const c = toCordobas(m.amount, m.currency, rate);
      if (m.type.startsWith('INGRESO')) ing += c;
      else if (m.type === 'GASTO') gas += c;
      else if (m.type === 'PAGO_DEUDA') pag += c;
      else if (m.type === 'TRANSFERENCIA') trans += c;
    }
    return { ing, gas, pag, trans };
  }, [filtered, data.settings.exchangeRate]);

  const methodLabel = (m: Movement): string => {
    if (m.method.startsWith('card:')) {
      const card = data.cards.find((c) => c.id === m.method.slice(5));
      return card ? card.name : 'Tarjeta';
    }
    if (m.method.startsWith('acc:')) {
      const acc = data.accounts.find((a) => a.id === m.method.slice(4));
      return acc ? acc.name : 'Cuenta';
    }
    return m.method;
  };

  const exportCsv = () => {
    const rows = [
      ['Fecha', 'Tipo', 'Categoria', 'Descripcion', 'Metodo', 'Moneda', 'Monto', 'Etiqueta'],
      ...filtered.map((m) => [
        m.date,
        TYPE_LABEL[m.type],
        data.categories.find((c) => c.id === m.categoryId)?.name ?? '',
        m.description.replace(/"/g, '""'),
        methodLabel(m),
        m.currency,
        m.amount.toFixed(2),
        m.tag,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `movimientos-${month || 'todo'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openEdit = (m: Movement) => {
    setEditing(m);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Resumen rápido */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium">Ingresos</p>
          <p className="text-sm font-bold text-emerald-500 mt-0.5"><Money amountC={totals.ing} /></p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium">Gastos</p>
          <p className="text-sm font-bold text-red-500 mt-0.5"><Money amountC={totals.gas} /></p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium">Pagos de deuda</p>
          <p className="text-sm font-bold text-amber-500 mt-0.5"><Money amountC={totals.pag} /></p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-400 font-medium">Transferencias</p>
          <p className="text-sm font-bold text-sky-500 mt-0.5"><Money amountC={totals.trans} /></p>
        </div>
      </div>

      {/* Filtros */}
      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
          <select className="input" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Todos los meses</option>
            {monthOptions.map((k) => <option key={k} value={k}>{monthLabel(k)}</option>)}
          </select>
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Todos los tipos</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas las categorías</option>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="">Ambas monedas</option>
            <option value="C$">C$</option>
            <option value="USD">USD</option>
          </select>
          <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">Todos los métodos</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Débito">Débito</option>
            {data.cards.map((c) => <option key={c.id} value={`card:${c.id}`}>{c.name}</option>)}
            {data.accounts.map((a) => <option key={a.id} value={`acc:${a.id}`}>{a.name}</option>)}
          </select>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-8" placeholder="Buscar…"
              value={search} onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          <button className="btn-ghost" onClick={exportCsv}>
            <Download size={15} /> Exportar CSV
          </button>
          <button
            className="btn-primary"
            onClick={() => { setEditing(null); setModalOpen(true); }}
          >
            <Plus size={15} /> Registrar movimiento
          </button>
        </div>
      </div>

      {/* Tabla / lista */}
      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Descripción</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Método</th>
                <th className="px-4 py-3 font-medium text-right">Monto</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} className="border-b border-slate-100 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">{formatDate(m.date)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`badge ${typeStyle(m.type)}`}>{TYPE_LABEL[m.type]}</span>
                  </td>
                  <td className="px-4 py-2.5 max-w-52 truncate">{m.description}</td>
                  <td className="px-4 py-2.5 text-slate-500 text-xs">
                    {data.categories.find((c) => c.id === m.categoryId)?.name ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 text-xs">{methodLabel(m)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                    <Money amountC={toCordobas(m.amount, m.currency, data.settings.exchangeRate)} />
                    {m.currency === 'USD' && (
                      <span className="ml-1 text-[10px] text-slate-400">orig. ${m.amount.toFixed(2)}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => openEdit(m)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition"
                      aria-label="Editar"
                    >
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Lista móvil */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/60">
          {filtered.map((m) => (
            <button
              key={m.id} onClick={() => openEdit(m)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{m.description}</p>
                <p className="text-xs text-slate-400">
                  {formatDate(m.date)} · {TYPE_LABEL[m.type]} · {methodLabel(m)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold ${m.type.startsWith('INGRESO') ? 'text-emerald-500' : ''}`}>
                  <Money amountC={toCordobas(m.amount, m.currency, data.settings.exchangeRate)} compact />
                </p>
                <span className={`badge ${typeStyle(m.type)}`}>{TYPE_LABEL[m.type]}</span>
              </div>
            </button>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-400">
            No hay movimientos que coincidan con los filtros.
          </div>
        )}
      </div>

      <MovementModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        editing={editing}
      />
    </div>
  );
};
