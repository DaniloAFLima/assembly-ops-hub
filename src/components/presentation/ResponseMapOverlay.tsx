import React, { useState } from 'react'
import {
  X,
  HelpCircle,
  ShieldCheck,
  Cpu,
  PlugZap,
  UserCheck,
  AlertCircle,
  Clock,
  Sparkles,
  RefreshCw,
  Server,
  Database,
  Lock,
  Video,
  DollarSign,
  Download,
  Code2,
  Share2,
  FileSpreadsheet,
  Workflow,
  Copy,
  Check,
} from 'lucide-react'

interface ResponseMapOverlayProps {
  isOpen: boolean
  onClose: () => void
}

type TabType = 'reactions' | 'tech' | 'integration'

export function ResponseMapOverlay({ isOpen, onClose }: ResponseMapOverlayProps) {
  const [activeTab, setActiveTab] = useState<TabType>('reactions')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  if (!isOpen) return null

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedKey(key)
        setTimeout(() => setCopiedKey(null), 2000)
      })
      .catch(() => {})
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="response-map-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0d1117] border border-neutral-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-neutral-100">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 bg-[#161b22] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center font-mono font-bold text-sm shadow">
              <HelpCircle className="w-4 h-4 text-black" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="response-map-title"
                  className="text-base sm:text-lg font-bold text-white tracking-tight"
                >
                  Speaker Response Map & Cheatsheet
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                  Shortcut: M or ?
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Prepared answers for boss reactions, IT audience, and integration questions.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-neutral-800 hover:border-neutral-600 text-neutral-400 hover:text-white flex items-center justify-center transition"
            title="Close response map (Esc / M)"
            aria-label="Close response map"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="px-4 sm:px-6 pt-3 border-b border-neutral-800 bg-[#0d1117] flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('reactions')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-mono uppercase tracking-wider font-semibold border-b-2 transition ${
              activeTab === 'reactions'
                ? 'border-white text-white bg-[#161b22]'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>(a) Boss Reactions (4)</span>
          </button>

          <button
            onClick={() => setActiveTab('tech')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-mono uppercase tracking-wider font-semibold border-b-2 transition ${
              activeTab === 'tech'
                ? 'border-white text-white bg-[#161b22]'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>(b) IT Technical Briefing</span>
          </button>

          <button
            onClick={() => setActiveTab('integration')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-mono uppercase tracking-wider font-semibold border-b-2 transition ${
              activeTab === 'integration'
                ? 'border-white text-white bg-[#161b22]'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <PlugZap className="w-3.5 h-3.5" />
            <span>(c) Integration Readiness</span>
          </button>
        </div>

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB A: BOSS REACTIONS */}
          {activeTab === 'reactions' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-neutral-900/60 border border-neutral-800 text-xs text-neutral-300">
                <span className="font-bold text-white font-mono">Quick Rule:</span> Listen
                completely without interrupting, acknowledge their point, then deliver the tailored
                one-liner below.
              </div>

              {/* Reaction 1: Skeptical */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase bg-amber-950/70 text-amber-300 border border-amber-800">
                      Reaction 1: Skeptical
                    </span>
                    <span className="text-xs text-neutral-400 italic">
                      “I don't think we need this / software can't fix floor work”
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        "“You are 100% right that software doesn't tighten bolts. But right now we lose 90 bikes a day without knowing where they went. Give me 30 days on one single station. If the numbers don't prove reduced scrap within 30 days, we turn it off. Zero cost to find out.”",
                        'skeptical',
                      )
                    }
                    className="text-neutral-500 hover:text-white p-1 rounded transition"
                    title="Copy response"
                  >
                    {copiedKey === 'skeptical' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-neutral-800/80 text-sm font-sans text-neutral-200 leading-relaxed">
                  <strong className="text-white">Your exact response: </strong>
                  “You are 100% right that software doesn’t tighten bolts. But right now we lose 90
                  bikes a day without knowing which station bled the time. Give me 30 days on one
                  single bottleneck station. If the scrap numbers don’t drop, we turn it off with
                  zero hard feelings. It costs zero crowns to find out.”
                </div>
                <div className="text-[11px] font-mono text-neutral-400">
                  <span className="text-neutral-500">Portuguese anchor:</span> Desarmar concordando,
                  limitar o teste a 30 dias e reforçar custo zero.
                </div>
              </div>

              {/* Reaction 2: Busy */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase bg-blue-950/70 text-blue-300 border border-blue-800">
                      Reaction 2: Busy
                    </span>
                    <span className="text-xs text-neutral-400 italic">
                      “We don’t have time for a new project right now”
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        '“That is exactly why I built it on my own time first. There is zero setup work for you or the team. It is already built, tested, and configured to our exact stations. I take care of the entire pilot; all I need is your permission to start logging line 1.”',
                        'busy',
                      )
                    }
                    className="text-neutral-500 hover:text-white p-1 rounded transition"
                    title="Copy response"
                  >
                    {copiedKey === 'busy' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-neutral-800/80 text-sm font-sans text-neutral-200 leading-relaxed">
                  <strong className="text-white">Your exact response: </strong>
                  “That is exactly why I built it on my own time first. There is zero project burden
                  on your plate. The app is already running, tested, and mapped to our real bike
                  models and stations. I handle the pilot completely; you only get a 5-minute weekly
                  summary on Friday.”
                </div>
                <div className="text-[11px] font-mono text-neutral-400">
                  <span className="text-neutral-500">Portuguese anchor:</span> Provar que a
                  sobrecarga é zero — todo o trabalho pesado já foi feito por você.
                </div>
              </div>

              {/* Reaction 3: Enthusiastic */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase bg-emerald-950/70 text-emerald-300 border border-emerald-800">
                      Reaction 3: Enthusiastic
                    </span>
                    <span className="text-xs text-neutral-400 italic">
                      “This looks great! Let’s roll it out to the whole factory!”
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        '“I love the excitement, but let’s be disciplined. If we launch everywhere on day one, we risk confusing operators. Let’s start with station 2 (wheel alignment & motor mounts) for 2 weeks. Once the leads love it, they will champion the rollout to the other 4 stations.”',
                        'enthusiastic',
                      )
                    }
                    className="text-neutral-500 hover:text-white p-1 rounded transition"
                    title="Copy response"
                  >
                    {copiedKey === 'enthusiastic' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-neutral-800/80 text-sm font-sans text-neutral-200 leading-relaxed">
                  <strong className="text-white">Your exact response: </strong>
                  “I appreciate the momentum, but let’s stay disciplined. If we deploy everywhere
                  tomorrow, we risk operator pushback. Let’s prove it on one critical station for
                  two weeks. When that station lead shows the others how it saved them two hours of
                  rework, the rest of the factory will pull the rollout themselves.”
                </div>
                <div className="text-[11px] font-mono text-neutral-400">
                  <span className="text-neutral-500">Portuguese anchor:</span> Conter a pressa e
                  proteger o projeto: pilotos controlados têm taxa de sucesso muito maior.
                </div>
              </div>

              {/* Reaction 4: "We tried something like this before" */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase bg-purple-950/70 text-purple-300 border border-purple-800">
                      Reaction 4: “We already tried something like this”
                    </span>
                    <span className="text-xs text-neutral-400 italic">
                      “Past tools were abandoned after 2 weeks”
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        '“I know that past attempt failed, and I looked closely at why: generic software forced people into 12 mandatory dropdowns, took 4 minutes per entry, and felt like punishment. This was built right next to the assembly stand: photo defect logging takes 3 seconds, stations match our actual names, and it solves the operator’s immediate friction.”',
                        'tried-before',
                      )
                    }
                    className="text-neutral-500 hover:text-white p-1 rounded transition"
                    title="Copy response"
                  >
                    {copiedKey === 'tried-before' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-neutral-800/80 text-sm font-sans text-neutral-200 leading-relaxed">
                  <strong className="text-white">Your exact response: </strong>
                  “I remember that attempt, and I studied why it died: external software forced
                  operators through ten slow dropdowns, taking minutes away from their takt time.
                  This app was built right beside the assembly stand. Logging a defect with a photo
                  takes three taps and ten seconds. It makes their daily shift easier, not harder.”
                </div>
                <div className="text-[11px] font-mono text-neutral-400">
                  <span className="text-neutral-500">Portuguese anchor:</span> Reconhecer a falha
                  anterior e apontar a diferença cirúrgica: rapidez (3 toques) e ergonomia real.
                </div>
              </div>
            </div>
          )}

          {/* TAB B: TECHNICAL BRIEFING FOR IT */}
          {activeTab === 'tech' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-neutral-900/60 border border-neutral-800 text-xs text-neutral-300 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-white shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white font-mono">Audience Context:</span> The IT
                  lead is the boss’s brother. He will test your technical rigor, data security,
                  hosting cost, and maintenance burden. Show him deep respect as an engineering
                  peer.
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Tech Item 1: Architecture */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Code2 className="w-4 h-4 text-neutral-300" />
                    <span>Stack & Architecture</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    <strong className="text-white">Frontend:</strong> React 18 + TypeScript + Vite +
                    Tailwind CSS. Componentized architecture using standard shadcn/Radix primitives,
                    strictly typed assembly models.
                    <br />
                    <strong className="text-white">Backend:</strong> PocketBase (Go-based, lightning
                    fast, single self-contained binary embedding SQLite with WAL mode). Zero bloat,
                    sub-10ms response times.
                  </p>
                </div>

                {/* Tech Item 2: Where data lives */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Database className="w-4 h-4 text-neutral-300" />
                    <span>Data Residence & Sovereignty</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Data lives on a dedicated, encrypted SQLite file with automatic WAL journal. Can
                    run on-premise on an internal Eco Bike server, an isolated Docker container, or
                    private European cloud infrastructure. Fully GDPR compliant, zero telemetry
                    leaks.
                  </p>
                </div>

                {/* Tech Item 3: Access control */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Lock className="w-4 h-4 text-neutral-300" />
                    <span>Role-Based Access Control (RBAC)</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Native collection-level access rules enforced directly at the database engine
                    level (not just client-side). Roles: Admin, Production Manager, Station
                    Operator, QC Inspector, and Viewer. Operators only modify their designated
                    station tickets.
                  </p>
                </div>

                {/* Tech Item 4: Video uploads & media volume */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Video className="w-4 h-4 text-neutral-300" />
                    <span>Video Uploads & Storage Volume</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Work instruction videos are standardized (720p MP4, short 30s–2min clips, ~50MB
                    target). Uploads stored directly on local disk or S3-compatible bucket with
                    thumbnail generation. Defect photos are auto-compressed on client before upload.
                  </p>
                </div>

                {/* Tech Item 5: Operating Cost */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <DollarSign className="w-4 h-4 text-neutral-300" />
                    <span>Operating Cost</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    <strong className="text-white">Virtually $0 / month:</strong> PocketBase
                    consumes ~30MB of RAM at idle and can run smoothly on a $5/mo VPS or an existing
                    spare office server/Raspberry Pi. Zero per-user SaaS license fees.
                  </p>
                </div>

                {/* Tech Item 6: Backup & Export */}
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Download className="w-4 h-4 text-neutral-300" />
                    <span>Backup & Data Portability</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    One-click JSON / CSV export for every table (orders, defects, scrap, BOM).
                    Automated daily database snapshot zipped into single file. Zero vendor lock-in —
                    if we ever migrate, every table exports cleanly.
                  </p>
                </div>
              </div>

              {/* Bottom summary box for IT */}
              <div className="p-4 rounded-xl border border-neutral-700 bg-neutral-950 text-xs text-neutral-200 leading-relaxed">
                <span className="font-bold text-white font-mono uppercase block mb-1">
                  Why modern lightweight stack instead of massive legacy ERP:
                </span>
                “Legacy enterprise packages require six-figure licenses, 12 months of consulting,
                and rigid servers. We built this on modern TypeScript and a Go backend so it runs
                blisteringly fast, costs zero in monthly licensing, and can be maintained or audited
                by any web developer in an afternoon.”
              </div>
            </div>
          )}

          {/* TAB C: INTEGRATION READINESS */}
          {activeTab === 'integration' && (
            <div className="space-y-4">
              {/* Highlight Banner: Approved Key Message */}
              <div className="p-4 rounded-xl border border-white/20 bg-neutral-900/90 shadow-xl space-y-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-400 block">
                  Core Architectural Principle & Pitch Message
                </span>
                <p className="text-base sm:text-lg font-serif italic text-white leading-snug">
                  “The architecture was chosen precisely so integration is configuration and mapping
                  work, not a rebuild.”
                </p>
              </div>

              {/* The 3 Pillars of Integration Readiness */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="p-3.5 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Workflow className="w-4 h-4 text-neutral-300" />
                    <span>1. Native REST API</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Every single collection (orders, inventory, defects, scrap) is immediately
                    exposed as standard HTTP/JSON endpoints. It is the exact same API the frontend
                    itself consumes.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <Share2 className="w-4 h-4 text-neutral-300" />
                    <span>2. Webhooks for Events</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Trigger external systems in real time when key business events fire: order
                    completed, critical defect logged, buffer stock falling below threshold.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <div className="flex items-center gap-2 text-white font-mono text-xs font-bold uppercase">
                    <FileSpreadsheet className="w-4 h-4 text-neutral-300" />
                    <span>3. JSON / CSV Bridge</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Seamless bridge for legacy ERPs or spreadsheets without direct APIs: bulk import
                    work orders from CSV and export daily scrap logs directly to Excel/accounting.
                  </p>
                </div>
              </div>

              {/* FAQ: Which system first? & Honest Implementation Status */}
              <div className="space-y-3 pt-2">
                <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 space-y-2">
                  <span className="text-xs font-mono font-bold uppercase text-white block">
                    Q: “Which external system should we integrate first?”
                  </span>
                  <div className="p-3 rounded-lg bg-black/50 border border-neutral-800 text-sm text-neutral-200">
                    <strong className="text-white">Your exact answer: </strong>
                    “Whichever holds the production orders or the parts inventory. If we hook into
                    orders first, line operators receive new builds automatically. If we hook into
                    parts, scrap deducts from warehouse stock in real time.”
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-900/40 bg-amber-950/20 space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 font-mono text-xs font-bold uppercase">
                    <AlertCircle className="w-4 h-4" />
                    <span>Honest Technical Posture (Crucial for Credibility)</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    Be completely transparent:{' '}
                    <strong className="text-white">
                      “The concrete legacy integration is not built yet — and that is by design.”
                    </strong>{' '}
                    Why? Because connecting to an ERP before locking the floor workflow wastes
                    weeks. Integration is planned as part of the rollout phase and can be tackled as
                    the very first task of the 30-day pilot.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-800 bg-[#161b22] flex items-center justify-between shrink-0 text-xs font-mono text-neutral-400">
          <div className="flex items-center gap-3">
            <span>
              Press{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-neutral-700">
                M
              </kbd>{' '}
              or{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-neutral-700">
                ?
              </kbd>{' '}
              anytime
            </span>
            <span>•</span>
            <span className="text-neutral-300">Click outside or Esc to dismiss</span>
          </div>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white text-black font-semibold uppercase tracking-wider text-xs hover:bg-neutral-200 transition"
          >
            Back to Presentation
          </button>
        </div>
      </div>
    </div>
  )
}
