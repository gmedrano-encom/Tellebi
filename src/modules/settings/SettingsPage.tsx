import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, RotateCcw, DollarSign } from 'lucide-react';
import { useData } from '@/store/DataContext';
import type { AppData } from '@/types';

export const SettingsPage: React.FC = () => {
  const { data, setSettings, resetDemo, clearAll, importData } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-finanzas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Respaldo exportado correctamente.');
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as AppData;
        if (!parsed.settings || !Array.isArray(parsed.movements)) {
          setMsg('El archivo no tiene el formato esperado.');
          return;
        }
        importData(parsed);
        setMsg('Datos importados correctamente.');
      } catch {
        setMsg('No se pudo leer el archivo. Verifica que sea un respaldo válido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Tipo de cambio */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <DollarSign size={16} className="text-sky-500" />
          <h3 className="text-sm font-semibold">Tipo de cambio global (USD → C$)</h3>
        </div>
        <label className="label">C$ por 1 USD</label>
        <input
          type="number" step="0.0001" min="0" className="input max-w-xs"
          value={data.settings.exchangeRate}
          onChange={(e) => setSettings({ exchangeRate: parseFloat(e.target.value) || 0 })}
        />
        <p className="text-xs text-slate-400 mt-2">
          Todos los montos en USD se convierten a córdobas con este valor (y viceversa) en toda la aplicación.
        </p>
      </div>

      {/* Respaldo */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-1">Respaldo de datos</h3>
        <p className="text-xs text-slate-400 mb-4">
          Exporta toda tu base de datos (movimientos, tarjetas, financiamientos, cuentas y categorías) a un archivo JSON, o restaura desde un respaldo previo.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportJson}>
            <Download size={15} /> Exportar JSON
          </button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Importar JSON
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onImport} />
        </div>
        {msg && (
          <p className="text-xs mt-3 rounded-lg px-3 py-2 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">{msg}</p>
        )}
      </div>

      {/* Datos */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-1">Datos</h3>
        <p className="text-xs text-slate-400 mb-4">
          Restaura los datos de ejemplo o borra todo para empezar en blanco. Estas acciones no se pueden deshacer.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-ghost"
            onClick={() => { if (confirm('¿Cargar los datos de ejemplo? Se reemplazarán tus datos actuales.')) resetDemo(); }}
          >
            <RotateCcw size={15} /> Restaurar datos de ejemplo
          </button>
          <button
            className="btn-danger"
            onClick={() => { if (confirm('¿Borrar TODOS los datos para empezar en blanco? Esta acción no se puede deshacer.')) clearAll(); }}
          >
            <Trash2 size={15} /> Empezar en blanco
          </button>
        </div>
      </div>
    </div>
  );
};
