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
  Camera,
  Image as ImageIcon,
  Key,
  Flame,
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

// Max video upload size: 50MB; Max photo upload size: 10MB
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50MB
const ALLOWED_MIME_TYPES = ['video/mp4', 'video/webm']
const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024 // 10MB

interface PhotoEntry {
  file?: File
  previewUrl: string
  existingFilename?: string
  caption: string
}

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
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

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
    key_point: '',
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

  // Photos state in modal
  const [photoEntries, setPhotoEntries] = useState<PhotoEntry[]>([])
  const [photoError, setPhotoError] = useState<string | null>(null)

  // Photo viewer lightbox
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string
    caption?: string
    title?: string
  } | null>(null)

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<WorkInstruction | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Video duration extraction helper ref
  const durationProbeRef = useRef<HTMLVideoElement | null>(null)

  // Load initial data directly from database
  const loadData = async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const [modelsData, stationsData, instructionsData] = await Promise.all([
        bikeModelsService.getAll(),
        workstationsService.getAll(),
        workInstructionsService.getAll(),
      ])

      setBikeModels(modelsData)
      setWorkstations(stationsData)
      setInstructions(instructionsData)
    } catch (err: unknown) {
      console.error('Error loading work instructions data:', err)
      const msg = err instanceof Error ? err.message : 'Could not fetch instructions from database.'
      setLoadError(msg)
      toast({
        title: 'Database connection error',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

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

  // Photos helper: handle adding new photos from device
  const handlePhotoFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null)
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const newEntries: PhotoEntry[] = []
    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        setPhotoError('Only image files (JPG, PNG, WebP) are allowed for photos.')
        continue
      }
      if (f.size > MAX_PHOTO_SIZE_BYTES) {
        setPhotoError(
          `Photo ${f.name} exceeds 10MB limit. Please compress or choose a smaller image.`,
        )
        continue
      }
      newEntries.push({
        file: f,
        previewUrl: URL.createObjectURL(f),
        caption: '',
      })
    }

    setPhotoEntries((prev) => [...prev, ...newEntries].slice(0, 10))
    e.target.value = ''
  }

  const handleRemovePhotoEntry = (index: number) => {
    setPhotoEntries((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleUpdatePhotoCaption = (index: number, caption: string) => {
    setPhotoEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, caption } : entry)),
    )
  }

  // Open Create Modal
  const openCreateModal = async () => {
    setEditingInstruction(null)
    setVideoFile(null)
    setVideoPreviewUrl(null)
    setDetectedDuration(null)
    setFileError(null)
    setPhotoError(null)
    setPhotoEntries([])
    setUploadProgress(0)

    let currentModels = bikeModels
    let currentStations = workstations

    // Fetch live from database whenever modal opens
    setIsLoadingMetadata(true)
    try {
      const [modelsRes, stationsRes] = await Promise.all([
        bikeModelsService.getAll(),
        workstationsService.getAll(),
      ])
      currentModels = modelsRes
      currentStations = stationsRes
      setBikeModels(modelsRes)
      setWorkstations(stationsRes)
    } catch (err: unknown) {
      console.error('Failed to refresh models/workstations for modal:', err)
      toast({
        title: 'Error loading selection options',
        description:
          err instanceof Error
            ? err.message
            : 'Could not fetch models or workstations from database.',
        variant: 'destructive',
      })
    } finally {
      setIsLoadingMetadata(false)
    }

    setFormData({
      title: '',
      description: '',
      key_point: '',
      model: currentModels[0]?.id || '',
      station: currentStations[0]?.id || '',
      duration_seconds: '',
    })
    setIsFormOpen(true)
  }

  // Open Edit Modal (loads all existing fields, video preview, photos and captions)
  const openEditModal = (item: WorkInstruction) => {
    setEditingInstruction(item)
    setFormData({
      title: item.title,
      description: item.description || '',
      key_point: item.key_point || '',
      model: item.model,
      station: item.station,
      duration_seconds: item.duration_seconds ? String(item.duration_seconds) : '',
    })
    setVideoFile(null)
    setVideoPreviewUrl(item.video ? workInstructionsService.getVideoUrl(item) : null)
    setDetectedDuration(item.duration_seconds || null)
    setFileError(null)
    setPhotoError(null)
    setUploadProgress(0)

    // Parse existing photos & captions
    const existingEntries: PhotoEntry[] = []
    if (Array.isArray(item.photos)) {
      item.photos.forEach((fname, idx) => {
        let caption = ''
        if (item.photo_captions) {
          if (Array.isArray(item.photo_captions)) {
            caption = item.photo_captions[idx] || ''
          } else if (typeof item.photo_captions === 'object') {
            caption =
              (item.photo_captions as Record<string, string>)[fname] ||
              (item.photo_captions as Record<string, string>)[String(idx)] ||
              ''
          }
        }
        existingEntries.push({
          existingFilename: fname,
          previewUrl: workInstructionsService.getPhotoUrl(item, fname),
          caption,
        })
      })
    }
    setPhotoEntries(existingEntries)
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
      payloadFormData.append('key_point', formData.key_point.trim())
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

      // Handle photos and captions
      // Map of captions: dictionary with existing filename or generated index
      const captionsMap: Record<string, string> = {}

      // In PocketBase, if editing, we need to handle existing photos vs new file uploads
      // In PocketBase file fields (multiple): appending new File objects will add them.
      // If we want to keep specific existing files, we append them by filename or handle deletion.
      if (editingInstruction) {
        const existingFnamesToKeep = photoEntries
          .filter((p) => p.existingFilename)
          .map((p) => p.existingFilename!)

        // If some existing files were deleted by user, send the remaining ones
        if (Array.isArray(editingInstruction.photos)) {
          for (const oldFname of editingInstruction.photos) {
            if (!existingFnamesToKeep.includes(oldFname)) {
              // In PocketBase, setting photos- = filename removes that specific file
              payloadFormData.append('photos-', oldFname)
            }
          }
        }
      }

      // Append new photo files
      photoEntries.forEach((entry, idx) => {
        if (entry.file) {
          payloadFormData.append('photos', entry.file)
        }
        const key = entry.existingFilename || entry.file?.name || String(idx)
        if (entry.caption.trim()) {
          captionsMap[key] = entry.caption.trim()
        }
      })

      payloadFormData.append('photo_captions', JSON.stringify(captionsMap))

      setUploadProgress(60)

      if (editingInstruction) {
        const updated = await workInstructionsService.update(editingInstruction.id, payloadFormData)
        setInstructions((prev) => prev.map((i) => (i.id === editingInstruction.id ? updated : i)))
        if (activeVideoInstruction?.id === editingInstruction.id) {
          setActiveVideoInstruction(updated)
        }
        toast({
          title: 'Work instruction updated',
          description: `"${formData.title}" has been successfully saved to the database.`,
        })
      } else {
        const created = await workInstructionsService.create(payloadFormData)
        setInstructions((prev) => [created, ...prev])
        toast({
          title: 'Work instruction created',
          description: `"${formData.title}" has been saved to the database.`,
        })
      }

      setUploadProgress(100)
      setIsFormOpen(false)
    } catch (err: unknown) {
      console.error('Error saving instruction to database:', err)
      toast({
        title: 'Database save failed',
        description: err instanceof Error ? err.message : 'Could not save work instruction.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
      setUploadProgress(0)
    }
  }

  // Delete instruction from database
  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await workInstructionsService.delete(deleteTarget.id)
      setInstructions((prev) => prev.filter((i) => i.id !== deleteTarget.id))

      if (activeVideoInstruction?.id === deleteTarget.id) {
        setActiveVideoInstruction(null)
      }

      toast({
        title: 'Instruction deleted',
        description: `"${deleteTarget.title}" was removed from the database.`,
      })
      setDeleteTarget(null)
    } catch (err: unknown) {
      console.error('Error deleting instruction:', err)
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Failed to delete work instruction.',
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

      {/* ERROR ALERT BANNER (If database query failed) */}
      {loadError && (
        <div className="p-4 bg-red-50 border border-red-300 rounded-xl text-neutral-900 flex items-start justify-between gap-3 font-mono text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-red-900">Database Connection Error</p>
              <p className="text-red-700 font-sans mt-0.5">{loadError}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            className="text-xs font-mono border-red-300 hover:bg-red-100 text-red-900 h-8"
          >
            Retry Connection
          </Button>
        </div>
      )}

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

                  {/* TWI Key Point Alert Box */}
                  {activeVideoInstruction.key_point && (
                    <div className="col-span-1 md:col-span-3 rounded-lg border-2 border-black bg-neutral-100 p-3 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Key className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                            TWI Key Point (Ponto de Atenção)
                          </span>
                          <Badge className="bg-black text-white text-[9px] font-mono py-0 px-1.5">
                            Quality & Safety Critical
                          </Badge>
                        </div>
                        <p className="text-xs font-semibold text-neutral-900 font-sans leading-snug">
                          {activeVideoInstruction.key_point}
                        </p>
                      </div>
                    </div>
                  )}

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

                  {/* Multiple Photos Gallery / Miniatures */}
                  {Array.isArray(activeVideoInstruction.photos) &&
                    activeVideoInstruction.photos.length > 0 && (
                      <div className="col-span-1 md:col-span-3 pt-3 border-t border-neutral-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-black" />
                            Reference Photos & Zoom Inspection (
                            {activeVideoInstruction.photos.length})
                          </span>
                          <span className="text-[10px] text-neutral-400 font-mono">
                            Click photo to enlarge
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                          {activeVideoInstruction.photos.map((fname, pIdx) => {
                            const photoUrl = workInstructionsService.getPhotoUrl(
                              activeVideoInstruction,
                              fname,
                            )
                            let caption = ''
                            if (activeVideoInstruction.photo_captions) {
                              if (Array.isArray(activeVideoInstruction.photo_captions)) {
                                caption = activeVideoInstruction.photo_captions[pIdx] || ''
                              } else if (
                                typeof activeVideoInstruction.photo_captions === 'object'
                              ) {
                                caption =
                                  (activeVideoInstruction.photo_captions as Record<string, string>)[
                                    fname
                                  ] ||
                                  (activeVideoInstruction.photo_captions as Record<string, string>)[
                                    String(pIdx)
                                  ] ||
                                  ''
                              }
                            }

                            return (
                              <button
                                key={fname || pIdx}
                                type="button"
                                onClick={() =>
                                  setLightboxPhoto({
                                    url: photoUrl,
                                    caption,
                                    title: activeVideoInstruction.title,
                                  })
                                }
                                className="group relative aspect-square rounded-lg border border-neutral-300 overflow-hidden bg-neutral-100 hover:border-black transition focus:outline-none focus:ring-2 focus:ring-black text-left flex flex-col"
                              >
                                <img
                                  src={photoUrl}
                                  alt={caption || `Step reference ${pIdx + 1}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Maximize2 className="w-4 h-4 text-white" />
                                </div>
                                {caption && (
                                  <span className="absolute bottom-0 inset-x-0 bg-black/80 text-white text-[9px] font-sans px-1.5 py-0.5 truncate">
                                    {caption}
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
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

                      {/* Photo count indicator */}
                      {Array.isArray(item.photos) && item.photos.length > 0 && (
                        <span className="absolute top-2 right-2 bg-neutral-900/90 text-white text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-700 flex items-center gap-1">
                          <Camera className="w-3 h-3" />
                          {item.photos.length}
                        </span>
                      )}
                    </div>

                    {/* CONTENT BODY */}
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-sm font-bold text-neutral-900 group-hover:underline line-clamp-2">
                            {item.title}
                          </h4>
                          {isLeadOrAbove && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                openEditModal(item)
                              }}
                              className="p-1 text-neutral-400 hover:text-black hover:bg-neutral-100 rounded-sm transition shrink-0"
                              title="Edit instruction"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* TWI key point badge if present */}
                        {item.key_point && (
                          <div className="flex items-center gap-1 text-[11px] font-mono text-black font-semibold bg-neutral-100 px-2 py-0.5 rounded border border-neutral-300">
                            <Key className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.key_point}</span>
                          </div>
                        )}

                        <p className="text-xs text-neutral-600 line-clamp-2 font-sans">
                          {item.description || 'Standard shop-floor assembly procedure.'}
                        </p>
                      </div>

                      {/* Thumbnail mini photo preview row if item has photos */}
                      {Array.isArray(item.photos) && item.photos.length > 0 && (
                        <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
                          {item.photos.slice(0, 4).map((fname, idx) => (
                            <div
                              key={idx}
                              className="w-7 h-7 rounded border border-neutral-300 overflow-hidden bg-neutral-100 shrink-0"
                            >
                              <img
                                src={workInstructionsService.getPhotoUrl(item, fname)}
                                alt=""
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </div>
                          ))}
                          {item.photos.length > 4 && (
                            <span className="text-[10px] font-mono text-neutral-500">
                              +{item.photos.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-[11px] font-mono text-neutral-600">
                        <span className="truncate max-w-[170px] font-semibold text-neutral-800">
                          {modelObj?.name || 'Bike Model'}
                        </span>
                        <span className="flex items-center gap-1 text-black font-semibold">
                          View SOP <ChevronRight className="w-3 h-3" />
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
                      <th className="py-3 px-4">Key Point (TWI)</th>
                      <th className="py-3 px-4">Model</th>
                      <th className="py-3 px-4">Station</th>
                      <th className="py-3 px-4">Media</th>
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
                          <td className="py-3.5 px-4">
                            {item.key_point ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-black bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded max-w-xs truncate">
                                <Key className="w-3 h-3 shrink-0" />
                                <span className="truncate">{item.key_point}</span>
                              </span>
                            ) : (
                              <span className="text-neutral-400 text-xs">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-800 font-semibold text-xs">
                            {modelObj?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-700 text-xs">
                            {stationObj?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.video ? (
                                <Badge
                                  variant="outline"
                                  className="bg-neutral-100 text-neutral-800 border-neutral-300 font-mono text-[10px] flex items-center gap-1"
                                >
                                  <Video className="w-3 h-3 text-black" />
                                  {formatDuration(item.duration_seconds)}
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="bg-neutral-50 text-neutral-400 border-neutral-200 font-mono text-[10px]"
                                >
                                  No Video
                                </Badge>
                              )}
                              {Array.isArray(item.photos) && item.photos.length > 0 && (
                                <Badge
                                  variant="outline"
                                  className="bg-neutral-100 text-black border-neutral-400 font-mono text-[10px] flex items-center gap-1"
                                >
                                  <Camera className="w-3 h-3" />
                                  {item.photos.length} photos
                                </Badge>
                              )}
                            </div>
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
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                    Bike Model *
                  </Label>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    {isLoadingMetadata ? 'Loading models...' : `${bikeModels.length} models`}
                  </span>
                </div>
                {bikeModels.length === 0 && !isLoadingMetadata ? (
                  <div className="p-2 border border-red-200 bg-red-50 rounded text-[11px] text-red-700 font-mono">
                    No models found in database.
                  </div>
                ) : (
                  <Select
                    value={formData.model}
                    onValueChange={(val) => setFormData({ ...formData, model: val })}
                    disabled={isLoadingMetadata || bikeModels.length === 0}
                  >
                    <SelectTrigger className="text-xs bg-neutral-50 border-neutral-300 font-medium">
                      <SelectValue
                        placeholder={isLoadingMetadata ? 'Loading models...' : 'Select bike model'}
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {bikeModels.map((m) => (
                        <SelectItem key={m.id} value={m.id} className="text-xs">
                          {m.name} ({m.year})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                    Workstation *
                  </Label>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    {isLoadingMetadata ? 'Loading stations...' : `${workstations.length} stations`}
                  </span>
                </div>
                {workstations.length === 0 && !isLoadingMetadata ? (
                  <div className="p-2 border border-red-200 bg-red-50 rounded text-[11px] text-red-700 font-mono">
                    No workstations found in database.
                  </div>
                ) : (
                  <Select
                    value={formData.station}
                    onValueChange={(val) => setFormData({ ...formData, station: val })}
                    disabled={isLoadingMetadata || workstations.length === 0}
                  >
                    <SelectTrigger className="text-xs bg-neutral-50 border-neutral-300 font-medium">
                      <SelectValue
                        placeholder={
                          isLoadingMetadata ? 'Loading stations...' : 'Select workstation'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {workstations.map((st) => (
                        <SelectItem key={st.id} value={st.id} className="text-xs">
                          {st.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* Key Point (TWI - Training Within Industry) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-900 font-bold flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-black" />
                  Key Point / Ponto de Atenção (TWI)
                </Label>
                <span className="text-[10px] text-neutral-500 font-mono">
                  Optional • Highlighted on floor
                </span>
              </div>
              <Input
                placeholder="e.g.: Torque 12 Nm com torquímetro calibrado, conector trava ao clique sonoro"
                value={formData.key_point}
                onChange={(e) => setFormData({ ...formData, key_point: e.target.value })}
                className="text-xs bg-neutral-50 border-neutral-300 font-sans focus:ring-1 focus:ring-black"
              />
              <span className="text-[10px] text-neutral-500 font-mono block">
                Standard TWI practice: critical quality or safety tip that makes or breaks the step.
              </span>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase tracking-wider text-neutral-700">
                Procedure Description / Detailed Instructions
              </Label>
              <Textarea
                rows={3}
                placeholder="Step-by-step sequence of operations, tools, routing guidelines..."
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

            {/* Photos Upload & Gallery Section */}
            <div className="space-y-3 pt-3 border-t border-neutral-200">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-mono uppercase tracking-wider text-neutral-900 font-bold flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-black" />
                  Step Reference Photos (JPG / PNG up to 10MB each)
                </Label>
                <span className="text-[10px] text-neutral-500 font-mono">
                  {photoEntries.length} / 10 photos
                </span>
              </div>

              <div className="border-2 border-dashed border-neutral-300 rounded-lg p-3.5 bg-neutral-50 hover:bg-neutral-100/60 transition text-center">
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  id="instruction-photos-upload"
                  onChange={handlePhotoFilesSelected}
                  className="hidden"
                  disabled={photoEntries.length >= 10}
                />
                <label
                  htmlFor="instruction-photos-upload"
                  className={`cursor-pointer flex flex-col items-center justify-center space-y-1 ${
                    photoEntries.length >= 10 ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <ImageIcon className="w-5 h-5 text-neutral-500" />
                  <span className="text-xs font-mono text-neutral-900 font-semibold underline">
                    Select mobile photos or take camera snapshot
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    Upload multiple photos showing component alignment, wiring clips, torque marks
                  </span>
                </label>
              </div>

              {photoError && (
                <div className="p-2 bg-neutral-100 border border-neutral-400 rounded text-neutral-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{photoError}</span>
                </div>
              )}

              {/* List of staged/existing photos with caption inputs */}
              {photoEntries.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {photoEntries.map((entry, idx) => (
                    <div
                      key={entry.existingFilename || idx}
                      className="flex items-center gap-3 p-2 bg-neutral-50 rounded-lg border border-neutral-200 text-xs"
                    >
                      <div className="w-14 h-14 rounded border border-neutral-300 overflow-hidden bg-black shrink-0 relative">
                        <img
                          src={entry.previewUrl}
                          alt="Staged"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-neutral-500 uppercase">
                            Photo #{idx + 1}{' '}
                            {entry.existingFilename ? '(Saved)' : `(${entry.file?.name || 'New'})`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePhotoEntry(idx)}
                            className="text-neutral-400 hover:text-red-600 p-0.5 transition"
                            title="Remove photo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <Input
                          placeholder="Optional photo caption (e.g., Alinhamento do conector principal)"
                          value={entry.caption}
                          onChange={(e) => handleUpdatePhotoCaption(idx, e.target.value)}
                          className="h-7 text-xs bg-white border-neutral-300"
                        />
                      </div>
                    </div>
                  ))}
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
      {/* LIGHTBOX: ENLARGED PHOTO PREVIEW                                         */}
      {/* ========================================================================= */}
      <Dialog open={!!lightboxPhoto} onOpenChange={(open) => !open && setLightboxPhoto(null)}>
        <DialogContent className="max-w-4xl p-2 sm:p-4 bg-neutral-950 border-neutral-800 text-white">
          <DialogHeader className="px-2 pt-2 pb-0 flex flex-row items-center justify-between">
            <DialogTitle className="text-sm font-mono font-bold text-neutral-200">
              {lightboxPhoto?.title || 'Instruction Photo Detail'}
            </DialogTitle>
          </DialogHeader>

          <div className="relative flex flex-col items-center justify-center p-2">
            {lightboxPhoto && (
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || 'Enlarged photo'}
                className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain border border-neutral-800 shadow-2xl"
              />
            )}
            {lightboxPhoto?.caption && (
              <div className="mt-3 px-4 py-2 bg-neutral-900 border border-neutral-800 rounded-md text-xs font-sans text-neutral-200 text-center max-w-xl">
                {lightboxPhoto.caption}
              </div>
            )}
          </div>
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
