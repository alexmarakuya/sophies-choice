import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PLACE_TYPES, MOOD_TAGS, type Place, type PlaceType, type MoodTag } from '../../types';
import { Chip } from '../common/Chip';

interface TaggingFlowProps {
  places: Place[];
  onUpdate: (placeId: string, placeType: PlaceType, moodTags: MoodTag[]) => void;
  onDone: () => void;
}

export function TaggingFlow({ places, onUpdate, onDone }: TaggingFlowProps) {
  const [index, setIndex] = useState(0);
  const [placeType, setPlaceType] = useState<PlaceType>(places[0]?.placeType || 'eat');
  const [moods, setMoods] = useState<MoodTag[]>(places[0]?.moodTags || []);

  const current = places[index];
  if (!current) return null;

  const toggleMood = (m: MoodTag) =>
    setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const handleNext = () => {
    onUpdate(current.id, placeType, moods);
    if (index + 1 < places.length) {
      const next = places[index + 1];
      setPlaceType(next.placeType);
      setMoods(next.moodTags);
      setIndex(index + 1);
    } else {
      onDone();
    }
  };

  const handleSkip = () => {
    if (index + 1 < places.length) {
      const next = places[index + 1];
      setPlaceType(next.placeType);
      setMoods(next.moodTags);
      setIndex(index + 1);
    } else {
      onDone();
    }
  };

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Tag your places</h2>
        <span className="text-sm text-text-secondary">
          {index + 1} / {places.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-border rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-300"
          style={{ width: `${((index + 1) / places.length) * 100}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          className="space-y-4"
        >
          <div className="bg-surface-alt rounded-xl p-4 border border-border text-center">
            <h3 className="text-base font-semibold">{current.name}</h3>
            {current.address && (
              <p className="text-xs text-text-secondary mt-1">{current.address}</p>
            )}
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
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-3 mt-6">
        <button
          onClick={handleSkip}
          className="flex-1 py-2.5 rounded-xl border border-border text-text-secondary text-sm font-medium"
        >
          Skip
        </button>
        <button
          onClick={handleNext}
          className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium"
        >
          {index + 1 < places.length ? 'Next' : 'Done'}
        </button>
      </div>
    </div>
  );
}
