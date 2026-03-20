import { useState } from 'react';
import { motion } from 'motion/react';
import type { Place } from '../../types';

interface UrlImportProps {
  onImport: (places: Omit<Place, 'id' | 'createdAt'>[]) => void;
}

export function UrlImport({ onImport }: UrlImportProps) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!url.trim()) return;

    // Check if it's a short URL (can't be resolved server-side)
    if (url.includes('maps.app.goo.gl') || url.includes('goo.gl/maps')) {
      setError(
        "Short Google Maps links (maps.app.goo.gl) can't be imported directly. " +
        "Please open the link in your browser first, then copy the full URL from the address bar. " +
        "It should start with google.com/maps/..."
      );
      return;
    }

    if (!url.includes('google.com/maps')) {
      setError('Please paste a Google Maps URL (google.com/maps/...)');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/import?url=${encodeURIComponent(url.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong. Try CSV import instead.');
        return;
      }

      if (!data.places?.length) {
        setError(
          data.message ||
            "Couldn't find places at this URL. Try the CSV tab instead — it's more reliable!"
        );
        return;
      }

      onImport(
        data.places.map((p: { name: string; address?: string; lat?: number; lng?: number; googleMapsUrl?: string }) => ({
          name: p.name,
          address: p.address || '',
          lat: p.lat ?? null,
          lng: p.lng ?? null,
          googleMapsUrl: p.googleMapsUrl,
          placeType: 'eat' as const,
          moodTags: [],
        }))
      );
    } catch {
      setError('Could not reach the import service. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-warm-50 rounded-2xl p-4 border border-warm-200">
        <p className="text-sm font-semibold text-warm-500 mb-1">📋 How to get the URL</p>
        <ol className="text-xs text-text-secondary space-y-1 list-decimal pl-4">
          <li>Open your Google Maps list in a <strong>browser</strong> (not the app)</li>
          <li>Copy the URL from the address bar</li>
          <li>Paste it below</li>
        </ol>
        <p className="text-xs text-text-tertiary mt-2">
          The URL should look like: google.com/maps/placelists/list/...
        </p>
      </div>

      <div className="space-y-3">
        <input
          type="url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(null); }}
          placeholder="https://www.google.com/maps/placelists/..."
          className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-300"
        />
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleImport}
          disabled={!url.trim() || loading}
          className="w-full py-3.5 rounded-2xl btn-fun text-white text-sm font-bold shadow-md disabled:opacity-40"
        >
          {loading ? 'Importing... 🔍' : '📥 Import places'}
        </motion.button>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 rounded-xl bg-red-50 border border-red-200"
        >
          <p className="text-sm text-red-600">{error}</p>
        </motion.div>
      )}

      <div className="pt-3 border-t border-border text-center">
        <p className="text-xs text-text-tertiary">
          ⚠️ URL import is <strong>experimental</strong> and may not work for all lists.
          For reliable results, use the <strong>CSV tab</strong> instead.
        </p>
      </div>
    </div>
  );
}
