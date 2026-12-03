"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* The two flowing hero lines, drawn in the hero's real pixel size rather than
   a stretched viewBox, so the caption set along the first one keeps its shape.
   Points are authored on a 1440 x 800 canvas and scaled to fit. */
const ORBIT: [number, number][] = [
  // Runs from the lower left up and around towards the bust's ear,
  // so the caption reads upright along the top of the arc.
  [527, 630], [392, 610], [276, 550], [282, 470],
  [290, 380], [420, 322], [585, 318],
];
const TAIL: [number, number][] = [[880, 640], [990, 610], [1090, 565], [1210, 558]];

const CAPTION = "Necklaces ✦ Earrings ✦ Rings";
const FONT_PX = 11;
const MIN_FONT_PX = 9;

/* The hologram is centred and scaled to the hero's height. The hand is the wider
   of its two subjects: its left edge sits about 0.30 x the height left of centre
   (photo width 4.6 x 2/3 world units at u = 0.1, seen through a 28° camera at 8.2).
   The bust's head is narrower, so clearing the hand clears both. The extra margin
   covers the slow sway and the pointer tilt. */
const subjectLeft = (w: number, h: number) => w / 2 - 0.34 * h;

function toPath(pts: [number, number][], sx: number, sy: number) {
  const p = pts.map(([x, y]) => `${(x * sx).toFixed(1)} ${(y * sy).toFixed(1)}`);
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length; i += 3) d += ` C${p[i]} ${p[i + 1]} ${p[i + 2]}`;
  return d;
}

export function HeroCurves() {
  const ref = useRef<SVGSVGElement>(null);
  const orbitRef = useRef<SVGPathElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 800 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fit the caption between the arc's leftmost point (where it starts reading
  // upright) and the subject's edge, shrinking it a little if the gap is short.
  useLayoutEffect(() => {
    const path = orbitRef.current;
    const text = textRef.current;
    const tp = textPathRef.current;
    if (!path || !text || !tp) return;

    const total = path.getTotalLength();
    const limit = subjectLeft(size.w, size.h);
    let leftmost = 0;
    let minX = Infinity;
    for (let l = 0; l <= total; l += 2) {
      const { x } = path.getPointAtLength(l);
      if (x < minX) [minX, leftmost] = [x, l];
    }
    let end = total;
    for (let l = leftmost; l <= total; l += 2) {
      if (path.getPointAtLength(l).x >= limit) {
        end = l;
        break;
      }
    }

    text.style.fontSize = `${FONT_PX}px`;
    const room = end - leftmost;
    const length = text.getComputedTextLength();
    if (length > room) text.style.fontSize = `${Math.max(MIN_FONT_PX, (FONT_PX * room) / length)}px`;
    tp.setAttribute("startOffset", String(end));
  }, [size]);

  const sx = size.w / 1440;
  const sy = size.h / 800;

  return (
    <svg ref={ref} className="hh-curves" viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
      <path ref={orbitRef} id="hh-orbit" d={toPath(ORBIT, sx, sy)} />
      <path d={toPath(TAIL, sx, sy)} />
      <text ref={textRef} className="hh-orbit-text" dy="15">
        <textPath ref={textPathRef} href="#hh-orbit" textAnchor="end">
          {CAPTION}
        </textPath>
      </text>
    </svg>
  );
}
