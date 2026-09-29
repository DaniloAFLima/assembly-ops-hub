import pb from '@/lib/pocketbase/client'
import type {
  AssemblyOrder,
  InventoryPart,
  Workstation,
  AssemblyStage,
  OrderStatus,
} from '@/types/assembly'

export const assemblyOrdersService = {
  async getAll(): Promise<AssemblyOrder[]> {
    return pb.collection('assembly_orders').getFullList<AssemblyOrder>({
      sort: '-created',
    })
  },

  async getById(id: string): Promise<AssemblyOrder> {
    return pb.collection('assembly_orders').getOne<AssemblyOrder>(id)
  },

  async getByOrderId(orderId: string): Promise<AssemblyOrder> {
    return pb.collection('assembly_orders').getFirstListItem<AssemblyOrder>(`order_id="${orderId}"`)
  },

  async create(data: Partial<AssemblyOrder>): Promise<AssemblyOrder> {
    return pb.collection('assembly_orders').create<AssemblyOrder>(data)
  },

  async update(id: string, data: Partial<AssemblyOrder>): Promise<AssemblyOrder> {
    return pb.collection('assembly_orders').update<AssemblyOrder>(id, data)
  },

  async updateStageAndStatus(
    id: string,
    stage: AssemblyStage,
    status?: OrderStatus,
  ): Promise<AssemblyOrder> {
    const payload: Partial<AssemblyOrder> = { stage }
    if (status) {
      payload.status = status
    }
    return pb.collection('assembly_orders').update<AssemblyOrder>(id, payload)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('assembly_orders').delete(id)
  },
}

export const inventoryPartsService = {
  async getAll(): Promise<InventoryPart[]> {
    return pb.collection('inventory_parts').getFullList<InventoryPart>({
      sort: 'part_name',
    })
  },

  async getById(id: string): Promise<InventoryPart> {
    return pb.collection('inventory_parts').getOne<InventoryPart>(id)
  },

  async create(data: Partial<InventoryPart>): Promise<InventoryPart> {
    return pb.collection('inventory_parts').create<InventoryPart>(data)
  },

  async update(id: string, data: Partial<InventoryPart>): Promise<InventoryPart> {
    return pb.collection('inventory_parts').update<InventoryPart>(id, data)
  },

  async updateQuantity(id: string, newQuantity: number): Promise<InventoryPart> {
    return pb.collection('inventory_parts').update<InventoryPart>(id, {
      quantity: Math.max(0, newQuantity),
    })
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('inventory_parts').delete(id)
  },
}

export const workstationsService = {
  async getAll(): Promise<Workstation[]> {
    return pb.collection('workstations').getFullList<Workstation>({
      sort: 'name',
    })
  },

  async getById(id: string): Promise<Workstation> {
    return pb.collection('workstations').getOne<Workstation>(id)
  },

  async create(data: Partial<Workstation>): Promise<Workstation> {
    return pb.collection('workstations').create<Workstation>(data)
  },

  async update(id: string, data: Partial<Workstation>): Promise<Workstation> {
    return pb.collection('workstations').update<Workstation>(id, data)
  },

  /**
   * Updates station name and syncs all linked assembly orders that store the station name as text,
   * preserving full historical linkage.
   */
  async updateStationAndSyncOrders(
    id: string,
    currentName: string,
    data: Partial<Workstation>,
  ): Promise<Workstation> {
    const updated = await pb.collection('workstations').update<Workstation>(id, data)

    // If name changed, update assembly_orders assigned_workstation text to keep orders in sync
    if (data.name && data.name.trim() !== currentName.trim()) {
      try {
        const oldName = currentName.trim()
        const newName = data.name.trim()
        const linkedOrders = await pb.collection('assembly_orders').getFullList<AssemblyOrder>({
          filter: `assigned_workstation ~ "${oldName}"`,
        })

        for (const order of linkedOrders) {
          if (order.assigned_workstation) {
            const replaced = order.assigned_workstation.replace(oldName, newName)
            await pb.collection('assembly_orders').update(order.id, {
              assigned_workstation: replaced,
            })
          }
        }
      } catch (syncErr) {
        console.warn('Warning: Failed to sync some linked orders assigned_workstation:', syncErr)
      }
    }

    return updated
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('workstations').delete(id)
  },
}

