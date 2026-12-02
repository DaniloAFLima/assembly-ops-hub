export interface ChallengeStrategyPair {
  challenge: string
  strategy: string
}

export interface ResultsBlock {
  title: string
  items: Array<{
    text: string
    highlight?: string
  }>
}

export interface VisionSector {
  sector: string
  role: string
  alignmentQuote: string
  metricOrFocus: string
}

export interface MetricCard {
  value: string
  label: string
  subtext?: string
  highlight?: boolean
}

export interface SlideData {
  id: number
  type:
    | 'title'
    | 'standard'
    | 'split'
    | 'challenges'
    | 'results'
    | 'closing'
    | 'numbers'
    | 'vision'
    | 'spin-split'
  badge?: string
  title: string
  subtitle?: string
  bullets?: Array<string | { text: string; highlight?: string }>
  challengePairs?: ChallengeStrategyPair[]
  resultBlocks?: ResultsBlock[]
  metricCards?: MetricCard[]
  visionSectors?: VisionSector[]
  liveDemoReminder?: string // e.g. "→ switch to live app now"
  hasLiveDemoPoint?: boolean
  centralQuestion?: string
  impactLine?: string
  splitLeft?: {
    title: string
    subtitle?: string
    items: string[]
  }
  splitRight?: {
    title: string
    subtitle?: string
    items: string[]
  }
  speakerNotes: string
  footerTipPt?: string // Tip in Portuguese at the bottom of the speech notes
}

export interface PresentationDeck {
  id: 'course' | 'ecoride'
  title: string
  shortTitle: string
  tagline: string
  badge: string
  slides: SlideData[]
}

