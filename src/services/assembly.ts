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
