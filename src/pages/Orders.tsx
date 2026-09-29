import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Calendar,
  Layers,
  CheckCircle2,
} from 'lucide-react'
import { useRealtime } from '@/hooks/use-realtime'
import { assemblyOrdersService, workstationsService } from '@/services/assembly'
import {
  orderPrioritiesService,
  productionStagesService,
  type OrderPriorityRecord,
  type ProductionStageRecord,
} from '@/services/settings'
import type {
  AssemblyOrder,
  OrderStatus,
  OrderPriority,
  AssemblyStage,
  Workstation,
} from '@/types/assembly'
import { STAGE_CONFIG, STAGES_ORDERED } from '@/types/assembly'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'

const PAGE_SIZE = 8

export default function OrdersList() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [loading, setLoading] = useState(true)

  // Filter States
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [stageFilter, setStageFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [livePriorities, setLivePriorities] = useState<OrderPriorityRecord[]>([])
  const [liveStages, setLiveStages] = useState<ProductionStageRecord[]>([])

  const fetchOrders = async () => {
    try {
      const data = await assemblyOrdersService.getAll()
      setOrders(data)
    } catch (err) {
      console.error('Failed to fetch orders:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
    orderPrioritiesService
      .getAll()
      .then((data) => setLivePriorities(data))
      .catch((e) => console.warn(e))
    productionStagesService
      .getAll()
      .then((data) => setLiveStages(data))
      .catch((e) => console.warn(e))
  }, [])

  useRealtime<AssemblyOrder>('assembly_orders', () => {
    fetchOrders()
  })

  // Filtering
  const filteredOrders = orders.filter((order) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q || order.order_id.toLowerCase().includes(q) || order.bike_model.toLowerCase().includes(q)

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter
    const matchesStage = stageFilter === 'all' || order.stage === stageFilter

    return matchesSearch && matchesStatus && matchesPriority && matchesStage
  })

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [search, statusFilter, priorityFilter, stageFilter])

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE) || 1
  const paginatedOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setPriorityFilter('all')
    setStageFilter('all')
  }

  const hasActiveFilters =
    search !== '' || statusFilter !== 'all' || priorityFilter !== 'all' || stageFilter !== 'all'

  // Helpers
  const getPriorityBadge = (priority: OrderPriority) => {
    switch (priority) {
      case 'high':
        return (
          <Badge className="bg-black text-white border-black font-mono font-bold hover:bg-neutral-800 text-[11px]">
            High
          </Badge>
        )
      case 'medium':
        return (
          <Badge className="bg-neutral-200 text-neutral-900 border-neutral-400 font-mono font-bold hover:bg-neutral-200 text-[11px]">
            Medium
          </Badge>
        )
      case 'low':
      default:
        return (
          <Badge className="bg-neutral-100 text-neutral-700 border-neutral-300 font-mono font-medium hover:bg-neutral-100 text-[11px]">
            Low
          </Badge>
        )
    }
  }

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'delivered':
        return (
          <span className="inline-flex items-center text-[11px] font-mono font-bold text-white bg-black border border-black px-2 py-0.5 rounded-full">
            Delivered
          </span>
        )
      case 'completed':
        return (
          <span className="inline-flex items-center text-[11px] font-mono font-bold text-white bg-black border border-black px-2 py-0.5 rounded-full">
            Completed
          </span>
        )
      case 'in_progress':
        return (
          <span className="inline-flex items-center text-[11px] font-mono font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2 py-0.5 rounded-full">
            In Progress
          </span>
        )
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center text-[11px] font-mono font-semibold text-neutral-600 bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded-full">
            Pending
          </span>
        )
    }
  }

  const getProgressPct = (stage: AssemblyStage, status: OrderStatus) => {
    if (status === 'completed' || status === 'delivered') return 100
    const step = STAGE_CONFIG[stage]?.stepNumber || 1
    return Math.round(((step - 0.5) / 5) * 100)
  }

  return (
    <div className="space-y-6">
      {/* Top Header with Scandinavian Clean Aesthetics */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 font-mono">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-neutral-100 text-neutral-800 border border-neutral-300 mb-1 font-mono uppercase">
            Shop Floor Production
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-mono">
            Assembly Orders
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5 font-mono">
            Track, assign, and advance e-bike orders through the 5-stage manufacturing pipeline
          </p>
        </div>{' '}
        <Button
          onClick={() => navigate('/orders/new')}
          className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-sm shadow-sm transition-all transform active:scale-95"
        >
          <Plus className="w-4 h-4 mr-2" />+ New Order
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-300 shadow-xs space-y-3 font-mono">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <Input
              type="text"
              placeholder="Search ID, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black"
            />
          </div>

          {/* Status filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 text-xs bg-neutral-100 border-neutral-300 focus:ring-1 focus:ring-black">
              <SelectValue placeholder="Filter by Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
            </SelectContent>
          </Select>

          {/* Priority filter */}
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="h-9 text-xs bg-neutral-100 border-neutral-300 focus:ring-1 focus:ring-black">
              <SelectValue placeholder="Filter by Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {livePriorities.length > 0 ? (
                livePriorities
                  .filter((p) => p.is_active !== false)
                  .map((p) => (
                    <SelectItem key={p.id} value={p.key}>
                      {p.name}
                    </SelectItem>
                  ))
              ) : (
                <>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>

          {/* Stage filter */}
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="h-9 text-xs bg-neutral-100 border-neutral-300 focus:ring-1 focus:ring-black">
              <SelectValue placeholder="Filter by Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {liveStages.length > 0
                ? liveStages
                    .filter((s) => s.is_active !== false)
                    .sort((a, b) => a.step_number - b.step_number)
                    .map((s) => (
                      <SelectItem key={s.id} value={s.key}>
                        {s.step_number}. {s.name}
                      </SelectItem>
                    ))
                : STAGES_ORDERED.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STAGE_CONFIG[s].label}
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
        </div>

        {/* Clear Filters indicator */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-medium">
              Showing {filteredOrders.length} of {orders.length} orders
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-xs text-neutral-800 hover:text-black hover:bg-neutral-100 h-7 px-2 font-mono"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              Clear Filters
            </Button>
          </div>
        )}
      </div>

      {/* Orders Table (Desktop) */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50/80 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Order ID</th>
              <th className="py-3 px-4 font-semibold">Bike Model</th>
              <th className="py-3 px-4 font-semibold">Stage</th>
              <th className="py-3 px-4 font-semibold">Priority</th>
              <th className="py-3 px-4 font-semibold">Progress</th>
              <th className="py-3 px-4 font-semibold">Workstation</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs text-gray-500">
                  No assembly orders match your selected filters.
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => {
                const stageCfg = STAGE_CONFIG[order.stage]
                const progress = getProgressPct(order.stage, order.status)

                return (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="hover:bg-gray-50 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-bold text-black font-mono">{order.order_id}</td>
                    <td className="py-3.5 px-4 font-medium text-gray-900">
                      {order.bike_model}
                      <span className="text-gray-400 font-normal text-xs ml-1.5">
                        ×{order.quantity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${stageCfg?.bgLight || 'bg-gray-100 text-gray-700'}`}
                      >
                        {stageCfg?.label || order.stage}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">{getPriorityBadge(order.priority)}</td>
                    <td className="py-3.5 px-4 w-32">
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-gray-600">{progress}%</div>
                        <Progress value={progress} className="h-1.5 bg-gray-100" />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      {order.assigned_workstation?.split('—')[0]?.trim() || 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(order.status)}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Orders Cards (Mobile View) */}
      <div className="md:hidden space-y-3">
        {paginatedOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500 bg-white rounded-xl border border-gray-200">
            No assembly orders match your selected filters.
          </div>
        ) : (
          paginatedOrders.map((order) => {
            const stageCfg = STAGE_CONFIG[order.stage]
            const progress = getProgressPct(order.stage, order.status)

            return (
              <Card
                key={order.id}
                onClick={() => navigate(`/orders/${order.id}`)}
                className="border-gray-200 shadow-xs cursor-pointer active:bg-gray-50"
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-black font-mono">{order.order_id}</span>
                    <div className="flex items-center gap-2">
                      {getPriorityBadge(order.priority)}
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{order.bike_model}</h3>
                    <p className="text-xs text-gray-500">Quantity: {order.quantity} units</p>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">{stageCfg?.label}</span>
                      <span className="font-semibold text-gray-700">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                  </div>

                  <div className="text-[11px] text-gray-400 pt-1 border-t border-gray-100 flex items-center justify-between">
                    <span>{order.assigned_workstation || 'No station assigned'}</span>
                    <span>Tap to view details →</span>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between px-2 py-3 bg-white rounded-xl border border-gray-200 shadow-xs">
        <span className="text-xs text-gray-500">
          Page <span className="font-semibold text-gray-900">{page}</span> of{' '}
          <span className="font-semibold text-gray-900">{totalPages}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-8 px-2.5 text-xs border-gray-200"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-8 px-2.5 text-xs border-gray-200"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  )
}