export const bikeModelsService = {
  async getAll(): Promise<import('@/types/assembly').BikeModel[]> {
    return pb.collection('bike_models').getFullList<import('@/types/assembly').BikeModel>({
      sort: 'name',
    })
  },

  async getById(id: string): Promise<import('@/types/assembly').BikeModel> {
    return pb.collection('bike_models').getOne<import('@/types/assembly').BikeModel>(id)
  },

  async create(
    data: Partial<import('@/types/assembly').BikeModel>,
  ): Promise<import('@/types/assembly').BikeModel> {
    return pb.collection('bike_models').create<import('@/types/assembly').BikeModel>(data)
  },

  async update(
    id: string,
    data: Partial<import('@/types/assembly').BikeModel>,
  ): Promise<import('@/types/assembly').BikeModel> {
    return pb.collection('bike_models').update<import('@/types/assembly').BikeModel>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('bike_models').delete(id)
  },
}

export const componentsBomService = {
  async getAll(): Promise<import('@/types/assembly').ComponentBom[]> {
    return pb.collection('components_bom').getFullList<import('@/types/assembly').ComponentBom>({
      sort: 'category,name',
      expand: 'bike_model',
    })
  },

  async getByModelId(bikeModelId: string): Promise<import('@/types/assembly').ComponentBom[]> {
    return pb.collection('components_bom').getFullList<import('@/types/assembly').ComponentBom>({
      filter: `bike_model = "${bikeModelId}"`,
      sort: 'category,name',
      expand: 'bike_model',
    })
  },

  async create(
    data: Partial<import('@/types/assembly').ComponentBom>,
  ): Promise<import('@/types/assembly').ComponentBom> {
    return pb.collection('components_bom').create<import('@/types/assembly').ComponentBom>(data)
  },

  async update(
    id: string,
    data: Partial<import('@/types/assembly').ComponentBom>,
  ): Promise<import('@/types/assembly').ComponentBom> {
    return pb.collection('components_bom').update<import('@/types/assembly').ComponentBom>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('components_bom').delete(id)
  },
}

export const defectsService = {
  async getAll(): Promise<import('@/types/assembly').DefectRecord[]> {
    return pb.collection('defects').getFullList<import('@/types/assembly').DefectRecord>({
      sort: '-created',
      expand: 'order',
    })
  },

  async getById(id: string): Promise<import('@/types/assembly').DefectRecord> {
    return pb.collection('defects').getOne<import('@/types/assembly').DefectRecord>(id, {
      expand: 'order',
    })
  },

  async create(
    data: Partial<import('@/types/assembly').DefectRecord>,
  ): Promise<import('@/types/assembly').DefectRecord> {
    return pb.collection('defects').create<import('@/types/assembly').DefectRecord>(data)
  },

  async update(
    id: string,
    data: Partial<import('@/types/assembly').DefectRecord>,
  ): Promise<import('@/types/assembly').DefectRecord> {
    return pb.collection('defects').update<import('@/types/assembly').DefectRecord>(id, data)
  },

  async resolveDefect(
    id: string,
    resolution_notes: string,
    scrap_cost_sek?: number,
    rework_data?: {
      resolution_started_at?: string
      resolution_ended_at?: string
      rework_hours?: number
      rework_cost_sek?: number
    },
  ): Promise<import('@/types/assembly').DefectRecord> {
    const payload: Record<string, unknown> = {
      status: 'resolved',
      resolution_notes,
      scrap_cost_sek: scrap_cost_sek || 0,
      resolved_at: new Date().toISOString(),
    }
    if (rework_data) {
      if (rework_data.resolution_started_at) {
        payload.resolution_started_at = rework_data.resolution_started_at
      }
      if (rework_data.resolution_ended_at) {
        payload.resolution_ended_at = rework_data.resolution_ended_at
      }
      if (typeof rework_data.rework_hours === 'number') {
        payload.rework_hours = rework_data.rework_hours
      }
      if (typeof rework_data.rework_cost_sek === 'number') {
        payload.rework_cost_sek = rework_data.rework_cost_sek
      }
    }
    return pb.collection('defects').update<import('@/types/assembly').DefectRecord>(id, payload)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('defects').delete(id)
  },
}

