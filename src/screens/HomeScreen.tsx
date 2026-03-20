import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useApp } from '../store/context';

const GREETINGS = [
  "Where shall we go? ✨",
  "Ready for an adventure? 🌈",
  "Let's find your next spot! 🎯",
  "Feeling spontaneous? 🎲",
  "Time to explore! 🧭",
];

export function HomeScreen() {
  const { state, dispatch } = useApp();
  const greeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];

  const handleNewList = () => {
    const name = prompt('List name:');
    if (!name?.trim()) return;
    dispatch({ type: 'ADD_LIST', name: name.trim() });
  };

  return (
    <div className="p-5">
      <motion.div
        className="text-center mb-8 pt-4"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200 }}
      >
        <motion.span
          className="text-5xl block mb-2"
          animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
          transition={{ duration: 1.5, delay: 0.3 }}
        >
          🎰
        </motion.span>
        <h1 className="text-3xl font-extrabold text-gradient">Sophie's Choice</h1>
        <motion.p
          className="text-sm text-text-secondary mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {greeting}
        </motion.p>
      </motion.div>

      {state.lists.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center py-10"
        >
          <motion.div
            className="animate-float inline-block"
          >
            <span className="text-6xl block mb-4">🗺️</span>
          </motion.div>
          <h2 className="text-xl font-bold mb-2">No lists yet!</h2>
          <p className="text-sm text-text-secondary mb-8">
            Add your fave spots and let the magic begin 🪄
          </p>
          <div className="flex flex-col gap-3 max-w-xs mx-auto">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleNewList}
              className="btn-fun py-3.5 rounded-2xl text-white text-sm font-bold shadow-lg"
            >
              ✨ Create a list
            </motion.button>
            <motion.div whileTap={{ scale: 0.97 }}>
              <Link
                to="/import"
                className="block py-3.5 rounded-2xl border-2 border-dashed border-primary-300 text-primary-600 text-sm font-semibold bg-primary-50/50"
              >
                📥 Import from Google Maps
              </Link>
            </motion.div>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {state.lists.map((list, i) => (
            <motion.div
              key={list.id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Link
                to={`/list/${list.id}`}
                className="block bg-surface-raised rounded-2xl border-2 border-border p-4 active:scale-[0.97] transition-all shadow-sm hover:shadow-md hover:border-primary-200"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📍</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-base">{list.name}</h3>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {list.places.length} place{list.places.length !== 1 && 's'}
                      {list.places.length > 0 && ' • tap to explore'}
                    </p>
                  </div>
                  <span className="text-primary-400 text-xl">›</span>
                </div>
              </Link>
            </motion.div>
          ))}

          <div className="flex gap-3 pt-4">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleNewList}
              className="flex-1 btn-fun py-3.5 rounded-2xl text-white text-sm font-bold shadow-md"
            >
              ✨ New list
            </motion.button>
            <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
              <Link
                to="/import"
                className="block py-3.5 rounded-2xl border-2 border-primary-200 text-primary-600 text-sm font-semibold text-center bg-primary-50/50"
              >
                📥 Import
              </Link>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
