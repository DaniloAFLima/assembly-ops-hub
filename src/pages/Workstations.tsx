import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  User,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Boxes,
  ClipboardList,
  RotateCw,
  LayoutGrid,
  Edit2,
  Check,
} from 'lucide-react'
import { useRealtime } from '@/hooks/use-realtime'
import { useIsMobile } from '@/hooks/use-mobile'
import { useAuth } from '@/context/AuthContext'
import {
  workstationsService,
  assemblyOrdersService,
  inventoryPartsService,
  defectsService,
} from '@/services/assembly'
import type {
  Workstation,
  StationStatus,
  StationType,
  AssemblyOrder,
  InventoryPart,
  DefectRecord,
} from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { FactoryFloorMap } from '@/components/FactoryFloorMap'
import { StationMonitoringPanel } from '@/components/StationMonitoringPanel'

type ViewMode = 'map' | 'cards'

export default function Workstations() {
  const navigate = useNavigate()
  const { isLeadOrAbove } = useAuth()
  const { toast } = useToast()
  const isMobile = useIsMobile()

  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [_loading, setLoading] = useState(true)

  // View mode: Map (default) vs Cards
  const [viewMode, setViewMode] = useState<ViewMode>('map')

  // Selected station on map / panel
  const [selectedStation, setSelectedStation] = useState<Workstation | null>(null)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  // Add station modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [newStationName, setNewStationName] = useState('')
  const [newStationType, setNewStationType] = useState<StationType>('frame_assembly')
  const [newOperator, setNewOperator] = useState('')
  const [newStatus, setNewStatus] = useState<StationStatus>('operational')

  // Edit station modal
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingStation, setEditingStation] = useState<Workstation | null>(null)
  const [editStationName, setEditStationName] = useState('')
  const [editStationOperator, setEditStationOperator] = useState('')
  const [editStationStatus, setEditStationStatus] = useState<StationStatus>('operational')
  const [isUpdatingStation, setIsUpdatingStation] = useState(false)

  // Station Detail Modal (used in Card mode)
  const [cardDetailModalOpen, setCardDetailModalOpen] = useState(false)
  const [cardActiveStation, setCardActiveStation] = useState<Workstation | null>(null)

  const loadData = async () => {
    try {
      const [ws, ord, prt, df] = await Promise.all([
        workstationsService.getAll(),
        assemblyOrdersService.getAll(),
        inventoryPartsService.getAll(),
        defectsService.getAll().catch(() => [] as DefectRecord[]),
      ])
      setWorkstations(ws)
      setOrders(ord)
      setParts(prt)
      setDefects(df)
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

  useRealtime<DefectRecord>('defects', () => {
    defectsService
      .getAll()
      .then(setDefects)
      .catch(() => {})
  })

  const handleCreateStation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStationName.trim()) return

    try {
      const created = await workstationsService.create({
        name: newStationName.trim(),
        station_type: newStationType,
        operator_name: newOperator.trim() || undefined,
        status: newStatus,
      })
      toast({
        title: 'Station Created Successfully',
        description: `${newStationName} was registered on the assembly floor.`,
      })
      setAddModalOpen(false)
      setNewStationName('')
      setNewOperator('')
      setSelectedStation(created)
      loadData()
    } catch (_err) {
      toast({
        title: 'Error',
        description: 'Failed to create workstation. Please check that the name is unique.',
        variant: 'destructive',
      })
    }
  }

  const openEditStationModal = (station: Workstation, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    setEditingStation(station)
    setEditStationName(station.name)
    setEditStationOperator(station.operator_name || '')
    setEditStationStatus(station.status)
    setEditModalOpen(true)
  }

  const handleUpdateStation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStation || !editStationName.trim()) return

    setIsUpdatingStation(true)
    try {
      const updated = await workstationsService.updateStationAndSyncOrders(
        editingStation.id,
        editingStation.name,
        {
          name: editStationName.trim(),
          operator_name: editStationOperator.trim() || undefined,
          status: editStationStatus,
        },
      )

      toast({
        title: 'Station Updated',
        description: `Station "${updated.name}" updated and linked orders preserved.`,
      })

      setEditModalOpen(false)
      if (selectedStation?.id === updated.id) {
        setSelectedStation(updated)
      }
      if (cardActiveStation?.id === updated.id) {
        setCardActiveStation(updated)
      }
      await loadData()
    } catch (_err) {
      toast({
        title: 'Error updating station',
        description: 'Failed to update workstation. Please ensure the name is unique.',
        variant: 'destructive',
      })
    } finally {
      setIsUpdatingStation(false)
    }
  }

  const handleSelectStationOnMap = (station: Workstation) => {
    setSelectedStation(station)
    if (isMobile) {
      setMobileDrawerOpen(true)
    }
  }

  const getStatusBadge = (status: StationStatus) => {
    switch (status) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-black border border-black px-2 py-0.5 rounded-full font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Operational
          </span>
        )
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2 py-0.5 rounded-full font-mono">
            <AlertTriangle className="w-3 h-3 text-neutral-700" />
            Maintenance
          </span>
        )
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-600 bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded-full font-mono">
            <XCircle className="w-3 h-3 text-neutral-500" />
            Offline
          </span>
        )
    }
  }

  const openCardStationDetail = (station: Workstation) => {
    setCardActiveStation(station)
    setSelectedStation(station)
    setCardDetailModalOpen(true)
  }

  // Orders for the cards modal
  const modalStationOrders = cardActiveStation
    ? orders.filter(
        (o) =>
          o.assigned_workstation?.toLowerCase().includes(cardActiveStation.name.toLowerCase()) ||
          o.stage === cardActiveStation.station_type,
      )
    : []

  const modalStationParts = cardActiveStation
    ? parts.filter(
        (p) =>
          p.station_location?.toLowerCase().includes(cardActiveStation.name.toLowerCase()) ||
          (cardActiveStation.station_type === 'frame_assembly' && p.category === 'frame') ||
          (cardActiveStation.station_type === 'electrical_wiring' &&
            (p.category === 'battery' || p.category === 'motor' || p.category === 'electronics')),
      )
    : []

  // Factory quick metrics
  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'delivered',
  ).length
  const operationalCount = workstations.filter((w) => w.status === 'operational').length
  const totalStations = workstations.length
  const openDefectsCount = defects.filter(
    (d) => d.status === 'open' || d.status === 'in_review',
  ).length

  return (
    <div className="space-y-6">
      {/* Header with Title, Quick Metrics, View Toggle and Add Station Button */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Workstations</h1>
            <Badge variant="secondary" className="font-mono text-xs">
              {workstations.length} active stations
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Assembly floor blueprint, Standard and Loader line balancing, and real-time monitoring
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Toggle Factory Gear View vs Card View */}
          <div className="inline-flex items-center rounded-lg border border-neutral-300 bg-neutral-100 p-1 shadow-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'map'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Factory Gear View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'cards'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Card View</span>
            </button>
          </div>

          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-sm shadow-xs"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Station
          </Button>
        </div>
      </div>

      {/* Consolidated Factory KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 font-mono">
        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Operational Stations
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">
              {operationalCount} / {totalStations}
            </span>
            <span className="text-xs text-neutral-600 font-medium">floor readiness</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Orders in Production
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-black font-mono">{activeOrdersCount}</span>
            <span className="text-xs text-neutral-500">in line</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Integrated Lines
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">2</span>
            <span className="text-xs text-neutral-600 font-medium">Standard + Loader</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Quality Alerts
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">{openDefectsCount}</span>
            <span className="text-xs text-neutral-600 font-medium">active issues</span>
          </div>
        </div>
      </div>

      {/* Main Content according to viewMode */}
      {viewMode === 'map' ? (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Interactive factory blueprint map: 100% width when no station selected */}
            <div className="flex-1 w-full min-w-0">
              <FactoryFloorMap
                workstations={workstations}
                orders={orders}
                selectedStationId={selectedStation?.id || null}
                onSelectStation={handleSelectStationOnMap}
              />
            </div>

            {/* Side monitoring panel (desktop) - rendered only when a station is selected */}
            {selectedStation && (
              <div className="hidden lg:block shrink-0">
                <StationMonitoringPanel
                  station={selectedStation}
                  orders={orders}
                  parts={parts}
                  defects={defects}
                  onClose={() => setSelectedStation(null)}
                  onEditStation={
                    isLeadOrAbove ? () => openEditStationModal(selectedStation) : undefined
                  }
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Alternative Classic Card View */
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
                onClick={() => openCardStationDetail(ws)}
                className="border-neutral-300 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer flex flex-col justify-between group bg-white font-mono relative"
              >
                <CardHeader className="pb-3 border-b border-neutral-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <CardTitle className="text-base font-bold text-neutral-900 group-hover:text-black transition font-sans truncate">
                          {ws.name}
                        </CardTitle>
                        {isLeadOrAbove && (
                          <button
                            type="button"
                            onClick={(e) => openEditStationModal(ws, e)}
                            className="p-1 text-neutral-400 hover:text-black hover:bg-neutral-100 rounded-sm transition shrink-0"
                            title="Edit station"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border mt-1.5 ${
                          typeConfig?.bgLight ||
                          'bg-neutral-100 text-neutral-800 border-neutral-300'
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
                    <div className="flex items-center gap-2 text-xs text-neutral-600">
                      <User className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>
                        Operator:{' '}
                        <strong className="text-neutral-900 font-sans">
                          {ws.operator_name || 'Unassigned'}
                        </strong>
                      </span>
                    </div>

                    {/* Active Load */}
                    <div className="flex items-center gap-2 text-xs text-neutral-600">
                      <ClipboardList className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>
                        Active Load:{' '}
                        <strong className="text-black font-bold">
                          {assignedCount} {assignedCount === 1 ? 'order' : 'orders'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-xs text-black font-bold group-hover:translate-x-0.5 transition-transform">
                    <span>View assigned orders and parts</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Monitoring Modal/Drawer on Mobile */}
      <Dialog open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <DialogContent className="p-0 sm:max-w-lg border-none bg-transparent shadow-none max-h-[90vh]">
          {selectedStation && (
            <StationMonitoringPanel
              station={selectedStation}
              orders={orders}
              parts={parts}
              defects={defects}
              onClose={() => setMobileDrawerOpen(false)}
              isMobileModal={true}
              onEditStation={
                isLeadOrAbove ? () => openEditStationModal(selectedStation) : undefined
              }
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Legacy Station Detail Modal (Cards Mode) */}
      <Dialog open={cardDetailModalOpen} onOpenChange={setCardDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {cardActiveStation && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between pr-4">
                  <DialogTitle className="text-lg font-bold text-gray-900">
                    {cardActiveStation.name}
                  </DialogTitle>
                  {getStatusBadge(cardActiveStation.status)}
                </div>
                <DialogDescription className="text-xs text-gray-500">
                  Lead Operator: <strong>{cardActiveStation.operator_name || 'Unassigned'}</strong>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-3">
                {/* Orders in this station */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 mb-2 flex items-center gap-1.5 font-mono">
                    <ClipboardList className="w-4 h-4 text-black" />
                    Active Orders & Queue ({modalStationOrders.length})
                  </h4>
                  {modalStationOrders.length === 0 ? (
                    <div className="p-4 bg-neutral-100 rounded-lg text-center text-xs text-neutral-500 border border-neutral-300 font-mono">
                      No orders currently assigned to this station.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 border border-neutral-300 rounded-lg overflow-hidden font-mono">
                      {modalStationOrders.map((o) => (
                        <div
                          key={o.id}
                          onClick={() => {
                            setCardDetailModalOpen(false)
                            navigate(`/orders/${o.id}`)
                          }}
                          className="p-3 hover:bg-neutral-100 cursor-pointer flex items-center justify-between text-xs transition"
                        >
                          <div>
                            <span className="font-bold text-black mr-2">#{o.order_id}</span>
                            <span className="font-semibold text-neutral-900 font-sans">
                              {o.bike_model}
                            </span>
                            <span className="text-neutral-500 ml-2 font-mono">
                              ×{o.quantity} units
                            </span>
                          </div>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono">
                            {o.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Parts stocked in this station */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800 mb-2 flex items-center gap-1.5 font-mono">
                    <Boxes className="w-4 h-4 text-black" />
                    Allocated Parts & Components ({modalStationParts.length})
                  </h4>
                  {modalStationParts.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center text-xs text-gray-500 border border-gray-200">
                      No components registered in this location.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                      {modalStationParts.map((p) => (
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
                              className={`font-bold font-mono ${
                                p.quantity <= p.min_threshold
                                  ? 'text-black underline'
                                  : 'text-neutral-800'
                              }`}
                            >
                              {p.quantity} {p.unit}
                            </span>
                            <p className="text-[10px] text-gray-400 font-mono">
                              Min: {p.min_threshold}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
                {isLeadOrAbove ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCardDetailModalOpen(false)
                      openEditStationModal(cardActiveStation)
                    }}
                    className="text-xs font-mono"
                  >
                    <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                    Edit Station
                  </Button>
                ) : (
                  <div />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCardDetailModalOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Station Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleUpdateStation}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-gray-900">
                Edit Workstation
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Update workstation name, operator, or status. Linked orders will stay preserved.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit_ws_name" className="text-xs font-semibold text-gray-700">
                  Station Name *
                </Label>
                <Input
                  id="edit_ws_name"
                  required
                  placeholder="e.g. Station 02 — Frame Assembly"
                  value={editStationName}
                  onChange={(e) => setEditStationName(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_ws_operator" className="text-xs font-semibold text-gray-700">
                  Assigned Lead Operator
                </Label>
                <Input
                  id="edit_ws_operator"
                  placeholder="e.g. Elena Rostova"
                  value={editStationOperator}
                  onChange={(e) => setEditStationOperator(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Operational Status</Label>
                <Select
                  value={editStationStatus}
                  onValueChange={(v) => setEditStationStatus(v as StationStatus)}
                >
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
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditModalOpen(false)}
                className="text-xs"
                disabled={isUpdatingStation}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isUpdatingStation || !editStationName.trim()}
                className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
              >
                {isUpdatingStation ? 'Saving Changes...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Station Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateStation}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-gray-900">
                Add Workstation
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Register a new production station on the assembly floor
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
                  Station Specialization *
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
                  placeholder="e.g. Carlos Silva"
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
                className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
              >
                Register Station
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
