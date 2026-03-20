import { PLACE_TYPES, MOOD_TAGS, type Place } from '../../types';
import { formatDistance, haversine } from '../../lib/distance';

interface PlaceCardProps {
  place: Place;
  userLat?: number | null;
  userLng?: number | null;
  compact?: boolean;
  onClick?: () => void;
}

export function PlaceCard({ place, userLat, userLng, compact, onClick }: PlaceCardProps) {
  const typeInfo = PLACE_TYPES.find((t) => t.value === place.placeType);
  const distance =
    userLat != null && userLng != null && place.lat != null && place.lng != null
      ? haversine(userLat, userLng, place.lat, place.lng)
      : null;

  return (
    <div
      onClick={onClick}
      className={`bg-surface-raised rounded-2xl border border-border shadow-sm ${
        compact ? 'p-3' : 'p-4'
      } ${onClick ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {typeInfo && <span className="text-lg">{typeInfo.emoji}</span>}
            <h3 className={`font-semibold truncate ${compact ? 'text-sm' : 'text-base'}`}>
              {place.name}
            </h3>
          </div>
          {place.address && (
            <p className="text-text-secondary text-xs mt-0.5 truncate">{place.address}</p>
          )}
        </div>
        {distance != null && (
          <span className="text-xs text-text-tertiary whitespace-nowrap shrink-0">
            {formatDistance(distance)}
          </span>
        )}
      </div>

      {!compact && place.moodTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {place.moodTags.map((m) => {
            const mood = MOOD_TAGS.find((t) => t.value === m);
            return mood ? (
              <span
                key={m}
                className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-primary-50 text-primary-600"
              >
                {mood.emoji} {mood.label}
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
