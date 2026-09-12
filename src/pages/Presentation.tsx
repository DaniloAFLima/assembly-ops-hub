import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  FileText,
  ArrowLeft,
  Bike,
  Sparkles,
  Layers,
  Wrench,
  CheckCircle2,
  Target,
  AlertOctagon,
  Workflow,
  HelpCircle,
  Lightbulb,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ecorideLogo from '@/assets/logo-ecoride-6df9c.png'

interface SlideData {
  id: number
  type: 'title' | 'standard' | 'split' | 'closing'
  badge?: string
  title: string
  subtitle?: string
  bullets?: string[]
  splitLeft?: {
    title: string
    items: string[]
  }
  splitRight?: {
    title: string
    items: string[]
  }
  speakerNotes: string
}

const SLIDES: SlideData[] = [
  {
    id: 1,
    type: 'title',
    badge: 'Sessão de Validação de Ideia • Transição de Carreira',
    title: 'EcoRide Assembly Management',
    subtitle: 'Gestão de produção para montagem de e-bikes',
    bullets: [
      'Apresentação de projeto — validação de ideia',
      'Foco em operações industriais reais e rastreabilidade ponta a ponta',
    ],
    speakerNotes:
      'Abertura da sessão: apresentar-se ao coach de carreira e introduzir o projeto. Explicar brevemente o objetivo da reunião: validar o posicionamento do produto, a narrativa de transição e o valor técnico/estratégico demonstrado no sistema EcoRide Assembly Management.',
  },
  {
    id: 2,
    type: 'standard',
    badge: '1. Motivação',
    title: 'Minha Motivação',
    subtitle: 'Por que escolhi construir este projeto de software',
    bullets: [
      'Estou em transição de carreira para a área de tecnologia, com acompanhamento de coach',
      'Escolhi um problema que conheço de perto: a montagem de bicicletas elétricas',
      'A EcoRide AB é uma fabricante sueca de e-bikes — um cenário real e rico em processos',
      'Queria um projeto que unisse meu interesse por mobilidade urbana e meu objetivo de carreira: construir produtos de software que organizam operações reais',
    ],
    speakerNotes:
      'Explicar a transição de carreira ao coach: enfatizar que, em vez de criar um "todo app" ou projeto genérico de tutorial, optei por um projeto com contexto de negócio real, desafios genuínos de dados e lógica operacional. Mobilidade elétrica e sustentabilidade urbana são interesses pessoais fortes, o que trouxe motivação contínua para entender as dores da fábrica sueca EcoRide AB.',
  },
  {
    id: 3,
    type: 'standard',
    badge: '2. Problema',
    title: 'O Problema',
    subtitle:
      'Em pequenas fábricas de montagem de e-bikes, o controle de produção costuma viver em planilhas e papéis',
    bullets: [
      'Ordens de montagem sem visibilidade de status em tempo real',
      'Carga de trabalho das estações invisível — gargalos descobertos tarde',
      'Estoque de peças desconectado da produção',
      'Defeitos de qualidade registrados sem rastreabilidade (foto, estação, lote)',
    ],
    speakerNotes:
      'Dor concreta do cliente: sem visibilidade, o gestor só descobre o gargalo quando a entrega já atrasou. A desconexão entre o estoque e o chão de fábrica gera paralisações inesperadas na linha. Além disso, quando a qualidade não tem rastro (número de série, estação e foto comprobatória), recalls se tornam pesadelos caros e a análise de causa raiz vira mera adivinhação.',
  },
  {
    id: 4,
    type: 'standard',
    badge: '3. Para Quem',
    title: 'Para Quem',
    subtitle: 'Público-alvo: pequenas e médias fábricas de montagem de e-bikes',
    bullets: [
      'Gerentes de produção que precisam de visão consolidada do chão de fábrica',
      'Líderes de estação que acompanham ordens e capacidade',
      'Equipes de qualidade que auditam defeitos e need de rastreabilidade',
      'Exemplo real: EcoRide AB, montadora sueca com linha de 5 estações',
    ],
    speakerNotes:
      'Foco de nicho bem delimitado: o produto não tenta resolver tudo para qualquer tipo de manufatura genérica. Ao focar no nicho de e-bikes, ganhamos vocabulário técnico preciso (baterias, chicotes elétricos, sensores de torque, calibração Shimano/Bafang) e mapeamos processos reais em 5 estações sequenciais.',
  },
  {
    id: 5,
    type: 'standard',
    badge: '4. Minha Solução',
    title: 'Minha Solução',
    subtitle: 'EcoRide Assembly Management — uma aplicação web de gestão de produção',
    bullets: [
      'Dashboard com indicadores em tempo real: ordens ativas, unidades concluídas, alertas de qualidade',
      'Assembly Orders: ciclo completo em 5 etapas — recepção → chassi → fiação elétrica → qualidade → embalagem',
      'Workstations: mapa do chão de fábrica com carga ativa por estação',
      'Inventory com alertas de estoque baixo por estação',
      'Defects: auditoria de qualidade com fotos, severidade e rastreabilidade por série',
    ],
    speakerNotes:
      'Demonstrar é melhor do que descrever: se houver tempo na sessão com o coach, alternar para o app ao vivo para mostrar a tela inicial com métricas reais, o arrasto das ordens e o mapa interativo das estações. Caso o tempo seja curto, percorrer esta lista destacando o fluxo completo que uma bicicleta percorre do recebimento à expedição.',
  },
  {
    id: 6,
    type: 'split',
    badge: '5 & 6. Desafios & Como Superá-los',
    title: 'Desafios e Como Superá-los',
    subtitle: 'Decisões técnicas e de produto que garantiram a entrega',
    splitLeft: {
      title: 'Desafios Enfrentados',
      items: [
        'Modelar dados interligados (ordens, estações, estoque, defeitos) sem inconsistência',
        'Manter o escopo sob controle em um domínio com muitas entidades',
        'Validar o sistema sem dados reais de fábrica',
        'Construir UI de operação que funcione em desktop e mobile',
      ],
    },
    splitRight: {
      title: 'Como Supero',
      items: [
        'Backend com banco relacional (PocketBase) e coleções normalizadas, com regras de integridade',
        'Escopo em ondas: núcleo primeiro (ordens + estações), depois qualidade, relatórios e simulação',
        'Simulador de produção próprio que gera lotes e defeitos realistas para testar o sistema de ponta a ponta',
        'Design responsivo desde o início, com layout adaptativo (sidebar no desktop, abas no mobile)',
      ],
    },
    speakerNotes:
      'Destacar especialmente o Simulador de Produção como decisão de engenharia de destaque: para não depender de uma fábrica real para validar telas e cargas de banco, construí um motor de simulação que alimenta lotes sintéticos, simula gargalos e gera defeitos realistas. Explicar também a disciplina do desenvolvimento em ondas concêntricas.',
  },
  {
    id: 7,
    type: 'standard',
    badge: '7. Resultados',
    title: 'Resultados',
    subtitle: 'O que o sistema faz na prática hoje',
    bullets: [
      'Uma ordem de e-bike percorre as 5 etapas com status, prioridade e estação atribuída — tudo visível no dashboard',
      'O mapa de estações mostra a carga ativa de cada linha em tempo real',
      'Defeitos registrados com foto, severidade e número de série — rastreabilidade completa',
      'Relatórios de produção e não-qualidade para decisão',
      'Valor entregue: gargalos visíveis antes de virarem atraso, e qualidade com histórico auditável',
    ],
    speakerNotes:
      'Fechar amarrando a entrega de valor tangível: o software reduz o tempo que os gerentes gastavam ligando ou correndo pelo galpão para saber o status de um pedido. O valor não está em telas bonitas, mas em prever gargalos antes que gerem atrasos contratuais e garantir recall cirúrgico com auditoria fotográfica. O sistema é robusto e está pronto para receber novas integrações.',
  },
  {
    id: 8,
    type: 'closing',
    badge: 'Conclusão',
    title: 'Obrigado!',
    subtitle: 'Pronto para perguntas e feedback',
    speakerNotes:
      'Agradecer a atenção do coach. Convidar para rodada de perguntas, feedbacks sobre apresentação, postura, clareza técnica e direcionamento para oportunidades de mercado na área de tecnologia e produto.',
  },
]