export const defectPhotosService = {
  async getByDefectId(defectId: string): Promise<import('@/types/assembly').DefectPhoto[]> {
    return pb.collection('defect_photos').getFullList<import('@/types/assembly').DefectPhoto>({
      filter: `defect = "${defectId}"`,
      sort: '-created',
    })
  },

  async getAll(): Promise<import('@/types/assembly').DefectPhoto[]> {
    return pb.collection('defect_photos').getFullList<import('@/types/assembly').DefectPhoto>({
      sort: '-created',
    })
  },

  async uploadPhoto(
    defectId: string,
    file: File,
    options?: { caption?: string; recorded_by?: string; is_simulation?: boolean },
  ): Promise<import('@/types/assembly').DefectPhoto> {
    const formData = new FormData()
    formData.append('defect', defectId)
    formData.append('photo', file)
    if (options?.caption) {
      formData.append('caption', options.caption)
    }
    if (options?.recorded_by) {
      formData.append('recorded_by', options.recorded_by)
    }
    if (typeof options?.is_simulation === 'boolean') {
      formData.append('is_simulation', String(options.is_simulation))
    }
    return pb.collection('defect_photos').create<import('@/types/assembly').DefectPhoto>(formData)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('defect_photos').delete(id)
  },

  getPhotoUrl(
    record: { id: string; collectionId?: string; collectionName?: string; photo?: string },
    thumb?: string,
  ): string {
    if (!record.photo) return ''
    return pb.files.getURL(record, record.photo, thumb ? { thumb } : undefined)
  },
}

export const scrapRecordsService = {
  async getAll(): Promise<import('@/types/assembly').ScrapRecord[]> {
    return pb.collection('scrap_records').getFullList<import('@/types/assembly').ScrapRecord>({
      sort: '-created',
      expand: 'assembly_order,defect',
    })
  },

  async getById(id: string): Promise<import('@/types/assembly').ScrapRecord> {
    return pb.collection('scrap_records').getOne<import('@/types/assembly').ScrapRecord>(id, {
      expand: 'assembly_order,defect',
    })
  },

  async create(
    data: Partial<import('@/types/assembly').ScrapRecord> | FormData,
  ): Promise<import('@/types/assembly').ScrapRecord> {
    return pb.collection('scrap_records').create<import('@/types/assembly').ScrapRecord>(data)
  },

  async update(
    id: string,
    data: Partial<import('@/types/assembly').ScrapRecord> | FormData,
  ): Promise<import('@/types/assembly').ScrapRecord> {
    return pb.collection('scrap_records').update<import('@/types/assembly').ScrapRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('scrap_records').delete(id)
  },

  getPhotoUrl(
    record: { id: string; collectionId?: string; collectionName?: string; photo?: string },
    thumb?: string,
  ): string {
    if (!record.photo) return ''
    return pb.files.getURL(record, record.photo, thumb ? { thumb } : undefined)
  },
}

