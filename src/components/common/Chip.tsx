import { motion } from 'motion/react';

interface ChipProps {
  label: string;
  emoji?: string;
  selected?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export function Chip({ label, emoji, selected, onClick, size = 'md' }: ChipProps) {
  const sizeClass = size === 'sm' ? 'px-2.5 py-1 text-xs gap-1' : 'px-3.5 py-2 text-sm gap-1.5';
  const colorClass = selected
    ? 'bg-gradient-to-r from-primary-100 to-purple-100 border-primary-300 text-primary-700 shadow-sm'
    : 'bg-surface-raised border-border text-text-secondary hover:border-primary-200';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      className={`inline-flex items-center rounded-full border-2 font-medium transition-all ${sizeClass} ${colorClass}`}
      onClick={onClick}
    >
      {emoji && <span>{emoji}</span>}
      {label}
    </motion.button>
  );
}
