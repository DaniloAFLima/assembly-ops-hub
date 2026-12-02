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
  Tag,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  workInstructionsService,
  instructionStepsService,
  bikeModelsService,
  workstationsService,
} from '@/services/assembly'
import type { WorkInstruction, InstructionStep, BikeModel, Workstation } from '@/types/assembly'
import { ArrowUp, ArrowDown, ListOrdered, Printer, FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { printWorkInstructionPdf } from '@/lib/workInstructionPdf'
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

import { compressAndNormalizeImage, isHeicFile } from '@/lib/imageCompression'
import {
  getOrderedInstructionPhotos,
  getReferencedFigures,
  type OrderedInstructionPhoto,
} from '@/lib/workInstructionFigures'
import { PhotoAnnotationOverlay } from '@/components/PhotoAnnotationOverlay'
import { StepTextWithFigureLinks } from '@/components/StepTextWithFigureLinks'

// Max video upload size: 50MB; Max photo upload size: 25MB (compressed on client before upload)
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50MB
const ALLOWED_MIME_TYPES = ['video/mp4', 'video/webm']
const MAX_PHOTO_SIZE_BYTES = 25 * 1024 * 1024 // 25MB

interface PhotoEntry {
  file?: File
  previewUrl: string
  existingFilename?: string
  caption: string
  annotations?: import('@/types/assembly').PhotoAnnotation[]
}

export interface ModalStepEntry {
  id?: string // existing instruction_step id if saved in PB
  tempId: string // client-side identifier for keying
  step_number: number
  text: string
  photo?: string // existing filename
  photoFile?: File // newly picked file
  previewUrl?: string // preview url for display
  photo_caption: string
  key_point: string
  reason: string
  markedForDelete?: boolean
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
  const [allSteps, setAllSteps] = useState<InstructionStep[]>([])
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

  // Steps state in modal (Rodada B: TWI Steps: Step -> Key Point -> Reason)
  const [modalSteps, setModalSteps] = useState<ModalStepEntry[]>([])
  const [stepError, setStepError] = useState<string | null>(null)

  // Photo viewer lightbox
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string
    caption?: string
    title?: string
    figureLabel?: string
    annotations?: import('@/types/assembly').PhotoAnnotation[]
    // If opened from edit modal with capability to edit markers:
    photoIndex?: number
    isEditable?: boolean
  } | null>(null)

  // Annotation tool controls for lightbox editing
  const [annotationType, setAnnotationType] = useState<'arrow' | 'circle'>('arrow')
  const [annotationColor, setAnnotationColor] = useState<'black' | 'green'>('green')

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
      const [modelsData, stationsData, instructionsData, stepsData] = await Promise.all([
        bikeModelsService.getAll(),
        workstationsService.getAll(),
        workInstructionsService.getAll(),
        instructionStepsService.getAll().catch((err) => {
          console.warn('Could not fetch instruction steps:', err)
          return [] as InstructionStep[]
        }),
      ])

      setBikeModels(modelsData)
      setWorkstations(stationsData)
      setInstructions(instructionsData)
      setAllSteps(stepsData)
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

  // Group steps by instruction ID for instant access
  const stepsByInstructionId = useMemo(() => {
    const map = new Map<string, InstructionStep[]>()
    allSteps.forEach((st) => {
      const existing = map.get(st.instruction) || []
      existing.push(st)
      map.set(st.instruction, existing)
    })
    // Sort each group by step_number
    map.forEach((list) => {
      list.sort((a, b) => a.step_number - b.step_number)
    })
    return map
  }, [allSteps])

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

  // Photos helper: handle adding new photos from device with client-side compression & HEIC support (up to 20 photos)
  const handlePhotoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null)
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const newEntries: PhotoEntry[] = []
    for (const f of files) {
      const isHeic = isHeicFile(f)
      if (!f.type.startsWith('image/') && !isHeic) {
        setPhotoError('Only image files (JPG, PNG, WebP, HEIC) are allowed for photos.')
        continue
      }
      if (f.size > MAX_PHOTO_SIZE_BYTES) {
        setPhotoError(
          `Photo ${f.name} exceeds 25MB limit (${(f.size / (1024 * 1024)).toFixed(1)}MB). Please choose a photo under 25MB.`,
        )
        continue
      }

      try {
        // Compress down to max ~2000px, 0.85 quality JPG, converting HEIC if needed
        const processedFile = await compressAndNormalizeImage(f)
        newEntries.push({
          file: processedFile,
          previewUrl: URL.createObjectURL(processedFile),
          caption: '',
          annotations: [],
        })
      } catch (procErr) {
        console.warn('Image processing fallback to raw file:', procErr)
        newEntries.push({
          file: f,
          previewUrl: URL.createObjectURL(f),
          caption: '',
          annotations: [],
        })
      }
    }

    setPhotoEntries((prev) => [...prev, ...newEntries].slice(0, 20))
    e.target.value = ''
  }

  const handleRemovePhotoEntry = (index: number) => {
    setPhotoEntries((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleMovePhotoEntry = (index: number, direction: 'up' | 'down') => {
    setPhotoEntries((prev) => {
      if (direction === 'up' && index === 0) return prev
      if (direction === 'down' && index === prev.length - 1) return prev
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      const copy = [...prev]
      const temp = copy[index]
      copy[index] = copy[targetIndex]
      copy[targetIndex] = temp
      return copy
    })
  }

  const handleUpdatePhotoCaption = (index: number, caption: string) => {
    setPhotoEntries((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, caption } : entry)),
    )
  }

  const handleAddPhotoAnnotation = (
    photoIdx: number,
    annotation: Omit<import('@/types/assembly').PhotoAnnotation, 'id'>,
  ) => {
    const newAnn: import('@/types/assembly').PhotoAnnotation = {
      ...annotation,
      id: 'ann_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    }

    setPhotoEntries((prev) =>
      prev.map((entry, idx) =>
        idx === photoIdx
          ? {
              ...entry,
              annotations: [...(entry.annotations || []), newAnn],
            }
          : entry,
      ),
    )

    // Also update current lightbox view
    setLightboxPhoto((prev) => {
      if (!prev || prev.photoIndex !== photoIdx) return prev
      return {
        ...prev,
        annotations: [...(prev.annotations || []), newAnn],
      }
    })
  }

  const handleRemovePhotoAnnotation = (photoIdx: number, annId: string) => {
    setPhotoEntries((prev) =>
      prev.map((entry, idx) =>
        idx === photoIdx
          ? {
              ...entry,
              annotations: (entry.annotations || []).filter((a) => a.id !== annId),
            }
          : entry,
      ),
    )

    setLightboxPhoto((prev) => {
      if (!prev || prev.photoIndex !== photoIdx) return prev
      return {
        ...prev,
        annotations: (prev.annotations || []).filter((a) => a.id !== annId),
      }
    })
  }

  // =========================================================================
  // STEPS MANAGEMENT HELPERS (Modal)
  // =========================================================================
  const handleAddStep = () => {
    setStepError(null)
    setModalSteps((prev) => {
      const activeCount = prev.filter((s) => !s.markedForDelete).length
      const newStep: ModalStepEntry = {
        tempId: 'new_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        step_number: activeCount + 1,
        text: '',
        photo_caption: '',
        key_point: '',
        reason: '',
      }
      return [...prev, newStep]
    })
  }

  const handleUpdateStepField = (
    tempId: string,
    field: 'text' | 'key_point' | 'reason' | 'photo_caption',
    value: string,
  ) => {
    setModalSteps((prev) =>
      prev.map((step) => (step.tempId === tempId ? { ...step, [field]: value } : step)),
    )
  }

  const handleStepPhotoSelected = async (
    tempId: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setStepError(null)
    const file = e.target.files?.[0]
    if (!file) return

    const isHeic = isHeicFile(file)
    if (!file.type.startsWith('image/') && !isHeic) {
      setStepError('Only JPG, PNG, WebP or HEIC images are allowed.')
      e.target.value = ''
      return
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setStepError(`Photo exceeds 25MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB).`)
      e.target.value = ''
      return
    }

    try {
      // Compress step photo down to max ~2000px, 0.85 quality JPG, converting HEIC if needed
      const processedFile = await compressAndNormalizeImage(file)
      const previewUrl = URL.createObjectURL(processedFile)
      setModalSteps((prev) =>
        prev.map((step) =>
          step.tempId === tempId
            ? {
                ...step,
                photoFile: processedFile,
                previewUrl,
              }
            : step,
        ),
      )
    } catch (procErr) {
      console.warn('Step photo processing fallback:', procErr)
      const previewUrl = URL.createObjectURL(file)
      setModalSteps((prev) =>
        prev.map((step) =>
          step.tempId === tempId
            ? {
                ...step,
                photoFile: file,
                previewUrl,
              }
            : step,
        ),
      )
    }
    e.target.value = ''
  }

  const handleRemoveStepPhoto = (tempId: string) => {
    setModalSteps((prev) =>
      prev.map((step) =>
        step.tempId === tempId
          ? {
              ...step,
              photo: undefined,
              photoFile: undefined,
              previewUrl: undefined,
            }
          : step,
      ),
    )
  }

  const handleRemoveStep = (tempId: string) => {
    setModalSteps((prev) => {
      const target = prev.find((s) => s.tempId === tempId)
      let nextList: ModalStepEntry[] = []
      if (target?.id) {
        // Mark for deletion if it exists on PB
        nextList = prev.map((s) => (s.tempId === tempId ? { ...s, markedForDelete: true } : s))
      } else {
        // Remove outright if it was newly added
        nextList = prev.filter((s) => s.tempId !== tempId)
      }

      // Re-number active steps sequentially
      let currentNumber = 1
      return nextList.map((s) => {
        if (!s.markedForDelete) {
          const updated = { ...s, step_number: currentNumber }
          currentNumber++
          return updated
        }
        return s
      })
    })
  }

  const handleMoveStep = (tempId: string, direction: 'up' | 'down') => {
    setModalSteps((prev) => {
      const activeSteps = prev.filter((s) => !s.markedForDelete)
      const currentIndex = activeSteps.findIndex((s) => s.tempId === tempId)
      if (currentIndex === -1) return prev
      if (direction === 'up' && currentIndex === 0) return prev
      if (direction === 'down' && currentIndex === activeSteps.length - 1) return prev

      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
      const swapped = [...activeSteps]
      const temp = swapped[currentIndex]
      swapped[currentIndex] = swapped[targetIndex]
      swapped[targetIndex] = temp

      // Reassign sequential step numbers
      const updatedActive = swapped.map((step, idx) => ({
        ...step,
        step_number: idx + 1,
      }))

      // Merge back with marked-for-delete items
      const deletedSteps = prev.filter((s) => s.markedForDelete)
      return [...updatedActive, ...deletedSteps]
    })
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
    setModalSteps([])
    setStepError(null)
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

  // Open Edit Modal (loads all existing fields, video preview, photos, captions and steps)
  const openEditModal = async (item: WorkInstruction) => {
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
    setStepError(null)
    setUploadProgress(0)

    // Parse existing photos & captions using ordered instruction photos helper
    const ordered = getOrderedInstructionPhotos(item, (inst, fname) =>
      workInstructionsService.getPhotoUrl(inst, fname),
    )
    const existingEntries: PhotoEntry[] = ordered.map((fig) => ({
      existingFilename: fig.filename,
      previewUrl: fig.url,
      caption: fig.caption,
      annotations: fig.annotations,
    }))
    setPhotoEntries(existingEntries)

    // Load steps for this instruction
    // Use cached in allSteps or fetch fresh from PocketBase
    try {
      const liveSteps = await instructionStepsService.getByInstructionId(item.id)
      const mappedSteps: ModalStepEntry[] = liveSteps.map((st) => ({
        id: st.id,
        tempId: 'step_' + st.id,
        step_number: st.step_number,
        text: st.text,
        photo: st.photo,
        previewUrl: st.photo ? instructionStepsService.getPhotoUrl(st) : undefined,
        photo_caption: st.photo_caption || '',
        key_point: st.key_point || '',
        reason: st.reason || '',
      }))
      setModalSteps(mappedSteps)
    } catch (stepLoadErr) {
      console.warn('Could not load live steps for editing:', stepLoadErr)
      const cached = stepsByInstructionId.get(item.id) || []
      const mappedSteps: ModalStepEntry[] = cached.map((st) => ({
        id: st.id,
        tempId: 'step_' + st.id,
        step_number: st.step_number,
        text: st.text,
        photo: st.photo,
        previewUrl: st.photo ? instructionStepsService.getPhotoUrl(st) : undefined,
        photo_caption: st.photo_caption || '',
        key_point: st.key_point || '',
        reason: st.reason || '',
      }))
      setModalSteps(mappedSteps)
    }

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

      // Handle photos, captions, ordering, and annotations
      const captionsMap: Record<string, string> = {}
      const annotationsMap: Record<string, import('@/types/assembly').PhotoAnnotation[]> = {}
      const photoOrderList: string[] = []

      // In PocketBase, if editing, remove deleted photos
      if (editingInstruction) {
        const existingFnamesToKeep = photoEntries
          .filter((p) => p.existingFilename)
          .map((p) => p.existingFilename!)

        if (Array.isArray(editingInstruction.photos)) {
          for (const oldFname of editingInstruction.photos) {
            if (!existingFnamesToKeep.includes(oldFname)) {
              payloadFormData.append('photos-', oldFname)
            }
          }
        }
      }

      // Append new photo files and build captions & annotations map
      photoEntries.forEach((entry, idx) => {
        if (entry.file) {
          payloadFormData.append('photos', entry.file)
        }
        if (entry.existingFilename) {
          photoOrderList.push(entry.existingFilename)
        }

        const trimmedCaption = entry.caption.trim()
        if (trimmedCaption) {
          // Register by index for positional resilience (especially for new files where filename is generated on PB)
          captionsMap[String(idx)] = trimmedCaption
          if (entry.existingFilename) {
            captionsMap[entry.existingFilename] = trimmedCaption
          }
          if (entry.file?.name) {
            captionsMap[entry.file.name] = trimmedCaption
          }
        }

        if (entry.annotations && entry.annotations.length > 0) {
          // Normalização resiliente: registra pelo índice posicional E pelo existingFilename / local filename
          // Garantindo que fotos existentes e fotos novas enviadas/comprimidas resolvam na leitura getOrderedInstructionPhotos
          annotationsMap[String(idx)] = entry.annotations
          if (entry.existingFilename) {
            annotationsMap[entry.existingFilename] = entry.annotations
          }
          if (entry.file?.name) {
            annotationsMap[entry.file.name] = entry.annotations
          }
        }
      })

      payloadFormData.append('photo_captions', JSON.stringify(captionsMap))
      payloadFormData.append('photo_order', JSON.stringify(photoOrderList))
      payloadFormData.append('photo_annotations', JSON.stringify(annotationsMap))

      setUploadProgress(40)

      let savedInstruction: WorkInstruction
      if (editingInstruction) {
        savedInstruction = await workInstructionsService.update(
          editingInstruction.id,
          payloadFormData,
        )
        setInstructions((prev) =>
          prev.map((i) => (i.id === editingInstruction.id ? savedInstruction : i)),
        )
        if (activeVideoInstruction?.id === editingInstruction.id) {
          setActiveVideoInstruction(savedInstruction)
        }
      } else {
        savedInstruction = await workInstructionsService.create(payloadFormData)
        setInstructions((prev) => [savedInstruction, ...prev])
      }

      setUploadProgress(60)

      // =========================================================================
      // PERSIST STEPS (Rodada B: instruction_steps)
      // =========================================================================
      // 1. Delete steps marked for deletion
      const stepsToDelete = modalSteps.filter((s) => s.markedForDelete && s.id)
      for (const step of stepsToDelete) {
        try {
          await instructionStepsService.delete(step.id!)
        } catch (delErr) {
          console.warn('Could not delete step:', step.id, delErr)
        }
      }

      // 2. Create or Update active steps
      const activeSteps = modalSteps.filter((s) => !s.markedForDelete && s.text.trim())
      for (let i = 0; i < activeSteps.length; i++) {
        const step = activeSteps[i]
        const stepNum = i + 1

        const stepFormData = new FormData()
        stepFormData.append('instruction', savedInstruction.id)
        stepFormData.append('step_number', String(stepNum))
        stepFormData.append('text', step.text.trim())
        stepFormData.append('photo_caption', (step.photo_caption || '').trim())
        stepFormData.append('key_point', (step.key_point || '').trim())
        stepFormData.append('reason', (step.reason || '').trim())

        if (step.photoFile) {
          stepFormData.append('photo', step.photoFile)
        } else if (!step.photo && step.id) {
          // Photo was cleared
          stepFormData.append('photo', '')
        }

        if (step.id) {
          await instructionStepsService.update(step.id, stepFormData)
        } else {
          await instructionStepsService.create(stepFormData)
        }
      }

      setUploadProgress(85)

      // Refresh all steps from database so listing and worker view are fully synchronized
      try {
        const freshSteps = await instructionStepsService.getAll()
        setAllSteps(freshSteps)
      } catch (stepsRefreshErr) {
        console.warn('Could not refresh steps after save:', stepsRefreshErr)
      }

      toast({
        title: editingInstruction ? 'Work instruction updated' : 'Work instruction created',
        description: `"${formData.title}" and its steps were successfully saved to the database.`,
      })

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
      // Cascade delete in PB or state cleanup
      setAllSteps((prev) => prev.filter((s) => s.instruction !== deleteTarget.id))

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
                Standardized Video SOPs & Assembly Protocols • Assembly Ops Hub Floor Execution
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
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      printWorkInstructionPdf({
                        instruction: activeVideoInstruction,
                        steps: stepsByInstructionId.get(activeVideoInstruction.id) || [],
                        model: modelMap.get(activeVideoInstruction.model),
                        station: stationMap.get(activeVideoInstruction.station),
                      })
                    }
                    className="h-8 px-2.5 text-xs font-mono font-bold bg-white text-black border-white hover:bg-neutral-200 transition flex items-center gap-1.5"
                    title="Generate and print clean TWI Work Instruction PDF"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Download PDF</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActiveVideoInstruction(null)}
                    className="text-neutral-400 hover:text-white hover:bg-neutral-800 h-8 w-8 p-0"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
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

                  {/* TWI Key Point Alert Box (Instruction-level) */}
                  {activeVideoInstruction.key_point && (
                    <div className="col-span-1 md:col-span-3 rounded-lg border-2 border-black bg-neutral-100 p-3 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Key className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                            TWI Key Point (Critical Attention Point)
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

                  {/* NUMBERED STEPS SEQUENCE (Rodada B: TWI Step -> Key Point -> Reason) */}
                  {stepsByInstructionId.get(activeVideoInstruction.id)?.length ? (
                    <div className="col-span-1 md:col-span-3 pt-4 border-t border-neutral-200 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded bg-black text-white flex items-center justify-center text-xs font-bold">
                            <ListOrdered className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900">
                              Assembly Execution Steps (TWI Standard Sequence)
                            </span>
                            <span className="text-[11px] text-neutral-500 font-mono ml-2">
                              • Step → Key Point → Reason
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className="bg-neutral-100 text-black border-neutral-400 font-mono text-[11px] font-bold"
                        >
                          {stepsByInstructionId.get(activeVideoInstruction.id)!.length} Steps Total
                        </Badge>
                      </div>

                      {/* Numbered vertical sequence */}
                      <div className="space-y-3 font-sans">
                        {(() => {
                          const allAvailableFigures = getOrderedInstructionPhotos(
                            activeVideoInstruction,
                            (inst, fname) => workInstructionsService.getPhotoUrl(inst, fname),
                          )

                          return stepsByInstructionId.get(activeVideoInstruction.id)!.map((st) => {
                            const stepPhotoUrl = st.photo
                              ? instructionStepsService.getPhotoUrl(st)
                              : null

                            // Matched figure from instruction photos if step photo points to one
                            const matchedInstructionPhoto = st.photo
                              ? allAvailableFigures.find((f) => f.filename === st.photo)
                              : undefined

                            const stepAnnotations = matchedInstructionPhoto?.annotations || []

                            // Figures referenced inside step text ("as per Figure N", "Figure 2", etc.)
                            const referencedFigures = getReferencedFigures(
                              st.text,
                              allAvailableFigures,
                            )

                            return (
                              <div
                                key={st.id}
                                className="rounded-xl border border-neutral-300 bg-neutral-50/60 hover:bg-neutral-50 hover:border-black transition-all p-4 flex flex-col md:flex-row gap-4 items-start shadow-2xs"
                              >
                                {/* Highlighted Step Number */}
                                <div className="flex items-center md:flex-col md:items-center gap-2 shrink-0">
                                  <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center font-mono font-bold text-base shadow-xs">
                                    {st.step_number}
                                  </div>
                                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 font-semibold">
                                    Step {st.step_number}
                                  </span>
                                </div>

                                {/* Step Content: Text + TWI Key Point + Reason */}
                                <div className="flex-1 space-y-2.5 min-w-0">
                                  {/* Short one-phrase instruction of what to do with clickable Figure chips */}
                                  <div className="space-y-0.5">
                                    <p className="text-sm md:text-base font-bold text-neutral-900 leading-snug">
                                      <StepTextWithFigureLinks
                                        text={st.text}
                                        availableFigures={allAvailableFigures}
                                        onOpenFigure={(fig) =>
                                          setLightboxPhoto({
                                            url: fig.url,
                                            caption: fig.caption,
                                            title: `${activeVideoInstruction.title} • ${fig.figureLabel}`,
                                            figureLabel: fig.figureLabel,
                                            annotations: fig.annotations,
                                            isEditable: false,
                                          })
                                        }
                                      />
                                    </p>
                                  </div>

                                  {/* TWI Key Point with Quality & Safety Critical badge */}
                                  {st.key_point && (
                                    <div className="p-2.5 rounded-lg border-2 border-black bg-white flex items-start gap-2.5 shadow-2xs">
                                      <Key className="w-4 h-4 text-black shrink-0 mt-0.5" />
                                      <div className="space-y-0.5 flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-black">
                                            Key Point
                                          </span>
                                          <Badge className="bg-black text-white text-[9px] font-mono font-bold py-0 px-1.5 rounded-sm">
                                            Quality & Safety Critical
                                          </Badge>
                                        </div>
                                        <p className="text-xs font-semibold text-neutral-900 leading-snug">
                                          {st.key_point}
                                        </p>
                                      </div>
                                    </div>
                                  )}

                                  {/* Reason (Why it matters, in smaller text) */}
                                  {st.reason && (
                                    <div className="flex items-start gap-2 px-2.5 py-1.5 rounded-md bg-neutral-200/70 text-neutral-800 text-xs font-sans">
                                      <span className="font-mono font-bold text-[10px] uppercase text-neutral-600 shrink-0 mt-0.5">
                                        Reason:
                                      </span>
                                      <p className="text-xs text-neutral-700 italic leading-snug">
                                        {st.reason}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {/* Step Visual Column: Step Photo + Referenced Figures (Mobile-friendly, comfortable reading) */}
                                {(stepPhotoUrl || referencedFigures.length > 0) && (
                                  <div className="w-full md:w-56 shrink-0 flex flex-col gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-neutral-200">
                                    {/* Dedicated Step Photo (with annotations aligned if matched to instruction figures) */}
                                    {stepPhotoUrl && (
                                      <div className="space-y-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setLightboxPhoto({
                                              url: stepPhotoUrl,
                                              caption:
                                                st.photo_caption ||
                                                matchedInstructionPhoto?.caption ||
                                                st.text,
                                              title: `Step ${st.step_number}: ${st.text}`,
                                              figureLabel: matchedInstructionPhoto?.figureLabel,
                                              annotations: stepAnnotations,
                                              isEditable: false,
                                            })
                                          }
                                          className="group relative w-full aspect-4/3 rounded-lg border border-neutral-300 overflow-hidden bg-neutral-950 hover:border-black transition focus:outline-none focus:ring-2 focus:ring-black flex flex-col items-center justify-center text-left"
                                        >
                                          <img
                                            src={stepPhotoUrl}
                                            alt={st.photo_caption || `Step ${st.step_number}`}
                                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                                            loading="lazy"
                                          />
                                          {stepAnnotations.length > 0 && (
                                            <PhotoAnnotationOverlay annotations={stepAnnotations} />
                                          )}
                                          {matchedInstructionPhoto && (
                                            <span className="absolute top-1 left-1 bg-black text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shadow-sm z-10">
                                              {matchedInstructionPhoto.figureLabel}
                                            </span>
                                          )}
                                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                            <Maximize2 className="w-5 h-5" />
                                          </div>
                                          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[9px] font-mono px-1.5 py-0.5 rounded">
                                            Zoom
                                          </span>
                                        </button>
                                        {st.photo_caption && (
                                          <p className="text-[10px] text-neutral-600 font-sans line-clamp-2 leading-tight">
                                            {st.photo_caption}
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {/* Referenced Figures ("as per Figure N") rendered inside the step card */}
                                    {referencedFigures.length > 0 && (
                                      <div className="space-y-1.5">
                                        <div className="flex items-center gap-1">
                                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-500">
                                            Referenced{' '}
                                            {referencedFigures.length === 1 ? 'Figure' : 'Figures'}:
                                          </span>
                                        </div>
                                        <div
                                          className={`grid gap-1.5 ${
                                            referencedFigures.length === 1
                                              ? 'grid-cols-1'
                                              : 'grid-cols-2'
                                          }`}
                                        >
                                          {referencedFigures.map((fig) => {
                                            // Avoid repeating if step photo already displayed this exact figure
                                            if (
                                              st.photo &&
                                              matchedInstructionPhoto?.figureNumber ===
                                                fig.figureNumber
                                            ) {
                                              return null
                                            }

                                            return (
                                              <button
                                                key={`ref-${st.id}-${fig.figureNumber}`}
                                                type="button"
                                                onClick={() =>
                                                  setLightboxPhoto({
                                                    url: fig.url,
                                                    caption: fig.caption,
                                                    title: `${activeVideoInstruction.title} • ${fig.figureLabel}`,
                                                    figureLabel: fig.figureLabel,
                                                    annotations: fig.annotations,
                                                    isEditable: false,
                                                  })
                                                }
                                                className="group relative aspect-4/3 rounded-lg border border-neutral-300 overflow-hidden bg-neutral-950 hover:border-black transition focus:outline-none focus:ring-2 focus:ring-black text-left flex flex-col"
                                                title={`Click to enlarge ${fig.figureLabel}${fig.caption ? `: ${fig.caption}` : ''}`}
                                              >
                                                <img
                                                  src={fig.url}
                                                  alt={fig.caption || fig.figureLabel}
                                                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                                                  loading="lazy"
                                                />
                                                {fig.annotations.length > 0 && (
                                                  <PhotoAnnotationOverlay
                                                    annotations={fig.annotations}
                                                  />
                                                )}
                                                {/* Figure Badge */}
                                                <span className="absolute top-1 left-1 bg-black text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shadow-sm z-10">
                                                  {fig.figureLabel}
                                                </span>
                                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                                  <Maximize2 className="w-4 h-4" />
                                                </div>
                                                {fig.caption && (
                                                  <span className="absolute bottom-0 inset-x-0 bg-black/85 text-white text-[9px] font-sans px-1 py-0.5 truncate">
                                                    {fig.caption}
                                                  </span>
                                                )}
                                              </button>
                                            )
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })
                        })()}
                      </div>
                    </div>
                  ) : null}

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

                  {/* Multiple Photos Gallery / Numbered Figures with Badges & Markers */}
                  {Array.isArray(activeVideoInstruction.photos) &&
                    activeVideoInstruction.photos.length > 0 &&
                    (() => {
                      const orderedActivePhotos = getOrderedInstructionPhotos(
                        activeVideoInstruction,
                        (inst, fname) => workInstructionsService.getPhotoUrl(inst, fname),
                      )

                      return (
                        <div className="col-span-1 md:col-span-3 pt-3 border-t border-neutral-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-black" />
                              Technical Figures Gallery ({orderedActivePhotos.length})
                            </span>
                            <span className="text-[10px] text-neutral-400 font-mono">
                              Numbered Figure 1 to {orderedActivePhotos.length} • Click to enlarge
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                            {orderedActivePhotos.map((fig) => {
                              return (
                                <button
                                  key={fig.filename || fig.figureNumber}
                                  type="button"
                                  onClick={() =>
                                    setLightboxPhoto({
                                      url: fig.url,
                                      caption: fig.caption,
                                      title: `${activeVideoInstruction.title} • ${fig.figureLabel}`,
                                      figureLabel: fig.figureLabel,
                                      annotations: fig.annotations,
                                      isEditable: false,
                                    })
                                  }
                                  className="group relative aspect-square rounded-lg border border-neutral-300 overflow-hidden bg-neutral-100 hover:border-black transition focus:outline-none focus:ring-2 focus:ring-black text-left flex flex-col"
                                >
                                  <img
                                    src={fig.url}
                                    alt={fig.caption || fig.figureLabel}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    loading="lazy"
                                  />
                                  {/* Annotation overlay preview on miniature */}
                                  {fig.annotations.length > 0 && (
                                    <div className="absolute inset-0 pointer-events-none">
                                      <PhotoAnnotationOverlay annotations={fig.annotations} />
                                    </div>
                                  )}
                                  {/* Figure Badge */}
                                  <span className="absolute top-1 left-1 bg-black text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shadow-sm z-10">
                                    {fig.figureLabel}
                                  </span>

                                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Maximize2 className="w-4 h-4 text-white" />
                                  </div>
                                  {fig.caption && (
                                    <span className="absolute bottom-0 inset-x-0 bg-black/85 text-white text-[9px] font-sans px-1.5 py-0.5 truncate">
                                      {fig.caption}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()}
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
                            Floor Execution Clip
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

                      {/* Photo count indicator & Step count badge overlay */}
                      <div className="absolute top-2 right-2 flex items-center gap-1.5">
                        {(stepsByInstructionId.get(item.id)?.length || 0) > 0 && (
                          <span className="bg-black/90 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-neutral-700 flex items-center gap-1 shadow-xs">
                            <ListOrdered className="w-3 h-3" />
                            {stepsByInstructionId.get(item.id)!.length}{' '}
                            {stepsByInstructionId.get(item.id)!.length === 1 ? 'step' : 'steps'}
                          </span>
                        )}
                        {Array.isArray(item.photos) && item.photos.length > 0 && (
                          <span className="bg-neutral-900/90 text-white text-[10px] font-mono px-1.5 py-0.5 rounded border border-neutral-700 flex items-center gap-1">
                            <Camera className="w-3 h-3" />
                            {item.photos.length}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* CONTENT BODY */}
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-1">
                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-neutral-900 group-hover:underline line-clamp-2">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {(stepsByInstructionId.get(item.id)?.length || 0) > 0 && (
                                <Badge
                                  variant="outline"
                                  className="bg-neutral-100 text-neutral-900 border-neutral-300 text-[10px] font-mono font-semibold py-0 px-1.5"
                                >
                                  <ListOrdered className="w-3 h-3 mr-1" />
                                  {stepsByInstructionId.get(item.id)!.length}{' '}
                                  {stepsByInstructionId.get(item.id)!.length === 1
                                    ? 'Numbered Step'
                                    : 'Numbered Steps'}
                                </Badge>
                              )}
                              {Array.isArray(item.photos) && item.photos.length > 0 && (
                                <Badge
                                  variant="outline"
                                  className="bg-neutral-100 text-black border-neutral-300 text-[10px] font-mono font-semibold py-0 px-1.5"
                                >
                                  <Camera className="w-3 h-3 mr-1" />
                                  {item.photos.length}{' '}
                                  {item.photos.length === 1 ? 'Figure' : 'Figures'}
                                </Badge>
                              )}
                            </div>
                          </div>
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
                      {Array.isArray(item.photos) &&
                        item.photos.length > 0 &&
                        (() => {
                          const orderedMini = getOrderedInstructionPhotos(item, (inst, fname) =>
                            workInstructionsService.getPhotoUrl(inst, fname),
                          )
                          return (
                            <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
                              {orderedMini.slice(0, 4).map((fig) => (
                                <div
                                  key={fig.filename || fig.figureNumber}
                                  className="relative w-8 h-8 rounded border border-neutral-300 overflow-hidden bg-neutral-100 shrink-0 group/mini"
                                  title={fig.figureLabel}
                                >
                                  <img
                                    src={fig.url}
                                    alt={fig.figureLabel}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                  <span className="absolute bottom-0 inset-x-0 bg-black/80 text-white text-[7px] font-mono text-center leading-tight">
                                    F{fig.figureNumber}
                                  </span>
                                </div>
                              ))}
                              {orderedMini.length > 4 && (
                                <span className="text-[10px] font-mono text-neutral-500">
                                  +{orderedMini.length - 4}
                                </span>
                              )}
                            </div>
                          )
                        })()}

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
                              {(stepsByInstructionId.get(item.id)?.length || 0) > 0 && (
                                <Badge
                                  variant="outline"
                                  className="bg-black text-white border-black font-mono text-[10px] flex items-center gap-1"
                                >
                                  <ListOrdered className="w-3 h-3" />
                                  {stepsByInstructionId.get(item.id)!.length}{' '}
                                  {stepsByInstructionId.get(item.id)!.length === 1
                                    ? 'step'
                                    : 'steps'}
                                </Badge>
                              )}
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
                                  {item.photos.length}{' '}
                                  {item.photos.length === 1 ? 'figure' : 'figures'}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  printWorkInstructionPdf({
                                    instruction: item,
                                    steps: stepsByInstructionId.get(item.id) || [],
                                    model: modelMap.get(item.model),
                                    station: stationMap.get(item.station),
                                  })
                                }
                                title="Download PDF / Print SOP Sheet"
                                className="h-8 w-8 p-0 text-neutral-600 hover:text-black hover:bg-neutral-100"
                              >
                                <FileDown className="w-4 h-4" />
                              </Button>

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
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          // Bloquear fechamento se o lightbox estiver aberto para evitar perda de dados por vazamento de eventos
          if (!open && lightboxPhoto) {
            return
          }
          setIsFormOpen(open)
        }}
      >
        <DialogContent
          className="max-w-3xl max-h-[92vh] overflow-y-auto bg-white border-neutral-300"
          onPointerDownOutside={(e) => {
            if (lightboxPhoto) {
              e.preventDefault()
            }
          }}
          onInteractOutside={(e) => {
            if (lightboxPhoto) {
              e.preventDefault()
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900 font-sans">
              {editingInstruction ? 'Edit Work Instruction' : 'Add Assembly Work Instruction'}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500 font-mono">
              Link an instruction video clip and numbered TWI steps to a bike model and workstation.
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
                  Key Point (Critical Attention Point - TWI)
                </Label>
                <span className="text-[10px] text-neutral-500 font-mono">
                  Optional • Highlighted on floor
                </span>
              </div>
              <Input
                placeholder="e.g.: Torque to 12 Nm with calibrated torque wrench, connector locks on audible click"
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

            {/* Photos Upload, Re-order, and Figures Section (Up to 20 photos) */}
            <div className="space-y-3 pt-3 border-t border-neutral-200">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-mono uppercase tracking-wider text-neutral-900 font-bold flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-black" />
                    Numbered Technical Figures (Figure 1, Figure 2...)
                  </Label>
                  <p className="text-[10px] text-neutral-500 font-mono">
                    Reorder photos to change Figure numbers automatically. Click image to add arrows
                    or circles.
                  </p>
                </div>
                <span className="text-[10px] text-neutral-600 font-mono font-bold bg-neutral-100 px-2 py-0.5 rounded border border-neutral-300">
                  {photoEntries.length} / 20 photos
                </span>
              </div>

              <div className="border-2 border-dashed border-neutral-300 rounded-lg p-3.5 bg-neutral-50 hover:bg-neutral-100/60 transition text-center">
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/jpg,image/heic,image/heif,.heic,.heif"
                  id="instruction-photos-upload"
                  onChange={handlePhotoFilesSelected}
                  className="hidden"
                  disabled={photoEntries.length >= 20}
                />
                <label
                  htmlFor="instruction-photos-upload"
                  className={`cursor-pointer flex flex-col items-center justify-center space-y-1 ${
                    photoEntries.length >= 20 ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <ImageIcon className="w-5 h-5 text-neutral-500" />
                  <span className="text-xs font-mono text-neutral-900 font-semibold underline">
                    Select mobile photos or take camera snapshot (Up to 20)
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    Upload up to 20 reference views (max 25MB each). Automatic client compression.
                  </span>
                </label>
              </div>

              {photoError && (
                <div className="p-2 bg-neutral-100 border border-neutral-400 rounded text-neutral-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{photoError}</span>
                </div>
              )}

              {/* List of staged/existing photos with reorder controls and Figure badges */}
              {photoEntries.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {photoEntries.map((entry, idx) => {
                    const figNum = idx + 1
                    const hasAnnotations = (entry.annotations || []).length > 0

                    return (
                      <div
                        key={
                          entry.existingFilename
                            ? `exist_${entry.existingFilename}_${idx}`
                            : `new_${idx}`
                        }
                        className="flex items-center gap-3 p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs hover:border-neutral-300 transition"
                      >
                        {/* Reorder Buttons Up / Down */}
                        <div className="flex flex-col gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={idx === 0}
                            onClick={() => handleMovePhotoEntry(idx, 'up')}
                            className="h-6 w-6 p-0 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-25"
                            title="Move Figure up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={idx === photoEntries.length - 1}
                            onClick={() => handleMovePhotoEntry(idx, 'down')}
                            className="h-6 w-6 p-0 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-25"
                            title="Move Figure down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </Button>
                        </div>

                        {/* Thumbnail with overlay + Figure Number Badge */}
                        <div
                          className="relative w-16 h-16 rounded border border-neutral-300 overflow-hidden bg-black shrink-0 cursor-pointer group"
                          onClick={() =>
                            setLightboxPhoto({
                              url: entry.previewUrl,
                              caption: entry.caption,
                              title: `Figure ${figNum} (Edit Visual Markings)`,
                              figureLabel: `Figure ${figNum}`,
                              annotations: entry.annotations || [],
                              photoIndex: idx,
                              isEditable: true,
                            })
                          }
                          title="Click to view enlarged and add arrows or circle markers"
                        >
                          <img
                            src={entry.previewUrl}
                            alt={`Figure ${figNum}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          {/* Mini annotation overlay */}
                          {hasAnnotations && (
                            <div className="absolute inset-0 pointer-events-none">
                              <PhotoAnnotationOverlay annotations={entry.annotations || []} />
                            </div>
                          )}
                          <span className="absolute top-0.5 left-0.5 bg-black/85 text-white font-mono text-[9px] font-bold px-1 rounded shadow-xs">
                            Fig. {figNum}
                          </span>
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Tag className="w-3.5 h-3.5 text-white" />
                          </div>
                        </div>

                        {/* Figure Details: Title, Caption Input, Marker Hint */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge className="bg-black text-white font-mono text-[10px] font-bold py-0 px-1.5">
                                Figure {figNum}
                              </Badge>
                              <span className="text-[10px] font-mono text-neutral-500">
                                {entry.existingFilename
                                  ? '(Saved in DB)'
                                  : `(${entry.file?.name || 'New'})`}
                              </span>
                              {hasAnnotations && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] font-mono border-green-600 text-green-700 bg-green-50 py-0 px-1"
                                >
                                  {entry.annotations?.length} marker
                                  {entry.annotations?.length === 1 ? '' : 's'}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxPhoto({
                                    url: entry.previewUrl,
                                    caption: entry.caption,
                                    title: `Figure ${figNum} (Edit Visual Markings)`,
                                    figureLabel: `Figure ${figNum}`,
                                    annotations: entry.annotations || [],
                                    photoIndex: idx,
                                    isEditable: true,
                                  })
                                }
                                className="text-[10px] font-mono font-semibold text-neutral-700 hover:text-black underline px-1 py-0.5 rounded hover:bg-neutral-200 transition"
                              >
                                Mark/Tag Figure
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhotoEntry(idx)}
                                className="text-neutral-400 hover:text-red-600 p-0.5 transition"
                                title="Remove photo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <Input
                            placeholder={`Caption for Figure ${figNum} (e.g., Central pivot locking pin)`}
                            value={entry.caption}
                            onChange={(e) => handleUpdatePhotoCaption(idx, e.target.value)}
                            className="h-7 text-xs bg-white border-neutral-300 font-sans"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* ===================================================================== */}
            {/* RODADA B: NUMBERED INSTRUCTION STEPS (TWI: Step -> Key Point -> Reason) */}
            {/* ===================================================================== */}
            <div className="space-y-3 pt-4 border-t-2 border-neutral-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Label className="text-xs font-mono uppercase tracking-wider text-neutral-900 font-bold flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 text-black" />
                    Numbered Steps (TWI: Step → Key Point → Reason)
                  </Label>
                  <p className="text-[11px] text-neutral-500 font-mono">
                    Add granular execution steps. Each step can include a photo, critical key point
                    and reason.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleAddStep}
                  size="sm"
                  variant="outline"
                  className="text-xs font-mono border-black text-black hover:bg-neutral-100 h-8 self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />+ Add step
                </Button>
              </div>

              {stepError && (
                <div className="p-2 bg-red-50 border border-red-300 rounded text-red-900 text-xs flex items-center gap-2 font-mono">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{stepError}</span>
                </div>
              )}

              {/* Active Steps List */}
              {modalSteps.filter((s) => !s.markedForDelete).length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-neutral-300 bg-neutral-50/70 text-center space-y-1">
                  <p className="text-xs font-semibold text-neutral-700">No steps added yet</p>
                  <p className="text-[11px] text-neutral-500 font-mono">
                    Click <span className="font-bold text-black">+ Add step</span> above to add
                    numbered operations following the TWI structure.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {modalSteps
                    .filter((s) => !s.markedForDelete)
                    .map((step, activeIdx, activeArr) => (
                      <div
                        key={step.tempId}
                        className="p-3.5 rounded-xl border border-neutral-300 bg-neutral-50/80 space-y-3 relative group"
                      >
                        {/* Step Header: Step Number & Actions (Reorder Up/Down, Remove) */}
                        <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-black text-white font-mono font-bold text-xs flex items-center justify-center">
                              {step.step_number}
                            </span>
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900">
                              Step {step.step_number}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {/* Reorder Up */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={activeIdx === 0}
                              onClick={() => handleMoveStep(step.tempId, 'up')}
                              className="h-7 w-7 p-0 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-30"
                              title="Move step up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </Button>

                            {/* Reorder Down */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={activeIdx === activeArr.length - 1}
                              onClick={() => handleMoveStep(step.tempId, 'down')}
                              className="h-7 w-7 p-0 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-30"
                              title="Move step down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </Button>

                            {/* Remove Step */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveStep(step.tempId)}
                              className="h-7 w-7 p-0 text-neutral-400 hover:text-red-600 hover:bg-red-50 ml-1"
                              title="Remove this step"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* Step Text: Short one-phrase instruction with Figure quick-reference hint */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-mono uppercase tracking-wider text-neutral-800 font-bold">
                              Step Instruction *
                            </Label>
                            {/* Figure Available Hint & Quick Insert */}
                            {photoEntries.length > 0 && (
                              <span className="text-[10px] font-mono text-neutral-500">
                                Tip: type or click "Figure 1", "Figure 2" to link photo
                              </span>
                            )}
                          </div>
                          <Input
                            placeholder="e.g.: Hang frame onto suspension hook as per Figure 1"
                            value={step.text}
                            onChange={(e) =>
                              handleUpdateStepField(step.tempId, 'text', e.target.value)
                            }
                            className="h-8 text-xs bg-white border-neutral-300 font-sans"
                            required
                          />

                          {/* Quick Figure Reference Chips: insert when clicking */}
                          {photoEntries.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              <span className="text-[10px] font-mono text-neutral-400">
                                Insert Figure:
                              </span>
                              {photoEntries.map((_, pIdx) => {
                                const figTag = `Figure ${pIdx + 1}`
                                const alreadyIncluded = step.text
                                  .toLowerCase()
                                  .includes(figTag.toLowerCase())
                                return (
                                  <button
                                    key={pIdx}
                                    type="button"
                                    onClick={() => {
                                      const newText = step.text.trim()
                                        ? `${step.text.trim()} (as per ${figTag})`
                                        : `Execute step as per ${figTag}`
                                      handleUpdateStepField(step.tempId, 'text', newText)
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition border ${
                                      alreadyIncluded
                                        ? 'bg-black text-white border-black font-bold'
                                        : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-100 hover:text-black'
                                    }`}
                                    title={`Click to append reference to Figure ${pIdx + 1}`}
                                  >
                                    +{figTag}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>

                        {/* TWI Key Point & Reason Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Key Point */}
                          <div className="space-y-1">
                            <Label className="text-[11px] font-mono uppercase tracking-wider text-neutral-800 font-bold flex items-center gap-1">
                              <Key className="w-3 h-3" />
                              Key Point (Attention Point)
                            </Label>
                            <Input
                              placeholder="e.g.: Torque to 12 Nm, lock clicks audibly"
                              value={step.key_point}
                              onChange={(e) =>
                                handleUpdateStepField(step.tempId, 'key_point', e.target.value)
                              }
                              className="h-8 text-xs bg-white border-neutral-300 font-sans"
                            />
                            <span className="text-[10px] text-neutral-500 font-mono block">
                              What makes or breaks the step (quality/safety tip)
                            </span>
                          </div>

                          {/* Reason */}
                          <div className="space-y-1">
                            <Label className="text-[11px] font-mono uppercase tracking-wider text-neutral-800 font-bold">
                              Reason (Why?)
                            </Label>
                            <Input
                              placeholder="e.g.: Prevents vibration and play in motor hub"
                              value={step.reason}
                              onChange={(e) =>
                                handleUpdateStepField(step.tempId, 'reason', e.target.value)
                              }
                              className="h-8 text-xs bg-white border-neutral-300 font-sans"
                            />
                            <span className="text-[10px] text-neutral-500 font-mono block">
                              Why it is done this way (helps worker remember)
                            </span>
                          </div>
                        </div>

                        {/* Step Photo Upload & Caption */}
                        <div className="space-y-2 pt-1 border-t border-neutral-200">
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-mono uppercase tracking-wider text-neutral-700 font-semibold flex items-center gap-1">
                              <Camera className="w-3 h-3" />
                              Step Photo (Optional • Up to 25MB)
                            </Label>
                            {step.previewUrl && (
                              <button
                                type="button"
                                onClick={() => handleRemoveStepPhoto(step.tempId)}
                                className="text-[10px] font-mono text-red-600 hover:underline"
                              >
                                Remove photo
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Photo preview thumbnail */}
                            {step.previewUrl ? (
                              <div className="w-16 h-16 rounded-md border border-neutral-300 overflow-hidden bg-black shrink-0 relative">
                                <img
                                  src={step.previewUrl}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-16 h-16 rounded-md border border-dashed border-neutral-300 bg-white flex items-center justify-center shrink-0 text-neutral-400">
                                <ImageIcon className="w-5 h-5" />
                              </div>
                            )}

                            <div className="flex-1 space-y-1.5">
                              <div>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/jpg,image/heic,image/heif,.heic,.heif"
                                  id={`step-photo-${step.tempId}`}
                                  onChange={(e) => handleStepPhotoSelected(step.tempId, e)}
                                  className="hidden"
                                />
                                <label
                                  htmlFor={`step-photo-${step.tempId}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-medium rounded border border-neutral-300 bg-white hover:bg-neutral-100 cursor-pointer shadow-2xs"
                                >
                                  <Upload className="w-3 h-3 text-neutral-500" />
                                  <span>{step.previewUrl ? 'Change photo' : 'Select photo'}</span>
                                </label>
                              </div>

                              <Input
                                placeholder="Photo caption (e.g.: Correct clamp bracket position)"
                                value={step.photo_caption}
                                onChange={(e) =>
                                  handleUpdateStepField(
                                    step.tempId,
                                    'photo_caption',
                                    e.target.value,
                                  )
                                }
                                className="h-7 text-xs bg-white border-neutral-300 font-sans"
                              />
                            </div>
                          </div>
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
      {/* LIGHTBOX: ENLARGED PHOTO PREVIEW & ANNOTATION VIEWER / EDITOR            */}
      {/* ========================================================================= */}
      <Dialog
        open={!!lightboxPhoto}
        onOpenChange={(open) => {
          if (!open) setLightboxPhoto(null)
        }}
      >
        <DialogContent
          className="max-w-4xl p-3 sm:p-4 bg-neutral-950 border-neutral-800 text-white"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <DialogHeader className="px-1 pt-1 pb-2 flex flex-row items-center justify-between border-b border-neutral-850">
            <div className="flex items-center gap-2">
              {lightboxPhoto?.figureLabel && (
                <Badge className="bg-white text-black font-mono font-bold text-xs">
                  {lightboxPhoto.figureLabel}
                </Badge>
              )}
              <DialogTitle className="text-sm font-mono font-bold text-neutral-200">
                {lightboxPhoto?.title || 'Instruction Technical Figure'}
              </DialogTitle>
            </div>
          </DialogHeader>

          {/* Marker Tool Bar (only in supervisor edit mode) */}
          {lightboxPhoto?.isEditable && lightboxPhoto.photoIndex !== undefined && (
            <div className="my-2 py-2 px-3 bg-neutral-900 border border-neutral-800 rounded-lg flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="text-neutral-400 font-bold uppercase text-[10px]">
                  Marker Tool:
                </span>
                <div className="flex items-center gap-1 bg-black p-0.5 rounded border border-neutral-700">
                  <button
                    type="button"
                    onClick={() => setAnnotationType('arrow')}
                    className={`px-2 py-1 rounded text-xs transition ${
                      annotationType === 'arrow'
                        ? 'bg-neutral-800 text-white font-bold'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Arrow ➔
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnnotationType('circle')}
                    className={`px-2 py-1 rounded text-xs transition ${
                      annotationType === 'circle'
                        ? 'bg-neutral-800 text-white font-bold'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Circle ⭘
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-black p-0.5 rounded border border-neutral-700">
                  <button
                    type="button"
                    onClick={() => setAnnotationColor('green')}
                    className={`px-2 py-1 rounded text-xs flex items-center gap-1.5 transition ${
                      annotationColor === 'green'
                        ? 'bg-neutral-800 text-green-400 font-bold'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" />
                    Green
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnnotationColor('black')}
                    className={`px-2 py-1 rounded text-xs flex items-center gap-1.5 transition ${
                      annotationColor === 'black'
                        ? 'bg-neutral-800 text-white font-bold'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-200 border border-neutral-600 inline-block" />
                    Black
                  </button>
                </div>
              </div>

              <div className="text-[11px] text-neutral-400 italic">
                Click image to add arrow/circle. Click red × on marker to remove.
              </div>
            </div>
          )}

          <div className="relative flex flex-col items-center justify-center p-2">
            {lightboxPhoto && (
              <div className="relative inline-block max-h-[72vh] max-w-full">
                <img
                  src={lightboxPhoto.url}
                  alt={lightboxPhoto.caption || 'Enlarged photo'}
                  className="max-h-[72vh] w-auto max-w-full rounded-lg object-contain border border-neutral-800 shadow-2xl block"
                />
                <PhotoAnnotationOverlay
                  annotations={lightboxPhoto.annotations || []}
                  isEditable={lightboxPhoto.isEditable}
                  selectedType={annotationType}
                  selectedColor={annotationColor}
                  onAddAnnotation={(ann) => {
                    if (lightboxPhoto.photoIndex !== undefined) {
                      handleAddPhotoAnnotation(lightboxPhoto.photoIndex, ann)
                    }
                  }}
                  onRemoveAnnotation={(annId) => {
                    if (lightboxPhoto.photoIndex !== undefined) {
                      handleRemovePhotoAnnotation(lightboxPhoto.photoIndex, annId)
                    }
                  }}
                />
              </div>
            )}
            <div className="mt-3 w-full flex items-center justify-between px-2 text-xs font-mono">
              <div className="text-neutral-300">
                {lightboxPhoto?.caption ? (
                  <span>
                    <strong className="text-white">{lightboxPhoto.figureLabel || 'Figure'}:</strong>{' '}
                    {lightboxPhoto.caption}
                  </span>
                ) : (
                  <span className="text-neutral-500 font-sans">
                    {lightboxPhoto?.figureLabel || 'Technical Reference Photo'}
                  </span>
                )}
              </div>
              {lightboxPhoto?.isEditable && (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxPhoto(null)
                  }}
                  className="bg-white text-black hover:bg-neutral-200 h-7 text-xs font-bold"
                >
                  Done
                </Button>
              )}
            </div>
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
