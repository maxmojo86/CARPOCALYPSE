import React, { useEffect, useRef } from 'react';
import { drawCarpPortrait } from '../rendering/CarpRenderer';
import { carpAtlasManager } from '../rendering/CarpAtlasManager';

interface CarpPortraitProps {
  speciesId: number;
  width?: number;
  height?: number;
  silhouette?: boolean;
  animate?: boolean;
  facing?: 1 | -1;
  feeding?: boolean;
  forceProcedural?: boolean;
  className?: string;
}

export const CarpPortrait: React.FC<CarpPortraitProps> = ({
  speciesId,
  width = 112,
  height = 72,
  silhouette = false,
  animate = false,
  facing = 1,
  feeding = false,
  forceProcedural = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!animate) {
      const renderStatic = () => {
        drawCarpPortrait(canvas, speciesId, 1.2, silhouette, {
          facing,
          feeding,
          staticPose: true,
          forceProcedural,
        });
      };
      renderStatic();
      const unsubscribe = carpAtlasManager.subscribeSpeciesAtlas(speciesId, renderStatic);
      return () => {
        unsubscribe();
      };
    }

    let rafId = 0;
    const start = performance.now();
    const renderFrame = (now: number) => {
      const t = (now - start) / 1000;
      drawCarpPortrait(canvas, speciesId, t, silhouette, {
        facing,
        feeding,
        staticPose: false,
        forceProcedural,
      });
      rafId = requestAnimationFrame(renderFrame);
    };
    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [speciesId, silhouette, animate, facing, feeding, forceProcedural, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block rounded-lg border border-teal-200/15 bg-[#06141d] ${className}`}
    />
  );
};
