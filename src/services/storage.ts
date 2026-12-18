import type { AppData } from '@/types';
import { seedData } from './seed';

const STORAGE_KEY = 'finanzas-bimoneda-v1';

/**
 * Repositorio con persistencia local (localStorage).
 * Interfaz desacoplada: para migrar a Supabase u otra API REST basta
 * reimplementar load/save manteniendo la firma.
 */
export interface DataRepository {
  load(): AppData | null;
  save(data: AppData): void;
  clear(): void;
}

export const localStorageRepository: DataRepository = {
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AppData;
      if (!parsed.settings || !Array.isArray(parsed.movements)) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  save(data: AppData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // almacenamiento lleno o no disponible: se ignora silenciosamente
    }
  },
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};

export const loadAppData = (): AppData => {
  const stored = localStorageRepository.load();
  if (stored) {
    // merges de seguridad para datos antiguos sin cuentas
    return { ...seedData(), ...stored, settings: { ...seedData().settings, ...stored.settings } };
  }
  return seedData();
};

export const saveAppData = (data: AppData): void => {
  localStorageRepository.save(data);
};

export const resetAppData = (): AppData => {
  localStorageRepository.clear();
  return seedData();
};

export const emptyAppData = (): AppData => ({
  settings: { exchangeRate: 36.6243, theme: 'light', viewMode: 'C$' },
  accounts: [
    { id: 'acc-ahorro', name: 'Cuenta de Ahorro', bank: 'Banco de Finanzas', type: 'AHORRO', currency: 'C$', balance: 0, createdAt: new Date().toISOString() },
  ],
  cards: [],
  financings: [],
  categories: [],
  movements: [],
});
