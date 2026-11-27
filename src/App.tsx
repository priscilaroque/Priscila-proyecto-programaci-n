import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  List,
} from 'lucide-react';
import {
  EXPLORE_DEMON2K_ITEMS,
  SECTIONS,
  SIMULATION_META,
  TERMINAL_META,
  type AppView,
} from './data/researchContent';
import { DeMon2kProvider } from './context/DeMon2kContext';
import { SectionContent } from './components/SectionContent';
import { FullereneBurst, type FullereneParticle } from './components/FullereneBurst';

const PSYCHEDELIC_BG = '/src/assets/images/psychedelic_quantum_bg_1794945979427.jpg';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppView>('introduccion');
  const [bgFailed, setBgFailed] = useState(false);
  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  const [bursts, setBursts] = useState<FullereneParticle[]>([]);

  const contentStageRef = useRef<HTMLElement | null>(null);
  const indexMenuRef = useRef<HTMLDivElement | null>(null);
  const exploreMenuRef = useRef<HTMLDivElement | null>(null);
  const burstIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const isSimulationView = activeSection === 'simulacion';
  const isTerminalView = activeSection === 'terminal';
  const isExploreActive =
    activeSection === 'demon2k' || isSimulationView || isTerminalView;

  const currentIndex =
    isSimulationView || isTerminalView
      ? -1
      : SECTIONS.findIndex((s) => s.id === activeSection);
  const currentMeta =
    !isSimulationView && !isTerminalView
      ? SECTIONS[currentIndex] ?? SECTIONS[0]
      : null;
  const prevSection =
    !isSimulationView && !isTerminalView && currentIndex > 0
      ? SECTIONS[currentIndex - 1]
      : null;
  const nextSection =
    !isSimulationView && !isTerminalView && currentIndex < SECTIONS.length - 1
      ? SECTIONS[currentIndex + 1]
      : null;

  useEffect(() => {
    const handleOutsideClick = (event: globalThis.MouseEvent) => {
      const targetNode = event.target as Node;
      if (indexMenuRef.current && !indexMenuRef.current.contains(targetNode)) {
        setIsIndexOpen(false);
      }
      if (exploreMenuRef.current && !exploreMenuRef.current.contains(targetNode)) {
        setIsExploreOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsIndexOpen(false);
        setIsExploreOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
      timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const spawnFullereneBurst = (x: number, y: number) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const id = ++burstIdRef.current;
    setBursts((prev) => [...prev.slice(-4), { id, x, y }]);

    const timerId = window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 900);
    timersRef.current.push(timerId);
  };

  const handleGlobalButtonClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest('button');
    if (!button) return;

    let x = event.clientX;
    let y = event.clientY;
    if (x === 0 && y === 0) {
      const rect = button.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
    spawnFullereneBurst(x, y);
  };

  const handleSelectSection = (id: AppView, shouldScroll = false) => {
    setActiveSection(id);
    setIsIndexOpen(false);
    setIsExploreOpen(false);
    if (shouldScroll && contentStageRef.current) {
      contentStageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const stageSubtitle = isSimulationView
    ? SIMULATION_META.subtitle
    : isTerminalView
    ? TERMINAL_META.subtitle
    : `Sección ${currentMeta?.indexLabel} / ${String(SECTIONS.length).padStart(2, '0')}`;

  const stageHeading = isSimulationView
    ? SIMULATION_META.heading
    : isTerminalView
    ? TERMINAL_META.heading
    : currentMeta?.heading;

  return (
    <DeMon2kProvider>
      <div
        onClickCapture={handleGlobalButtonClickCapture}
        className="relative min-h-screen overflow-x-clip bg-[#090712] text-[#F5F2FA]"
      >
        {/* Fullerene N@C60 Animation Layer on Button Clicks */}
        <FullereneBurst bursts={bursts} />

        {/* Fixed Elegant Psychedelic Fluid-Silk Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#3b1254_0%,_#111c3a_38%,_#0b0716_72%,_#240b2c_100%)]"
        >
          {!bgFailed && (
            <img
              src={PSYCHEDELIC_BG}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="psychedelic-drift h-full w-full object-cover opacity-85"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#090712]/62 via-[#090712]/48 to-[#090712]/84" />
        </div>

        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090712]/78 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 sm:gap-8">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => handleSelectSection('introduccion', false)}
              className="shrink-0 whitespace-nowrap font-serif text-2xl font-semibold tracking-tight text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6C78A]"
            >
              Priscila Roque
            </button>

            {/* Zone 2: Índice Dropdown Trigger */}
            <div ref={indexMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={isIndexOpen}
                aria-haspopup="true"
                onClick={() => {
                  setIsExploreOpen(false);
                  setIsIndexOpen((open) => !open);
                }}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C78A] ${
                  isIndexOpen
                    ? 'border-[#E6C78A]/70 bg-white/10 text-[#F5E0B3]'
                    : 'border-white/15 bg-white/[0.04] text-[#ECE7F4] hover:border-white/35 hover:text-white'
                }`}
              >
                <List className="h-4 w-4 shrink-0 text-[#E6C78A]" aria-hidden="true" />
                <span>Índice</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                    isIndexOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {isIndexOpen && (
                  <motion.nav
                    aria-label="Índice completo de apartados"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full left-1/2 z-40 mt-3 w-[min(92vw,360px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#0C0918]/96 p-2.5 shadow-2xl backdrop-blur-2xl"
                  >
                    <div className="border-b border-white/10 px-3 py-2 text-xs font-medium text-[#C9B6E4]">
                      Apartados del proyecto
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {SECTIONS.map((section) => {
                        const isActive = activeSection === section.id;
                        return (
                          <button
                            key={section.id}
                            type="button"
                            onClick={() => handleSelectSection(section.id, true)}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C78A] ${
                              isActive
                                ? 'bg-[#F5E0B3] font-semibold text-[#110C1E]'
                                : 'text-[#ECE7F4] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span
                              className={`font-mono text-xs tabular-nums ${
                                isActive ? 'text-[#110C1E]/75' : 'text-[#E6C78A]'
                              }`}
                            >
                              {section.indexLabel}.
                            </span>
                            <span className="truncate">{section.buttonLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.nav>
                )}
              </AnimatePresence>
            </div>

            {/* Zone 3: Explorar deMon2k Dropdown Menu */}
            <div ref={exploreMenuRef} className="relative shrink-0">
              <button
                type="button"
                aria-expanded={isExploreOpen}
                aria-haspopup="true"
                onClick={() => {
                  setIsIndexOpen(false);
                  setIsExploreOpen((open) => !open);
                }}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C78A] ${
                  isExploreOpen || isExploreActive
                    ? 'bg-white text-[#110C1E] ring-2 ring-[#E6C78A]'
                    : 'bg-[#F5E0B3] text-[#110C1E] hover:bg-white'
                }`}
              >
                <span>Explorar deMon2k</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                    isExploreOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {isExploreOpen && (
                  <motion.nav
                    aria-label="Apartados de deMon2k y simuladores"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-full right-0 z-40 mt-3 w-[min(92vw,340px)] rounded-2xl border border-white/15 bg-[#0C0918]/96 p-2.5 shadow-2xl backdrop-blur-2xl"
                  >
                    <div className="border-b border-white/10 px-3 py-2 text-xs font-medium text-[#C9B6E4]">
                      Herramientas y software deMon2k
                    </div>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {EXPLORE_DEMON2K_ITEMS.map((item, idx) => {
                        const isActive = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectSection(item.id, true)}
                            className={`flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C78A] ${
                              isActive
                                ? 'bg-[#F5E0B3] text-[#110C1E]'
                                : 'text-[#ECE7F4] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 text-sm font-medium">
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  isActive ? 'text-[#110C1E]/75' : 'text-[#E6C78A]'
                                }`}
                              >
                                0{idx + 1}.
                              </span>
                              <span>{item.label}</span>
                            </span>
                            <span
                              className={`pl-6 text-[11px] leading-snug ${
                                isActive ? 'text-[#110C1E]/80' : 'text-[#CFC6DC]'
                              }`}
                            >
                              {item.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.nav>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10 mx-auto max-w-6xl px-6 pt-14 pb-24 sm:pt-20">
          {/* Hero Header */}
          <section className="mx-auto max-w-4xl text-center">
            <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide text-[#E6C78A]">
              <span>Página personal de Priscila Roque</span>
              <span aria-hidden="true">·</span>
              <span>Aprendizaje del software deMon2k</span>
              <span aria-hidden="true">·</span>
              <span>Química Teórica · CUCEI</span>
            </p>

            <h1 className="mt-5 font-serif text-[clamp(2.35rem,4.8vw,4.15rem)] leading-[1.08] font-semibold tracking-tight text-white">
              Validación del cálculo de constantes hiperfinas usando la ADFT
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-[15.5px] leading-relaxed text-[#E3DCF0]">
              Espacio dedicado al estudio de la Resonancia Paramagnética Electrónica, la
              Teoría de los Funcionales de la Densidad Auxiliar y el uso del paquete de
              estructura electrónica <span className="font-mono text-[#F5E0B3]">deMon2k</span>.
            </p>
          </section>

          {/* Interactive Section Buttons */}
          <section
            aria-label="Secciones del proyecto de investigación"
            className="mt-12"
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {SECTIONS.map((section) => {
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectSection(section.id, false)}
                    className={`min-h-[42px] rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C78A] ${
                      isActive
                        ? 'bg-[#F5E0B3] text-[#110C1E] shadow-[0_8px_30px_rgba(230,199,138,0.22)]'
                        : 'border border-white/15 bg-[#0D0A19]/75 text-[#ECE7F4] backdrop-blur-md hover:border-white/35 hover:bg-[#19132E]/85 hover:text-white'
                    }`}
                  >
                    {section.buttonLabel}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Editorial Reading Stage */}
          <section
            ref={contentStageRef}
            aria-live="polite"
            className="mt-8 scroll-mt-24 rounded-2xl border border-white/12 bg-[#0B0915]/84 p-7 backdrop-blur-2xl sm:p-11 lg:p-14"
          >
            <AnimatePresence mode="wait">
              <motion.article
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <header className="border-b border-white/12 pb-6">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#C9B6E4]">
                    <span className="font-mono tabular-nums text-[#E6C78A]">
                      {stageSubtitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Priscila Roque</span>
                    <span aria-hidden="true">·</span>
                    <span>deMon2k &amp; ADFT</span>
                  </div>
                  <h2 className="mt-2.5 font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                    {stageHeading}
                  </h2>
                </header>

                <div className="mt-8">
                  <SectionContent
                    sectionId={activeSection}
                    onNavigate={(id) => handleSelectSection(id, true)}
                  />
                </div>

                {/* Section Pagination */}
                <nav
                  aria-label="Navegación entre secciones"
                  className="mt-12 flex flex-col justify-between gap-4 border-t border-white/12 pt-7 sm:flex-row sm:items-center"
                >
                  {isSimulationView ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('demon2k', true)}
                        className="group inline-flex items-center gap-3 text-left text-sm text-[#DDD6E8] transition-colors hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:-translate-x-1" />
                        <span>
                          <span className="block text-xs text-white/55">Anterior</span>
                          <span className="font-medium">Descripción del programa deMon2K</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('terminal', true)}
                        className="group inline-flex items-center justify-end gap-3 text-right text-sm text-[#DDD6E8] transition-colors hover:text-white"
                      >
                        <span>
                          <span className="block text-xs text-white/55">Siguiente</span>
                          <span className="font-medium">Simulador de la terminal de Linux</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:translate-x-1" />
                      </button>
                    </>
                  ) : isTerminalView ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('simulacion', true)}
                        className="group inline-flex items-center gap-3 text-left text-sm text-[#DDD6E8] transition-colors hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:-translate-x-1" />
                        <span>
                          <span className="block text-xs text-white/55">Anterior</span>
                          <span className="font-medium">Simulador de deMon2K</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('introduccion', true)}
                        className="group inline-flex items-center justify-end gap-3 text-right text-sm text-[#DDD6E8] transition-colors hover:text-white"
                      >
                        <span>
                          <span className="block text-xs text-white/55">Inicio</span>
                          <span className="font-medium">Introducción</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:translate-x-1" />
                      </button>
                    </>
                  ) : (
                    <>
                      {prevSection ? (
                        <button
                          type="button"
                          onClick={() => handleSelectSection(prevSection.id, true)}
                          className="group inline-flex items-center gap-3 text-left text-sm text-[#DDD6E8] transition-colors hover:text-white"
                        >
                          <ArrowLeft className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:-translate-x-1" />
                          <span>
                            <span className="block text-xs text-white/55">Anterior</span>
                            <span className="font-medium">{prevSection.buttonLabel}</span>
                          </span>
                        </button>
                      ) : (
                        <div />
                      )}

                      {nextSection ? (
                        <button
                          type="button"
                          onClick={() => handleSelectSection(nextSection.id, true)}
                          className="group inline-flex items-center justify-end gap-3 text-right text-sm text-[#DDD6E8] transition-colors hover:text-white"
                        >
                          <span>
                            <span className="block text-xs text-white/55">Siguiente</span>
                            <span className="font-medium">{nextSection.buttonLabel}</span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:translate-x-1" />
                        </button>
                      ) : activeSection === 'demon2k' ? (
                        <button
                          type="button"
                          onClick={() => handleSelectSection('simulacion', true)}
                          className="group inline-flex items-center justify-end gap-3 text-right text-sm text-[#DDD6E8] transition-colors hover:text-white"
                        >
                          <span>
                            <span className="block text-xs text-white/55">Siguiente</span>
                            <span className="font-medium">Simulador de deMon2K</span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#E6C78A] transition-transform duration-150 group-hover:translate-x-1" />
                        </button>
                      ) : null}
                    </>
                  )}
                </nav>
              </motion.article>
            </AnimatePresence>
          </section>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="relative z-10 border-t border-white/10 bg-[#090712]/78 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-7 text-xs text-[#CFC6DC] sm:flex-row">
            <p>
              Priscila Roque · Validación del cálculo de constantes hiperfinas usando la ADFT
            </p>
            <a
              href="https://github.com/priscilaroque/Pagina_de_prueba.git"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#E6C78A] transition-colors hover:text-white"
            >
              <span>Repositorio en GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </div>
    </DeMon2kProvider>
  );
}
