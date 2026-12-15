import React from 'react';
import { Brain, Coffee, Heart, Music, Rocket, Star } from 'lucide-react';
import { StampId } from '../types/brain';

export const STAMP_OPTIONS: Array<{ id: StampId; label: string }> = [
  { id: 'brain', label: 'Cerveau' },
  { id: 'star', label: 'Étoile' },
  { id: 'coffee', label: 'Espresso' },
  { id: 'music', label: 'Mélodie' },
  { id: 'rocket', label: 'Fusée' },
  { id: 'heart', label: 'Cœur' },
];

interface StampBadgeProps {
  stampId: StampId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const StampBadge: React.FC<StampBadgeProps> = ({
  stampId,
  size = 'md',
  className = '',
}) => {
  const Icon =
    stampId === 'star'
      ? Star
      : stampId === 'coffee'
        ? Coffee
        : stampId === 'music'
          ? Music
          : stampId === 'rocket'
            ? Rocket
            : stampId === 'heart'
              ? Heart
              : Brain;

  const boxClass =
    size === 'xs'
      ? 'w-6 h-6 border'
      : size === 'sm'
        ? 'w-8 h-8 border-[1.5px]'
        : size === 'lg'
          ? 'w-16 h-16 border-2'
          : 'w-11 h-11 border-2';

  const iconClass =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
        ? 'w-4 h-4'
        : size === 'lg'
          ? 'w-8 h-8'
          : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} rounded-full border-[#E14D3B] text-[#E14D3B] bg-[#E14D3B]/10 flex items-center justify-center -rotate-6 select-none shrink-0 ${className}`}
      aria-label={`Tampon ${stampId}`}
    >
      <Icon className={iconClass} strokeWidth={2.25} />
    </div>
  );
};
