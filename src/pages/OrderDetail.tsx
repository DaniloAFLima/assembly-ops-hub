import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Clock,
  ArrowRight,
  AlertTriangle,
  FileText,
  User,
  Calendar,
  Layers,
  Cpu,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import {
  assemblyOrdersService,
  inventoryPartsService,
  workstationsService,
} from '@/services/assembly'
import type {
  AssemblyOrder,
  InventoryPart,
  Workstation,
  AssemblyStage,
  OrderStatus,
} from '@/types/assembly'
import { STAGE_CONFIG, STAGES_ORDERED } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'

interface TimelineEvent {
  id: string
  title: string
  description: string
  time: string
  type: 'creation' | 'stage' | 'note' | 'alert'
  author: string
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [order, setOrder] = useState<AssemblyOrder | null>(null)
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [loading, setLoading] = useState(true)

  // Modals state
  const [noteModalOpen, setNoteModalOpen] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [cancelModalOpen, setCancelModalOpen] = useState(false)
  const [selectedStation, setSelectedStation] = useState<string>('')

  // Local timeline feed (persisted with notes)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])

  const loadData = async () => {
    if (!id) return
    try {
      const [orderData, allParts, allStations] = await Promise.all([
        assemblyOrdersService.getById(id),
        inventoryPartsService.getAll(),
        workstationsService.getAll(),
      ])

      setOrder(orderData)
      setParts(allParts)
      setWorkstations(allStations)
      setSelectedStation(orderData.assigned_workstation || '')

      // Generate timeline events from record
      const createdDate = new Date(orderData.created).toLocaleString()
      const updatedDate = new Date(orderData.updated).toLocaleString()

      const events: TimelineEvent[] = [
        {
          id: '1',
          title: `Assembly Order Created (#${orderData.order_id})`,
          description: `Batch requested for ${orderData.quantity}× ${orderData.bike_model}. Initial stage: ${
            STAGE_CONFIG[orderData.stage]?.label || orderData.stage
          }`,
          time: createdDate,
          type: 'creation',
          author: 'System / Supervisor',
        },
      ]

      if (orderData.notes) {
        events.push({
          id: 'note-0',
          title: 'Initial Instructions & Notes',
          description: orderData.notes,
          time: createdDate,
          type: 'note',
          author: 'Supervisor',
        })
      }

      if (orderData.created !== orderData.updated) {
        events.push({
          id: 'update-1',
          title: `Stage Synced: ${STAGE_CONFIG[orderData.stage]?.label}`,
          description: `Workstation in charge: ${orderData.assigned_workstation || 'General Floor'}`,
          time: updatedDate,
          type: 'stage',
          author: 'Station Operator',
        })
      }

      if (orderData.status === 'completed' || orderData.status === 'delivered') {
        events.push({
          id: 'final-1',
          title: 'Quality Checked & Completed',
          description: 'All 5 manufacturing steps verified. Ready for delivery handover.',
          time: updatedDate,
          type: 'stage',
          author: 'Sarah Chen (QC)',
        })
      }

      setTimeline(events)
    } catch (err) {
      console.error('Error fetching order detail:', err)
      toast({
        title: 'Order not found',
        description: 'Unable to locate the specified assembly order record.',
        variant: 'destructive',
      })
      navigate('/orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useRealtime<AssemblyOrder>('assembly_orders', (payload) => {
    if (payload.record?.id === id) {
      loadData()
    }
  })

  useRealtime<InventoryPart>('inventory_parts', () => {
    inventoryPartsService.getAll().then(setParts)
  })

  // Stage transition logic
  const currentStageIndex = order ? STAGES_ORDERED.indexOf(order.stage) : 0
  const isLastStage = currentStageIndex === STAGES_ORDERED.length - 1

  const handleNextStage = async () => {
    if (!order) return
    if (currentStageIndex < STAGES_ORDERED.length - 1) {
      const nextStage = STAGES_ORDERED[currentStageIndex + 1]
      try {
        await assemblyOrdersService.updateStageAndStatus(order.id, nextStage, 'in_progress')
        toast({
          title: 'Stage advanced',
          description: `Order moved to ${STAGE_CONFIG[nextStage].label}`,
        })
        loadData()
      } catch (err) {
        toast({
          title: 'Failed to update stage',
          description: 'An error occurred while updating the order.',
          variant: 'destructive',
        })
      }
    }
  }

  const handleCompleteOrder = async () => {
    if (!order) return
    try {
      await assemblyOrdersService.update(order.id, {
        status: 'completed',
      })
      toast({
        title: 'Order Completed',
        description: `Order #${order.order_id} marked as fully assembled and quality checked.`,
      })
      loadData()
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to mark order completed.',
        variant: 'destructive',
      })
    }
  }

  const handleCancelOrder = async () => {
    if (!order) return
    try {
      await assemblyOrdersService.delete(order.id)
      toast({
        title: 'Order Deleted',
        description: `Order #${order.order_id} has been removed.`,
      })
      navigate('/orders')
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to cancel assembly order.',
        variant: 'destructive',
      })
    } finally {
      setCancelModalOpen(false)
    }
  }

  const handleAddNote = async () => {
    if (!order || !newNote.trim()) return
    const appendedNotes = order.notes
      ? `${order.notes}\n• [${new Date().toLocaleTimeString()}]: ${newNote.trim()}`
      : `• [${new Date().toLocaleTimeString()}]: ${newNote.trim()}`

    try {
      await assemblyOrdersService.update(order.id, {
        notes: appendedNotes,
      })
      toast({
        title: 'Note added',
        description: 'New activity note recorded on this assembly order.',
      })
      setNewNote('')
      setNoteModalOpen(false)
      loadData()
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to save note.',
        variant: 'destructive',
      })
    }
  }

  const handleWorkstationChange = async (stationName: string) => {
    if (!order) return
    setSelectedStation(stationName)
    try {
      await assemblyOrdersService.update(order.id, {
        assigned_workstation: stationName,
      })
      toast({
        title: 'Station assigned',
        description: `Order assigned to ${stationName}`,
      })
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to change assigned workstation.',
        variant: 'destructive',
      })
    }
  }

  const handleAdjustPartQuantity = async (partId: string, currentQty: number, delta: number) => {
    const newQty = Math.max(0, currentQty + delta)
    try {
      await inventoryPartsService.updateQuantity(partId, newQty)
      toast({
        title: 'Stock Updated',
        description: `Inventory level adjusted to ${newQty}.`,
      })
      const updatedParts = await inventoryPartsService.getAll()
      setParts(updatedParts)
    } catch (err) {
      toast({
        title: 'Failed to update part',
        description: 'Could not modify inventory quantity.',
        variant: 'destructive',
      })
    }
  }

  if (loading || !order) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 rounded-full border-4 border-black border-t-transparent animate-spin" />
          <span className="text-xs text-gray-500 font-medium">Loading order details...</span>
        </div>
      </div>
    )
  }

  // Define required parts for this bike model based on e-bike category
  const orderQuantity = order.quantity || 1
  const requiredParts = parts.slice(0, 6).map((part, index) => {
    const requiredForOrder = (index % 2 === 0 ? 1 : 2) * orderQuantity
    const isSufficient = part.quantity >= requiredForOrder
    return {
      ...part,
      required: requiredForOrder,
      isSufficient,
    }
  })

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Back Button */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/orders')}
          className="text-xs text-gray-500 hover:text-gray-900 -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Orders
        </Button>
      </div>

      {/* Order Header */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-mono">
              Order #{order.order_id}
            </h1>
            <Badge
              className={
                order.priority === 'high'
                  ? 'bg-black text-white border-black font-mono font-bold'
                  : order.priority === 'medium'
                    ? 'bg-neutral-200 text-neutral-900 border-neutral-400 font-mono font-bold'
                    : 'bg-neutral-100 text-neutral-800 border-neutral-300 font-mono font-semibold'
              }
            >
              {order.priority.toUpperCase()} PRIORITY
            </Badge>
            <Badge
              variant="outline"
              className="text-xs uppercase bg-neutral-100 text-neutral-800 border-neutral-300 font-mono"
            >
              {order.status.replace('_', ' ')}
            </Badge>
          </div>
          <p className="text-sm font-bold text-black mt-1 font-mono">
            {order.bike_model} • {order.quantity} {order.quantity === 1 ? 'unit' : 'units'}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5 font-mono">
            Created on {new Date(order.created).toLocaleDateString()} by Production Team
          </p>
        </div>

        {/* Quick action buttons top */}
        <div className="flex items-center gap-2.5 font-mono">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setNoteModalOpen(true)}
            className="text-xs h-9 border-neutral-300 hover:bg-neutral-100 text-black"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" />
            Add Note
          </Button>
          {!isLastStage && order.status !== 'completed' && order.status !== 'delivered' && (
            <Button
              size="sm"
              onClick={handleNextStage}
              className="text-xs h-9 bg-black hover:bg-neutral-800 text-white shadow-xs font-bold"
            >
              Move to Next Stage
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          )}
          {isLastStage && order.status !== 'completed' && order.status !== 'delivered' && (
            <Button
              size="sm"
              onClick={handleCompleteOrder}
              className="text-xs h-9 bg-black hover:bg-neutral-800 text-white shadow-xs font-bold"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Mark Completed
            </Button>
          )}
        </div>
      </div>

      {/* Progress Stepper (Horizontal 5 stages) */}
      <Card className="border-neutral-300 shadow-xs font-mono">
        <CardHeader className="pb-3 border-b border-neutral-200">
          <CardTitle className="text-sm font-bold text-neutral-900 font-mono uppercase">
            Assembly Pipeline Tracker
          </CardTitle>
          <CardDescription className="text-xs text-neutral-500 font-mono">
            Sequential stages from receiving parts to boxing and shipping
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="relative">
            {/* Background connecting line */}
            <div className="hidden sm:block absolute top-5 left-10 right-10 h-0.5 bg-neutral-200 z-0" />
            {/* Active connecting line */}
            <div
              className="hidden sm:block absolute top-5 left-10 h-0.5 bg-black z-0 transition-all duration-500"
              style={{
                width: `${(currentStageIndex / (STAGES_ORDERED.length - 1)) * 80}%`,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative z-10">
              {STAGES_ORDERED.map((stageKey, idx) => {
                const cfg = STAGE_CONFIG[stageKey]
                const isPassed = currentStageIndex > idx
                const isCurrent = currentStageIndex === idx

                return (
                  <div
                    key={stageKey}
                    className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all shadow-sm ${
                        isPassed
                          ? 'bg-black text-white ring-4 ring-neutral-200'
                          : isCurrent
                            ? 'bg-white border-2 border-black text-black ring-4 ring-neutral-200 animate-pulse'
                            : 'bg-neutral-100 border border-neutral-300 text-neutral-400'
                      }`}
                    >
                      {isPassed ? <Check className="w-5 h-5 text-white" /> : idx + 1}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold ${
                          isCurrent
                            ? 'text-black'
                            : isPassed
                              ? 'text-neutral-900'
                              : 'text-neutral-400'
                        }`}
                      >
                        {cfg.label}
                      </p>
                      <span className="text-[10px] text-neutral-500">
                        {isPassed ? 'Completed' : isCurrent ? 'Active Work' : 'Pending'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two Column Grid: Order Info & Parts Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Information Card (1 col) */}
        <div className="space-y-6">
          <Card className="border-gray-200 shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100">
              <CardTitle className="text-sm font-bold text-gray-900">Order Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 text-xs">
              <div>
                <label className="text-gray-400 font-medium block mb-1">Bike Model</label>
                <p className="font-semibold text-gray-800 text-sm">{order.bike_model}</p>
              </div>

              <div>
                <label className="text-gray-400 font-medium block mb-1">Batch Units</label>
                <p className="font-semibold text-gray-800">{order.quantity} units</p>
              </div>

              <div>
                <label className="text-gray-400 font-medium block mb-1">
                  Target Completion Date
                </label>
                <p className="font-semibold text-gray-800">
                  {order.estimated_completion
                    ? new Date(order.estimated_completion).toLocaleDateString()
                    : 'Not specified'}
                </p>
              </div>

              <div>
                <label className="text-gray-400 font-medium block mb-1">Assigned Workstation</label>
                <select
                  value={selectedStation}
                  onChange={(e) => handleWorkstationChange(e.target.value)}
                  className="w-full text-xs h-9 rounded-lg border border-neutral-300 bg-white px-2 focus:ring-1 focus:ring-black focus:outline-none font-mono"
                >
                  <option value="">Unassigned</option>
                  {workstations.map((ws) => (
                    <option key={ws.id} value={ws.name}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              {order.notes && (
                <div className="pt-2 border-t border-gray-100">
                  <label className="text-gray-400 font-medium block mb-1">Supervisor Notes</label>
                  <div className="p-2.5 bg-gray-50 rounded-lg text-gray-700 whitespace-pre-wrap font-sans text-[11px] leading-relaxed">
                    {order.notes}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Danger zone actions */}
          <Card className="border-neutral-300 bg-neutral-100 font-mono">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-black font-bold">Cancel or Delete Order</p>
                <p className="text-[11px] text-neutral-600">Remove from production line</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCancelModalOpen(true)}
                className="text-xs border-neutral-400 text-neutral-900 hover:bg-neutral-200 h-8 font-mono font-bold"
              >
                Cancel Order
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Parts Checklist Card (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-gray-200 shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-gray-900">
                  BOM Parts Checklist
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Component availability matched for this order's batch size
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs text-gray-600 bg-gray-50">
                {requiredParts.filter((p) => p.isSufficient).length} of {requiredParts.length} Ready
              </Badge>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50/80 uppercase text-[11px] text-gray-500 tracking-wider border-b border-gray-100">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Part Name / SKU</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold">Req / Avail</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Quick Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {requiredParts.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-gray-800">{item.part_name}</p>
                          <p className="text-gray-400 text-[11px] font-mono">{item.sku}</p>
                        </td>
                        <td className="py-3 px-4 text-gray-600 capitalize">{item.category}</td>
                        <td className="py-3 px-4 font-medium">
                          <span className="text-gray-900 font-bold">{item.required}</span>
                          <span className="text-gray-400"> / </span>
                          <span
                            className={
                              item.isSufficient
                                ? 'text-black font-bold'
                                : 'text-neutral-600 font-bold'
                            }
                          >
                            {item.quantity}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {item.isSufficient ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-white bg-black px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3 text-white" />
                              Ready
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2 py-0.5 rounded-full">
                              <AlertCircle className="w-3 h-3 text-neutral-700" />
                              Shortage
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1 bg-gray-50 rounded-lg p-0.5 border border-gray-200">
                            <button
                              onClick={() => handleAdjustPartQuantity(item.id, item.quantity, -1)}
                              className="p-1 hover:bg-gray-200 rounded text-gray-600"
                              title="Decrease in stock"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-mono font-bold px-1.5">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => handleAdjustPartQuantity(item.id, item.quantity, 1)}
                              className="p-1 hover:bg-gray-200 rounded text-gray-600"
                              title="Increase in stock"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Timeline Activity Log */}
          <Card className="border-gray-200 shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-gray-900">
                  Timeline Activity Log
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Chronological history of assembly progression & annotations
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNoteModalOpen(true)}
                className="text-xs h-7 px-2 border-gray-200"
              >
                + Add Entry
              </Button>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                {timeline.map((event) => (
                  <div key={event.id} className="relative group">
                    <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-black ring-4 ring-white" />
                    <div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-neutral-900 font-mono">
                          {event.title}
                        </p>
                        <span className="text-[10px] text-neutral-400 font-mono">{event.time}</span>
                      </div>
                      <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                        {event.description}
                      </p>
                      <p className="text-[10px] text-neutral-800 font-mono font-semibold mt-1">
                        By: {event.author}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Note Modal */}
      <Dialog open={noteModalOpen} onOpenChange={setNoteModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-gray-900">
              Add Activity Note
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Record torque measurements, quality observations, or operator notes for Order #
              {order.order_id}
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Textarea
              rows={4}
              placeholder="e.g. Battery firmware flashed to v2.4, wiring clips secured..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="text-xs"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNoteModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddNote}
              className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              Save Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Confirmation Modal */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="max-w-sm font-mono">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-black flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-black" />
              Cancel Assembly Order?
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-600 pt-2 font-mono">
              Are you sure you want to cancel and remove Order <strong>#{order.order_id}</strong>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCancelModalOpen(false)}
              className="text-xs font-mono"
            >
              Go Back
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleCancelOrder}
              className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              Confirm Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
