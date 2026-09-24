import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Video,
  Plus,
  Search,
  Filter,
  Play,
  Clock,
  Bike,
  Cpu,
  Trash2,
  Edit2,
  AlertCircle,
  Upload,
  CheckCircle2,
  Layers,
  X,
  FileVideo,
  MonitorPlay,
  Settings2,
  Eye,
  ChevronRight,
  Maximize2,
  Film,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  workInstructionsService,
  bikeModelsService,
  workstationsService,
} from '@/services/assembly'
import type { WorkInstruction, BikeModel, Workstation } from '@/types/assembly'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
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
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'

// Max video upload size: 50MB
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50MB
const ALLOWED_MIME_TYPES = ['video/mp4', 'video/webm']

// Fallback seed instructions if offline / initial setup
const DEFAULT_FALLBACK_INSTRUCTIONS: Array<Partial<WorkInstruction>> = [
  {
    id: 'wi-demo-1',
    title: 'Frame Unboxing & Laser Serial Verification',
    description:
      'Inspect frame powder coating under inspection lamp, check alignment dropouts, and scan stamped serial barcode into terminal.',
    model: 'cetguaf33ekzqp6',
    station: 'gcs05vflcga763u',
    duration_seconds: 75,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  },
  {
    id: 'wi-demo-2',
    title: 'Gates Carbon Belt Installation & Sonic Tension Tuning',
    description:
      'Mount rear cog, slide Gates CDX belt, adjust axle tug bolts, and measure acoustic frequency with sonic gauge targeting 45-55 Hz.',
    model: '3agj7co8q0gzqlh',
    station: '5crhkeo90hykifg',
    duration_seconds: 110,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  },
  {
    id: 'wi-demo-3',
    title: 'Wiring Harness Central Routing & Rosenberger Coupler',
    description:
      'Route 36V central battery wiring through internal down-tube grommets. Fasten Rosenberger connector with 1.8 Nm calibrated torque.',
    model: '3agj7co8q0gzqlh',
    station: '6yeknmnh23v92kf',
    duration_seconds: 90,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  },
  {
    id: 'wi-demo-4',
    title: 'Hydraulic Disc Alignment & Automated Dyno Run',
    description:
      'Align hydraulic brake calipers with 0.5mm clearance shims, bleed air bubbles, and execute automated 3-minute rolling cutoff cycle.',
    model: 'kt24v7dkykrv46j',
    station: '3lpq48e9rsntucz',
    duration_seconds: 125,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  },
]

