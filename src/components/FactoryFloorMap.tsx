import React from 'react'
import {
  Boxes,
  Wrench,
  Zap,
  CheckCircle2,
  PackageCheck,
  AlertTriangle,
  XCircle,
  TrendingUp,
  RotateCw,
  Gauge,
  User,
  ArrowRight,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react'
import type { Workstation, AssemblyOrder, StationType } from '@/types/assembly'

interface FactoryFloorMapProps {
  workstations: Workstation[]
  orders: AssemblyOrder[]
  selectedStationId: string | null
  onSelectStation: (station: Workstation) => void
}

interface StationLayoutConfig {
  type: StationType
  stationNumber: string
  defaultName: string
  icon: React.ComponentType<{ className?: string }>
  standardZoneLabel: string
  loaderZoneLabel: string
  descriptionEn: string
}

const STATION_FLOW: StationLayoutConfig[] = [
  {
    type: 'parts_receiving',
    stationNumber: '01',
    defaultName: 'Parts Receiving',
    icon: Boxes,
    standardZoneLabel: 'Standard Kits (401/802/806)',
    loaderZoneLabel: 'Heavy Chassis & Loader Batteries',
    descriptionEn: 'Unboxing, intake inspection and component binning',
  },
  {
    type: 'frame_assembly',
    stationNumber: '02',
    defaultName: 'Frame Assembly',
    icon: Wrench,
    standardZoneLabel: 'Standard Jig Line (401/802/806)',
    loaderZoneLabel: 'Reinforced Cargo Loader Jig',
    descriptionEn: 'Mechanical torquing, front fork & laser alignment',
  },
  {
    type: 'electrical_wiring',
    stationNumber: '03',
    defaultName: 'Electrical Wiring & Motor',
    icon: Zap,
    standardZoneLabel: 'Harness & PAS Torque Sensors',
    loaderZoneLabel: 'High-Torque Mid-Drive & Dual Battery',
    descriptionEn: 'Central motor, wiring harness, controller and display',
  },
  {
    type: 'quality_control',
    stationNumber: '04',
    defaultName: 'Quality Control',
    icon: CheckCircle2,
    standardZoneLabel: 'Standard Dynamic Bench Test',
    loaderZoneLabel: 'Dynamometer & Heavy Cargo Load Test',
    descriptionEn: 'Electrical test, brake calibration & ride diagnostic',
  },
  {
    type: 'final_packaging',
    stationNumber: '05',
    defaultName: 'Final Packaging & Shipping',
    icon: PackageCheck,
    standardZoneLabel: 'Eco Boxing Standard Models',
    loaderZoneLabel: 'Structured Palletizing Cargo',
    descriptionEn: 'Final checklist, warranty tags, accessories and dispatch',
  },
]

// Helper to generate SVG path for a gear with specified teeth, radius and inner hole
function generateGearPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
): string {
  const points: string[] = []
  const step = (Math.PI * 2) / teeth
  const toothWidth = step * 0.28
  const valleyWidth = step * 0.28

  for (let i = 0; i < teeth; i++) {
    const angle = i * step
    // Tooth root start
    const a1 = angle - toothWidth * 0.7
    const r1 = innerR
    const x1 = cx + r1 * Math.cos(a1)
    const y1 = cy + r1 * Math.sin(a1)

    // Tooth tip start
    const a2 = angle - toothWidth * 0.45
    const r2 = outerR
    const x2 = cx + r2 * Math.cos(a2)
    const y2 = cy + r2 * Math.sin(a2)

    // Tooth tip end
    const a3 = angle + toothWidth * 0.45
    const r3 = outerR
    const x3 = cx + r3 * Math.cos(a3)
    const y3 = cy + r3 * Math.sin(a3)

    // Tooth root end
    const a4 = angle + toothWidth * 0.7
    const r4 = innerR
    const x4 = cx + r4 * Math.cos(a4)
    const y4 = cy + r4 * Math.sin(a4)

    // Valley bottom
    const a5 = angle + toothWidth * 0.7 + valleyWidth
    const r5 = innerR
    const x5 = cx + r5 * Math.cos(a5)
    const y5 = cy + r5 * Math.sin(a5)

    if (i === 0) {
      points.push(`M ${x1.toFixed(2)} ${y1.toFixed(2)}`)
    } else {
      points.push(`L ${x1.toFixed(2)} ${y1.toFixed(2)}`)
    }
    points.push(`L ${x2.toFixed(2)} ${y2.toFixed(2)}`)
    points.push(`L ${x3.toFixed(2)} ${y3.toFixed(2)}`)
    points.push(`L ${x4.toFixed(2)} ${y4.toFixed(2)}`)
    points.push(`A ${innerR} ${innerR} 0 0 1 ${x5.toFixed(2)} ${y5.toFixed(2)}`)
  }

  points.push('Z')
  return points.join(' ')
}

