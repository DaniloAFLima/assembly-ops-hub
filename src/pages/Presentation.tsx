import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileText,
  ArrowLeft,
  Bike,
  CheckCircle2,
  AlertOctagon,
  HelpCircle,
  ExternalLink,
  Presentation as PresentationIcon,
  Sparkles,
  TrendingUp,
  Activity,
  Layers,
  Check,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ecorideLogo from '@/assets/logo-ecoride-6df9c.png'
import { PRESENTATION_DECKS, SlideData, PresentationDeck } from '@/data/presentationDecks'
import { ResponseMapOverlay } from '@/components/presentation/ResponseMapOverlay'

export default function PresentationPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()

  // Deck selector: 'course' or 'ecoride' (default to 'ecoride' for the requested new presentation, or respect URL param)
  const deckParam = searchParams.get('deck')
  const initialDeckId = deckParam === 'course' ? 'course' : 'ecoride'

  const [selectedDeckId, setSelectedDeckId] = useState<'course' | 'ecoride'>(initialDeckId)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const [showResponseMap, setShowResponseMap] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const activeDeck: PresentationDeck =
    PRESENTATION_DECKS[selectedDeckId] || PRESENTATION_DECKS.ecoride
  const slides = activeDeck.slides
  const totalSlides = slides.length
  const currentSlide: SlideData = slides[currentSlideIndex] || slides[0]
  const presenterName = user?.name || 'Danilo Lima'

  // Switch deck cleanly, resetting index to 0
  const handleSelectDeck = (deckId: 'course' | 'ecoride') => {
    if (deckId === selectedDeckId) return
    setSelectedDeckId(deckId)
    setCurrentSlideIndex(0)
    setSearchParams({ deck: deckId }, { replace: true })
  }

  const goToNextSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.min(prev + 1, totalSlides - 1))
  }, [totalSlides])

  const goToPrevSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.max(prev - 1, 0))
  }, [])

  const exitPresentation = useCallback(() => {
    navigate('/')
  }, [navigate])

  const openLiveApp = useCallback(() => {
    // Open the live dashboard in a new tab so presentation remains untouched
    window.open('/', '_blank')
  }, [])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {})
        setIsFullscreen(false)
      }
    }
  }

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea') return

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault()
        goToNextSlide()
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        goToPrevSlide()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        if (showResponseMap) {
          setShowResponseMap(false)
        } else {
          exitPresentation()
        }
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        setShowNotes((prev) => !prev)
      } else if (e.key === 'm' || e.key === 'M' || e.key === '?') {
        e.preventDefault()
        setShowResponseMap((prev) => !prev)
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key >= '1' && e.key <= '8') {
        const slideNum = parseInt(e.key, 10)
        if (slideNum >= 1 && slideNum <= totalSlides) {
          setCurrentSlideIndex(slideNum - 1)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goToNextSlide, goToPrevSlide, exitPresentation, totalSlides, showResponseMap])

  // Track fullscreen state changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  const progressPercentage = ((currentSlideIndex + 1) / totalSlides) * 100

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white select-none overflow-hidden font-sans">
      {/* Top utility bar */}
      <header className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-neutral-800 bg-[#0B0F19]/95 backdrop-blur-sm shrink-0 z-20">
        {/* Left: Back button & brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={exitPresentation}
            className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white px-2.5 py-1.5 rounded border border-neutral-800 hover:border-neutral-600 transition"
            title="Return to Dashboard (Esc)"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
            <kbd className="hidden sm:inline-block ml-1 text-[10px] text-neutral-500 bg-neutral-900 px-1 py-0.5 rounded border border-neutral-800">
              Esc
            </kbd>
          </button>

          <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-neutral-800">
            <div className="bg-white px-2 py-0.5 rounded flex items-center justify-center shadow-sm">
              <img src={ecorideLogo} alt="Eco Bike" className="h-4 w-auto object-contain" />
            </div>
            <span className="text-xs font-mono text-neutral-400 truncate max-w-[140px] xl:max-w-none">
              Assembly Management
            </span>
          </div>
        </div>

        {/* Center: Presentation Switcher (Eco Bike Presentation vs Course Presentation) */}
        <div className="flex items-center gap-1 p-1 bg-neutral-900/90 rounded-lg border border-neutral-800">
          <button
            onClick={() => handleSelectDeck('ecoride')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded text-xs font-mono uppercase tracking-wider transition ${
              selectedDeckId === 'ecoride'
                ? 'bg-white text-black font-bold shadow'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Switch to Eco Bike Executive Pitch (SPIN structure)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Eco Bike</span>
            <span className="inline xs:hidden sm:hidden">Eco Bike</span>
            <span className="hidden lg:inline text-[10px] font-normal opacity-80">
              (SPIN Pitch)
            </span>
          </button>

          <button
            onClick={() => handleSelectDeck('course')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded text-xs font-mono uppercase tracking-wider transition ${
              selectedDeckId === 'course'
                ? 'bg-white text-black font-bold shadow'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Switch to Course Presentation (Idea Validation Deck)"
          >
            <PresentationIcon className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Course</span>
            <span className="inline xs:hidden sm:hidden">Course</span>
            <span className="hidden lg:inline text-[10px] font-normal opacity-80">
              (Validation)
            </span>
          </button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Response Map Cheatsheet button */}
          <button
            onClick={() => setShowResponseMap(true)}
            className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-2.5 py-1.5 rounded border border-neutral-800 hover:border-neutral-600 text-neutral-300 hover:text-white bg-neutral-900/60 transition"
            title="Open Speaker Response Map & Cheatsheet (Press M or ?)"
          >
            <HelpCircle className="w-3.5 h-3.5 text-neutral-300" />
            <span className="hidden sm:inline">Response Map</span>
            <kbd className="text-[10px] px-1 py-0.2 rounded bg-neutral-950 text-neutral-400 border border-neutral-800">
              M
            </kbd>
          </button>

          {/* Notes toggle */}
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-2.5 py-1.5 rounded border transition ${
              showNotes
                ? 'bg-white text-black border-white font-bold'
                : 'text-neutral-300 border-neutral-800 hover:text-white hover:border-neutral-600 bg-neutral-900/60'
            }`}
            title="Toggle Speaker Notes (Key N)"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes</span>
            <kbd
              className={`text-[10px] px-1 py-0.2 rounded border ${
                showNotes
                  ? 'bg-neutral-200 text-black border-neutral-400'
                  : 'bg-neutral-950 text-neutral-400 border border-neutral-800'
              }`}
            >
              N
            </kbd>
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={toggleFullscreen}
            className="hidden sm:flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-neutral-300 hover:text-white px-2.5 py-1.5 rounded border border-neutral-800 hover:border-neutral-600 bg-neutral-900/60 transition"
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="sr-only">Fullscreen</span>
          </button>
        </div>
      </header>

      {/* Main Slide Presentation Stage */}
      <main className="flex-1 relative flex items-center justify-center p-4 sm:p-8 md:p-12 lg:p-16 overflow-hidden">
        {/* Subtle grid background Scandinavian style */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Live Demo Banner Indicator (Displayed prominently on Slides 1 and 5 when present) */}
        {currentSlide.hasLiveDemoPoint && (
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 animate-in fade-in slide-in-from-top-2 duration-300">
            <button
              onClick={openLiveApp}
              className="group flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-neutral-600 bg-neutral-900/95 hover:bg-white hover:text-black hover:border-white shadow-xl transition-all"
              title="Click to switch to live app in a new tab"
            >
              <span className="w-2 h-2 rounded-full bg-white group-hover:bg-black animate-pulse" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                Live Demo Point
              </span>
              <span className="text-[11px] font-mono text-neutral-400 group-hover:text-neutral-700">
                {currentSlide.liveDemoReminder || '→ switch to live app now'}
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-black ml-0.5" />
            </button>
          </div>
        )}

        {/* Active Slide content card */}
        <div
          key={`${selectedDeckId}-${currentSlide.id}`}
          className="w-full max-w-5xl mx-auto flex flex-col justify-center animate-in fade-in duration-300 transition-all"
        >
          {/* SLIDE TYPE: TITLE COVER */}
          {currentSlide.type === 'title' && (
            <div className="flex flex-col items-center text-center space-y-6 md:space-y-8 py-6 md:py-8">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-neutral-700 bg-neutral-900 text-neutral-300 text-xs font-mono uppercase tracking-widest shadow">
                <Bike className="w-4 h-4 text-white" />
                <span>{currentSlide.badge}</span>
              </div>

              <div className="space-y-4 max-w-3xl">
                <div className="flex justify-center mb-4 md:mb-6">
                  <div className="bg-white px-5 py-3 rounded-xl shadow-2xl border border-neutral-300">
                    <img
                      src={ecorideLogo}
                      alt="Eco Bike AB"
                      className="h-10 md:h-12 w-auto object-contain"
                    />
                  </div>
                </div>

                <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-tight">
                  {currentSlide.title}
                </h1>
                <p className="text-xl md:text-2xl text-neutral-300 font-light max-w-2xl mx-auto leading-relaxed italic">
                  {currentSlide.subtitle}
                </p>
              </div>

              {/* Bullets if present */}
              {currentSlide.bullets && currentSlide.bullets.length > 0 && (
                <div className="max-w-2xl w-full pt-2">
                  <div className="grid grid-cols-1 gap-2.5 text-left">
                    {currentSlide.bullets.map((bullet, idx) => {
                      const text = typeof bullet === 'string' ? bullet : bullet.text
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-3 p-3 rounded-lg border border-neutral-800 bg-neutral-900/40 text-neutral-300 text-sm font-sans"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>{text}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Live demo prompt pill on Slide 1 */}
              {currentSlide.hasLiveDemoPoint && (
                <div className="pt-2">
                  <button
                    onClick={openLiveApp}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-900 border border-neutral-700 hover:border-white text-xs font-mono text-neutral-200 hover:text-white transition shadow-lg"
                  >
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>Live app ready on floor laptop</span>
                    <span className="text-white font-bold underline">→ switch to live app now</span>
                  </button>
                </div>
              )}

              <div className="pt-6 border-t border-neutral-800/80 w-full max-w-xl flex flex-col sm:flex-row items-center justify-between text-neutral-400 text-sm font-mono gap-3">
                <span className="font-semibold text-white uppercase tracking-wider">
                  {activeDeck.tagline}
                </span>
                <span className="text-neutral-500">•</span>
                <span className="text-neutral-300">{presenterName}</span>
              </div>
            </div>
          )}

          {/* SLIDE TYPE: NUMBERS (Eco Bike Slide 2 - Centered Question with Metric Context) */}
          {currentSlide.type === 'numbers' && (
            <div className="space-y-6 md:space-y-7 max-w-5xl mx-auto w-full">
              {/* Central Question Header */}
              <div className="space-y-3 border-b border-neutral-800 pb-5">
                <div className="flex items-center justify-between">
                  <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                    {currentSlide.badge}
                  </span>
                  <span className="text-[11px] font-mono text-neutral-500 uppercase tracking-wider">
                    Context: Operational Metrics
                  </span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
                  “{currentSlide.title}”
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-sm md:text-base text-neutral-400 font-normal leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              {/* Metric Cards Grid: Operational Context for the Question */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 pt-1">
                {currentSlide.metricCards?.map((metric, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col justify-between p-4 sm:p-5 rounded-2xl border transition ${
                      metric.highlight
                        ? 'border-white bg-neutral-900/90 shadow-2xl ring-1 ring-white/20'
                        : 'border-neutral-800 bg-neutral-900/40 hover:border-neutral-700'
                    } ${idx === 4 ? 'col-span-2 md:col-span-1' : ''}`}
                  >
                    <div className="space-y-1">
                      <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-mono tracking-tight text-white">
                        {metric.value}
                      </div>
                      <div className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200 mt-2 font-mono">
                        {metric.label}
                      </div>
                    </div>

                    {metric.subtext && (
                      <div className="pt-3 border-t border-neutral-800/80 text-[11px] font-sans text-neutral-400 leading-snug">
                        {metric.subtext}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom Impact Line / Core Dilemma Callout */}
              {currentSlide.impactLine ? (
                <div className="p-4 sm:p-5 rounded-2xl border-2 border-white/60 bg-neutral-950 text-center space-y-1 shadow-2xl">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
                    The Floor Dilemma
                  </span>
                  <p className="text-base sm:text-xl md:text-2xl font-extrabold text-white font-sans tracking-tight leading-snug">
                    “{currentSlide.impactLine}”
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-950/80 flex items-center justify-between text-xs sm:text-sm font-mono text-neutral-300">
                  <span className="text-neutral-400">Capacity Gap:</span>
                  <span className="font-bold text-white">
                    150 capacity − 60 produced = 90 idle units/day across 1 shift (9h)
                  </span>
                </div>
              )}
            </div>
          )}

          {/* SLIDE TYPE: SPIN-SPLIT (Situation -> Problem with central question) */}
          {currentSlide.type === 'spin-split' && (
            <div className="space-y-6 md:space-y-8 max-w-5xl mx-auto w-full">
              <div className="space-y-2 border-b border-neutral-800 pb-4">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-base md:text-xl text-neutral-300 font-light leading-relaxed">
                    “{currentSlide.subtitle}”
                  </p>
                )}
              </div>

              {/* 2 Column Comparison: Situation vs Problem */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Left: Situation */}
                <div className="p-5 md:p-6 rounded-2xl border border-neutral-800 bg-neutral-900/40 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-800">
                    <Activity className="w-5 h-5 text-neutral-300" />
                    <div>
                      <h3 className="text-base md:text-lg font-bold text-white font-mono uppercase tracking-wide">
                        {currentSlide.splitLeft?.title}
                      </h3>
                      {currentSlide.splitLeft?.subtitle && (
                        <span className="text-xs text-neutral-400 font-normal">
                          {currentSlide.splitLeft.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {currentSlide.splitLeft?.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm md:text-base text-neutral-300 font-light leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 shrink-0 mt-2" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right: Core Problem */}
                <div className="p-5 md:p-6 rounded-2xl border border-neutral-700 bg-neutral-900/80 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-700">
                    <AlertOctagon className="w-5 h-5 text-white" />
                    <div>
                      <h3 className="text-base md:text-lg font-bold text-white font-mono uppercase tracking-wide">
                        {currentSlide.splitRight?.title}
                      </h3>
                      {currentSlide.splitRight?.subtitle && (
                        <span className="text-xs text-neutral-400 font-normal">
                          {currentSlide.splitRight.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {currentSlide.splitRight?.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm md:text-base text-white font-normal leading-relaxed"
                      >
                        <span className="w-5 h-5 rounded bg-white text-black text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                          !
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Central Question callout */}
              {currentSlide.centralQuestion && (
                <div className="p-4 sm:p-5 rounded-2xl border-2 border-white/60 bg-neutral-950 text-center space-y-1.5 shadow-2xl">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
                    Central Question for Management
                  </span>
                  <p className="text-lg sm:text-2xl font-extrabold text-white font-sans tracking-tight">
                    “{currentSlide.centralQuestion}”
                  </p>
                </div>
              )}
            </div>
          )}

          {/* SLIDE TYPE: STANDARD BULLETS */}
          {currentSlide.type === 'standard' && (
            <div className="space-y-8 max-w-4xl mx-auto w-full">
              {/* Slide Header */}
              <div className="space-y-3 border-b border-neutral-800 pb-6">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-base md:text-xl text-neutral-400 font-normal leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              {/* Bullets List */}
              <ul className="space-y-3.5 md:space-y-4 pt-2">
                {currentSlide.bullets?.map((bullet, idx) => {
                  const bulletText: string = typeof bullet === 'string' ? bullet : bullet.text
                  const highlight: string | undefined =
                    typeof bullet === 'string' ? undefined : bullet.highlight

                  const renderTextWithHighlight = () => {
                    if (!highlight || !bulletText.includes(highlight)) {
                      return bulletText
                    }
                    const parts = bulletText.split(highlight)
                    return (
                      <>
                        {parts[0]}
                        <span className="text-white font-semibold underline decoration-neutral-400 underline-offset-4 bg-neutral-800/80 px-1 py-0.5 rounded">
                          {highlight}
                        </span>
                        {parts.slice(1).join(highlight)}
                      </>
                    )
                  }

                  return (
                    <li
                      key={idx}
                      className="flex items-start gap-4 p-3.5 md:p-4 rounded-xl border border-neutral-800/80 bg-neutral-900/40 hover:bg-neutral-900/80 hover:border-neutral-700 transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-white text-black font-mono font-bold flex items-center justify-center shrink-0 text-sm mt-0.5 shadow-sm">
                        0{idx + 1}
                      </div>
                      <p className="text-base md:text-lg lg:text-xl text-neutral-200 font-light leading-relaxed">
                        {renderTextWithHighlight()}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* SLIDE TYPE: SPLIT (Muscle vs. Nervous System / Slide 4) */}
          {currentSlide.type === 'split' && (
            <div className="space-y-6 md:space-y-8 max-w-5xl mx-auto w-full">
              <div className="space-y-2 border-b border-neutral-800 pb-5">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-base md:text-xl text-neutral-300 font-serif italic leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                {/* Left: Muscle */}
                <div className="p-5 md:p-6 rounded-2xl border border-neutral-800 bg-neutral-900/40 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-800">
                    <TrendingUp className="w-5 h-5 text-neutral-400" />
                    <div>
                      <h3 className="text-lg md:text-xl font-bold text-white font-mono uppercase tracking-wide">
                        {currentSlide.splitLeft?.title}
                      </h3>
                      {currentSlide.splitLeft?.subtitle && (
                        <span className="text-xs text-neutral-400 font-normal">
                          {currentSlide.splitLeft.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-3.5">
                    {currentSlide.splitLeft?.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm md:text-base text-neutral-300 font-light leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 shrink-0 mt-2" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right: Nervous System */}
                <div className="p-5 md:p-6 rounded-2xl border border-neutral-600 bg-neutral-900/80 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-600">
                    <Activity className="w-5 h-5 text-white" />
                    <div>
                      <h3 className="text-lg md:text-xl font-bold text-white font-mono uppercase tracking-wide">
                        {currentSlide.splitRight?.title}
                      </h3>
                      {currentSlide.splitRight?.subtitle && (
                        <span className="text-xs text-neutral-300 font-normal">
                          {currentSlide.splitRight.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  <ul className="space-y-3.5">
                    {currentSlide.splitRight?.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm md:text-base text-white font-normal leading-relaxed"
                      >
                        <span className="w-5 h-5 rounded bg-white text-black text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                          ✓
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE TYPE: THE VISION ACROSS 5 SECTORS (Slide 6) */}
          {currentSlide.type === 'vision' && (
            <div className="space-y-6 max-w-5xl mx-auto w-full">
              <div className="space-y-2 border-b border-neutral-800 pb-4">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-sm md:text-base text-neutral-400 font-normal leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              {/* 5 Sectors List: One clean row per sector with its alignment quote */}
              <div className="space-y-2.5">
                {currentSlide.visionSectors?.map((v, idx) => (
                  <div
                    key={idx}
                    className="p-3 sm:p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 hover:border-neutral-600 hover:bg-neutral-900/80 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 md:w-48 shrink-0">
                      <div className="w-7 h-7 rounded-lg bg-white text-black font-mono font-bold text-xs flex items-center justify-center shrink-0">
                        0{idx + 1}
                      </div>
                      <div>
                        <div className="text-sm font-bold uppercase tracking-wider font-mono text-white">
                          {v.sector}
                        </div>
                        <div className="text-[11px] text-neutral-400">{v.role}</div>
                      </div>
                    </div>

                    <div className="flex-1 border-l md:border-l border-neutral-800 pl-3 md:pl-4 space-y-1">
                      <p className="text-xs sm:text-sm font-serif italic text-neutral-200">
                        {v.alignmentQuote}
                      </p>
                      <p className="text-[11px] font-mono text-neutral-400">{v.metricOrFocus}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE TYPE: RESULTS / PROOF */}
          {currentSlide.type === 'results' && (
            <div className="space-y-6 md:space-y-7 max-w-5xl mx-auto w-full">
              <div className="space-y-2 border-b border-neutral-800 pb-4 md:pb-5">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-sm md:text-base text-neutral-400 font-normal leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                {currentSlide.resultBlocks?.map((block, bIdx) => (
                  <div
                    key={bIdx}
                    className={`p-5 md:p-6 rounded-2xl border transition flex flex-col justify-between ${
                      bIdx === 0
                        ? 'border-neutral-700 bg-neutral-900/60 shadow-xl'
                        : 'border-neutral-800 bg-neutral-900/30'
                    }`}
                  >
                    <div>
                      {/* Block Title Header */}
                      <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-neutral-800">
                        <div className="w-7 h-7 rounded-lg bg-white text-black font-mono font-bold text-xs flex items-center justify-center shrink-0">
                          {bIdx === 0 ? '01' : '02'}
                        </div>
                        <h3 className="text-base md:text-lg font-bold text-white leading-snug">
                          {block.title}
                        </h3>
                      </div>

                      {/* Items */}
                      <ul className="space-y-3.5">
                        {block.items.map((item, iIdx) => {
                          const highlight = item.highlight
                          const renderContent = () => {
                            if (!highlight || !item.text.includes(highlight)) {
                              return item.text
                            }
                            const parts = item.text.split(highlight)
                            return (
                              <>
                                {parts[0]}
                                <span className="text-white font-semibold underline decoration-neutral-300 underline-offset-4 bg-neutral-800 px-1 py-0.5 rounded">
                                  {highlight}
                                </span>
                                {parts.slice(1).join(highlight)}
                              </>
                            )
                          }

                          return (
                            <li
                              key={iIdx}
                              className="flex items-start gap-3 text-sm md:text-base text-neutral-200 font-light leading-relaxed"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2.5" />
                              <span>{renderContent()}</span>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE TYPE: CHALLENGES & HOW TO OVERCOME */}
          {currentSlide.type === 'challenges' && (
            <div className="space-y-6 md:space-y-7 max-w-5xl mx-auto w-full">
              <div className="space-y-2 border-b border-neutral-800 pb-4 md:pb-5">
                <span className="inline-block text-xs font-mono font-bold tracking-widest uppercase text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                  {currentSlide.title}
                </h2>
                {currentSlide.subtitle && (
                  <p className="text-sm md:text-base text-neutral-400 font-normal leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                )}
              </div>

              {/* Column labels */}
              <div className="hidden md:grid md:grid-cols-2 gap-5 px-1 font-mono text-xs uppercase tracking-wider text-neutral-400">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-neutral-300" />
                  <span className="font-bold text-white">Challenge Faced</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span className="font-bold text-white">Strategy Deployed</span>
                </div>
              </div>

              {/* 3 Challenge -> Strategy cards */}
              <div className="space-y-4">
                {currentSlide.challengePairs?.map((pair, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5 p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 hover:border-neutral-700 transition"
                  >
                    {/* Left: Challenge */}
                    <div className="space-y-1.5 p-3 rounded-lg bg-neutral-950/60 border border-neutral-800/80">
                      <div className="flex items-center gap-2 md:hidden text-xs font-mono font-bold uppercase text-neutral-400">
                        <AlertOctagon className="w-3.5 h-3.5 text-neutral-300" />
                        <span>Challenge {idx + 1}</span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <p className="text-sm md:text-base text-neutral-300 font-light leading-relaxed">
                          {pair.challenge}
                        </p>
                      </div>
                    </div>

                    {/* Right: Strategy */}
                    <div className="space-y-1.5 p-3 rounded-lg bg-neutral-900/90 border border-neutral-700/80 shadow-md">
                      <div className="flex items-center gap-2 md:hidden text-xs font-mono font-bold uppercase text-white">
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        <span>Strategy {idx + 1}</span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded bg-white text-black text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                          ✓
                        </span>
                        <p className="text-sm md:text-base text-white font-normal leading-relaxed">
                          {pair.strategy}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE TYPE: CLOSING */}
          {currentSlide.type === 'closing' && (
            <div className="flex flex-col items-center text-center space-y-6 md:space-y-8 py-8 md:py-10">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white text-black flex items-center justify-center shadow-2xl mb-1">
                <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10" />
              </div>

              <div className="space-y-3 max-w-2xl">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-400">
                  {currentSlide.badge}
                </span>
                <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight">
                  {currentSlide.title}
                </h1>
                <p className="text-xl md:text-3xl font-serif italic text-neutral-200">
                  {currentSlide.subtitle}
                </p>
              </div>

              {/* Bullets if present */}
              {currentSlide.bullets && currentSlide.bullets.length > 0 && (
                <div className="max-w-xl w-full pt-1">
                  <div className="space-y-2.5 text-left">
                    {currentSlide.bullets.map((b, idx) => {
                      const text = typeof b === 'string' ? b : b.text
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-3 p-3 rounded-lg border border-neutral-800 bg-neutral-900/60 text-sm font-sans text-neutral-300"
                        >
                          <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                          <span>{text}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
                <button
                  onClick={exitPresentation}
                  className="px-6 py-3 rounded-lg bg-white text-black font-semibold text-sm hover:bg-neutral-200 transition font-mono uppercase tracking-wider flex items-center gap-2 shadow-lg"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Return to Dashboard
                </button>
                <button
                  onClick={() => setCurrentSlideIndex(0)}
                  className="px-5 py-3 rounded-lg border border-neutral-700 text-neutral-300 font-mono text-xs hover:text-white hover:border-neutral-500 transition uppercase tracking-wider"
                >
                  Restart Deck (Slide 1)
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* SPEAKER NOTES DRAWER / OVERLAY */}
      {showNotes && (
        <aside
          aria-label="Speaker notes"
          className="shrink-0 border-t border-neutral-700 bg-[#111827] text-neutral-200 p-4 md:px-8 max-h-64 overflow-y-auto animate-in slide-in-from-bottom-2 duration-200 shadow-2xl z-30"
        >
          <div className="max-w-5xl mx-auto space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-white" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                  Speaker Notes (SPIN Script) — Slide {currentSlide.id}: {currentSlide.title}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 border border-neutral-700">
                  {activeDeck.title}
                </span>
              </div>
              <button
                onClick={() => setShowNotes(false)}
                className="text-neutral-400 hover:text-white text-xs font-mono uppercase"
              >
                Close [N]
              </button>
            </div>

            {/* English speech notes */}
            <p className="text-sm md:text-base text-neutral-200 font-sans leading-relaxed">
              {currentSlide.speakerNotes}
            </p>

            {/* Portuguese tip footer at the bottom of the notes */}
            {currentSlide.footerTipPt && (
              <div className="pt-2 border-t border-neutral-800/80 flex items-start gap-2 text-xs font-mono text-neutral-400 bg-neutral-900/60 p-2.5 rounded-lg border border-neutral-800">
                <span className="text-white font-bold shrink-0">Dica em Português:</span>
                <span className="text-neutral-300">{currentSlide.footerTipPt}</span>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Response Map Cheatsheet Modal */}
      <ResponseMapOverlay isOpen={showResponseMap} onClose={() => setShowResponseMap(false)} />

      {/* Footer Navigation Bar */}
      <footer className="h-16 px-4 sm:px-6 border-t border-neutral-800 bg-[#0B0F19] flex items-center justify-between shrink-0 relative z-20">
        {/* Progress Bar Line */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-neutral-800">
          <div
            className="h-full bg-white transition-all duration-300 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Left: Quick slide dots + numbering */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === currentSlideIndex
                    ? 'w-8 bg-white'
                    : 'w-2 bg-neutral-700 hover:bg-neutral-500'
                }`}
                title={`Go to slide ${idx + 1}: ${s.title}`}
              />
            ))}
          </div>

          <span className="text-xs font-mono font-bold tracking-widest text-neutral-300 pl-2 border-l border-neutral-800">
            {currentSlideIndex + 1} / {totalSlides}
          </span>
        </div>

        {/* Center: Keyboard hints */}
        <div className="hidden lg:flex items-center gap-4 text-[11px] font-mono text-neutral-500">
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              ←
            </kbd>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              →
            </kbd>
            Navigate
          </span>
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              N
            </kbd>
            Notes
          </span>
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              M
            </kbd>
            Response Map
          </span>
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              Esc
            </kbd>
            Exit
          </span>
        </div>

        {/* Right: Prev / Next Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevSlide}
            disabled={currentSlideIndex === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 text-xs font-mono uppercase tracking-wider text-neutral-300 hover:text-white hover:border-neutral-600 disabled:opacity-30 disabled:pointer-events-none transition"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>
          <button
            onClick={goToNextSlide}
            disabled={currentSlideIndex === totalSlides - 1}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-black text-xs font-mono uppercase font-bold tracking-wider hover:bg-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition shadow"
            aria-label="Next slide"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  )
}
