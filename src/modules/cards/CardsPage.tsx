import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, CreditCard, CheckCircle2 } from 'lucide-react';
import type { CreditCard as CreditCardType, Currency, Financing } from '@/types';
import { useData } from '@/store/DataContext';
import { Modal } from '@/components/Modal';
import { ProgressBar } from '@/components/ProgressBar';
import { Money } from '@/components/Money';
import { financingComputed } from '@/lib/calculations';
import { formatMoney, toCordobas } from '@/lib/format';

const emptyCard = {
  name: '', bank: '', currency: 'C$' as Currency, limit: '', balance: '',
  cutDay: '20', paymentDay: '5',
};

export const CardsPage: React.FC = () => {
  const { data, addCard, updateCard, deleteCard, addFinancing, updateFinancing, deleteFinancing, payInstallment } = useData();
  const rate = data.settings.exchangeRate;

  const [cardModal, setCardModal] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCardType | null>(null);
  const [cardForm, setCardForm] = useState(emptyCard);

  const [finModal, setFinModal] = useState(false);
  const [editingFin, setEditingFin] = useState<Financing | null>(null);
  const [finCardId, setFinCardId] = useState('');
  const [finForm, setFinForm] = useState({
    concept: '', totalAmount: '', annualRate: '0', termMonths: '12', paidInstallments: '0', currency: 'C$' as Currency,
  });

  const openCardModal = (card?: CreditCardType) => {
    setEditingCard(card ?? null);
    setCardForm(card
      ? { name: card.name, bank: card.bank, currency: card.currency, limit: String(card.limit), balance: String(card.balance), cutDay: String(card.cutDay), paymentDay: String(card.paymentDay) }
      : emptyCard);
    setCardModal(true);
  };

  const openFinModal = (cardId: string, fin?: Financing) => {
    setFinCardId(cardId);
    setEditingFin(fin ?? null);
    setFinForm(fin
      ? {
          concept: fin.concept, totalAmount: String(fin.totalAmount), annualRate: String(fin.annualRate),
          termMonths: String(fin.termMonths), paidInstallments: String(fin.paidInstallments), currency: fin.currency,
        }
      : {
          concept: '', totalAmount: '', annualRate: '0', termMonths: '12', paidInstallments: '0',
          currency: data.cards.find((c) => c.id === cardId)?.currency ?? 'C$',
        });
    setFinModal(true);
  };

  const saveCard = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: cardForm.name.trim() || 'Tarjeta',
      bank: cardForm.bank.trim(),
      currency: cardForm.currency,
      limit: parseFloat(cardForm.limit) || 0,
      balance: parseFloat(cardForm.balance) || 0,
      cutDay: Math.min(Math.max(parseInt(cardForm.cutDay) || 20, 1), 28),
      paymentDay: Math.min(Math.max(parseInt(cardForm.paymentDay) || 5, 1), 28),
    };
    if (editingCard) updateCard(editingCard.id, payload);
    else addCard(payload);
    setCardModal(false);
  };

  const saveFin = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      cardId: finCardId,
      concept: finForm.concept.trim() || 'Financiamiento',
      currency: finForm.currency,
      totalAmount: parseFloat(finForm.totalAmount) || 0,
      annualRate: parseFloat(finForm.annualRate) || 0,
      termMonths: Math.max(parseInt(finForm.termMonths) || 12, 1),
      paidInstallments: Math.max(parseInt(finForm.paidInstallments) || 0, 0),
    };
    if (editingFin) updateFinancing(editingFin.id, payload);
    else addFinancing(payload);
    setFinModal(false);
  };

  const fmt = (amount: number, cur: Currency) => formatMoney(amount, cur);

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => openCardModal()}>
          <Plus size={15} /> Nueva tarjeta
        </button>
      </div>

      {data.cards.length === 0 && (
        <div className="card p-10 text-center text-sm text-slate-400">
          No hay tarjetas registradas. Crea una para empezar a controlar tus deudas.
        </div>
      )}

      {data.cards.map((card) => {
        const fins = data.financings.filter((f) => f.cardId === card.id);
        const available = card.limit - card.balance;
        const usage = card.limit > 0 ? card.balance / card.limit : 0;
        return (
          <div key={card.id} className="card p-5">
            {/* Encabezado tarjeta */}
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 text-white flex items-center justify-center shadow-sm">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{card.name}</h3>
                  <p className="text-xs text-slate-400">
                    {card.bank} · Corte día {card.cutDay} · Pago día {card.paymentDay}
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => openCardModal(card)} aria-label="Editar tarjeta">
                  <Pencil size={14} />
                </button>
                <button
                  className="btn-danger !px-2.5 !py-1.5"
                  onClick={() => { if (confirm(`¿Eliminar ${card.name} y sus financiamientos?`)) deleteCard(card.id); }}
                  aria-label="Eliminar tarjeta"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Saldos */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] text-slate-400 font-medium">Saldo actual</p>
                <p className="text-sm font-bold text-red-500">{fmt(card.balance, card.currency)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] text-slate-400 font-medium">Crédito disponible</p>
                <p className="text-sm font-bold text-emerald-500">{fmt(available, card.currency)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] text-slate-400 font-medium">Límite</p>
                <p className="text-sm font-bold">{fmt(card.limit, card.currency)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <p className="text-[11px] text-slate-400 font-medium">Uso del límite</p>
                <p className={`text-sm font-bold ${usage >= 0.9 ? 'text-red-500' : usage >= 0.6 ? 'text-amber-500' : 'text-emerald-500'}`}>
                  {Math.round(usage * 100)}%
                </p>
                <ProgressBar value={usage} className="mt-1.5" showSemantic />
              </div>
            </div>

            {/* Financiamientos */}
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Financiamientos / Compras en cuotas
              </h4>
              <button className="btn-ghost !text-xs !py-1.5" onClick={() => openFinModal(card.id)}>
                <Plus size={13} /> Agregar
              </button>
            </div>

            {fins.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">Sin financiamientos activos en esta tarjeta.</p>
            ) : (
              <div className="space-y-3">
                {fins.map((f) => {
                  const comp = financingComputed(f);
                  return (
                    <div key={f.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{f.concept}</p>
                          <p className="text-xs text-slate-400">
                            {fmt(f.totalAmount, f.currency)} · Tasa {f.annualRate}% anual · Cuota {fmt(comp.monthlyInstallment, f.currency)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            className="btn-primary !text-xs !py-1.5"
                            disabled={comp.remainingInstallments <= 0}
                            onClick={() => payInstallment(f.id)}
                          >
                            <CheckCircle2 size={13} /> Registrar cuota del mes
                          </button>
                          <button className="btn-ghost !px-2 !py-1.5" onClick={() => openFinModal(card.id, f)} aria-label="Editar">
                            <Pencil size={13} />
                          </button>
                          <button
                            className="btn-danger !px-2 !py-1.5"
                            onClick={() => { if (confirm(`¿Eliminar financiamiento "${f.concept}"?`)) deleteFinancing(f.id); }}
                            aria-label="Eliminar"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs mt-3 mb-1.5">
                        <span className="font-medium">
                          {f.paidInstallments} / {f.termMonths} cuotas pagadas
                        </span>
                        <span className="text-slate-400">
                          Saldo pendiente: <strong className="text-slate-600 dark:text-slate-300">{fmt(comp.remainingBalance, f.currency)}</strong>
                        </span>
                      </div>
                      <ProgressBar value={comp.progress} color="bg-sky-500" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Modal tarjeta */}
      <Modal open={cardModal} title={editingCard ? 'Editar tarjeta' : 'Nueva tarjeta de crédito'} onClose={() => setCardModal(false)}>
        <form onSubmit={saveCard} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Nombre</label>
              <input className="input" placeholder="Ej. Tarjeta Principal" value={cardForm.name} onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Banco / Entidad</label>
              <input className="input" placeholder="Ej. BAC" value={cardForm.bank} onChange={(e) => setCardForm({ ...cardForm, bank: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Moneda</label>
              <select className="input" value={cardForm.currency} onChange={(e) => setCardForm({ ...cardForm, currency: e.target.value as Currency })}>
                <option value="C$">C$</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="label">Límite de crédito</label>
              <input type="number" step="0.01" min="0" className="input" value={cardForm.limit} onChange={(e) => setCardForm({ ...cardForm, limit: e.target.value })} />
            </div>
            <div>
              <label className="label">Saldo actual</label>
              <input type="number" step="0.01" min="0" className="input" value={cardForm.balance} onChange={(e) => setCardForm({ ...cardForm, balance: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Día de corte</label>
              <input type="number" min="1" max="28" className="input" value={cardForm.cutDay} onChange={(e) => setCardForm({ ...cardForm, cutDay: e.target.value })} />
            </div>
            <div>
              <label className="label">Día límite de pago</label>
              <input type="number" min="1" max="28" className="input" value={cardForm.paymentDay} onChange={(e) => setCardForm({ ...cardForm, paymentDay: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" className="btn-ghost flex-1" onClick={() => setCardModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary flex-1">Guardar</button>
          </div>
        </form>
      </Modal>

      {/* Modal financiamiento */}
      <Modal open={finModal} title={editingFin ? 'Editar financiamiento' : 'Nuevo financiamiento'} onClose={() => setFinModal(false)}>
        <form onSubmit={saveFin} className="space-y-4">
          <div>
            <label className="label">Concepto</label>
            <input className="input" placeholder="Ej. Laptop en cuotas" value={finForm.concept} onChange={(e) => setFinForm({ ...finForm, concept: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Monto total</label>
              <input type="number" step="0.01" min="0" className="input" value={finForm.totalAmount} onChange={(e) => setFinForm({ ...finForm, totalAmount: e.target.value })} />
            </div>
            <div>
              <label className="label">Moneda</label>
              <select className="input" value={finForm.currency} onChange={(e) => setFinForm({ ...finForm, currency: e.target.value as Currency })}>
                <option value="C$">C$</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Tasa anual (%)</label>
              <input type="number" step="0.01" min="0" className="input" value={finForm.annualRate} onChange={(e) => setFinForm({ ...finForm, annualRate: e.target.value })} />
            </div>
            <div>
              <label className="label">Plazo (meses)</label>
              <input type="number" min="1" className="input" value={finForm.termMonths} onChange={(e) => setFinForm({ ...finForm, termMonths: e.target.value })} />
            </div>
            <div>
              <label className="label">Cuotas pagadas</label>
              <input type="number" min="0" className="input" value={finForm.paidInstallments} onChange={(e) => setFinForm({ ...finForm, paidInstallments: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" className="btn-ghost flex-1" onClick={() => setFinModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary flex-1">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
