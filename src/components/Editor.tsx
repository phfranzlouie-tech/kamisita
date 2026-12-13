"use client";
import { useRef, useState, useEffect } from "react";
import type { Placement } from "@/db";
import { AREA_BOX, ShirtSVG } from "./ShirtSVG";
import { AREA_LABEL, AREAS } from "@/lib/constants";

type Area = (typeof AREAS)[number];
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const defaultPlacement = (area: Area): Placement =>
  area === "front" ? { area, cx: 0.5, cy: 0.4, w: 0.6 } : area === "back" ? { area, cx: 0.5, cy: 0.35, w: 0.8 } : { area, cx: 0.5, cy: 0.5, w: 0.6 };

/** Interactive preview: drag the design, drag the corner handle (or use the slider) to resize. */
export function Editor({ shape, color, designUrl, placements, onChange, active, onActive }: {
  shape: string; color: string; designUrl?: string; placements: Placement[];
  onChange: (p: Placement[]) => void; active: Area; onActive: (a: Area) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [aspect, setAspect] = useState(1);
  const drag = useRef<null | { mode: "move" | "size"; sx: number; sy: number; p: Placement }>(null);

  useEffect(() => {
    if (!designUrl) return;
    const img = new Image();
    img.onload = () => setAspect(img.naturalWidth / img.naturalHeight || 1);
    img.src = designUrl;
  }, [designUrl]);

  const box = AREA_BOX[active];
  const pl = placements.find((p) => p.area === active);
  const update = (np: Placement) => onChange(placements.map((p) => (p.area === active ? np : p)));

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!; const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM()!.inverse());
  };
  const start = (mode: "move" | "size") => (e: React.PointerEvent) => {
    if (!pl) return; e.preventDefault(); e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const p = toSvg(e); drag.current = { mode, sx: p.x, sy: p.y, p: pl };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const p = toSvg(e); const dx = p.x - d.sx, dy = p.y - d.sy;
    if (d.mode === "move") update({ ...d.p, cx: clamp(d.p.cx + dx / box.w, 0, 1), cy: clamp(d.p.cy + dy / box.h, 0, 1) });
    else update({ ...d.p, w: clamp(d.p.w + (dx * 2) / box.w, 0.1, 1) });
  };
  const end = () => { drag.current = null; };

  const dw = pl ? pl.w * box.w : 0, dh = dw / aspect;
  const x = pl ? box.x + pl.cx * box.w - dw / 2 : 0, y = pl ? box.y + pl.cy * box.h - dh / 2 : 0;

  return (
    <div>
      <div role="tablist" className="mb-3 flex flex-wrap gap-2">
        {AREAS.map((a) => (
          <button key={a} role="tab" aria-selected={active === a} onClick={() => onActive(a)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active === a ? "bg-forest text-cream" : "bg-white text-forest ring-1 ring-forest/20 hover:ring-forest/50"}`}>
            {AREA_LABEL[a]}{placements.some((p) => p.area === a) ? " •" : ""}
          </button>
        ))}
      </div>
      <div className="relative rounded-2xl bg-gradient-to-b from-white to-sand p-2 ring-1 ring-forest/10 touch-none select-none">
        {/* base shirt, no design: the interactive layer below draws the design */}
        <ShirtSVG shape={shape} color={color} view={active} showBox className="w-full" />
        {designUrl && pl && (
          <svg ref={svgRef} viewBox="0 0 400 440" className="absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)]"
            onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
            <image href={designUrl} x={x} y={y} width={dw} height={dh} preserveAspectRatio="xMidYMid meet"
              style={{ cursor: "grab" }} onPointerDown={start("move")} />
            <rect x={x} y={y} width={dw} height={dh} fill="none" stroke="#c8641e" strokeWidth="1.5" strokeDasharray="4 3" pointerEvents="none" />
            <circle cx={x + dw} cy={y + dh} r="9" fill="#c8641e" stroke="#fff" strokeWidth="2" style={{ cursor: "nwse-resize" }} onPointerDown={start("size")} />
          </svg>
        )}
        {!designUrl && <p className="absolute inset-x-0 bottom-4 text-center text-sm text-forest/60">Choose a design to see it on your shirt</p>}
        {designUrl && !pl && <p className="absolute inset-x-0 bottom-4 text-center text-sm text-forest/70">Not printing on {AREA_LABEL[active].toLowerCase()} — tick it below to add the design</p>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-forest" checked={!!pl}
          onChange={(e) => onChange(e.target.checked ? [...placements, defaultPlacement(active)] : placements.filter((p) => p.area !== active))} disabled={!designUrl || (!!pl && placements.length === 1)} />
          Print on {AREA_LABEL[active].toLowerCase()}</label>
        {pl && <label className="flex flex-1 items-center gap-2 min-w-48">Size
          <input type="range" min={10} max={100} value={Math.round(pl.w * 100)} className="flex-1 accent-forest" onChange={(e) => update({ ...pl, w: Number(e.target.value) / 100 })} /></label>}
        {pl && <button className="text-clay underline" onClick={() => update(defaultPlacement(active))}>Reset position</button>}
      </div>
    </div>
  );
}
