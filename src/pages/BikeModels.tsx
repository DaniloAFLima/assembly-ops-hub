import React, { useState, useEffect } from 'react'
import {
  Bike,
  Plus,
  Search,
  Check,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  ShieldCheck,
  Zap,
  Info,
  DollarSign,
  Package,
} from 'lucide-react'
import { bikeModelsService, componentsBomService } from '@/services/assembly'
import type { BikeModel, ComponentBom, BomCategory } from '@/types/assembly'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'

export default function BikeModelsPage() {
  const { isLeadOrAbove, user } = useAuth()
  const { toast } = useToast()

  const [models, setModels] = useState<BikeModel[]>([])
  const [selectedModel, setSelectedModel] = useState<BikeModel | null>(null)
  const [bomItems, setBomItems] = useState<ComponentBom[]>([])
  const [loading, setLoading] = useState(true)
  const [bomLoading, setBomLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  // Model Dialog State
  const [modelDialogOpen, setModelDialogOpen] = useState(false)
  const [editingModel, setEditingModel] = useState<BikeModel | null>(null)
  const [modelForm, setModelForm] = useState({
    name: '',
    brand: 'Ecoride',
    year: 2026,
    category: 'Comfort / City',
    driveline: 'Chain',
    motor_type: 'Mid motor (250W 65Nm)',
    brake_type: 'Hydraulic Disc Brakes',
    price_sek: 32995,
    description: '',
    image_url: 'https://img.usecurling.com/p/800/600?q=electric+bike',
    active: true,
  })

  // BOM Item Dialog State
  const [bomDialogOpen, setBomDialogOpen] = useState(false)
  const [editingBom, setEditingBom] = useState<ComponentBom | null>(null)
  const [bomForm, setBomForm] = useState<{
    name: string
    category: BomCategory
    part_number: string
    quantity: number
    unit_cost_sek: number
    notes: string
  }>({
    name: '',
    category: 'frame',
    part_number: '',
    quantity: 1,
    unit_cost_sek: 500,
    notes: '',
  })

  // Load Models
  const loadModels = async () => {
    try {
      const data = await bikeModelsService.getAll()
      setModels(data)
      if (data.length > 0 && !selectedModel) {
        setSelectedModel(data[0])
      }
    } catch (err) {
      console.error('Failed to load bike models:', err)
      toast({
        title: 'Error loading models',
        description: 'Could not fetch bike models from backend.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Load BOM for selected model
  const loadBom = async (modelId: string) => {
    setBomLoading(true)
    try {
      const items = await componentsBomService.getByModelId(modelId)
      setBomItems(items)
    } catch (err) {
      console.error('Failed to load BOM components:', err)
    } finally {
      setBomLoading(false)
    }
  }

  useEffect(() => {
    loadModels()
  }, [])

  useEffect(() => {
    if (selectedModel?.id) {
      loadBom(selectedModel.id)
    }
  }, [selectedModel])

  const filteredModels = models.filter((m) => {
    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.brand.toLowerCase().includes(q) ||
      (m.category && m.category.toLowerCase().includes(q))
    const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  // Save Model
  const handleSaveModel = async () => {
    try {
      if (editingModel) {
        const updated = await bikeModelsService.update(editingModel.id, modelForm)
        setModels((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
        if (selectedModel?.id === updated.id) setSelectedModel(updated)
        toast({ title: 'Model Updated', description: `${updated.name} has been updated.` })
      } else {
        const created = await bikeModelsService.create(modelForm)
        setModels((prev) => [created, ...prev])
        setSelectedModel(created)
        toast({ title: 'Model Created', description: `${created.name} added successfully.` })
      }
      setModelDialogOpen(false)
    } catch (err) {
      toast({
        title: 'Save failed',
        description: 'Only Team Leads and Supervisors can modify bike models.',
        variant: 'destructive',
      })
    }
  }

  // Delete Model
  const handleDeleteModel = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return
    try {
      await bikeModelsService.delete(id)
      const remaining = models.filter((m) => m.id !== id)
      setModels(remaining)
      if (selectedModel?.id === id) {
        setSelectedModel(remaining[0] || null)
      }
      toast({ title: 'Model Deleted', description: `${name} was removed.` })
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: 'Only Team Leads and Supervisors can delete bike models.',
        variant: 'destructive',
      })
    }
  }

  // Save BOM Item
  const handleSaveBomItem = async () => {
    if (!selectedModel) return
    try {
      if (editingBom) {
        const updated = await componentsBomService.update(editingBom.id, bomForm)
        setBomItems((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
        toast({ title: 'Component Updated', description: `${updated.name} updated in BOM.` })
      } else {
        const created = await componentsBomService.create({
          ...bomForm,
          bike_model: selectedModel.id,
        })
        setBomItems((prev) => [...prev, created])
        toast({ title: 'Component Added', description: `${created.name} added to BOM.` })
      }
      setBomDialogOpen(false)
    } catch (err) {
      toast({
        title: 'BOM Save Failed',
        description: 'Could not save component BOM item.',
        variant: 'destructive',
      })
    }
  }

  // Delete BOM Item
  const handleDeleteBomItem = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name} from BOM?`)) return
    try {
      await componentsBomService.delete(id)
      setBomItems((prev) => prev.filter((b) => b.id !== id))
      toast({ title: 'Component Removed', description: `${name} was removed from BOM.` })
    } catch (err) {
      toast({ title: 'Failed to delete component', variant: 'destructive' })
    }
  }

  // Total BOM cost calculation
  const totalBomCost = bomItems.reduce(
    (sum, item) => sum + (item.unit_cost_sek || 0) * (item.quantity || 1),
    0,
  )

  return (
    <div className="space-y-6">
      {/* Hero Banner - Ecoride Nordic Aesthetic */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#111827] via-[#064E3B] to-[#047857] text-white p-6 sm:p-8 shadow-md">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            <Sparkles className="w-3.5 h-3.5" /> Swedish Engineering & Design Since 2008
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Ecoride E-Bike Models & BOM
          </h1>
          <p className="text-emerald-100/80 text-sm leading-relaxed">
            Standard production line catalog and engineering Bill of Materials (BOM). Fully aligned
            with models from{' '}
            <a
              href="https://www.ecoride.com"
              target="_blank"
              rel="noreferrer"
              className="underline font-semibold hover:text-white"
            >
              ecoride.com
            </a>
            : Ambassador, Tripper, Loader Longtail, and Flexer series.
          </p>
        </div>

        {/* Action Button & Role Notice */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-3">
          {isLeadOrAbove ? (
            <Button
              onClick={() => {
                setEditingModel(null)
                setModelForm({
                  name: '',
                  brand: 'Ecoride',
                  year: 2026,
                  category: 'Comfort / City',
                  driveline: 'Gates Carbon Belt',
                  motor_type: 'Mid motor (250W 65Nm)',
                  brake_type: 'Hydraulic Disc Brakes',
                  price_sek: 33495,
                  description: '',
                  image_url: 'https://img.usecurling.com/p/800/600?q=modern+electric+bike',
                  active: true,
                })
                setModelDialogOpen(true)
              }}
              className="bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-xs shadow-md"
            >
              <Plus className="w-4 h-4 mr-1.5" /> New Bike Model
            </Button>
          ) : (
            <span className="text-xs bg-black/30 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10 text-emerald-200">
              Viewing as Worker (Read-only access. Team Lead or Supervisor required to edit)
            </span>
          )}
        </div>

        {/* Subtle decorative bike vector */}
        <Bike className="absolute -right-8 -bottom-10 w-64 h-64 text-white/5 pointer-events-none" />
      </div>

      {/* Main Grid: Left Catalog List / Right Model Detail & BOM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Model Selector & Filter (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search models (Ambassador, Tripper...)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs h-9 bg-gray-50 border-gray-200 focus-visible:ring-1 focus-visible:ring-[#16A34A]"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 font-medium">Filter Category:</span>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-8 text-xs bg-gray-50 border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Comfort / City">Comfort / City</SelectItem>
                  <SelectItem value="Sport / Trekking">Sport / Trekking</SelectItem>
                  <SelectItem value="Sport / Commuter">Sport / Commuter</SelectItem>
                  <SelectItem value="Cargo / Family">Cargo / Family</SelectItem>
                  <SelectItem value="Cargo / Commercial">Cargo / Commercial</SelectItem>
                  <SelectItem value="Folding / Compact">Folding / Compact</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Model Cards List */}
          <div className="space-y-3">
            {filteredModels.map((m) => {
              const isSelected = selectedModel?.id === m.id
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedModel(m)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-150 flex gap-4 ${
                    isSelected
                      ? 'bg-emerald-50/50 border-[#16A34A] shadow-xs ring-1 ring-[#16A34A]'
                      : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-xs'
                  }`}
                >
                  <div className="w-20 h-20 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-gray-200 flex items-center justify-center">
                    {m.image_url ? (
                      <img
                        src={m.image_url}
                        alt={m.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Bike className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-emerald-700">
                          {m.brand} • {m.year}
                        </span>
                        {m.active && (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] px-1.5 py-0 font-medium">
                            Active
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-bold text-gray-900 text-sm truncate mt-0.5">{m.name}</h3>
                      <p className="text-xs text-gray-500 truncate">{m.category || 'Standard'}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100 mt-2">
                      <span className="text-gray-500">{m.motor_type?.split('(')[0]?.trim()}</span>
                      <span className="font-bold text-gray-900">
                        {m.price_sek ? `${m.price_sek.toLocaleString()} Kr` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Column: Selected Model Details + Bill of Materials (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedModel ? (
            <>
              {/* Selected Model Card */}
              <Card className="border-gray-200 shadow-xs bg-white overflow-hidden">
                <div className="h-44 sm:h-52 w-full relative bg-gray-900 overflow-hidden">
                  <img
                    src={
                      selectedModel.image_url ||
                      'https://img.usecurling.com/p/800/600?q=electric+bicycle'
                    }
                    alt={selectedModel.name}
                    className="w-full h-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <span className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                        {selectedModel.brand} {selectedModel.year}
                      </span>
                      <h2 className="text-xl font-bold tracking-tight text-white">
                        {selectedModel.name}
                      </h2>
                    </div>
                    <span className="text-lg font-extrabold bg-[#16A34A] text-white px-3 py-1 rounded-lg shadow-sm">
                      {selectedModel.price_sek
                        ? `${selectedModel.price_sek.toLocaleString()} Kr`
                        : 'Price on request'}
                    </span>
                  </div>
                </div>

                <CardContent className="p-6 space-y-4">
                  {/* Model Description */}
                  {selectedModel.description && (
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {selectedModel.description}
                    </p>
                  )}

                  {/* Specifications Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-100">
                    <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Category
                      </span>
                      <span className="text-xs font-bold text-gray-800">
                        {selectedModel.category || 'Commuter'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Motor System
                      </span>
                      <span className="text-xs font-bold text-gray-800 truncate block">
                        {selectedModel.motor_type || '250W'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Driveline
                      </span>
                      <span className="text-xs font-bold text-gray-800 truncate block">
                        {selectedModel.driveline || 'Chain'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Braking System
                      </span>
                      <span className="text-xs font-bold text-gray-800 truncate block">
                        {selectedModel.brake_type || 'Disc'}
                      </span>
                    </div>
                  </div>

                  {/* Lead / Supervisor Controls */}
                  {isLeadOrAbove && (
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingModel(selectedModel)
                          setModelForm({
                            name: selectedModel.name,
                            brand: selectedModel.brand,
                            year: selectedModel.year,
                            category: selectedModel.category || 'Comfort / City',
                            driveline: selectedModel.driveline || '',
                            motor_type: selectedModel.motor_type || '',
                            brake_type: selectedModel.brake_type || '',
                            price_sek: selectedModel.price_sek || 30000,
                            description: selectedModel.description || '',
                            image_url: selectedModel.image_url || '',
                            active: selectedModel.active ?? true,
                          })
                          setModelDialogOpen(true)
                        }}
                        className="text-xs h-8 border-gray-200"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit Model
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteModel(selectedModel.id, selectedModel.name)}
                        className="text-xs h-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Bill of Materials (BOM) Section */}
              <Card className="border-gray-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-emerald-600" />
                        Bill of Materials (BOM)
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-500">
                        Engineering components, specifications, and manufacturing cost breakdown
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[11px] text-gray-400 block">Total BOM Cost</span>
                        <span className="text-sm font-bold text-gray-900">
                          {totalBomCost.toLocaleString()} Kr
                        </span>
                      </div>
                      {isLeadOrAbove && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setEditingBom(null)
                            setBomForm({
                              name: '',
                              category: 'frame',
                              part_number: `BOM-${Date.now().toString().slice(-4)}`,
                              quantity: 1,
                              unit_cost_sek: 500,
                              notes: '',
                            })
                            setBomDialogOpen(true)
                          }}
                          className="bg-[#16A34A] hover:bg-[#15803D] text-white text-xs h-8 font-semibold"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" /> Add Component
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {bomLoading ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      Loading components...
                    </div>
                  ) : bomItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-gray-500 space-y-2">
                      <Package className="w-8 h-8 text-gray-300 mx-auto" />
                      <p>No BOM components logged for this model yet.</p>
                      {isLeadOrAbove && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingBom(null)
                            setBomForm({
                              name: '',
                              category: 'frame',
                              part_number: `BOM-01`,
                              quantity: 1,
                              unit_cost_sek: 1200,
                              notes: '',
                            })
                            setBomDialogOpen(true)
                          }}
                          className="text-xs mt-2"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" /> Add First Component
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 text-[10px] uppercase tracking-wider text-gray-400 font-semibold border-b border-gray-100">
                          <tr>
                            <th className="py-2.5 px-4">Component</th>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Part #</th>
                            <th className="py-2.5 px-3 text-center">Qty</th>
                            <th className="py-2.5 px-3 text-right">Unit Cost</th>
                            <th className="py-2.5 px-3 text-right">Total</th>
                            {isLeadOrAbove && <th className="py-2.5 px-4 text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {bomItems.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50/80 transition">
                              <td className="py-3 px-4 font-semibold text-gray-900">
                                <div>{item.name}</div>
                                {item.notes && (
                                  <div className="text-[11px] text-gray-400 font-normal mt-0.5">
                                    {item.notes}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <span className="capitalize px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium text-[11px]">
                                  {item.category}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-mono text-[11px] text-gray-500">
                                {item.part_number || '—'}
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-gray-800">
                                ×{item.quantity}
                              </td>
                              <td className="py-3 px-3 text-right text-gray-600">
                                {item.unit_cost_sek ? `${item.unit_cost_sek} Kr` : '—'}
                              </td>
                              <td className="py-3 px-3 text-right font-bold text-gray-900">
                                {item.unit_cost_sek
                                  ? `${(item.unit_cost_sek * item.quantity).toLocaleString()} Kr`
                                  : '—'}
                              </td>
                              {isLeadOrAbove && (
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      onClick={() => {
                                        setEditingBom(item)
                                        setBomForm({
                                          name: item.name,
                                          category: item.category,
                                          part_number: item.part_number || '',
                                          quantity: item.quantity,
                                          unit_cost_sek: item.unit_cost_sek || 0,
                                          notes: item.notes || '',
                                        })
                                        setBomDialogOpen(true)
                                      }}
                                      className="p-1 hover:text-emerald-700 text-gray-400 transition"
                                      title="Edit"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteBomItem(item.id, item.name)}
                                      className="p-1 hover:text-rose-600 text-gray-400 transition"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="bg-white p-12 rounded-xl border border-gray-200 text-center text-gray-500 text-xs">
              Select an e-bike model from the left list to view specifications and BOM.
            </div>
          )}
        </div>
      </div>

      {/* Model Dialog (Create / Edit) */}
      <Dialog open={modelDialogOpen} onOpenChange={setModelDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingModel ? 'Edit Bike Model' : 'Create New Bike Model'}</DialogTitle>
            <DialogDescription>
              Configure e-bike model specifications, pricing, and category.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 text-xs">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Model Name</Label>
              <Input
                value={modelForm.name}
                onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })}
                placeholder="e.g. Ambassador 4 Mid Motor Chain Disc"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Input
                value={modelForm.brand}
                onChange={(e) => setModelForm({ ...modelForm, brand: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Model Year</Label>
              <Input
                type="number"
                value={modelForm.year}
                onChange={(e) =>
                  setModelForm({ ...modelForm, year: parseInt(e.target.value) || 2026 })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={modelForm.category}
                onValueChange={(val) => setModelForm({ ...modelForm, category: val })}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Comfort / City">Comfort / City</SelectItem>
                  <SelectItem value="Sport / Trekking">Sport / Trekking</SelectItem>
                  <SelectItem value="Sport / Commuter">Sport / Commuter</SelectItem>
                  <SelectItem value="Cargo / Family">Cargo / Family</SelectItem>
                  <SelectItem value="Cargo / Commercial">Cargo / Commercial</SelectItem>
                  <SelectItem value="Folding / Compact">Folding / Compact</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Retail Price (SEK / Kr)</Label>
              <Input
                type="number"
                value={modelForm.price_sek}
                onChange={(e) =>
                  setModelForm({ ...modelForm, price_sek: parseInt(e.target.value) || 0 })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Motor System</Label>
              <Input
                value={modelForm.motor_type}
                onChange={(e) => setModelForm({ ...modelForm, motor_type: e.target.value })}
                placeholder="e.g. Mid motor (250W 65Nm)"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Driveline</Label>
              <Input
                value={modelForm.driveline}
                onChange={(e) => setModelForm({ ...modelForm, driveline: e.target.value })}
                placeholder="e.g. Gates Carbon Belt"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Brake Type</Label>
              <Input
                value={modelForm.brake_type}
                onChange={(e) => setModelForm({ ...modelForm, brake_type: e.target.value })}
                placeholder="e.g. Hydraulic Disc Brakes"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Photo / Thumbnail URL</Label>
              <Input
                value={modelForm.image_url}
                onChange={(e) => setModelForm({ ...modelForm, image_url: e.target.value })}
                placeholder="https://img.usecurling.com/p/800/600?q=bike"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={modelForm.description}
                onChange={(e) => setModelForm({ ...modelForm, description: e.target.value })}
                placeholder="Detailed model overview, features and Nordic design specifics..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setModelDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveModel}
              disabled={!modelForm.name.trim()}
              className="bg-[#16A34A] hover:bg-[#15803D] text-white"
            >
              {editingModel ? 'Update Model' : 'Create Model'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* BOM Dialog (Create / Edit component) */}
      <Dialog open={bomDialogOpen} onOpenChange={setBomDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBom ? 'Edit Component BOM' : 'Add Component to Model'}
            </DialogTitle>
            <DialogDescription>
              Assign parts, required build quantities, and manufacturing cost in Kr.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 text-xs">
            <div className="space-y-1.5">
              <Label>Component Name</Label>
              <Input
                value={bomForm.name}
                onChange={(e) => setBomForm({ ...bomForm, name: e.target.value })}
                placeholder="e.g. Shimano Steps E6100 Mid-Drive Motor"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={bomForm.category}
                  onValueChange={(val: BomCategory) => setBomForm({ ...bomForm, category: val })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="frame">Frame</SelectItem>
                    <SelectItem value="motor">Motor</SelectItem>
                    <SelectItem value="battery">Battery</SelectItem>
                    <SelectItem value="brakes">Brakes</SelectItem>
                    <SelectItem value="transmission">Transmission</SelectItem>
                    <SelectItem value="wheels">Wheels</SelectItem>
                    <SelectItem value="electronics">Electronics</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Part Number / SKU</Label>
                <Input
                  value={bomForm.part_number}
                  onChange={(e) => setBomForm({ ...bomForm, part_number: e.target.value })}
                  placeholder="e.g. BOM-MTR-02"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Quantity per Bike</Label>
                <Input
                  type="number"
                  min={1}
                  value={bomForm.quantity}
                  onChange={(e) =>
                    setBomForm({ ...bomForm, quantity: parseInt(e.target.value) || 1 })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label>Unit Cost (Kr)</Label>
                <Input
                  type="number"
                  min={0}
                  value={bomForm.unit_cost_sek}
                  onChange={(e) =>
                    setBomForm({ ...bomForm, unit_cost_sek: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Assembly Notes</Label>
              <Input
                value={bomForm.notes}
                onChange={(e) => setBomForm({ ...bomForm, notes: e.target.value })}
                placeholder="e.g. Requires 35Nm torque tool calibration"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setBomDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveBomItem}
              disabled={!bomForm.name.trim()}
              className="bg-[#16A34A] hover:bg-[#15803D] text-white"
            >
              {editingBom ? 'Save Changes' : 'Add to BOM'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
