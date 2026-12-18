import type {
  Account, AppData, BudgetCategory, CreditCard, Financing, Movement,
} from '@/types';

const now = new Date().toISOString().slice(0, 19);
const y = new Date().getFullYear();
const m = new Date().getMonth() + 1;
const mm = String(m).padStart(2, '0');
const thisMonth = (day: number) =>
  `${y}-${mm}-${String(day).padStart(2, '0')}`;
const prevMonth = (day: number) => {
  const d = new Date(y, m - 2, day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

export const seedData = (): AppData => {
  const categories: BudgetCategory[] = [
    { id: 'cat-serv', name: 'Servicios básicos', currency: 'C$', monthlyLimit: 3500, color: '#0ea5e9', createdAt: now },
    { id: 'cat-comb', name: 'Combustible y transporte', currency: 'C$', monthlyLimit: 500, color: '#f59e0b', createdAt: now },
    { id: 'cat-super', name: 'Supermercado y comida en casa', currency: 'C$', monthlyLimit: 6000, color: '#22c55e', createdAt: now },
    { id: 'cat-alm', name: 'Almuerzos y comidas fuera', currency: 'C$', monthlyLimit: 4000, color: '#ec4899', createdAt: now },
    { id: 'cat-cuotas', name: 'Cuotas fijas de financiamientos', currency: 'C$', monthlyLimit: 5500, color: '#6366f1', createdAt: now },
    { id: 'cat-consumo', name: 'Consumo corriente en tarjeta', currency: 'C$', monthlyLimit: 2500, color: '#14b8a6', createdAt: now },
    { id: 'cat-subs', name: 'Suscripciones y entretenimiento', currency: 'C$', monthlyLimit: 1500, color: '#a855f7', createdAt: now },
    { id: 'cat-varios', name: 'Gastos varios / imprevistos', currency: 'C$', monthlyLimit: 2000, color: '#64748b', createdAt: now },
  ];

  const cards: CreditCard[] = [
    { id: 'card-1', name: 'Tarjeta Principal', bank: 'BAC', currency: 'C$', limit: 60000, balance: 23400, cutDay: 20, paymentDay: 5, createdAt: now },
    { id: 'card-2', name: 'Tarjeta Secundaria', bank: 'Banco Lafise', currency: 'USD', limit: 1200, balance: 385.5, cutDay: 25, paymentDay: 10, createdAt: now },
  ];

  const financings: Financing[] = [
    { id: 'fin-1', cardId: 'card-1', concept: 'Laptop en cuotas', currency: 'C$', totalAmount: 28000, annualRate: 28, termMonths: 12, paidInstallments: 4, createdAt: now },
    { id: 'fin-2', cardId: 'card-2', concept: 'Celular en cuotas', currency: 'USD', totalAmount: 480, annualRate: 24, termMonths: 12, paidInstallments: 3, createdAt: now },
  ];

  const accounts: Account[] = [
    { id: 'acc-ahorro', name: 'Cuenta de Ahorro', bank: 'Banco de Finanzas', type: 'AHORRO', currency: 'C$', balance: 0, createdAt: now },
    { id: 'acc-efectivo', name: 'Efectivo', bank: 'Bolsillo', type: 'EFECTIVO', currency: 'C$', balance: 3500, createdAt: now },
    { id: 'acc-debito', name: 'Cuenta Nómina', bank: 'BAC', type: 'DEBITO', currency: 'C$', balance: 18500, createdAt: now },
  ];

  const movements: Movement[] = [
    // Ingresos del mes actual
    { id: 'mv-1', date: thisMonth(1), type: 'INGRESO_FIJO', description: 'Salario mensual', method: 'acc-debito', currency: 'C$', amount: 31550, tag: 'Fijo', createdAt: now },
    { id: 'mv-2', date: thisMonth(8), type: 'INGRESO_EXTRA', description: 'Trabajo freelance', method: 'Efectivo', currency: 'C$', amount: 4200, tag: 'Variable', createdAt: now },
    // Mes anterior
    { id: 'mv-3', date: prevMonth(1), type: 'INGRESO_FIJO', description: 'Salario mensual', method: 'acc-debito', currency: 'C$', amount: 31550, tag: 'Fijo', createdAt: now },
    { id: 'mv-4', date: prevMonth(3), type: 'GASTO', categoryId: 'cat-serv', description: 'Internet y celular', method: 'Débito', currency: 'C$', amount: 1840, tag: 'Fijo', createdAt: now },
    { id: 'mv-5', date: prevMonth(5), type: 'GASTO', categoryId: 'cat-serv', description: 'Luz y agua', method: 'Débito', currency: 'C$', amount: 1210, tag: 'Variable', createdAt: now },
    { id: 'mv-6', date: prevMonth(7), type: 'GASTO', categoryId: 'cat-super', description: 'Compra semanal supermercado', method: 'Débito', currency: 'C$', amount: 3200, tag: 'Variable', createdAt: now },
    { id: 'mv-7', date: prevMonth(10), type: 'GASTO', categoryId: 'cat-alm', description: 'Almuerzos oficina', method: 'Efectivo', currency: 'C$', amount: 2450, tag: 'Variable', createdAt: now },
    { id: 'mv-8', date: prevMonth(12), type: 'GASTO', categoryId: 'cat-comb', description: 'Gasolina', method: 'Efectivo', currency: 'C$', amount: 480, tag: 'Variable', createdAt: now },
    { id: 'mv-9', date: prevMonth(15), type: 'GASTO', categoryId: 'cat-subs', description: 'Netflix y Spotify', method: 'card:card-1', currency: 'C$', amount: 1180, tag: 'Fijo', createdAt: now },
    { id: 'mv-10', date: prevMonth(16), type: 'GASTO', categoryId: 'cat-consumo', description: 'Varios de la casa', method: 'card:card-1', currency: 'C$', amount: 2050, tag: 'Variable', createdAt: now },
    { id: 'mv-11', date: prevMonth(20), type: 'PAGO_DEUDA', description: 'Pago mínimo Tarjeta Principal', method: 'Débito', currency: 'C$', amount: 4200, tag: 'Fijo', createdAt: now },
    // Mes actual - gastos
    { id: 'mv-12', date: thisMonth(2), type: 'GASTO', categoryId: 'cat-serv', description: 'Internet y celular', method: 'Débito', currency: 'C$', amount: 1840, tag: 'Fijo', createdAt: now },
    { id: 'mv-13', date: thisMonth(4), type: 'GASTO', categoryId: 'cat-super', description: 'Compra mensual supermercado', method: 'Débito', currency: 'C$', amount: 5400, tag: 'Variable', createdAt: now },
    { id: 'mv-14', date: thisMonth(6), type: 'GASTO', categoryId: 'cat-alm', description: 'Almuerzos oficina', method: 'Efectivo', currency: 'C$', amount: 1800, tag: 'Variable', createdAt: now },
    { id: 'mv-15', date: thisMonth(7), type: 'GASTO', categoryId: 'cat-comb', description: 'Gasolina', method: 'Efectivo', currency: 'C$', amount: 500, tag: 'Variable', createdAt: now },
    { id: 'mv-16', date: thisMonth(9), type: 'GASTO', categoryId: 'cat-subs', description: 'Netflix y Spotify', method: 'card:card-1', currency: 'C$', amount: 1180, tag: 'Fijo', createdAt: now },
    { id: 'mv-17', date: thisMonth(10), type: 'GASTO', categoryId: 'cat-consumo', description: 'Varios de la casa', method: 'card:card-1', currency: 'C$', amount: 1650, tag: 'Variable', createdAt: now },
    { id: 'mv-18', date: thisMonth(11), type: 'GASTO', categoryId: 'cat-varios', description: 'Imprevistos del mes', method: 'Efectivo', currency: 'C$', amount: 750, tag: 'Variable', createdAt: now },
    { id: 'mv-19', date: thisMonth(3), type: 'TRANSFERENCIA', description: 'Depósito a ahorro', method: 'acc-ahorro', currency: 'C$', amount: 2000, tag: 'Fijo', fromAccountId: 'acc-debito', toAccountId: 'acc-ahorro', createdAt: now },
  ];

  return {
    settings: { exchangeRate: 36.6243, theme: 'light', viewMode: 'C$' },
    accounts,
    cards,
    financings,
    categories,
    movements,
  };
};
