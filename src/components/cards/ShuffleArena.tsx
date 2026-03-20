import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import type { Place } from '../../types';
import { PLACE_TYPES } from '../../types';

interface ShuffleArenaProps {
  places: Place[];
  onResult: (place: Place) => void;
  onCancel: () => void;
}

type Phase = 'dealing' | 'shuffling' | 'revealing' | 'winner';

const CARD_COUNT = 6;
const SHUFFLE_ROUNDS = 4;
const SHUFFLE_INTERVAL = 400;

const PHASE_MESSAGES = {
  dealing: ['Dealing the cards... 🃏', 'Setting the stage... 🎭', 'Preparing the magic... 🪄'],
  shuffling: ['Mixing it up! 🌀', 'Shuffling away... 🔀', 'The suspense! 😱'],
  revealing: ['Drumroll please... 🥁', 'And the winner is... 🏆', '3... 2... 1... 🎯'],
  winner: ['🎉🎊🥳'],
};

function getPhaseMessage(phase: Phase): string {
  const messages = PHASE_MESSAGES[phase];
  return messages[Math.floor(Math.random() * messages.length)];
}

function pickCards(places: Place[], count: number): Place[] {
  const shuffled = [...places].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function ShuffleArena({ places, onResult, onCancel }: ShuffleArenaProps) {
  const [cards, setCards] = useState<Place[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>('dealing');
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [shuffleCount, setShuffleCount] = useState(0);
  const [phaseMessage] = useState(() => ({
    dealing: getPhaseMessage('dealing'),
    shuffling: getPhaseMessage('shuffling'),
    revealing: getPhaseMessage('revealing'),
    winner: getPhaseMessage('winner'),
  }));

  useEffect(() => {
    const picked = pickCards(places, CARD_COUNT);
    setCards(picked);
    setOrder(picked.map((_, i) => i));
    const timer = setTimeout(() => setPhase('shuffling'), 600);
    return () => clearTimeout(timer);
  }, [places]);

  useEffect(() => {
    if (phase !== 'shuffling') return;
    if (shuffleCount >= SHUFFLE_ROUNDS) {
      setPhase('revealing');
      return;
    }
    const timer = setTimeout(() => {
      setOrder((prev) => shuffleArray(prev));
      setShuffleCount((c) => c + 1);
    }, SHUFFLE_INTERVAL);
    return () => clearTimeout(timer);
  }, [phase, shuffleCount]);

  useEffect(() => {
    if (phase !== 'revealing') return;
    const timer = setTimeout(() => {
      const winner = cards[Math.floor(Math.random() * cards.length)];
      setWinnerId(winner.id);
      setPhase('winner');
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      // Mini confetti burst in the shuffle arena
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.5 },
        colors: ['#ec4899', '#a855f7', '#fbbf24', '#34d399'],
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [phase, cards]);

  useEffect(() => {
    if (phase !== 'winner' || !winnerId) return;
    const timer = setTimeout(() => {
      const winner = cards.find((c) => c.id === winnerId);
      if (winner) onResult(winner);
    }, 1200);
    return () => clearTimeout(timer);
  }, [phase, winnerId, cards, onResult]);

  const isRevealed = phase === 'revealing' || phase === 'winner';

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6"
      style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #581c87 50%, #831843 100%)',
      }}
    >
      <button
        onClick={onCancel}
        className="absolute top-4 right-4 text-white/50 text-sm z-50 px-3 py-1 rounded-full border border-white/20"
      >
        ✕ Cancel
      </button>

      <motion.h2
        key={phase}
        className="text-white text-xl font-extrabold mb-8 text-center"
        initial={{ opacity: 0, y: -20, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200 }}
      >
        {phaseMessage[phase]}
      </motion.h2>

      <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
        <AnimatePresence>
          {cards.map((card, originalIndex) => {
            const isWinner = card.id === winnerId;
            const isEliminated = phase === 'winner' && !isWinner;
            const position = order[originalIndex];
            const typeInfo = PLACE_TYPES.find((t) => t.value === card.placeType);

            if (isEliminated) return null;

            return (
              <motion.div
                key={card.id}
                layout
                className="card-flip"
                style={{ order: position }}
                initial={{ scale: 0, rotateZ: -15 }}
                animate={{
                  scale: isWinner && phase === 'winner' ? 1.4 : 1,
                  rotateZ: 0,
                  zIndex: isWinner ? 10 : 0,
                }}
                exit={{ scale: 0, opacity: 0, rotateZ: 20 }}
                transition={{
                  layout: { type: 'spring', stiffness: 200, damping: 25 },
                  scale: { type: 'spring', stiffness: 300, damping: 15 },
                }}
              >
                <div
                  className={`card-flip-inner relative w-full aspect-[3/4] ${
                    isRevealed ? 'flipped' : ''
                  }`}
                >
                  {/* Back of card (face down) */}
                  <div className="card-front rounded-2xl border-2 border-white/20 flex items-center justify-center shadow-xl"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #a855f7 50%, #6366f1 100%)',
                    }}
                  >
                    <motion.span
                      className="text-3xl"
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                    >
                      🎲
                    </motion.span>
                  </div>
                  {/* Front of card (face up, revealed) */}
                  <div className="card-back rounded-2xl bg-white border-3 border-primary-200 flex flex-col items-center justify-center p-3 shadow-xl text-center">
                    <span className="text-3xl mb-1">{typeInfo?.emoji || '📍'}</span>
                    <span className="text-xs font-bold text-text leading-tight line-clamp-2">
                      {card.name}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Fun floating emojis during shuffle */}
      {phase === 'shuffling' && (
        <>
          {['✨', '🌟', '💫', '⭐'].map((emoji, i) => (
            <motion.span
              key={i}
              className="absolute text-2xl pointer-events-none"
              initial={{ opacity: 0, x: Math.random() * 300 - 150, y: 100 }}
              animate={{
                opacity: [0, 1, 0],
                y: -100,
                x: Math.random() * 300 - 150,
              }}
              transition={{
                duration: 1.5,
                delay: i * 0.3,
                repeat: Infinity,
              }}
            >
              {emoji}
            </motion.span>
          ))}
        </>
      )}
    </div>
  );
}
