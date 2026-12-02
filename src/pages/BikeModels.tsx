import React, { useState, useEffect, useMemo } from 'react'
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
  ExternalLink,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { ProductImage } from '@/components/ProductImage'
import { bikeModelsService, componentsBomService } from '@/services/assembly'
import type { BikeModel, ComponentBom, BomCategory, BikeModelSwatch } from '@/types/assembly'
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

// Helper to determine swatches based on bike model name or specifications
function getModelSwatches(modelName: string): BikeModelSwatch[] {
  const lower = modelName.toLowerCase()
  if (lower.includes('ambassador 3')) {
    return [
      {
        name: 'Green',
        hex: '#2D5A46',
        imageUrl:
          'https://images.ecoride.com/product-images/19_55b616ede1-101-green_1-original.jpg',
      },
      {
        name: 'Black',
        hex: '#1F2937',
        imageUrl:
          'https://images.ecoride.com/product-images/19_e609d6859c-101e-101-bk30_1-original.jpg',
      },
      {
        name: 'Blue',
        hex: '#2B4C6F',
        imageUrl: 'https://images.ecoride.com/product-images/19_2f7b44b18f-101-blue_1-original.jpg',
      },
      {
        name: 'Red',
        hex: '#8B263E',
        imageUrl:
          'https://images.ecoride.com/product-images/19_7ea138ae92-101e-101-red-original.jpg',
      },
    ]
  }
  if (lower.includes('ambassador 4') && lower.includes('coaster')) {
    return [
      {
        name: 'Black',
        hex: '#111827',
        imageUrl:
          'https://images.ecoride.com/product-images/10_f4c325dd5a-552-black_1-original.jpg',
      },
      {
        name: 'White',
        hex: '#F3F4F6',
        imageUrl:
          'https://images.ecoride.com/product-images/10_757f698438-552-white_1-original.jpg',
      },
    ]
  }
  if (lower.includes('ambassador 4') || lower.includes('tripper 4')) {
    return [
      { name: 'Black', hex: '#111827' },
      { name: 'White', hex: '#F3F4F6' },
    ]
  }
  if (lower.includes('flexer 3')) {
    return [{ name: 'Black', hex: '#111827' }]
  }
  return [
    { name: 'Black', hex: '#111827' },
    { name: 'Anthracite', hex: '#4B5563' },
  ]
}

// Helper to determine badges like "New", "GPS-protected", "Preorder"
function getModelBadges(modelName: string): string[] {
  const badges: string[] = []
  const lower = modelName.toLowerCase()

  if (lower.includes('ambassador 3')) {
    badges.push('New')
  }
  if (lower.includes('preorder') || lower.includes('802') || lower.includes('806')) {
    badges.push('Preorder')
  }
  if (
    lower.includes('mid motor') ||
    lower.includes('midmotor') ||
    lower.includes('longtail') ||
    lower.includes('ambassador 4')
  ) {
    badges.push('GPS-protected')
  }

  return badges
}

