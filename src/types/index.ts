export type Currency = 'C$' | 'USD';

export type ViewMode = 'C$' | 'USD' | 'AMBOS';

export type MovementType =
  | 'INGRESO_FIJO'
  | 'INGRESO_EXTRA'
  | 'GASTO'
  | 'PAGO_DEUDA'
  | 'TRANSFERENCIA';

export type PaymentMethod =
  | 'Efectivo'
  | 'Débito'
  | string; // o el id de una tarjeta: `card:<id>`

export interface Account {
  id: string;
  name: string;
  bank: string;
  type: 'AHORRO' | 'EFECTIVO' | 'DEBITO';
  currency: Currency;
  balance: number;
  goalAmount?: number; // meta de ahorro opcional
  goalDate?: string; // fecha meta (yyyy-mm-dd)
  createdAt: string;
}

export interface CreditCard {
  id: string;
  name: string;
  bank: string;
  currency: Currency;
  limit: number;
  balance: number;
  cutDay: number; // día de corte (1-28)
  paymentDay: number; // día límite de pago (1-28)
  createdAt: string;
}

export interface Financing {
  id: string;
  cardId: string;
  concept: string;
  currency: Currency;
  totalAmount: number;
  annualRate: number; // %
  termMonths: number;
  paidInstallments: number;
  createdAt: string;
}

export interface FinancingComputed {
  monthlyInstallment: number;
  remainingBalance: number;
  remainingInstallments: number;
  progress: number; // 0-1
}

export interface BudgetCategory {
  id: string;
  name: string;
  currency: Currency;
  monthlyLimit: number;
  color: string;
  createdAt: string;
}

export interface Movement {
  id: string;
  date: string; // yyyy-mm-dd
  type: MovementType;
  categoryId?: string;
  description: string;
  method: PaymentMethod; // 'Efectivo' | 'Débito' | `card:<id>` | `acc:<id>`
  currency: Currency;
  amount: number; // monto original en su moneda
  tag: 'Fijo' | 'Variable';
  // Transferencias
  fromAccountId?: string;
  toAccountId?: string;
  createdAt: string;
}

export interface Settings {
  exchangeRate: number; // C$ por 1 USD
  theme: 'light' | 'dark';
  viewMode: ViewMode;
}

export interface AppData {
  settings: Settings;
  accounts: Account[];
  cards: CreditCard[];
  financings: Financing[];
  categories: BudgetCategory[];
  movements: Movement[];
}

export type DebtItem = {
  id: string;
  label: string;
  currency: Currency;
  balance: number;
  rate: number;
  minPayment: number;
};
