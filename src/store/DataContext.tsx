import React, {
  createContext, useContext, useEffect, useMemo, useState, useCallback,
} from 'react';
import type {
  Account, AppData, BudgetCategory, CreditCard, Financing, Movement, Settings,
} from '@/types';
import { loadAppData, resetAppData, saveAppData } from '@/services/storage';
import { emptyAppData } from '@/services/storage';
import { uid } from '@/lib/format';
import { financingComputed } from '@/lib/calculations';

interface DataContextValue {
  data: AppData;
  rate: number;
  setSettings: (patch: Partial<Settings>) => void;
  addMovement: (m: Omit<Movement, 'id' | 'createdAt'>) => void;
  updateMovement: (id: string, patch: Partial<Movement>) => void;
  deleteMovement: (id: string) => void;
  addCard: (c: Omit<CreditCard, 'id' | 'createdAt'>) => void;
  updateCard: (id: string, patch: Partial<CreditCard>) => void;
  deleteCard: (id: string) => void;
  addFinancing: (f: Omit<Financing, 'id' | 'createdAt'>) => void;
  updateFinancing: (id: string, patch: Partial<Financing>) => void;
  deleteFinancing: (id: string) => void;
  payInstallment: (id: string) => void;
  addAccount: (a: Omit<Account, 'id' | 'createdAt'>) => void;
  updateAccount: (id: string, patch: Partial<Account>) => void;
  deleteAccount: (id: string) => void;
  addCategory: (c: Omit<BudgetCategory, 'id' | 'createdAt'>) => void;
  updateCategory: (id: string, patch: Partial<BudgetCategory>) => void;
  deleteCategory: (id: string) => void;
  resetDemo: () => void;
  clearAll: () => void;
  importData: (d: AppData) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

const nowISO = () => new Date().toISOString();

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => loadAppData());

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
  }, [data.settings.theme]);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  // --- Movimientos: aplican reglas contables sobre saldos ---
  const applyMovement = (d: AppData, m: Movement): AppData => {
    const cards = d.cards.map((c) => ({ ...c }));
    const accounts = d.accounts.map((a) => ({ ...a }));
    const toC = (amount: number, cur: 'C$' | 'USD') =>
      cur === 'USD' ? amount * d.settings.exchangeRate : amount;

    if (m.type === 'GASTO' && m.method.startsWith('card:')) {
      const cid = m.method.slice(5);
      const card = cards.find((c) => c.id === cid);
      if (card) card.balance += toC(m.amount, m.currency);
    }
    if (m.type === 'PAGO_DEUDA') {
      // método: tarjeta específica reduce su saldo; genérico reduce financiamiento más antiguo
      if (m.method.startsWith('card:')) {
        const cid = m.method.slice(5);
        const card = cards.find((c) => c.id === cid);
        if (card) card.balance = Math.max(0, card.balance - toC(m.amount, m.currency));
      } else if (m.method.startsWith('acc:')) {
        const aid = m.method.slice(4);
        const acc = accounts.find((a) => a.id === aid);
        if (acc) acc.balance = Math.max(0, acc.balance - toC(m.amount, m.currency));
      }
    }
    if (m.type === 'TRANSFERENCIA' && m.fromAccountId && m.toAccountId) {
      const from = accounts.find((a) => a.id === m.fromAccountId);
      const to = accounts.find((a) => a.id === m.toAccountId);
      if (from) from.balance -= toC(m.amount, m.currency);
      if (to) to.balance += toC(m.amount, m.currency);
    }
    // Gastos en efectivo/débito mueven la cuenta correspondiente
    if (m.type === 'GASTO' && m.method.startsWith('acc:')) {
      const acc = accounts.find((a) => a.id === m.method.slice(4));
      if (acc) acc.balance -= toC(m.amount, m.currency);
    }
    if ((m.type === 'INGRESO_FIJO' || m.type === 'INGRESO_EXTRA') && m.method.startsWith('acc:')) {
      const acc = accounts.find((a) => a.id === m.method.slice(4));
      if (acc) acc.balance += toC(m.amount, m.currency);
    }
    return { ...d, cards, accounts };
  };

  const revertMovement = (d: AppData, m: Movement): AppData => {
    const negated: Movement = { ...m, amount: -m.amount };
    return applyMovement(d, negated);
  };

  const addMovement: DataContextValue['addMovement'] = useCallback((input) => {
    setData((d) => {
      const m: Movement = { ...input, id: uid(), createdAt: nowISO() };
      return applyMovement({ ...d, movements: [m, ...d.movements] }, m);
    });
  }, []);

  const updateMovement: DataContextValue['updateMovement'] = useCallback((id, patch) => {
    setData((d) => {
      const old = d.movements.find((m) => m.id === id);
      if (!old) return d;
      const updated: Movement = { ...old, ...patch };
      let next = revertMovement({ ...d, movements: d.movements.map((m) => (m.id === id ? updated : m)) }, old);
      next = applyMovement(next, updated);
      return next;
    });
  }, []);

  const deleteMovement: DataContextValue['deleteMovement'] = useCallback((id) => {
    setData((d) => {
      const old = d.movements.find((m) => m.id === id);
      if (!old) return d;
      return revertMovement(
        { ...d, movements: d.movements.filter((m) => m.id !== id) },
        old,
      );
    });
  }, []);

  // --- Tarjetas ---
  const addCard: DataContextValue['addCard'] = useCallback((c) => {
    setData((d) => ({ ...d, cards: [{ ...c, id: uid(), createdAt: nowISO() }, ...d.cards] }));
  }, []);
  const updateCard: DataContextValue['updateCard'] = useCallback((id, patch) => {
    setData((d) => ({ ...d, cards: d.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, []);
  const deleteCard: DataContextValue['deleteCard'] = useCallback((id) => {
    setData((d) => ({
      ...d,
      cards: d.cards.filter((c) => c.id !== id),
      financings: d.financings.filter((f) => f.cardId !== id),
    }));
  }, []);

  // --- Financiamientos ---
  const addFinancing: DataContextValue['addFinancing'] = useCallback((f) => {
    setData((d) => ({ ...d, financings: [{ ...f, id: uid(), createdAt: nowISO() }, ...d.financings] }));
  }, []);
  const updateFinancing: DataContextValue['updateFinancing'] = useCallback((id, patch) => {
    setData((d) => ({ ...d, financings: d.financings.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));
  }, []);
  const deleteFinancing: DataContextValue['deleteFinancing'] = useCallback((id) => {
    setData((d) => ({ ...d, financings: d.financings.filter((f) => f.id !== id) }));
  }, []);

  const payInstallment: DataContextValue['payInstallment'] = useCallback((id) => {
    setData((d) => {
      const f = d.financings.find((x) => x.id === id);
      if (!f) return d;
      const comp = financingComputed(f);
      if (comp.remainingInstallments <= 0) return d;
      const updated = { ...f, paidInstallments: f.paidInstallments + 1 };
      const mv: Movement = {
        id: uid(),
        date: new Date().toISOString().slice(0, 10),
        type: 'PAGO_DEUDA',
        description: `Cuota: ${f.concept}`,
        method: `card:${f.cardId}`,
        currency: f.currency,
        amount: comp.monthlyInstallment,
        tag: 'Fijo',
        createdAt: nowISO(),
      };
      return applyMovement(
        { ...d, financings: d.financings.map((x) => (x.id === id ? updated : x)), movements: [mv, ...d.movements] },
        mv,
      );
    });
  }, []);

  // --- Cuentas ---
  const addAccount: DataContextValue['addAccount'] = useCallback((a) => {
    setData((d) => ({ ...d, accounts: [...d.accounts, { ...a, id: uid(), createdAt: nowISO() }] }));
  }, []);
  const updateAccount: DataContextValue['updateAccount'] = useCallback((id, patch) => {
    setData((d) => ({ ...d, accounts: d.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  }, []);
  const deleteAccount: DataContextValue['deleteAccount'] = useCallback((id) => {
    setData((d) => ({ ...d, accounts: d.accounts.filter((a) => a.id !== id) }));
  }, []);

  // --- Categorías ---
  const addCategory: DataContextValue['addCategory'] = useCallback((c) => {
    setData((d) => ({ ...d, categories: [...d.categories, { ...c, id: uid(), createdAt: nowISO() }] }));
  }, []);
  const updateCategory: DataContextValue['updateCategory'] = useCallback((id, patch) => {
    setData((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, []);
  const deleteCategory: DataContextValue['deleteCategory'] = useCallback((id) => {
    setData((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id) }));
  }, []);

  // --- Respaldo ---
  const resetDemo = useCallback(() => {
    setData(resetAppData());
  }, []);
  const clearAll = useCallback(() => {
    setData(emptyAppData());
  }, []);
  const importData = useCallback((imported: AppData) => {
    setData({ ...seedless(imported), ...{ settings: { ...imported.settings } } });
  }, []);

  const value = useMemo<DataContextValue>(() => ({
    data, rate: data.settings.exchangeRate, setSettings,
    addMovement, updateMovement, deleteMovement,
    addCard, updateCard, deleteCard,
    addFinancing, updateFinancing, deleteFinancing, payInstallment,
    addAccount, updateAccount, deleteAccount,
    addCategory, updateCategory, deleteCategory,
    resetDemo, clearAll, importData,
  }), [data, setSettings, addMovement, updateMovement, deleteMovement,
    addCard, updateCard, deleteCard, addFinancing, updateFinancing, deleteFinancing,
    payInstallment, addAccount, updateAccount, deleteAccount,
    addCategory, updateCategory, deleteCategory, resetDemo, clearAll, importData]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

const seedless = (d: AppData): AppData => d;

// eslint-disable-next-line react-refresh/only-export-components
export const useData = (): DataContextValue => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de DataProvider');
  return ctx;
};
