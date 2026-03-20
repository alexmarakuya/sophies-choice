import { useState, useCallback } from 'react';
import Papa from 'papaparse';
import type { Place } from '../../types';

interface CsvImportProps {
  onImport: (places: Omit<Place, 'id' | 'createdAt'>[]) => void;
}

export function CsvImport({ onImport }: CsvImportProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setLoading(true);
      setError(null);

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setLoading(false);
          const rows = results.data as Record<string, string>[];
          if (!rows.length) {
            setError('No data found in CSV');
            return;
          }

          const places: Omit<Place, 'id' | 'createdAt'>[] = rows
            .filter((row) => {
              // Must have at least a name (Title or Name column)
              const name = row['Title'] || row['Name'] || row['title'] || row['name'];
              return !!name;
            })
            .map((row) => {
              const name = row['Title'] || row['Name'] || row['title'] || row['name'] || '';
              const address =
                row['Address'] || row['address'] || row['Location'] || row['location'] || '';
              const url = row['URL'] || row['url'] || row['Google Maps URL'] || '';

              // Try to extract coords from URL
              let lat: number | null = null;
              let lng: number | null = null;
              const coordMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
              if (coordMatch) {
                lat = parseFloat(coordMatch[1]);
                lng = parseFloat(coordMatch[2]);
              }

              return {
                name,
                address,
                lat,
                lng,
                googleMapsUrl: url || undefined,
                placeType: 'eat' as const,
                moodTags: [],
              };
            });

          if (!places.length) {
            setError('No valid places found. Make sure CSV has a "Title" or "Name" column.');
            return;
          }

          onImport(places);
        },
        error: () => {
          setLoading(false);
          setError('Failed to parse CSV file');
        },
      });
    },
    [onImport]
  );

  return (
    <div className="space-y-4">
      <div className="bg-warm-50 rounded-2xl p-4 border border-warm-200">
        <p className="text-sm font-semibold text-warm-500 mb-1">📋 How to export your places</p>
        <ol className="text-xs text-text-secondary space-y-1 list-decimal pl-4">
          <li>
            Go to{' '}
            <a
              href="https://takeout.google.com"
              target="_blank"
              rel="noreferrer"
              className="text-primary-600 underline font-medium"
            >
              takeout.google.com
            </a>
          </li>
          <li>Click <strong>"Deselect all"</strong>, then scroll down and select only <strong>"Saved"</strong> (under Maps)</li>
          <li>Export and download the zip file</li>
          <li>Unzip it and find the CSV file inside <strong>Takeout/Saved/</strong></li>
          <li>Upload it below!</li>
        </ol>
        <p className="text-xs text-text-tertiary mt-2">
          This is the most reliable way to import all your saved places.
        </p>
      </div>

      <label className="block">
        <div className="flex items-center justify-center w-full h-28 border-2 border-dashed border-primary-200 rounded-2xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-all">
          <div className="text-center">
            <span className="text-3xl block mb-1">📄</span>
            <span className="text-sm font-medium text-text-secondary">
              {loading ? 'Parsing... ⏳' : 'Tap to upload CSV'}
            </span>
          </div>
        </div>
        <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
      </label>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}
