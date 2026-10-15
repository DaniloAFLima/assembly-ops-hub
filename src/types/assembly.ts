import type { RecordModel } from 'pocketbase'

export type OrderPriority = 'high' | 'medium' | 'low'
export type OrderStatus = 'pending' | 'in_progress' | 'completed' | 'delivered'
export type AssemblyStage =
  | 'parts_receiving'
  | 'frame_assembly'
  | 'electrical_wiring'
  | 'quality_control'
  | 'final_packaging'

export interface AssemblyOrder extends RecordModel {
  order_id: string
  bike_model: string
  customer_name?: string
  quantity: number
  priority: OrderPriority
  status: OrderStatus
  stage: AssemblyStage
  assigned_workstation?: string
  estimated_completion?: string
  notes?: string
  is_simulation?: boolean
}

export type PartCategory =
  | 'frame'
  | 'motor'
  | 'battery'
  | 'electronics'
  | 'wheels'
  | 'brakes'
  | 'accessories'

export interface InventoryPart extends RecordModel {
  part_name: string
  sku: string
  category: PartCategory
  quantity: number
  min_threshold: number
  unit: string
  station_location?: string
}

export type StationType =
  | 'parts_receiving'
  | 'frame_assembly'
  | 'electrical_wiring'
  | 'quality_control'
  | 'final_packaging'

export type StationStatus = 'operational' | 'maintenance' | 'offline'

export interface Workstation extends RecordModel {
  name: string
  station_type: StationType
  operator_name?: string
  status: StationStatus
  capacity_percentage: number
}

export type UserRole = 'supervisor' | 'team_lead' | 'worker'

export interface UserProfile extends RecordModel {
  email: string
  name?: string
  avatar?: string
  role?: UserRole
  salary_monthly?: number
}

// Bike Models & Bill of Materials (BOM)
export interface BikeModelSwatch {
  name: string
  hex: string
  imageUrl?: string
}

export interface BikeModel extends RecordModel {
  name: string
  brand: string
  year: number
  category?: string
  driveline?: string
  motor_type?: string
  brake_type?: string
  price_sek?: number
  description?: string
  image_url?: string
  active?: boolean
  // Extended UI helper attributes
  swatches?: BikeModelSwatch[]
  badges?: string[]
}

export type BomCategory =
  | 'frame'
  | 'motor'
  | 'battery'
  | 'brakes'
  | 'transmission'
  | 'wheels'
  | 'electronics'
  | 'other'

export interface ComponentBom extends RecordModel {
  bike_model: string
  name: string
  category: BomCategory
  part_number?: string
  quantity: number
  unit_cost_sek?: number
  notes?: string
  expand?: {
    bike_model?: BikeModel
  }
}

// Defects & Quality Control
export type DefectType = 'manufacturing' | 'assembly' | 'other'
export type DefectSeverity = 'low' | 'medium' | 'high' | 'critical'
export type DefectStatus = 'open' | 'in_review' | 'resolved' | 'scrapped'
export type DefectComponent =
  | 'frame'
  | 'motor'
  | 'battery'
  | 'brakes'
  | 'transmission'
  | 'wheels'
  | 'electronics'
  | 'other'

export interface DefectRecord extends RecordModel {
  order?: string
  serial_number?: string
  title: string
  defect_type: DefectType
  component: DefectComponent
  severity: DefectSeverity
  status: DefectStatus
  description: string
  observations?: string
  scrap_cost_sek?: number
  resolution_notes?: string
  reported_by?: string
  assigned_to?: string
  resolved_at?: string
  resolution_started_at?: string
  resolution_ended_at?: string
  rework_hours?: number
  rework_cost_sek?: number
  is_simulation?: boolean
  expand?: {
    order?: AssemblyOrder
  }
}

export interface DefectPhoto extends RecordModel {
  defect: string
  photo: string
  caption?: string
  recorded_by?: string
  is_simulation?: boolean
  expand?: {
    defect?: DefectRecord
  }
}

export type ScrapReason = 'damaged' | 'obsolete' | 'received_damaged' | 'production_scrap' | 'other'

