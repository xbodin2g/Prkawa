import React from 'react';
import { Brain } from 'lucide-react';
import drHappyImg from '../assets/images/dr_kawa_happy_1797290980362.jpg';
import drTeasingImg from '../assets/images/dr_kawa_teasing_1797290980884.jpg';
import drAmazedImg from '../assets/images/dr_kawa_amazed_1797290982106.jpg';

export type DoctorMood = 'happy' | 'teasing' | 'amazed';

const MOOD_IMAGE_MAP: Record<DoctorMood, string> = {
  happy: drHappyImg,
  teasing: drTeasingImg,
  amazed: drAmazedImg,
};

interface DoctorPortraitProps {
  mood?: DoctorMood;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DoctorPortrait: React.FC<DoctorPortraitProps> = ({
  mood = 'happy',
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = React.useState(false);

  const dims =
    size === 'sm'
      ? 'w-14 h-14 rounded-2xl'
      : size === 'lg'
        ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-3xl'
        : 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl';

  return (
    <div
      className={`${dims} overflow-hidden border border-[#E7E2D8] bg-[#F4EFE6] shrink-0 flex items-center justify-center ${className}`}
    >
      {!failed ? (
        <img
          src={MOOD_IMAGE_MAP[mood]}
          alt={`Professeur Kawa (${mood})`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-[#E14D3B] bg-[#FAF7F2]">
          <Brain className="w-8 h-8" />
        </div>
      )}
    </div>
  );
};