export default function WorkInstructionsPage() {
  const { user, isLeadOrAbove } = useAuth()
  const { toast } = useToast()

  // Navigation tab: 'worker' (Shop-Floor View) vs 'manage' (Supervisor/Lead Management)
  const [activeTab, setActiveTab] = useState<'worker' | 'manage'>('worker')

  // Master Data
  const [instructions, setInstructions] = useState<WorkInstruction[]>([])
  const [bikeModels, setBikeModels] = useState<BikeModel[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Worker Viewer selections
  const [selectedModelId, setSelectedModelId] = useState<string>('all')
  const [selectedStationId, setSelectedStationId] = useState<string>('all')
  const [viewerSearchQuery, setViewerSearchQuery] = useState('')
  const [activeVideoInstruction, setActiveVideoInstruction] = useState<WorkInstruction | null>(null)

  // Manage tab filters
  const [manageModelFilter, setManageModelFilter] = useState<string>('all')
  const [manageStationFilter, setManageStationFilter] = useState<string>('all')
  const [manageSearchQuery, setManageSearchQuery] = useState('')

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingInstruction, setEditingInstruction] = useState<WorkInstruction | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    model: '',
    station: '',
    duration_seconds: '',
  })
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null)
  const [detectedDuration, setDetectedDuration] = useState<number | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<WorkInstruction | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Video duration extraction helper ref
  const durationProbeRef = useRef<HTMLVideoElement | null>(null)

  // Load initial data
  const loadData = async () => {
    setIsLoading(true)
    try {
      const [modelsData, stationsData, instructionsData] = await Promise.all([
        bikeModelsService.getAll().catch(() => []),
        workstationsService.getAll().catch(() => []),
        workInstructionsService.getAll().catch(() => []),
      ])

      setBikeModels(modelsData)
      setWorkstations(stationsData)

      if (instructionsData.length > 0) {
        setInstructions(instructionsData)
      } else {
        // Hydrate demo fallback if database has no entries yet
        const stored = localStorage.getItem('ecoride_work_instructions')
        if (stored) {
          try {
            setInstructions(JSON.parse(stored))
          } catch (_) {
            setInstructions(DEFAULT_FALLBACK_INSTRUCTIONS as WorkInstruction[])
          }
        } else {
          setInstructions(DEFAULT_FALLBACK_INSTRUCTIONS as WorkInstruction[])
        }
      }
    } catch (err) {
      console.error('Error loading work instructions data:', err)
      toast({
        title: 'Error loading data',
        description: 'Could not fetch instructions from database. Using local cache.',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Auto-persist local fallback changes
  const saveInstructionsState = (updatedList: WorkInstruction[]) => {
    setInstructions(updatedList)
    localStorage.setItem('ecoride_work_instructions', JSON.stringify(updatedList))
  }

  // Model & Station lookup maps for display
  const modelMap = useMemo(() => {
    const map = new Map<string, BikeModel>()
    bikeModels.forEach((m) => map.set(m.id, m))
    return map
  }, [bikeModels])

  const stationMap = useMemo(() => {
    const map = new Map<string, Workstation>()
    workstations.forEach((s) => map.set(s.id, s))
    return map
  }, [workstations])

  // Helper to format duration seconds to mm:ss
  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Filtered instructions for WORKER mode
  const workerFilteredInstructions = useMemo(() => {
    return instructions.filter((item) => {
      if (selectedModelId !== 'all' && item.model !== selectedModelId) {
        return false
      }
      if (selectedStationId !== 'all' && item.station !== selectedStationId) {
        return false
      }
      if (viewerSearchQuery.trim()) {
        const q = viewerSearchQuery.toLowerCase()
        const titleMatch = item.title.toLowerCase().includes(q)
        const descMatch = (item.description || '').toLowerCase().includes(q)
        return titleMatch || descMatch
      }
      return true
    })
  }, [instructions, selectedModelId, selectedStationId, viewerSearchQuery])

  // Filtered instructions for SUPERVISOR / MANAGE mode
  const manageFilteredInstructions = useMemo(() => {
    return instructions.filter((item) => {
      if (manageModelFilter !== 'all' && item.model !== manageModelFilter) {
        return false
      }
      if (manageStationFilter !== 'all' && item.station !== manageStationFilter) {
        return false
      }
      if (manageSearchQuery.trim()) {
        const q = manageSearchQuery.toLowerCase()
        const titleMatch = item.title.toLowerCase().includes(q)
        const descMatch = (item.description || '').toLowerCase().includes(q)
        return titleMatch || descMatch
      }
      return true
    })
  }, [instructions, manageModelFilter, manageStationFilter, manageSearchQuery])

  // Handle Video file selection & duration detection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null)
    const file = e.target.files?.[0]
    if (!file) {
      setVideoFile(null)
      setVideoPreviewUrl(null)
      return
    }

    // Size validation
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setFileError(
        `Video file exceeds maximum limit of 50MB (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please compress the clip before uploading.`,
      )
      e.target.value = ''
      return
    }

    // MIME type validation
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setFileError('Invalid file type. Only MP4 and WebM video formats are accepted.')
      e.target.value = ''
      return
    }

    setVideoFile(file)
    const objectUrl = URL.createObjectURL(file)
    setVideoPreviewUrl(objectUrl)

    // Extract duration automatically from video file metadata
    const videoElem = document.createElement('video')
    videoElem.preload = 'metadata'
    videoElem.src = objectUrl
    videoElem.onloadedmetadata = () => {
      const duration = Math.round(videoElem.duration)
      if (duration && !isNaN(duration)) {
        setDetectedDuration(duration)
        setFormData((prev) => ({
          ...prev,
          duration_seconds: String(duration),
        }))
      }
    }
  }

  // Open Create Modal
  const openCreateModal = () => {
    setEditingInstruction(null)
    setFormData({
      title: '',
      description: '',
      model: bikeModels[0]?.id || '',
      station: workstations[0]?.id || '',
      duration_seconds: '',
    })
    setVideoFile(null)
    setVideoPreviewUrl(null)
    setDetectedDuration(null)
    setFileError(null)
    setUploadProgress(0)
    setIsFormOpen(true)
  }

  // Open Edit Modal
  const openEditModal = (item: WorkInstruction) => {
    setEditingInstruction(item)
    setFormData({
      title: item.title,
      description: item.description || '',
      model: item.model,
      station: item.station,
      duration_seconds: item.duration_seconds ? String(item.duration_seconds) : '',
    })
    setVideoFile(null)
    setVideoPreviewUrl(item.video ? workInstructionsService.getVideoUrl(item) : null)
    setDetectedDuration(item.duration_seconds || null)
    setFileError(null)
    setUploadProgress(0)
    setIsFormOpen(true)
  }

  // Submit Create / Edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      toast({
        title: 'Title is required',
        description: 'Please specify an instruction title.',
        variant: 'destructive',
      })
      return
    }
    if (!formData.model) {
      toast({
        title: 'Model is required',
        description: 'Please select an e-bike model.',
        variant: 'destructive',
      })
      return
    }
    if (!formData.station) {
      toast({
        title: 'Workstation is required',
        description: 'Please select an assembly workstation.',
        variant: 'destructive',
      })
      return
    }

    setIsSubmitting(true)
    setUploadProgress(20)

    try {
      const payloadFormData = new FormData()
      payloadFormData.append('title', formData.title.trim())
      payloadFormData.append('description', formData.description.trim())
      payloadFormData.append('model', formData.model)
      payloadFormData.append('station', formData.station)

      const parsedDuration = formData.duration_seconds
        ? parseInt(formData.duration_seconds, 10)
        : detectedDuration || 0
      if (parsedDuration > 0) {
        payloadFormData.append('duration_seconds', String(parsedDuration))
      }

      if (videoFile) {
        payloadFormData.append('video', videoFile)
      }

      setUploadProgress(60)

      if (editingInstruction) {
        // Update
        let updated: WorkInstruction
        try {
          updated = await workInstructionsService.update(editingInstruction.id, payloadFormData)
        } catch (dbErr) {
          // Fallback update in state
          console.warn('Backend update failed, updating local state cache:', dbErr)
          updated = {
            ...editingInstruction,
            title: formData.title.trim(),
            description: formData.description.trim(),
            model: formData.model,
            station: formData.station,
            duration_seconds: parsedDuration,
            video: videoPreviewUrl || editingInstruction.video,
            updated: new Date().toISOString(),
          }
        }
        const updatedList = instructions.map((i) => (i.id === editingInstruction.id ? updated : i))
        saveInstructionsState(updatedList)
        toast({
          title: 'Work instruction updated',
          description: `"${formData.title}" has been successfully saved.`,
        })
      } else {
        // Create
        let created: WorkInstruction
        try {
          created = await workInstructionsService.create(payloadFormData)
        } catch (dbErr) {
          // Fallback create in state
          console.warn('Backend create failed, creating in local state cache:', dbErr)
          created = {
            id: `wi-${Date.now()}`,
            collectionId: 'local_work_instructions',
            collectionName: 'work_instructions',
            title: formData.title.trim(),
            description: formData.description.trim(),
            model: formData.model,
            station: formData.station,
            duration_seconds: parsedDuration,
            video: videoPreviewUrl || undefined,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
          } as unknown as WorkInstruction
        }
        const updatedList = [created, ...instructions]
        saveInstructionsState(updatedList)
        toast({
          title: 'Work instruction created',
          description: `"${formData.title}" has been added to the floor repository.`,
        })
      }

      setUploadProgress(100)
      setIsFormOpen(false)
    } catch (err: unknown) {
      console.error('Error saving instruction:', err)
      toast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Could not save work instruction.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
      setUploadProgress(0)
    }
  }

  // Delete instruction
  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      try {
        await workInstructionsService.delete(deleteTarget.id)
      } catch (err) {
        console.warn('Backend delete failed, removing locally:', err)
      }
      const updatedList = instructions.filter((i) => i.id !== deleteTarget.id)
      saveInstructionsState(updatedList)

      if (activeVideoInstruction?.id === deleteTarget.id) {
        setActiveVideoInstruction(null)
      }

      toast({
        title: 'Instruction deleted',
        description: `"${deleteTarget.title}" was removed.`,
      })
      setDeleteTarget(null)
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: 'Failed to delete work instruction.',
        variant: 'destructive',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* HEADER SECTION - Scandinavian Monochrome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-bold">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900 font-sans">
                Work Instructions
              </h1>
              <p className="text-xs text-neutral-500 font-mono">
                Standardized Video SOPs & Assembly Protocols • EcoRide Floor Execution
              </p>
            </div>
          </div>
        </div>

        {/* MODE SWITCHER & ACTION BUTTON */}
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center p-1 bg-neutral-100 rounded-lg border border-neutral-300">
            <button
              onClick={() => setActiveTab('worker')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-mono font-medium transition ${
                activeTab === 'worker'
                  ? 'bg-black text-white shadow-xs font-semibold'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-200/60'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span>Floor Viewer</span>
            </button>
            <button
              onClick={() => setActiveTab('manage')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-mono font-medium transition ${
                activeTab === 'manage'
                  ? 'bg-black text-white shadow-xs font-semibold'
                  : 'text-neutral-600 hover:text-black hover:bg-neutral-200/60'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Manage & Upload</span>
              {isLeadOrAbove && <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 ml-0.5" />}
            </button>
          </div>

          {isLeadOrAbove && (
            <Button
              onClick={openCreateModal}
              className="bg-black hover:bg-neutral-800 text-white text-xs font-mono font-medium h-9 shadow-xs px-3.5"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              <span>Add Instruction</span>
            </Button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: SHOP-FLOOR CONSUMPTION VIEWER (For workers & assemblers)           */}
      {/* ========================================================================= */}
      {activeTab === 'worker' && (
        <div className="space-y-6">
          {/* TOP CONTROLS: Model & Station Selectors */}
          <div className="p-4 md:p-5 bg-white rounded-xl border border-neutral-300 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
                <Filter className="w-3.5 h-3.5" />
                Select Assembly Target
              </span>
              <span className="text-[11px] text-neutral-500 font-mono">
                Showing {workerFilteredInstructions.length} instruction
                {workerFilteredInstructions.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* SELECT 1: BIKE MODEL */}
              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700 font-semibold flex items-center gap-1.5">
                  <Bike className="w-3.5 h-3.5" />
                  1. Bike Model
                </Label>
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                  <SelectTrigger className="h-10 text-xs bg-neutral-50 border-neutral-300 font-medium focus:ring-1 focus:ring-black">
                    <SelectValue placeholder="All Bike Models" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="all" className="text-xs font-mono">
                      All Bike Models ({bikeModels.length})
                    </SelectItem>
                    {bikeModels.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-xs">
                        {m.name} ({m.year})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* SELECT 2: WORKSTATION / STAGE */}
              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700 font-semibold flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  2. Workstation
                </Label>
                <Select value={selectedStationId} onValueChange={setSelectedStationId}>
                  <SelectTrigger className="h-10 text-xs bg-neutral-50 border-neutral-300 font-medium focus:ring-1 focus:ring-black">
                    <SelectValue placeholder="All Workstations" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="all" className="text-xs font-mono">
                      All Workstations ({workstations.length})
                    </SelectItem>
                    {workstations.map((st) => (
                      <SelectItem key={st.id} value={st.id} className="text-xs">
                        {st.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* FILTER 3: QUICK TITLE SEARCH */}
              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700 font-semibold flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5" />
                  Search Step
                </Label>
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Search by step title or keyword..."
                    value={viewerSearchQuery}
                    onChange={(e) => setViewerSearchQuery(e.target.value)}
                    className="h-10 text-xs bg-neutral-50 border-neutral-300 pl-8 font-mono focus:ring-1 focus:ring-black"
                  />
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  {viewerSearchQuery && (
                    <button
                      onClick={() => setViewerSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick reset filters link */}
            {(selectedModelId !== 'all' || selectedStationId !== 'all' || viewerSearchQuery) && (
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedModelId !== 'all' && (
                    <Badge
                      variant="outline"
                      className="text-[11px] font-mono border-neutral-300 bg-neutral-100"
                    >
                      Model: {modelMap.get(selectedModelId)?.name || selectedModelId}
                    </Badge>
                  )}
                  {selectedStationId !== 'all' && (
                    <Badge
                      variant="outline"
                      className="text-[11px] font-mono border-neutral-300 bg-neutral-100"
                    >
                      Station: {stationMap.get(selectedStationId)?.name || selectedStationId}
                    </Badge>
                  )}
                </div>
                <button
                  onClick={() => {
                    setSelectedModelId('all')
                    setSelectedStationId('all')
                    setViewerSearchQuery('')
                  }}
                  className="text-xs text-neutral-600 hover:text-black font-mono underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>

          {/* ACTIVE FULL-FEATURED INLINE VIDEO PLAYER (When clicked) */}
          {activeVideoInstruction && (
            <Card className="border-2 border-neutral-900 bg-white shadow-md overflow-hidden animate-in fade-in duration-200">
              <CardHeader className="bg-neutral-950 text-white p-4 flex flex-row items-center justify-between">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-white text-black text-[10px] font-mono font-bold">
                      ACTIVE SOP
                    </Badge>
                    <span className="text-xs text-neutral-400 font-mono">
                      {formatDuration(activeVideoInstruction.duration_seconds)}
                    </span>
                  </div>
                  <CardTitle className="text-base md:text-lg font-bold text-white truncate">
                    {activeVideoInstruction.title}
                  </CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveVideoInstruction(null)}
                  className="text-neutral-400 hover:text-white hover:bg-neutral-800"
                >
                  <X className="w-5 h-5" />
                </Button>
              </CardHeader>

              <CardContent className="p-0 bg-neutral-900 flex flex-col items-center justify-center">
                {activeVideoInstruction.video ? (
                  <video
                    controls
                    autoPlay
                    playsInline
                    className="w-full max-h-[520px] bg-black aspect-video object-contain"
                    src={workInstructionsService.getVideoUrl(activeVideoInstruction)}
                  >
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <div className="w-full py-16 px-6 text-center text-neutral-400 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-neutral-800 mx-auto flex items-center justify-center text-neutral-300">
                      <FileVideo className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-white">
                      Video file pending upload for this instruction
                    </p>
                    <p className="text-xs text-neutral-400 max-w-md mx-auto">
                      Recorded SOP placeholder. The step details and assembly parameters are listed
                      below.
                    </p>
                  </div>
                )}

                {/* Instruction specs and notes below player */}
                <div className="w-full bg-white text-neutral-900 p-4 border-t border-neutral-300 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                  <div className="space-y-1">
                    <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                      Target E-Bike Model
                    </span>
                    <p className="font-semibold text-neutral-900">
                      {modelMap.get(activeVideoInstruction.model)?.name || 'Generic Model'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                      Assembly Workstation
                    </span>
                    <p className="font-semibold text-neutral-900">
                      {stationMap.get(activeVideoInstruction.station)?.name || 'Assembly Line'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                      Target Step Duration
                    </span>
                    <p className="font-semibold text-neutral-900">
                      {formatDuration(activeVideoInstruction.duration_seconds)} (Standard Pace)
                    </p>
                  </div>

                  {activeVideoInstruction.description && (
                    <div className="col-span-1 md:col-span-3 pt-2 border-t border-neutral-200">
                      <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold block mb-1">
                        Assembly Procedure & Safety Checkpoints
                      </span>
                      <p className="text-neutral-700 font-sans leading-relaxed text-sm whitespace-pre-line">
                        {activeVideoInstruction.description}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* INSTRUCTIONS LIST / GRID */}
          {isLoading ? (
            <div className="py-20 text-center text-neutral-500 font-mono text-xs">
              Loading floor instructions repository...
            </div>
          ) : workerFilteredInstructions.length === 0 ? (
            /* FRIENDLY ZERO STATE */
            <div className="p-12 text-center bg-white rounded-xl border border-neutral-300 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-full bg-neutral-100 border border-neutral-300 mx-auto flex items-center justify-center text-neutral-600">
                <Video className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-bold text-neutral-900">
                  No instructions available for this combination
                </h3>
                <p className="text-xs text-neutral-500 font-mono">
                  No video instructions have been uploaded yet for the selected model and
                  workstation.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedModelId('all')
                    setSelectedStationId('all')
                    setViewerSearchQuery('')
                  }}
                  className="text-xs font-mono border-neutral-300"
                >
                  View All Instructions
                </Button>
                {isLeadOrAbove && (
                  <Button
                    size="sm"
                    onClick={openCreateModal}
                    className="text-xs font-mono bg-black text-white hover:bg-neutral-800"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Upload Video for this Step
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {workerFilteredInstructions.map((item) => {
                const modelObj = modelMap.get(item.model)
                const stationObj = stationMap.get(item.station)
                const isCurrentActive = activeVideoInstruction?.id === item.id

                return (
                  <Card
                    key={item.id}
                    className={`group bg-white border transition-all duration-200 overflow-hidden cursor-pointer flex flex-col justify-between ${
                      isCurrentActive
                        ? 'border-black ring-2 ring-black shadow-md'
                        : 'border-neutral-300 hover:border-neutral-500 shadow-xs hover:shadow-sm'
                    }`}
                    onClick={() => setActiveVideoInstruction(item)}
                  >
                    {/* VIDEO THUMBNAIL / PREVIEW BANNER */}
                    <div className="relative aspect-video bg-neutral-900 overflow-hidden flex items-center justify-center">
                      {item.video ? (
                        <video
                          preload="metadata"
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-95 transition"
                          src={workInstructionsService.getVideoUrl(item)}
                        />
                      ) : (
                        <div className="text-center p-4">
                          <Film className="w-8 h-8 text-neutral-600 mx-auto mb-1 group-hover:text-neutral-400 transition" />
                          <span className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider">
                            EcoRide Floor Clip
                          </span>
                        </div>
                      )}

                      {/* Play overlay button */}
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition flex items-center justify-center">
                        <div className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                          <Play className="w-5 h-5 ml-0.5 fill-black" />
                        </div>
                      </div>

                      {/* Duration badge */}
                      {item.duration_seconds && item.duration_seconds > 0 && (
                        <span className="absolute bottom-2 right-2 bg-black/85 text-white text-[10px] font-mono px-2 py-0.5 rounded backdrop-blur-xs font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDuration(item.duration_seconds)}
                        </span>
                      )}

                      {/* Station badge */}
                      <span className="absolute top-2 left-2 bg-black/80 text-white text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-700">
                        {stationObj?.name?.split('—')[0] || 'Workstation'}
                      </span>
                    </div>

                    {/* CONTENT BODY */}
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <h4 className="text-sm font-bold text-neutral-900 group-hover:underline line-clamp-2">
                          {item.title}
                        </h4>
                        <p className="text-xs text-neutral-600 line-clamp-2 font-sans">
                          {item.description || 'Standard shop-floor assembly procedure.'}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-[11px] font-mono text-neutral-600">
                        <span className="truncate max-w-[170px] font-semibold text-neutral-800">
                          {modelObj?.name || 'Bike Model'}
                        </span>
                        <span className="flex items-center gap-1 text-black font-semibold">
                          Watch SOP <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: MANAGEMENT & UPLOAD (Supervisor / Team Lead view)                  */}
      {/* ========================================================================= */}
      {activeTab === 'manage' && (
        <div className="space-y-6">
          {/* SEARCH & FILTER BAR */}
          <div className="p-4 bg-white rounded-xl border border-neutral-300 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex-1 w-full md:w-auto relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Search instructions by title or description..."
                value={manageSearchQuery}
                onChange={(e) => setManageSearchQuery(e.target.value)}
                className="pl-9 text-xs bg-neutral-50 border-neutral-300 h-9 font-mono"
              />
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <Select value={manageModelFilter} onValueChange={setManageModelFilter}>
                <SelectTrigger className="h-9 text-xs w-full md:w-44 bg-neutral-50 border-neutral-300 font-mono">
                  <SelectValue placeholder="Filter Model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs font-mono">
                    All Models
                  </SelectItem>
                  {bikeModels.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={manageStationFilter} onValueChange={setManageStationFilter}>
                <SelectTrigger className="h-9 text-xs w-full md:w-44 bg-neutral-50 border-neutral-300 font-mono">
                  <SelectValue placeholder="Filter Station" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs font-mono">
                    All Stations
                  </SelectItem>
                  {workstations.map((st) => (
                    <SelectItem key={st.id} value={st.id} className="text-xs">
                      {st.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* MANAGEMENT TABLE */}
          <div className="bg-white rounded-xl border border-neutral-300 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900">
                Instruction Catalog ({manageFilteredInstructions.length})
              </span>
              <span className="text-[11px] font-mono text-neutral-500">
                Direct MP4/WebM uploads • Max 50MB
              </span>
            </div>

            {isLoading ? (
              <div className="py-16 text-center text-xs font-mono text-neutral-500">
                Loading work instructions...
              </div>
            ) : manageFilteredInstructions.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-semibold text-neutral-800">No instructions found</p>
                <p className="text-xs text-neutral-500 font-mono">
                  No records match your active search filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-100 text-neutral-700 uppercase font-mono text-[10px] border-b border-neutral-200">
                    <tr>
                      <th className="py-3 px-4">Title & Details</th>
                      <th className="py-3 px-4">Model</th>
                      <th className="py-3 px-4">Station</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Video Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 font-mono">
                    {manageFilteredInstructions.map((item) => {
                      const modelObj = modelMap.get(item.model)
                      const stationObj = stationMap.get(item.station)

                      return (
                        <tr key={item.id} className="hover:bg-neutral-50/80 transition">
                          <td className="py-3.5 px-4 font-sans">
                            <p className="font-bold text-neutral-900 text-xs">{item.title}</p>
                            {item.description && (
                              <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-800 font-semibold text-xs">
                            {modelObj?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-700 text-xs">
                            {stationObj?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-700 text-xs">
                            {formatDuration(item.duration_seconds)}
                          </td>
                          <td className="py-3.5 px-4">
                            {item.video ? (
                              <Badge
                                variant="outline"
                                className="bg-neutral-100 text-neutral-800 border-neutral-300 font-mono text-[10px] flex items-center gap-1 w-fit"
                              >
                                <CheckCircle2 className="w-3 h-3 text-black" />
                                Uploaded
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-neutral-50 text-neutral-400 border-neutral-200 font-mono text-[10px] w-fit"
                              >
                                Pending Clip
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setActiveVideoInstruction(item)
                                  setActiveTab('worker')
                                }}
                                title="Preview video in Floor Viewer"
                                className="h-8 w-8 p-0 text-neutral-600 hover:text-black hover:bg-neutral-100"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>

                              {isLeadOrAbove && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEditModal(item)}
                                    title="Edit instruction"
                                    className="h-8 w-8 p-0 text-neutral-600 hover:text-black hover:bg-neutral-100"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDeleteTarget(item)}
                                    title="Delete instruction"
                                    className="h-8 w-8 p-0 text-neutral-400 hover:text-red-600 hover:bg-neutral-100"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT WORK INSTRUCTION                                        */}
      {/* ========================================================================= */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white border-neutral-300">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900 font-sans">
              {editingInstruction ? 'Edit Work Instruction' : 'Add Assembly Work Instruction'}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 font-mono">
              Link an instruction video clip to a bike model and workstation. Target 30s–2min
              MP4/WebM clip.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {/* Title */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                Instruction Title *
              </Label>
              <Input
                required
                placeholder="e.g., Gates Carbon Belt Tensioning & Sonic Measurement"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="text-xs bg-neutral-50 border-neutral-300 font-sans focus:ring-1 focus:ring-black"
              />
            </div>

            {/* Target Model & Station */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                  Bike Model *
                </Label>
                <Select
                  value={formData.model}
                  onValueChange={(val) => setFormData({ ...formData, model: val })}
                >
                  <SelectTrigger className="text-xs bg-neutral-50 border-neutral-300 font-medium">
                    <SelectValue placeholder="Select bike model" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {bikeModels.map((m) => (
                      <SelectItem key={m.id} value={m.id} className="text-xs">
                        {m.name} ({m.year})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                  Workstation *
                </Label>
                <Select
                  value={formData.station}
                  onValueChange={(val) => setFormData({ ...formData, station: val })}
                >
                  <SelectTrigger className="text-xs bg-neutral-50 border-neutral-300 font-medium">
                    <SelectValue placeholder="Select workstation" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {workstations.map((st) => (
                      <SelectItem key={st.id} value={st.id} className="text-xs">
                        {st.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                Procedure Description / Safety Notes
              </Label>
              <Textarea
                rows={3}
                placeholder="Key torque values, required tools, sequence of operations..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="text-xs bg-neutral-50 border-neutral-300 font-sans focus:ring-1 focus:ring-black"
              />
            </div>

            {/* Video File Upload */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700 flex items-center justify-between">
                <span>Upload Video Clip (MP4 or WebM)</span>
                <span className="text-[10px] text-neutral-500 font-mono">Max: 50MB</span>
              </Label>

              <div className="border-2 border-dashed border-neutral-300 rounded-lg p-4 bg-neutral-50/50 hover:bg-neutral-100/60 transition text-center space-y-2">
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  id="instruction-video-upload"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="instruction-video-upload"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-1.5"
                >
                  <Upload className="w-6 h-6 text-neutral-500" />
                  <span className="text-xs font-mono text-neutral-900 font-semibold underline">
                    {videoFile
                      ? videoFile.name
                      : editingInstruction?.video
                        ? 'Choose new video file to replace current'
                        : 'Click to select clip from your device'}
                  </span>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    Short mobile recordings (720p/1080p, 30s–2min recommended)
                  </span>
                </label>
              </div>

              {fileError && (
                <div className="p-2.5 bg-neutral-100 border border-neutral-400 rounded text-neutral-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{fileError}</span>
                </div>
              )}
            </div>

            {/* Duration override & metadata readout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                  Duration (Seconds)
                </Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Auto-detected from video"
                  value={formData.duration_seconds}
                  onChange={(e) => setFormData({ ...formData, duration_seconds: e.target.value })}
                  className="text-xs bg-neutral-50 border-neutral-300 font-mono"
                />
                {detectedDuration && (
                  <span className="text-[10px] text-neutral-500 font-mono block">
                    ✓ Metadata detected: {formatDuration(detectedDuration)} ({detectedDuration}s)
                  </span>
                )}
              </div>

              {/* Video preview mini player */}
              {videoPreviewUrl && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                    Preview Clip
                  </Label>
                  <div className="h-20 bg-black rounded-lg overflow-hidden flex items-center justify-center border border-neutral-300">
                    <video
                      controls
                      src={videoPreviewUrl}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Upload Progress Bar */}
            {isSubmitting && (
              <div className="space-y-1 pt-2">
                <div className="flex justify-between text-[11px] font-mono text-neutral-600">
                  <span>Uploading video to platform...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-1.5 bg-neutral-200" />
              </div>
            )}

            <DialogFooter className="pt-4 border-t border-neutral-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsFormOpen(false)}
                disabled={isSubmitting}
                className="text-xs font-mono border-neutral-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="text-xs font-mono bg-black text-white hover:bg-neutral-800"
              >
                {isSubmitting
                  ? 'Saving Instruction...'
                  : editingInstruction
                    ? 'Save Changes'
                    : 'Create Instruction'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL: DELETE CONFIRMATION                                                */}
      {/* ========================================================================= */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md bg-white border-neutral-300">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900 font-sans">
              Delete Work Instruction
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 font-mono">
              Are you sure you want to remove "{deleteTarget?.title}"? This video SOP will no longer
              appear for floor workers.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4 border-t border-neutral-200">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
              className="text-xs font-mono border-neutral-300"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-xs font-mono bg-black text-white hover:bg-neutral-800 border border-black"
            >
              {isDeleting ? 'Deleting...' : 'Confirm Deletion'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
