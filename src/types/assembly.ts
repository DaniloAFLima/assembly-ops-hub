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

export interface UserProfile extends RecordModel {
  email: string
  name?: string
  avatar?: string
}

export const STAGE_CONFIG: Record<
  AssemblyStage,
  { label: string; stepNumber: number; color: string; bgLight: string }
> = {
  parts_receiving: {
    label: 'Parts Receiving',
    stepNumber: 1,
    color: '#10B981',
    bgLight: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  frame_assembly: {
    label: 'Frame Assembly',
    stepNumber: 2,
    color: '#3B82F6',
    bgLight: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  electrical_wiring: {
    label: 'Electrical Wiring',
    stepNumber: 3,
    color: '#8B5CF6',
    bgLight: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  quality_control: {
    label: 'Quality Control',
    stepNumber: 4,
    color: '#F59E0B',
    bgLight: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  final_packaging: {
    label: 'Final Packaging',
    stepNumber: 5,
    color: '#EF4444',
    bgLight: 'bg-rose-50 text-rose-700 border-rose-200',
  },
}

export const STAGES_ORDERED: AssemblyStage[] = [
  'parts_receiving',
  'frame_assembly',
  'electrical_wiring',
  'quality_control',
  'final_packaging',
]
