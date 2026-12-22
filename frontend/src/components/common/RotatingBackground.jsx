import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import heroBg from '../../assets/hero-bg.jpg';
import workersBg from '../../assets/workers-bg.jpg';
import ctaBg from '../../assets/cta-bg.jpg';
import authBg from '../../assets/auth-bg.jpg';
import skilledBg from '../../assets/skilled-bg.jpg';

const HERO_SLIDES = [
  {
    src: heroBg,
    alt: 'Construction workers collaborating on a modern building slab',
    label: 'Construction & Masonry',
    accent: 'from-orange-500/35 via-slate-900/50 to-indigo-600/35',
  },
  {
    src: ctaBg,
    alt: 'Golden sunrise over lush agricultural farmland',
    label: 'Agriculture & Farming',
    accent: 'from-amber-500/35 via-slate-900/45 to-emerald-600/35',
  },
  {
    src: authBg,
    alt: 'Skilled welder working with glowing sparks',
    label: 'Welding & Fabrication',
    accent: 'from-rose-500/35 via-slate-900/50 to-amber-500/35',
  },
  {
    src: workersBg,
    alt: 'Team of engineers and labourers inspecting a site',
    label: 'Site Teams & Contractors',
    accent: 'from-sky-500/35 via-slate-900/50 to-teal-500/35',
  },
  {
    src: skilledBg,
    alt: 'Skilled technician operating industrial equipment',
    label: 'Electrical & Technical',
    accent: 'from-violet-500/35 via-slate-900/50 to-cyan-500/35',
  },
];

const RotatingBackground = ({
  slides = HERO_SLIDES,
  intervalMs = 4500,
  showControls = true,
  className = '',
  children,
}) => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [paused, slides.length, intervalMs]);

  const goPrev = () => setActive((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActive((prev) => (prev + 1) % slides.length);

  const current = slides[active];

  return (
    <section
      className={`relative overflow-hidden bg-slate-950 text-white ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Crossfading Colorful Background Images */}
      {slides.map((slide, idx) => {
        const isActive = idx === active;
        return (
          <div
            key={slide.label + idx}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!isActive}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              className={`w-full h-full object-cover object-center saturate-125 contrast-105 ${
                isActive ? 'yr-ken-burns' : ''
              }`}
            />
          </div>
        );
      })}

      {/* Vibrant Color-Tinted Atmospheric Scrim for High Readability */}
      <div
        className={`absolute inset-0 z-[1] bg-gradient-to-br transition-all duration-1000 ${current.accent}`}
      />
      <div
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,12,20,0.48) 0%, rgba(10,12,20,0.58) 55%, rgba(10,12,20,0.82) 100%)',
        }}
      />

      {/* Foreground Content */}
      <div className="relative z-10">{children}</div>

      {/* Controls & Slide Indicators */}
      {showControls && slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous background slide"
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full items-center justify-center bg-black/45 hover:bg-black/75 border border-white/25 text-white backdrop-blur-md transition cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next background slide"
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full items-center justify-center bg-black/45 hover:bg-black/75 border border-white/25 text-white backdrop-blur-md transition cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="relative z-20 pb-5 flex flex-wrap items-center justify-center gap-3 px-4">
            <span className="text-[11px] font-semibold tracking-wider uppercase px-3 py-1 rounded-full bg-black/45 border border-white/20 backdrop-blur-md text-white/90">
              {current.label}
            </span>
            <div className="flex items-center gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setActive(idx)}
                  aria-label={`Show ${s.label}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === active
                      ? 'w-8 bg-white shadow-sm'
                      : 'w-2 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default RotatingBackground;
