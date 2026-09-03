import React, { useState, useEffect } from 'react'
import {
  AlertTriangle,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  DollarSign,
  User,
  Layers,
  ArrowRight,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { defectsService, assemblyOrdersService } from '@/services/assembly'
import type {
  DefectRecord,
  AssemblyOrder,
  DefectSeverity,
  DefectStatus,
  DefectType,
  DefectComponent,
} from '@/types/assembly'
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

export default function DefectsPage() {
  const { isLeadOrAbove, user } = useAuth()
  const { toast } = useToast()

  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [componentFilter, setComponentFilter] = useState('all')

  // Create Defect Dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [newDefect, setNewDefect] = useState<{
    order: string
    serial_number: string
    title: string
    defect_type: DefectType
    component: DefectComponent
    severity: DefectSeverity
    description: string
    observations: string
    scrap_cost_sek: number
    assigned_to: string
  }>({
    order: '',
    serial_number: '',
    title: '',
    defect_type: 'assembly',
    component: 'frame',
    severity: 'medium',
    description: '',
    observations: '',
    scrap_cost_sek: 0,
    assigned_to: '',
  })

  // Resolve Dialog
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false)
  const [selectedDefectForResolve, setSelectedDefectForResolve] = useState<DefectRecord | null>(
    null,
  )
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [scrapCost, setScrapCost] = useState(0)

  // View Defect Detail Dialog
  const [detailDefect, setDetailDefect] = useState<DefectRecord | null>(null)

  const loadData = async () => {
    try {
      const [defectList, orderList] = await Promise.all([
        defectsService.getAll(),
        assemblyOrdersService.getAll(),
      ])
      setDefects(defectList)
      setOrders(orderList)
    } catch (err) {
      console.error('Failed to load defects data:', err)
      toast({
        title: 'Error loading defects',
        description: 'Could not fetch records.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Filtered defects
  const filteredDefects = defects.filter((d) => {
    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q) ||
      (d.serial_number && d.serial_number.toLowerCase().includes(q)) ||
      (d.reported_by && d.reported_by.toLowerCase().includes(q))
    const matchesSeverity = severityFilter === 'all' || d.severity === severityFilter
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter
    const matchesComponent = componentFilter === 'all' || d.component === componentFilter
    return matchesSearch && matchesSeverity && matchesStatus && matchesComponent
  })

  // Create Defect
  const handleCreateDefect = async () => {
    try {
      const created = await defectsService.create({
        ...newDefect,
        status: 'open',
        reported_by: user?.name || user?.email || 'Assembly Worker',
      })
      setDefects([created, ...defects])
      setCreateDialogOpen(false)
      toast({
        title: 'Defect Logged',
        description: `Defect #${created.id.slice(-4)} registered successfully.`,
      })
    } catch (err) {
      toast({
        title: 'Error logging defect',
        description: 'Failed to create defect record.',
        variant: 'destructive',
      })
    }
  }

  // Resolve Defect
  const handleResolveDefect = async () => {
    if (!selectedDefectForResolve) return
    try {
      const updated = await defectsService.resolveDefect(
        selectedDefectForResolve.id,
        resolutionNotes,
        scrapCost,
      )
      setDefects(defects.map((d) => (d.id === updated.id ? updated : d)))
      setResolveDialogOpen(false)
      setSelectedDefectForResolve(null)
      toast({
        title: 'Defect Resolved',
        description: 'Resolution notes and scrap costs have been recorded.',
      })
    } catch (err) {
      toast({
        title: 'Error resolving defect',
        description: 'Failed to update status.',
        variant: 'destructive',
      })
    }
  }

  // Badges & Status helpers
  const getSeverityBadge = (sev: DefectSeverity) => {
    switch (sev) {
      case 'critical':
        return (
          <Badge className="bg-rose-100 text-rose-800 border-rose-300 font-semibold text-[11px]">
            Critical
          </Badge>
        )
      case 'high':
        return (
          <Badge className="bg-orange-100 text-orange-800 border-orange-300 font-semibold text-[11px]">
            High
          </Badge>
        )
      case 'medium':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-semibold text-[11px]">
            Medium
          </Badge>
        )
      case 'low':
      default:
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold text-[11px]">
            Low
          </Badge>
        )
    }
  }

  const getStatusBadge = (st: DefectStatus) => {
    switch (st) {
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Resolved
          </span>
        )
      case 'in_review':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3 text-blue-600" /> In Review
          </span>
        )
      case 'scrapped':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
            <XCircle className="w-3 h-3 text-red-600" /> Scrapped
          </span>
        )
      case 'open':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            <AlertTriangle className="w-3 h-3 text-amber-600" /> Open
          </span>
        )
    }
  }

  // Summary counts
  const totalOpen = defects.filter((d) => d.status === 'open' || d.status === 'in_review').length
  const totalCritical = defects.filter(
    (d) => d.severity === 'critical' && d.status !== 'resolved',
  ).length
  const totalScrapCost = defects.reduce((sum, d) => sum + (d.scrap_cost_sek || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-600" /> Quality Control & Defect Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tracking manufacturing anomalies, assembly tolerances, scrap materials, and audit
            history
          </p>
        </div>

        <Button
          onClick={() => {
            setNewDefect({
              order: orders[0]?.id || '',
              serial_number: `SN-${Date.now().toString().slice(-6)}`,
              title: '',
              defect_type: 'assembly',
              component: 'brakes',
              severity: 'medium',
              description: '',
              observations: '',
              scrap_cost_sek: 0,
              assigned_to: '',
            })
            setCreateDialogOpen(true)
          }}
          className="bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-xs shadow-xs"
        >
          <Plus className="w-4 h-4 mr-1.5" /> Log New Defect
        </Button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Active / In-Review Defects
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{totalOpen}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Critical Severity Alerts
              </p>
              <p className="text-2xl font-bold text-rose-600 mt-1">{totalCritical}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Total Scrap Material Cost
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {totalScrapCost.toLocaleString()} Kr
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              type="text"
              placeholder="Search title, serial, reporter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 bg-gray-50 border-gray-200 focus-visible:ring-1 focus-visible:ring-[#16A34A]"
            />
          </div>

          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="h-9 text-xs bg-gray-50 border-gray-200">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 text-xs bg-gray-50 border-gray-200">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="scrapped">Scrapped</SelectItem>
            </SelectContent>
          </Select>

          <Select value={componentFilter} onValueChange={setComponentFilter}>
            <SelectTrigger className="h-9 text-xs bg-gray-50 border-gray-200">
              <SelectValue placeholder="Component" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Components</SelectItem>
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
      </div>

      {/* Defects List */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">Loading defect records...</div>
        ) : filteredDefects.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No defect records matching current filters.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredDefects.map((defect) => (
              <div
                key={defect.id}
                className="p-4 sm:p-5 hover:bg-gray-50/80 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {getSeverityBadge(defect.severity)}
                    {getStatusBadge(defect.status)}
                    <span className="text-[11px] font-mono bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      {defect.serial_number || 'No S/N'}
                    </span>
                    <span className="text-[11px] uppercase font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {defect.component}
                    </span>
                    <span className="text-xs text-gray-400">
                      • {new Date(defect.created).toLocaleDateString()}
                    </span>
                  </div>

                  <h3
                    onClick={() => setDetailDefect(defect)}
                    className="font-bold text-gray-900 text-sm hover:text-emerald-700 cursor-pointer"
                  >
                    {defect.title}
                  </h3>

                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {defect.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-gray-500 pt-1">
                    <span>
                      Reported by: <strong className="text-gray-700">{defect.reported_by}</strong>
                    </span>
                    {defect.assigned_to && (
                      <span>
                        Assigned to: <strong className="text-gray-700">{defect.assigned_to}</strong>
                      </span>
                    )}
                    {defect.scrap_cost_sek ? (
                      <span className="text-rose-600 font-semibold">
                        Scrap cost: {defect.scrap_cost_sek.toLocaleString()} SEK
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailDefect(defect)}
                    className="text-xs h-8 border-gray-200"
                  >
                    Details
                  </Button>

                  {defect.status !== 'resolved' && isLeadOrAbove && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedDefectForResolve(defect)
                        setResolutionNotes(defect.resolution_notes || '')
                        setScrapCost(defect.scrap_cost_sek || 0)
                        setResolveDialogOpen(true)
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Resolve
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Log Defect Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Log Assembly or Component Defect</DialogTitle>
            <DialogDescription>
              Record quality defect observed at workstation during bike assembly.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1.5">
              <Label>Defect Title / Summary</Label>
              <Input
                value={newDefect.title}
                onChange={(e) => setNewDefect({ ...newDefect, title: e.target.value })}
                placeholder="e.g. Brake Caliper Misalignment & Pad Rubbing"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Affected Component</Label>
                <Select
                  value={newDefect.component}
                  onValueChange={(val: DefectComponent) =>
                    setNewDefect({ ...newDefect, component: val })
                  }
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
                <Label>Severity</Label>
                <Select
                  value={newDefect.severity}
                  onValueChange={(val: DefectSeverity) =>
                    setNewDefect({ ...newDefect, severity: val })
                  }
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Defect Type</Label>
                <Select
                  value={newDefect.defect_type}
                  onValueChange={(val: DefectType) =>
                    setNewDefect({ ...newDefect, defect_type: val })
                  }
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assembly">Assembly Workstation</SelectItem>
                    <SelectItem value="manufacturing">Supplier / Manufacturing</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Serial Number</Label>
                <Input
                  value={newDefect.serial_number}
                  onChange={(e) => setNewDefect({ ...newDefect, serial_number: e.target.value })}
                  placeholder="e.g. SN-ECO-AMB-1002"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={newDefect.description}
                onChange={(e) => setNewDefect({ ...newDefect, description: e.target.value })}
                placeholder="Describe what occurred, root cause, and initial findings..."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Assigned Technician / Lead</Label>
              <Input
                value={newDefect.assigned_to}
                onChange={(e) => setNewDefect({ ...newDefect, assigned_to: e.target.value })}
                placeholder="e.g. Elena Rostova"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateDefect}
              disabled={!newDefect.title.trim() || !newDefect.description.trim()}
              className="bg-[#16A34A] hover:bg-[#15803D] text-white"
            >
              Submit Defect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resolve Defect Dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resolve Quality Defect</DialogTitle>
            <DialogDescription>
              Document corrective actions taken, scrap charges, and final inspection verification.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1.5">
              <Label>Corrective Action & Resolution Notes</Label>
              <Textarea
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Replaced worn disc rotor, recalibrated torque to 45Nm, tested on dynamometer..."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Final Scrap Material Cost (Kr)</Label>
              <Input
                type="number"
                min={0}
                value={scrapCost}
                onChange={(e) => setScrapCost(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setResolveDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleResolveDefect}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Mark as Resolved
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      {detailDefect && (
        <Dialog open={Boolean(detailDefect)} onOpenChange={() => setDetailDefect(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-2">
                {getSeverityBadge(detailDefect.severity)}
                {getStatusBadge(detailDefect.status)}
              </div>
              <DialogTitle className="text-base mt-2">{detailDefect.title}</DialogTitle>
              <DialogDescription className="font-mono text-xs">
                Serial: {detailDefect.serial_number || 'N/A'} • Component:{' '}
                <span className="capitalize">{detailDefect.component}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                <span className="font-semibold text-gray-700 block mb-1">Issue Description</span>
                <p className="text-gray-600 leading-relaxed">{detailDefect.description}</p>
              </div>

              {detailDefect.observations && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="font-semibold text-gray-700 block mb-1">Observations</span>
                  <p className="text-gray-600 leading-relaxed">{detailDefect.observations}</p>
                </div>
              )}

              {detailDefect.resolution_notes && (
                <div className="bg-emerald-50/60 p-3 rounded-lg border border-emerald-100">
                  <span className="font-semibold text-emerald-800 block mb-1">
                    Resolution Notes & Corrective Actions
                  </span>
                  <p className="text-emerald-950 leading-relaxed">
                    {detailDefect.resolution_notes}
                  </p>
                  {detailDefect.resolved_at && (
                    <span className="text-[11px] text-emerald-700 block mt-2">
                      Resolved on: {new Date(detailDefect.resolved_at).toLocaleString()}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100 text-gray-600">
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Reported By</span>
                  <span className="font-semibold text-gray-900">{detailDefect.reported_by}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Assigned To</span>
                  <span className="font-semibold text-gray-900">
                    {detailDefect.assigned_to || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Scrap Cost</span>
                  <span className="font-semibold text-gray-900">
                    {(detailDefect.scrap_cost_sek || 0).toLocaleString()} SEK
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 block uppercase">Logged At</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(detailDefect.created).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button size="sm" onClick={() => setDetailDefect(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