export interface ScrapRecord extends RecordModel {
  component: DefectComponent
  quantity: number
  reason: ScrapReason
  material_cost_sek: number
  notes?: string
  assembly_order?: string
  defect?: string
  recorded_by?: string
  is_simulation?: boolean
  photo?: string
  expand?: {
    assembly_order?: AssemblyOrder
    defect?: DefectRecord
  }
}

export interface SimulationParams {
  days_count: number
  standard_avg_daily: number
  loader_min_daily: number
  loader_max_daily: number
  defect_rate_pct: number
  monthly_salary_sek: number
  hourly_rate_sek: number
  working_hours_month: number
  rework_hours_by_severity: {
    low: number
    medium: number
    high: number
    critical: number
  }
  severity_distribution: {
    low: number
    medium: number
    high: number
    critical: number
  }
  critical_scrap_chance: number
}

export interface SimulationRunRecord extends RecordModel {
  params: SimulationParams
  total_units: number
  total_defects: number
  total_rework_hours: number
  total_cost_sek: number
  standard_units: number
  loader_units: number
  start_date: string
  end_date: string
}

export const STAGE_CONFIG: Record<
  AssemblyStage,
  { label: string; stepNumber: number; color: string; bgLight: string }
> = {
  parts_receiving: {
    label: 'Parts Receiving',
    stepNumber: 1,
    color: '#000000',
    bgLight: 'bg-gray-100 text-gray-900 border-gray-300',
  },
  frame_assembly: {
    label: 'Frame Assembly',
    stepNumber: 2,
    color: '#262626',
    bgLight: 'bg-gray-100 text-gray-900 border-gray-300',
  },
  electrical_wiring: {
    label: 'Electrical Wiring',
    stepNumber: 3,
    color: '#525252',
    bgLight: 'bg-gray-100 text-gray-900 border-gray-300',
  },
  quality_control: {
    label: 'Quality Control',
    stepNumber: 4,
    color: '#737373',
    bgLight: 'bg-gray-100 text-gray-900 border-gray-300',
  },
  final_packaging: {
    label: 'Final Packaging',
    stepNumber: 5,
    color: '#171717',
    bgLight: 'bg-gray-100 text-gray-900 border-gray-300',
  },
}

export const STAGES_ORDERED: AssemblyStage[] = [
  'parts_receiving',
  'frame_assembly',
  'electrical_wiring',
  'quality_control',
  'final_packaging',
]

// Work Instructions (Video assembly instructions per bike model and workstation)
export type PhotoAnnotationType = 'arrow' | 'circle'
export type PhotoAnnotationColor = 'black' | 'green'

export interface PhotoAnnotation {
  id: string
  type: PhotoAnnotationType
  color: PhotoAnnotationColor
  x: number // percentage 0-100 across width
  y: number // percentage 0-100 across height
  label?: string
}

export type PhotoAnnotationsMap = Record<string, PhotoAnnotation[]>

// Work Instructions (Video assembly instructions per bike model and workstation)
export interface WorkInstruction extends RecordModel {
  title: string
  description?: string
  model: string // bike_models id
  station: string // workstations id
  video?: string // file name
  duration_seconds?: number
  key_point?: string // TWI Key Point (ponto de atenção da etapa: torque, conector, etc.)
  photos?: string[] // Multiple photo file names in PocketBase
  photo_captions?: Record<string, string> | string[] // Optional caption per photo
  photo_order?: string[] // Optional custom ordering of photo file names
  photo_annotations?: PhotoAnnotationsMap // Annotations mapped per photo filename / index
  expand?: {
    model?: BikeModel
    station?: Workstation
  }
}

// Numbered Instruction Steps following TWI (Step -> Key Point -> Reason)
export interface InstructionStep extends RecordModel {
  instruction: string // work_instructions id
  step_number: number // 1, 2, 3...
  text: string // short one-phrase instruction of what to do
  photo?: string // optional file name
  photo_caption?: string // optional caption
  key_point?: string // optional attention point (e.g. 'torque 12 Nm', 'conector trava ao clique')
  reason?: string // optional why (e.g. 'evita folga no cubo')
  expand?: {
    instruction?: WorkInstruction
  }
}
