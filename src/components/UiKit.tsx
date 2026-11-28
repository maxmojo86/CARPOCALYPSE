import React, { useEffect, useState } from 'react';
import {
  HUD_CHROME_SPRITES,
  HudChromeId,
  HudIconId,
  ViewportUiSheetKey,
} from '../data/viewportUiManifest';
import { viewportUiAtlasManager } from '../rendering/ViewportUiAtlasManager';

/**
 * Subscribe to a viewport-UI sheet so components smoothly upgrade from
 * CSS/Lucide fallback to illustrated atlas art the moment the single sheet decodes.
 */
export function useViewportUiSheet(sheetKey: ViewportUiSheetKey): boolean {
  const [loaded, setLoaded] = useState(
    () => viewportUiAtlasManager.getSheetStatus(sheetKey) === 'loaded'
  );

  useEffect(() => {
    const check = () => {
      setLoaded(viewportUiAtlasManager.getSheetStatus(sheetKey) === 'loaded');
    };
    const unsub = viewportUiAtlasManager.subscribeSheet(sheetKey, check);
    check();
    return unsub;
  }, [sheetKey]);

  return loaded;
}

/**
 * Build CSS 9-slice border-image inline style for any HUD chrome sprite.
 * Preserves sharp corners and metallic rivets across arbitrary panel sizes.
 */
export function buildNineSliceStyle(
  chromeId: HudChromeId,
  loaded: boolean,
  borderScale = 1
): React.CSSProperties | undefined {
  if (!loaded) return undefined;
  const url = viewportUiAtlasManager.getChromeSliceUrl(chromeId);
  if (!url) return undefined;
  const { nineSlice } = HUD_CHROME_SPRITES[chromeId];
  const [bt, br, bb, bl] = nineSlice.borderWidth;
  return {
    boxSizing: 'border-box',
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderWidth: `${Math.round(bt * borderScale)}px ${Math.round(br * borderScale)}px ${Math.round(bb * borderScale)}px ${Math.round(bl * borderScale)}px`,
    borderImageSource: `url(${url})`,
    borderImageSlice: `${nineSlice.top} ${nineSlice.right} ${nineSlice.bottom} ${nineSlice.left} fill`,
    borderImageOutset: 0,
    borderImageRepeat: 'stretch',
    backgroundColor: 'transparent',
  };
}

interface UiIconProps {
  id: HudIconId;
  size?: number;
  className?: string;
  alt?: string;
  fallback?: React.ReactNode;
}

/**
 * Illustrated toolbar/HUD icon from toolbar_and_hud_icons.png (single-load cached).
 * Falls back cleanly to the provided Lucide icon while loading or if unavailable.
 */
export const UiIcon: React.FC<UiIconProps> = ({
  id,
  size = 20,
  className = '',
  alt = '',
  fallback = null,
}) => {
  const loaded = useViewportUiSheet('toolbar_and_hud_icons');
  const url = loaded ? viewportUiAtlasManager.getIconSliceUrl(id) : null;

  if (!url) {
    return <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>{fallback}</span>;
  }

  return (
    <img
      src={url}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`object-contain shrink-0 select-none pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] ${className}`}
    />
  );
};

interface UiIconSocketProps {
  children: React.ReactNode;
  size?: number;
  active?: boolean;
  className?: string;
}

/**
 * Circular metallic socket (`icon_socket`) that cradles HUD or toolbar icons.
 */
