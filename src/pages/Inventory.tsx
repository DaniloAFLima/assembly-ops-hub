import React, { useState, useEffect } from 'react'
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  Minus,
  Check,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react'
import { useRealtime } from '@/hooks/use-realtime'
import { inventoryPartsService, workstationsService } from '@/services/assembly'
import type { InventoryPart, PartCategory, Workstation } from '@/types/assembly'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'

const CATEGORIES: { label: string; value: PartCategory }[] = [
  { label: 'Frame', value: 'frame' },
  { label: 'Motor', value: 'motor' },
  { label: 'Battery', value: 'battery' },
  { label: 'Electronics', value: 'electronics' },
  { label: 'Wheels', value: 'wheels' },
  { label: 'Brakes', value: 'brakes' },
  { label: 'Accessories', value: 'accessories' },
]

export default function Inventory() {
  const { toast } = useToast()
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all') // all | in_stock | low_stock | out_of_stock

  // Add Part Modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [partName, setPartName] = useState('')
  const [sku, setSku] = useState('')
  const [category, setCategory] = useState<PartCategory>('frame')
  const [quantity, setQuantity] = useState(10)
  const [minThreshold, setMinThreshold] = useState(5)
  const [unit, setUnit] = useState('units')
  const [stationLocation, setStationLocation] = useState('')
  const [modalLoading, setModalLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const loadData = async () => {
    try {
      const [allParts, allStations] = await Promise.all([
        inventoryPartsService.getAll(),
        workstationsService.getAll(),
      ])
      setParts(allParts)
      setWorkstations(allStations)
      if (allStations.length > 0 && !stationLocation) {
        setStationLocation(allStations[0].name)
      }
    } catch (err) {
      console.error('Failed to load inventory parts:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime<InventoryPart>('inventory_parts', () => {
    loadData()
  })

  // Quick Inline Quantity Increment / Decrement
  const handleUpdateQuantity = async (part: InventoryPart, delta: number) => {
    const updated = Math.max(0, part.quantity + delta)
    try {
      await inventoryPartsService.updateQuantity(part.id, updated)
      setParts((prev) => prev.map((p) => (p.id === part.id ? { ...p, quantity: updated } : p)))
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to update stock quantity.',
        variant: 'destructive',
      })
    }
  }

  // Create new part
  const handleCreatePart = async (e: React.FormEvent) => {
    e.preventDefault()
    setFieldErrors({})
    setModalLoading(true)

    try {
      await inventoryPartsService.create({
        part_name: partName.trim(),
        sku: sku.trim().toUpperCase(),
        category,
        quantity: Number(quantity),
        min_threshold: Number(minThreshold),
        unit: unit.trim() || 'units',
        station_location: stationLocation || undefined,
      })

      toast({
        title: 'Part created',
        description: `${partName} (SKU: ${sku.toUpperCase()}) added to inventory.`,
      })
      setAddModalOpen(false)
      // reset form
      setPartName('')
      setSku('')
      setQuantity(10)
      setMinThreshold(5)
      loadData()
    } catch (err) {
      console.error('Error creating part:', err)
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        toast({
          title: 'Error',
          description: getErrorMessage(err) || 'Failed to add part to inventory.',
          variant: 'destructive',
        })
      }
    } finally {
      setModalLoading(false)
    }
  }

  // Low stock items
  const lowStockItems = parts.filter((p) => p.quantity <= p.min_threshold)

  // Filtered parts
  const filteredParts = parts.filter((part) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      part.part_name.toLowerCase().includes(q) ||
      part.sku.toLowerCase().includes(q) ||
      (part.station_location && part.station_location.toLowerCase().includes(q))

    const matchesCategory = categoryFilter === 'all' || part.category === categoryFilter

    let matchesStatus = true
    if (statusFilter === 'low_stock') {
      matchesStatus = part.quantity > 0 && part.quantity <= part.min_threshold
    } else if (statusFilter === 'out_of_stock') {
      matchesStatus = part.quantity === 0
    } else if (statusFilter === 'in_stock') {
      matchesStatus = part.quantity > part.min_threshold
    }

    return matchesSearch && matchesCategory && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Inventory Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Tracking {parts.length} distinct parts and e-bike sub-assemblies across facility
          </p>
        </div>
        <Button
          onClick={() => {
            setSku(`PRT-${Math.floor(100 + Math.random() * 900)}`)
            setAddModalOpen(true)
          }}
          className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-sm shadow-xs"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Part
        </Button>
      </div>

      {/* Low Stock Overlay / Banner */}
      {lowStockItems.length > 0 && (
        <div
          onClick={() => setStatusFilter('low_stock')}
          className="p-4 bg-neutral-100 border border-neutral-300 rounded-xl cursor-pointer hover:bg-neutral-200 transition flex items-center justify-between text-neutral-900 font-mono"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-black">
                Low Stock Warning
              </p>
              <p className="text-xs text-neutral-700">
                ⚠ <strong>{lowStockItems.length} parts</strong> are currently below their minimum
                stock threshold. Click to filter and review replenishment.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-black underline">Filter Low Stock →</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-300 shadow-xs space-y-3 font-mono">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <Input
              type="text"
              placeholder="Search part name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black"
            />
          </div>

          {/* Category Dropdown */}
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-9 text-xs bg-neutral-100 border-neutral-300 focus:ring-1 focus:ring-black">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Stock Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 text-xs bg-neutral-100 border-neutral-300 focus:ring-1 focus:ring-black">
              <SelectValue placeholder="All Stock Levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="in_stock">In Stock (Normal)</SelectItem>
              <SelectItem value="low_stock">Low Stock (At/Below Min)</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock (0)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(search || categoryFilter !== 'all' || statusFilter !== 'all') && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500">
              Showing {filteredParts.length} of {parts.length} parts
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('')
                setCategoryFilter('all')
                setStatusFilter('all')
              }}
              className="text-xs text-neutral-800 hover:text-black hover:bg-neutral-100 h-7 px-2 font-mono"
            >
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* Inventory Table (Desktop) */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50/80 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Part SKU</th>
              <th className="py-3 px-4 font-semibold">Part Name</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold text-center">In Stock</th>
              <th className="py-3 px-4 font-semibold">Min Threshold</th>
              <th className="py-3 px-4 font-semibold">Station Location</th>
              <th className="py-3 px-4 font-semibold text-right">Quick Steppers</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredParts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs text-gray-500">
                  No parts found matching your criteria.
                </td>
              </tr>
            ) : (
              filteredParts.map((part) => {
                const isOutOfStock = part.quantity === 0
                const isLowStock = part.quantity > 0 && part.quantity <= part.min_threshold

                return (
                  <tr key={part.id} className="hover:bg-gray-50 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-gray-700">
                      {part.sku}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-900">{part.part_name}</td>
                    <td className="py-3.5 px-4">
                      <span className="capitalize text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                        {part.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-sm font-bold px-2.5 py-1 rounded-md inline-block font-mono ${
                          isOutOfStock
                            ? 'bg-black text-white'
                            : isLowStock
                              ? 'bg-neutral-300 text-black'
                              : 'bg-neutral-100 text-neutral-900 border border-neutral-300'
                        }`}
                      >
                        {part.quantity} {part.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 font-mono">
                      {part.min_threshold} {part.unit}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 font-mono">
                      {part.station_location || 'General Storage'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 bg-neutral-100 border border-neutral-300 rounded-lg p-0.5 font-mono">
                        <button
                          onClick={() => handleUpdateQuantity(part, -1)}
                          className="w-7 h-7 rounded hover:bg-neutral-200 text-neutral-700 flex items-center justify-center transition"
                          title="Decrease by 1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-mono font-bold px-1.5 min-w-[28px] text-center">
                          {part.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateQuantity(part, 1)}
                          className="w-7 h-7 rounded hover:bg-neutral-200 text-neutral-700 flex items-center justify-center transition"
                          title="Increase by 1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Inventory Mobile Cards */}
      <div className="md:hidden space-y-3 font-mono">
        {filteredParts.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500 bg-white rounded-xl border border-neutral-300 font-mono">
            No parts found matching your criteria.
          </div>
        ) : (
          filteredParts.map((part) => {
            const isOutOfStock = part.quantity === 0
            const isLowStock = part.quantity > 0 && part.quantity <= part.min_threshold

            return (
              <Card key={part.id} className="border-neutral-300 shadow-xs bg-white font-mono">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-neutral-600">
                        {part.sku}
                      </span>
                      <h3 className="font-bold text-sm text-neutral-900 mt-0.5 font-sans">
                        {part.part_name}
                      </h3>
                      <p className="text-xs text-neutral-500 capitalize">
                        Category: {part.category} • Location: {part.station_location || 'Central'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                        isOutOfStock
                          ? 'bg-black text-white'
                          : isLowStock
                            ? 'bg-neutral-300 text-black'
                            : 'bg-neutral-100 text-black border border-neutral-300'
                      }`}
                    >
                      {part.quantity} {part.unit}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-500">
                      Min Threshold: {part.min_threshold} {part.unit}
                    </span>
                    <div className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg p-0.5">
                      <button
                        onClick={() => handleUpdateQuantity(part, -1)}
                        className="w-7 h-7 rounded hover:bg-gray-200 text-gray-700 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-mono font-bold px-1.5">{part.quantity}</span>
                      <button
                        onClick={() => handleUpdateQuantity(part, 1)}
                        className="w-7 h-7 rounded hover:bg-gray-200 text-gray-700 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Add Part Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreatePart}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-gray-900">
                Add Inventory Part
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Register a new e-bike component or subassembly in the BOM catalog
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="part_name" className="text-xs font-semibold text-gray-700">
                  Part Name *
                </Label>
                <Input
                  id="part_name"
                  required
                  placeholder="e.g. Hydraulic Brake Lever Left"
                  value={partName}
                  onChange={(e) => setPartName(e.target.value)}
                  className={`h-9 text-xs ${fieldErrors.part_name ? 'border-black ring-1 ring-black' : ''}`}
                />
                {fieldErrors.part_name && (
                  <p className="text-[11px] text-neutral-900 font-medium font-mono">
                    {fieldErrors.part_name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sku" className="text-xs font-semibold text-gray-700">
                    SKU Code *
                  </Label>
                  <Input
                    id="sku"
                    required
                    placeholder="e.g. BRK-409"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    className={`h-9 text-xs font-mono uppercase ${fieldErrors.sku ? 'border-black ring-1 ring-black' : ''}`}
                  />
                  {fieldErrors.sku && (
                    <p className="text-[11px] text-neutral-900 font-medium font-mono">
                      {fieldErrors.sku}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700">Category *</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as PartCategory)}>
                    <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="qty" className="text-xs font-semibold text-gray-700">
                    Initial Stock *
                  </Label>
                  <Input
                    id="qty"
                    type="number"
                    min={0}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="threshold" className="text-xs font-semibold text-gray-700">
                    Min Threshold *
                  </Label>
                  <Input
                    id="threshold"
                    type="number"
                    min={0}
                    required
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="unit" className="text-xs font-semibold text-gray-700">
                    Unit
                  </Label>
                  <Input
                    id="unit"
                    placeholder="units, pairs"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Workstation Location</Label>
                <Select value={stationLocation} onValueChange={setStationLocation}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue placeholder="Select station location" />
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
                disabled={modalLoading}
                size="sm"
                className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
              >
                {modalLoading ? 'Saving...' : 'Add Part to Catalog'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
