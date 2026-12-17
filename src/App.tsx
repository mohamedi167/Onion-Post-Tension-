import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedCounter } from './components/AnimatedCounter';
import type { CutawayMode, TensionSceneState } from './components/TensionCanvas';
import { TopBar } from './components/TopBar';
import { CONTENT, Language } from './data/content';

gsap.registerPlugin(ScrollTrigger);

const TensionCanvas = lazy(() =>
  import('./components/TensionCanvas').then((m) => ({ default: m.TensionCanvas }))
);

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [cutawayMode, setCutawayMode] = useState<CutawayMode>('compare');
  const [activeProjectIndex, setActiveProjectIndex] = useState<number | null>(0);
  const [activeProcessStep, setActiveProcessStep] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [scrolledPastHero, setScrolledPastHero] = useState<boolean>(false);

  const lenisRef = useRef<Lenis | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const flyingLogoRef = useRef<HTMLButtonElement>(null);
  const heroLogoPlaceholderRef = useRef<HTMLDivElement>(null);
  const titleLockupRef = useRef<HTMLDivElement>(null);

  const sceneStateRef = useRef<TensionSceneState>({
    scrollProgress: 0,
    cutawayMode: 'compare',
    activeProjectIndex: 0,
    activeProcessStep: 0,
    isRtl: false,
    reducedMotion: false,
    manualTensionBoost: 0,
  });

  const t = CONTENT[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReducedMotion(mq.matches);
      sceneStateRef.current.reducedMotion = mq.matches;
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    sceneStateRef.current.isRtl = isRtl;
  }, [lang, isRtl]);

  useEffect(() => {
    sceneStateRef.current.cutawayMode = cutawayMode;
  }, [cutawayMode]);

  useEffect(() => {
    sceneStateRef.current.activeProjectIndex = activeProjectIndex;
  }, [activeProjectIndex]);

  useEffect(() => {
    sceneStateRef.current.activeProcessStep = activeProcessStep;
  }, [activeProcessStep]);

  // Smooth, fast flying 360° logo positioning on scroll (downward & shrinking)
  const updateFlyingLogoTransform = useCallback(() => {
    const logoEl = flyingLogoRef.current;
    const anchorEl = heroLogoPlaceholderRef.current;
    if (!logoEl || !anchorEl) return;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const transitionDist = 260;
    const rawT = Math.min(1, Math.max(0, scrollY / transitionDist));
    // Fast cubic ease-out so it feels responsive & fluid
    const p = 1 - Math.pow(1 - rawT, 2.4);

    const anchorRect = anchorEl.getBoundingClientRect();
    const startSize = anchorRect.width || 168;
    const endScale = 48 / startSize; // ~48px compact floating emblem

    const startX = anchorRect.left;
    const startY = Math.max(72, anchorRect.top);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = vw < 640 ? 16 : 28;
    const compactSize = startSize * endScale;
    const targetX = isRtl ? vw - margin - compactSize : margin;
    const targetY = vh - margin - compactSize;

    // Account for transform-origin: top left
    const curX = startX + (targetX - startX) * p;
    const curY = startY + (targetY - startY) * p;
    const curScale = 1 + (endScale - 1) * p;

    logoEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(${curScale.toFixed(3)})`;

    if (titleLockupRef.current) {
      const fade = Math.max(0, 1 - rawT * 1.45);
      titleLockupRef.current.style.opacity = fade.toFixed(3);
      titleLockupRef.current.style.transform = `translate3d(0, ${(-rawT * 14).toFixed(1)}px, 0)`;
    }
  }, [isRtl]);

  useEffect(() => {
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.15,
      easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
      smoothWheel: !reducedMotion,
    });
    lenisRef.current = lenis;

    const handleScrollUpdate = () => {
      ScrollTrigger.update();
      const sy = window.scrollY || 0;
      setScrolledPastHero(sy > 160);
      updateFlyingLogoTransform();
    };

    lenis.on('scroll', handleScrollUpdate);
    window.addEventListener('scroll', handleScrollUpdate, { passive: true });
    window.addEventListener('resize', updateFlyingLogoTransform, { passive: true });
    updateFlyingLogoTransform();

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: mainRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          sceneStateRef.current.scrollProgress = self.progress;
        },
      });

      ScrollTrigger.create({
        trigger: '#process',
        start: 'top 65%',
        end: 'bottom 45%',
        onUpdate: (self) => {
          const step = Math.min(3, Math.floor(self.progress * 4));
          setActiveProcessStep(step);
        },
      });
    }, mainRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerCallback);
      window.removeEventListener('scroll', handleScrollUpdate);
      window.removeEventListener('resize', updateFlyingLogoTransform);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion, updateFlyingLogoTransform]);

  useEffect(() => {
    updateFlyingLogoTransform();
  }, [lang, updateFlyingLogoTransform]);

  const handleNavigate = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const pulseTensionBoost = useCallback(() => {
    sceneStateRef.current.manualTensionBoost = 1;
    window.setTimeout(() => {
      sceneStateRef.current.manualTensionBoost = 0;
    }, 850);
  }, []);

  return (
    <div ref={mainRef} className="relative min-h-screen bg-[#0D0A0F] text-[#FAF5EF]">
      {/* Golden Hour Sunset Atmospheric Underlay + Blueprint Grid */}
      <div className="fixed inset-0 z-0 sunset-atmosphere pointer-events-none" aria-hidden="true" />
      <div className="fixed inset-0 z-0 blueprint-grid pointer-events-none" aria-hidden="true" />

      {/* 3D Continuous Tendon Scene */}
      <Suspense fallback={null}>
        <TensionCanvas sceneStateRef={sceneStateRef} />
      </Suspense>

      {/* Flying 360-Degree Spinning Transparent PNG Onion Logo (interlocks on load, glides down & shrinks on scroll) */}
      <button
        ref={flyingLogoRef}
        type="button"
        onClick={() => handleNavigate('hero')}
        aria-label={t.brandFull}
        style={{ perspective: '950px', transformOrigin: 'top left' }}
        className="fixed top-0 left-0 z-50 w-[144px] h-[144px] sm:w-[168px] sm:h-[168px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <div className="relative w-full h-full logo-spin-360">
          {[
            'polygon(0% 0%, 28% 0%, 28% 78%, 0% 78%)',
            'polygon(28% 0%, 44% 0%, 44% 78%, 28% 78%)',
            'polygon(44% 0%, 56% 0%, 56% 78%, 44% 78%)',
            'polygon(56% 0%, 72% 0%, 72% 78%, 56% 78%)',
            'polygon(72% 0%, 100% 0%, 100% 78%, 72% 78%)',
            'polygon(0% 78%, 100% 78%, 100% 100%, 0% 100%)',
          ].map((clip, i) => (
            <img
              key={i}
              src="/assets/aistudio/ONION-LOGO-V21-1_db486086.png"
              alt={i === 2 ? t.brandFull : ''}
              aria-hidden={i !== 2}
              style={{ clipPath: clip }}
              className={`absolute inset-0 w-full h-full object-contain onion-logo-illuminated strand-gather-${i}`}
              referrerPolicy="no-referrer"
            />
          ))}
        </div>
      </button>

      {/* Top Navigation Bar */}
      <TopBar
        lang={lang}
        content={t}
        scrolledPastHero={scrolledPastHero}
        onToggleLang={toggleLanguage}
        onNavigate={handleNavigate}
      />

      {/* Open, Unboxed Editorial Typography Over 3D Sunset World (Golden Ratio 1.618 : 1) */}
      <main className="relative z-10 pt-16">
        {/* 1. HERO SECTION */}
        <section
          id="hero"
          className="min-h-[calc(100vh-4rem)] flex items-center py-14 sm:py-24"
        >
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim">
              {/* Opening 360° Logo Anchor + Company Name Lockup */}
              <div className="flex flex-wrap items-center gap-6 mb-9">
                <div
                  ref={heroLogoPlaceholderRef}
                  className="w-[144px] h-[144px] sm:w-[168px] sm:h-[168px] shrink-0"
                  aria-hidden="true"
                />
                <div ref={titleLockupRef} className="transition-opacity duration-150">
                  <p className="font-display text-xl sm:text-2xl font-bold tracking-tight text-amber-200 mb-1">
                    {t.brandFull}
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[#D6C6BA]">
                    {t.hero.eyebrow}
                  </p>
                </div>
              </div>

              <h1 className="font-display text-[clamp(2.35rem,4.5vw,3.95rem)] font-bold leading-[1.12] tracking-tight text-white [text-wrap:balance] mb-6 max-w-2xl">
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-xl font-medium text-amber-300 mb-9 tabular-nums max-w-xl">
                {t.hero.stat}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="https://wa.me/201001783957"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 min-h-[44px] px-6 py-3 rounded-lg bg-[#EA580C] hover:bg-[#F59E0B] text-white font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0 shadow-[0_8px_28px_rgba(234,88,12,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{t.hero.whatsappCta}</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleNavigate('projects')}
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-lg border border-amber-400/40 hover:border-amber-300 text-[#FAF5EF] hover:text-amber-200 font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <span>{t.hero.projectsCta}</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              <p className="mt-10 pt-5 border-t border-amber-200/15 text-xs sm:text-sm text-[#CBB9AC] max-w-xl">
                {t.hero.cableHint}
              </p>
            </div>

            <div className="hidden lg:block min-h-[420px]" aria-hidden="true" />
          </div>
        </section>

        {/* 2. WHAT IS A PT SLAB SECTION */}
        <section id="pt-slab" className="min-h-[92vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-3">
                {t.ptSlab.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance] mb-5">
                {t.ptSlab.title}
              </h2>
              <p className="text-base sm:text-lg text-[#E6DAD0] leading-relaxed mb-8">
                {t.ptSlab.explanation}
              </p>

              {/* Interactive Cutaway Mode Switcher */}
              <div
                role="group"
                aria-label="3D Cutaway Comparison Mode"
                className="inline-flex flex-wrap items-center gap-2 mb-8 pb-2 border-b border-amber-200/15"
              >
                {(['compare', 'rc', 'pt'] as CutawayMode[]).map((mode) => {
                  const active = cutawayMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setCutawayMode(mode);
                        pulseTensionBoost();
                      }}
                      className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        active
                          ? 'bg-[#EA580C] text-white'
                          : 'text-[#D6C6BA] hover:text-amber-300'
                      }`}
                    >
                      {t.ptSlab.modes[mode]}
                    </button>
                  );
                })}
              </div>

              {/* Open Unboxed Comparison Legend */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-9 pb-8 border-b border-amber-200/15">
                <div
                  className={`transition-opacity ${
                    cutawayMode === 'rc' || cutawayMode === 'compare' ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <p className="text-sm sm:text-base font-semibold text-white mb-1.5">
                    {t.ptSlab.compareLabels.rcTitle}
                  </p>
                  <p className="text-xs sm:text-sm text-[#CBB9AC] leading-relaxed">
                    {t.ptSlab.compareLabels.rcNote}
                  </p>
                </div>

                <div
                  className={`transition-opacity ${
                    cutawayMode === 'pt' || cutawayMode === 'compare' ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <p className="text-sm sm:text-base font-semibold text-amber-300 mb-1.5">
                    {t.ptSlab.compareLabels.ptTitle}
                  </p>
                  <p className="text-xs sm:text-sm text-[#E6DAD0] leading-relaxed">
                    {t.ptSlab.compareLabels.ptNote}
                  </p>
                </div>
              </div>

              {/* 3 Benefits */}
              <ul className="space-y-4">
                {t.ptSlab.benefits.map((benefit, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm sm:text-base text-[#FAF5EF]">
                    <Check className="w-4 h-4 mt-1 text-amber-400 shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden lg:block min-h-[420px]" aria-hidden="true" />
          </div>
        </section>

        {/* 3. SERVICES SECTION */}
        <section id="services" className="min-h-[92vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl space-y-8">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-2">
                  {t.services.eyebrow}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                  {t.services.title}
                </h2>
              </div>

              <div className="divide-y divide-amber-200/15">
                {t.services.cards.map((card) => (
                  <article
                    key={card.index}
                    onMouseEnter={pulseTensionBoost}
                    className="py-6 first:pt-2 transition-colors duration-150 group"
                  >
                    <h3 className="font-display text-lg sm:text-2xl font-bold text-white group-hover:text-amber-300 transition-colors mb-2">
                      <span className="font-mono-tech text-amber-400 me-2.5">{card.index}.</span>
                      {card.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#DFD3C9] leading-relaxed">
                      {card.description}
                    </p>
                  </article>
                ))}
              </div>

              {/* Additional Scope: Reinforced Concrete Works */}
              <div className="pt-6 border-t border-amber-400/35">
                <div className="flex items-center gap-2.5 mb-2">
                  <Wrench className="w-4 h-4 text-amber-300 shrink-0" />
                  <h3 className="font-display text-base sm:text-lg font-bold text-amber-200">
                    {t.services.additionalTitle}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-[#DFD3C9] leading-relaxed">
                  {t.services.additionalDescription}
                </p>
              </div>
            </div>

            <div className="hidden lg:block min-h-[420px]" aria-hidden="true" />
          </div>
        </section>

        {/* 4. SELECTED PROJECTS, 2026 */}
        <section id="projects" className="min-h-[95vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl space-y-8">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-2">
                  {t.projects.eyebrow}
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                    {t.projects.title}
                  </h2>
                  <p className="text-xs text-[#CBB9AC]">
                    {t.projects.illustrativeNote}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8 pt-2">
                {t.projects.items.map((project, idx) => {
                  const isActive = activeProjectIndex === idx;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        setActiveProjectIndex(idx);
                        pulseTensionBoost();
                      }}
                      onMouseEnter={() => setActiveProjectIndex(idx)}
                      className={`text-start pb-6 border-b transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isActive
                          ? 'border-amber-400'
                          : 'border-amber-200/15 hover:border-amber-300/60'
                      }`}
                    >
                      <p className="text-xs text-amber-300/90 mb-1.5">
                        {project.scopeTag}
                      </p>

                      <h3 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
                        {project.name}
                      </h3>

                      <div className="text-3xl sm:text-4xl font-bold text-amber-300 mb-2.5 tabular-nums">
                        <AnimatedCounter
                          target={project.areaNumber}
                          lang={lang}
                          reducedMotion={reducedMotion}
                        />{' '}
                        <span className="text-base font-medium text-[#CBB9AC]">
                          {t.projects.unit}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#DFD3C9] leading-relaxed">
                        {project.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden lg:block min-h-[420px]" aria-hidden="true" />
          </div>
        </section>

        {/* 5. WORK PROCESS */}
        <section id="process" className="min-h-[85vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-2">
                {t.process.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance] mb-10">
                {t.process.title}
              </h2>

              <ol className="divide-y divide-amber-200/15">
                {t.process.steps.map((step, idx) => {
                  const isActive = idx <= activeProcessStep;
                  return (
                    <li key={step.number}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProcessStep(idx);
                          pulseTensionBoost();
                        }}
                        className={`w-full text-start flex items-baseline gap-5 py-5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          isActive
                            ? 'text-white'
                            : 'text-[#A6968C] hover:text-white'
                        }`}
                      >
                        <span
                          className={`font-mono-tech text-base sm:text-lg font-bold shrink-0 ${
                            isActive ? 'text-amber-400' : 'text-[#877870]'
                          }`}
                        >
                          {step.number}
                        </span>
                        <span className="text-base sm:text-lg font-medium leading-snug">
                          {step.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="hidden lg:block min-h-[380px]" aria-hidden="true" />
          </div>
        </section>

        {/* 6. ABOUT SECTION */}
        <section id="about" className="min-h-[90vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl space-y-8">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-2">
                  {t.about.eyebrow}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance] mb-4">
                  {t.about.title}
                </h2>
                <p className="text-base sm:text-lg text-[#E6DAD0] leading-relaxed">
                  {t.about.intro}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-amber-200/15">
                <div>
                  <h3 className="font-display text-lg font-bold text-amber-300 mb-2">
                    {t.about.visionTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-[#DFD3C9] leading-relaxed">
                    {t.about.visionText}
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-amber-300 mb-2">
                    {t.about.missionTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-[#DFD3C9] leading-relaxed">
                    {t.about.missionText}
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-amber-200/15">
                <h3 className="font-display text-base font-bold text-white mb-3">
                  {t.about.valuesTitle}
                </h3>
                <p className="text-sm sm:text-base font-semibold text-amber-300 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {t.about.values.map((val, idx) => (
                    <span key={val} className="inline-flex items-center gap-3">
                      <span>{val}</span>
                      {idx < t.about.values.length - 1 && (
                        <span className="text-amber-500/40" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              </div>

              <div className="pt-6 border-t border-amber-200/15">
                <div className="flex items-center gap-2.5 mb-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="font-display text-base font-bold text-white">
                    {t.about.qualityTitle}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-[#DFD3C9] leading-relaxed">
                  {t.about.qualityText}
                </p>
              </div>
            </div>

            <div className="hidden lg:block min-h-[400px]" aria-hidden="true" />
          </div>
        </section>

        {/* 7. CONTACT SECTION */}
        <section id="contact" className="min-h-[85vh] flex items-center py-20 sm:py-28">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-10 items-center">
            <div className="open-text-scrim max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-amber-400 mb-2">
                {t.contact.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance] mb-3">
                {t.contact.title}
              </h2>
              <p className="text-sm sm:text-base text-[#D6C6BA] mb-9">
                {t.contact.subtitle}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 mb-8 pb-8 border-b border-amber-200/15">
                <a
                  href="tel:+201001783957"
                  className="group flex items-start gap-3 transition-colors"
                >
                  <Phone className="w-4 h-4 text-amber-400 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-[#CBB9AC] mb-1">{t.contact.phoneLabel}</p>
                    <p
                      className="text-base font-semibold text-white group-hover:text-amber-300 font-mono-tech transition-colors"
                      dir="ltr"
                    >
                      +20 100 178 3957
                    </p>
                  </div>
                </a>

                <a
                  href="tel:+2035332430"
                  className="group flex items-start gap-3 transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#CBB9AC] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-[#CBB9AC] mb-1">{t.contact.landlineLabel}</p>
                    <p
                      className="text-base font-semibold text-white group-hover:text-amber-300 font-mono-tech transition-colors"
                      dir="ltr"
                    >
                      03 5332430
                    </p>
                  </div>
                </a>

                <a
                  href="mailto:info@onionpts.com"
                  className="group flex items-start gap-3 transition-colors"
                >
                  <Mail className="w-4 h-4 text-amber-400 mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-[#CBB9AC] mb-1">{t.contact.emailLabel}</p>
                    <p
                      className="text-base font-semibold text-white group-hover:text-amber-300 transition-colors"
                      dir="ltr"
                    >
                      info@onionpts.com
                    </p>
                  </div>
                </a>

                <a
                  href="https://www.onionpts.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 transition-colors"
                >
                  <Globe className="w-4 h-4 text-[#CBB9AC] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-[#CBB9AC] mb-1">{t.contact.websiteLabel}</p>
                    <p
                      className="text-base font-semibold text-white group-hover:text-amber-300 transition-colors"
                      dir="ltr"
                    >
                      www.onionpts.com
                    </p>
                  </div>
                </a>
              </div>

              <div className="flex items-center gap-2.5 text-sm sm:text-base text-[#E6DAD0] mb-8">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {t.contact.locationLabel}: {t.contact.locationValue}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="https://wa.me/201001783957"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 min-h-[44px] px-6 py-3 rounded-lg bg-[#EA580C] hover:bg-[#F59E0B] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 shadow-[0_8px_28px_rgba(234,88,12,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{t.contact.whatsappButton}</span>
                </a>

                <a
                  href="https://onionpts.com/assets/documents/onion-PTS-Profile.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-3 rounded-lg border border-amber-400/40 hover:border-amber-300 text-[#FAF5EF] hover:text-amber-200 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t.contact.profileButton}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </a>

                <a
                  href="/assets/aistudio/onion-PTS-Profile_8c6e5dd0.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-3 py-3 text-[#CBB9AC] hover:text-amber-300 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.contact.profileLocalLabel}</span>
                </a>
              </div>
            </div>

            <div className="hidden lg:block min-h-[380px]" aria-hidden="true" />
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="relative z-10 border-t border-amber-200/15 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#CBB9AC] open-text-scrim">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/ONION-LOGO-V21-1_db486086.png"
                alt="Onion Post Tension Solution"
                className="w-full h-full object-contain onion-logo-illuminated"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="font-semibold text-white">{t.brandFull}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="mailto:info@onionpts.com"
              className="hover:text-amber-300 transition-colors"
              dir="ltr"
            >
              info@onionpts.com
            </a>
            <span className="text-amber-500/40" aria-hidden="true">
              ·
            </span>
            <span>{t.footer.copyright}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
