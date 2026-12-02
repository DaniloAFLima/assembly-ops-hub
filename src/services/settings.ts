import pb from '@/lib/pocketbase/client'
import type { UserRole } from '@/context/AuthContext'

export interface SystemSettings {
  id: string
  key: string
  company_name: string
  site_name: string
  daily_production_target: number
  defect_alert_threshold: number
  low_stock_threshold: number
  created: string
  updated: string
}

export interface UserRecord {
  id: string
  name: string
  email: string
  role: UserRole
  salary_monthly?: number
  created: string
  updated: string
  avatar?: string
}

export interface DefectTypeRecord {
  id: string
  key: string
  name: string
  description?: string
  is_active: boolean
  order_index?: number
  created?: string
  updated?: string
}

export interface ProductionStageRecord {
  id: string
  key: string
  name: string
  description?: string
  step_number: number
  color?: string
  is_active: boolean
  created?: string
  updated?: string
}

export interface OrderPriorityRecord {
  id: string
  key: string
  name: string
  description?: string
  color?: string
  order_index?: number
  is_active: boolean
  created?: string
  updated?: string
}

export interface MenuCustomizationRecord {
  id: string
  path: string
  default_label: string
  custom_label: string
  order_index?: number
  created?: string
  updated?: string
}

export const systemSettingsService = {
  async getSettings(): Promise<SystemSettings> {
    try {
      return await pb
        .collection('system_settings')
        .getFirstListItem<SystemSettings>('key = "default"')
    } catch (_) {
      // If none found, create fallback
      return await pb.collection('system_settings').create<SystemSettings>({
        key: 'default',
        company_name: 'Assembly Ops Hub AB',
        site_name: 'Gothenburg Assembly Plant',
        daily_production_target: 45,
        defect_alert_threshold: 5,
        low_stock_threshold: 10,
      })
    }
  },

  async updateSettings(
    id: string,
    data: Partial<Omit<SystemSettings, 'id' | 'key' | 'created' | 'updated'>>,
  ): Promise<SystemSettings> {
    return await pb.collection('system_settings').update<SystemSettings>(id, data)
  },
}

export const defectTypesService = {
  async getAll(): Promise<DefectTypeRecord[]> {
    try {
      return await pb.collection('defect_types').getFullList<DefectTypeRecord>({
        sort: 'order_index,created',
      })
    } catch (e) {
      console.warn('Failed to fetch defect_types, returning defaults:', e)
      return [
        { id: '1', key: 'assembly', name: 'Assembly Workstation', is_active: true, order_index: 1 },
        {
          id: '2',
          key: 'manufacturing',
          name: 'Supplier / Manufacturing',
          is_active: true,
          order_index: 2,
        },
        { id: '3', key: 'other', name: 'Other', is_active: true, order_index: 3 },
      ]
    }
  },

  async getActive(): Promise<DefectTypeRecord[]> {
    const list = await this.getAll()
    return list.filter((item) => item.is_active !== false)
  },

  async create(data: {
    key?: string
    name: string
    description?: string
    is_active?: boolean
    order_index?: number
  }): Promise<DefectTypeRecord> {
    const key =
      data.key?.trim() ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
    return await pb.collection('defect_types').create<DefectTypeRecord>({
      key,
      name: data.name.trim(),
      description: data.description?.trim() || '',
      is_active: data.is_active ?? true,
      order_index: data.order_index ?? 99,
    })
  },

  async update(
    id: string,
    data: Partial<Omit<DefectTypeRecord, 'id' | 'created' | 'updated'>>,
  ): Promise<DefectTypeRecord> {
    return await pb.collection('defect_types').update<DefectTypeRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('defect_types').delete(id)
  },
}

export const productionStagesService = {
  async getAll(): Promise<ProductionStageRecord[]> {
    try {
      return await pb.collection('production_stages').getFullList<ProductionStageRecord>({
        sort: 'step_number,created',
      })
    } catch (e) {
      console.warn('Failed to fetch production_stages, returning defaults:', e)
      return [
        {
          id: '1',
          key: 'parts_receiving',
          name: 'Parts Receiving',
          step_number: 1,
          color: '#000000',
          is_active: true,
        },
        {
          id: '2',
          key: 'frame_assembly',
          name: 'Frame Assembly',
          step_number: 2,
          color: '#262626',
          is_active: true,
        },
        {
          id: '3',
          key: 'electrical_wiring',
          name: 'Electrical Wiring',
          step_number: 3,
          color: '#525252',
          is_active: true,
        },
        {
          id: '4',
          key: 'quality_control',
          name: 'Quality Control',
          step_number: 4,
          color: '#737373',
          is_active: true,
        },
        {
          id: '5',
          key: 'final_packaging',
          name: 'Final Packaging',
          step_number: 5,
          color: '#171717',
          is_active: true,
        },
      ]
    }
  },

  async getActive(): Promise<ProductionStageRecord[]> {
    const list = await this.getAll()
    return list.filter((item) => item.is_active !== false)
  },

  async create(data: {
    key?: string
    name: string
    description?: string
    step_number: number
    color?: string
    is_active?: boolean
  }): Promise<ProductionStageRecord> {
    const key =
      data.key?.trim() ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
    return await pb.collection('production_stages').create<ProductionStageRecord>({
      key,
      name: data.name.trim(),
      description: data.description?.trim() || '',
      step_number: Number(data.step_number) || 1,
      color: data.color?.trim() || '#000000',
      is_active: data.is_active ?? true,
    })
  },

  async update(
    id: string,
    data: Partial<Omit<ProductionStageRecord, 'id' | 'created' | 'updated'>>,
  ): Promise<ProductionStageRecord> {
    return await pb.collection('production_stages').update<ProductionStageRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('production_stages').delete(id)
  },
}