export const FactoryFloorMap: React.FC<FactoryFloorMapProps> = ({
  workstations,
  orders,
  selectedStationId,
  onSelectStation,
}) => {
  const [isFullscreen, setIsFullscreen] = React.useState(false)

  // Listen to Escape key to close fullscreen
  React.useEffect(() => {
    if (!isFullscreen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    // Prevent background scrolling while in fullscreen overlay
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = originalOverflow
    }
  }, [isFullscreen])

  // Helpers to lookup workstation by station_type
  const findStation = (type: StationType) => {
    return workstations.find((ws) => ws.station_type === type)
  }

  const getStationOrders = (ws?: Workstation, type?: StationType) => {
    if (!ws && !type) return []
    return orders.filter((o) => {
      if (o.status === 'completed' || o.status === 'delivered') return false
      if (ws?.name && o.assigned_workstation?.toLowerCase().includes(ws.name.toLowerCase())) {
        return true
      }
      if (type && o.stage === type) return true
      return false
    })
  }

  const getLineCount = (stationOrders: AssemblyOrder[], isLoader: boolean) => {
    return stationOrders.filter((o) => {
      const isLdr =
        o.bike_model.toLowerCase().includes('loader') ||
        o.order_id.toLowerCase().includes('loader') ||
        Boolean(o.notes && o.notes.toLowerCase().includes('loader'))
      return isLoader ? isLdr : !isLdr
    }).length
  }

  // Calculate totals for top summary strip
  const totalActiveOrders = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'delivered',
  ).length

  return (
    <div className="relative w-full rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6 text-slate-900 shadow-sm overflow-hidden">
      {/* Light subtle engineering blueprint dot background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #10b981 1px, transparent 0), linear-gradient(to right, #f1f5f9 1px, transparent 1px), linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)',
          backgroundSize: '24px 24px, 48px 48px, 48px 48px',
        }}
      />

      {/* Main Container */}
      <div className="relative z-10 flex flex-col gap-4">
        {/* Header: Title + Concept Badges + Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 shadow-xs">
              <RotateCw className="h-5 w-5 animate-spin" style={{ animationDuration: '12s' }} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  Bike Drivetrain Floor — Factory Gear View
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  EcoRide Dynamic Transmission
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                5 interconnected station gears driven in synchrony • Gear size reflects load • Spin
                speed reflects capacity utilization
              </p>
            </div>
          </div>

          {/* Interactive Legend in light card style */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs bg-slate-50/90 px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Status:
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-xs" />
              Operational
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500 shadow-xs" />
              Maintenance
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-500 shadow-xs" />
              Offline
            </span>
            <div className="h-3 w-px bg-slate-200 mx-1 hidden sm:block" />
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Click any gear to inspect bench
            </span>

            {/* Fullscreen trigger button */}
            <div className="h-3 w-px bg-slate-200 mx-1" />
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-white hover:bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 shadow-2xs transition-all hover:scale-105 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
              title="Expand to Fullscreen View"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Dual Production Line Ribbon Indicator */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-medium">
          <div className="flex items-center justify-between rounded-lg bg-sky-50/70 border border-sky-100 px-3 py-1.5 text-sky-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              <span className="font-semibold">Line A — Standard Models</span>
              <span className="text-[10px] text-sky-700 font-mono">(401, 802, 806)</span>
            </div>
            <span className="text-[10px] font-semibold text-sky-700 font-mono tracking-wider flex items-center gap-1">
              CONTINUOUS FLOW <ArrowRight className="h-3 w-3" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-amber-50/70 border border-amber-100 px-3 py-1.5 text-amber-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="font-semibold">Line B — Heavy Cargo Loader</span>
              <span className="text-[10px] text-amber-700 font-mono">(401 Cargo, 802, 806)</span>
            </div>
            <span className="text-[10px] font-semibold text-amber-700 font-mono tracking-wider flex items-center gap-1">
              REINFORCED BENCH <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* DESKTOP BICYCLE DRIVETRAIN TRANSMISSION CANVAS (5 Gears Flow) */}
        {/* ------------------------------------------------------------- */}
        <div className="hidden lg:block relative w-full rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50/90 via-white to-emerald-50/20 p-6 shadow-xs">
          {/* Bicycle Drivetrain SVG Canvas with continuous chain - visualização expandida permanente */}
          <div className="relative w-full h-[70vh] min-h-[540px]">
            <svg
              className="w-full h-full"
              viewBox="0 0 1000 520"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                {/* Chain Link Marker */}
                <pattern id="chainRoller" width="16" height="8" patternUnits="userSpaceOnUse">
                  <rect x="1" y="2" width="14" height="4" rx="2" fill="#94a3b8" />
                  <circle cx="4" cy="4" r="1.5" fill="#475569" />
                  <circle cx="12" cy="4" r="1.5" fill="#475569" />
                </pattern>

                {/* Gradients for Gears */}
                <radialGradient id="gearGradientEmerald" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ecfdf5" />
                  <stop offset="70%" stopColor="#a7f3d0" />
                  <stop offset="100%" stopColor="#34d399" />
                </radialGradient>

                <radialGradient id="gearGradientAmber" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fffbeb" />
                  <stop offset="70%" stopColor="#fde68a" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </radialGradient>

                <radialGradient id="gearGradientRose" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff1f2" />
                  <stop offset="70%" stopColor="#fecdd3" />
                  <stop offset="100%" stopColor="#fb7185" />
                </radialGradient>

                <radialGradient id="gearGradientMuted" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="70%" stopColor="#e2e8f0" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </radialGradient>

                {/* Arrow markers for flow */}
                <marker
                  id="flowArrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
              </defs>

              {/* --------------------------------------------------- */}
              {/* BICYCLE TRANSMISSION CHAIN (Interlinking all 5 gears) */}
              {/* Flow line traversing (100, 190) -> (300, 190) -> (500, 190) -> (700, 190) -> (900, 190) */}
              {/* Outer closed roller chain loop around the gears */}
              {/* --------------------------------------------------- */}

              {/* Top and Bottom Chain Runs */}
              <g className="opacity-90">
                {/* Upper run of bike chain */}
                <path
                  d="M 100 120 L 900 120"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 100 120 L 900 120"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  className="animate-chain-flow"
                />

                {/* Lower return run of bike chain */}
                <path
                  d="M 900 260 L 100 260"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 900 260 L 100 260"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  style={{ animation: 'chain-flow 1.5s linear infinite reverse' }}
                />

                {/* Curved return loops at extremities */}
                <path
                  d="M 100 120 A 70 70 0 0 0 100 260"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="8"
                />
                <path
                  d="M 900 120 A 70 70 0 0 1 900 260"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="8"
                />

                {/* Chain rollers representation overlay */}
                <path
                  d="M 90 120 L 910 120 M 910 260 L 90 260"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="3"
                  strokeDasharray="2 10"
                />
              </g>

              {/* Inter-gear flow indicators with direction arrows */}
              {[
                { x1: 175, x2: 225, y: 190 },
                { x1: 375, x2: 425, y: 190 },
                { x1: 575, x2: 625, y: 190 },
                { x1: 775, x2: 825, y: 190 },
              ].map((conn, idx) => (
                <g key={idx}>
                  <line
                    x1={conn.x1}
                    y1={conn.y}
                    x2={conn.x2}
                    y2={conn.y}
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                    markerEnd="url(#flowArrow)"
                  />
                  <circle cx={(conn.x1 + conn.x2) / 2} cy={conn.y} r="3" fill="#059669" />
                </g>
              ))}

              {/* Dynamic Gears rendered per station */}
              {STATION_FLOW.map((cfg, index) => {
                const station = findStation(cfg.type)
                const activeOrders = getStationOrders(station, cfg.type)
                const isOperational = station ? station.status === 'operational' : true
                const isMaintenance = station ? station.status === 'maintenance' : false
                const isOffline = station ? station.status === 'offline' : false
                const capacity = station ? station.capacity_percentage : 0
                const hasOrders = activeOrders.length > 0

                // Center coordinates for each gear along the horizontal line
                const cx = 100 + index * 200
                const cy = 190

                // Gear size is proportional to station load (active orders / capacity)
                // Base radius 56, scaling between 52 and 72
                const loadFactor = Math.min(
                  Math.max((activeOrders.length * 10 + capacity * 0.4) / 100, 0),
                  1,
                )
                const outerR = 56 + loadFactor * 16 // 56px to 72px
                const innerR = outerR - 10
                const teeth = 12 + Math.round(loadFactor * 6) // 12 to 18 teeth

                // Spin speed reflects capacity utilization: higher capacity => faster spin
                // 0% cap => ~36s (very slow), 100% cap => ~6s (active rotation)
                const effectiveCap = Math.max(capacity, 10)
                const spinDurationSec = Math.max(4, Math.round(36 - (effectiveCap / 100) * 28))

                // Direction alternates like intermeshed gears (even = CW, odd = CCW)
                const spinDirectionClass = index % 2 === 0 ? 'spin-cw' : 'spin-ccw'

                // Color palette according to station status
                let gearStroke = '#059669'
                let gearFill = 'url(#gearGradientEmerald)'
                let pulseColor = '#10b981'

                if (isMaintenance) {
                  gearStroke = '#d97706'
                  gearFill = 'url(#gearGradientAmber)'
                  pulseColor = '#f59e0b'
                } else if (isOffline) {
                  gearStroke = '#e11d48'
                  gearFill = 'url(#gearGradientRose)'
                  pulseColor = '#f43f5e'
                } else if (!hasOrders) {
                  gearStroke = '#94a3b8'
                  gearFill = 'url(#gearGradientMuted)'
                  pulseColor = '#cbd5e1'
                }

                const gearPathD = generateGearPath(cx, cy, outerR, innerR, teeth)

                return (
                  <g key={cfg.type} className="transition-all duration-300">
                    {/* Shadow / Glow for Gear */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={outerR + 4}
                      fill="none"
                      stroke={pulseColor}
                      strokeWidth={isOperational && hasOrders ? 3 : 1}
                      strokeOpacity={isOperational && hasOrders ? 0.35 : 0.15}
                      className={isOperational && hasOrders ? 'animate-pulse' : ''}
                    />

                    {/* Animated SVG Gear */}
                    <g
                      style={{
                        transformOrigin: `${cx}px ${cy}px`,
                        animation: `${spinDirectionClass} ${spinDurationSec}s linear infinite`,
                      }}
                    >
                      {/* Gear Teeth & Rim */}
                      <path
                        d={gearPathD}
                        fill={gearFill}
                        stroke={gearStroke}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />

                      {/* Cutout Spokes of the Bike Sprocket */}
                      {[0, 60, 120, 180, 240, 300].map((deg) => {
                        const rad = (deg * Math.PI) / 180
                        const sx1 = cx + (innerR - 16) * Math.cos(rad)
                        const sy1 = cy + (innerR - 16) * Math.sin(rad)
                        const sx2 = cx + (innerR - 6) * Math.cos(rad)
                        const sy2 = cy + (innerR - 6) * Math.sin(rad)
                        return (
                          <line
                            key={deg}
                            x1={sx1}
                            y1={sy1}
                            x2={sx2}
                            y2={sy2}
                            stroke={gearStroke}
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            opacity={0.7}
                          />
                        )
                      })}

                      {/* Sprocket lightening holes */}
                      {[30, 90, 150, 210, 270, 330].map((deg) => {
                        const rad = (deg * Math.PI) / 180
                        const hx = cx + (innerR - 11) * Math.cos(rad)
                        const hy = cy + (innerR - 11) * Math.sin(rad)
                        return (
                          <circle
                            key={deg}
                            cx={hx}
                            cy={hy}
                            r="3.5"
                            fill="#ffffff"
                            stroke={gearStroke}
                            strokeWidth="1.5"
                            opacity={0.8}
                          />
                        )
                      })}
                    </g>

                    {/* Gear Hub (Stationary Center for Clear Click and Icon Visibility) */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="26"
                      fill="#ffffff"
                      stroke={gearStroke}
                      strokeWidth="2.5"
                      className="shadow-md"
                    />

                    {/* Center Pin & Bearing */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="21"
                      fill="#f8fafc"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <circle cx={cx} cy={cy} r="6" fill={gearStroke} />
                  </g>
                )
              })}
            </svg>

            {/* Overlaid Interactive Cards / Badges for each Station Gear */}
            <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
              {STATION_FLOW.map((cfg) => {
                const station = findStation(cfg.type)
                const activeOrders = getStationOrders(station, cfg.type)
                const standardOrdersCount = getLineCount(activeOrders, false)
                const loaderOrdersCount = getLineCount(activeOrders, true)
                const isSelected = station ? selectedStationId === station.id : false
                const isOperational = station ? station.status === 'operational' : true
                const isMaintenance = station ? station.status === 'maintenance' : false
                const isOffline = station ? station.status === 'offline' : false
                const capacity = station ? station.capacity_percentage : 0
                const hasOrders = activeOrders.length > 0

                const Icon = cfg.icon

                return (
                  <div
                    key={cfg.type}
                    className="flex flex-col items-center justify-between h-full py-2 px-2.5 pointer-events-auto"
                  >
                    {/* Top Station Tag & Icon inside Center Hub click zone */}
                    <div className="w-full flex flex-col items-center">
                      <span className="font-mono text-xs font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                        EST {cfg.stationNumber}
                      </span>
                    </div>

                    {/* Center Icon (Overlaid on center hub) */}
                    <button
                      type="button"
                      onClick={() => station && onSelectStation(station)}
                      title={`Open ${station?.name || cfg.defaultName} monitoring`}
                      className={`h-10 w-10 -mt-16 rounded-full flex items-center justify-center transition-transform hover:scale-115 shadow-sm cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        isSelected
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-200'
                          : 'bg-white text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </button>

                    {/* Bottom Station Details Card */}
                    <button
                      type="button"
                      onClick={() => station && onSelectStation(station)}
                      disabled={!station}
                      className={`text-left w-full rounded-xl border p-3.5 flex flex-col justify-between transition-all duration-200 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        isSelected
                          ? 'bg-emerald-50/95 border-emerald-500 shadow-md ring-2 ring-emerald-300 -translate-y-1'
                          : hasOrders
                            ? 'bg-white hover:bg-slate-50 border-slate-200 hover:border-emerald-300 shadow-xs hover:-translate-y-0.5'
                            : 'bg-white/90 hover:bg-white border-slate-200/90 opacity-95'
                      }`}
                    >
                      {/* Name + Status */}
                      <div className="flex items-start justify-between gap-1.5 border-b border-slate-100 pb-2">
                        <div className="min-w-0 flex-1">
                          <h4
                            className="font-extrabold text-[13px] sm:text-sm text-slate-950 tracking-tight leading-snug line-clamp-2"
                            title={station?.name || cfg.defaultName}
                          >
                            {station?.name || cfg.defaultName}
                          </h4>
                          <p className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                            {cfg.descriptionEn}
                          </p>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          {isOperational && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/80 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                              Active
                            </span>
                          )}
                          {isMaintenance && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                              <AlertTriangle className="h-2.5 w-2.5 text-amber-600/80" />
                              Maint.
                            </span>
                          )}
                          {isOffline && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50/80 text-rose-700 border border-rose-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                              <XCircle className="h-2.5 w-2.5 text-rose-600/80" />
                              Off
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Orders by Line (Standard vs Loader) */}
                      <div className="my-2 space-y-1 rounded-lg bg-slate-50/90 p-2 border border-slate-100 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-slate-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                            Standard:
                          </span>
                          <span className="font-mono font-bold text-slate-700">
                            {standardOrdersCount} ord.
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Loader:
                          </span>
                          <span className="font-mono font-bold text-amber-700">
                            {loaderOrdersCount} ord.
                          </span>
                        </div>
                      </div>

                      {/* Capacity Bar + Operator */}
                      <div className="space-y-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="flex items-center gap-1">
                            <Gauge className="h-3.5 w-3.5 text-emerald-600" />
                            Load:
                          </span>
                          <span className="font-mono font-semibold text-slate-800">
                            {activeOrders.length} ord. ({capacity}%)
                          </span>
                        </div>

                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full transition-all duration-300 ${
                              capacity > 85
                                ? 'bg-rose-500'
                                : capacity > 65
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(capacity, 100)}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-0.5 text-slate-400">
                          <span className="truncate max-w-[110px] flex items-center gap-1 text-[10px]">
                            <User className="h-3 w-3" />
                            {station?.operator_name || 'Unassigned'}
                          </span>
                          <span className="text-emerald-700 font-semibold text-[10px] flex items-center">
                            Inspect &rarr;
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* MOBILE & TABLET RESPONSIVE VIEW (Vertical Gear Flow Cascade)   */}
        {/* ------------------------------------------------------------- */}
        <div className="block lg:hidden space-y-3">
          {STATION_FLOW.map((cfg, index) => {
            const station = findStation(cfg.type)
            const activeOrders = getStationOrders(station, cfg.type)
            const standardOrdersCount = getLineCount(activeOrders, false)
            const loaderOrdersCount = getLineCount(activeOrders, true)
            const isSelected = station ? selectedStationId === station.id : false
            const isOperational = station ? station.status === 'operational' : true
            const isMaintenance = station ? station.status === 'maintenance' : false
            const isOffline = station ? station.status === 'offline' : false
            const capacity = station ? station.capacity_percentage : 0
            const hasOrders = activeOrders.length > 0

            const Icon = cfg.icon

            const effectiveCap = Math.max(capacity, 10)
            const spinDurationSec = Math.max(4, Math.round(36 - (effectiveCap / 100) * 28))
            const spinDirectionClass = index % 2 === 0 ? 'spin-cw' : 'spin-ccw'

            let gearStroke = '#059669'
            let gearFill = 'url(#gearGradientEmeraldMobile)'
            if (isMaintenance) gearStroke = '#d97706'
            if (isOffline) gearStroke = '#e11d48'
            if (!hasOrders) gearStroke = '#94a3b8'

            return (
              <div key={cfg.type} className="relative">
                {/* Mobile Bike Chain Link between vertical stations */}
                {index < STATION_FLOW.length - 1 && (
                  <div className="flex items-center justify-center py-1">
                    <div className="flex flex-col items-center">
                      <div className="w-1 h-3 bg-emerald-400/80 rounded-full" />
                      <div className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 flex items-center justify-center my-0.5 shadow-2xs">
                        <ArrowRight className="h-3 w-3 rotate-90" />
                      </div>
                      <div className="w-1 h-3 bg-emerald-400/80 rounded-full" />
                    </div>
                  </div>
                )}

                {/* Station Card with spinning gear on the left */}
                <button
                  type="button"
                  onClick={() => station && onSelectStation(station)}
                  disabled={!station}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all flex items-center gap-3.5 ${
                    isSelected
                      ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-2 ring-emerald-300'
                      : 'bg-white hover:bg-slate-50/90 border-slate-200 shadow-xs'
                  }`}
                >
                  {/* Spinning Gear SVG Miniature */}
                  <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <defs>
                        <radialGradient id="gearGradientEmeraldMobile" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#ecfdf5" />
                          <stop offset="70%" stopColor="#a7f3d0" />
                          <stop offset="100%" stopColor="#34d399" />
                        </radialGradient>
                      </defs>
                      <g
                        style={{
                          transformOrigin: '50px 50px',
                          animation: `${spinDirectionClass} ${spinDurationSec}s linear infinite`,
                        }}
                      >
                        <path
                          d={generateGearPath(50, 50, 44, 34, 12)}
                          fill={gearFill}
                          stroke={gearStroke}
                          strokeWidth="2"
                        />
                      </g>
                      <circle
                        cx="50"
                        cy="50"
                        r="16"
                        fill="#ffffff"
                        stroke={gearStroke}
                        strokeWidth="2"
                      />
                    </svg>

                    <div className="absolute inset-0 flex items-center justify-center text-emerald-700">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Info Column */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-sm shrink-0">
                            EST {cfg.stationNumber}
                          </span>
                          <h4
                            className="font-extrabold text-[13px] sm:text-sm text-slate-950 tracking-tight leading-snug line-clamp-2"
                            title={station?.name || cfg.defaultName}
                          >
                            {station?.name || cfg.defaultName}
                          </h4>
                        </div>
                        <p className="text-[10px] text-slate-400 font-normal line-clamp-1 mt-0.5">
                          {cfg.descriptionEn}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {isOperational && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/80 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                            Active
                          </span>
                        )}
                        {isMaintenance && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                            <AlertTriangle className="h-2.5 w-2.5 text-amber-600/80" />
                            Maint.
                          </span>
                        )}
                        {isOffline && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50/80 text-rose-700 border border-rose-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                            <XCircle className="h-2.5 w-2.5 text-rose-600/80" />
                            Off
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dual line badge */}
                    <div className="flex items-center gap-3 text-[10px] text-slate-600 bg-slate-50 rounded-md p-1 border border-slate-100">
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                        Std: <strong className="font-mono">{standardOrdersCount}</strong>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-amber-800">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Loader: <strong className="font-mono">{loaderOrdersCount}</strong>
                      </span>
                      <span>•</span>
                      <span className="truncate">Op: {station?.operator_name || 'Unassigned'}</span>
                    </div>

                    {/* Capacity bar */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.min(capacity, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold text-slate-700 shrink-0">
                        {capacity}%
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            )
          })}
        </div>

        {/* Fullscreen Overlay */}
        {isFullscreen && (
          <div
            className="fixed inset-0 z-50 flex flex-col bg-white p-3 sm:p-5 lg:p-6 overflow-y-auto animate-in fade-in duration-200 text-slate-900"
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen Factory Gear View"
          >
            {/* Subtle engineering blueprint dot background consistent with main floor map */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, #10b981 1px, transparent 0), linear-gradient(to right, #f1f5f9 1px, transparent 1px), linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)',
                backgroundSize: '24px 24px, 48px 48px, 48px 48px',
              }}
            />

            {/* Fullscreen Header: consistent with EcoRide white & emerald theme */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white/95 backdrop-blur-xs p-4 sm:p-5 shadow-xs shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 shadow-xs">
                  <RotateCw
                    className="h-5 w-5 sm:h-6 sm:w-6 animate-spin"
                    style={{ animationDuration: '12s' }}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
                      Bike Drivetrain Floor — Factory Gear View
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-emerald-700 border border-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Fullscreen Live Feed
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    5 interconnected station gears driven in synchrony • Click any gear station to
                    inspect bench
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {/* Status Legend matching the main floor map */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs bg-slate-50/90 px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-2xs">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:inline">
                    Status:
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-xs" />
                    Operational
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500 shadow-xs" />
                    Maintenance
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                    <span className="h-2 w-2 rounded-full bg-rose-500 shadow-xs" />
                    Offline
                  </span>
                </div>

                {/* Exit Fullscreen Action */}
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-semibold shadow-2xs transition-all hover:scale-105 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500"
                  title="Close Fullscreen (Esc)"
                >
                  <Minimize2 className="h-3.5 w-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">Exit Fullscreen</span>
                  <kbd className="hidden md:inline-block rounded-xs bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] text-emerald-700 font-mono">
                    Esc
                  </kbd>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
                  title="Close"
                  aria-label="Close Fullscreen"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Dual Production Line Ribbon Indicator in Fullscreen */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-medium my-3 shrink-0">
              <div className="flex items-center justify-between rounded-lg bg-sky-50/70 border border-sky-100 px-3.5 py-2 text-sky-900 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  <span className="font-semibold">Line A — Standard Models</span>
                  <span className="text-[10px] text-sky-700 font-mono">(401, 802, 806)</span>
                </div>
                <span className="text-[10px] font-semibold text-sky-700 font-mono tracking-wider flex items-center gap-1">
                  CONTINUOUS FLOW <ArrowRight className="h-3 w-3" />
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-amber-50/70 border border-amber-100 px-3.5 py-2 text-amber-900 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="font-semibold">Line B — Heavy Cargo Loader</span>
                  <span className="text-[10px] text-amber-700 font-mono">
                    (401 Cargo, 802, 806)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-amber-700 font-mono tracking-wider flex items-center gap-1">
                  REINFORCED BENCH <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </div>

            {/* Fullscreen Body */}
            <div className="relative z-10 flex-1 flex flex-col justify-start mb-3">
              {/* Desktop view (5 gears along transmission chain) */}
              <div className="hidden lg:flex relative w-full flex-1 min-h-[560px] flex-col justify-center rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50/90 via-white to-emerald-50/20 p-5 shadow-xs overflow-x-auto">
                <div className="relative w-full h-[66vh] min-h-[520px] max-h-[760px]">
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 1000 520"
                    preserveAspectRatio="xMidYMid meet"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="gearGradientEmeraldFS" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#ecfdf5" />
                        <stop offset="70%" stopColor="#a7f3d0" />
                        <stop offset="100%" stopColor="#34d399" />
                      </radialGradient>

                      <radialGradient id="gearGradientAmberFS" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#fffbeb" />
                        <stop offset="70%" stopColor="#fde68a" />
                        <stop offset="100%" stopColor="#fbbf24" />
                      </radialGradient>

                      <radialGradient id="gearGradientRoseFS" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#fff1f2" />
                        <stop offset="70%" stopColor="#fecdd3" />
                        <stop offset="100%" stopColor="#fb7185" />
                      </radialGradient>

                      <radialGradient id="gearGradientMutedFS" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="70%" stopColor="#e2e8f0" />
                        <stop offset="100%" stopColor="#cbd5e1" />
                      </radialGradient>

                      <marker
                        id="flowArrowFS"
                        viewBox="0 0 10 10"
                        refX="6"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                      </marker>
                    </defs>

                    {/* Chain */}
                    <g className="opacity-90">
                      <path
                        d="M 100 120 L 900 120"
                        fill="none"
                        stroke="#cbd5e1"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 100 120 L 900 120"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                        className="animate-chain-flow"
                      />

                      <path
                        d="M 900 260 L 100 260"
                        fill="none"
                        stroke="#cbd5e1"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 900 260 L 100 260"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                        style={{ animation: 'chain-flow 1.5s linear infinite reverse' }}
                      />

                      <path
                        d="M 100 120 A 70 70 0 0 0 100 260"
                        fill="none"
                        stroke="#cbd5e1"
                        strokeWidth="8"
                      />
                      <path
                        d="M 900 120 A 70 70 0 0 1 900 260"
                        fill="none"
                        stroke="#cbd5e1"
                        strokeWidth="8"
                      />

                      <path
                        d="M 90 120 L 910 120 M 910 260 L 90 260"
                        fill="none"
                        stroke="#64748b"
                        strokeWidth="3"
                        strokeDasharray="2 10"
                      />
                    </g>

                    {/* Inter-gear flow indicators */}
                    {[
                      { x1: 175, x2: 225, y: 190 },
                      { x1: 375, x2: 425, y: 190 },
                      { x1: 575, x2: 625, y: 190 },
                      { x1: 775, x2: 825, y: 190 },
                    ].map((conn, idx) => (
                      <g key={idx}>
                        <line
                          x1={conn.x1}
                          y1={conn.y}
                          x2={conn.x2}
                          y2={conn.y}
                          stroke="#10b981"
                          strokeWidth="2"
                          strokeDasharray="3 3"
                          markerEnd="url(#flowArrowFS)"
                        />
                        <circle cx={(conn.x1 + conn.x2) / 2} cy={conn.y} r="3" fill="#059669" />
                      </g>
                    ))}

                    {/* Dynamic Gears rendered per station */}
                    {STATION_FLOW.map((cfg, index) => {
                      const station = findStation(cfg.type)
                      const activeOrders = getStationOrders(station, cfg.type)
                      const isOperational = station ? station.status === 'operational' : true
                      const isMaintenance = station ? station.status === 'maintenance' : false
                      const isOffline = station ? station.status === 'offline' : false
                      const capacity = station ? station.capacity_percentage : 0
                      const hasOrders = activeOrders.length > 0

                      const cx = 100 + index * 200
                      const cy = 190

                      const loadFactor = Math.min(
                        Math.max((activeOrders.length * 10 + capacity * 0.4) / 100, 0),
                        1,
                      )
                      const outerR = 56 + loadFactor * 16
                      const innerR = outerR - 10
                      const teeth = 12 + Math.round(loadFactor * 6)

                      const effectiveCap = Math.max(capacity, 10)
                      const spinDurationSec = Math.max(
                        4,
                        Math.round(36 - (effectiveCap / 100) * 28),
                      )
                      const spinDirectionClass = index % 2 === 0 ? 'spin-cw' : 'spin-ccw'

                      let gearStroke = '#059669'
                      let gearFill = 'url(#gearGradientEmeraldFS)'
                      let pulseColor = '#10b981'

                      if (isMaintenance) {
                        gearStroke = '#d97706'
                        gearFill = 'url(#gearGradientAmberFS)'
                        pulseColor = '#f59e0b'
                      } else if (isOffline) {
                        gearStroke = '#e11d48'
                        gearFill = 'url(#gearGradientRoseFS)'
                        pulseColor = '#f43f5e'
                      } else if (!hasOrders) {
                        gearStroke = '#94a3b8'
                        gearFill = 'url(#gearGradientMutedFS)'
                        pulseColor = '#cbd5e1'
                      }

                      const gearPathD = generateGearPath(cx, cy, outerR, innerR, teeth)

                      return (
                        <g key={cfg.type} className="transition-all duration-300">
                          <circle
                            cx={cx}
                            cy={cy}
                            r={outerR + 4}
                            fill="none"
                            stroke={pulseColor}
                            strokeWidth={isOperational && hasOrders ? 3 : 1}
                            strokeOpacity={isOperational && hasOrders ? 0.35 : 0.15}
                            className={isOperational && hasOrders ? 'animate-pulse' : ''}
                          />

                          <g
                            style={{
                              transformOrigin: `${cx}px ${cy}px`,
                              animation: `${spinDirectionClass} ${spinDurationSec}s linear infinite`,
                            }}
                          >
                            <path
                              d={gearPathD}
                              fill={gearFill}
                              stroke={gearStroke}
                              strokeWidth="2.5"
                              strokeLinejoin="round"
                            />

                            {[0, 60, 120, 180, 240, 300].map((deg) => {
                              const rad = (deg * Math.PI) / 180
                              const sx1 = cx + (innerR - 16) * Math.cos(rad)
                              const sy1 = cy + (innerR - 16) * Math.sin(rad)
                              const sx2 = cx + (innerR - 6) * Math.cos(rad)
                              const sy2 = cy + (innerR - 6) * Math.sin(rad)
                              return (
                                <line
                                  key={deg}
                                  x1={sx1}
                                  y1={sy1}
                                  x2={sx2}
                                  y2={sy2}
                                  stroke={gearStroke}
                                  strokeWidth="3.5"
                                  strokeLinecap="round"
                                  opacity={0.7}
                                />
                              )
                            })}

                            {[30, 90, 150, 210, 270, 330].map((deg) => {
                              const rad = (deg * Math.PI) / 180
                              const hx = cx + (innerR - 11) * Math.cos(rad)
                              const hy = cy + (innerR - 11) * Math.sin(rad)
                              return (
                                <circle
                                  key={deg}
                                  cx={hx}
                                  cy={hy}
                                  r="3.5"
                                  fill="#ffffff"
                                  stroke={gearStroke}
                                  strokeWidth="1.5"
                                  opacity={0.8}
                                />
                              )
                            })}
                          </g>

                          <circle
                            cx={cx}
                            cy={cy}
                            r="26"
                            fill="#ffffff"
                            stroke={gearStroke}
                            strokeWidth="2.5"
                            className="shadow-md"
                          />

                          <circle
                            cx={cx}
                            cy={cy}
                            r="21"
                            fill="#f8fafc"
                            stroke="#e2e8f0"
                            strokeWidth="1"
                          />
                          <circle cx={cx} cy={cy} r="6" fill={gearStroke} />
                        </g>
                      )
                    })}
                  </svg>

                  {/* Overlaid Interactive Cards in Fullscreen */}
                  <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                    {STATION_FLOW.map((cfg) => {
                      const station = findStation(cfg.type)
                      const activeOrders = getStationOrders(station, cfg.type)
                      const standardOrdersCount = getLineCount(activeOrders, false)
                      const loaderOrdersCount = getLineCount(activeOrders, true)
                      const isSelected = station ? selectedStationId === station.id : false
                      const isOperational = station ? station.status === 'operational' : true
                      const isMaintenance = station ? station.status === 'maintenance' : false
                      const isOffline = station ? station.status === 'offline' : false
                      const capacity = station ? station.capacity_percentage : 0
                      const hasOrders = activeOrders.length > 0

                      const Icon = cfg.icon

                      const handleCardClick = () => {
                        if (station) {
                          onSelectStation(station)
                          setIsFullscreen(false)
                        }
                      }

                      return (
                        <div
                          key={cfg.type}
                          className="flex flex-col items-center justify-between h-full py-2 px-2.5 pointer-events-auto"
                        >
                          <div className="w-full flex flex-col items-center">
                            <span className="font-mono text-xs font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                              EST {cfg.stationNumber}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={handleCardClick}
                            title={`Inspect ${station?.name || cfg.defaultName}`}
                            className={`h-10 w-10 -mt-16 rounded-full flex items-center justify-center transition-transform hover:scale-115 shadow-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white ring-4 ring-emerald-200'
                                : 'bg-white text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                          </button>

                          <button
                            type="button"
                            onClick={handleCardClick}
                            disabled={!station}
                            className={`text-left w-full rounded-xl border p-3.5 flex flex-col justify-between transition-all duration-200 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                              isSelected
                                ? 'bg-emerald-50/95 border-emerald-500 shadow-md ring-2 ring-emerald-300 -translate-y-1'
                                : hasOrders
                                  ? 'bg-white hover:bg-slate-50 border-slate-200 hover:border-emerald-300 shadow-xs hover:-translate-y-0.5'
                                  : 'bg-white/90 hover:bg-white border-slate-200/90 opacity-95'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5 border-b border-slate-100 pb-2">
                              <div className="min-w-0 flex-1">
                                <h4
                                  className="font-extrabold text-[13px] sm:text-sm text-slate-950 tracking-tight leading-snug line-clamp-2"
                                  title={station?.name || cfg.defaultName}
                                >
                                  {station?.name || cfg.defaultName}
                                </h4>
                                <p className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                                  {cfg.descriptionEn}
                                </p>
                              </div>
                              <div className="shrink-0 pt-0.5">
                                {isOperational && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/80 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                                    Active
                                  </span>
                                )}
                                {isMaintenance && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                    <AlertTriangle className="h-2.5 w-2.5 text-amber-600/80" />
                                    Maint.
                                  </span>
                                )}
                                {isOffline && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50/80 text-rose-700 border border-rose-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                    <XCircle className="h-2.5 w-2.5 text-rose-600/80" />
                                    Off
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="my-2 space-y-1 rounded-lg bg-slate-50/90 p-2 border border-slate-100 text-[11px]">
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-slate-500">
                                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                                  Standard:
                                </span>
                                <span className="font-mono font-bold text-slate-700">
                                  {standardOrdersCount} ord.
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-amber-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                  Loader:
                                </span>
                                <span className="font-mono font-bold text-amber-700">
                                  {loaderOrdersCount} ord.
                                </span>
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-1.5 border-t border-slate-100 text-[11px]">
                              <div className="flex items-center justify-between text-slate-500">
                                <span className="flex items-center gap-1">
                                  <Gauge className="h-3.5 w-3.5 text-emerald-600" />
                                  Load:
                                </span>
                                <span className="font-mono font-semibold text-slate-800">
                                  {activeOrders.length} ord. ({capacity}%)
                                </span>
                              </div>

                              <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    capacity > 85
                                      ? 'bg-rose-500'
                                      : capacity > 65
                                        ? 'bg-amber-400'
                                        : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${Math.min(capacity, 100)}%` }}
                                />
                              </div>

                              <div className="flex items-center justify-between pt-0.5 text-slate-400">
                                <span className="truncate max-w-[110px] flex items-center gap-1 text-[10px]">
                                  <User className="h-3 w-3" />
                                  {station?.operator_name || 'Unassigned'}
                                </span>
                                <span className="text-emerald-700 font-semibold text-[10px] flex items-center">
                                  Inspect &rarr;
                                </span>
                              </div>
                            </div>
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Responsive Mobile / Tablet Cascade in Fullscreen */}
              <div className="block lg:hidden space-y-3 pb-2">
                {STATION_FLOW.map((cfg, index) => {
                  const station = findStation(cfg.type)
                  const activeOrders = getStationOrders(station, cfg.type)
                  const standardOrdersCount = getLineCount(activeOrders, false)
                  const loaderOrdersCount = getLineCount(activeOrders, true)
                  const isSelected = station ? selectedStationId === station.id : false
                  const isOperational = station ? station.status === 'operational' : true
                  const isMaintenance = station ? station.status === 'maintenance' : false
                  const isOffline = station ? station.status === 'offline' : false
                  const capacity = station ? station.capacity_percentage : 0
                  const hasOrders = activeOrders.length > 0

                  const Icon = cfg.icon

                  const effectiveCap = Math.max(capacity, 10)
                  const spinDurationSec = Math.max(4, Math.round(36 - (effectiveCap / 100) * 28))
                  const spinDirectionClass = index % 2 === 0 ? 'spin-cw' : 'spin-ccw'

                  let gearStroke = '#059669'
                  let gearFill = 'url(#gearGradientEmeraldMobileFS)'
                  if (isMaintenance) gearStroke = '#d97706'
                  if (isOffline) gearStroke = '#e11d48'
                  if (!hasOrders) gearStroke = '#94a3b8'

                  const handleMobileStationClick = () => {
                    if (station) {
                      onSelectStation(station)
                      setIsFullscreen(false)
                    }
                  }

                  return (
                    <div key={cfg.type} className="relative">
                      {index < STATION_FLOW.length - 1 && (
                        <div className="flex items-center justify-center py-1">
                          <div className="flex flex-col items-center">
                            <div className="w-1 h-3 bg-emerald-400/80 rounded-full" />
                            <div className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 flex items-center justify-center my-0.5 shadow-2xs">
                              <ArrowRight className="h-3 w-3 rotate-90" />
                            </div>
                            <div className="w-1 h-3 bg-emerald-400/80 rounded-full" />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleMobileStationClick}
                        disabled={!station}
                        className={`w-full text-left rounded-xl border p-3.5 transition-all flex items-center gap-3.5 cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-2 ring-emerald-300'
                            : 'bg-white hover:bg-slate-50/90 border-slate-200 shadow-xs'
                        }`}
                      >
                        <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
                          <svg className="w-full h-full" viewBox="0 0 100 100">
                            <defs>
                              <radialGradient
                                id="gearGradientEmeraldMobileFS"
                                cx="50%"
                                cy="50%"
                                r="50%"
                              >
                                <stop offset="0%" stopColor="#ecfdf5" />
                                <stop offset="70%" stopColor="#a7f3d0" />
                                <stop offset="100%" stopColor="#34d399" />
                              </radialGradient>
                            </defs>
                            <g
                              style={{
                                transformOrigin: '50px 50px',
                                animation: `${spinDirectionClass} ${spinDurationSec}s linear infinite`,
                              }}
                            >
                              <path
                                d={generateGearPath(50, 50, 44, 34, 12)}
                                fill={gearFill}
                                stroke={gearStroke}
                                strokeWidth="2"
                              />
                            </g>
                            <circle
                              cx="50"
                              cy="50"
                              r="16"
                              fill="#ffffff"
                              stroke={gearStroke}
                              strokeWidth="2"
                            />
                          </svg>

                          <div className="absolute inset-0 flex items-center justify-center text-emerald-700">
                            <Icon className="h-4 w-4" />
                          </div>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-xs shrink-0">
                                  EST {cfg.stationNumber}
                                </span>
                                <h4
                                  className="font-extrabold text-[13px] sm:text-sm text-slate-950 tracking-tight leading-snug line-clamp-2"
                                  title={station?.name || cfg.defaultName}
                                >
                                  {station?.name || cfg.defaultName}
                                </h4>
                              </div>
                              <p className="text-[10px] text-slate-400 font-normal line-clamp-1 mt-0.5">
                                {cfg.descriptionEn}
                              </p>
                            </div>

                            <div className="shrink-0 pt-0.5">
                              {isOperational && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/80 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80" />
                                  Active
                                </span>
                              )}
                              {isMaintenance && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/80 text-amber-700 border border-amber-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                  <AlertTriangle className="h-2.5 w-2.5 text-amber-600/80" />
                                  Maint.
                                </span>
                              )}
                              {isOffline && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50/80 text-rose-700 border border-rose-200/60 px-1.5 py-0.5 text-[9px] font-medium tracking-tight">
                                  <XCircle className="h-2.5 w-2.5 text-rose-600/80" />
                                  Off
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 text-[10px] text-slate-600 bg-slate-50 rounded-md p-1 border border-slate-100">
                            <span className="flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                              Std: <strong className="font-mono">{standardOrdersCount}</strong>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-amber-800">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Loader: <strong className="font-mono">{loaderOrdersCount}</strong>
                            </span>
                            <span>•</span>
                            <span className="truncate">
                              Op: {station?.operator_name || 'Unassigned'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${Math.min(capacity, 100)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[10px] font-bold text-slate-700 shrink-0">
                              {capacity}%
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Fullscreen Diagnostic Footer Strip: identical in styling to main map footer */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50/90 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 shadow-2xs shrink-0">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-medium text-slate-700">
                  Drivetrain Sincronizado:{' '}
                  <strong className="text-slate-900 font-semibold">
                    {totalActiveOrders} ordens ativas em esteira
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="flex items-center gap-1 text-slate-600">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                  Gargalo:{' '}
                  <strong className="text-emerald-700 ml-1">Linha fluindo perfeitamente</strong>
                </span>
                <span className="text-slate-400 hidden sm:inline">
                  EcoRide Assembly Standard Lean 4.0
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Transmission Diagnostic Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50/90 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-slate-700">
              Drivetrain Sincronizado:{' '}
              <strong className="text-slate-900 font-semibold">
                {totalActiveOrders} ordens ativas em esteira
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-slate-600">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              Gargalo:{' '}
              <strong className="text-emerald-700 ml-1">Linha fluindo perfeitamente</strong>
            </span>
            <span className="text-slate-400 hidden sm:inline">
              EcoRide Assembly Standard Lean 4.0
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
