import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Layers,
  Wrench,
  ShieldAlert,
  Cpu,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import {
  assemblyOrdersService,
  defectsService,
  workstationsService,
  scrapRecordsService,
} from '@/services/assembly'
import type {
  AssemblyOrder,
  DefectRecord,
  Workstation,
  AssemblyStage,
  ScrapRecord,
} from '@/types/assembly'
import { STAGE_CONFIG, STAGES_ORDERED } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

// Hourly labor cost constant for rework (29,000 SEK / 168h)
const HOURLY_RATE_SEK = 172.6

// Animated count-up hook
function useCountUp(target: number, duration: number = 600) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startTime: number | null = null
    const startVal = 0

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      const current = Math.floor(progress * (target - startVal) + startVal)
      setCount(current)
      if (progress < 1) {
        window.requestAnimationFrame(step)
      } else {
        setCount(target)
      }
    }

    const rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [target, duration])

  return count
}

export default function Index() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [scrapRecords, setScrapRecords] = useState<ScrapRecord[]>([])

  const fetchData = async () => {
    try {
      const [allOrders, allDefects, allStations, allScraps] = await Promise.all([
        assemblyOrdersService.getAll(),
        defectsService.getAll(),
        workstationsService.getAll(),
        scrapRecordsService.getAll(),
      ])
      setOrders(allOrders)
      setDefects(allDefects)
      setWorkstations(allStations)
      setScrapRecords(allScraps)
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Real-time synchronization for orders, defects and workstations
  useRealtime<AssemblyOrder>('assembly_orders', () => {
    fetchData()
  })
  useRealtime<DefectRecord>('defects', () => {
    fetchData()
  })
  useRealtime<Workstation>('workstations', () => {
    fetchData()
  })

  // Derived stats
  const activeOrdersList = orders.filter(
    (o) => o.status === 'in_progress' || o.status === 'pending',
  )
  const completedOrdersList = orders.filter(
    (o) => o.status === 'completed' || o.status === 'delivered',
  )
  const completedBikesCount = completedOrdersList.reduce(
    (acc, curr) => acc + (curr.quantity || 1),
    0,
  )

  // Total Rework Hours and Non-Quality Costs from defects & scrap
  const totalReworkHours = defects.reduce((sum, d) => {
    if (typeof d.rework_hours === 'number' && d.rework_hours > 0) {
      return sum + d.rework_hours
    }
    if (d.resolution_started_at && d.resolution_ended_at) {
      const s = new Date(d.resolution_started_at).getTime()
      const e = new Date(d.resolution_ended_at).getTime()
      if (e > s) return sum + (e - s) / (1000 * 60 * 60)
    }
    return sum
  }, 0)

  const totalReworkCost = defects.reduce((sum, d) => {
    if (typeof d.rework_cost_sek === 'number' && d.rework_cost_sek > 0) {
      return sum + d.rework_cost_sek
    }
    if (typeof d.rework_hours === 'number' && d.rework_hours > 0) {
      return sum + Math.round(d.rework_hours * HOURLY_RATE_SEK)
    }
    return sum
  }, 0)

  const totalScrapCost =
    defects.reduce((sum, d) => sum + (d.scrap_cost_sek || 0), 0) +
    scrapRecords.reduce((sum, s) => sum + (s.material_cost_sek || 0), 0)

  const activeDefectsCount = defects.filter(
    (d) => d.status === 'open' || d.status === 'in_review',
  ).length

  // Stage distribution counts
  const stageCounts: Record<AssemblyStage, number> = {
    parts_receiving: 0,
    frame_assembly: 0,
    electrical_wiring: 0,
    quality_control: 0,
    final_packaging: 0,
  }

  orders.forEach((o) => {
    if (stageCounts[o.stage] !== undefined) {
      stageCounts[o.stage]++
    }
  })

  const maxStageCount = Math.max(...Object.values(stageCounts), 1)

  // Animated counters
  const animatedActive = useCountUp(activeOrdersList.length)
  const animatedCompleted = useCountUp(completedBikesCount)
  const animatedReworkHours = useCountUp(Math.round(totalReworkHours))
  const animatedActiveDefects = useCountUp(activeDefectsCount)

  // 5 most recent in-progress / pending orders
  const recentActiveOrders = orders
    .filter((o) => o.status === 'in_progress' || o.status === 'pending')
    .slice(0, 5)

  // Helper for priority color badge
  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return (
          <Badge className="bg-black text-white border-black font-mono font-bold hover:bg-neutral-800">
            High
          </Badge>
        )
      case 'medium':
        return (
          <Badge className="bg-neutral-200 text-neutral-900 border-neutral-400 font-mono font-bold hover:bg-neutral-200">
            Medium
          </Badge>
        )
      case 'low':
      default:
        return (
          <Badge className="bg-neutral-100 text-neutral-700 border-neutral-300 font-mono font-medium hover:bg-neutral-100">
            Low
          </Badge>
        )
    }
  }

  // Calculate progress percentage based on stage
  const getStageProgressPct = (stage: AssemblyStage, status: string) => {
    if (status === 'completed' || status === 'delivered') return 100
    const step = STAGE_CONFIG[stage]?.stepNumber || 1
    return Math.round(((step - 0.5) / 5) * 100)
  }

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-neutral-300 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-mono">
            Welcome back, {user?.name?.split(' ')[0] || 'Operator'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1 flex items-center gap-2 font-mono">
            <span>{todayFormatted}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-bold text-black">
              <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
              {activeOrdersList.length} orders in progress
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            className="text-xs h-9 border-neutral-300 hover:bg-neutral-100 text-neutral-800 font-mono"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => navigate('/orders/new')}
            className="text-xs h-9 bg-black hover:bg-neutral-800 text-white shadow-xs font-mono font-bold"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New Assembly Order
          </Button>
        </div>
      </div>

      {/* 4 Stat Cards Row (All Clickable) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Orders -> /orders */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/orders')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              navigate('/orders')
            }
          }}
          aria-label="View Active Assembly Orders"
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-black rounded-xl"
        >
          <Card className="relative overflow-hidden border-neutral-300 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 group-hover:text-black transition">
                    Active Orders
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold font-mono text-neutral-900">{animatedActive}</span>
                    <span className="text-xs font-mono font-medium text-neutral-600 flex items-center">
                      <TrendingUp className="w-3 h-3 mr-0.5 text-black" />
                      in shop
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-black group-hover:bg-black group-hover:text-white transition">
                  <Layers className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-mono font-bold text-black gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View all orders</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <Layers className="w-24 h-24 absolute -right-4 -bottom-4 text-neutral-900/[0.03] pointer-events-none" />
            </CardContent>
          </Card>
        </div>

        {/* Card 2: Units Completed -> /orders */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/orders')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              navigate('/orders')
            }
          }}
          aria-label="View Completed Units & Orders"
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-black rounded-xl"
        >
          <Card className="relative overflow-hidden border-neutral-300 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 group-hover:text-black transition">
                    Units Completed
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold font-mono text-neutral-900">{animatedCompleted}</span>
                    <span className="text-xs font-mono font-medium text-neutral-500">bikes built</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-black group-hover:bg-black group-hover:text-white transition">
                  <CheckCircle className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-mono font-bold text-black gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View completed runs</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <CheckCircle className="w-24 h-24 absolute -right-4 -bottom-4 text-neutral-900/[0.03] pointer-events-none" />
            </CardContent>
          </Card>
        </div>

        {/* Card 3: Total Rework Hours -> /defects */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/defects')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              navigate('/defects')
            }
          }}
          aria-label="View Rework Resolution Hours & Defects"
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-black rounded-xl"
        >
          <Card className="relative overflow-hidden border-neutral-300 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 group-hover:text-black transition">
                    Total Rework Hours
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold font-mono text-neutral-900">{animatedReworkHours}h</span>
                    <span className="text-xs font-mono font-medium text-neutral-500">
                      {totalReworkCost > 0
                        ? `${totalReworkCost.toLocaleString()} SEK`
                        : '172.6 Kr/h'}
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-black group-hover:bg-black group-hover:text-white transition">
                  <Wrench className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-mono font-bold text-black gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View rework analytics</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <Wrench className="w-24 h-24 absolute -right-4 -bottom-4 text-neutral-900/[0.03] pointer-events-none" />
            </CardContent>
          </Card>
        </div>

        {/* Card 4: Quality & Defect Alerts -> /defects */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate('/defects')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              navigate('/defects')
            }
          }}
          aria-label="View Quality & Defects page"
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-black rounded-xl"
        >
          <Card
            className={`relative overflow-hidden border-neutral-300 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full ${
              activeDefectsCount > 0 ? 'border-black' : ''
            }`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 group-hover:text-black transition">
                    Quality / Active Defects
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold font-mono text-neutral-900">
                      {animatedActiveDefects}
                    </span>
                    <span className="text-xs font-mono font-medium text-neutral-500">open tickets</span>
                  </div>
                </div>
                <div
                  className="w-12 h-12 rounded-xl border border-neutral-300 flex items-center justify-center transition bg-neutral-100 text-black group-hover:bg-black group-hover:text-white"
                >
                  <ShieldAlert className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-mono font-bold text-black gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Go to Defects & QC</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <AlertTriangle className="w-24 h-24 absolute -right-4 -bottom-4 text-neutral-900/[0.03] pointer-events-none" />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Production Pipeline Panel (Clickable to /orders or Workstations) */}
      <Card className="border-gray-200 shadow-xs">
        <CardHeader className="pb-4 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold text-gray-900">
                Assembly Pipeline Stages
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Visual progression flow through workstations & active load per stage (click any
                stage to inspect)
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/workstations')}
                className="text-xs h-8 border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                <Cpu className="w-3.5 h-3.5 mr-1" /> View Workstations
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/orders')}
                className="text-xs h-8 text-black hover:underline font-mono font-bold"
              >
                All Orders →
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-8">
          {/* 5 Stages horizontal stepper tracker (Clickable to Workstations) */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STAGES_ORDERED.map((stageKey, idx) => {
              const cfg = STAGE_CONFIG[stageKey]
              const count = stageCounts[stageKey]
              return (
                <div
                  key={stageKey}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate('/workstations')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      navigate('/workstations')
                    }
                  }}
                  aria-label={`Inspect ${cfg.label} in Workstations`}
                  className="relative p-3.5 rounded-xl border border-neutral-300 bg-neutral-100 hover:bg-white hover:border-black hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex flex-col justify-between group focus:outline-none focus:ring-2 focus:ring-black font-mono"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white group-hover:scale-105 transition bg-black"
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-neutral-300 text-neutral-800 group-hover:border-black">
                      {count} {count === 1 ? 'order' : 'orders'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-neutral-900 line-clamp-1 group-hover:text-black">
                      {cfg.label}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {stageKey === 'parts_receiving' && 'Station 01 — Parts Receiving'}
                      {stageKey === 'frame_assembly' && 'Station 02 — Frame Assembly'}
                      {stageKey === 'electrical_wiring' && 'Station 03 — Electrical Wiring'}
                      {stageKey === 'quality_control' && 'Station 04 — Quality Control'}
                      {stageKey === 'final_packaging' && 'Station 05 — Final Packaging'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Orders by Stage Vertical Colored Bars (Clickable to /orders) */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => navigate('/orders')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                navigate('/orders')
              }
            }}
            aria-label="View orders by stage in Orders list"
            className="pt-4 border-t border-neutral-200 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-black rounded-xl font-mono"
          >
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600 group-hover:text-black transition">
                Orders Distribution by Stage (click to filter orders)
              </h4>
              <span className="text-[11px] text-black font-bold opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                Open Orders Pipeline <ArrowRight className="w-3 h-3" />
              </span>
            </div>

            <div className="h-44 flex items-end justify-between gap-3 sm:gap-6 px-2 sm:px-6 pt-6 pb-2 bg-neutral-100 group-hover:bg-neutral-200/50 rounded-xl border border-neutral-300 group-hover:border-black transition">
              {STAGES_ORDERED.map((stageKey) => {
                const cfg = STAGE_CONFIG[stageKey]
                const count = stageCounts[stageKey]
                const heightPct = Math.max((count / maxStageCount) * 100, 12)

                return (
                  <div
                    key={stageKey}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end group/bar"
                  >
                    <div className="text-xs font-bold text-neutral-900 transition-transform group-hover/bar:-translate-y-1">
                      {count}
                    </div>
                    <div
                      className="w-full max-w-[48px] bg-neutral-200 rounded-t-lg overflow-hidden flex flex-col justify-end"
                      style={{ height: '70%' }}
                    >
                      <div
                        className="w-full rounded-t-lg transition-all duration-500 ease-out"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: cfg.color,
                        }}
                      />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-medium text-neutral-600 text-center line-clamp-1 truncate max-w-full">
                      {cfg.label.split(' ')[0]}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Assembly Orders Table — Each row is clickable to /orders/:id */}
      <Card className="border-neutral-300 shadow-xs font-mono">
        <CardHeader className="p-5 border-b border-neutral-200 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-neutral-900">
              Active Assembly Orders
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 font-mono">
              Top 5 most recent orders in progress (click any row to view full detail)
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/orders')}
            className="text-xs text-black hover:underline font-bold flex items-center gap-1 font-mono"
          >
            <span>View all ({orders.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {recentActiveOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 font-mono">
              No orders currently in progress. Create an order to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-mono">
                <thead className="bg-neutral-100 text-[11px] uppercase tracking-wider text-neutral-600 border-b border-neutral-300">
                  <tr>
                    <th className="py-3 px-4 font-bold">Order ID</th>
                    <th className="py-3 px-4 font-bold">Bike Model</th>
                    <th className="py-3 px-4 font-bold">Stage</th>
                    <th className="py-3 px-4 font-bold">Progress</th>
                    <th className="py-3 px-4 font-bold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {recentActiveOrders.map((order) => {
                    const stageInfo = STAGE_CONFIG[order.stage]
                    const progressPct = getStageProgressPct(order.stage, order.status)

                    return (
                      <tr
                        key={order.id}
                        tabIndex={0}
                        role="button"
                        onClick={() => navigate(`/orders/${order.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            navigate(`/orders/${order.id}`)
                          }
                        }}
                        aria-label={`Open details for order ${order.order_id}`}
                        className="hover:bg-neutral-100 cursor-pointer transition focus:outline-none focus:bg-neutral-100"
                      >
                        <td className="py-3.5 px-4 font-bold text-black">
                          {order.order_id}
                        </td>
                        <td className="py-3.5 px-4 text-neutral-800">
                          <div className="font-semibold text-black font-sans">
                            {order.bike_model}
                          </div>
                          <div className="text-[11px] text-neutral-500 font-mono">
                            Qty: {order.quantity} units
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${stageInfo?.bgLight || 'bg-neutral-100 text-neutral-800 border-neutral-300'}`}
                          >
                            {stageInfo?.label || order.stage}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 w-32">
                          <div className="space-y-1">
                            <div className="text-[11px] text-neutral-600 font-medium">
                              {progressPct}%
                            </div>
                            <Progress value={progressPct} className="h-1.5 bg-neutral-200 [&>div]:bg-black" />
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{getPriorityBadge(order.priority)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${stageInfo?.bgLight || 'bg-gray-100 text-gray-700'}`}
                          >
                            {stageInfo?.label || order.stage}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 w-32">
                          <div className="space-y-1">
                            <div className="text-[11px] text-gray-500 font-medium">
                              {progressPct}%
                            </div>
                            <Progress value={progressPct} className="h-1.5 bg-gray-100" />
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{getPriorityBadge(order.priority)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