export default function PresentationPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const presenterName = user?.name || 'Danilo Lima'
  const currentSlide = SLIDES[currentSlideIndex]
  const totalSlides = SLIDES.length

  const goToNextSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.min(prev + 1, totalSlides - 1))
  }, [totalSlides])

  const goToPrevSlide = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.max(prev - 1, 0))
  }, [])

  const exitPresentation = useCallback(() => {
    navigate('/')
  }, [navigate])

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
        exitPresentation()
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        setShowNotes((prev) => !prev)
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
  }, [goToNextSlide, goToPrevSlide, exitPresentation, totalSlides])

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
      <header className="h-14 px-6 flex items-center justify-between border-b border-neutral-800 bg-[#0B0F19]/90 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={exitPresentation}
            className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white px-2.5 py-1.5 rounded border border-neutral-800 hover:border-neutral-600 transition"
            title="Voltar ao Dashboard (Esc)"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
            <kbd className="hidden sm:inline-block ml-1 text-[10px] text-neutral-500 bg-neutral-900 px-1 py-0.5 rounded border border-neutral-800">
              Esc
            </kbd>
          </button>

          <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-neutral-800">
            <div className="bg-white px-2 py-0.5 rounded flex items-center justify-center">
              <img src={ecorideLogo} alt="EcoRide" className="h-4 w-auto object-contain" />
            </div>
            <span className="text-xs font-mono text-neutral-400">Deck de Validação de Ideia</span>
          </div>
        </div>

        {/* Center slide counter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold tracking-widest text-neutral-200">
            {currentSlideIndex + 1} / {totalSlides}
          </span>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-2.5 py-1.5 rounded border transition ${
              showNotes
                ? 'bg-white text-black border-white font-bold'
                : 'text-neutral-300 border-neutral-800 hover:text-white hover:border-neutral-600'
            }`}
            title="Alternar Speaker Notes (tecla N)"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes</span>
            <kbd
              className={`text-[10px] px-1 py-0.2 rounded border ${
                showNotes
                  ? 'bg-neutral-200 text-black border-neutral-400'
                  : 'bg-neutral-900 text-neutral-500 border-neutral-800'
              }`}
            >
              N
            </kbd>
          </button>

          <button
            onClick={toggleFullscreen}
            className="hidden sm:flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-neutral-300 hover:text-white px-2.5 py-1.5 rounded border border-neutral-800 hover:border-neutral-600 transition"
            title="Alternar tela cheia (F)"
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
      <main className="flex-1 relative flex items-center justify-center p-6 md:p-12 lg:p-16 overflow-hidden">
        {/* Subtle grid background Scandinavian style */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Active Slide content card */}
        <div
          key={currentSlide.id}
          className="w-full max-w-5xl mx-auto flex flex-col justify-center animate-in fade-in duration-300 transition-all"
        >
          {/* SLIDE TYPE 1: TITLE COVER */}
          {currentSlide.type === 'title' && (
            <div className="flex flex-col items-center text-center space-y-8 py-8">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-neutral-700 bg-neutral-900 text-neutral-300 text-xs font-mono uppercase tracking-widest">
                <Bike className="w-4 h-4 text-white" />
                <span>{currentSlide.badge}</span>
              </div>

              <div className="space-y-4 max-w-3xl">
                <div className="flex justify-center mb-6">
                  <div className="bg-white px-5 py-3 rounded-xl shadow-2xl border border-neutral-300">
                    <img
                      src={ecorideLogo}
                      alt="EcoRide AB"
                      className="h-10 md:h-12 w-auto object-contain"
                    />
                  </div>
                </div>

                <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-tight">
                  {currentSlide.title}
                </h1>
                <p className="text-xl md:text-2xl text-neutral-300 font-light max-w-2xl mx-auto leading-relaxed">
                  {currentSlide.subtitle}
                </p>
              </div>

              <div className="pt-6 border-t border-neutral-800/80 w-full max-w-xl flex flex-col sm:flex-row items-center justify-between text-neutral-400 text-sm font-mono gap-3">
                <span className="font-semibold text-white uppercase tracking-wider">
                  Apresentação de projeto — validação de ideia
                </span>
                <span className="text-neutral-500">•</span>
                <span className="text-neutral-300">Danilo Lima</span>
              </div>
            </div>
          )}

          {/* SLIDE TYPE 2: STANDARD BULLETS */}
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
              <ul className="space-y-4 md:space-y-5 pt-2">
                {currentSlide.bullets?.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-4 p-4 rounded-xl border border-neutral-800/80 bg-neutral-900/40 hover:bg-neutral-900/80 hover:border-neutral-700 transition"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white text-black font-mono font-bold flex items-center justify-center shrink-0 text-sm mt-0.5 shadow-sm">
                      0{idx + 1}
                    </div>
                    <p className="text-base md:text-xl text-neutral-200 font-light leading-relaxed">
                      {bullet}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SLIDE TYPE 3: SPLIT COLUMNS (CHALLENGES & OVERCOMING) */}
          {currentSlide.type === 'split' && (
            <div className="space-y-8 max-w-5xl mx-auto w-full">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Left Column: Desafios */}
                <div className="p-6 rounded-2xl border border-neutral-800 bg-neutral-900/30 space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-800">
                    <AlertOctagon className="w-5 h-5 text-white" />
                    <h3 className="text-lg md:text-xl font-bold text-white font-mono uppercase tracking-wide">
                      {currentSlide.splitLeft?.title}
                    </h3>
                  </div>
                  <ul className="space-y-3.5">
                    {currentSlide.splitLeft?.items.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm md:text-base text-neutral-300 font-light leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right Column: Como Supero */}
                <div className="p-6 rounded-2xl border border-neutral-700 bg-neutral-900/80 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-700">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                    <h3 className="text-lg md:text-xl font-bold text-white font-mono uppercase tracking-wide">
                      {currentSlide.splitRight?.title}
                    </h3>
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

          {/* SLIDE TYPE 4: CLOSING THANK YOU */}
          {currentSlide.type === 'closing' && (
            <div className="flex flex-col items-center text-center space-y-8 py-10">
              <div className="w-20 h-20 rounded-full bg-white text-black flex items-center justify-center shadow-2xl mb-2">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-4 max-w-2xl">
                <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight">
                  {currentSlide.title}
                </h1>
                <div className="h-px w-24 bg-neutral-700 mx-auto my-4" />
                <p className="text-xl md:text-3xl font-mono text-neutral-200">
                  EcoRide Assembly Management — {presenterName}
                </p>
                <p className="text-lg md:text-xl text-neutral-400 font-light pt-2">
                  {currentSlide.subtitle}
                </p>
              </div>

              <div className="pt-8 flex flex-col sm:flex-row items-center gap-4">
                <button
                  onClick={exitPresentation}
                  className="px-6 py-3 rounded-lg bg-white text-black font-semibold text-sm hover:bg-neutral-200 transition font-mono uppercase tracking-wider flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Voltar ao App / Dashboard
                </button>
                <button
                  onClick={() => setCurrentSlideIndex(0)}
                  className="px-5 py-3 rounded-lg border border-neutral-700 text-neutral-300 font-mono text-xs hover:text-white hover:border-neutral-500 transition uppercase tracking-wider"
                >
                  Reiniciar Apresentação (Slide 1)
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* SPEAKER NOTES DRAWER / OVERLAY */}
      {showNotes && (
        <div className="shrink-0 border-t border-neutral-700 bg-[#111827] text-neutral-200 p-4 md:px-8 max-h-56 overflow-y-auto animate-in slide-in-from-bottom-2 duration-200 shadow-2xl">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-white" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                  Speaker Notes (Notas de Fala) — Slide {currentSlide.id}: {currentSlide.title}
                </span>
              </div>
              <button
                onClick={() => setShowNotes(false)}
                className="text-neutral-400 hover:text-white text-xs font-mono uppercase"
              >
                Fechar [N]
              </button>
            </div>
            <p className="text-sm md:text-base text-neutral-300 font-sans leading-relaxed">
              {currentSlide.speakerNotes}
            </p>
          </div>
        </div>
      )}

      {/* Footer Navigation Bar */}
      <footer className="h-16 px-6 border-t border-neutral-800 bg-[#0B0F19] flex items-center justify-between shrink-0 relative">
        {/* Progress Bar Line */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-neutral-800">
          <div
            className="h-full bg-white transition-all duration-300 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Left: Quick slide dots */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlideIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === currentSlideIndex
                  ? 'w-8 bg-white'
                  : 'w-2 bg-neutral-700 hover:bg-neutral-500'
              }`}
              title={`Ir para slide ${idx + 1}: ${s.title}`}
            />
          ))}
        </div>

        {/* Keyboard hints */}
        <div className="hidden lg:flex items-center gap-4 text-[11px] font-mono text-neutral-500">
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              ←
            </kbd>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              →
            </kbd>
            Navegar
          </span>
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              N
            </kbd>
            Notas
          </span>
          <span>
            <kbd className="bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 mr-1">
              Esc
            </kbd>
            Sair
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
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-black text-xs font-mono uppercase font-bold tracking-wider hover:bg-neutral-200 disabled:opacity-30 disabled:pointer-events-none transition"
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
