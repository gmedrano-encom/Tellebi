import React from 'react';
import {
  LayoutDashboard, ArrowLeftRight, CreditCard, Wallet, PiggyBank,
  TrendingUp, Settings, Moon, Sun, Plus, CircleDollarSign,
} from 'lucide-react';
import type { ViewMode } from '@/types';
import { useData } from '@/store/DataContext';
import { MovementModal } from '@/modules/movements/MovementModal';

export type PageId =
  | 'dashboard' | 'movimientos' | 'tarjetas' | 'presupuesto'
  | 'proyecciones' | 'cuentas' | 'configuracion';

const NAV: { id: PageId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { id: 'tarjetas', label: 'Tarjetas y Deudas', icon: CreditCard },
  { id: 'presupuesto', label: 'Presupuesto', icon: Wallet },
  { id: 'proyecciones', label: 'Proyecciones', icon: TrendingUp },
  { id: 'cuentas', label: 'Cuentas y Ahorros', icon: PiggyBank },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'C$', label: 'C$' },
  { id: 'USD', label: 'USD' },
  { id: 'AMBOS', label: 'Ambos' },
];

interface LayoutProps {
  page: PageId;
  onNavigate: (p: PageId) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ page, onNavigate, children }) => {
  const { data, setSettings } = useData();
  const dark = data.settings.theme === 'dark';
  const [quickOpen, setQuickOpen] = React.useState(false);

  const toggleTheme = () => setSettings({ theme: dark ? 'light' : 'dark' });

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950">
      {/* Sidebar escritorio */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800
        bg-white dark:bg-slate-900 px-4 py-6 sticky top-0 h-screen">
        <div className="flex items-center gap-2 px-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center text-white shadow-sm">
            <CircleDollarSign size={20} />
          </div>
          <div>
            <p className="font-bold text-sm leading-tight">Finanzas Bimoneda</p>
            <p className="text-[11px] text-slate-400">C$ · USD</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                ${page === id
                  ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <button onClick={() => setQuickOpen(true)} className="btn-primary w-full mt-4">
          <Plus size={16} /> Nuevo movimiento
        </button>
      </aside>

      {/* Contenido */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur
          border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3">
            <h1 className="text-base sm:text-lg font-bold">
              {NAV.find((n) => n.id === page)?.label}
            </h1>
            <div className="flex items-center gap-2">
              {/* Selector de moneda */}
              <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5">
                {VIEW_MODES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSettings({ viewMode: v.id })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all
                      ${data.settings.viewMode === v.id
                        ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300
                  hover:text-sky-500 transition"
                aria-label="Cambiar tema"
              >
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <div key={page} className="animate-fade-up">{children}</div>
        </main>
      </div>

      {/* Bottom nav móvil */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur
        border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-around px-1 py-1.5">
          {NAV.slice(0, 3).map(({ id, label, icon: Icon }) => (
            <NavBtn key={id} id={id} label={label} icon={Icon} page={page} onNavigate={onNavigate} />
          ))}
          <button
            onClick={() => setQuickOpen(true)}
            className="w-12 h-12 -mt-6 rounded-2xl bg-sky-500 text-white flex items-center justify-center
              shadow-lg shadow-sky-500/30 active:scale-95 transition"
            aria-label="Nuevo movimiento"
          >
            <Plus size={22} />
          </button>
          {NAV.slice(4, 6).map(({ id, label, icon: Icon }) => (
            <NavBtn key={id} id={id} label={label} icon={Icon} page={page} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <MovementModal open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  );
};

const NavBtn: React.FC<{
  id: PageId; label: string; icon: React.ElementType;
  page: PageId; onNavigate: (p: PageId) => void;
}> = ({ id, label, icon: Icon, page, onNavigate }) => (
  <button
    onClick={() => onNavigate(id)}
    className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-[10px] font-medium transition
      ${page === id ? 'text-sky-500' : 'text-slate-400 dark:text-slate-500'}`}
  >
    <Icon size={20} />
    <span className="max-w-14 truncate">{label}</span>
  </button>
);
