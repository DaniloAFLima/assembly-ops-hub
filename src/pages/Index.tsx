import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  CheckCircle,
  Package,
  AlertTriangle,
  ArrowRight,
  Boxes,
  Plus,
  RefreshCw,
  Clock,
  Layers,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import {
  assemblyOrdersService,
  inventoryPartsService,
  workstationsService,
} from '@/services/assembly'
import type { AssemblyOrder, InventoryPart, Workstation, AssemblyStage } from '@/types/assembly'
import { STAGE_CONFIG, STAGES_ORDERED } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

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
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [allOrders, allParts, allStations] = await Promise.all([
        assemblyOrdersService.getAll(),
        inventoryPartsService.getAll(),
        workstationsService.getAll(),
      ])
      setOrders(allOrders)
      setParts(allParts)
      setWorkstations(allStations)
    } catch (err) {
      console.error('Error fetching dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Real-time synchronization
  useRealtime<AssemblyOrder>('assembly_orders', () => {
    fetchData()
  })
  useRealtime<InventoryPart>('inventory_parts', () => {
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
  const totalPartsInStock = parts.reduce((acc, curr) => acc + (curr.quantity || 0), 0)
  const lowStockParts = parts.filter((p) => p.quantity <= p.min_threshold)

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
  const animatedParts = useCountUp(totalPartsInStock)
  const animatedLowStock = useCountUp(lowStockParts.length)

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

      {/* 4 Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Orders */}
        <Card className="relative overflow-hidden border-gray-200 bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Active Orders
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-bold text-gray-900">{animatedActive}</span>
                  <span className="text-xs font-medium text-emerald-600 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-0.5" />
                    +3 today
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-[#16A34A]">
                <Layers className="w-6 h-6" />
              </div>
            </div>
            {/* Background watermark */}
            <Layers className="w-24 h-24 absolute -right-4 -bottom-4 text-emerald-950/[0.03] pointer-events-none" />
          </CardContent>
        </Card>

        {/* Card 2: Units Completed */}
        <Card className="relative overflow-hidden border-gray-200 bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Units Completed
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-bold text-gray-900">{animatedCompleted}</span>
                  <span className="text-xs font-medium text-gray-500">bikes built</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>
            <CheckCircle className="w-24 h-24 absolute -right-4 -bottom-4 text-blue-950/[0.03] pointer-events-none" />
          </CardContent>
        </Card>

        {/* Card 3: Parts in Stock */}
        <Card className="relative overflow-hidden border-gray-200 bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Parts in Stock
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-bold text-gray-900">{animatedParts}</span>
                  <span className="text-xs font-medium text-gray-500">
                    {parts.length} distinct SKUs
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Boxes className="w-6 h-6" />
              </div>
            </div>
            <Boxes className="w-24 h-24 absolute -right-4 -bottom-4 text-purple-950/[0.03] pointer-events-none" />
          </CardContent>
        </Card>

        {/* Card 4: Quality & Stock Alerts */}
        <Card
          className={`relative overflow-hidden border-gray-200 bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${
            lowStockParts.length > 0 ? 'border-amber-200' : ''
          }`}
        >
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Low Stock Alerts
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span
                    className={`text-3xl font-bold ${
                      lowStockParts.length > 0 ? 'text-amber-600' : 'text-gray-900'
                    }`}
                  >
                    {animatedLowStock}
                  </span>
                  <span className="text-xs font-medium text-gray-500">below threshold</span>
                </div>
              </div>
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  lowStockParts.length > 0
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
            <AlertTriangle className="w-24 h-24 absolute -right-4 -bottom-4 text-amber-950/[0.03] pointer-events-none" />
          </CardContent>
        </Card>
      </div>

      {/* Production Pipeline Panel (Horizontal visual tracker & Stage Bar Chart) */}
      <Card className="border-gray-200 shadow-xs">
        <CardHeader className="pb-4 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold text-gray-900">
                Assembly Pipeline Stages
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Visual progression flow through workstations & active load per stage
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs bg-gray-50 text-gray-600 self-start">
              5 Stage Continuous Pipeline
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-8">
          {/* 5 Stages horizontal stepper tracker */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {STAGES_ORDERED.map((stageKey, idx) => {
              const cfg = STAGE_CONFIG[stageKey]
              const count = stageCounts[stageKey]
              return (
                <div
                  key={stageKey}
                  className="relative p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 hover:bg-white hover:border-gray-300 transition shadow-xs flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ backgroundColor: cfg.color }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700">
                      {count} {count === 1 ? 'order' : 'orders'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-800 line-clamp-1">{cfg.label}</p>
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

          {/* Orders by Stage Vertical Colored Bars */}
          <div className="pt-4 border-t border-gray-100">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
              Orders Distribution by Stage
            </h4>
            <div className="h-44 flex items-end justify-between gap-3 sm:gap-6 px-2 sm:px-6 pt-6 pb-2 bg-gray-50/50 rounded-xl border border-gray-100">
              {STAGES_ORDERED.map((stageKey) => {
                const cfg = STAGE_CONFIG[stageKey]
                const count = stageCounts[stageKey]
                const heightPct = Math.max((count / maxStageCount) * 100, 12)

                return (
                  <div
                    key={stageKey}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                  >
                    <div className="text-xs font-bold text-gray-800 transition-transform group-hover:-translate-y-1">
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

      {/* Grid: Active Orders Preview Table + Low Stock Alerts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Orders Preview (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="border-gray-200 shadow-xs h-full flex flex-col">
            <CardHeader className="p-5 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-gray-900">
                  Active Assembly Orders
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Top 5 most recent orders in progress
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
                            onClick={() => navigate(`/orders/${order.id}`)}
                            className="hover:bg-gray-50/80 cursor-pointer transition"
                          >
                            <td className="py-3.5 px-4 font-semibold text-emerald-700">
                              {order.order_id}
                            </td>
                            <td className="py-3.5 px-4 text-gray-800">
                              <div className="font-medium">{order.bike_model}</div>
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

        {/* Low Stock Alerts Panel (1 col) */}
        <div>
          <Card className="border-gray-200 shadow-xs h-full flex flex-col">
            <CardHeader className="p-5 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Low Stock Alerts
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Parts below minimum threshold
                </CardDescription>
              </div>
              <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                {lowStockParts.length} Critical
              </Badge>
            </CardHeader>
            <CardContent className="p-4 flex-1 flex flex-col justify-between">
              {lowStockParts.length === 0 ? (
                <div className="py-12 text-center">
                  <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-gray-800">Inventory Healthy</p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    No components are currently below threshold.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {lowStockParts.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-red-50/50 rounded-xl border border-red-100 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-gray-900">{item.part_name}</p>
                        <p className="text-[11px] text-gray-500">
                          SKU: <span className="font-mono">{item.sku}</span> • Threshold:{' '}
                          {item.min_threshold} {item.unit}
                        </p>
                        <p className="text-[11px] font-bold text-red-600 mt-0.5">
                          In stock: {item.quantity} {item.unit}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/inventory')}
                        className="text-xs h-7 px-2.5 border-red-200 text-red-700 hover:bg-red-100"
                      >
                        Order More
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <Button
                variant="outline"
                onClick={() => navigate('/inventory')}
                className="w-full mt-4 text-xs font-semibold text-gray-700 hover:bg-gray-50 border-gray-200"
              >
                Go to Inventory Management →
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
