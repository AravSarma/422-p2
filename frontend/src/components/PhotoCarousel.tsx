import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ApiClient, type GalleryPhoto } from "../services/ApiClient";
import { Card } from "./ui";

/** How long each photo stays up before auto-advancing. */
const AUTOPLAY_MS = 6000;
/** Horizontal drag distance (px) that counts as a swipe. */
const SWIPE_PX = 40;

/**
 * Homepage photo carousel. Photos and captions are managed by officers in the
 * dashboard's Gallery tab. Renders nothing when the gallery is empty or fails
 * to load, so the homepage never shows a broken section.
 */
export default function PhotoCarousel() {
  const [photos, setPhotos] = useState<GalleryPhoto[] | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const swipeStart = useRef<number | null>(null);

  useEffect(() => {
    ApiClient.fetchGallery()
      .then(setPhotos)
      .catch(() => setPhotos([]));
  }, []);

  const count = photos?.length ?? 0;
  const go = useCallback((delta: number) => setIndex((i) => (count ? (i + delta + count) % count : 0)), [count]);

  // Keep the index valid if the list shrinks.
  useEffect(() => {
    if (index >= count && count > 0) setIndex(0);
  }, [count, index]);

  // Auto-advance; restarts after every change so manual navigation gets a full interval.
  useEffect(() => {
    if (count < 2 || paused || reducedMotion) return;
    const t = window.setTimeout(() => go(1), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [index, count, paused, reducedMotion, go]);

  if (photos === null) {
    return (
      <Card title="Club gallery">
        <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-slate-100 sm:aspect-[16/9]" aria-hidden="true" />
      </Card>
    );
  }
  if (count === 0) return null;

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  }

  function onPointerDown(e: PointerEvent) {
    swipeStart.current = e.clientX;
  }

  function onPointerUp(e: PointerEvent) {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
  }

  return (
    <Card title="Club gallery">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Club photos"
        onKeyDown={onKeyDown}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
        }}
      >
        <div
          className="relative aspect-[4/3] w-full touch-pan-y select-none overflow-hidden rounded-lg bg-brand-900 sm:aspect-[16/9]"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipeStart.current = null)}
        >
          {photos.map((p, i) => {
            const active = i === index;
            const alt = p.caption || `Club photo ${i + 1} of ${count}`;
            return (
              <figure
                key={p.id}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}`}
                aria-hidden={!active}
                className={`absolute inset-0 m-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                  active ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              >
                {/* Blurred copy fills the frame so portrait and landscape photos both look intentional. */}
                <img
                  src={p.url}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
                />
                <img
                  src={p.url}
                  alt={alt}
                  draggable={false}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="relative h-full w-full object-contain"
                />
                {p.caption && (
                  <figcaption className="absolute inset-x-0 bottom-0 bg-[#dfe9e3]/85 px-3 py-1 text-center text-[11px] font-normal text-brand-900 sm:text-xs">
                    <span className="line-clamp-2">{p.caption}</span>
                  </figcaption>
                )}
              </figure>
            );
          })}

          {count > 1 && (
            <>
              <ArrowButton direction="prev" onClick={() => go(-1)} />
              <ArrowButton direction="next" onClick={() => go(1)} />
            </>
          )}
        </div>

        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === index}
                className="group flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                    i === index ? "w-5 bg-brand-700" : "w-2 bg-slate-300 group-hover:bg-slate-400"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

function ArrowButton({ direction, onClick }: { direction: "prev" | "next"; onClick: () => void }) {
  const isPrev = direction === "prev";
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={isPrev ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 ${isPrev ? "left-2 sm:left-3" : "right-2 sm:right-3"} flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-brand-900 shadow transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95 sm:h-10 sm:w-10`}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
        <path d={isPrev ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
