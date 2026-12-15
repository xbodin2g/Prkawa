import React, { useState } from 'react';
import { Plus, UserCheck, X } from 'lucide-react';
import { PlayerProfile, StampId } from '../types/brain';
import { STAMP_OPTIONS, StampBadge } from './StampBadge';
import { soundFx } from '../utils/soundFx';

interface ProfileModalProps {
  profiles: PlayerProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, stamp: StampId) => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onCreateProfile,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newStamp, setNewStamp] = useState<StampId>('star');
  const [creating, setCreating] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    soundFx.playStamp();
    onCreateProfile(newName.trim(), newStamp);
    setNewName('');
    setCreating(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#FAF7F2] rounded-t-3xl sm:rounded-3xl border border-[#E7E2D8] p-5 space-y-5 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#1C1917]">
            Carnets de Joueurs (4 max)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#57534E] hover:bg-[#EFE9DE]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {profiles.map((p) => {
            const isActive = p.id === activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onSelectProfile(p.id);
                  onClose();
                }}
                className={`tactile-btn w-full min-h-[64px] rounded-2xl p-3.5 border flex items-center justify-between gap-3 text-left ${
                  isActive
                    ? 'bg-white border-[#E14D3B] shadow-[0_3px_0_#E14D3B]'
                    : 'bg-white border-[#E7E2D8] shadow-[0_2px_0_#E7E2D8]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <StampBadge stampId={p.preferredStamp} size="md" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base text-[#1C1917] truncate">
                      {p.name}
                    </div>
                    <div className="text-xs text-[#57534E]">
                      {p.currentBrainAge ? `Âge : ${p.currentBrainAge} ans` : 'Test non passé'} ·{' '}
                      {Object.keys(p.stamps).length} tampon{Object.keys(p.stamps).length > 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
                {isActive && <UserCheck className="w-5 h-5 text-[#E14D3B] shrink-0" />}
              </button>
            );
          })}
        </div>

        {profiles.length < 4 && !creating && (
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setCreating(true);
            }}
            className="tactile-btn w-full min-h-[48px] rounded-2xl border border-dashed border-[#57534E] text-[#1C1917] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un nouveau carnet</span>
          </button>
        )}

        {creating && (
          <form onSubmit={handleSubmit} className="tactile-card rounded-2xl p-4 bg-white space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#57534E]" htmlFor="profile-name">
                Prénom ou surnom
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={18}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Camille"
                autoFocus
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] text-sm text-[#1C1917] focus:outline-none focus:border-[#E14D3B]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#57534E]">Tampon préféré</span>
              <div className="grid grid-cols-6 gap-2">
                {STAMP_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewStamp(opt.id)}
                    className={`min-h-[44px] rounded-xl border flex items-center justify-center ${
                      newStamp === opt.id
                        ? 'border-[#E14D3B] bg-[#E14D3B]/10'
                        : 'border-[#E7E2D8]'
                    }`}
                  >
                    <StampBadge stampId={opt.id} size="sm" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="min-h-[44px] rounded-xl bg-[#F4EFE6] text-[#57534E] text-sm font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="min-h-[44px] rounded-xl bg-[#E14D3B] text-white text-sm font-semibold disabled:opacity-45"
              >
                Créer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
