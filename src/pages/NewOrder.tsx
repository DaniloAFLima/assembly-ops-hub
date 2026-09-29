import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, AlertCircle } from 'lucide-react'
import { assemblyOrdersService, workstationsService, bikeModelsService } from '@/services/assembly'
import {
  productionStagesService,
  orderPrioritiesService,
  type ProductionStageRecord,
  type OrderPriorityRecord,
} from '@/services/settings'
import type { OrderPriority, OrderStatus, AssemblyStage, Workstation } from '@/types/assembly'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function NewOrder() {
  const navigate = useNavigate()
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [liveStages, setLiveStages] = useState<ProductionStageRecord[]>([])
  const [livePriorities, setLivePriorities] = useState<OrderPriorityRecord[]>([])

  // Form fields
  const [orderId, setOrderId] = useState(`ECO-${Math.floor(2050 + Math.random() * 500)}`)
  const [bikeModel, setBikeModel] = useState('Ambassador 3')
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [priority, setPriority] = useState<string>('medium')
  const [status, setStatus] = useState<OrderStatus>('pending')
  const [stage, setStage] = useState<string>('parts_receiving')
  const [assignedWorkstation, setAssignedWorkstation] = useState('Station 01 — Parts Receiving')
  const [estimatedCompletion, setEstimatedCompletion] = useState('')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    workstationsService.getAll().then((data) => {
      setWorkstations(data)
      if (data.length > 0) {
        setAssignedWorkstation(data[0].name)
      }
    })
    bikeModelsService.getAll().then((data) => {
      if (data.length > 0) {
        setAvailableModels(data.map((m) => m.name))
        setBikeModel(data[0].name)
      }
    })
    orderPrioritiesService
      .getAll()
      .then((data) => {
        setLivePriorities(data)
        const defaultP =
          data.find((p) => p.is_active && p.key === 'medium') || data.find((p) => p.is_active)
        if (defaultP) {
          setPriority(defaultP.key)
        }
      })
      .catch((err) => console.warn('Could not load order priorities:', err))
    productionStagesService
      .getAll()
      .then((data) => {
        setLiveStages(data)
        const defaultS =
          data.find((s) => s.is_active && s.key === 'parts_receiving') ||
          data.find((s) => s.is_active)
        if (defaultS) {
          setStage(defaultS.key)
        }
      })
      .catch((err) => console.warn('Could not load production stages:', err))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})
    setLoading(true)

    try {
      const created = await assemblyOrdersService.create({
        order_id: orderId.trim(),
        bike_model: bikeModel.trim(),
        quantity: Number(quantity),
        priority: priority as OrderPriority,
        status,
        stage: stage as AssemblyStage,
        assigned_workstation: assignedWorkstation || undefined,
        estimated_completion: estimatedCompletion
          ? new Date(estimatedCompletion).toISOString()
          : undefined,
        notes: notes.trim() || undefined,
      })

      navigate(`/orders/${created.id}`)
    } catch (err) {
      console.error('Create order error:', err)
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setGeneralError(getErrorMessage(err) || 'Failed to create assembly order.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top back button */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/orders')}
          className="text-xs text-gray-500 hover:text-gray-900 -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Assembly Orders
        </Button>
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="border-b border-gray-100 pb-5">
          <CardTitle className="text-xl font-bold text-gray-900">Create Assembly Order</CardTitle>
          <CardDescription className="text-xs text-gray-500">
            Initialize a new e-bike manufacturing batch and assign to workstation pipeline
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {generalError && (
            <div className="mb-6 p-3 bg-neutral-100 border border-neutral-400 rounded-lg flex items-center gap-2 text-xs text-neutral-900 font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 text-black" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Order ID */}
              <div className="space-y-1.5">
                <Label htmlFor="order_id" className="text-xs font-semibold text-gray-700">
                  Order ID *
                </Label>
                <Input
                  id="order_id"
                  required
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className={`h-9 text-xs ${fieldErrors.order_id ? 'border-black ring-1 ring-black' : ''}`}
                />
                {fieldErrors.order_id && (
                  <p className="text-[11px] text-neutral-900 font-medium font-mono">
                    {fieldErrors.order_id}
                  </p>
                )}
              </div>

              {/* Bike Model */}
              <div className="space-y-1.5">
                <Label htmlFor="bike_model" className="text-xs font-semibold text-gray-700">
                  Bike Model *
                </Label>
                <Select value={bikeModel} onValueChange={setBikeModel}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue placeholder="Select e-bike model" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModels.length > 0 ? (
                      availableModels.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))
                    ) : (
                      <>
                        <SelectItem value="Ambassador 3">Ambassador 3</SelectItem>
                        <SelectItem value="Ambassador 4 Hub motor | Chain | Foot brake">
                          Ambassador 4 Hub motor | Chain | Foot brake
                        </SelectItem>
                        <SelectItem value="Ambassador 4 Mid motor | Chain | Coaster brake">
                          Ambassador 4 Mid motor | Chain | Coaster brake
                        </SelectItem>
                        <SelectItem value="Tripper 4 Hybrid | Hub motor | Low-step">
                          Tripper 4 Hybrid | Hub motor | Low-step
                        </SelectItem>
                        <SelectItem value="Flexer 3 Hub motor | Foldable | Foot brake">
                          Flexer 3 Hub motor | Foldable | Foot brake
                        </SelectItem>
                        <SelectItem value="Loader 401 v.2 Cargo bike | Mid motor | Disc brake">
                          Loader 401 v.2 Cargo bike | Mid motor | Disc brake
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
                {fieldErrors.bike_model && (
                  <p className="text-[11px] text-neutral-900 font-medium font-mono">
                    {fieldErrors.bike_model}
                  </p>
                )}
              </div>

              {/* Quantity */}
              <div className="space-y-1.5">
                <Label htmlFor="quantity" className="text-xs font-semibold text-gray-700">
                  Units Quantity *
                </Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className={`h-9 text-xs ${fieldErrors.quantity ? 'border-black ring-1 ring-black' : ''}`}
                />
                {fieldErrors.quantity && (
                  <p className="text-[11px] text-neutral-900 font-medium font-mono">
                    {fieldErrors.quantity}
                  </p>
                )}
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Priority Level *</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v)}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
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
                        <SelectItem value="low">Low Priority</SelectItem>
                        <SelectItem value="medium">Medium Priority</SelectItem>
                        <SelectItem value="high">High Priority</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Initial Stage */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Initial Stage *</Label>
                <Select value={stage} onValueChange={(v) => setStage(v)}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {liveStages.length > 0 ? (
                      liveStages
                        .filter((s) => s.is_active !== false)
                        .sort((a, b) => a.step_number - b.step_number)
                        .map((s) => (
                          <SelectItem key={s.id} value={s.key}>
                            {s.step_number}. {s.name}
                          </SelectItem>
                        ))
                    ) : (
                      <>
                        <SelectItem value="parts_receiving">1. Parts Receiving</SelectItem>
                        <SelectItem value="frame_assembly">2. Frame Assembly</SelectItem>
                        <SelectItem value="electrical_wiring">3. Electrical Wiring</SelectItem>
                        <SelectItem value="quality_control">4. Quality Control</SelectItem>
                        <SelectItem value="final_packaging">5. Final Packaging</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Assigned Workstation */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Assigned Workstation</Label>
                <Select value={assignedWorkstation} onValueChange={setAssignedWorkstation}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue placeholder="Select station" />
                  </SelectTrigger>
                  <SelectContent>
                    {workstations.map((ws) => (
                      <SelectItem key={ws.id} value={ws.name}>
                        {ws.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Estimated Completion Date */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="estimated_completion"
                  className="text-xs font-semibold text-gray-700"
                >
                  Target Completion Date
                </Label>
                <Input
                  id="estimated_completion"
                  type="date"
                  value={estimatedCompletion}
                  onChange={(e) => setEstimatedCompletion(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-semibold text-gray-700">
                Assembly Instructions & Special Notes
              </Label>
              <Textarea
                id="notes"
                rows={3}
                placeholder="Include custom production specifications, component batches or torque instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/orders')}
                className="text-xs h-9 border-gray-200"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="text-xs h-9 bg-black hover:bg-neutral-800 text-white font-mono font-bold"
              >
                {loading ? 'Submitting Order...' : 'Create Assembly Order'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
