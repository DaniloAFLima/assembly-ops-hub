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
        company_name: 'EcoRide AB',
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
