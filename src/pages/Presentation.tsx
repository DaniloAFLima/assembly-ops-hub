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

interface ChallengeStrategyPair {
  challenge: string
  strategy: string
}

interface ResultsBlock {
  title: string
  items: Array<{
    text: string
    highlight?: string
  }>
}

interface SlideData {
  id: number
  type: 'title' | 'standard' | 'split' | 'challenges' | 'results' | 'closing'
  badge?: string
  title: string
  subtitle?: string
  bullets?: Array<string | { text: string; highlight?: string }>
  challengePairs?: ChallengeStrategyPair[]
  resultBlocks?: ResultsBlock[]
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
    subtitle: 'Uma dor real, repetida todos os dias.',
    bullets: [
      'Os mesmos problemas se repetem em praticamente todos os lotes de montagem',
      'Os problemas até são resolvidos — mas de forma informal, sem registro',
      'Sem formalização, nada é medido: a empresa não sabe o custo nem a frequência das falhas',
      'Decidi unir o aprendizado técnico do curso a uma dor que eu vivo no trabalho — e construir a solução',
    ],
    speakerNotes:
      'A motivação veio de uma dor que sentimos no dia a dia da empresa: os mesmos problemas se repetem em praticamente todos os lotes de montagem, e não há resolução definitiva porque eles nunca são formalizados. Cada turno resolve do jeito que consegue, o problema desaparece por um tempo — e volta. Sem um sistema de controle, isso é imensurável: a empresa não sabe quanto custa, com que frequência acontece, nem qual estação gera mais. Percebi que estava aprendendo tecnologias novas no curso e decidi aplicá-las exatamente nessa dor — estudar resolvendo um problema real, e não um exercício fictício.',
  },
  {
    id: 3,
    type: 'standard',
    badge: '2. Problema',
    title: 'O Problema',
    subtitle: 'A rotina da operação sem controle e rastreabilidade formal',
    bullets: [
      'Problemas recorrentes em todos os lotes, tratados caso a caso',
      'Zero formalização: sem registro de defeito, causa ou responsável',
      'Sem dados, não há métrica — o que não é medido se repete',
      'Decisões baseadas em memória e percepção, não em histórico',
    ],
    speakerNotes:
      'O problema central é operacional e cultural: problemas recorrentes surgem em todos os lotes e continuam sendo tratados caso a caso, na base do improviso. Há zero formalização — não temos registro de tipo de defeito, causa raiz ou responsável pela tratativa. Sem dados consistentes, não há métrica: o que não é medido se repete continuamente e consome recursos silenciosamente. As decisões da liderança acabam sendo tomadas com base em memória recente e percepção individual, nunca em um histórico confiável de dados da fábrica.',
  },
  {
    id: 4,
    type: 'standard',
    badge: '3. Para Quem',
    title: 'Para Quem',
    subtitle: 'Público-alvo: a própria Ecoride AB.',
    bullets: [
      'Solução desenhada exclusivamente para a nossa realidade — não para um mercado genérico',
      'Espelha o fluxo de trabalho atual: mesmo vocabulário, mesmas etapas, mesmos papéis',
      'Ninguém precisa aprender uma nova rotina: o app organiza o que já é feito',
      'A implantação vira apenas a formalização do trabalho diário — barreira de adoção quase zero',
    ],
    speakerNotes:
      'O público beneficiado é a própria Ecoride AB. Escolhi assim de propósito: em vez de construir uma ferramenta genérica, desenhei cada tela para refletir o nosso dia a dia — as estações são as estações reais, as etapas de montagem são as etapas que já seguimos, e o fluxo de uma ordem é o fluxo que a produção já conhece. Por isso a implantação não exige mudança de rotina: o sistema apenas formaliza o trabalho que hoje é informal. É exatamente isso que faz a ferramenta ser adotada de verdade, e não abandonada depois de duas semanas.',
  },
  {
    id: 5,
    type: 'standard',
    badge: '4. Minha Solução',
    title: 'Minha Solução',
    subtitle: 'Um sistema que se molda à fábrica — não o contrário.',
    bullets: [
      'Cada problema do lote vira um registro formal: defeito, estação, causa e foto',
      'Ordens rastreadas pelas 5 etapas reais da produção',
      'O mapa de estações mostra a carga real de cada linha em tempo real',
      {
        text: 'Modelável às mudanças da empresa: nova linha, nova etapa, novo tipo de registro — o sistema acompanha',
        highlight: 'Modelável às mudanças da empresa',
      },
      'Exemplo real: o registro de peças descartadas (scrap) foi solicitado e implementado',
    ],
    speakerNotes:
      'A solução formaliza o que hoje é informal: cada problema do lote vira um registro com defeito, estação, causa e foto; as ordens são rastreadas pelas cinco etapas reais da produção; e o mapa mostra a carga de cada estação em tempo real. Mas o ponto que considero mais importante é outro: o sistema foi feito para se moldar à empresa, não para a empresa se moldar a ele. Se a Ecoride incluir uma linha nova, incluímos uma etapa nova no fluxo. Quando foi solicitado o registro de peças descartadas, ele foi adicionado ao sistema. Ou seja: o app acompanha os padrões que forem solicitados — ele cresce junto com a operação.',
  },
  {
    id: 6,
    type: 'challenges',
    badge: '5 & 6. Desafios & Estratégias',
    title: 'Desafios e Como Superá-los',
    subtitle: 'Alinhando iniciativa técnica, operação real e usabilidade no chão de fábrica',
    challengePairs: [
      {
        challenge:
          'Implantação sem respaldo de cargo — meu cargo atual não é equivalente à minha vontade de implantar; a iniciativa vem de baixo para cima',
        strategy:
          'Entregar valor visível desde o primeiro uso — o sistema começa formalizando o que já existe, sem pedir nada em troca; o resultado convence mais que a proposta',
      },
      {
        challenge:
          'Cadastro inicial de dados reais — nomes, processos e peças reais precisam ser incluídos um a um; a dificuldade inicial de qualquer app',
        strategy:
          'Modelagem espelhando o vocabulário da fábrica, e cadastros simples o suficiente para qualquer um alimentar — o sistema nasce pronto para receber a operação real',
      },
      {
        challenge:
          'Acertar a usabilidade — filtrar como o sistema deve ser usado e melhorar continuamente conforme o uso mostra o que precisa mudar',
        strategy:
          'Iteração com quem usa: observo o uso real e ajusto a interface a cada ciclo, em vez de decidir tudo antes',
      },
    ],
    speakerNotes:
      'Os desafios aqui não são só técnicos. O primeiro é humano: meu cargo não é equivalente à minha vontade de implantar — então o processo é mais difícil, porque a iniciativa nasce de baixo. Minha estratégia é deixar o sistema provar seu valor: ele começa formalizando o que a equipe já faz, sem exigir mudança de rotina, e o resultado fala por si. O segundo é o clássico de qualquer aplicação: o cadastro inicial — incluir os nomes reais, os processos reais e as peças reais, um a um. Para isso, modelei tudo com o vocabulário da fábrica e cadastros simples o bastante para qualquer pessoa alimentar. O terceiro é usabilidade: eu não consigo filtrar de cabeça como o sistema deve ser usado — então a estratégia é iterar: usar, observar o que fica estranho, e melhorar a cada ciclo. O app que existe hoje já passou por várias dessas rodadas.',
  },
  {
    id: 7,
    type: 'results',
    badge: '7. Resultados & Futuro',
    title: 'Resultados',
    subtitle: 'Do diagnóstico simulado ao impacto financeiro e operacional na Ecoride',
    resultBlocks: [
      {
        title: 'O sistema entregou o que eu procurei: números concretos.',
        items: [
          {
            text: 'Os processos simulados mostraram exatamente o que eu buscava: visibilidade sobre o problema principal',
            highlight: 'visibilidade',
          },
          {
            text: 'Números concretos provam que a empresa perde dinheiro sem controle profundo desse item',
            highlight: 'prova que a empresa perde dinheiro',
          },
          {
            text: 'Rastreabilidade com foto, mapa de carga por estação, registro de scrap e histórico auditável já funcionam hoje',
          },
        ],
      },
      {
        title: 'O futuro, se eu conseguir implantar:',
        items: [
          {
            text: 'Com números reais, criar automações de avisos e notificações alimentando os líderes de cada estação',
            highlight: 'automações de avisos e notificações',
          },
          {
            text: 'Agir sobre o problema antes dele acontecer',
          },
          {
            text: 'ROI real para a empresa — e organização para um crescimento mais saudável',
            highlight: 'ROI real',
          },
        ],
      },
    ],
    speakerNotes:
      'Analisando os números dos processos simulados, vejo que o app atingiu as expectativas do que eu estava procurando: dar visibilidade ao problema principal — transformar aquilo que era invisível em números concretos, e provar que a empresa está perdendo dinheiro por não ter um controle mais profundo desse item. Hoje o sistema já entrega rastreabilidade com foto, mapa de carga por estação, registro de peças descartadas e um histórico auditável. E a intenção, se um dia eu conseguir implantar, vai além: com números reais acumulados, podemos criar automações de avisos e notificações para alimentar os líderes de cada estação — atacar o problema antes dele acontecer, e não registrar depois que já custou caro. É aí que entra o ROI real: menos retrabalho, menos sucata, mais previsibilidade — e uma organização preparada para crescer de forma mais saudável.',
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

          {/* SLIDE TYPE 3: CHALLENGES & HOW TO OVERCOME (2 COLUMNS: DESAFIO -> ESTRATÉGIA) */}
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
                  <span className="font-bold text-white">Desafio Enfrentado</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span className="font-bold text-white">Estratégia Adotada</span>
                </div>
              </div>

              {/* 3 Challenge -> Strategy cards */}
              <div className="space-y-4">
                {currentSlide.challengePairs?.map((pair, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5 p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 hover:border-neutral-700 transition"
                  >
                    {/* Left: Desafio */}
                    <div className="space-y-1.5 p-3 rounded-lg bg-neutral-950/60 border border-neutral-800/80">
                      <div className="flex items-center gap-2 md:hidden text-xs font-mono font-bold uppercase text-neutral-400">
                        <AlertOctagon className="w-3.5 h-3.5 text-neutral-300" />
                        <span>Desafio {idx + 1}</span>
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

                    {/* Right: Estratégia */}
                    <div className="space-y-1.5 p-3 rounded-lg bg-neutral-900/90 border border-neutral-700/80 shadow-md">
                      <div className="flex items-center gap-2 md:hidden text-xs font-mono font-bold uppercase text-white">
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        <span>Estratégia {idx + 1}</span>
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

          {/* SLIDE TYPE: RESULTS (2 DISTINCT BLOCKS) */}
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

          {/* SLIDE TYPE: LEGACY SPLIT COLUMNS (FALLBACK) */}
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
