'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';

const images = [
  '/hero-urunler.webp',
  '/hero-enginar.webp',
  '/hero-bezelye.webp',
  '/hero-bamya.webp',
  '/hero-kereviz.webp',
  '/hero-sarimsak.webp',
  '/hero-garnitur.webp',
  '/hero-domates-biber.webp',
];

const SLIDE_COUNT = images.length;
const HERO_IMAGE_SIZES =
  '(max-width: 1024px) min(100vw, 640px), min(50vw, 640px)';

function wrapIndex(index: number): number {
  return (index + SLIDE_COUNT) % SLIDE_COUNT;
}

function getNextIndex(index: number): number {
  return wrapIndex(index + 1);
}

function getPreviousIndex(index: number): number {
  return wrapIndex(index - 1);
}

export default function HeroSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);
  const [fadeTransitionsEnabled, setFadeTransitionsEnabled] = useState(false);
  const [loadedIndices, setLoadedIndices] = useState<Set<number>>(
    () => new Set([0, getNextIndex(0)])
  );

  const markIndicesLoaded = useCallback((...indices: number[]) => {
    setLoadedIndices((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const index of indices) {
        if (!next.has(index)) {
          next.add(index);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    markIndicesLoaded(currentIndex, getNextIndex(currentIndex));
  }, [currentIndex, markIndicesLoaded]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setFadeTransitionsEnabled(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (isPaused || userInteracted) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => getNextIndex(prevIndex));
    }, 4000);

    return () => clearInterval(interval);
  }, [isPaused, userInteracted]);

  const goToSlide = (index: number) => {
    markIndicesLoaded(index, getNextIndex(index), getPreviousIndex(index));
    setCurrentIndex(index);
    setUserInteracted(true);
  };

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => {
      const nextIndex = getPreviousIndex(prevIndex);
      markIndicesLoaded(nextIndex, getPreviousIndex(nextIndex), getNextIndex(nextIndex));
      return nextIndex;
    });
    setUserInteracted(true);
  };

  const goToNext = () => {
    setCurrentIndex((prevIndex) => {
      const nextIndex = getNextIndex(prevIndex);
      markIndicesLoaded(nextIndex, getNextIndex(nextIndex), getPreviousIndex(nextIndex));
      return nextIndex;
    });
    setUserInteracted(true);
  };

  return (
    <div
      className="relative w-full aspect-square bg-white rounded-xl shadow-md overflow-hidden group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {Array.from(loadedIndices).map((index) => {
        const src = images[index];
        const isActive = index === currentIndex;
        const isFirstSlide = index === 0;
        const useFadeTransition = fadeTransitionsEnabled && !isFirstSlide;

        return (
          <div
            key={src}
            className={`absolute inset-0 ${
              useFadeTransition ? 'transition-opacity duration-1000' : ''
            } ${isActive ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={!isActive}
          >
            <Image
              src={src}
              alt={`Hero image ${index + 1}`}
              fill
              className="object-cover object-center"
              priority={isFirstSlide}
              fetchPriority={isFirstSlide ? 'high' : 'auto'}
              sizes={HERO_IMAGE_SIZES}
            />
          </div>
        );
      })}

      <button
        onClick={goToPrevious}
        className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white transition-opacity duration-300 hover:bg-black/50 active:scale-95 opacity-100 md:opacity-0 md:group-hover:opacity-100"
        aria-label="Previous slide"
      >
        <svg
          className="w-5 h-5 md:w-6 md:h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      <button
        onClick={goToNext}
        className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white transition-opacity duration-300 hover:bg-black/50 active:scale-95 opacity-100 md:opacity-0 md:group-hover:opacity-100"
        aria-label="Next slide"
      >
        <svg
          className="w-5 h-5 md:w-6 md:h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-2">
        {images.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`transition-all duration-300 rounded-full ${
              index === currentIndex
                ? 'w-2.5 h-2.5 bg-green-700'
                : 'w-2 h-2 bg-white/60 hover:bg-white/80'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