export function BikeModelsPage() {
  const { isLeadOrAbove } = useAuth()
  const { toast } = useToast()

  const [models, setModels] = useState<BikeModel[]>([])
  const [selectedModel, setSelectedModel] = useState<BikeModel | null>(null)
  const [activeImageOverride, setActiveImageOverride] = useState<string | null>(null)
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
    brand: 'Eco Bike',
    year: 2026,
    category: 'Comfort / City',
    driveline: 'Chain',
    motor_type: 'Hub motor',
    brake_type: 'Foot brake',
    price_sek: 21995,
    description: '',
    image_url: 'https://images.ecoride.com/product-images/19_55b616ede1-101-green_1-original.jpg',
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
      setActiveImageOverride(null)
      loadBom(selectedModel.id)
    }
  }, [selectedModel])

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const q = search.toLowerCase()
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        (m.category && m.category.toLowerCase().includes(q)) ||
        (m.motor_type && m.motor_type.toLowerCase().includes(q)) ||
        (m.driveline && m.driveline.toLowerCase().includes(q)) ||
        (m.brake_type && m.brake_type.toLowerCase().includes(q))
      const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [models, search, categoryFilter])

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
    } catch (err: unknown) {
      console.error('Failed to save bike model:', err)
      toast({
        title: 'Save failed',
        description:
          err instanceof Error
            ? err.message
            : 'Only Team Leads and Supervisors can modify bike models.',
        variant: 'destructive',
      })
    }
  }

  const openEditModel = (model: BikeModel, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation()
    }
    setEditingModel(model)
    setModelForm({
      name: model.name,
      brand: model.brand,
      year: model.year,
      category: model.category || 'Comfort / City',
      driveline: model.driveline || 'Chain',
      motor_type: model.motor_type || 'Hub motor',
      brake_type: model.brake_type || 'Foot brake',
      price_sek: model.price_sek || 24995,
      description: model.description || '',
      image_url: model.image_url || '',
      active: model.active ?? true,
    })
    setModelDialogOpen(true)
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

  const selectedSwatches = selectedModel ? getModelSwatches(selectedModel.name) : []
  const selectedBadges = selectedModel ? getModelBadges(selectedModel.name) : []

  return (
    <div className="space-y-6">
      {/* Top Banner with Scandinavian Design Accent */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-neutral-100 text-neutral-800 border border-neutral-300 uppercase">
              <Sparkles className="w-3.5 h-3.5 text-black" /> Official Eco Bike E-Bike Catalog & BOM
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 font-mono">
              Bike Models & Bill of Materials
            </h1>
            <p className="text-neutral-600 text-sm leading-relaxed font-mono">
              Complete Swedish production catalog matching the{' '}
              <a
                href="https://www.ecoride.com"
                target="_blank"
                rel="noreferrer"
                className="underline font-bold text-black hover:text-neutral-700 inline-flex items-center gap-0.5"
              >
                official online range <ExternalLink className="w-3 h-3 inline" />
              </a>
              : Ambassador 3 & 4 series, Tripper 4 Hybrid, Flexer 3, and Loader Cargo bikes with
              exact SEK pricing and Bill of Materials breakdown.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0 font-mono">
            {isLeadOrAbove && (
              <Button
                onClick={() => {
                  setEditingModel(null)
                  setModelForm({
                    name: '',
                    brand: 'Eco Bike',
                    year: 2026,
                    category: 'Comfort / City',
                    driveline: 'Chain',
                    motor_type: 'Hub motor',
                    brake_type: 'Foot brake',
                    price_sek: 24995,
                    description: '',
                    image_url:
                      'https://images.ecoride.com/product-images/4_d392196ed3-501_black_1-original.jpg',
                    active: true,
                  })
                  setModelDialogOpen(true)
                }}
                className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-xs shadow-xs h-9 px-4"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Add New Model
              </Button>
            )}
            <div className="text-xs bg-neutral-100 border border-neutral-300 rounded-lg px-3 py-2 text-neutral-700">
              <span className="font-bold text-black">{models.length}</span> models registered
            </div>
          </div>
        </div>

        {/* Decorative background bike shape */}
        <Bike className="absolute -right-8 -bottom-10 w-64 h-64 text-neutral-200 pointer-events-none" />
      </div>

      {/* Main Catalog & BOM layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-mono">
        {/* Left Column: Product Cards Grid / Selector (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Search and Filters */}
          <div className="bg-white p-4 rounded-xl border border-neutral-300 shadow-xs space-y-3 font-mono">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <Input
                type="text"
                placeholder="Search models (Ambassador, Tripper, Loader, Flexer)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs h-9 bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 font-medium shrink-0">Category:</span>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-8 text-xs bg-gray-50 border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories ({models.length})</SelectItem>
                  <SelectItem value="Comfort / City">Comfort / City</SelectItem>
                  <SelectItem value="Sport / Commuter">Sport / Commuter</SelectItem>
                  <SelectItem value="Sport / Trekking">Sport / Trekking</SelectItem>
                  <SelectItem value="Cargo / Family">Cargo / Family</SelectItem>
                  <SelectItem value="Cargo / Commercial">Cargo / Commercial</SelectItem>
                  <SelectItem value="Folding / Compact">Folding / Compact</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Model Card list following EcoRide layout pattern */}
          <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
            {filteredModels.map((m) => {
              const isSelected = selectedModel?.id === m.id
              const swatches = getModelSwatches(m.name)
              const badges = getModelBadges(m.name)

              // Build specification snippet: (motor | transmission | brake)
              const specSnippet = [m.motor_type, m.driveline, m.brake_type]
                .filter(Boolean)
                .join(' | ')

              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedModel(m)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all duration-150 bg-white flex gap-3.5 relative overflow-hidden group ${
                    isSelected
                      ? 'border-black ring-2 ring-neutral-300 shadow-sm bg-neutral-100'
                      : 'border-neutral-300 hover:border-black hover:shadow-xs'
                  }`}
                >
                  {/* Left indicator bar */}
                  {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-black" />}

                  {/* Product Image Box */}
                  <div className="w-24 h-24 rounded-lg bg-gray-50/80 overflow-hidden shrink-0 border border-gray-100 flex items-center justify-center p-1.5 relative shadow-2xs">
                    <ProductImage
                      src={m.image_url}
                      alt={m.name}
                      containerClassName="rounded-md"
                      className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                      fallbackIconClassName="w-8 h-8"
                      neutralBackdrop={false}
                    />
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      {/* Badges row */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {badges.map((b) => (
                          <span
                            key={b}
                            className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                              b === 'New'
                                ? 'bg-black text-white border border-black'
                                : b === 'GPS-protected'
                                  ? 'bg-neutral-200 text-black border border-neutral-400'
                                  : 'bg-neutral-100 text-neutral-800 border border-neutral-300'
                            }`}
                          >
                            {b}
                          </span>
                        ))}
                        <span className="text-[10px] text-gray-400 font-medium">
                          {m.brand} • {m.year}
                        </span>
                      </div>

                      {/* Name + Inline quick-edit icon */}
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="font-bold text-gray-900 text-xs sm:text-sm line-clamp-1 leading-snug">
                          {m.name}
                        </h3>
                        {isLeadOrAbove && (
                          <button
                            type="button"
                            onClick={(e) => openEditModel(m, e)}
                            className="p-1 text-neutral-400 hover:text-black hover:bg-neutral-200 rounded-sm transition shrink-0"
                            title="Edit model"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Specifications snippet */}
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">
                        {specSnippet || m.category || 'Electric Bike'}
                      </p>
                    </div>

                    {/* Bottom Row: Swatches & SEK Price */}
                    <div className="flex items-end justify-between pt-2 border-t border-gray-100 mt-2">
                      {/* Color swatches */}
                      <div className="flex items-center gap-1">
                        {swatches.slice(0, 3).map((sw, idx) => (
                          <span
                            key={idx}
                            title={sw.name}
                            className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block shadow-2xs"
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                        {swatches.length > 3 && (
                          <span className="text-[10px] text-gray-500 font-medium ml-0.5">
                            +{swatches.length - 3}
                          </span>
                        )}
                      </div>

                      {/* Price in SEK */}
                      <span className="font-extrabold text-sm text-gray-900">
                        {m.price_sek ? `${m.price_sek.toLocaleString()} SEK` : 'On Request'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Column: Selected Model Details & BOM (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {selectedModel ? (
            <>
              {/* Product Card Showcase (Scandinavian EcoRide style) */}
              <Card className="border-gray-200 shadow-xs bg-white overflow-hidden">
                {/* Hero Product Image Display with Clean White / Neutral Backdrop */}
                <div className="relative bg-gradient-to-b from-gray-50 to-white border-b border-gray-100 p-6 flex flex-col items-center justify-center min-h-[280px]">
                  {/* Floating Badges */}
                  <div className="absolute top-4 left-4 flex flex-wrap items-center gap-1.5 z-10">
                    {selectedBadges.map((b) => (
                      <Badge
                        key={b}
                        className={`text-[10px] font-bold px-2 py-0.5 shadow-xs ${
                          b === 'New'
                            ? 'bg-black hover:bg-neutral-800 text-white'
                            : b === 'GPS-protected'
                              ? 'bg-neutral-900 text-white hover:bg-black'
                              : 'bg-neutral-600 text-white hover:bg-neutral-700'
                        }`}
                      >
                        {b === 'GPS-protected' && <ShieldCheck className="w-3 h-3 mr-1 inline" />}
                        {b}
                      </Badge>
                    ))}
                    <Badge variant="outline" className="bg-white/80 text-gray-600 text-[10px]">
                      {selectedModel.category}
                    </Badge>
                  </div>

                  {/* Price Tag in Top Right */}
                  <div className="absolute top-4 right-4 z-10 text-right">
                    <span className="text-[11px] text-gray-400 block uppercase font-medium">
                      Retail Price
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                      {selectedModel.price_sek
                        ? `${selectedModel.price_sek.toLocaleString()} SEK`
                        : '—'}
                    </span>
                  </div>

                  {/* Large Product Image */}
                  <div className="w-full max-w-md h-64 flex items-center justify-center my-2 relative">
                    <ProductImage
                      key={activeImageOverride || selectedModel.image_url || selectedModel.id}
                      src={
                        activeImageOverride ||
                        selectedModel.image_url ||
                        'https://images.ecoride.com/product-images/4_d392196ed3-501_black_1-original.jpg'
                      }
                      alt={selectedModel.name}
                      containerClassName="w-full h-full"
                      className="max-h-60 max-w-full object-contain drop-shadow-sm transition-all duration-300"
                      fallbackIconClassName="w-16 h-16"
                    />
                  </div>

                  {/* Color Swatches Switcher */}
                  {selectedSwatches.length > 0 && (
                    <div className="flex items-center gap-2 pt-2 z-10">
                      <span className="text-[11px] text-gray-400 font-medium">Color:</span>
                      <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-full px-2 py-1 shadow-2xs">
                        {selectedSwatches.map((sw, idx) => {
                          const isActive =
                            (activeImageOverride && activeImageOverride === sw.imageUrl) ||
                            (!activeImageOverride && idx === 0)
                          return (
                            <button
                              key={idx}
                              onClick={() => sw.imageUrl && setActiveImageOverride(sw.imageUrl)}
                              title={sw.name}
                              className={`w-5 h-5 rounded-full border transition-transform ${
                                isActive
                                  ? 'scale-125 ring-2 ring-black ring-offset-1'
                                  : 'hover:scale-110'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <CardContent className="p-6 space-y-5">
                  {/* Title & Brand */}
                  <div>
                    <span className="text-xs uppercase tracking-wider font-bold text-neutral-700 block font-mono">
                      {selectedModel.brand} • {selectedModel.year} Lineup
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 mt-0.5">
                      {selectedModel.name}
                    </h2>
                  </div>

                  {/* Model Description */}
                  {selectedModel.description && (
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {selectedModel.description}
                    </p>
                  )}

                  {/* Specifications Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Motor Drive
                      </span>
                      <span className="text-xs font-bold text-gray-900 truncate block mt-0.5">
                        {selectedModel.motor_type || '250W'}
                      </span>
                    </div>

                    <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Transmission
                      </span>
                      <span className="text-xs font-bold text-gray-900 truncate block mt-0.5">
                        {selectedModel.driveline || 'Chain'}
                      </span>
                    </div>

                    <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Brake System
                      </span>
                      <span className="text-xs font-bold text-gray-900 truncate block mt-0.5">
                        {selectedModel.brake_type || 'Disc'}
                      </span>
                    </div>

                    <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] text-gray-400 uppercase font-semibold block">
                        Production Status
                      </span>
                      <span className="text-xs font-bold text-black truncate block mt-0.5 font-mono">
                        {selectedModel.active ? 'Active Line' : 'Archived'}
                      </span>
                    </div>
                  </div>

                  {/* Supervisor & Team Lead Controls */}
                  {isLeadOrAbove && (
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModel(selectedModel)}
                        className="text-xs h-8 border-gray-200 font-mono font-bold"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit Model
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteModel(selectedModel.id, selectedModel.name)}
                        className="text-xs h-8 text-neutral-600 hover:bg-neutral-100 hover:text-black font-mono font-bold"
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
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-bold text-neutral-900 flex items-center gap-2 font-mono">
                        <Layers className="w-4 h-4 text-black" />
                        Bill of Materials (BOM)
                      </CardTitle>
                      <CardDescription className="text-xs text-neutral-500 font-mono">
                        Manufacturing components, part numbers, and cost breakdown in Swedish Krona
                        (SEK)
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <div className="text-right">
                        <span className="text-[11px] text-neutral-500 block">Total BOM Cost</span>
                        <span className="text-sm font-bold text-neutral-900">
                          {totalBomCost.toLocaleString()} SEK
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
                          className="bg-black hover:bg-neutral-800 text-white text-xs h-8 font-mono font-bold"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" /> Add Component
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {bomLoading ? (
                    <div className="py-10 text-center text-xs text-gray-500">
                      Loading BOM components...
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
                              name: '6061 Alloy Frame Set',
                              category: 'frame',
                              part_number: `BOM-FRM-01`,
                              quantity: 1,
                              unit_cost_sek: 3200,
                              notes: 'Robotic welded with internal routing',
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
                        <thead className="bg-gray-50/80 text-[10px] uppercase tracking-wider text-gray-400 font-semibold border-b border-gray-100">
                          <tr>
                            <th className="py-2.5 px-4">Component</th>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Part #</th>
                            <th className="py-2.5 px-3 text-center">Qty</th>
                            <th className="py-2.5 px-3 text-right">Unit Cost (SEK)</th>
                            <th className="py-2.5 px-3 text-right">Total (SEK)</th>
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
                                {item.unit_cost_sek
                                  ? `${item.unit_cost_sek.toLocaleString()} SEK`
                                  : '—'}
                              </td>
                              <td className="py-3 px-3 text-right font-bold text-gray-900">
                                {item.unit_cost_sek
                                  ? `${(item.unit_cost_sek * item.quantity).toLocaleString()} SEK`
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
                                      className="p-1 hover:text-black text-neutral-400 transition"
                                      title="Edit"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteBomItem(item.id, item.name)}
                                      className="p-1 hover:text-black text-neutral-400 transition"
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
              Configure e-bike model specifications, pricing in SEK, and category.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 text-xs">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Model Name</Label>
              <Input
                value={modelForm.name}
                onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })}
                placeholder="e.g. Ambassador 4 Hub motor | Belt drive | Foot brake"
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
                  <SelectItem value="Sport / Commuter">Sport / Commuter</SelectItem>
                  <SelectItem value="Sport / Trekking">Sport / Trekking</SelectItem>
                  <SelectItem value="Cargo / Family">Cargo / Family</SelectItem>
                  <SelectItem value="Cargo / Commercial">Cargo / Commercial</SelectItem>
                  <SelectItem value="Folding / Compact">Folding / Compact</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Retail Price (SEK)</Label>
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
                placeholder="e.g. Hub motor or Mid motor"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Driveline</Label>
              <Input
                value={modelForm.driveline}
                onChange={(e) => setModelForm({ ...modelForm, driveline: e.target.value })}
                placeholder="e.g. Chain or Belt drive"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Brake Type</Label>
              <Input
                value={modelForm.brake_type}
                onChange={(e) => setModelForm({ ...modelForm, brake_type: e.target.value })}
                placeholder="e.g. Foot brake, Disc brake"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Photo URL (product image CDN)</Label>
              <Input
                value={modelForm.image_url}
                onChange={(e) => setModelForm({ ...modelForm, image_url: e.target.value })}
                placeholder="https://images.ecoride.com/product-images/..."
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
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              {editingModel ? 'Update Model' : 'Save Model'}
            </Button>{' '}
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
              Assign parts, required build quantities, and manufacturing cost in SEK.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 text-xs">
            <div className="space-y-1.5">
              <Label>Component Name</Label>
              <Input
                value={bomForm.name}
                onChange={(e) => setBomForm({ ...bomForm, name: e.target.value })}
                placeholder="e.g. Shimano Nexus 8-Speed Internal Hub"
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
                  placeholder="e.g. BOM-AMB-TRN-05"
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
                <Label>Unit Cost (SEK)</Label>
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
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              {editingBom ? 'Update Component' : 'Add Component'}
            </Button>{' '}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default BikeModelsPage
