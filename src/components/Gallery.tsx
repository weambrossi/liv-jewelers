"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Placeholder } from "./Placeholder";

export type GalleryShot = {
  src: string;
  label: string; // what the shot is, used in alt text and the thumbnail's name
  styled?: boolean; // made in the admin studio: shows a small "Digitally styled" note
};

// One square frame: swipe or scroll sideways, click the arrows or thumbnails, or use the arrow keys.
export function Gallery({ shots, alt = "", empty }: { shots: GalleryShot[]; alt?: string; empty: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  // Follow the slide that is in view, however it got there (swipe, trackpad, buttons).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setIndex(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [shots.length]);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + shots.length) % shots.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  if (!shots.length) {
    return (
      <div className="gal">
        <Placeholder label={empty} ratio="1 / 1" />
      </div>
    );
  }

  const many = shots.length > 1;

  return (
    <div className="gal" role="region" aria-roledescription="carousel" aria-label="Photos">
      <div className="gal-frame">
        <div
          className="gal-track"
          ref={track}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") (e.preventDefault(), go(index + 1));
            if (e.key === "ArrowLeft") (e.preventDefault(), go(index - 1));
          }}
        >
          {shots.map((s, i) => (
            <div
              className="gal-slide"
              key={s.src}
              data-i={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${shots.length}: ${s.label}`}
            >
              <Image
                src={s.src}
                alt={s.styled ? `${alt}, worn` : alt}
                fill
                sizes="(max-width: 860px) 100vw, 60vw"
                priority={i === 0}
              />
              {s.styled && <span className="photo-note t-label">Digitally styled</span>}
            </div>
          ))}
        </div>

        {many && (
          <>
            <button className="gal-arrow is-prev" onClick={() => go(index - 1)} aria-label="Previous photo">
              <Chevron />
            </button>
            <button className="gal-arrow is-next" onClick={() => go(index + 1)} aria-label="Next photo">
              <Chevron />
            </button>
            <span className="gal-count t-label" aria-live="polite">
              {index + 1} / {shots.length}
            </span>
          </>
        )}
      </div>

      {many && (
        <div className="gal-thumbs">
          {shots.map((s, i) => (
            <button
              key={s.src}
              className={`gal-thumb${i === index ? " is-on" : ""}`}
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}: ${s.label}`}
              aria-current={i === index}
            >
              <Image src={s.src} alt="" fill sizes="80px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Chevron() {
  return (
    <svg width="10" height="18" viewBox="0 0 10 18" aria-hidden>
      <path d="M1 1l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
