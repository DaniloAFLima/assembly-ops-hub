import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  DollarSign,
  ShieldAlert,
  Trash2,
  Camera,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  UploadCloud,
  Eye,
  Loader2,
  Wrench,
  ExternalLink,
} from 'lucide-react'
import {
  defectsService,
  assemblyOrdersService,
  scrapRecordsService,
  defectPhotosService,
} from '@/services/assembly'
import type {
  DefectRecord,
  AssemblyOrder,
  ScrapRecord,
  DefectPhoto,
  DefectSeverity,
  DefectStatus,
  DefectType,
  DefectComponent,
  ScrapReason,
} from '@/types/assembly'
import { defectTypesService, type DefectTypeRecord } from '@/services/settings'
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

// Standard hourly labor cost base used across the facility (29,000 SEK / 168h)
export const HOURLY_RATE_SEK = 172.6

interface LightboxItem {
  url: string
  title: string
  caption?: string
  recordedBy?: string
  date?: string
  photoId?: string
  canDelete?: boolean
}

export default function DefectsPage() {
  const { isLeadOrAbove, user } = useAuth()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const targetDefectId = searchParams.get('defect')

  const [activeTab, setActiveTab] = useState<'defects' | 'scrap'>('defects')
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [scrapRecords, setScrapRecords] = useState<ScrapRecord[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [photosByDefect, setPhotosByDefect] = useState<Record<string, DefectPhoto[]>>({})
  const [loading, setLoading] = useState(true)
  const [liveDefectTypes, setLiveDefectTypes] = useState<DefectTypeRecord[]>([])
  const [highlightedDefectId, setHighlightedDefectId] = useState<string | null>(null)

  // Defects Filters
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [componentFilter, setComponentFilter] = useState('all')
  const [defectTypeFilter, setDefectTypeFilter] = useState('all')

  // Scrap Filters
  const [scrapSearch, setScrapSearch] = useState('')
  const [scrapComponentFilter, setScrapComponentFilter] = useState('all')
  const [scrapReasonFilter, setScrapReasonFilter] = useState('all')

  // Create Defect Dialog State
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
  const [newDefectFiles, setNewDefectFiles] = useState<File[]>([])
  const [newDefectFilePreviews, setNewDefectFilePreviews] = useState<string[]>([])
  const [isSubmittingDefect, setIsSubmittingDefect] = useState(false)
  const createFileInputRef = useRef<HTMLInputElement>(null)
  const createCameraInputRef = useRef<HTMLInputElement>(null)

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
  const [resolveNewFiles, setResolveNewFiles] = useState<File[]>([])
  const [resolveNewPreviews, setResolveNewPreviews] = useState<string[]>([])
  const [isSubmittingResolve, setIsSubmittingResolve] = useState(false)
  const resolveFileInputRef = useRef<HTMLInputElement>(null)
  const resolveCameraInputRef = useRef<HTMLInputElement>(null)

  // Create Independent Scrap Record Dialog State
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
  const [scrapPhotoFile, setScrapPhotoFile] = useState<File | null>(null)
  const [scrapPhotoPreview, setScrapPhotoPreview] = useState<string | null>(null)
  const [isSubmittingScrap, setIsSubmittingScrap] = useState(false)
  const scrapFileInputRef = useRef<HTMLInputElement>(null)
  const scrapCameraInputRef = useRef<HTMLInputElement>(null)

  // View Defect Detail Dialog State
  const [detailDefect, setDetailDefect] = useState<DefectRecord | null>(null)
  const [detailNewFiles, setDetailNewFiles] = useState<File[]>([])
  const [detailNewPreviews, setDetailNewPreviews] = useState<string[]>([])
  const [isUploadingDetailPhotos, setIsUploadingDetailPhotos] = useState(false)
  const detailFileInputRef = useRef<HTMLInputElement>(null)
  const detailCameraInputRef = useRef<HTMLInputElement>(null)

  // Lightbox State
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxItems, setLightboxItems] = useState<LightboxItem[]>([])
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false)

  const loadData = async () => {
    try {
      const [defectList, scrapList, orderList, photoList, typesList] = await Promise.all([
        defectsService.getAll(),
        scrapRecordsService.getAll(),
        assemblyOrdersService.getAll(),
        defectPhotosService.getAll().catch(() => [] as DefectPhoto[]),
        defectTypesService.getAll().catch(() => [] as DefectTypeRecord[]),
      ])
      setDefects(defectList)
      setScrapRecords(scrapList)
      setOrders(orderList)
      setLiveDefectTypes(typesList)

      const grouped: Record<string, DefectPhoto[]> = {}
      for (const p of photoList) {
        if (!grouped[p.defect]) {
          grouped[p.defect] = []
        }
        grouped[p.defect].push(p)
      }
      setPhotosByDefect(grouped)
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

  // When a ?defect=<id> parameter is present in URL, activate the defects tab,
  // find the defect, open its detail dialog, and highlight the card.
  useEffect(() => {
    if (!targetDefectId) {
      return
    }
    setActiveTab('defects')
    setHighlightedDefectId(targetDefectId)

    // Clear filters if the targeted defect would otherwise be hidden
    setSeverityFilter('all')
    setStatusFilter('all')
    setComponentFilter('all')
    setDefectTypeFilter('all')
    setSearch('')

    // Check if defect is in current loaded list
    const found = defects.find((d) => d.id === targetDefectId)
    if (found) {
      setDetailDefect(found)
      setTimeout(() => {
        const el = document.getElementById(`defect-row-${targetDefectId}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 200)
    } else if (!loading) {
      // If not found in current loaded list (or direct fetch fallback)
      defectsService
        .getById(targetDefectId)
        .then((fetched) => {
          setDetailDefect(fetched)
          // Also append to defects list if not present so it renders in the table
          setDefects((prev) => (prev.some((p) => p.id === fetched.id) ? prev : [fetched, ...prev]))
          setTimeout(() => {
            const el = document.getElementById(`defect-row-${targetDefectId}`)
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
          }, 200)
        })
        .catch((err) => {
          console.error('Defect from URL param not found:', err)
        })
    }
  }, [targetDefectId, defects, loading])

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
    const matchesType = defectTypeFilter === 'all' || d.defect_type === defectTypeFilter
    return matchesSearch && matchesSeverity && matchesStatus && matchesComponent && matchesType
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

  // Helpers for file selection in Create Defect Dialog
  const handleAddCreateFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (incoming.length === 0) return
    const updatedFiles = [...newDefectFiles, ...incoming]
    setNewDefectFiles(updatedFiles)
    const newPreviews = incoming.map((f) => URL.createObjectURL(f))
    setNewDefectFilePreviews((prev) => [...prev, ...newPreviews])
  }

  const handleRemoveCreateFile = (index: number) => {
    setNewDefectFiles((prev) => prev.filter((_, i) => i !== index))
    setNewDefectFilePreviews((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  // Create Defect with optional attached photos
  const handleCreateDefect = async () => {
    setIsSubmittingDefect(true)
    try {
      const reporter = user?.name || user?.email || 'Assembly Worker'
      const created = await defectsService.create({
        ...newDefect,
        status: 'open',
        reported_by: reporter,
      })

      // Upload any attached photos sequentially
      const uploadedPhotos: DefectPhoto[] = []
      if (newDefectFiles.length > 0) {
        for (const file of newDefectFiles) {
          try {
            const photoRecord = await defectPhotosService.uploadPhoto(created.id, file, {
              recorded_by: reporter,
              caption: file.name,
            })
            uploadedPhotos.push(photoRecord)
          } catch (uploadErr) {
            console.error('Failed to upload defect photo:', uploadErr)
          }
        }
      }

      setDefects([created, ...defects])
      if (uploadedPhotos.length > 0) {
        setPhotosByDefect((prev) => ({
          ...prev,
          [created.id]: uploadedPhotos,
        }))
      }

      // Cleanup previews
      newDefectFilePreviews.forEach((url) => URL.revokeObjectURL(url))
      setNewDefectFiles([])
      setNewDefectFilePreviews([])
      setCreateDialogOpen(false)

      toast({
        title: 'Defect Logged',
        description: `Defect #${created.id.slice(-4)} registered successfully${
          uploadedPhotos.length > 0 ? ` with ${uploadedPhotos.length} photo(s)` : ''
        }.`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error logging defect',
        description: 'Failed to create defect record.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmittingDefect(false)
    }
  }

  // Helpers for file selection in Resolve Defect Dialog
  const handleAddResolveFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (incoming.length === 0) return
    const updatedFiles = [...resolveNewFiles, ...incoming]
    setResolveNewFiles(updatedFiles)
    const newPreviews = incoming.map((f) => URL.createObjectURL(f))
    setResolveNewPreviews((prev) => [...prev, ...newPreviews])
  }

  const handleRemoveResolveFile = (index: number) => {
    setResolveNewFiles((prev) => prev.filter((_, i) => i !== index))
    setResolveNewPreviews((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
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
    // Clean any prior pending resolution files
    resolveNewPreviews.forEach((u) => URL.revokeObjectURL(u))
    setResolveNewFiles([])
    setResolveNewPreviews([])
    setResolveDialogOpen(true)
  }

  // Resolve Defect with optional attached photos
  const handleResolveDefect = async () => {
    if (!selectedDefectForResolve) return
    setIsSubmittingResolve(true)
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

      // Upload any new resolution photos
      if (resolveNewFiles.length > 0) {
        const reporter = user?.name || user?.email || 'Shop Floor Lead'
        const uploaded: DefectPhoto[] = []
        for (const file of resolveNewFiles) {
          try {
            const p = await defectPhotosService.uploadPhoto(updated.id, file, {
              recorded_by: reporter,
              caption: `Resolution: ${file.name}`,
            })
            uploaded.push(p)
          } catch (e) {
            console.error('Error uploading resolution photo:', e)
          }
        }
        if (uploaded.length > 0) {
          setPhotosByDefect((prev) => ({
            ...prev,
            [updated.id]: [...(prev[updated.id] || []), ...uploaded],
          }))
        }
      }

      setDefects(defects.map((d) => (d.id === updated.id ? updated : d)))
      resolveNewPreviews.forEach((u) => URL.revokeObjectURL(u))
      setResolveNewFiles([])
      setResolveNewPreviews([])
      setResolveDialogOpen(false)
      setSelectedDefectForResolve(null)

      toast({
        title: 'Defect Resolved',
        description: `Resolution recorded: ${reworkHrs || 0}h rework (${(reworkCost || 0).toLocaleString()} SEK) + ${resolveScrapCost.toLocaleString()} SEK scrap.`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error resolving defect',
        description: 'Failed to update status.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmittingResolve(false)
    }
  }

  // Detail Modal photo additions
  const handleAddDetailFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (incoming.length === 0) return
    const updated = [...detailNewFiles, ...incoming]
    setDetailNewFiles(updated)
    const newPreviews = incoming.map((f) => URL.createObjectURL(f))
    setDetailNewPreviews((prev) => [...prev, ...newPreviews])
  }

  const handleRemoveDetailFile = (index: number) => {
    setDetailNewFiles((prev) => prev.filter((_, i) => i !== index))
    setDetailNewPreviews((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleUploadDetailPhotos = async () => {
    if (!detailDefect || detailNewFiles.length === 0) return
    setIsUploadingDetailPhotos(true)
    try {
      const reporter = user?.name || user?.email || 'Shop Floor Tech'
      const uploaded: DefectPhoto[] = []
      for (const file of detailNewFiles) {
        const p = await defectPhotosService.uploadPhoto(detailDefect.id, file, {
          recorded_by: reporter,
          caption: file.name,
        })
        uploaded.push(p)
      }
      setPhotosByDefect((prev) => ({
        ...prev,
        [detailDefect.id]: [...(prev[detailDefect.id] || []), ...uploaded],
      }))
      detailNewPreviews.forEach((u) => URL.revokeObjectURL(u))
      setDetailNewFiles([])
      setDetailNewPreviews([])
      toast({
        title: 'Photos Attached',
        description: `Added ${uploaded.length} photo(s) to defect #${detailDefect.id.slice(-4)}.`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error attaching photos',
        description: 'Failed to upload photo(s).',
        variant: 'destructive',
      })
    } finally {
      setIsUploadingDetailPhotos(false)
    }
  }

  // Scrap photo selection handlers
  const handleSelectScrapPhoto = (file: File | null) => {
    if (scrapPhotoPreview) {
      URL.revokeObjectURL(scrapPhotoPreview)
      setScrapPhotoPreview(null)
    }
    if (file && file.type.startsWith('image/')) {
      setScrapPhotoFile(file)
      setScrapPhotoPreview(URL.createObjectURL(file))
    } else {
      setScrapPhotoFile(null)
    }
  }

  const handleClearScrapPhoto = () => {
    if (scrapPhotoPreview) {
      URL.revokeObjectURL(scrapPhotoPreview)
      setScrapPhotoPreview(null)
    }
    setScrapPhotoFile(null)
    if (scrapFileInputRef.current) scrapFileInputRef.current.value = ''
    if (scrapCameraInputRef.current) scrapCameraInputRef.current.value = ''
  }

  // Create Independent Scrap Record
  const handleCreateScrapRecord = async () => {
    setIsSubmittingScrap(true)
    try {
      let created: ScrapRecord

      if (scrapPhotoFile) {
        const formData = new FormData()
        formData.append('component', newScrap.component)
        formData.append('quantity', String(Math.max(1, Number(newScrap.quantity))))
        formData.append('reason', newScrap.reason)
        formData.append(
          'material_cost_sek',
          String(Math.max(0, Number(newScrap.material_cost_sek))),
        )
        if (newScrap.notes) formData.append('notes', newScrap.notes)
        if (newScrap.assembly_order) formData.append('assembly_order', newScrap.assembly_order)
        if (newScrap.defect) formData.append('defect', newScrap.defect)
        formData.append('recorded_by', user?.name || user?.email || 'Shop Floor Supervisor')
        formData.append('is_simulation', 'false')
        formData.append('photo', scrapPhotoFile)
        created = await scrapRecordsService.create(formData)
      } else {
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
        created = await scrapRecordsService.create(payload)
      }

      setScrapRecords([created, ...scrapRecords])
      handleClearScrapPhoto()
      setCreateScrapDialogOpen(false)

      toast({
        title: 'Scrap Logged',
        description: `Scrapped ${created.quantity}x ${created.component} (${created.material_cost_sek.toLocaleString()} SEK)${
          created.photo ? ' with photo evidence' : ''
        }.`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error saving scrap record',
        description: 'Failed to record scrapped part.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmittingScrap(false)
    }
  }

  // Lightbox handlers
  const openDefectLightbox = (defect: DefectRecord, initialIndex = 0) => {
    const list = photosByDefect[defect.id] || []
    if (list.length === 0) return
    const items: LightboxItem[] = list.map((p) => ({
      url: defectPhotosService.getPhotoUrl(p),
      title: defect.title,
      caption: p.caption || 'Defect Evidence Photo',
      recordedBy: p.recorded_by || 'Quality Inspector',
      date: p.created,
      photoId: p.id,
      canDelete: isLeadOrAbove,
    }))
    setLightboxItems(items)
    setLightboxIndex(Math.min(initialIndex, items.length - 1))
    setLightboxOpen(true)
  }

  const openScrapLightbox = (scrap: ScrapRecord) => {
    if (!scrap.photo) return
    const item: LightboxItem = {
      url: scrapRecordsService.getPhotoUrl(scrap),
      title: `Scrapped: ${scrap.quantity}x ${scrap.component.toUpperCase()}`,
      caption: scrap.notes || `Reason: ${getScrapReasonLabel(scrap.reason)}`,
      recordedBy: scrap.recorded_by || 'Shop Floor',
      date: scrap.created,
      canDelete: false,
    }
    setLightboxItems([item])
    setLightboxIndex(0)
    setLightboxOpen(true)
  }

  const handleDeleteCurrentLightboxPhoto = async () => {
    const current = lightboxItems[lightboxIndex]
    if (!current?.photoId || !isLeadOrAbove) return
    if (!confirm('Are you sure you want to delete this photo evidence?')) return
    setIsDeletingPhoto(true)
    try {
      await defectPhotosService.delete(current.photoId)
      // Update local photosByDefect
      setPhotosByDefect((prev) => {
        const next = { ...prev }
        for (const defectId of Object.keys(next)) {
          next[defectId] = next[defectId].filter((p) => p.id !== current.photoId)
        }
        return next
      })

      // Update lightbox items
      const nextItems = lightboxItems.filter((_, idx) => idx !== lightboxIndex)
      if (nextItems.length === 0) {
        setLightboxOpen(false)
      } else {
        setLightboxItems(nextItems)
        setLightboxIndex((prev) => Math.min(prev, nextItems.length - 1))
      }

      toast({
        title: 'Photo Deleted',
        description: 'Photo removed from quality record.',
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Error deleting photo',
        description: 'Failed to delete photo.',
        variant: 'destructive',
      })
    } finally {
      setIsDeletingPhoto(false)
    }
  }

  // Badges & Status helpers
  const getSeverityBadge = (sev: DefectSeverity) => {
    switch (sev) {
      case 'critical':
        return (
          <Badge className="bg-black text-white border-black font-mono font-bold text-[11px]">
            Critical
          </Badge>
        )
      case 'high':
        return (
          <Badge className="bg-neutral-300 text-black border-neutral-500 font-mono font-bold text-[11px]">
            High
          </Badge>
        )
      case 'medium':
        return (
          <Badge className="bg-neutral-200 text-neutral-900 border-neutral-400 font-mono font-bold text-[11px]">
            Medium
          </Badge>
        )
      case 'low':
      default:
        return (
          <Badge className="bg-neutral-100 text-neutral-800 border-neutral-300 font-mono font-medium text-[11px]">
            Low
          </Badge>
        )
    }
  }

  const getStatusBadge = (st: DefectStatus) => {
    switch (st) {
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-white bg-black border border-black px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-white" /> Resolved
          </span>
        )
      case 'in_review':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3 text-neutral-700" /> In Review
          </span>
        )
      case 'scrapped':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-white bg-neutral-800 border border-black px-2 py-0.5 rounded-full">
            <XCircle className="w-3 h-3 text-white" /> Scrapped
          </span>
        )
      case 'open':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-neutral-700 bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded-full">
            <AlertTriangle className="w-3 h-3 text-neutral-700" /> Open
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
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2 font-mono">
            <ShieldAlert className="w-6 h-6 text-black" /> Quality Control & Defect Management
          </h1>
          <p className="text-sm text-neutral-500 mt-1 font-mono">
            Tracking manufacturing anomalies, photo evidence, rework resolution hours, scrap
            materials, and total cost of non-quality.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono">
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
                newDefectFilePreviews.forEach((u) => URL.revokeObjectURL(u))
                setNewDefectFiles([])
                setNewDefectFilePreviews([])
                setCreateDialogOpen(true)
              }}
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-xs shadow-xs"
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
                  handleClearScrapPhoto()
                  setCreateScrapDialogOpen(true)
                }}
                className="bg-neutral-800 hover:bg-black text-white font-mono font-bold text-xs shadow-xs"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Record Discarded Part
              </Button>
            )
          )}
        </div>
      </div>

      {/* HIGHLIGHT CONSOLIDATED KPI CARD — Total Cost of Non-Quality */}
      <div className="rounded-2xl border-2 border-neutral-400 bg-neutral-100 p-5 shadow-xs font-mono">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-black animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider text-black font-mono">
                Consolidated Quality Cost KPI
              </p>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-900 tracking-tight font-mono">
              Total Cost of Non-Quality:{' '}
              <span className="text-black font-mono font-black">
                {totalCostOfNonQualitySek.toLocaleString()} SEK
              </span>
            </h2>
            <p className="text-xs text-neutral-700 leading-relaxed max-w-2xl font-mono">
              Combined cost of rework labor (<strong>{totalResolutionHours.toFixed(1)}h</strong> @{' '}
              {HOURLY_RATE_SEK.toFixed(1)} SEK/h ={' '}
              <strong>{totalReworkCostSek.toLocaleString()} SEK</strong>) + total material scrap (
              <strong>{totalMaterialScrapCostSek.toLocaleString()} SEK</strong>).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 font-mono">
            <div className="bg-white px-4 py-2.5 rounded-xl border border-neutral-300 shadow-xs text-right">
              <span className="text-[10px] uppercase font-bold text-neutral-500 block">
                Total Rework Cost
              </span>
              <span className="text-base font-bold text-neutral-900">
                {totalReworkCostSek.toLocaleString()} SEK
              </span>
            </div>
            <div className="bg-white px-4 py-2.5 rounded-xl border border-neutral-300 shadow-xs text-right">
              <span className="text-[10px] uppercase font-bold text-neutral-500 block">
                Total Scrap Cost
              </span>
              <span className="text-base font-bold text-neutral-900">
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
            <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-neutral-900">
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
                <span className="text-2xl font-bold text-black">{totalCritical}</span>
                <span className="text-xs text-neutral-600 font-medium">requires lead</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-black">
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
            <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-neutral-900">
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
              <div className="flex items-baseline gap-2 mt-1 font-mono">
                <span className="text-2xl font-bold text-black">
                  {totalReworkCostSek.toLocaleString()}
                </span>
                <span className="text-xs text-neutral-500 font-mono">SEK (172.6 Kr/h)</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-300 flex items-center justify-center text-black">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search title, serial, reporter..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-xs h-9 bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black font-mono"
                />
              </div>

              <Select value={defectTypeFilter} onValueChange={setDefectTypeFilter}>
                <SelectTrigger className="h-9 text-xs bg-gray-50 border-gray-200">
                  <SelectValue placeholder="Defect Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Defect Types</SelectItem>
                  {liveDefectTypes.length > 0 ? (
                    liveDefectTypes
                      .filter((dt) => dt.is_active !== false)
                      .map((dt) => (
                        <SelectItem key={dt.id} value={dt.key}>
                          {dt.name}
                        </SelectItem>
                      ))
                  ) : (
                    <>
                      <SelectItem value="assembly">Assembly Workstation</SelectItem>
                      <SelectItem value="manufacturing">Supplier / Manufacturing</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>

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
                  const defectPhotos = photosByDefect[defect.id] || []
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

                  const isHighlighted = highlightedDefectId === defect.id

                  return (
                    <div
                      key={defect.id}
                      id={`defect-row-${defect.id}`}
                      className={`p-4 sm:p-5 transition flex flex-col md:flex-row md:items-start justify-between gap-4 ${
                        isHighlighted
                          ? 'bg-neutral-100 ring-2 ring-black rounded-lg shadow-xs'
                          : 'hover:bg-gray-50/80'
                      }`}
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {getSeverityBadge(defect.severity)}
                          {getStatusBadge(defect.status)}
                          <span className="text-[11px] font-mono bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded border border-neutral-300">
                            {defect.serial_number || 'No S/N'}
                          </span>
                          <span className="text-[11px] uppercase font-bold text-neutral-900 bg-neutral-200 px-2 py-0.5 rounded font-mono">
                            {defect.component}
                          </span>
                          <span className="text-xs text-neutral-400 font-mono">
                            • {new Date(defect.created).toLocaleDateString()}
                          </span>
                        </div>

                        <h3
                          onClick={() => setDetailDefect(defect)}
                          className="font-bold text-neutral-900 text-sm hover:text-black cursor-pointer font-sans"
                        >
                          {defect.title}
                        </h3>

                        <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                          {defect.description}
                        </p>

                        {/* Defect Photo Thumbnails Strip */}
                        {defectPhotos.length > 0 && (
                          <div className="pt-1">
                            <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-semibold text-gray-500">
                              <Camera className="w-3.5 h-3.5 text-black" />
                              <span>Photo Evidence ({defectPhotos.length}):</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {defectPhotos.map((photo, pIdx) => {
                                const thumbUrl = defectPhotosService.getPhotoUrl(photo, '100x100')
                                return (
                                  <button
                                    key={photo.id}
                                    type="button"
                                    onClick={() => openDefectLightbox(defect, pIdx)}
                                    title={photo.caption || 'Click to enlarge photo'}
                                    className="group relative w-12 h-12 rounded-lg overflow-hidden border border-neutral-300 hover:border-black focus:outline-none focus:ring-2 focus:ring-black transition shadow-2xs shrink-0 bg-neutral-100"
                                  >
                                    <img
                                      src={thumbUrl}
                                      alt={photo.caption || `Defect evidence ${pIdx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <Eye className="w-3.5 h-3.5" />
                                    </div>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}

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
                            <span className="text-neutral-900 font-semibold bg-neutral-100 px-2 py-0.5 rounded border border-neutral-300 font-mono">
                              Rework: {reworkHrs}h ({reworkCost.toLocaleString()} SEK)
                            </span>
                          )}
                          {defect.scrap_cost_sek ? (
                            <span className="text-black font-semibold bg-neutral-200 px-2 py-0.5 rounded border border-neutral-400 font-mono">
                              Scrap: {defect.scrap_cost_sek.toLocaleString()} SEK
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end md:self-start">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailDefect(defect)}
                          className="text-xs h-8 border-gray-200"
                        >
                          Details & Photos
                        </Button>

                        {defect.status !== 'resolved' && isLeadOrAbove && (
                          <Button
                            size="sm"
                            onClick={() => handleOpenResolveDialog(defect)}
                            className="bg-black hover:bg-neutral-800 text-white text-xs h-8 font-mono font-bold"
                          >
                            <Wrench className="w-3.5 h-3.5 mr-1" /> Log Rework Resolution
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
                  className="pl-9 text-xs h-9 bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black font-mono"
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
                      <th className="py-3 px-4 font-semibold">Photo</th>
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
                    {filteredScrapRecords.map((scrap) => {
                      const thumbUrl = scrap.photo
                        ? scrapRecordsService.getPhotoUrl(scrap, '100x100')
                        : null

                      return (
                        <tr key={scrap.id} className="hover:bg-gray-50/80 transition">
                          <td className="py-2.5 px-4">
                            {thumbUrl ? (
                              <button
                                type="button"
                                onClick={() => openScrapLightbox(scrap)}
                                className="group relative w-10 h-10 rounded-md overflow-hidden border border-neutral-300 hover:border-black transition block bg-neutral-100"
                                title="Click to view scrap photo"
                              >
                                <img
                                  src={thumbUrl}
                                  alt="Scrap evidence"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                  <Eye className="w-3 h-3" />
                                </div>
                              </button>
                            ) : (
                              <div
                                className="w-10 h-10 rounded-md bg-gray-100 border border-dashed border-gray-300 flex items-center justify-center text-gray-400"
                                title="No photo uploaded"
                              >
                                <ImageIcon className="w-4 h-4" />
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                            {new Date(scrap.created).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-800 uppercase">
                            {scrap.component}
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-900">{scrap.quantity}x</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 text-neutral-800 border border-neutral-300 font-mono">
                              {getScrapReasonLabel(scrap.reason)}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-neutral-900">
                            {scrap.material_cost_sek.toLocaleString()} SEK
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {scrap.recorded_by || 'Operator'}
                          </td>
                          <td className="py-3 px-4 text-gray-500 max-w-xs truncate">
                            {scrap.notes || '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Log Defect Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                  onValueChange={(val: any) => setNewDefect({ ...newDefect, defect_type: val })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {liveDefectTypes.length > 0 ? (
                      liveDefectTypes
                        .filter((dt) => dt.is_active !== false)
                        .map((dt) => (
                          <SelectItem key={dt.id} value={dt.key}>
                            {dt.name}
                          </SelectItem>
                        ))
                    ) : (
                      <>
                        <SelectItem value="assembly">Assembly Workstation</SelectItem>
                        <SelectItem value="manufacturing">Supplier / Manufacturing</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </>
                    )}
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

            {/* Photo Evidence Upload Section */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-black" /> Photo Evidence (Optional)
                </Label>
                <span className="text-[11px] text-gray-400">
                  {newDefectFiles.length} file(s) attached
                </span>
              </div>

              {/* Hidden file inputs for Gallery & Camera capture */}
              <input
                ref={createFileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleAddCreateFiles(e.target.files)}
              />
              <input
                ref={createCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleAddCreateFiles(e.target.files)}
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => createCameraInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-black" /> Take Photo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => createFileInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-black" /> Choose Files
                </Button>
              </div>

              {/* Previews Strip */}
              {newDefectFilePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {newDefectFilePreviews.map((previewUrl, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 group bg-gray-50"
                    >
                      <img
                        src={previewUrl}
                        alt={`Preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCreateFile(idx)}
                        className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 transition"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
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
              onClick={() => setCreateDialogOpen(false)}
              disabled={isSubmittingDefect}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateDefect}
              disabled={
                !newDefect.title.trim() || !newDefect.description.trim() || isSubmittingDefect
              }
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              {isSubmittingDefect ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
                </>
              ) : (
                'Submit Defect Report'
              )}
            </Button>{' '}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resolve Defect Dialog (with resolution time inputs & photo evidence) */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Resolve Quality Defect</DialogTitle>
            <DialogDescription>
              Document corrective actions, resolution rework time, scrap costs, and after-repair
              photos.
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
            <div className="p-3.5 bg-neutral-100 rounded-xl border border-neutral-300 space-y-3 font-mono">
              <div className="flex items-center justify-between">
                <span className="font-bold text-black flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-black" /> Rework Resolution Time Tracking
                </span>
                <span className="text-[11px] text-neutral-600 font-medium">
                  172.6 SEK/h standard
                </span>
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

              <div className="pt-2 border-t border-neutral-300 flex items-center justify-between gap-3 font-mono">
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

                <div className="text-right bg-white px-3 py-1.5 rounded-lg border border-neutral-300">
                  <span className="text-[10px] text-neutral-500 uppercase block font-semibold">
                    Calculated Rework Cost
                  </span>
                  <span className="text-sm font-bold text-black font-mono">
                    {calculatedReworkCostSek.toLocaleString()} SEK
                  </span>
                  <span className="text-[10px] text-neutral-500 block">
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

            {/* Existing photos for this defect */}
            {selectedDefectForResolve &&
              photosByDefect[selectedDefectForResolve.id]?.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-gray-100">
                  <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-gray-500" /> Existing Defect Photos (
                    {photosByDefect[selectedDefectForResolve.id].length})
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {photosByDefect[selectedDefectForResolve.id].map((photo, idx) => {
                      const thumb = defectPhotosService.getPhotoUrl(photo, '100x100')
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => openDefectLightbox(selectedDefectForResolve, idx)}
                          className="w-12 h-12 rounded-lg overflow-hidden border border-neutral-300 hover:border-black transition shrink-0 bg-neutral-100"
                        >
                          <img
                            src={thumb}
                            alt="Defect photo"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

            {/* Resolution After-Repair Photos Upload */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-black" /> Attach After-Repair Photos
                  (Optional)
                </Label>
                <span className="text-[11px] text-gray-400">
                  {resolveNewFiles.length} file(s) selected
                </span>
              </div>

              <input
                ref={resolveFileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleAddResolveFiles(e.target.files)}
              />
              <input
                ref={resolveCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleAddResolveFiles(e.target.files)}
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => resolveCameraInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-black" /> Take Photo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => resolveFileInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-black" /> Choose Files
                </Button>
              </div>

              {resolveNewPreviews.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {resolveNewPreviews.map((previewUrl, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 group bg-gray-50"
                    >
                      <img
                        src={previewUrl}
                        alt={`Preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveResolveFile(idx)}
                        className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 transition"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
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
              onClick={() => setResolveDialogOpen(false)}
              disabled={isSubmittingResolve}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleResolveDefect}
              disabled={isSubmittingResolve}
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              {isSubmittingResolve ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Resolving...
                </>
              ) : (
                'Confirm & Resolve Defect'
              )}
            </Button>{' '}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Independent Scrap Dialog */}
      <Dialog open={createScrapDialogOpen} onOpenChange={setCreateScrapDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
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

            {/* Scrap Photo Attachment Section (Optional) */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-black" /> Scrapped Part Photo (Optional)
                </Label>
                {scrapPhotoFile && (
                  <span className="text-[11px] text-black font-medium">1 photo selected</span>
                )}
              </div>

              <input
                ref={scrapFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleSelectScrapPhoto(e.target.files?.[0] || null)}
              />
              <input
                ref={scrapCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleSelectScrapPhoto(e.target.files?.[0] || null)}
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => scrapCameraInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-black" /> Take Photo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => scrapFileInputRef.current?.click()}
                  className="text-xs h-8 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-black" /> Choose File
                </Button>
              </div>

              {scrapPhotoPreview && (
                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-neutral-300 mt-2 bg-gray-50">
                  <img
                    src={scrapPhotoPreview}
                    alt="Scrap preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleClearScrapPhoto}
                    className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 transition"
                    title="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateScrapDialogOpen(false)}
              disabled={isSubmittingScrap}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateScrapRecord}
              disabled={isSubmittingScrap}
              className="bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              {isSubmittingScrap ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Saving...
                </>
              ) : (
                'Save Scrap Record'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal with Photo Gallery & Attach After */}
      {detailDefect && (
        <Dialog
          open={Boolean(detailDefect)}
          onOpenChange={(open) => {
            if (!open) {
              setDetailDefect(null)
              if (searchParams.has('defect')) {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('defect')
                setSearchParams(nextParams, { replace: true })
              }
            }
          }}
        >
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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

              {/* Photo Evidence Gallery in Detail Dialog */}
              <div className="p-3.5 bg-gray-50/70 rounded-xl border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-black" /> Photo Evidence Gallery (
                    {photosByDefect[detailDefect.id]?.length || 0})
                  </span>
                  <span className="text-[11px] text-gray-500">Tap photo to enlarge</span>
                </div>

                {photosByDefect[detailDefect.id]?.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {photosByDefect[detailDefect.id].map((photo, pIdx) => {
                      const thumb = defectPhotosService.getPhotoUrl(photo, '400x300')
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => openDefectLightbox(detailDefect, pIdx)}
                          className="group relative aspect-square rounded-lg overflow-hidden border border-neutral-300 hover:border-black transition shadow-2xs bg-neutral-100"
                        >
                          <img
                            src={thumb}
                            alt={photo.caption || `Defect photo ${pIdx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Eye className="w-4 h-4" />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-gray-400 italic">
                    No photo evidence attached to this defect yet.
                  </p>
                )}

                {/* Attach Additional Photos Form */}
                <div className="pt-2 border-t border-gray-200/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-gray-700">
                      Attach More Photos
                    </span>
                    {detailNewFiles.length > 0 && (
                      <span className="text-[11px] text-black font-mono font-bold">
                        {detailNewFiles.length} pending
                      </span>
                    )}
                  </div>

                  <input
                    ref={detailFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleAddDetailFiles(e.target.files)}
                  />
                  <input
                    ref={detailCameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleAddDetailFiles(e.target.files)}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => detailCameraInputRef.current?.click()}
                      className="text-xs h-7 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5 text-black" /> Take Photo
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => detailFileInputRef.current?.click()}
                      className="text-xs h-7 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-black" /> Choose Files
                    </Button>

                    {detailNewFiles.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleUploadDetailPhotos}
                        disabled={isUploadingDetailPhotos}
                        className="text-xs h-7 bg-black hover:bg-neutral-800 text-white ml-auto font-mono font-bold"
                      >
                        {isUploadingDetailPhotos ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Uploading...
                          </>
                        ) : (
                          `Upload (${detailNewFiles.length})`
                        )}
                      </Button>
                    )}
                  </div>

                  {detailNewPreviews.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {detailNewPreviews.map((previewUrl, idx) => (
                        <div
                          key={idx}
                          className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-200 group bg-gray-50"
                        >
                          <img
                            src={previewUrl}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveDetailFile(idx)}
                            className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-0.5 transition"
                            title="Remove photo"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Rework Resolution details */}
              {(detailDefect.rework_hours || detailDefect.resolution_notes) && (
                <div className="bg-neutral-100 p-3 rounded-lg border border-neutral-300 space-y-2 font-mono">
                  <span className="font-bold text-black block">Resolution & Rework Economics</span>
                  {detailDefect.resolution_notes && (
                    <p className="text-neutral-900 leading-relaxed font-sans">
                      {detailDefect.resolution_notes}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-neutral-300 text-[11px]">
                    <div>
                      <span className="text-neutral-600 font-medium">Logged Labor Time:</span>{' '}
                      <strong className="text-black">{detailDefect.rework_hours || 0}h</strong>
                    </div>
                    <div>
                      <span className="text-neutral-600 font-medium">Labor Cost (@172.6 Kr):</span>{' '}
                      <strong className="text-black">
                        {(detailDefect.rework_cost_sek || 0).toLocaleString()} SEK
                      </strong>
                    </div>
                  </div>
                  {detailDefect.resolved_at && (
                    <span className="text-[10px] text-neutral-500 block">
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

              {/* Linked Assembly Order Info & Direct Link */}
              {(() => {
                const linkedOrderId = detailDefect.order
                const linkedOrder = linkedOrderId
                  ? orders.find((o) => o.id === linkedOrderId) || detailDefect.expand?.order
                  : null

                if (!linkedOrderId && !linkedOrder) return null

                const orderCode = linkedOrder?.order_id || linkedOrderId
                const orderModel = linkedOrder?.bike_model
                const orderStage = linkedOrder?.stage?.replace('_', ' ')

                return (
                  <div className="p-3 bg-neutral-100 border border-neutral-300 rounded-lg flex items-center justify-between gap-3 font-mono">
                    <div className="min-w-0">
                      <span className="text-[10px] text-black uppercase font-bold tracking-wider block">
                        Linked Assembly Order
                      </span>
                      <p className="font-bold text-neutral-900 text-xs truncate">
                        {orderCode} {orderModel ? `• ${orderModel}` : ''}
                      </p>
                      {orderStage && (
                        <span className="text-[10px] text-neutral-600 capitalize">
                          Stage: {orderStage}
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const targetId = linkedOrder?.id || linkedOrderId
                        setDetailDefect(null)
                        navigate(`/orders/${targetId}`)
                      }}
                      className="text-xs h-7 border-neutral-400 text-black hover:bg-neutral-200 shrink-0 flex items-center gap-1.5 font-mono font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View Order
                    </Button>
                  </div>
                )
              })()}
            </div>

            <DialogFooter className="flex items-center justify-between">
              {detailDefect.status !== 'resolved' && isLeadOrAbove && (
                <Button
                  size="sm"
                  onClick={() => {
                    const d = detailDefect
                    setDetailDefect(null)
                    if (searchParams.has('defect')) {
                      const nextParams = new URLSearchParams(searchParams)
                      nextParams.delete('defect')
                      setSearchParams(nextParams, { replace: true })
                    }
                    handleOpenResolveDialog(d)
                  }}
                  className="bg-black hover:bg-neutral-800 text-white text-xs mr-auto font-mono font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Resolve Defect
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDetailDefect(null)
                  if (searchParams.has('defect')) {
                    const nextParams = new URLSearchParams(searchParams)
                    nextParams.delete('defect')
                    setSearchParams(nextParams, { replace: true })
                  }
                }}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Lightbox Modal with Full-Screen Photo, Navigation, Caption, and Delete */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/95 text-white border-neutral-800">
          <div className="relative flex flex-col max-h-[92vh]">
            {/* Lightbox Header */}
            <div className="p-3.5 flex items-center justify-between border-b border-white/10 bg-black/60">
              <div className="min-w-0 pr-4">
                <h4 className="text-xs font-bold text-white truncate">
                  {lightboxItems[lightboxIndex]?.title || 'Photo Evidence'}
                </h4>
                <p className="text-[11px] text-neutral-400 truncate font-mono">
                  {lightboxItems[lightboxIndex]?.caption || ''}
                  {lightboxItems[lightboxIndex]?.recordedBy &&
                    ` • By ${lightboxItems[lightboxIndex]?.recordedBy}`}
                  {lightboxItems[lightboxIndex]?.date &&
                    ` • ${new Date(lightboxItems[lightboxIndex].date!).toLocaleString()}`}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lightboxItems[lightboxIndex]?.canDelete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteCurrentLightboxPhoto}
                    disabled={isDeletingPhoto}
                    className="h-8 text-neutral-300 hover:text-white hover:bg-neutral-800 text-xs flex items-center gap-1 font-mono"
                    title="Delete photo"
                  >
                    {' '}
                    {isDeletingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Delete</span>
                      </>
                    )}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setLightboxOpen(false)}
                  className="h-8 w-8 p-0 text-zinc-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Lightbox Image Container */}
            <div className="relative flex-1 flex items-center justify-center p-3 sm:p-6 bg-black min-h-[300px]">
              {lightboxItems[lightboxIndex] && (
                <img
                  src={lightboxItems[lightboxIndex].url}
                  alt={lightboxItems[lightboxIndex].caption || 'Photo'}
                  className="max-h-[65vh] max-w-full object-contain rounded select-none shadow-2xl"
                />
              )}

              {/* Navigation arrows (when multiple items) */}
              {lightboxItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) => (prev === 0 ? lightboxItems.length - 1 : prev - 1))
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition focus:outline-none"
                    title="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) => (prev === lightboxItems.length - 1 ? 0 : prev + 1))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition focus:outline-none"
                    title="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Lightbox Footer counter & thumbnails */}
            {lightboxItems.length > 1 && (
              <div className="p-3 bg-black/80 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-zinc-400 font-mono">
                  {lightboxIndex + 1} / {lightboxItems.length}
                </span>

                <div className="flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
                  {lightboxItems.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className={`w-9 h-9 rounded overflow-hidden shrink-0 border transition ${
                        idx === lightboxIndex
                          ? 'border-white ring-2 ring-white/60'
                          : 'border-white/20 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={`Thumb ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <div className="w-12" />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
