import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Cpu,
  Plus,
  User,
  Activity,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Boxes,
  ClipboardList,
} from 'lucide-react'
import { useRealtime } from '@/hooks/use-realtime'
import {
  workstationsService,
  assemblyOrdersService,
  inventoryPartsService,
} from '@/services/assembly'
import type {
  Workstation,
  StationStatus,
  StationType,
  AssemblyOrder,
  InventoryPart,
} from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'

export default function Workstations() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [loading, setLoading] = useState(true)

  // Add station modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [newStationName, setNewStationName] = useState('')
  const [newStationType, setNewStationType] = useState<StationType>('frame_assembly')
  const [newOperator, setNewOperator] = useState('')
  const [newStatus, setNewStatus] = useState<StationStatus>('operational')
  const [newCapacity, setNewCapacity] = useState(50)

  // Station Detail Modal (orders & inventory assigned to this station)
  const [activeStation, setActiveStation] = useState<Workstation | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  const loadData = async () => {
    try {
      const [ws, ord, prt] = await Promise.all([
        workstationsService.getAll(),
        assemblyOrdersService.getAll(),
        inventoryPartsService.getAll(),
      ])
      setWorkstations(ws)
      setOrders(ord)
      setParts(prt)
    } catch (err) {
      console.error('Failed to load workstations:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime<Workstation>('workstations', () => {
    loadData()
  })

  useRealtime<AssemblyOrder>('assembly_orders', () => {
    assemblyOrdersService.getAll().then(setOrders)
  })

  const handleCreateStation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStationName.trim()) return

    try {
      await workstationsService.create({
        name: newStationName.trim(),
        station_type: newStationType,
        operator_name: newOperator.trim() || undefined,
        status: newStatus,
        capacity_percentage: Number(newCapacity),
      })
      toast({
        title: 'Workstation created',
        description: `${newStationName} is now registered on the factory floor.`,
      })
      setAddModalOpen(false)
      setNewStationName('')
      setNewOperator('')
      loadData()
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to create workstation. Verify name is unique.',
        variant: 'destructive',
      })
    }
  }

  const getStatusBadge = (status: StationStatus) => {
    switch (status) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Operational
          </span>
        )
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            Maintenance
          </span>
        )
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full">
            <XCircle className="w-3 h-3 text-rose-600" />
            Offline
          </span>
        )
    }
  }

  const openStationDetail = (station: Workstation) => {
    setActiveStation(station)
    setDetailModalOpen(true)
  }

  // Matching orders for active modal
  const stationOrders = activeStation
    ? orders.filter(
        (o) =>
          o.assigned_workstation?.toLowerCase().includes(activeStation.name.toLowerCase()) ||
          o.stage === activeStation.station_type,
      )
    : []

  // Matching parts stored at this station
  const stationParts = activeStation
    ? parts.filter(
        (p) =>
          p.station_location?.toLowerCase().includes(activeStation.name.toLowerCase()) ||
          (activeStation.station_type === 'frame_assembly' && p.category === 'frame') ||
          (activeStation.station_type === 'electrical_wiring' &&
            (p.category === 'battery' || p.category === 'motor' || p.category === 'electronics')),
      )
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Workstations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage assembly stations, operator workloads, and facility throughput
          </p>
        </div>
        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm shadow-xs"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Workstation
        </Button>
      </div>

      {/* Grid of Workstation Cards (3 per row on desktop, 2 on tablet, 1 on mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workstations.map((ws) => {
          const typeConfig = STAGE_CONFIG[ws.station_type]
          const assignedCount = orders.filter(
            (o) =>
              (o.assigned_workstation?.toLowerCase().includes(ws.name.toLowerCase()) ||
                o.stage === ws.station_type) &&
              o.status !== 'completed' &&
              o.status !== 'delivered',
          ).length

          return (
            <Card
              key={ws.id}
              onClick={() => openStationDetail(ws)}
              className="border-gray-200 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer flex flex-col justify-between group bg-white"
            >
              <CardHeader className="pb-3 border-b border-gray-100">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-bold text-gray-900 group-hover:text-emerald-700 transition">
                      {ws.name}
                    </CardTitle>
                    <span
                      className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border mt-1.5 ${
                        typeConfig?.bgLight || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {typeConfig?.label || ws.station_type}
                    </span>
                  </div>
                  <div>{getStatusBadge(ws.status)}</div>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  {/* Operator */}
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <User className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      Operator:{' '}
                      <strong className="text-gray-800">{ws.operator_name || 'Unassigned'}</strong>
                    </span>
                  </div>

                  {/* Workload */}
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <ClipboardList className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      Active Workload:{' '}
                      <strong className="text-gray-800 font-bold">{assignedCount} orders</strong>
                    </span>
                  </div>

                  {/* Capacity utilization progress bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 font-medium">Capacity Utilization</span>
                      <span className="font-bold text-gray-900">{ws.capacity_percentage}%</span>
                    </div>
                    <Progress
                      value={ws.capacity_percentage}
                      className={`h-2 ${
                        ws.capacity_percentage > 80
                          ? '[&>div]:bg-red-500'
                          : ws.capacity_percentage > 50
                            ? '[&>div]:bg-amber-500'
                            : '[&>div]:bg-[#16A34A]'
                      }`}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-emerald-700 font-semibold group-hover:translate-x-0.5 transition-transform">
                  <span>View assigned orders & parts</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Station Detail Modal */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {activeStation && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between pr-4">
                  <DialogTitle className="text-lg font-bold text-gray-900">
                    {activeStation.name}
                  </DialogTitle>
                  {getStatusBadge(activeStation.status)}
                </div>
                <DialogDescription className="text-xs text-gray-500">
                  Lead Operator: <strong>{activeStation.operator_name || 'Unassigned'}</strong> •
                  Utilization: {activeStation.capacity_percentage}%
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-3">
                {/* Orders at this station */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2 flex items-center gap-1.5">
                    <ClipboardList className="w-4 h-4 text-emerald-600" />
                    Orders Queued or In Assembly ({stationOrders.length})
                  </h4>
                  {stationOrders.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center text-xs text-gray-500 border border-gray-200">
                      No orders currently assigned to this station.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
                      {stationOrders.map((o) => (
                        <div
                          key={o.id}
                          onClick={() => {
                            setDetailModalOpen(false)
                            navigate(`/orders/${o.id}`)
                          }}
                          className="p-3 hover:bg-emerald-50/50 cursor-pointer flex items-center justify-between text-xs transition"
                        >
                          <div>
                            <span className="font-bold text-emerald-700 mr-2">#{o.order_id}</span>
                            <span className="font-semibold text-gray-800">{o.bike_model}</span>
                            <span className="text-gray-400 ml-2">×{o.quantity} units</span>
                          </div>
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {o.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stored Parts at this station */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2 flex items-center gap-1.5">
                    <Boxes className="w-4 h-4 text-purple-600" />
                    Parts Allocated / Stored at this Station ({stationParts.length})
                  </h4>
                  {stationParts.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center text-xs text-gray-500 border border-gray-200">
                      No inventory parts registered at this location.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                      {stationParts.map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 flex items-center justify-between text-xs bg-white"
                        >
                          <div>
                            <p className="font-semibold text-gray-800">{p.part_name}</p>
                            <p className="text-[11px] text-gray-400 font-mono">SKU: {p.sku}</p>
                          </div>
                          <div className="text-right">
                            <span
                              className={`font-bold ${
                                p.quantity <= p.min_threshold ? 'text-red-600' : 'text-gray-800'
                              }`}
                            >
                              {p.quantity} {p.unit}
                            </span>
                            <p className="text-[10px] text-gray-400">Min: {p.min_threshold}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDetailModalOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Workstation Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateStation}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-gray-900">
                Add Assembly Workstation
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Register a new production node on the assembly floor
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="ws_name" className="text-xs font-semibold text-gray-700">
                  Station Name *
                </Label>
                <Input
                  id="ws_name"
                  required
                  placeholder="e.g. Station 06 — Battery Testing"
                  value={newStationName}
                  onChange={(e) => setNewStationName(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  Assembly Specialization *
                </Label>
                <Select
                  value={newStationType}
                  onValueChange={(v) => setNewStationType(v as StationType)}
                >
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="parts_receiving">1. Parts Receiving</SelectItem>
                    <SelectItem value="frame_assembly">2. Frame Assembly</SelectItem>
                    <SelectItem value="electrical_wiring">3. Electrical Wiring</SelectItem>
                    <SelectItem value="quality_control">4. Quality Control</SelectItem>
                    <SelectItem value="final_packaging">5. Final Packaging</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ws_operator" className="text-xs font-semibold text-gray-700">
                  Assigned Lead Operator
                </Label>
                <Input
                  id="ws_operator"
                  placeholder="e.g. David King"
                  value={newOperator}
                  onChange={(e) => setNewOperator(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Operational Status</Label>
                <Select value={newStatus} onValueChange={(v) => setNewStatus(v as StationStatus)}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operational">Operational</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label htmlFor="ws_cap" className="text-xs font-semibold text-gray-700">
                    Initial Capacity Utilization (%)
                  </Label>
                  <span className="font-bold text-gray-800">{newCapacity}%</span>
                </div>
                <Input
                  id="ws_cap"
                  type="range"
                  min={0}
                  max={100}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                  className="h-6"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="text-xs bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold"
              >
                Register Workstation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
