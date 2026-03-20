import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../store/context';
import { UrlImport } from '../components/import/UrlImport';
import { CsvImport } from '../components/import/CsvImport';
import type { Place } from '../types';

type Tab = 'url' | 'csv';

export function ImportScreen() {
  const navigate = useNavigate();
  const { dispatch } = useApp();
  const [tab, setTab] = useState<Tab>('csv');

  const handleImport = (places: Omit<Place, 'id' | 'createdAt'>[]) => {
    const name = prompt('Name this list:', 'My Places') || 'My Places';
    dispatch({
      type: 'ADD_LIST',
      name,
      places: places.map((p) => ({
        ...p,
        id: '',
        createdAt: 0,
      })) as Place[],
    });
    navigate('/');
  };

  const tabClass = (t: Tab) =>
    `flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
      tab === t ? 'bg-primary-600 text-white' : 'text-text-secondary'
    }`;

  return (
    <div className="p-5">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate('/')} className="text-primary-600 text-sm">
          ‹ Back
        </button>
        <h1 className="text-xl font-bold">Import places</h1>
      </div>

      <div className="flex gap-1 bg-surface-alt rounded-lg p-1 mb-5">
        <button className={tabClass('csv')} onClick={() => setTab('csv')}>
          Upload CSV
        </button>
        <button className={tabClass('url')} onClick={() => setTab('url')}>
          Paste URL
        </button>
      </div>

      {tab === 'url' && <UrlImport onImport={handleImport} />}
      {tab === 'csv' && <CsvImport onImport={handleImport} />}
    </div>
  );
}
