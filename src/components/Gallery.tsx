"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Placeholder } from "./Placeholder";

export type GalleryShot = {
  label: string;
  alt?: boolean; // darker placeholder fill, for on-body slots
  src?: string; // the photo; the labelled placeholder shows until there is one
  styled?: boolean; // made in the admin studio: shows a small "Digitally styled" note
};

// Desktop: images stacked in a column. Mobile: swipe gallery with a counter.
export function Gallery({ shots, alt = "" }: { shots: GalleryShot[]; alt?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="pdp-gallery-wrap">
      <div className="pdp-gallery" ref={ref} onScroll={onScroll}>
        {shots.map((s, i) =>
          s.src ? (
            <div className="photo" key={s.label}>
              <Image
                src={s.src}
                alt={s.styled ? `${alt}, worn` : alt}
                width={1200}
                height={1500}
                sizes="(max-width: 860px) 100vw, 60vw"
                priority={i === 0}
              />
              {s.styled && <span className="photo-note t-label">Digitally styled</span>}
            </div>
          ) : (
            <Placeholder key={s.label} label={s.label} alt={s.alt} />
          ),
        )}
      </div>
      <span className="pdp-counter t-label muted" aria-hidden>
        {index + 1} / {shots.length}
      </span>
    </div>
  );
}