export const orderPrioritiesService = {
  async getAll(): Promise<OrderPriorityRecord[]> {
    try {
      return await pb.collection('order_priorities').getFullList<OrderPriorityRecord>({
        sort: 'order_index,created',
      })
    } catch (e) {
      console.warn('Failed to fetch order_priorities, returning defaults:', e)
      return [
        { id: '1', key: 'high', name: 'High', color: '#000000', order_index: 1, is_active: true },
        {
          id: '2',
          key: 'medium',
          name: 'Medium',
          color: '#525252',
          order_index: 2,
          is_active: true,
        },
        { id: '3', key: 'low', name: 'Low', color: '#a3a3a3', order_index: 3, is_active: true },
      ]
    }
  },

  async getActive(): Promise<OrderPriorityRecord[]> {
    const list = await this.getAll()
    return list.filter((item) => item.is_active !== false)
  },

  async create(data: {
    key?: string
    name: string
    description?: string
    color?: string
    order_index?: number
    is_active?: boolean
  }): Promise<OrderPriorityRecord> {
    const key =
      data.key?.trim() ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
    return await pb.collection('order_priorities').create<OrderPriorityRecord>({
      key,
      name: data.name.trim(),
      description: data.description?.trim() || '',
      color: data.color?.trim() || '#000000',
      order_index: data.order_index ?? 99,
      is_active: data.is_active ?? true,
    })
  },

  async update(
    id: string,
    data: Partial<Omit<OrderPriorityRecord, 'id' | 'created' | 'updated'>>,
  ): Promise<OrderPriorityRecord> {
    return await pb.collection('order_priorities').update<OrderPriorityRecord>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('order_priorities').delete(id)
  },
}

export const menuCustomizationsService = {
  async getAll(): Promise<MenuCustomizationRecord[]> {
    try {
      return await pb.collection('menu_customizations').getFullList<MenuCustomizationRecord>({
        sort: 'order_index,created',
      })
    } catch (e) {
      console.warn('Failed to fetch menu_customizations, returning defaults:', e)
      return []
    }
  },

  async updateLabel(id: string, custom_label: string): Promise<MenuCustomizationRecord> {
    return await pb.collection('menu_customizations').update<MenuCustomizationRecord>(id, {
      custom_label: custom_label.trim(),
    })
  },

  async resetToDefault(id: string, default_label: string): Promise<MenuCustomizationRecord> {
    return await pb.collection('menu_customizations').update<MenuCustomizationRecord>(id, {
      custom_label: default_label,
    })
  },
}

export const userManagementService = {
  async getAllUsers(): Promise<UserRecord[]> {
    return await pb.collection('users').getFullList<UserRecord>({
      sort: '-created',
    })
  },

  async createUser(data: {
    name: string
    email: string
    password: string
    role: UserRole
  }): Promise<UserRecord> {
    return await pb.collection('users').create<UserRecord>({
      name: data.name,
      email: data.email,
      password: data.password,
      passwordConfirm: data.password,
      role: data.role,
    })
  },

  async updateUserRole(id: string, role: UserRole): Promise<UserRecord> {
    return await pb.collection('users').update<UserRecord>(id, { role })
  },

  async deleteUser(id: string): Promise<boolean> {
    return await pb.collection('users').delete(id)
  },

  async updateProfile(
    id: string,
    data: {
      name?: string
      oldPassword?: string
      password?: string
      passwordConfirm?: string
    },
  ): Promise<UserRecord> {
    const payload: Record<string, unknown> = {}
    if (data.name !== undefined) payload.name = data.name
    if (data.password) {
      payload.oldPassword = data.oldPassword
      payload.password = data.password
      payload.passwordConfirm = data.passwordConfirm
    }
    return await pb.collection('users').update<UserRecord>(id, payload)
  },
}