// 1. Course Presentation (Original presentation, renamed / identified as Course Presentation)
export const COURSE_SLIDES: SlideData[] = [
  {
    id: 1,
    type: 'title',
    badge: 'Course Validation Session • Career Transition',
    title: 'Eco Bike Assembly Management',
    subtitle: 'Production management for e-bike assembly lines',
    bullets: [
      'Project presentation — concept and operational validation',
      'Focus on real industrial floor operations and end-to-end traceability',
    ],
    speakerNotes:
      'Opening of the session: introduce yourself to the career coach and set the stage for the project. Explain the session objective: validating product positioning, career transition narrative, and technical/strategic value demonstrated in the Eco Bike Assembly Management system.',
    footerTipPt:
      'Dica: Mantenha postura serena e apresente a transição de carreira com naturalidade.',
  },
  {
    id: 2,
    type: 'standard',
    badge: '1. Motivation',
    title: 'My Motivation',
    subtitle: 'A real pain repeated every single day on the floor.',
    bullets: [
      'The exact same problems recur across practically every assembly batch',
      'Issues are eventually solved — but informally, with zero traceable log',
      'Without formal logging, nothing is measured: the company cannot quantify cost or defect frequency',
      'I decided to merge technical learning from the course with the real pain I live at work — and build the solution',
    ],
    speakerNotes:
      'The motivation came directly from the daily pain we experience on the assembly floor: recurring issues repeat across batches, fixed on an ad-hoc basis with no official records. Without tracking, management cannot measure the true cost, scrap rates, or which station generates the bottleneck. I used course learnings to build a system that solves our real problem rather than a toy project.',
    footerTipPt:
      'Dica: Conecte a dor do chão de fábrica com a motivação genuína de resolver com tecnologia.',
  },
  {
    id: 3,
    type: 'standard',
    badge: '2. Problem',
    title: 'The Problem',
    subtitle: 'Daily operations without formal quality control and traceability',
    bullets: [
      'Recurring issues across all batches, handled case-by-case with improvisation',
      'Zero formalization: no log of defect category, root cause, or station ownership',
      'Without data there are no metrics — unmeasured defects multiply silently',
      'Leadership decisions rely on recent memory and gut feeling, not historical floor data',
    ],
    speakerNotes:
      'The core issue is both operational and cultural: recurring defects are tackled with improvisation. There is zero systematic logging — no defect category, no root cause attribution, no workstation accountability. Without continuous metrics, costly errors repeat silently. Executive decisions lean on subjective perception instead of factual floor history.',
    footerTipPt:
      'Dica: Enfatize o contraste entre decisões por intuição e decisões guiadas por dados históricos.',
  },
  {
    id: 4,
    type: 'standard',
    badge: '3. Target Audience',
    title: 'Who It Is For',
    subtitle: 'Tailored specifically for Eco Bike AB operations.',
    bullets: [
      'Designed exclusively around our factory reality — not generic off-the-shelf software',
      'Mirrors the actual assembly floor: exact vocabulary, real stages, existing operator roles',
      'No new routine to learn: the application structures what the team already does',
      'Rollout simply formalizes daily work — virtually zero user adoption friction',
    ],
    speakerNotes:
      'The target beneficiary is Eco Bike AB itself. Rather than a bloated generic MES, every screen reflects our current layout — actual workstations, real assembly stages, familiar terminology. Deployment is painless because workers do not have to learn new habits; it simply formalizes what is already being executed.',
    footerTipPt:
      'Dica: Mostre que adoção imediata só acontece quando o software respeita o linguajar do operador.',
  },
  {
    id: 5,
    type: 'standard',
    badge: '4. The Solution',
    title: 'The Solution',
    subtitle: 'A system molded to the factory — not the factory to the software.',
    bullets: [
      'Every batch issue becomes a formal record: defect, workstation, cause, and photo evidence',
      'Assembly orders tracked through the 5 real stages of production',
      'Real-time workstation load map displays line balance and bottlenecks',
      {
        text: 'Adaptive to company changes: new line, extra stage, custom logging — the system evolves seamlessly',
        highlight: 'Adaptive to company changes',
      },
      'Real example: scrap parts tracking was requested and deployed in production',
    ],
    speakerNotes:
      'The solution formalizes what was once invisible: photo-tracked defects, 5-stage live status, and real-time station capacity. Most importantly, it is built to adapt as Eco Bike grows. When a new line or scrap tracking is needed, the platform accommodates the requirement immediately.',
    footerTipPt:
      'Dica: Destaque a agilidade de adaptação como diferencial competitivo contra softwares engessados.',
  },
  {
    id: 6,
    type: 'challenges',
    badge: '5 & 6. Challenges & Strategy',
    title: 'Challenges and Overcoming Them',
    subtitle: 'Aligning bottom-up initiative, floor reality, and software usability',
    challengePairs: [
      {
        challenge:
          'Bottom-up rollout — current role does not have formal executive authority; initiative starts from the ground up',
        strategy:
          'Deliver visible floor value from day one — start by formalizing existing habits; let tangible results convince leadership',
      },
      {
        challenge:
          'Initial catalog setup — real part numbers, bike specs, and workstations must be registered accurately',
        strategy:
          'Factory vocabulary mirrored in intuitive forms, so any lead operator can update parameters without IT friction',
      },
      {
        challenge:
          'Floor usability — tuning ergonomics for operators wearing gloves and working under tight takt times',
        strategy:
          'Direct iteration with line operators: observing real shifts and trimming unnecessary clicks each sprint',
      },
    ],
    speakerNotes:
      'Challenges were operational and cultural. First, bottom-up initiative without executive title: overcome by letting concrete results speak. Second, master data ingestion: overcome by mirroring shop-floor terminology. Third, operator usability: refined through live feedback right next to the assembly stands.',
    footerTipPt:
      'Dica: Demonstre resiliência ao explicar como contornou a falta de autoridade formal através da entrega de valor.',
  },
  {
    id: 7,
    type: 'results',
    badge: '7. Results & Future',
    title: 'Results',
    subtitle: 'From simulation diagnostics to measurable financial and operational impact',
    resultBlocks: [
      {
        title: 'Concrete metrics and floor visibility delivered today:',
        items: [
          {
            text: 'Simulated and live workflows revealed the exact bottleneck consuming line throughput',
            highlight: 'visibility',
          },
          {
            text: 'Concrete figures demonstrate financial drain caused by unmonitored scrap and rework',
            highlight: 'financial drain',
          },
          {
            text: 'Photo-tracked defect log, load map, scrap cost calculations, and auditable history are fully operational',
          },
        ],
      },
      {
        title: 'The road ahead with full implementation:',
        items: [
          {
            text: 'Automated alerts and notifications directly to station leads before backlogs cascade',
            highlight: 'automated alerts',
          },
          {
            text: 'Proactive quality intervention before defective assemblies leave preliminary stages',
          },
          {
            text: 'Measurable ROI: reduced rework hours, lower scrap costs, and controlled scaling',
            highlight: 'Measurable ROI',
          },
        ],
      },
    ],
    speakerNotes:
      'The platform proved its thesis: turning invisible floor losses into actionable metrics. With photo defect logs and live station balancing running, the roadmap expands into automated alerts, preventive station stops, and direct financial return through scrap reduction.',
    footerTipPt:
      'Dica: Feche com clareza sobre o ROI e a prontidão do sistema para entrar em operação contínua.',
  },
  {
    id: 8,
    type: 'closing',
    badge: 'Conclusion',
    title: 'Thank You!',
    subtitle: 'Ready for feedback, questions, and discussion',
    speakerNotes:
      'Thank the coach and audience for their attention. Open the floor for questions, feedback on technical architecture, product positioning, and recommendations for commercial or career next steps.',
    footerTipPt: 'Dica: Agradeça com entusiasmo e convide abertamente para perguntas críticas.',
  },
]