export const workInstructionsService = {
  async getAll(): Promise<import('@/types/assembly').WorkInstruction[]> {
    return pb
      .collection('work_instructions')
      .getFullList<import('@/types/assembly').WorkInstruction>({
        sort: '-created',
        expand: 'model,station',
      })
  },

  async getById(id: string): Promise<import('@/types/assembly').WorkInstruction> {
    return pb
      .collection('work_instructions')
      .getOne<import('@/types/assembly').WorkInstruction>(id, {
        expand: 'model,station',
      })
  },

  async create(
    data: FormData | Partial<import('@/types/assembly').WorkInstruction>,
  ): Promise<import('@/types/assembly').WorkInstruction> {
    return pb
      .collection('work_instructions')
      .create<import('@/types/assembly').WorkInstruction>(data, {
        expand: 'model,station',
      })
  },

  async update(
    id: string,
    data: FormData | Partial<import('@/types/assembly').WorkInstruction>,
  ): Promise<import('@/types/assembly').WorkInstruction> {
    return pb
      .collection('work_instructions')
      .update<import('@/types/assembly').WorkInstruction>(id, data, {
        expand: 'model,station',
      })
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('work_instructions').delete(id)
  },

  getVideoUrl(record: {
    id: string
    collectionId?: string
    collectionName?: string
    video?: string
  }): string {
    if (!record.video) return ''
    if (
      record.video.startsWith('http://') ||
      record.video.startsWith('https://') ||
      record.video.startsWith('blob:')
    ) {
      return record.video
    }
    return pb.files.getURL(record, record.video)
  },

  getPhotoUrl(
    record: { id: string; collectionId?: string; collectionName?: string },
    filename: string,
    thumb?: string,
  ): string {
    if (!filename) return ''
    if (
      filename.startsWith('http://') ||
      filename.startsWith('https://') ||
      filename.startsWith('blob:') ||
      filename.startsWith('data:')
    ) {
      return filename
    }
    return pb.files.getURL(record, filename, thumb ? { thumb } : undefined)
  },
}

export const instructionStepsService = {
  async getAll(): Promise<import('@/types/assembly').InstructionStep[]> {
    return pb
      .collection('instruction_steps')
      .getFullList<import('@/types/assembly').InstructionStep>({
        sort: 'step_number',
      })
  },

  async getByInstructionId(
    instructionId: string,
  ): Promise<import('@/types/assembly').InstructionStep[]> {
    return pb
      .collection('instruction_steps')
      .getFullList<import('@/types/assembly').InstructionStep>({
        filter: `instruction = "${instructionId}"`,
        sort: 'step_number',
      })
  },

  async getById(id: string): Promise<import('@/types/assembly').InstructionStep> {
    return pb.collection('instruction_steps').getOne<import('@/types/assembly').InstructionStep>(id)
  },

  async create(
    data: FormData | Partial<import('@/types/assembly').InstructionStep>,
  ): Promise<import('@/types/assembly').InstructionStep> {
    return pb
      .collection('instruction_steps')
      .create<import('@/types/assembly').InstructionStep>(data)
  },

  async update(
    id: string,
    data: FormData | Partial<import('@/types/assembly').InstructionStep>,
  ): Promise<import('@/types/assembly').InstructionStep> {
    return pb
      .collection('instruction_steps')
      .update<import('@/types/assembly').InstructionStep>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('instruction_steps').delete(id)
  },

  getPhotoUrl(
    record: { id: string; collectionId?: string; collectionName?: string; photo?: string },
    thumb?: string,
  ): string {
    if (!record.photo) return ''
    if (
      record.photo.startsWith('http://') ||
      record.photo.startsWith('https://') ||
      record.photo.startsWith('blob:') ||
      record.photo.startsWith('data:')
    ) {
      return record.photo
    }
    return pb.files.getURL(record, record.photo, thumb ? { thumb } : undefined)
  },
}

export const simulationRunsService = {
  async getLatest(): Promise<import('@/types/assembly').SimulationRunRecord | null> {
    try {
      const records = await pb
        .collection('simulation_runs')
        .getList<import('@/types/assembly').SimulationRunRecord>(1, 1, {
          sort: '-created',
        })
      return records.items[0] || null
    } catch (_) {
      return null
    }
  },

  async getAll(): Promise<import('@/types/assembly').SimulationRunRecord[]> {
    return pb
      .collection('simulation_runs')
      .getFullList<import('@/types/assembly').SimulationRunRecord>({
        sort: '-created',
      })
  },

  async create(
    data: Partial<import('@/types/assembly').SimulationRunRecord>,
  ): Promise<import('@/types/assembly').SimulationRunRecord> {
    return pb
      .collection('simulation_runs')
      .create<import('@/types/assembly').SimulationRunRecord>(data)
  },

  async clearAllSimulationRuns(): Promise<void> {
    const list = await pb.collection('simulation_runs').getFullList()
    for (const item of list) {
      await pb.collection('simulation_runs').delete(item.id)
    }
  },
}
