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
    <div className="relative w-full rounded-2xl border border-neutral-300 bg-white p-4 sm:p-6 text-neutral-900 shadow-sm overflow-hidden">
      {/* Light subtle engineering blueprint dot background (black/neutral) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.25]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #737373 1px, transparent 0), linear-gradient(to right, #e5e5e5 1px, transparent 1px), linear-gradient(to bottom, #e5e5e5 1px, transparent 1px)',
          backgroundSize: '24px 24px, 48px 48px, 48px 48px',
        }}
      />

      {/* Main Container */}
      <div className="relative z-10 flex flex-col gap-4">
        {/* Header: Title + Concept Badges + Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white shadow-xs">
              <RotateCw className="h-5 w-5 animate-spin" style={{ animationDuration: '12s' }} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold tracking-tight text-neutral-900 font-mono uppercase">
                  Bike Drivetrain Floor — Factory Gear View
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-900 border border-neutral-300 font-mono">
                  <span className="h-1.5 w-1.5 rounded-full bg-black animate-pulse" />
                  EcoRide Dynamic Transmission
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5 font-mono">
                5 interconnected station gears driven in synchrony • Gear size reflects load • Spin
                speed reflects capacity utilization
              </p>
            </div>
          </div>

          {/* Interactive Legend in light card style */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs bg-neutral-100 px-3 py-1.5 rounded-lg border border-neutral-300 shadow-2xs font-mono">
            <span className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider">
              Status:
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-black">
              <span className="h-2 w-2 rounded-full bg-black shadow-xs ring-1 ring-neutral-400" />
              Operational
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-600">
              <span className="h-2 w-2 rounded-full bg-neutral-400 shadow-xs" />
              Maintenance
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
              <span className="h-2 w-2 rounded-full bg-neutral-300 border border-neutral-500 shadow-xs" />
              Offline
            </span>
            <div className="h-3 w-px bg-neutral-300 mx-1 hidden sm:block" />
            <span className="text-[11px] text-neutral-500 hidden sm:inline">
              Click any gear to inspect bench
            </span>
          </div>
        </div>

        {/* Dual Production Line Ribbon Indicator */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="flex items-center justify-between rounded-lg bg-neutral-100 border border-neutral-300 px-3 py-1.5 text-neutral-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-black" />
              <span className="font-bold">Line A — Standard Models</span>
              <span className="text-[10px] text-neutral-500 font-mono">(401, 802, 806)</span>
            </div>
            <span className="text-[10px] font-bold text-neutral-700 font-mono tracking-wider flex items-center gap-1">
              CONTINUOUS FLOW <ArrowRight className="h-3 w-3" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-neutral-200/80 border border-neutral-400 px-3 py-1.5 text-neutral-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-neutral-700" />
              <span className="font-bold">Line B — Heavy Cargo Loader</span>
              <span className="text-[10px] text-neutral-600 font-mono">(401 Cargo, 802, 806)</span>
            </div>
            <span className="text-[10px] font-bold text-neutral-700 font-mono tracking-wider flex items-center gap-1">
              REINFORCED BENCH <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* DESKTOP BICYCLE DRIVETRAIN TRANSMISSION CANVAS (5 Gears Flow) */}
        {/* ------------------------------------------------------------- */}
        <div className="hidden lg:block relative w-full rounded-2xl border border-neutral-300 bg-neutral-50/70 p-6 shadow-xs">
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
                  <rect x="1" y="2" width="14" height="4" rx="2" fill="#737373" />
                  <circle cx="4" cy="4" r="1.5" fill="#262626" />
                  <circle cx="12" cy="4" r="1.5" fill="#262626" />
                </pattern>

                {/* Monochromatic Gradients for Gears (Black & White style) */}
                <radialGradient id="gearGradientActive" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="70%" stopColor="#e5e5e5" />
                  <stop offset="100%" stopColor="#a3a3a3" />
                </radialGradient>

                <radialGradient id="gearGradientMaintenance" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f5f5f5" />
                  <stop offset="70%" stopColor="#d4d4d4" />
                  <stop offset="100%" stopColor="#737373" />
                </radialGradient>

                <radialGradient id="gearGradientOffline" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e5e5e5" />
                  <stop offset="70%" stopColor="#a3a3a3" />
                  <stop offset="100%" stopColor="#404040" />
                </radialGradient>

                <radialGradient id="gearGradientMuted" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fafafa" />
                  <stop offset="70%" stopColor="#e5e5e5" />
                  <stop offset="100%" stopColor="#d4d4d4" />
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
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#000000" />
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
                  stroke="#d4d4d4"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 100 120 L 900 120"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  className="animate-chain-flow"
                />

                {/* Lower return run of bike chain */}
                <path
                  d="M 900 260 L 100 260"
                  fill="none"
                  stroke="#d4d4d4"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 900 260 L 100 260"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  style={{ animation: 'chain-flow 1.5s linear infinite reverse' }}
                />

                {/* Curved return loops at extremities */}
                <path
                  d="M 100 120 A 70 70 0 0 0 100 260"
                  fill="none"
                  stroke="#d4d4d4"
                  strokeWidth="8"
                />
                <path
                  d="M 900 120 A 70 70 0 0 1 900 260"
                  fill="none"
                  stroke="#d4d4d4"
                  strokeWidth="8"
                />

                {/* Chain rollers representation overlay */}
                <path
                  d="M 90 120 L 910 120 M 910 260 L 90 260"
                  fill="none"
                  stroke="#404040"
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
                    stroke="#000000"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                    markerEnd="url(#flowArrow)"
                  />
                  <circle cx={(conn.x1 + conn.x2) / 2} cy={conn.y} r="3" fill="#000000" />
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

                // Monochrome stroke & fill
                let gearStroke = '#000000'
                let gearFill = 'url(#gearGradientActive)'
                let pulseColor = '#000000'

                if (isMaintenance) {
                  gearStroke = '#525252'
                  gearFill = 'url(#gearGradientMaintenance)'
                  pulseColor = '#737373'
                } else if (isOffline) {
                  gearStroke = '#262626'
                  gearFill = 'url(#gearGradientOffline)'
                  pulseColor = '#404040'
                } else if (!hasOrders) {
                  gearStroke = '#a3a3a3'
                  gearFill = 'url(#gearGradientMuted)'
                  pulseColor = '#d4d4d4'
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
                      fill="#f5f5f5"
                      stroke="#e5e5e5"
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
                      <span className="font-mono text-xs font-bold text-neutral-700 bg-white border border-neutral-300 px-2.5 py-0.5 rounded-full shadow-2xs">
                        EST {cfg.stationNumber}
                      </span>
                    </div>

                    {/* Center Icon (Overlaid on center hub) */}
                    <button
                      type="button"
                      onClick={() => station && onSelectStation(station)}
                      title={`Open ${station?.name || cfg.defaultName} monitoring`}
                      className={`h-10 w-10 -mt-16 rounded-full flex items-center justify-center transition-transform hover:scale-115 shadow-sm cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-black ${
                        isSelected
                          ? 'bg-black text-white ring-4 ring-neutral-300'
                          : 'bg-white text-black hover:bg-neutral-100 border border-neutral-300'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </button>

                    {/* Bottom Station Details Card */}
                    <button
                      type="button"
                      onClick={() => station && onSelectStation(station)}
                      disabled={!station}
                      className={`text-left w-full rounded-xl border p-3.5 flex flex-col justify-between transition-all duration-200 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-black ${
                        isSelected
                          ? 'bg-neutral-100 border-black shadow-md ring-2 ring-neutral-400 -translate-y-1'
                          : hasOrders
                            ? 'bg-white hover:bg-neutral-50 border-neutral-300 hover:border-black shadow-xs hover:-translate-y-0.5'
                            : 'bg-white border-neutral-200 opacity-95'
                      }`}
                    >
                      {/* Name + Status */}
                      <div className="flex items-start justify-between gap-1.5 border-b border-neutral-200 pb-2">
                        <div className="min-w-0 flex-1">
                          <h4
                            className="font-extrabold text-[13px] sm:text-sm text-neutral-950 tracking-tight leading-snug line-clamp-2"
                            title={station?.name || cfg.defaultName}
                          >
                            {station?.name || cfg.defaultName}
                          </h4>
                          <p className="text-[10px] text-neutral-500 font-mono truncate mt-0.5">
                            {cfg.descriptionEn}
                          </p>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          {isOperational && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-black text-white px-2 py-0.5 text-[9px] font-mono font-bold tracking-tight">
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              Active
                            </span>
                          )}
                          {isMaintenance && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-200 text-neutral-800 border border-neutral-400 px-1.5 py-0.5 text-[9px] font-mono font-bold tracking-tight">
                              <AlertTriangle className="h-2.5 w-2.5 text-neutral-700" />
                              Maint.
                            </span>
                          )}
                          {isOffline && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-300 px-1.5 py-0.5 text-[9px] font-mono font-bold tracking-tight">
                              <XCircle className="h-2.5 w-2.5 text-neutral-500" />
                              Off
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Orders by Line (Standard vs Loader) */}
                      <div className="my-2 space-y-1 rounded-lg bg-neutral-100 p-2 border border-neutral-200 text-[11px] font-mono">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-neutral-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-black" />
                            Standard:
                          </span>
                          <span className="font-mono font-bold text-neutral-900">
                            {standardOrdersCount} ord.
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-neutral-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-neutral-500" />
                            Loader:
                          </span>
                          <span className="font-mono font-bold text-neutral-900">
                            {loaderOrdersCount} ord.
                          </span>
                        </div>
                      </div>

                      {/* Capacity Bar + Operator */}
                      <div className="space-y-1.5 pt-1.5 border-t border-neutral-200 text-[11px] font-mono">
                        <div className="flex items-center justify-between text-neutral-600">
                          <span className="flex items-center gap-1">
                            <Gauge className="h-3.5 w-3.5 text-black" />
                            Load:
                          </span>
                          <span className="font-mono font-bold text-neutral-900">
                            {activeOrders.length} ord. ({capacity}%)
                          </span>
                        </div>

                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                          <div
                            className={`h-full transition-all duration-300 ${
                              capacity > 85
                                ? 'bg-black'
                                : capacity > 65
                                  ? 'bg-neutral-600'
                                  : 'bg-neutral-800'
                            }`}
                            style={{ width: `${Math.min(capacity, 100)}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-0.5 text-neutral-500">
                          <span className="truncate max-w-[110px] flex items-center gap-1 text-[10px]">
                            <User className="h-3 w-3" />
                            {station?.operator_name || 'Unassigned'}
                          </span>
                          <span className="text-black font-bold text-[10px] flex items-center">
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

            let gearStroke = '#000000'
            let gearFill = 'url(#gearGradientMobile)'
            if (isMaintenance) gearStroke = '#525252'
            if (isOffline) gearStroke = '#262626'
            if (!hasOrders) gearStroke = '#a3a3a3'

            return (
              <div key={cfg.type} className="relative">
                {/* Mobile Bike Chain Link between vertical stations */}
                {index < STATION_FLOW.length - 1 && (
                  <div className="flex items-center justify-center py-1">
                    <div className="flex flex-col items-center">
                      <div className="w-1 h-3 bg-neutral-400 rounded-full" />
                      <div className="w-5 h-5 rounded-full bg-neutral-100 border border-neutral-400 text-neutral-800 flex items-center justify-center my-0.5 shadow-2xs">
                        <ArrowRight className="h-3 w-3 rotate-90" />
                      </div>
                      <div className="w-1 h-3 bg-neutral-400 rounded-full" />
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
                      ? 'bg-neutral-100 border-black shadow-md ring-2 ring-neutral-400'
                      : 'bg-white hover:bg-neutral-50 border-neutral-300 shadow-xs'
                  }`}
                >
                  {/* Spinning Gear SVG Miniature */}
                  <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <defs>
                        <radialGradient id="gearGradientMobile" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#ffffff" />
                          <stop offset="70%" stopColor="#d4d4d4" />
                          <stop offset="100%" stopColor="#737373" />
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

                    <div className="absolute inset-0 flex items-center justify-center text-black">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Info Column */}
                  <div className="min-w-0 flex-1 space-y-1.5 font-mono">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-neutral-600 bg-neutral-100 px-1.5 py-0.2 rounded-sm shrink-0 border border-neutral-300">
                            EST {cfg.stationNumber}
                          </span>
                          <h4
                            className="font-extrabold text-[13px] sm:text-sm text-neutral-950 tracking-tight leading-snug line-clamp-2"
                            title={station?.name || cfg.defaultName}
                          >
                            {station?.name || cfg.defaultName}
                          </h4>
                        </div>
                        <p className="text-[10px] text-neutral-500 font-normal line-clamp-1 mt-0.5">
                          {cfg.descriptionEn}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {isOperational && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-black text-white px-2 py-0.5 text-[9px] font-bold tracking-tight font-mono">
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            Active
                          </span>
                        )}
                        {isMaintenance && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-neutral-200 text-neutral-800 border border-neutral-400 px-1.5 py-0.5 text-[9px] font-bold tracking-tight font-mono">
                            <AlertTriangle className="h-2.5 w-2.5 text-neutral-700" />
                            Maint.
                          </span>
                        )}
                        {isOffline && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-300 px-1.5 py-0.5 text-[9px] font-bold tracking-tight font-mono">
                            <XCircle className="h-2.5 w-2.5 text-neutral-500" />
                            Off
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dual line badge */}
                    <div className="flex items-center gap-3 text-[10px] text-neutral-700 bg-neutral-100 rounded-md p-1 border border-neutral-200">
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-black" />
                        Std: <strong className="font-mono text-black">{standardOrdersCount}</strong>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-neutral-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-neutral-500" />
                        Loader:{' '}
                        <strong className="font-mono text-black">{loaderOrdersCount}</strong>
                      </span>
                      <span>•</span>
                      <span className="truncate">Op: {station?.operator_name || 'Unassigned'}</span>
                    </div>

                    {/* Capacity bar */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className="h-full bg-black rounded-full"
                          style={{ width: `${Math.min(capacity, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold text-neutral-900 shrink-0">
                        {capacity}%
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            )
          })}
        </div>

        {/* Transmission Diagnostic Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-100 border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-700 shadow-2xs font-mono">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-black animate-pulse" />
            <span className="text-[11px] font-medium text-neutral-900">
              Drivetrain Sincronizado:{' '}
              <strong className="text-black font-bold">
                {totalActiveOrders} ordens ativas em esteira
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-neutral-700">
              <TrendingUp className="h-3.5 w-3.5 text-black" />
              Gargalo:{' '}
              <strong className="text-black font-bold ml-1">Linha fluindo perfeitamente</strong>
            </span>
            <span className="text-neutral-500 hidden sm:inline">
              EcoRide Assembly Standard Lean 4.0
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