// 2. Eco Bike Presentation (New pitch deck following the consultative SPIN Selling structure)
export const ECORIDE_SLIDES: SlideData[] = [
  // Slide 1: Hook
  {
    id: 1,
    type: 'title',
    badge: 'Eco Bike Executive Pitch • Internal Initiative',
    title: 'Eco Bike Assembly Management',
    subtitle: '“I built this on my own, from watching our day-to-day.”',
    bullets: [
      'A purpose-built operational nerve center designed directly on our assembly floor',
      'Zero cost, zero external contractors, zero disruption to existing production rhythm',
    ],
    liveDemoReminder: '→ switch to live app now',
    hasLiveDemoPoint: true,
    speakerNotes:
      'Opening hook (SPIN): "I built this on my own, from watching our day-to-day on the factory floor. Nobody asked me to, and it cost the company zero crowns. I did it because every morning we walk past the same friction, the same missing parts, and the same unrecorded defects. Take a quick look right here on my laptop — this is our live factory floor running right now."',
    footerTipPt:
      'Dica: Fale com calma e autoridade humilde. A frase "I built this on my own" desarma ceticismo imediatamente.',
  },

  // Slide 2: The Numbers (Centering on the realistic question of doubling production)
  {
    id: 2,
    type: 'numbers',
    badge: 'The Question of Scale',
    title: 'What if we double production next month?',
    subtitle:
      'A realistic question for our floor: numbers as operational context, not declarations.',
    centralQuestion: 'What if we double production next month?',
    impactLine: 'Would our defects double with it — or would it become an unsolvable problem?',
    metricCards: [
      {
        value: '150',
        label: 'Bikes / Day Capacity',
        subtext: 'Theoretical ceiling of our assembly line layout',
      },
      {
        value: '60',
        label: 'Bikes Produced / Day',
        subtext: 'Current average real daily output',
      },
      {
        value: '90',
        label: 'Idle Bikes / Day',
        subtext: 'Unrealized capacity disappearing into floor friction',
      },
      {
        value: '1 Shift',
        label: 'Shift Duration',
        subtext: '9 continuous operating hours per day',
      },
      {
        value: '+70%',
        label: 'Target Increase',
        subtext: 'Company growth objective fueling the question of scale',
        highlight: true,
      },
    ],
    speakerNotes:
      'The Question of Scale (Situation): "Let’s ask ourselves a realistic question before defending any number: what if we double production next month? Look at our reality on screen — our line is rated for 150 bikes per day, yet today we produce 60 across our single 9-hour shift, with a +70% target on the horizon. If we push to double output tomorrow, would our defects simply double with it — or would it turn into an unsolvable problem on the floor because we cannot even see where today’s defects come from?"',
    footerTipPt:
      'Dica: Abra o slide lançando a pergunta diretamente para a mesa antes de apontar os números. A pergunta cria curiosidade e tensão produtiva sobre escala.',
  },

  // Slide 3: Situation → Problem
  {
    id: 3,
    type: 'spin-split',
    badge: 'Situation → Problem',
    title: 'The Core Friction',
    subtitle: 'As production scales up, how does quality data scale with it?',
    centralQuestion: 'What’s the single biggest reason for that gap?',
    splitLeft: {
      title: 'Situation on the Floor',
      subtitle: 'Where we operate today',
      items: [
        'Operators work hard to hit daily targets across tight takt times',
        'Line bottlenecks shift dynamically from station to station each afternoon',
        'Defects and rework are resolved on the spot through personal ingenuity',
        'Information stays trapped in heads, whiteboards, or fleeting verbal chats',
      ],
    },
    splitRight: {
      title: 'The Core Problem',
      subtitle: 'The blind spot in the system',
      items: [
        'Quality data does not scale when output scales — it breaks down entirely',
        'Zero structured logging of defect types, root causes, or component batches',
        'Rework hours are invisible on financial balance sheets until warranty claims spike',
        'Leadership manages by impression and recent memory instead of live floor telemetry',
      ],
    },
    speakerNotes:
      'Situation → Problem (SPIN): "Following up on that question — if we try to scale, how does quality data scale with it? Right now, when a wheel hub binds or a wiring harness snags, the operator solves it quietly. That dedication is admirable, but from a systems perspective, the data vanishes. So what is the single biggest reason for that 90-bike gap? It is not lack of effort from our team — it is complete blindness to where time and scrap are bleeding before we attempt to double volume."',
    footerTipPt:
      'Dica: Conecte diretamente com a pergunta do slide anterior: sem rastreabilidade, qualquer tentativa de dobrar produção dobra a cegueira.',
  },

  // Slide 4: Implication
  {
    id: 4,
    type: 'split',
    badge: 'Implication (The Risk of Scaling)',
    title: 'Muscle vs. Nervous System',
    subtitle: '“Every defect that repeats will also double.”',
    splitLeft: {
      title: 'Muscle (Hardware & People)',
      subtitle: 'Scaling up investments',
      items: [
        'Adding a second line, new tooling, and additional assembly stands',
        'Hiring new operators who lack the tribal knowledge of senior assemblers',
        'Purchasing higher component volumes with tighter vendor delivery windows',
        'Doubling mechanical throughput without upgrading operational feedback loops',
      ],
    },
    splitRight: {
      title: 'Nervous System (Data & Visibility)',
      subtitle: 'Frozen in time',
      items: [
        'Visibility remains frozen in time: sticky notes, verbal handovers, end-of-week summaries',
        'Every defect that repeats today will repeat twice as often tomorrow at higher volumes',
        'Scrap costs compound exponentially when uninspected sub-assemblies travel downline',
        'Without a nervous system, added muscle only creates faster, more expensive chaos',
      ],
    },
    speakerNotes:
      'Implication (SPIN): "Here is the confirmation of what we asked on slide 2: if we add muscle without building a nervous system, every defect that repeats will also double. We can buy more stands and hire 10 more operators to double production, but if our data visibility remains frozen in time, we are simply multiplying defects and scrap at higher velocity. When an uninspected bracket defects at station 2, it wastes labor across the entire line before anyone flags it. Added muscle without sensory feedback turns into an unsolvable problem."',
    footerTipPt:
      'Dica: Reitere a frase-chave com firmeza: "Every defect that repeats will also double". Confirma exatamente a pergunta levantada no slide 2.',
  },

  // Slide 5: Proof
  {
    id: 5,
    type: 'results',
    badge: 'Proof • Working System Today',
    title: 'The System Exists & Works Today',
    subtitle: 'Built from zero budget, tailored directly to our exact assembly cells.',
    liveDemoReminder: '→ switch to live app now',
    hasLiveDemoPoint: true,
    resultBlocks: [
      {
        title: 'Core operational modules active right now:',
        items: [
          {
            text: 'Photo-tracked defect log with instant categorization and operator attribution',
            highlight: 'Photo-tracked defect log',
          },
          {
            text: 'Real-time workstation load map showing live station balance and line bottlenecks',
            highlight: 'workstation load map',
          },
          {
            text: 'Automated scrap cost tracking calculating financial impact per rejected component',
            highlight: 'scrap cost tracking',
          },
          {
            text: 'Auditable historical log of every bike serial number and assembly stage completion',
            highlight: 'auditable history',
          },
        ],
      },
      {
        title: 'Zero financial & technical friction:',
        items: [
          {
            text: 'Built single-handedly at zero software license cost to Eco Bike',
            highlight: 'zero budget',
          },
          {
            text: 'Runs on modern, lightweight, rock-solid architecture with full mobile & tablet ergonomics',
          },
          {
            text: 'Ready for a live demonstration right now on our actual bikes and stations',
            highlight: 'live demo',
          },
        ],
      },
    ],
    speakerNotes:
      'Proof (Need-Payoff): "This is not a slide mockup or a consultant’s proposal. The system exists and works today. We have a photo-tracked defect log where an operator takes a picture on a floor tablet in three seconds. We have a live workstation load map showing who is blocked and where parts are backing up. We track scrap costs down to the exact krona. It was built with zero budget, and we can switch to the live app right this second to see it running."',
    footerTipPt:
      'Dica: Este é o momento do segundo Live Demo Point. Mude a janela para o app real se o chefe demonstrar curiosidade visual.',
  },

  // Slide 6: The Vision
  {
    id: 6,
    type: 'vision',
    badge: 'The Vision • Cross-Department Alignment',
    title: 'The Vision Across 5 Sectors',
    subtitle: 'One coherent operational truth connecting every department in Eco Bike.',
    visionSectors: [
      {
        sector: 'Production',
        role: 'Shop floor & assembly leads',
        alignmentQuote:
          '“I know exactly what is stuck, why it is stuck, and which station needs help right now.”',
        metricOrFocus: 'Takt time adherence, zero unlogged rework, balanced station workloads.',
      },
      {
        sector: 'Sales',
        role: 'Commercial & dealer accounts',
        alignmentQuote:
          '“I can promise delivery dates to our dealer network with 100% confidence.”',
        metricOrFocus: 'Reliable lead times, accurate batch ETAs, customer trust protected.',
      },
      {
        sector: 'Logistics',
        role: 'Warehouse & inbound parts',
        alignmentQuote:
          '“We feed the line based on actual consumption, not panicked morning shouts.”',
        metricOrFocus: 'BOM synchronization, buffer stock accuracy, scrap replacement visibility.',
      },
      {
        sector: 'HR',
        role: 'Workforce & floor training',
        alignmentQuote:
          '“New assemblers get up to speed in days because work instructions and standards are visual.”',
        metricOrFocus: 'Rapid onboarding, standardized ergonomics, lower operator turnover stress.',
      },
      {
        sector: 'Marketing',
        role: 'Brand & customer experience',
        alignmentQuote:
          '“We sell Swedish quality backed by auditable, serial-numbered factory traceability.”',
        metricOrFocus:
          'Zero-defect brand reputation, bulletproof warranty compliance, marketing claims backed by real data.',
      },
    ],
    speakerNotes:
      'The Vision (Cross-Department): "Here is what happens when we turn the lights on across all five sectors: Production knows where bottlenecks live before lunch. Sales gives dealers firm delivery dates instead of excuses. Logistics replenishes parts based on actual consumption rather than panic shouts across the hall. HR onboards new hires in half the time because visual instructions and defect samples are right on the screen. And Marketing can proudly market Swedish reliability backed by verifiable serial data. Every sector wins, and everyone speaks the same numbers."',
    footerTipPt:
      'Dica: Passe por cada setor com ritmo constante. Mostre que o sistema não é só do chão de fábrica, mas da empresa inteira.',
  },

  // Slide 7: The Ask
  {
    id: 7,
    type: 'standard',
    badge: 'The Ask • 30-Day Pilot Proposal',
    title: 'The Ask',
    subtitle: '30 days. Zero budget risk. Starting wherever the bottleneck hurts first.',
    bullets: [
      {
        text: 'A 30-day trial pilot on a single sub-assembly line or workstation cluster',
        highlight: '30 days',
      },
      {
        text: 'Zero financial cost beyond my existing working hours — no software licenses or hardware purchases required',
        highlight: 'no cost beyond my time',
      },
      {
        text: 'Starting wherever the bottleneck hurts the most: defect logging, scrap costs, or station line balancing',
        highlight: 'wherever the bottleneck hurts first',
      },
      {
        text: 'Full transparency: weekly 15-minute operational reviews with hard scrap and output metrics',
        highlight: 'Full transparency',
      },
      {
        text: 'At the end of day 30, you decide based on hard data whether we expand it or shut it down',
      },
    ],
    speakerNotes:
      'The Ask (Low Friction): "My ask today is very simple: give me 30 days to run this as an official floor pilot on our biggest bottleneck station. It costs the company zero crowns beyond the hours I already work here. We do not need outside consultants or expensive enterprise licenses. We deploy it where it hurts most right now. If after 30 days the numbers do not clearly prove less scrap and faster resolution, we turn it off with zero hard feelings."',
    footerTipPt:
      'Dica: Seja cirúrgico na proposta: 30 dias, custo zero, foco na maior dor. Quanto menor a barreira de entrada, mais fácil o sim.',
  },

  // Slide 8: Risk Zero
  {
    id: 8,
    type: 'closing',
    badge: 'Risk Zero • Clean Decision',
    title: 'Risk Zero',
    subtitle: '“No hard feelings either way.”',
    bullets: [
      'If it proves its ROI within 30 days: we unlock capacity and scale cleanly toward our +70% target',
      'If it does not fit company priorities: we walk away with valuable data and zero money spent',
      'The system is built, tested, and ready to turn on tomorrow morning',
    ],
    speakerNotes:
      'Risk Zero Closing: "There is literally zero downside for Eco Bike. If it works, we gain the visibility needed to unlock that 90-bike idle gap and hit our +70% growth target without burning out our people. If it doesn’t, we have lost nothing, spent nothing, and we have clean data we never had before. No hard feelings either way. Can we test it on line 1 starting Monday?"',
    footerTipPt:
      'Dica: Termine com "No hard feelings either way" e faça a pergunta de fechamento direta: podemos testar na segunda-feira?',
  },
]

export const PRESENTATION_DECKS: Record<'course' | 'ecoride', PresentationDeck> = {
  course: {
    id: 'course',
    title: 'Course Presentation',
    shortTitle: 'Course Deck',
    tagline: 'Idea Validation & Career Transition Deck',
    badge: 'Course Validation',
    slides: COURSE_SLIDES,
  },
  ecoride: {
    id: 'ecoride',
    title: 'Eco Bike Presentation',
    shortTitle: 'Eco Bike Pitch',
    tagline: 'SPIN Pitch Deck for Eco Bike Leadership',
    badge: 'Eco Bike Pitch (SPIN)',
    slides: ECORIDE_SLIDES,
  },
}
