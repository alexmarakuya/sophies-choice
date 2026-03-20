import { useState } from 'react';
import { PLACE_TYPES, MOOD_TAGS, type PlaceType, type MoodTag } from '../../types';
import { Chip } from '../common/Chip';

interface ManualAddProps {
  onAdd: (place: { name: string; address: string; placeType: PlaceType; moodTags: MoodTag[]; googleMapsUrl?: string }) => void;
  onCancel: () => void;
}

export function ManualAdd({ onAdd, onCancel }: ManualAddProps) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [placeType, setPlaceType] = useState<PlaceType>('eat');
  const [moods, setMoods] = useState<MoodTag[]>([]);

  const toggleMood = (m: MoodTag) =>
    setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const handleSubmit = () => {
    if (!name.trim()) return;
    onAdd({
      name: name.trim(),
      address: address.trim(),
      placeType,
      moodTags: moods,
      googleMapsUrl: mapsUrl.trim() || undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">Name *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Blue Tofu"
          className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">Address</label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="e.g. 123 Main St"
          className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">Google Maps URL</label>
        <input
          type="url"
          value={mapsUrl}
          onChange={(e) => setMapsUrl(e.target.value)}
          placeholder="https://maps.app.goo.gl/..."
          className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-text-secondary mb-2">Type</label>
        <div className="flex flex-wrap gap-2">
          {PLACE_TYPES.map((t) => (
            <Chip
              key={t.value}
              label={t.label}
              emoji={t.emoji}
              selected={placeType === t.value}
              onClick={() => setPlaceType(t.value)}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-text-secondary mb-2">Mood</label>
        <div className="flex flex-wrap gap-2">
          {MOOD_TAGS.map((m) => (
            <Chip
              key={m.value}
              label={m.label}
              emoji={m.emoji}
              selected={moods.includes(m.value)}
              onClick={() => toggleMood(m.value)}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl border border-border text-text-secondary text-sm font-medium"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={!name.trim()}
          className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium disabled:opacity-40"
        >
          Add Place
        </button>
      </div>
    </div>
  );
}
