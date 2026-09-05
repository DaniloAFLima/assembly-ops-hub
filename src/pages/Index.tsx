import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  CheckCircle,
  Package,
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Clock,
  Layers,
  Wrench,
  ShieldAlert,
  Cpu,
  Bike,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import {
  assemblyOrdersService,
  defectsService,
  workstationsService,
  scrapRecordsService,
  bikeModelsService,
} from '@/services/assembly'
import type {
  AssemblyOrder,
  DefectRecord,
  Workstation,
  AssemblyStage,
  BikeModel,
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
  const [bikeModels, setBikeModels] = useState<BikeModel[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [allOrders, allDefects, allStations, allScraps, allModels] = await Promise.all([
        assemblyOrdersService.getAll(),
        defectsService.getAll(),
        workstationsService.getAll(),
        scrapRecordsService.getAll(),
        bikeModelsService.getAll(),
      ])
      setOrders(allOrders)
      setDefects(allDefects)
      setWorkstations(allStations)
      setScrapRecords(allScraps)
      setBikeModels(allModels)
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    } finally {
      setLoading(false)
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
          <Badge className="bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100">
            High
          </Badge>
        )
      case 'medium':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100">
            Medium
          </Badge>
        )
      case 'low':
      default:
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100">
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Welcome back, {user?.name?.split(' ')[0] || 'Operator'}
          </h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
            <span>{todayFormatted}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {activeOrdersList.length} orders in progress
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            className="text-xs h-9 border-gray-200 hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => navigate('/orders/new')}
            className="text-xs h-9 bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xs font-semibold"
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
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#16A34A] rounded-xl"
        >
          <Card className="relative overflow-hidden border-gray-200 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-emerald-700 transition">
                    Active Orders
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold text-gray-900">{animatedActive}</span>
                    <span className="text-xs font-medium text-emerald-600 flex items-center">
                      <TrendingUp className="w-3 h-3 mr-0.5" />
                      in shop
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-[#16A34A] group-hover:bg-[#16A34A] group-hover:text-white transition">
                  <Layers className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-semibold text-emerald-700 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View all orders</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <Layers className="w-24 h-24 absolute -right-4 -bottom-4 text-emerald-950/[0.03] pointer-events-none" />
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
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-blue-600 rounded-xl"
        >
          <Card className="relative overflow-hidden border-gray-200 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-blue-700 transition">
                    Units Completed
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold text-gray-900">{animatedCompleted}</span>
                    <span className="text-xs font-medium text-gray-500">bikes built</span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">
                  <CheckCircle className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-semibold text-blue-700 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View completed runs</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <CheckCircle className="w-24 h-24 absolute -right-4 -bottom-4 text-blue-950/[0.03] pointer-events-none" />
            </CardContent>
          </Card>
        </div>

        {/* Card 3: Total Rework Hours (NEW focus replacing Parts in Stock) -> /defects */}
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
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-indigo-600 rounded-xl"
        >
          <Card className="relative overflow-hidden border-gray-200 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-indigo-700 transition">
                    Total Rework Hours
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold text-gray-900">{animatedReworkHours}h</span>
                    <span className="text-xs font-medium text-gray-500">
                      {totalReworkCost > 0
                        ? `${totalReworkCost.toLocaleString()} SEK`
                        : '172.6 Kr/h'}
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                  <Wrench className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-semibold text-indigo-700 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>View rework analytics</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <Wrench className="w-24 h-24 absolute -right-4 -bottom-4 text-indigo-950/[0.03] pointer-events-none" />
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
          className="cursor-pointer group focus:outline-none focus:ring-2 focus:ring-amber-500 rounded-xl"
        >
          <Card
            className={`relative overflow-hidden border-gray-200 bg-white group-hover:shadow-md group-hover:-translate-y-1 transition-all duration-200 h-full ${
              activeDefectsCount > 0 ? 'border-amber-200' : ''
            }`}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-amber-700 transition">
                    Quality / Active Defects
                  </p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span
                      className={`text-3xl font-bold ${
                        activeDefectsCount > 0 ? 'text-amber-600' : 'text-gray-900'
                      }`}
                    >
                      {animatedActiveDefects}
                    </span>
                    <span className="text-xs font-medium text-gray-500">open tickets</span>
                  </div>
                </div>
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition ${
                    activeDefectsCount > 0
                      ? 'bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white'
                      : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-3 flex items-center text-[11px] font-semibold text-amber-700 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Go to Defects & QC</span>
                <ArrowRight className="w-3 h-3" />
              </div>
              <AlertTriangle className="w-24 h-24 absolute -right-4 -bottom-4 text-amber-950/[0.03] pointer-events-none" />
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
                className="text-xs h-8 text-[#16A34A] hover:text-[#15803D] font-semibold"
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
                  className="relative p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 hover:bg-white hover:border-emerald-400 hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex flex-col justify-between group focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white group-hover:scale-105 transition"
                      style={{ backgroundColor: cfg.color }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700 group-hover:border-emerald-300">
                      {count} {count === 1 ? 'order' : 'orders'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-800 line-clamp-1 group-hover:text-emerald-800">
                      {cfg.label}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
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
            className="pt-4 border-t border-gray-100 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#16A34A] rounded-xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 group-hover:text-emerald-700 transition">
                Orders Distribution by Stage (click to filter orders)
              </h4>
              <span className="text-[11px] text-emerald-700 font-semibold opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                Open Orders Pipeline <ArrowRight className="w-3 h-3" />
              </span>
            </div>

            <div className="h-44 flex items-end justify-between gap-3 sm:gap-6 px-2 sm:px-6 pt-6 pb-2 bg-gray-50/50 group-hover:bg-emerald-50/30 rounded-xl border border-gray-100 group-hover:border-emerald-200 transition">
              {STAGES_ORDERED.map((stageKey) => {
                const cfg = STAGE_CONFIG[stageKey]
                const count = stageCounts[stageKey]
                const heightPct = Math.max((count / maxStageCount) * 100, 12)

                return (
                  <div
                    key={stageKey}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end group/bar"
                  >
                    <div className="text-xs font-bold text-gray-800 transition-transform group-hover/bar:-translate-y-1">
                      {count}
                    </div>
                    <div
                      className="w-full max-w-[48px] bg-gray-200 rounded-t-lg overflow-hidden flex flex-col justify-end"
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
                    <span className="text-[10px] sm:text-[11px] font-medium text-gray-600 text-center line-clamp-1 truncate max-w-full">
                      {cfg.label.split(' ')[0]}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid: Active Orders Preview Table + Bike Models & Quality Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Orders Preview (2 cols) — Each row is clickable to /orders/:id */}
        <div className="lg:col-span-2">
          <Card className="border-gray-200 shadow-xs h-full flex flex-col">
            <CardHeader className="p-5 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-gray-900">
                  Active Assembly Orders
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Top 5 most recent orders in progress (click any row to view full detail)
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/orders')}
                className="text-xs text-[#16A34A] hover:text-[#15803D] font-semibold flex items-center gap-1"
              >
                <span>View all ({orders.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="p-0 flex-1">
              {recentActiveOrders.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No orders currently in progress. Create an order to begin.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50/80 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-100">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Order ID</th>
                        <th className="py-3 px-4 font-semibold">Bike Model</th>
                        <th className="py-3 px-4 font-semibold">Stage</th>
                        <th className="py-3 px-4 font-semibold">Progress</th>
                        <th className="py-3 px-4 font-semibold">Priority</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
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
                            className="hover:bg-emerald-50/50 cursor-pointer transition focus:outline-none focus:bg-emerald-50/70"
                          >
                            <td className="py-3.5 px-4 font-semibold text-emerald-700">
                              {order.order_id}
                            </td>
                            <td className="py-3.5 px-4 text-gray-800">
                              <div className="font-medium hover:text-emerald-800">
                                {order.bike_model}
                              </div>
                              <div className="text-[11px] text-gray-400">
                                {order.customer_name || 'Standard Production'} • Qty:{' '}
                                {order.quantity}
                              </div>
                            </td>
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

        {/* Bike Models & BOM Preview (1 col) — Replaces stock panel, clickable to /bikes */}
        <div>
          <Card className="border-gray-200 shadow-xs h-full flex flex-col">
            <CardHeader className="p-5 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Bike className="w-4 h-4 text-emerald-600" />
                  Bike Models & BOM
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Configured e-bike catalog models
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/bikes')}
                className="text-xs text-[#16A34A] hover:text-[#15803D] font-semibold"
              >
                View all →
              </Button>
            </CardHeader>
            <CardContent className="p-4 flex-1 flex flex-col justify-between">
              {bikeModels.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500">
                  No bike models configured yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {bikeModels.slice(0, 4).map((model) => (
                    <div
                      key={model.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate('/bikes')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          navigate('/bikes')
                        }
                      }}
                      aria-label={`View BOM for model ${model.name}`}
                      className="p-3 bg-gray-50 hover:bg-emerald-50/60 rounded-xl border border-gray-100 hover:border-emerald-200 transition cursor-pointer flex items-center justify-between group focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-gray-900 group-hover:text-emerald-800 truncate">
                          {model.name}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {model.brand} • {model.year} • {model.category || 'Electric Bike'}
                        </p>
                        {model.price_sek && (
                          <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                            MSRP: {model.price_sek.toLocaleString()} SEK
                          </p>
                        )}
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-gray-100 mt-4 space-y-2">
                <Button
                  variant="outline"
                  onClick={() => navigate('/defects')}
                  className="w-full text-xs font-semibold text-amber-800 bg-amber-50/50 hover:bg-amber-100/60 border-amber-200 flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                  Quality & Defect Management →
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
