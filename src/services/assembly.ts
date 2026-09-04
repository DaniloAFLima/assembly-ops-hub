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
  ): Promise<import('@/types/assembly').DefectRecord> {
    return pb.collection('defects').update<import('@/types/assembly').DefectRecord>(id, {
      status: 'resolved',
      resolution_notes,
      scrap_cost_sek: scrap_cost_sek || 0,
      resolved_at: new Date().toISOString(),
    })
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('defects').delete(id)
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
