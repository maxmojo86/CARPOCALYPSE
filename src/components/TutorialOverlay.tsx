import React from 'react';
import { SimulationSnapshot } from '../types/game';
import { Plus, FlaskConical, X } from 'lucide-react';

interface TutorialOverlayProps {
  snapshot: SimulationSnapshot;
  onFreeGrassCarp: () => void;
  onSpawnSpecies: (speciesId: number) => void;
  onOpenLab: () => void;
  onDismiss: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  snapshot,
  onFreeGrassCarp,
  onSpawnSpecies,
  onOpenLab,
  onDismiss,
}) => {
  if (!snapshot.tutorial.active || snapshot.tutorial.completed || snapshot.tutorial.dismissed) {
    return null;
  }

  const step = snapshot.tutorial.step;

  let title = 'Welcome to your new aquarium!';
  let body = 'Take a moment to enjoy the peaceful aquatic grass swaying beneath the lamp.';
  let ctaLabel: string | null = null;
  let ctaAction: (() => void) | null = null;
  let ctaIcon: 'plus' | 'lab' = 'plus';

  if (step === 1) {
    title = 'There appears to be too much grass.';
    body = 'Your freshwater grass is thriving a little too enthusiastically. Introduce a Grass Carp for free to tidy it up.';
    ctaLabel = 'Introduce Grass Carp (Free)';
    ctaAction = onFreeGrassCarp;
  } else if (step === 2) {
    title = 'Nature in motion.';
    body = 'Watch your Grass Carp graze on the vegetation. Keep an eye on what happens to the water afterward.';
  } else if (step === 3) {
    title = 'Excellent! Your grass problem has been resolved.';
    body = 'Unfortunately, we now have an algae problem. Silver Carp has been unlocked to filter the green bloom.';
    ctaLabel = 'Introduce Silver Carp';
    ctaAction = () => onSpawnSpecies(2);
  } else if (step === 4) {
    title = 'Crystal clarity—almost.';
    body = 'Your Silver Carp is clearing the algae nicely. Observe the mid-water for tiny emerging residents.';
  } else if (step === 5) {
    title = 'Water fleas are multiplying.';
    body = 'With the algae cleared, swarms of water fleas have moved in. Bighead Carp has been unlocked to handle them.';
    ctaLabel = 'Introduce Bighead Carp';
    ctaAction = () => onSpawnSpecies(3);
  } else if (step === 6) {
    title = 'Organic sludge on the gravel.';
    body = 'Bighead Carps leave behind detritus at the bottom. Common Carp has been unlocked to clean the substrate.';
    ctaLabel = 'Introduce Common Carp';
    ctaAction = () => onSpawnSpecies(4);
  } else if (step === 7) {
    title = 'You are beginning to understand aquarium management.';
    body = 'Common Carps cleaned the sludge by stirring up suspended sediment. Open the Evolution Lab to research Vacuum Carp.';
    ctaLabel = 'Open Evolution Lab';
    ctaAction = onOpenLab;
    ctaIcon = 'lab';
  }

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-25 w-[440px] max-w-[92vw] rounded-2xl bg-[#071924]/94 backdrop-blur-md border border-teal-300/35 shadow-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-semibold text-sm sm:text-base text-slate-50">
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed">{body}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss tutorial"
          className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {ctaLabel && ctaAction && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={ctaAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
          >
            {ctaIcon === 'lab' ? (
              <FlaskConical className="w-3.5 h-3.5" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>{ctaLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
};
