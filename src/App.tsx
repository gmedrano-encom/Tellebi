import { useState } from 'react';
import { DataProvider } from '@/store/DataContext';
import { Layout, type PageId } from '@/components/Layout';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { MovementsPage } from '@/modules/movements/MovementsPage';
import { CardsPage } from '@/modules/cards/CardsPage';
import { BudgetPage } from '@/modules/budget/BudgetPage';
import { ProjectionsPage } from '@/modules/projections/ProjectionsPage';
import { AccountsPage } from '@/modules/accounts/AccountsPage';
import { SettingsPage } from '@/modules/settings/SettingsPage';

export default function App() {
  const [page, setPage] = useState<PageId>('dashboard');

  return (
    <DataProvider>
      <Layout page={page} onNavigate={setPage}>
        {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
        {page === 'movimientos' && <MovementsPage />}
        {page === 'tarjetas' && <CardsPage />}
        {page === 'presupuesto' && <BudgetPage />}
        {page === 'proyecciones' && <ProjectionsPage />}
        {page === 'cuentas' && <AccountsPage />}
        {page === 'configuracion' && <SettingsPage />}
      </Layout>
    </DataProvider>
  );
}
