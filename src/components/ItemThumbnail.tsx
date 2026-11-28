import React, { useEffect, useRef, useState } from 'react';
import { AquariumTierDefinition, StoreItemDefinition } from '../types/game';
import { aquariumAtlasManager } from '../rendering/AquariumAtlasManager';

interface ItemThumbnailProps {
  item: StoreItemDefinition;
  size?: number;
  className?: string;
}

interface SpriteCanvasProps {
  spriteId: string;
  width: number;
  height: number;
  padding?: number;
  className?: string;
  title?: string;
  fallback: React.ReactNode;
}

/**
 * Shared HiDPI sprite-cropped canvas renderer for store items, tiers, resources, and env assets.
 * Automatically subscribes to AquariumAtlasManager so static UI thumbnails redraw once decoded,
 * and falls back cleanly to SVG artwork while loading or if missing.
 */
export const AquariumSpriteCanvas: React.FC<SpriteCanvasProps> = ({
  spriteId,
  width,
  height,
  padding = 4,
  className = '',
  title,
  fallback,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const unsub = aquariumAtlasManager.subscribeSprite(spriteId, () => {
      setVersion((v) => v + 1);
    });
    return unsub;
  }, [spriteId]);

  const resolved = aquariumAtlasManager.resolveSpriteById(spriteId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !resolved) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const { x, y, w, h } = resolved.entry.rect;
    const availW = Math.max(4, width - padding * 2);
    const availH = Math.max(4, height - padding * 2);
    const scale = Math.min(availW / w, availH / h);
    const dw = w * scale;
    const dh = h * scale;
    const dx = (width - dw) * 0.5;
    const dy = (height - dh) * 0.5;

    ctx.drawImage(resolved.image, x, y, w, h, dx, dy, dw, dh);
    ctx.restore();
  }, [resolved, width, height, padding, version]);

  if (!resolved) {
    return <>{fallback}</>;
  }

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-label={title ?? resolved.entry.name}
      style={{ width, height }}
      className={className}
    />
  );
};

/**
 * Illustrated Store Product Thumbnail.
 * Uses the verified sprite atlas crop mapped by exact item.id (so items sharing an iconStyle,
 * including all 3 inspection trophies, each show their dedicated artwork), while retaining
 * the procedural SVG illustration as an automatic loading/missing fallback.
 */
export const ItemThumbnail: React.FC<ItemThumbnailProps> = ({
  item,
  size = 56,
  className = '',
}) => {
  const bg = item.era >= 5 ? '#171530' : item.era >= 3 ? '#132433' : '#0f2836';
  const c = item.color;
  const a = item.accentColor;

  const fallbackSvg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`rounded-xl shrink-0 border border-teal-200/15 ${className}`}
      style={{ background: bg }}
      aria-label={item.name}
    >
      <defs>
        <radialGradient id={`g-${item.id}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={a} stopOpacity="0.28" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="64" height="64" rx="12" fill={`url(#g-${item.id})`} />
      {renderItemSvgFallback(item, c, a)}
    </svg>
  );

  return (
    <div
      className={`relative rounded-xl shrink-0 border border-teal-200/15 overflow-hidden flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 42%, ${a}28 0%, ${bg} 72%)`,
      }}
      title={item.name}
    >
      <AquariumSpriteCanvas
        spriteId={item.id}
        width={size}
        height={size}
        padding={Math.max(2, Math.round(size * 0.06))}
        title={item.name}
        fallback={fallbackSvg}
      />
    </div>
  );
};

