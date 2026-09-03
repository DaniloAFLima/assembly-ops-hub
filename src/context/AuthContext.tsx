import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

export type UserRole = 'supervisor' | 'team_lead' | 'worker'

export interface AuthUser {
  id: string
  email: string
  name?: string
  avatar?: string
  role: UserRole
  salary_monthly?: number
}

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isLeadOrAbove: boolean
  isSupervisor: boolean
  isTeamLead: boolean
  isWorker: boolean
  login: (email: string, pass: string) => Promise<void>
  signup: (email: string, pass: string, name: string) => Promise<void>
  logout: () => void
  setRoleOverride?: (role: UserRole) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function mapRecordToAuthUser(record: RecordModel | null): AuthUser | null {
  if (!record) return null
  const role: UserRole = record.role || 'supervisor'
  return {
    id: record.id,
    email: record.email || '',
    name: record.name || record.email?.split('@')[0] || 'Operator',
    avatar: record.avatar ? pb.files.getURL(record, record.avatar) : undefined,
    role,
    salary_monthly: record.salary_monthly || 0,
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    return mapRecordToAuthUser(pb.authStore.record)
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Initial sync
    setUser(mapRecordToAuthUser(pb.authStore.record))
    setIsLoading(false)

    // Listen to store changes
    const unsub = pb.authStore.onChange(() => {
      setUser(mapRecordToAuthUser(pb.authStore.record))
    })

    return () => {
      unsub()
    }
  }, [])

  const login = async (email: string, pass: string) => {
    await pb.collection('users').authWithPassword(email, pass)
    setUser(mapRecordToAuthUser(pb.authStore.record))
  }

  const signup = async (email: string, pass: string, name: string) => {
    await pb.collection('users').create({
      email,
      password: pass,
      passwordConfirm: pass,
      name,
    })
    // Auto login
    await pb.collection('users').authWithPassword(email, pass)
    setUser(mapRecordToAuthUser(pb.authStore.record))
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
  }

  // Allow switching roles dynamically in session for testing & review
  const setRoleOverride = (role: UserRole) => {
    if (user) {
      setUser({ ...user, role })
    }
  }

  const role = user?.role || 'worker'
  const isSupervisor = role === 'supervisor'
  const isTeamLead = role === 'team_lead'
  const isLeadOrAbove = isSupervisor || isTeamLead
  const isWorker = role === 'worker'

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLeadOrAbove,
        isSupervisor,
        isTeamLead,
        isWorker,
        login,
        signup,
        logout,
        setRoleOverride,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
