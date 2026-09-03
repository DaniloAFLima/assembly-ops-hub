import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

export interface AuthUser {
  id: string
  email: string
  name?: string
  avatar?: string
}

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  login: (email: string, pass: string) => Promise<void>
  signup: (email: string, pass: string, name: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function mapRecordToAuthUser(record: RecordModel | null): AuthUser | null {
  if (!record) return null
  return {
    id: record.id,
    email: record.email || '',
    name: record.name || record.email?.split('@')[0] || 'Operator',
    avatar: record.avatar ? pb.files.getURL(record, record.avatar) : undefined,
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

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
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
