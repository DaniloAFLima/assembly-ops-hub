import React, { useState, useEffect, useMemo } from 'react'
import {
  AlertTriangle,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  DollarSign,
  ShieldAlert,
  Trash2,
  FileSpreadsheet,
  Layers,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Calendar,
  User,
  Wrench,
} from 'lucide-react'
import { defectsService, assemblyOrdersService, scrapRecordsService } from '@/services/assembly'
import type {
  DefectRecord,
  AssemblyOrder,
  ScrapRecord,
  DefectSeverity,
  DefectStatus,
  DefectType,
  DefectComponent,
  ScrapReason,
} from '@/types/assembly'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

// Standard hourly labor cost base used across EcoRide (29,000 SEK / 168h)
export const HOURLY_RATE_SEK = 172.6

export default function DefectsPage() {
  const { isLeadOrAbove, user } = useAuth()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<'defects' | 'scrap'>('defects')
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [scrapRecords, setScrapRecords] = useState<ScrapRecord[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [loading, setLoading] = useState(true)

  // Defects Filters
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [componentFilter, setComponentFilter] = useState('all')

  // Scrap Filters
  const [scrapSearch, setScrapSearch] = useState('')
  const [scrapComponentFilter, setScrapComponentFilter] = useState('all')
  const [scrapReasonFilter, setScrapReasonFilter] = useState('all')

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

  // Resolve Dialog (with manual resolution time tracking)
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false)
  const [selectedDefectForResolve, setSelectedDefectForResolve] = useState<DefectRecord | null>(
    null,
  )
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [resolveScrapCost, setResolveScrapCost] = useState(0)
  const [resolveHoursInput, setResolveHoursInput] = useState('')
  const [resolveStartedAt, setResolveStartedAt] = useState('')
  const [resolveEndedAt, setResolveEndedAt] = useState('')

  // Create Independent Scrap Record Dialog
  const [createScrapDialogOpen, setCreateScrapDialogOpen] = useState(false)
  const [newScrap, setNewScrap] = useState<{
    component: DefectComponent
    quantity: number
    reason: ScrapReason
    material_cost_sek: number
    notes: string
    assembly_order: string
    defect: string
  }>({
    component: 'frame',
    quantity: 1,
    reason: 'production_scrap',
    material_cost_sek: 0,
    notes: '',
    assembly_order: '',
    defect: '',
  })

  // View Defect Detail Dialog
  const [detailDefect, setDetailDefect] = useState<DefectRecord | null>(null)

  const loadData = async () => {
    try {
      const [defectList, scrapList, orderList] = await Promise.all([
        defectsService.getAll(),
        scrapRecordsService.getAll(),
        assemblyOrdersService.getAll(),
      ])
      setDefects(defectList)
      setScrapRecords(scrapList)
      setOrders(orderList)
    } catch (err) {
      console.error('Failed to load defects and scrap data:', err)
      toast({
        title: 'Error loading records',
        description: 'Could not fetch defects or scrap data.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Calculate resolution hours helper
  const calculateHoursFromDates = (startIso: string, endIso: string): number => {
    if (!startIso || !endIso) return 0
    const start = new Date(startIso).getTime()
    const end = new Date(endIso).getTime()
    if (isNaN(start) || isNaN(end) || end <= start) return 0
    const diffHours = (end - start) / (1000 * 60 * 60)
    return Number(diffHours.toFixed(2))
  }

  // Handle start/end datetime change in resolve dialog to infer hours
  const handleDateTimeChange = (newStart: string, newEnd: string) => {
    setResolveStartedAt(newStart)
    setResolveEndedAt(newEnd)
    if (newStart && newEnd) {
      const calculated = calculateHoursFromDates(newStart, newEnd)
      if (calculated > 0) {
        setResolveHoursInput(calculated.toString())
      }
    }
  }

  // Handle manual direct hours input change in resolve dialog
  const handleHoursInputChange = (val: string) => {
    setResolveHoursInput(val)
    const parsed = parseFloat(val)
    if (!isNaN(parsed) && parsed > 0 && !resolveEndedAt) {
      // Infer start & end timestamps from now if empty
      const end = new Date()
      const start = new Date(end.getTime() - parsed * 60 * 60 * 1000)
      setResolveStartedAt(start.toISOString().slice(0, 16))
      setResolveEndedAt(end.toISOString().slice(0, 16))
    }
  }

  // Calculated live rework cost for the resolve dialog
  const currentResolveHours = useMemo(() => {
    const direct = parseFloat(resolveHoursInput)
    if (!isNaN(direct) && direct > 0) return direct
    return calculateHoursFromDates(resolveStartedAt, resolveEndedAt)
  }, [resolveHoursInput, resolveStartedAt, resolveEndedAt])

  const calculatedReworkCostSek = Math.round(currentResolveHours * HOURLY_RATE_SEK)

  // Total metrics calculations
  const totalOpen = defects.filter((d) => d.status === 'open' || d.status === 'in_review').length
  const totalCritical = defects.filter(
    (d) => d.severity === 'critical' && d.status !== 'resolved',
  ).length

  // Total Resolution Time (Hours) from all defects
  const totalResolutionHours = useMemo(() => {
    return defects.reduce((sum, d) => {
      if (typeof d.rework_hours === 'number' && d.rework_hours > 0) {
        return sum + d.rework_hours
      }
      if (d.resolution_started_at && d.resolution_ended_at) {
        return sum + calculateHoursFromDates(d.resolution_started_at, d.resolution_ended_at)
      }
      return sum
    }, 0)
  }, [defects])

  // Total Rework Cost (SEK) from all defects
  const totalReworkCostSek = useMemo(() => {
    return defects.reduce((sum, d) => {
      if (typeof d.rework_cost_sek === 'number' && d.rework_cost_sek > 0) {
        return sum + d.rework_cost_sek
      }
      if (typeof d.rework_hours === 'number' && d.rework_hours > 0) {
        return sum + Math.round(d.rework_hours * HOURLY_RATE_SEK)
      }
      return sum
    }, 0)
  }, [defects])

  // Scrap cost from defects
  const defectsScrapCostSek = useMemo(() => {
    return defects.reduce((sum, d) => sum + (d.scrap_cost_sek || 0), 0)
  }, [defects])

  // Scrap cost from independent scrap_records
  const independentScrapCostSek = useMemo(() => {
    return scrapRecords.reduce((sum, s) => sum + (s.material_cost_sek || 0), 0)
  }, [scrapRecords])

  // Consolidated Total Material Scrap Cost
  const totalMaterialScrapCostSek = defectsScrapCostSek + independentScrapCostSek

  // Total Cost of Non-Quality = Total Rework Cost + Total Material Scrap Cost
  const totalCostOfNonQualitySek = totalReworkCostSek + totalMaterialScrapCostSek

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

  // Filtered scrap records
  const filteredScrapRecords = scrapRecords.filter((s) => {
    const q = scrapSearch.toLowerCase()
    const matchesSearch =
      !q ||
      s.component.toLowerCase().includes(q) ||
      s.reason.toLowerCase().includes(q) ||
      (s.notes && s.notes.toLowerCase().includes(q)) ||
      (s.recorded_by && s.recorded_by.toLowerCase().includes(q))
    const matchesComponent = scrapComponentFilter === 'all' || s.component === scrapComponentFilter
    const matchesReason = scrapReasonFilter === 'all' || s.reason === scrapReasonFilter
    return matchesSearch && matchesComponent && matchesReason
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

  // Open Resolve Dialog
  const handleOpenResolveDialog = (defect: DefectRecord) => {
    setSelectedDefectForResolve(defect)
    setResolutionNotes(defect.resolution_notes || '')
    setResolveScrapCost(defect.scrap_cost_sek || 0)
    setResolveHoursInput(defect.rework_hours ? defect.rework_hours.toString() : '')
    setResolveStartedAt(
      defect.resolution_started_at ? defect.resolution_started_at.slice(0, 16) : '',
    )
    setResolveEndedAt(defect.resolution_ended_at ? defect.resolution_ended_at.slice(0, 16) : '')
    setResolveDialogOpen(true)
  }

  // Resolve Defect
  const handleResolveDefect = async () => {
    if (!selectedDefectForResolve) return
    try {
      const reworkHrs = currentResolveHours > 0 ? currentResolveHours : undefined
      const reworkCost =
        reworkHrs !== undefined ? Math.round(reworkHrs * HOURLY_RATE_SEK) : undefined

      const updated = await defectsService.resolveDefect(
        selectedDefectForResolve.id,
        resolutionNotes,
        resolveScrapCost,
        {
          resolution_started_at: resolveStartedAt
            ? new Date(resolveStartedAt).toISOString()
            : undefined,
          resolution_ended_at: resolveEndedAt ? new Date(resolveEndedAt).toISOString() : undefined,
          rework_hours: reworkHrs,
          rework_cost_sek: reworkCost,
        },
      )
      setDefects(defects.map((d) => (d.id === updated.id ? updated : d)))
      setResolveDialogOpen(false)
      setSelectedDefectForResolve(null)
      toast({
        title: 'Defect Resolved',
        description: `Resolution recorded: ${reworkHrs || 0}h rework (${(reworkCost || 0).toLocaleString()} SEK) + ${resolveScrapCost.toLocaleString()} SEK scrap.`,
      })
    } catch (err) {
      toast({
        title: 'Error resolving defect',
        description: 'Failed to update status.',
        variant: 'destructive',
      })
    }
  }

  // Create Independent Scrap Record
  const handleCreateScrapRecord = async () => {
    try {
      const payload: Partial<ScrapRecord> = {
        component: newScrap.component,
        quantity: Math.max(1, Number(newScrap.quantity)),
        reason: newScrap.reason,
        material_cost_sek: Math.max(0, Number(newScrap.material_cost_sek)),
        notes: newScrap.notes,
        assembly_order: newScrap.assembly_order || undefined,
        defect: newScrap.defect || undefined,
        recorded_by: user?.name || user?.email || 'Shop Floor Supervisor',
        is_simulation: false,
      }
      const created = await scrapRecordsService.create(payload)
      setScrapRecords([created, ...scrapRecords])
      setCreateScrapDialogOpen(false)
      toast({
        title: 'Scrap Logged',
        description: `Scrapped ${created.quantity}x ${created.component} (${created.material_cost_sek.toLocaleString()} SEK).`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error saving scrap record',
        description: 'Failed to record scrapped part.',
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

  const getScrapReasonLabel = (reason: ScrapReason) => {
    switch (reason) {
      case 'damaged':
        return 'Damaged'
      case 'obsolete':
        return 'Obsolete'
      case 'received_damaged':
        return 'Received Damaged'
      case 'production_scrap':
        return 'Production Scrap'
      case 'other':
      default:
        return 'Other'
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-600" /> Quality Control & Defect Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tracking manufacturing anomalies, rework resolution hours, scrap materials, and total
            cost of non-quality.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'defects' ? (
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
          ) : (
            isLeadOrAbove && (
              <Button
                onClick={() => {
                  setNewScrap({
                    component: 'frame',
                    quantity: 1,
                    reason: 'production_scrap',
                    material_cost_sek: 0,
                    notes: '',
                    assembly_order: '',
                    defect: '',
                  })
                  setCreateScrapDialogOpen(true)
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Record Discarded Part
              </Button>
            )
          )}
        </div>
      </div>

      {/* HIGHLIGHT CONSOLIDATED KPI CARD — Total Cost of Non-Quality */}
      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-rose-50/80 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Consolidated Quality Cost KPI
              </p>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Total Cost of Non-Quality:{' '}
              <span className="text-rose-700 font-black">
                {totalCostOfNonQualitySek.toLocaleString()} SEK
              </span>
            </h2>
            <p className="text-xs text-amber-950/80 leading-relaxed max-w-2xl">
              Combined cost of rework labor (<strong>{totalResolutionHours.toFixed(1)}h</strong> @{' '}
              {HOURLY_RATE_SEK.toFixed(1)} SEK/h ={' '}
              <strong>{totalReworkCostSek.toLocaleString()} SEK</strong>) + total material scrap (
              <strong>{totalMaterialScrapCostSek.toLocaleString()} SEK</strong>).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/80 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-amber-200 shadow-xs text-right">
              <span className="text-[10px] uppercase font-bold text-gray-500 block">
                Total Rework Cost
              </span>
              <span className="text-base font-bold text-gray-900">
                {totalReworkCostSek.toLocaleString()} SEK
              </span>
            </div>
            <div className="bg-white/80 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-amber-200 shadow-xs text-right">
              <span className="text-[10px] uppercase font-bold text-gray-500 block">
                Total Scrap Cost
              </span>
              <span className="text-base font-bold text-rose-700">
                {totalMaterialScrapCostSek.toLocaleString()} SEK
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Row (4 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Active Defects */}
        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Active / In-Review
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-gray-900">{totalOpen}</span>
                <span className="text-xs text-gray-500">defects</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Critical Severity */}
        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Critical Alerts
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-rose-600">{totalCritical}</span>
                <span className="text-xs text-rose-700 font-medium">requires lead</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Total Resolution Time */}
        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Total Resolution Time
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-gray-900">
                  {totalResolutionHours.toFixed(1)}h
                </span>
                <span className="text-xs text-gray-500">logged rework</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Wrench className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Total Rework Labor Cost */}
        <Card className="border-gray-200 bg-white shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Total Rework Cost
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-emerald-700">
                  {totalReworkCostSek.toLocaleString()}
                </span>
                <span className="text-xs text-gray-500">SEK (172.6 Kr/h)</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Defects vs Scrap Records */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'defects' | 'scrap')}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
          <TabsList className="bg-gray-100 p-1">
            <TabsTrigger value="defects" className="text-xs px-4 py-1.5 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5 mr-1.5" />
              Defects & Corrective Actions ({defects.length})
            </TabsTrigger>
            <TabsTrigger value="scrap" className="text-xs px-4 py-1.5 font-semibold">
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Scrapped Parts Register ({scrapRecords.length})
            </TabsTrigger>
          </TabsList>

          <span className="text-xs text-gray-500">
            {activeTab === 'defects'
              ? `${filteredDefects.length} defect records shown`
              : `${filteredScrapRecords.length} scrap events shown`}
          </span>
        </div>

        {/* TAB 1: DEFECTS LIST */}
        <TabsContent value="defects" className="space-y-4 mt-0">
          {/* Defects Filters */}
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
              <div className="p-12 text-center text-xs text-gray-500">
                Loading defect records...
              </div>
            ) : filteredDefects.length === 0 ? (
              <div className="p-12 text-center text-xs text-gray-500">
                No defect records matching current filters.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredDefects.map((defect) => {
                  const reworkHrs =
                    typeof defect.rework_hours === 'number'
                      ? defect.rework_hours
                      : defect.resolution_started_at && defect.resolution_ended_at
                        ? calculateHoursFromDates(
                            defect.resolution_started_at,
                            defect.resolution_ended_at,
                          )
                        : 0
                  const reworkCost =
                    typeof defect.rework_cost_sek === 'number'
                      ? defect.rework_cost_sek
                      : Math.round(reworkHrs * HOURLY_RATE_SEK)

                  return (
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
                            Reported by:{' '}
                            <strong className="text-gray-700">{defect.reported_by}</strong>
                          </span>
                          {defect.assigned_to && (
                            <span>
                              Assigned to:{' '}
                              <strong className="text-gray-700">{defect.assigned_to}</strong>
                            </span>
                          )}
                          {reworkHrs > 0 && (
                            <span className="text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                              Rework: {reworkHrs}h ({reworkCost.toLocaleString()} SEK)
                            </span>
                          )}
                          {defect.scrap_cost_sek ? (
                            <span className="text-rose-600 font-semibold bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                              Scrap: {defect.scrap_cost_sek.toLocaleString()} SEK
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
                            onClick={() => handleOpenResolveDialog(defect)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* TAB 2: SCRAP RECORDS REGISTER */}
        <TabsContent value="scrap" className="space-y-4 mt-0">
          {/* Scrap Filters */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search reason, component, notes..."
                  value={scrapSearch}
                  onChange={(e) => setScrapSearch(e.target.value)}
                  className="pl-9 text-xs h-9 bg-gray-50 border-gray-200 focus-visible:ring-1 focus-visible:ring-[#16A34A]"
                />
              </div>

              <Select value={scrapComponentFilter} onValueChange={setScrapComponentFilter}>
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

              <Select value={scrapReasonFilter} onValueChange={setScrapReasonFilter}>
                <SelectTrigger className="h-9 text-xs bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Scrap Reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Reasons</SelectItem>
                  <SelectItem value="production_scrap">Production Scrap</SelectItem>
                  <SelectItem value="damaged">Damaged in Handling</SelectItem>
                  <SelectItem value="received_damaged">Received Damaged (Supplier)</SelectItem>
                  <SelectItem value="obsolete">Obsolete</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Scrap Records Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs text-gray-500">Loading scrap records...</div>
            ) : filteredScrapRecords.length === 0 ? (
              <div className="p-12 text-center text-xs text-gray-500">
                No scrapped parts logged. Click &quot;Record Discarded Part&quot; to register scrap.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50/80 uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold">Component</th>
                      <th className="py-3 px-4 font-semibold">Qty</th>
                      <th className="py-3 px-4 font-semibold">Reason</th>
                      <th className="py-3 px-4 font-semibold">Material Cost (SEK)</th>
                      <th className="py-3 px-4 font-semibold">Recorded By</th>
                      <th className="py-3 px-4 font-semibold">Notes / Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredScrapRecords.map((scrap) => (
                      <tr key={scrap.id} className="hover:bg-gray-50/80 transition">
                        <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                          {new Date(scrap.created).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-800 uppercase">
                          {scrap.component}
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-900">{scrap.quantity}x</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            {getScrapReasonLabel(scrap.reason)}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-rose-700">
                          {scrap.material_cost_sek.toLocaleString()} SEK
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {scrap.recorded_by || 'Operator'}
                        </td>
                        <td className="py-3 px-4 text-gray-500 max-w-xs truncate">
                          {scrap.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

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

      {/* Resolve Defect Dialog (with resolution time inputs & live rework cost) */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resolve Quality Defect</DialogTitle>
            <DialogDescription>
              Document corrective actions, resolution rework time, and scrap costs.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label>Corrective Action & Resolution Notes</Label>
              <Textarea
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Replaced worn disc rotor, recalibrated torque to 45Nm, retested on bench..."
              />
            </div>

            {/* Rework Time Inputs: manual direct hours OR start/end dates */}
            <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-700" /> Rework Resolution Time Tracking
                </span>
                <span className="text-[11px] text-blue-700 font-medium">172.6 SEK/h standard</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Rework Started At (Date/Time)</Label>
                  <Input
                    type="datetime-local"
                    value={resolveStartedAt}
                    onChange={(e) => handleDateTimeChange(e.target.value, resolveEndedAt)}
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Rework Ended At (Date/Time)</Label>
                  <Input
                    type="datetime-local"
                    value={resolveEndedAt}
                    onChange={(e) => handleDateTimeChange(resolveStartedAt, e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <Label className="text-[11px]">Or direct total hours (e.g. 1.5):</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="e.g. 1.5"
                    value={resolveHoursInput}
                    onChange={(e) => handleHoursInputChange(e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                </div>

                <div className="text-right bg-white px-3 py-1.5 rounded-lg border border-blue-200">
                  <span className="text-[10px] text-gray-500 uppercase block font-semibold">
                    Calculated Rework Cost
                  </span>
                  <span className="text-sm font-bold text-blue-900">
                    {calculatedReworkCostSek.toLocaleString()} SEK
                  </span>
                  <span className="text-[10px] text-gray-500 block">
                    ({currentResolveHours.toFixed(1)}h @ 172.6 Kr)
                  </span>
                </div>
              </div>
            </div>

            {/* Scrap material cost input */}
            <div className="space-y-1.5">
              <Label>Scrap Material Cost (SEK) — if component was written off</Label>
              <Input
                type="number"
                min={0}
                value={resolveScrapCost}
                onChange={(e) => setResolveScrapCost(parseFloat(e.target.value) || 0)}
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
              Confirm Resolution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Independent Scrap Dialog */}
      <Dialog open={createScrapDialogOpen} onOpenChange={setCreateScrapDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Discarded / Scrapped Part</DialogTitle>
            <DialogDescription>
              Log an independent scrap record for discarded components (no stock deduction
              required).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Component</Label>
                <Select
                  value={newScrap.component}
                  onValueChange={(val: DefectComponent) =>
                    setNewScrap({ ...newScrap, component: val })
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
                <Label>Quantity Discarded</Label>
                <Input
                  type="number"
                  min={1}
                  value={newScrap.quantity}
                  onChange={(e) =>
                    setNewScrap({ ...newScrap, quantity: parseInt(e.target.value) || 1 })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Scrap Reason</Label>
                <Select
                  value={newScrap.reason}
                  onValueChange={(val: ScrapReason) => setNewScrap({ ...newScrap, reason: val })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="production_scrap">Production Scrap</SelectItem>
                    <SelectItem value="damaged">Damaged in Handling</SelectItem>
                    <SelectItem value="received_damaged">Received Damaged (Supplier)</SelectItem>
                    <SelectItem value="obsolete">Obsolete</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Material Cost (SEK)</Label>
                <Input
                  type="number"
                  min={0}
                  value={newScrap.material_cost_sek}
                  onChange={(e) =>
                    setNewScrap({ ...newScrap, material_cost_sek: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Optional Assembly Order Link</Label>
              <Select
                value={newScrap.assembly_order || 'none'}
                onValueChange={(val) =>
                  setNewScrap({ ...newScrap, assembly_order: val === 'none' ? '' : val })
                }
              >
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="No order link (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (Independent scrap)</SelectItem>
                  {orders.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.order_id} — {o.bike_model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Notes & Root Cause</Label>
              <Textarea
                rows={2}
                value={newScrap.notes}
                onChange={(e) => setNewScrap({ ...newScrap, notes: e.target.value })}
                placeholder="Reason for write-off, batch #, supplier rejection code..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setCreateScrapDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateScrapRecord}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Save Scrap Record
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

              {/* Rework Resolution details */}
              {(detailDefect.rework_hours || detailDefect.resolution_notes) && (
                <div className="bg-emerald-50/60 p-3 rounded-lg border border-emerald-100 space-y-2">
                  <span className="font-semibold text-emerald-800 block">
                    Resolution & Rework Economics
                  </span>
                  {detailDefect.resolution_notes && (
                    <p className="text-emerald-950 leading-relaxed">
                      {detailDefect.resolution_notes}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-emerald-200/60 text-[11px]">
                    <div>
                      <span className="text-emerald-700 font-medium">Logged Labor Time:</span>{' '}
                      <strong>{detailDefect.rework_hours || 0}h</strong>
                    </div>
                    <div>
                      <span className="text-emerald-700 font-medium">Labor Cost (@172.6 Kr):</span>{' '}
                      <strong>{(detailDefect.rework_cost_sek || 0).toLocaleString()} SEK</strong>
                    </div>
                  </div>
                  {detailDefect.resolved_at && (
                    <span className="text-[10px] text-emerald-700 block">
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
