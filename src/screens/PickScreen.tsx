import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useApp } from '../store/context';
import { useGeolocation } from '../hooks/useGeolocation';
import { FilterPanel } from '../components/filters/FilterPanel';
import { ShuffleArena } from '../components/cards/ShuffleArena';
import { BottomSheet } from '../components/layout/BottomSheet';
import { haversine } from '../lib/distance';
import type { PlaceType, MoodTag, Place } from '../types';

export function PickScreen() {
  const { state } = useApp();
  const navigate = useNavigate();
  const geo = useGeolocation();

  const [selectedLists, setSelectedLists] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<PlaceType[]>([]);
  const [selectedMoods, setSelectedMoods] = useState<MoodTag[]>([]);
  const [maxDistance, setMaxDistance] = useState<number>(Infinity);
  const [showFilters, setShowFilters] = useState(false);
  const [shuffling, setShuffling] = useState(false);

  const allPlaces = state.lists.flatMap((l) => l.places);

  const getFilteredPlaces = (): Place[] => {
    let places = selectedLists.length
      ? state.lists.filter((l) => selectedLists.includes(l.id)).flatMap((l) => l.places)
      : allPlaces;

    if (selectedTypes.length) {
      places = places.filter((p) => selectedTypes.includes(p.placeType));
    }
    if (selectedMoods.length) {
      places = places.filter((p) => p.moodTags.some((m) => selectedMoods.includes(m)));
    }
    if (maxDistance < Infinity && geo.lat != null && geo.lng != null) {
      places = places.filter((p) => {
        if (p.lat == null || p.lng == null) return false;
        return haversine(geo.lat!, geo.lng!, p.lat, p.lng) <= maxDistance;
      });
    }
    return places;
  };

  const filtered = getFilteredPlaces();
  const activeFilterCount =
    (selectedTypes.length > 0 ? 1 : 0) +
    (selectedMoods.length > 0 ? 1 : 0) +
    (maxDistance < Infinity ? 1 : 0);

  const toggleType = (t: PlaceType) =>
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const toggleMood = (m: MoodTag) =>
    setSelectedMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const handleResult = useCallback(
    (place: Place) => {
      navigate(`/result/${place.id}`, {
        state: { place, userLat: geo.lat, userLng: geo.lng },
      });
    },
    [navigate, geo.lat, geo.lng]
  );

  if (allPlaces.length === 0) {
    return (
      <div className="p-5 text-center pt-16">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
        >
          <span className="text-6xl block mb-4 animate-float">🎰</span>
        </motion.div>
        <h2 className="text-xl font-bold mb-2">Nothing to pick yet!</h2>
        <p className="text-sm text-text-secondary mb-6">
          Add some places first, then come back for the fun part 🎉
        </p>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate('/')}
          className="btn-fun py-3.5 px-10 rounded-2xl text-white text-sm font-bold shadow-md"
        >
          ✨ Go add places
        </motion.button>
      </div>
    );
  }

  return (
    <>
      <div className="p-5">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <h1 className="text-2xl font-extrabold text-gradient">Pick a place</h1>
          <p className="text-sm text-text-secondary mt-1">
            {filtered.length} place{filtered.length !== 1 && 's'} ready to go 🎯
          </p>
        </motion.div>

        {/* List selection */}
        {state.lists.length > 1 && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-text-secondary mb-2">🗂️ From lists</h4>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedLists([])}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border-2 transition-all ${
                  selectedLists.length === 0
                    ? 'bg-primary-100 border-primary-300 text-primary-700 shadow-sm'
                    : 'border-border text-text-secondary'
                }`}
              >
                All ✨
              </button>
              {state.lists.map((list) => (
                <button
                  key={list.id}
                  onClick={() =>
                    setSelectedLists((prev) =>
                      prev.includes(list.id)
                        ? prev.filter((id) => id !== list.id)
                        : [...prev, list.id]
                    )
                  }
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border-2 transition-all ${
                    selectedLists.includes(list.id)
                      ? 'bg-primary-100 border-primary-300 text-primary-700 shadow-sm'
                      : 'border-border text-text-secondary'
                  }`}
                >
                  {list.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter button */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowFilters(true)}
          className="w-full py-3.5 rounded-2xl border-2 border-border text-sm font-semibold text-text-secondary mb-5 flex items-center justify-center gap-2 bg-surface-raised"
        >
          🎛️ Filters
          {activeFilterCount > 0 && (
            <span className="bg-gradient-to-r from-primary-500 to-purple-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
              {activeFilterCount}
            </span>
          )}
        </motion.button>

        {/* THE BIG BUTTON */}
        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => setShuffling(true)}
          disabled={filtered.length < 2}
          className="w-full py-5 rounded-3xl btn-fun text-white text-xl font-extrabold shadow-xl disabled:opacity-40 disabled:active:scale-100 animate-pulse-glow"
        >
          {filtered.length < 2 ? '🤷 Need at least 2 places' : "🎲 Sophie's Choice!"}
        </motion.button>

        {filtered.length >= 2 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-center text-xs text-text-tertiary mt-3"
          >
            ✨ Tap to shuffle and discover your next spot ✨
          </motion.p>
        )}
      </div>

      <BottomSheet
        open={showFilters}
        onClose={() => setShowFilters(false)}
        title="🎛️ Filters"
      >
        <FilterPanel
          selectedTypes={selectedTypes}
          onToggleType={toggleType}
          selectedMoods={selectedMoods}
          onToggleMood={toggleMood}
          maxDistance={maxDistance}
          onSetDistance={setMaxDistance}
          hasLocation={geo.lat != null}
          onRequestLocation={geo.requestLocation}
          locationLoading={geo.loading}
        />
        <button
          onClick={() => {
            setSelectedTypes([]);
            setSelectedMoods([]);
            setMaxDistance(Infinity);
          }}
          className="w-full mt-4 py-2.5 text-sm text-text-secondary font-medium"
        >
          🗑️ Clear all filters
        </button>
      </BottomSheet>

      {shuffling && (
        <ShuffleArena
          places={filtered}
          onResult={handleResult}
          onCancel={() => setShuffling(false)}
        />
      )}
    </>
  );
}
