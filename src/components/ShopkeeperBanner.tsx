import React, { useEffect, useRef } from 'react';
import { EraId, SimulationSnapshot } from '../types/game';
import { STORE_ERA_IDENTITY } from '../data/store';

interface ShopkeeperBannerProps {
  snapshot: SimulationSnapshot;
}

function getContextualQuip(snap: SimulationSnapshot): string {
  if (snap.overcrowded) {
    return 'A bit cozy in there! Have you considered upgrading to a larger glass tank? We offer painless same-second fish transfers.';
  }
  if (snap.energyConsumed > snap.energyProduced) {
    return 'Looks like your aquarium outlets are working overtime! Check our Power & Industry aisle for a sturdy generator.';
  }
  if ((snap.resources.reptilian_kaiju?.amount ?? 0) > 10) {
    return 'We sell reinforced glass. Unfortunately, not THAT reinforced. Our Disaster Management aisle has lovely containment domes!';
  }
  if ((snap.resources.inflation?.amount ?? 0) > 25) {
    return 'Inflation is up, but our customer service remains 100% complimentary!';
  }
  if ((snap.resources.black_holes?.amount ?? 0) > 5) {
    return 'Please note that gravitational damage and spontaneous event horizons are not covered under the standard gravel warranty.';
  }
  return STORE_ERA_IDENTITY[snap.era as EraId].shopkeeperGreeting;
}

/**
 * Cheerful, deadpan Aquarium Store header featuring our animated Shopkeeper Carp NPC
 * wearing a green store apron and white employee name tag.
 */
export const ShopkeeperBanner: React.FC<ShopkeeperBannerProps> = ({ snapshot }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const identity = STORE_ERA_IDENTITY[snapshot.era];
  const quip = getContextualQuip(snapshot);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = (now - start) / 1000;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Friendly counter backdrop
          const bg = ctx.createLinearGradient(0, 0, 0, 72);
          bg.addColorStop(0, '#0f394c');
          bg.addColorStop(1, '#08202c');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 88, 72);

          const bob = Math.sin(t * 2.6) * 2.2;
          const tailWag = Math.sin(t * 5.2) * 3.5;

          ctx.save();
          ctx.translate(46, 36 + bob);

          // Tail fin
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(-34, -10 + tailWag);
          ctx.lineTo(-31, 0);
          ctx.lineTo(-34, 10 + tailWag);
          ctx.closePath();
          ctx.fill();

          // Cheerful carp body
          const bodyGrad = ctx.createLinearGradient(0, -14, 0, 14);
          bodyGrad.addColorStop(0, '#fb923c');
          bodyGrad.addColorStop(0.6, '#f97316');
          bodyGrad.addColorStop(1, '#fed7aa');
          ctx.fillStyle = bodyGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, 23, 14, 0, 0, Math.PI * 2);
          ctx.fill();

          // Green shopkeeper apron wrapped politely around torso!
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.roundRect(-11, -3, 19, 17, 4);
          ctx.fill();
          ctx.strokeStyle = '#86efac';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-8, -3);
          ctx.lineTo(-4, -12);
          ctx.moveTo(4, -3);
          ctx.lineTo(2, -12);
          ctx.stroke();

          // Tiny white name tag on apron
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-5, 2, 11, 5);
          ctx.fillStyle = '#15803d';
          ctx.fillRect(-3.5, 4, 8, 1.5);

          // Happy eye & smile
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(13, -4, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(14.3, -4, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(15, -5.2, 0.9, 0, Math.PI * 2);
          ctx.fill();

          // Polite customer-service smile
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(16, 2, 4, 0.15, Math.PI * 0.72);
          ctx.stroke();

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="flex items-center gap-3.5 rounded-xl bg-slate-900/85 border border-cyan-500/20 px-3.5 py-2.5">
      <canvas
        ref={canvasRef}
        width={88}
        height={72}
        className="w-[74px] h-[60px] rounded-lg border border-emerald-400/30 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h3 className="text-sm sm:text-base font-semibold text-cyan-100 truncate">
            {identity.shopName}
          </h3>
          <span className="text-xs text-emerald-300/90">
            {identity.slogan}
          </span>
        </div>
        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
          <span className="text-emerald-400 font-medium">Barnaby (Store Clerk): </span>
          &ldquo;{quip}&rdquo;
        </p>
      </div>
    </div>
  );
};
