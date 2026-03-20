import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { PLACE_TYPES, MOOD_TAGS, type Place } from '../types';
import { haversine, formatDistance } from '../lib/distance';

function fireConfetti() {
  // Big burst from center
  confetti({
    particleCount: 100,
    spread: 80,
    origin: { y: 0.5 },
    colors: ['#ec4899', '#a855f7', '#fbbf24', '#34d399', '#60a5fa'],
  });
  // Side cannons
  setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.6 },
      colors: ['#ec4899', '#fbbf24', '#a855f7'],
    });
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.6 },
      colors: ['#34d399', '#60a5fa', '#fbbf24'],
    });
  }, 300);
  // Stars and circles
  setTimeout(() => {
    confetti({
      particleCount: 30,
      spread: 100,
      origin: { y: 0.3 },
      shapes: ['circle'],
      colors: ['#ec4899', '#a855f7', '#fbbf24'],
      scalar: 1.5,
    });
  }, 600);
}

export function ResultScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { place, userLat, userLng } = (location.state as {
    place: Place;
    userLat?: number;
    userLng?: number;
  }) || {};

  useEffect(() => {
    if (place) {
      fireConfetti();
      // Second wave
      const timer = setTimeout(() => fireConfetti(), 1500);
      return () => clearTimeout(timer);
    }
  }, [place]);

  if (!place) {
    navigate('/pick');
    return null;
  }

  const typeInfo = PLACE_TYPES.find((t) => t.value === place.placeType);
  const distance =
    userLat != null && userLng != null && place.lat != null && place.lng != null
      ? haversine(userLat, userLng, place.lat, place.lng)
      : null;

  const mapsUrl =
    place.googleMapsUrl ||
    (place.lat != null && place.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          place.name + ' ' + place.address
        )}`);

  return (
    <div className="p-5 min-h-[80vh] flex flex-col items-center justify-center">
      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
        className="w-full max-w-sm"
      >
        {/* Header celebration */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2, stiffness: 300 }}
          >
            <motion.span
              className="text-7xl block"
              animate={{
                rotate: [0, -15, 15, -10, 10, -5, 5, 0],
                scale: [1, 1.2, 1],
              }}
              transition={{ duration: 1, delay: 0.3 }}
            >
              🎉
            </motion.span>
          </motion.div>
          <motion.h2
            className="text-xl font-extrabold text-gradient mt-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            You're going to...
          </motion.h2>
        </div>

        {/* Winner card */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', delay: 0.5, stiffness: 150 }}
          className="bg-surface-raised rounded-3xl border-3 border-primary-200 p-8 shadow-2xl text-center relative overflow-hidden animate-rainbow-border"
        >
          {/* Sparkle decorations */}
          <motion.span
            className="absolute top-3 right-4 text-lg"
            animate={{ rotate: 360, scale: [1, 1.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            ✨
          </motion.span>
          <motion.span
            className="absolute bottom-3 left-4 text-lg"
            animate={{ rotate: -360, scale: [1, 1.3, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            🌟
          </motion.span>

          <motion.span
            className="text-5xl block mb-4"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {typeInfo?.emoji || '📍'}
          </motion.span>
          <h1 className="text-3xl font-extrabold mb-2">{place.name}</h1>
          {place.address && (
            <p className="text-sm text-text-secondary mb-3">{place.address}</p>
          )}
          {distance != null && (
            <p className="text-xs text-text-tertiary mb-4">
              📏 {formatDistance(distance)} away
            </p>
          )}
          {place.moodTags.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 mb-5">
              {place.moodTags.map((m) => {
                const mood = MOOD_TAGS.find((t) => t.value === m);
                return mood ? (
                  <motion.span
                    key={m}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', delay: 0.8 }}
                    className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-gradient-to-r from-primary-50 to-purple-50 text-primary-600 font-medium border border-primary-100"
                  >
                    {mood.emoji} {mood.label}
                  </motion.span>
                ) : null;
              })}
            </div>
          )}

          <motion.a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            whileTap={{ scale: 0.95 }}
            className="block w-full py-4 rounded-2xl btn-fun text-white text-lg font-extrabold shadow-lg"
          >
            Let's Go! 🚀
          </motion.a>
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex gap-3 mt-6"
        >
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/pick')}
            className="flex-1 py-3.5 rounded-2xl border-2 border-border text-text-secondary text-sm font-bold bg-surface-raised shadow-sm"
          >
            🔄 Nah, re-roll
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/')}
            className="flex-1 py-3.5 rounded-2xl border-2 border-border text-text-secondary text-sm font-bold bg-surface-raised shadow-sm"
          >
            🏠 Home
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
}
