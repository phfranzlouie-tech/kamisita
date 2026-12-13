import type { Placement } from "@/db";

export const AREA_BOX = {
  front: { x: 122, y: 100, w: 156, h: 210 },
  back: { x: 122, y: 90, w: 156, h: 220 },
  left_sleeve: { x: 150, y: 110, w: 100, h: 110 },
  right_sleeve: { x: 150, y: 110, w: 100, h: 110 },
} as const;

type Shape = "crew" | "vneck" | "longsleeve" | string;
const body = (shape: Shape) => (shape === "longsleeve"
  ? "M140 40 L62 78 L18 372 L70 384 L100 178 L100 412 L300 412 L300 178 L330 384 L382 372 L338 78 L260 40"
  : "M140 40 L62 80 L12 172 L64 198 L100 152 L100 412 L300 412 L300 152 L336 198 L388 172 L338 80 L260 40");
const neck = (shape: Shape, view: string) => {
  if (view === "back") return "Q200 62 140 40 Z";
  return shape === "vneck" ? "L200 112 L140 40 Z" : "Q200 96 140 40 Z";
};

function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Renders a shirt silhouette tinted with `color`, plus any designs overlaid at their placement. Used by the editor and as thumbnails. */
export function ShirtSVG({ shape, color, view, designUrl, placements, aspect = 1, showBox = false, className }: {
  shape: Shape; color: string; view: "front" | "back" | "left_sleeve" | "right_sleeve";
  designUrl?: string; placements?: Placement[]; aspect?: number; showBox?: boolean; className?: string;
}) {
  const id = `g${view}${color.replace("#", "")}`;
  const box = AREA_BOX[view];
  const pl = placements?.find((p) => p.area === view);
  const dw = pl ? pl.w * box.w : 0, dh = dw / aspect;
  const dark = parseInt(color.replace("#", ""), 16) < 0x666666;
  const isSleeve = view === "left_sleeve" || view === "right_sleeve";
  return (
    <svg viewBox="0 0 400 440" className={className} role="img" aria-label={`${view} view`}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor={shade(color, -0.07)} /><stop offset=".5" stopColor={color} /><stop offset="1" stopColor={shade(color, -0.1)} />
        </linearGradient>
        <clipPath id={`c${id}`}><rect x={box.x} y={box.y} width={box.w} height={box.h} /></clipPath>
      </defs>
      {isSleeve ? (
        <g>
          <path d="M70 50 L330 30 L350 400 L50 410 Z" fill={`url(#${id})`} stroke="rgba(0,0,0,.25)" strokeWidth="2" />
          <path d="M50 410 L350 400" stroke={dark ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.18)"} strokeWidth="10" />
        </g>
      ) : (
        <g>
          <path d={`${body(shape)} ${neck(shape, view)}`} fill={`url(#${id})`} stroke="rgba(0,0,0,.28)" strokeWidth="2" strokeLinejoin="round" />
          <path d={shape === "vneck" && view === "front" ? "M140 40 L200 112 L260 40" : view === "back" ? "M140 40 Q200 62 260 40" : "M140 40 Q200 96 260 40"} fill="none" stroke={dark ? "rgba(255,255,255,.28)" : "rgba(0,0,0,.25)"} strokeWidth="6" strokeLinecap="round" />
          <path d="M100 400 H300" stroke="rgba(0,0,0,.12)" strokeWidth="2" />
        </g>
      )}
      {showBox && <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke={dark ? "#fff" : "#2f5d3a"} strokeDasharray="5 5" strokeWidth="1.5" opacity=".7" />}
      {designUrl && pl && (
        <g clipPath={showBox ? undefined : `url(#c${id})`}>
          <image href={designUrl} x={box.x + pl.cx * box.w - dw / 2} y={box.y + pl.cy * box.h - dh / 2} width={dw} height={dh} preserveAspectRatio="xMidYMid meet" />
        </g>
      )}
    </svg>
  );
}