export const UiIconSocket: React.FC<UiIconSocketProps> = ({
  children,
  size = 36,
  active = false,
  className = '',
}) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const socketUrl = loaded ? viewportUiAtlasManager.getChromeSliceUrl('icon_socket') : null;

  return (
    <span
      style={
        socketUrl
          ? {
              width: size,
              height: size,
              backgroundImage: `url(${socketUrl})`,
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
            }
          : { width: size, height: size }
      }
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full transition-transform ${
        !socketUrl ? 'bg-[#0c2633] border border-cyan-300/30' : ''
      } ${
        active
          ? 'ring-2 ring-cyan-300/80 shadow-[0_0_12px_rgba(56,189,248,0.45)] scale-105'
          : ''
      } ${className}`}
    >
      {children}
    </span>
  );
};

interface UiNineSlicePanelProps extends React.HTMLAttributes<HTMLDivElement> {
  chrome: HudChromeId;
  borderScale?: number;
  fallbackClassName?: string;
  children: React.ReactNode;
}

/**
 * Resizable 9-slice UI container backed by hud_panels_and_controls.png.
 * Retains clean Tailwind fallback styling while the sheet is loading.
 */
export const UiNineSlicePanel: React.FC<UiNineSlicePanelProps> = ({
  chrome,
  borderScale = 1,
  fallbackClassName = 'rounded-2xl bg-[#071822]/96 border border-teal-200/20 shadow-2xl',
  className = '',
  style,
  children,
  ...rest
}) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const sliceStyle = buildNineSliceStyle(chrome, loaded, borderScale);

  return (
    <div
      {...rest}
      style={sliceStyle ? { ...sliceStyle, ...style } : style}
      className={`${sliceStyle ? 'drop-shadow-[0_14px_30px_rgba(0,0,0,0.62)]' : fallbackClassName} ${className}`}
    >
      {children}
    </div>
  );
};

interface UiButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'accent' | 'danger' | 'compact';
  active?: boolean;
  children: React.ReactNode;
}

/**
 * Interactive 9-slice button utilizing button_default, button_hover, button_pressed,
 * and button_disabled artwork while preserving accessible keyboard focus & disabled states.
 */
export const UiButton: React.FC<UiButtonProps> = ({
  variant = 'default',
  active = false,
  disabled = false,
  className = '',
  style,
  onMouseEnter,
  onMouseLeave,
  onMouseDown,
  onMouseUp,
  children,
  ...rest
}) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const chromeId: HudChromeId = disabled
    ? 'button_disabled'
    : pressed
    ? 'button_pressed'
    : hovered || active
    ? 'button_hover'
    : 'button_default';

  const borderScale = variant === 'compact' ? 0.72 : 0.86;
  const sliceStyle = buildNineSliceStyle(chromeId, loaded, borderScale);

  const fallbackTone = disabled
    ? 'bg-slate-800/90 text-slate-500 border border-slate-700/60'
    : variant === 'danger'
    ? 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border border-rose-400/40'
    : active || variant === 'accent'
    ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 border border-cyan-200/50'
    : 'bg-[#0f2c3c] hover:bg-[#174156] text-slate-100 border border-cyan-300/30';

  const textTone = disabled
    ? 'text-slate-400 cursor-not-allowed'
    : variant === 'danger'
    ? 'text-rose-200 cursor-pointer'
    : hovered || active || variant === 'accent'
    ? 'text-slate-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] cursor-pointer'
    : 'text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] cursor-pointer';

  const sizePad =
    variant === 'compact'
      ? 'px-1.5 py-0.5 min-h-[30px] min-w-[38px]'
      : 'px-2.5 py-0.5 min-h-[36px] min-w-[44px]';

  return (
    <button
      {...rest}
      disabled={disabled}
      onMouseEnter={(e) => {
        setHovered(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        setPressed(false);
        onMouseLeave?.(e);
      }}
      onMouseDown={(e) => {
        if (!disabled) setPressed(true);
        onMouseDown?.(e);
      }}
      onMouseUp={(e) => {
        setPressed(false);
        onMouseUp?.(e);
      }}
      style={sliceStyle ? { ...sliceStyle, ...style } : style}
      className={`box-border inline-flex items-center justify-center gap-1.5 font-semibold leading-tight shrink-0 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
        pressed && !disabled ? 'translate-y-[1px]' : ''
      } ${sliceStyle ? `${sizePad} ${textTone}` : `rounded-lg px-3 py-1.5 ${fallbackTone}`} ${className}`}
    >
      {children}
    </button>
  );
};

interface UiTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
  children: React.ReactNode;
}

/**
 * Symmetrical beveled tab button backed by `tab_idle` and `tab_selected` 9-slice sprites.
 */
export const UiTab: React.FC<UiTabProps> = ({
  selected,
  className = '',
  style,
  children,
  ...rest
}) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const sliceStyle = buildNineSliceStyle(selected ? 'tab_selected' : 'tab_idle', loaded, 0.78);

  return (
    <button
      {...rest}
      aria-selected={selected}
      style={sliceStyle ? { ...sliceStyle, ...style } : style}
      className={`box-border inline-flex items-center justify-center gap-1.5 text-xs font-semibold leading-tight whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        sliceStyle
          ? selected
            ? 'px-2 py-0.5 min-h-[34px] text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
            : 'px-2 py-0.5 min-h-[34px] text-slate-300 hover:text-white'
          : selected
          ? 'px-3 py-1.5 min-h-[34px] rounded-lg bg-teal-500 text-slate-950'
          : 'px-3 py-1.5 min-h-[34px] rounded-lg bg-[#0e2634] text-slate-300 hover:text-white'
      } ${className}`}
    >
      {children}
    </button>
  );
};

interface UiMeterProps {
  /** 0..100 live percentage value */
  value: number;
  /** Fill color (hex or CSS color) — rendered inside the `meter_track` housing */
  color?: string;
  height?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * Live progress/status meter framed by `meter_track` (9-slice).
 * Renders a separate dynamically clipped fill bar inside the track bounds
 * so live simulation values always reflect real state.
 */
export const UiMeter: React.FC<UiMeterProps> = ({
  value,
  color = '#22d3ee',
  height = 14,
  className = '',
  ariaLabel,
}) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const sliceStyle = buildNineSliceStyle('meter_track', loaded, 0.7);
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={
        sliceStyle
          ? { ...sliceStyle, height: Math.max(14, height) }
          : { height: Math.max(8, height - 4) }
      }
      className={`relative w-full overflow-hidden ${
        sliceStyle ? '' : 'rounded-full bg-slate-900/90 border border-cyan-400/25'
      } ${className}`}
    >
      <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-950/55">
        <div
          className="h-full rounded-full transition-all duration-200 relative"
          style={{
            width: `${clamped}%`,
            background: `linear-gradient(180deg, ${color} 0%, ${color}cc 60%, ${color}88 100%)`,
            boxShadow: clamped > 2 ? `0 0 8px ${color}88` : 'none',
          }}
        >
          <div className="absolute inset-x-0 top-0 h-[40%] bg-white/30 rounded-full" />
        </div>
      </div>
    </div>
  );
};

interface UiPriceCapsuleProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Price & balance badge framed by `price_capsule` 9-slice art.
 */
export const UiPriceCapsule: React.FC<UiPriceCapsuleProps> = ({ children, className = '' }) => {
  const loaded = useViewportUiSheet('hud_panels_and_controls');
  const sliceStyle = buildNineSliceStyle('price_capsule', loaded, 0.74);

  return (
    <span
      style={sliceStyle}
      className={`box-border inline-flex items-center justify-center gap-1.5 font-mono-num text-xs font-semibold leading-none whitespace-nowrap shrink-0 ${
        sliceStyle
          ? 'text-amber-200 px-1 py-0.5 min-h-[28px]'
          : 'px-2.5 py-1 min-h-[28px] rounded-full bg-slate-900/90 border border-amber-400/35 text-amber-300'
      } ${className}`}
    >
      {children}
    </span>
  );
};
