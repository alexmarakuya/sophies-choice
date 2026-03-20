import { PLACE_TYPES, MOOD_TAGS, DISTANCE_PRESETS, type PlaceType, type MoodTag } from '../../types';
import { Chip } from '../common/Chip';

interface FilterPanelProps {
  selectedTypes: PlaceType[];
  onToggleType: (type: PlaceType) => void;
  selectedMoods: MoodTag[];
  onToggleMood: (mood: MoodTag) => void;
  maxDistance: number;
  onSetDistance: (distance: number) => void;
  hasLocation: boolean;
  onRequestLocation: () => void;
  locationLoading: boolean;
}

export function FilterPanel({
  selectedTypes,
  onToggleType,
  selectedMoods,
  onToggleMood,
  maxDistance,
  onSetDistance,
  hasLocation,
  onRequestLocation,
  locationLoading,
}: FilterPanelProps) {
  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-sm font-medium text-text-secondary mb-2">Place type</h4>
        <div className="flex flex-wrap gap-2">
          {PLACE_TYPES.map((t) => (
            <Chip
              key={t.value}
              label={t.label}
              emoji={t.emoji}
              selected={selectedTypes.includes(t.value)}
              onClick={() => onToggleType(t.value)}
            />
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-sm font-medium text-text-secondary mb-2">Mood</h4>
        <div className="flex flex-wrap gap-2">
          {MOOD_TAGS.map((m) => (
            <Chip
              key={m.value}
              label={m.label}
              emoji={m.emoji}
              selected={selectedMoods.includes(m.value)}
              onClick={() => onToggleMood(m.value)}
            />
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-sm font-medium text-text-secondary mb-2">Distance</h4>
        {!hasLocation ? (
          <button
            onClick={onRequestLocation}
            disabled={locationLoading}
            className="text-sm text-primary-600 underline"
          >
            {locationLoading ? 'Getting location...' : 'Enable location to filter by distance'}
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {DISTANCE_PRESETS.map((d) => (
              <Chip
                key={d.label}
                label={d.label}
                selected={maxDistance === d.value}
                onClick={() => onSetDistance(d.value)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