function renderItemSvgFallback(item: StoreItemDefinition, c: string, a: string): React.ReactNode {
  if (item.category === 'filtration') {
    return (
      <>
        <rect x="18" y="14" width="28" height="38" rx="6" fill={c} stroke={a} strokeWidth="2" />
        <line x1="23" y1="22" x2="41" y2="22" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
        <line x1="23" y1="28" x2="41" y2="28" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
        <line x1="23" y1="34" x2="41" y2="34" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
        <circle cx="32" cy="10" r="3" fill={a} />
        <circle cx="38" cy="7" r="2" fill={a} opacity="0.7" />
      </>
    );
  }
  if (item.category === 'aeration') {
    if ((item.effects.tempDeltaC ?? 0) > 0) {
      return (
        <>
          <rect x="26" y="10" width="12" height="44" rx="5" fill="#1e293b" stroke={a} strokeWidth="2" />
          <rect x="29" y="18" width="6" height="28" rx="3" fill={c} />
          <circle cx="32" cy="14" r="2" fill="#facc15" />
        </>
      );
    }
    if ((item.effects.tempDeltaC ?? 0) < 0) {
      return (
        <>
          <rect x="14" y="16" width="36" height="32" rx="6" fill={c} stroke={a} strokeWidth="2" />
          <circle cx="32" cy="32" r="9" fill="#0f172a" stroke={a} strokeWidth="2" />
          <path d="M32 24 V40 M24 32 H40" stroke={a} strokeWidth="2" />
        </>
      );
    }
    return (
      <>
        <rect x="14" y="42" width="36" height="10" rx="4" fill={c} stroke={a} strokeWidth="1.8" />
        <circle cx="22" cy="32" r="3.5" fill={a} opacity="0.85" />
        <circle cx="32" cy="24" r="4.5" fill={a} opacity="0.9" />
        <circle cx="42" cy="30" r="3" fill={a} opacity="0.8" />
        <circle cx="28" cy="14" r="2.5" fill={a} opacity="0.75" />
        <circle cx="38" cy="16" r="2" fill={a} opacity="0.7" />
      </>
    );
  }
  if (item.category === 'lighting') {
    if (item.id === 'light_sun' || item.id === 'light_stellar' || item.id === 'light_supernova') {
      return (
        <>
          <circle cx="32" cy="32" r="14" fill={c} />
          <circle cx="32" cy="32" r="20" fill="none" stroke={a} strokeWidth="2" strokeDasharray="4 4" />
          <circle cx="32" cy="32" r="7" fill="#ffffff" opacity="0.75" />
        </>
      );
    }
    return (
      <>
        <rect x="10" y="14" width="44" height="10" rx="4" fill="#1e293b" stroke={c} strokeWidth="2" />
        <rect x="14" y="23" width="36" height="4" fill={a} />
        <polygon points="16,27 48,27 56,54 8,54" fill={a} opacity="0.22" />
      </>
    );
  }
  if (item.category === 'substrate') {
    const pal = item.effects.substratePalette;
    return (
      <>
        <path d="M6,34 Q22,26 36,34 T58,32 L58,56 L6,56 Z" fill={pal?.top ?? c} />
        <path d="M6,44 Q24,38 40,46 T58,42 L58,56 L6,56 Z" fill={pal?.bottom ?? a} />
        <ellipse cx="18" cy="44" rx="5" ry="3" fill={pal?.pebble ?? a} />
        <ellipse cx="34" cy="40" rx="6" ry="3.5" fill={pal?.pebble ?? a} />
        <ellipse cx="48" cy="46" rx="5" ry="3" fill={pal?.pebble ?? a} />
      </>
    );
  }
  if (item.category === 'decorations') {
    if (item.id.startsWith('trophy_')) {
      return (
        <>
          <circle cx="32" cy="24" r="13" fill={c} stroke="#a16207" strokeWidth="2" />
          <polygon points="32,15 35,22 42,22 36,26 38,33 32,29 26,33 28,26 22,22 29,22" fill="#fef9c3" />
          <rect x="18" y="40" width="28" height="12" rx="3" fill="#78350f" stroke={a} strokeWidth="1.5" />
        </>
      );
    }
    if (item.id === 'dec_driftwood') {
      return (
        <path
          d="M12,48 Q28,30 52,44 M28,36 L44,18 M24,40 L16,26"
          stroke={c}
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    return (
      <>
        <rect x="14" y="22" width="36" height="30" rx="3" fill={c} stroke={a} strokeWidth="2" />
        <rect x="12" y="16" width="9" height="8" fill={a} />
        <rect x="27" y="16" width="10" height="8" fill={a} />
        <rect x="43" y="16" width="9" height="8" fill={a} />
        <rect x="26" y="36" width="12" height="16" rx="2" fill="#0f172a" />
      </>
    );
  }
  if (item.category === 'industrial' || item.category === 'cosmic') {
    return (
      <>
        <rect x="14" y="16" width="36" height="34" rx="6" fill={c} stroke={a} strokeWidth="2" />
        <polygon points="34,21 25,35 32,35 29,46 40,31 33,31" fill={a} />
      </>
    );
  }
  return (
    <>
      <rect x="14" y="16" width="36" height="32" rx="7" fill={c} stroke={a} strokeWidth="2" />
      <rect x="20" y="22" width="24" height="12" rx="2" fill="#0f172a" />
      <polyline points="22,30 27,26 32,31 37,24 42,28" fill="none" stroke={a} strokeWidth="2" />
      <circle cx="24" cy="41" r="2.5" fill={a} />
      <circle cx="32" cy="41" r="2.5" fill="#4ade80" />
      <circle cx="40" cy="41" r="2.5" fill="#facc15" />
    </>
  );
}

/**
 * Illustrated Aquarium Tier Upgrade Preview.
 * Renders the verified sprite from T01_Tank_Upgrades.png matched by exact tier.id,
 * falling back cleanly to the SVG tank illustration while loading.
 */
export const AquariumTierThumbnail: React.FC<{
  tier: AquariumTierDefinition;
  size?: number;
  width?: number;
  height?: number;
  className?: string;
}> = ({ tier, size, width, height, className = '' }) => {
  const finalH = height ?? size ?? 58;
  const finalW = width ?? (size ? Math.round(size * 1.42) : 88);
  const fallbackSvg = (
    <svg
      width={finalW}
      height={finalH}
      viewBox="0 0 96 60"
      className={`rounded-xl shrink-0 border border-teal-200/20 ${className}`}
      style={{ background: tier.tier >= 10 ? '#0c0b22' : '#0b2230' }}
      aria-label={tier.name}
    >
      <rect
        x="10"
        y="12"
        width="76"
        height="36"
        rx={tier.tier >= 9 ? 14 : 4}
        fill={tier.tier >= 10 ? '#312e81' : tier.tier >= 7 ? '#0c4a6e' : '#0e7490'}
        fillOpacity="0.65"
        stroke={tier.tier >= 10 ? '#c084fc' : '#38bdf8'}
        strokeWidth="2.2"
      />
      <path d="M12,38 Q32,34 52,39 T84,37 L84,46 L12,46 Z" fill="#6b5d4d" opacity="0.7" />
      <path d="M14,20 Q36,17 58,20 T82,19" stroke="#bae6fd" strokeWidth="1.5" fill="none" opacity="0.7" />
      <ellipse cx="44" cy="29" rx="7" ry="3.5" fill="#f59e0b" />
      <polygon points="37,29 32,25 32,33" fill="#f59e0b" />
      <text
        x="48"
        y="56"
        textAnchor="middle"
        fill="#94a3b8"
        fontSize="8"
        fontFamily="monospace"
      >
        T{tier.tier} · {tier.waterVolumeLiters >= 1000 ? `${Math.round(tier.waterVolumeLiters / 1000)}kL` : `${tier.waterVolumeLiters}L`}
      </text>
    </svg>
  );

  return (
    <div
      className={`relative rounded-xl shrink-0 border border-teal-200/20 overflow-hidden flex items-center justify-center ${className}`}
      style={{
        width: finalW,
        height: finalH,
        background:
          tier.tier >= 10
            ? 'radial-gradient(circle at 50% 45%, #312e8155 0%, #090b1d 78%)'
            : 'radial-gradient(circle at 50% 45%, #0e749040 0%, #071b27 78%)',
      }}
      title={tier.name}
    >
      <AquariumSpriteCanvas
        spriteId={tier.id}
        width={finalW}
        height={finalH}
        padding={3}
        title={tier.name}
        fallback={fallbackSvg}
      />
    </div>
  );
};
