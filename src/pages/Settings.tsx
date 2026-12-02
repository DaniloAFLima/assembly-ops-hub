import React, { useState, useEffect } from 'react'
import {
  Users,
  Sliders,
  UserCheck,
  Shield,
  KeyRound,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building,
  Target,
  AlertTriangle,
  Package,
  Save,
  RotateCw,
  Edit2,
  Layers,
  Flag,
  Navigation,
  Check,
  X,
  Power,
  Lock,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/context/AuthContext'
import {
  systemSettingsService,
  userManagementService,
  defectTypesService,
  productionStagesService,
  orderPrioritiesService,
  menuCustomizationsService,
  type SystemSettings,
  type UserRecord,
  type DefectTypeRecord,
  type ProductionStageRecord,
  type OrderPriorityRecord,
  type MenuCustomizationRecord,
} from '@/services/settings'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'

export default function Settings() {
  const { user: currentUser, isSupervisor, isLeadOrAbove } = useAuth()
  const { toast } = useToast()

  // Active top tab in Settings
  const [activeTab, setActiveTab] = useState<
    'defect_types' | 'stages' | 'priorities' | 'menu' | 'parameters' | 'users' | 'profile'
  >('defect_types')

  // --- Profile state ---
  const [profileName, setProfileName] = useState(currentUser?.name || '')
  const [profileOldPassword, setProfileOldPassword] = useState('')
  const [profilePassword, setProfilePassword] = useState('')
  const [profilePasswordConfirm, setProfilePasswordConfirm] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState(false)

  // --- System Settings state ---
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [companyName, setCompanyName] = useState('')
  const [siteName, setSiteName] = useState('')
  const [dailyTarget, setDailyTarget] = useState(45)
  const [defectThreshold, setDefectThreshold] = useState(5)
  const [lowStockThreshold, setLowStockThreshold] = useState(10)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)

  // --- User Management state ---
  const [users, setUsers] = useState<UserRecord[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [createUserOpen, setCreateUserOpen] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [newUserRole, setNewUserRole] = useState<UserRole>('worker')
  const [creatingUser, setCreatingUser] = useState(false)
  const [userToDelete, setUserToDelete] = useState<UserRecord | null>(null)
  const [deletingUser, setDeletingUser] = useState(false)

  // --- Dynamic Defect Types state ---
  const [defectTypes, setDefectTypes] = useState<DefectTypeRecord[]>([])
  const [defectTypesLoading, setDefectTypesLoading] = useState(false)
  const [defectModalOpen, setDefectModalOpen] = useState(false)
  const [editingDefectType, setEditingDefectType] = useState<DefectTypeRecord | null>(null)
  const [defectName, setDefectName] = useState('')
  const [defectKey, setDefectKey] = useState('')
  const [defectDesc, setDefectDesc] = useState('')
  const [defectActive, setDefectActive] = useState(true)
  const [savingDefectType, setSavingDefectType] = useState(false)
  const [defectToDelete, setDefectToDelete] = useState<DefectTypeRecord | null>(null)

  // --- Dynamic Production Stages state ---
  const [stages, setStages] = useState<ProductionStageRecord[]>([])
  const [stagesLoading, setStagesLoading] = useState(false)
  const [stageModalOpen, setStageModalOpen] = useState(false)
  const [editingStage, setEditingStage] = useState<ProductionStageRecord | null>(null)
  const [stageName, setStageName] = useState('')
  const [stageKey, setStageKey] = useState('')
  const [stageDesc, setStageDesc] = useState('')
  const [stageStepNumber, setStageStepNumber] = useState<number>(1)
  const [stageColor, setStageColor] = useState('#000000')
  const [stageActive, setStageActive] = useState(true)
  const [savingStage, setSavingStage] = useState(false)
  const [stageToDelete, setStageToDelete] = useState<ProductionStageRecord | null>(null)

  // --- Dynamic Order Priorities state ---
  const [priorities, setPriorities] = useState<OrderPriorityRecord[]>([])
  const [prioritiesLoading, setPrioritiesLoading] = useState(false)
  const [priorityModalOpen, setPriorityModalOpen] = useState(false)
  const [editingPriority, setEditingPriority] = useState<OrderPriorityRecord | null>(null)
  const [priorityName, setPriorityName] = useState('')
  const [priorityKey, setPriorityKey] = useState('')
  const [priorityDesc, setPriorityDesc] = useState('')
  const [priorityColor, setPriorityColor] = useState('#000000')
  const [priorityActive, setPriorityActive] = useState(true)
  const [savingPriority, setSavingPriority] = useState(false)
  const [priorityToDelete, setPriorityToDelete] = useState<OrderPriorityRecord | null>(null)

  // --- Dynamic Menu Customization state ---
  const [menuItems, setMenuItems] = useState<MenuCustomizationRecord[]>([])
  const [menuLoading, setMenuLoading] = useState(false)
  const [editingMenuPath, setEditingMenuPath] = useState<string | null>(null)
  const [editingMenuLabel, setEditingMenuLabel] = useState('')
  const [savingMenuId, setSavingMenuId] = useState<string | null>(null)

  // --- Loader functions ---
  const loadDefectTypes = async () => {
    setDefectTypesLoading(true)
    try {
      const data = await defectTypesService.getAll()
      setDefectTypes(data)
    } catch (err) {
      console.error('Failed to load defect types:', err)
    } finally {
      setDefectTypesLoading(false)
    }
  }

  const loadStages = async () => {
    setStagesLoading(true)
    try {
      const data = await productionStagesService.getAll()
      setStages(data)
    } catch (err) {
      console.error('Failed to load production stages:', err)
    } finally {
      setStagesLoading(false)
    }
  }

  const loadPriorities = async () => {
    setPrioritiesLoading(true)
    try {
      const data = await orderPrioritiesService.getAll()
      setPriorities(data)
    } catch (err) {
      console.error('Failed to load order priorities:', err)
    } finally {
      setPrioritiesLoading(false)
    }
  }

  const loadMenuCustomizations = async () => {
    setMenuLoading(true)
    try {
      const data = await menuCustomizationsService.getAll()
      setMenuItems(data)
    } catch (err) {
      console.error('Failed to load menu customizations:', err)
    } finally {
      setMenuLoading(false)
    }
  }

  const loadSettings = async () => {
    setSettingsLoading(true)
    try {
      const data = await systemSettingsService.getSettings()
      setSettings(data)
      setCompanyName(data.company_name || 'Assembly Ops Hub AB')
      setSiteName(data.site_name || 'Gothenburg Assembly Plant')
      setDailyTarget(data.daily_production_target ?? 45)
      setDefectThreshold(data.defect_alert_threshold ?? 5)
      setLowStockThreshold(data.low_stock_threshold ?? 10)
    } catch (err) {
      console.error('Failed to load system settings:', err)
    } finally {
      setSettingsLoading(false)
    }
  }

  const loadUsers = async () => {
    setUsersLoading(true)
    try {
      const data = await userManagementService.getAllUsers()
      setUsers(data)
    } catch (err) {
      console.error('Failed to load users:', err)
    } finally {
      setUsersLoading(false)
    }
  }

  const refreshAll = () => {
    loadDefectTypes()
    loadStages()
    loadPriorities()
    loadMenuCustomizations()
    loadSettings()
    loadUsers()
  }

  useEffect(() => {
    refreshAll()

    // Realtime listeners for custom settings collections
    const subDefect = pb
      .collection('defect_types')
      .subscribe('*', () => loadDefectTypes())
      .catch(() => {})
    const subStages = pb
      .collection('production_stages')
      .subscribe('*', () => loadStages())
      .catch(() => {})
    const subPriorities = pb
      .collection('order_priorities')
      .subscribe('*', () => loadPriorities())
      .catch(() => {})
    const subMenu = pb
      .collection('menu_customizations')
      .subscribe('*', () => loadMenuCustomizations())
      .catch(() => {})

    return () => {
      pb.collection('defect_types')
        .unsubscribe('*')
        .catch(() => {})
      pb.collection('production_stages')
        .unsubscribe('*')
        .catch(() => {})
      pb.collection('order_priorities')
        .unsubscribe('*')
        .catch(() => {})
      pb.collection('menu_customizations')
        .unsubscribe('*')
        .catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (currentUser?.name) {
      setProfileName(currentUser.name)
    }
  }, [currentUser])

  // =========================================================================
  // DEFECT TYPES HANDLERS
  // =========================================================================
  const openCreateDefectTypeModal = () => {
    setEditingDefectType(null)
    setDefectName('')
    setDefectKey('')
    setDefectDesc('')
    setDefectActive(true)
    setDefectModalOpen(true)
  }

  const openEditDefectTypeModal = (dt: DefectTypeRecord) => {
    setEditingDefectType(dt)
    setDefectName(dt.name)
    setDefectKey(dt.key)
    setDefectDesc(dt.description || '')
    setDefectActive(dt.is_active !== false)
    setDefectModalOpen(true)
  }

  const handleSaveDefectType = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!defectName.trim()) return

    setSavingDefectType(true)
    try {
      if (editingDefectType) {
        await defectTypesService.update(editingDefectType.id, {
          name: defectName.trim(),
          description: defectDesc.trim(),
          is_active: defectActive,
        })
        toast({
          title: 'Defect Type Updated',
          description: `"${defectName.trim()}" successfully updated. Changes are reflected live in Quality Log.`,
        })
      } else {
        await defectTypesService.create({
          key: defectKey.trim() || undefined,
          name: defectName.trim(),
          description: defectDesc.trim(),
          is_active: defectActive,
          order_index: defectTypes.length + 1,
        })
        toast({
          title: 'Defect Type Created',
          description: `New defect category "${defectName.trim()}" created successfully.`,
        })
      }
      setDefectModalOpen(false)
      loadDefectTypes()
    } catch (err: any) {
      console.error('Failed to save defect type:', err)
      toast({
        title: 'Error Saving Defect Type',
        description: err?.message || 'Could not save defect type.',
        variant: 'destructive',
      })
    } finally {
      setSavingDefectType(false)
    }
  }

  const handleToggleDefectTypeActive = async (dt: DefectTypeRecord) => {
    const nextState = !dt.is_active
    try {
      await defectTypesService.update(dt.id, { is_active: nextState })
      setDefectTypes((prev) =>
        prev.map((item) => (item.id === dt.id ? { ...item, is_active: nextState } : item)),
      )
      toast({
        title: nextState ? 'Defect Type Activated' : 'Defect Type Deactivated',
        description: `"${dt.name}" is now ${nextState ? 'available' : 'hidden'} in quality log dropdowns.`,
      })
    } catch (err: any) {
      toast({
        title: 'Error updating defect status',
        description: err?.message,
        variant: 'destructive',
      })
      loadDefectTypes()
    }
  }

  const handleDeleteDefectType = async () => {
    if (!defectToDelete) return
    try {
      await defectTypesService.delete(defectToDelete.id)
      setDefectTypes((prev) => prev.filter((d) => d.id !== defectToDelete.id))
      toast({
        title: 'Defect Type Removed',
        description: `"${defectToDelete.name}" was removed from the database.`,
      })
      setDefectToDelete(null)
    } catch (err: any) {
      toast({
        title: 'Delete Failed',
        description: err?.message || 'Could not delete defect type.',
        variant: 'destructive',
      })
    }
  }

  // =========================================================================
  // PRODUCTION STAGES HANDLERS
  // =========================================================================
  const openCreateStageModal = () => {
    setEditingStage(null)
    setStageName('')
    setStageKey('')
    setStageDesc('')
    setStageStepNumber(stages.length + 1)
    setStageColor('#000000')
    setStageActive(true)
    setStageModalOpen(true)
  }

  const openEditStageModal = (st: ProductionStageRecord) => {
    setEditingStage(st)
    setStageName(st.name)
    setStageKey(st.key)
    setStageDesc(st.description || '')
    setStageStepNumber(st.step_number)
    setStageColor(st.color || '#000000')
    setStageActive(st.is_active !== false)
    setStageModalOpen(true)
  }

  const handleSaveStage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stageName.trim()) return

    setSavingStage(true)
    try {
      if (editingStage) {
        await productionStagesService.update(editingStage.id, {
          name: stageName.trim(),
          description: stageDesc.trim(),
          step_number: Number(stageStepNumber),
          color: stageColor.trim(),
          is_active: stageActive,
        })
        toast({
          title: 'Stage Updated',
          description: `Production stage "${stageName.trim()}" updated. Existing orders keep their stage keys intact.`,
        })
      } else {
        await productionStagesService.create({
          key: stageKey.trim() || undefined,
          name: stageName.trim(),
          description: stageDesc.trim(),
          step_number: Number(stageStepNumber),
          color: stageColor.trim(),
          is_active: stageActive,
        })
        toast({
          title: 'Production Stage Created',
          description: `Stage "${stageName.trim()}" added to workflow sequence.`,
        })
      }
      setStageModalOpen(false)
      loadStages()
    } catch (err: any) {
      console.error('Failed to save production stage:', err)
      toast({
        title: 'Error Saving Stage',
        description: err?.message || 'Could not save production stage.',
        variant: 'destructive',
      })
    } finally {
      setSavingStage(false)
    }
  }

  const handleToggleStageActive = async (st: ProductionStageRecord) => {
    const nextState = !st.is_active
    try {
      await productionStagesService.update(st.id, { is_active: nextState })
      setStages((prev) =>
        prev.map((item) => (item.id === st.id ? { ...item, is_active: nextState } : item)),
      )
      toast({
        title: nextState ? 'Stage Activated' : 'Stage Deactivated',
        description: `Stage "${st.name}" is now ${nextState ? 'active' : 'hidden'} in new workflow steps.`,
      })
    } catch (err: any) {
      toast({
        title: 'Error updating stage',
        description: err?.message,
        variant: 'destructive',
      })
      loadStages()
    }
  }

  const handleDeleteStage = async () => {
    if (!stageToDelete) return
    try {
      await productionStagesService.delete(stageToDelete.id)
      setStages((prev) => prev.filter((s) => s.id !== stageToDelete.id))
      toast({
        title: 'Stage Deleted',
        description: `Stage "${stageToDelete.name}" removed from database.`,
      })
      setStageToDelete(null)
    } catch (err: any) {
      toast({
        title: 'Delete Failed',
        description: err?.message || 'Could not delete stage.',
        variant: 'destructive',
      })
    }
  }

  // =========================================================================
  // ORDER PRIORITIES HANDLERS
  // =========================================================================
  const openCreatePriorityModal = () => {
    setEditingPriority(null)
    setPriorityName('')
    setPriorityKey('')
    setPriorityDesc('')
    setPriorityColor('#000000')
    setPriorityActive(true)
    setPriorityModalOpen(true)
  }

  const openEditPriorityModal = (pr: OrderPriorityRecord) => {
    setEditingPriority(pr)
    setPriorityName(pr.name)
    setPriorityKey(pr.key)
    setPriorityDesc(pr.description || '')
    setPriorityColor(pr.color || '#000000')
    setPriorityActive(pr.is_active !== false)
    setPriorityModalOpen(true)
  }

  const handleSavePriority = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!priorityName.trim()) return

    setSavingPriority(true)
    try {
      if (editingPriority) {
        await orderPrioritiesService.update(editingPriority.id, {
          name: priorityName.trim(),
          description: priorityDesc.trim(),
          color: priorityColor.trim(),
          is_active: priorityActive,
        })
        toast({
          title: 'Priority Updated',
          description: `Priority level "${priorityName.trim()}" updated successfully.`,
        })
      } else {
        await orderPrioritiesService.create({
          key: priorityKey.trim() || undefined,
          name: priorityName.trim(),
          description: priorityDesc.trim(),
          color: priorityColor.trim(),
          order_index: priorities.length + 1,
          is_active: priorityActive,
        })
        toast({
          title: 'Priority Created',
          description: `Priority level "${priorityName.trim()}" created.`,
        })
      }
      setPriorityModalOpen(false)
      loadPriorities()
    } catch (err: any) {
      console.error('Failed to save priority:', err)
      toast({
        title: 'Error Saving Priority',
        description: err?.message || 'Could not save priority level.',
        variant: 'destructive',
      })
    } finally {
      setSavingPriority(false)
    }
  }

  const handleTogglePriorityActive = async (pr: OrderPriorityRecord) => {
    const nextState = !pr.is_active
    try {
      await orderPrioritiesService.update(pr.id, { is_active: nextState })
      setPriorities((prev) =>
        prev.map((item) => (item.id === pr.id ? { ...item, is_active: nextState } : item)),
      )
      toast({
        title: nextState ? 'Priority Activated' : 'Priority Deactivated',
        description: `Priority "${pr.name}" is now ${nextState ? 'available' : 'hidden'} in order forms.`,
      })
    } catch (err: any) {
      toast({
        title: 'Error updating priority',
        description: err?.message,
        variant: 'destructive',
      })
      loadPriorities()
    }
  }

  const handleDeletePriority = async () => {
    if (!priorityToDelete) return
    try {
      await orderPrioritiesService.delete(priorityToDelete.id)
      setPriorities((prev) => prev.filter((p) => p.id !== priorityToDelete.id))
      toast({
        title: 'Priority Deleted',
        description: `Priority "${priorityToDelete.name}" removed.`,
      })
      setPriorityToDelete(null)
    } catch (err: any) {
      toast({
        title: 'Delete Failed',
        description: err?.message || 'Could not delete priority level.',
        variant: 'destructive',
      })
    }
  }

  // =========================================================================
  // MENU CUSTOMIZATION HANDLERS
  // =========================================================================
  const handleStartEditMenu = (item: MenuCustomizationRecord) => {
    setEditingMenuPath(item.path)
    setEditingMenuLabel(item.custom_label || item.default_label)
  }

  const handleSaveMenuLabel = async (item: MenuCustomizationRecord) => {
    if (!editingMenuLabel.trim()) return
    setSavingMenuId(item.id)
    try {
      const updated = await menuCustomizationsService.updateLabel(item.id, editingMenuLabel.trim())
      setMenuItems((prev) => prev.map((m) => (m.id === item.id ? updated : m)))
      setEditingMenuPath(null)
      toast({
        title: 'Navigation Updated',
        description: `Menu item renamed to "${updated.custom_label}". Check the left sidebar to see the live update.`,
      })
    } catch (err: any) {
      toast({
        title: 'Failed to update menu item',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setSavingMenuId(null)
    }
  }

  const handleResetMenuLabel = async (item: MenuCustomizationRecord) => {
    setSavingMenuId(item.id)
    try {
      const updated = await menuCustomizationsService.resetToDefault(item.id, item.default_label)
      setMenuItems((prev) => prev.map((m) => (m.id === item.id ? updated : m)))
      setEditingMenuPath(null)
      toast({
        title: 'Navigation Reset',
        description: `Menu item reset to "${item.default_label}".`,
      })
    } catch (err: any) {
      toast({
        title: 'Reset failed',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setSavingMenuId(null)
    }
  }

  // =========================================================================
  // PROFILE, SETTINGS & USER MANAGEMENT HANDLERS
  // =========================================================================
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) return

    if (profilePassword && profilePassword !== profilePasswordConfirm) {
      toast({
        title: 'Validation Error',
        description: 'New password and confirmation do not match.',
        variant: 'destructive',
      })
      return
    }

    if (profilePassword && profilePassword.length < 8) {
      toast({
        title: 'Validation Error',
        description: 'Password must be at least 8 characters long.',
        variant: 'destructive',
      })
      return
    }

    setProfileLoading(true)
    setProfileSuccess(false)
    try {
      await userManagementService.updateProfile(currentUser.id, {
        name: profileName.trim() || undefined,
        oldPassword: profileOldPassword || undefined,
        password: profilePassword || undefined,
        passwordConfirm: profilePasswordConfirm || undefined,
      })
      setProfileSuccess(true)
      setProfileOldPassword('')
      setProfilePassword('')
      setProfilePasswordConfirm('')
      toast({
        title: 'Profile Updated',
        description: 'Your account details have been successfully saved.',
      })
      loadUsers()
    } catch (err: any) {
      console.error('Profile update failed:', err)
      toast({
        title: 'Update Failed',
        description:
          err?.message || 'Could not update profile. Please verify your current password.',
        variant: 'destructive',
      })
    } finally {
      setProfileLoading(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return

    setSettingsSaving(true)
    try {
      const updated = await systemSettingsService.updateSettings(settings.id, {
        company_name: companyName.trim(),
        site_name: siteName.trim(),
        daily_production_target: Number(dailyTarget),
        defect_alert_threshold: Number(defectThreshold),
        low_stock_threshold: Number(lowStockThreshold),
      })
      setSettings(updated)
      toast({
        title: 'Settings Saved',
        description: 'System parameters have been successfully updated.',
      })
    } catch (err: any) {
      console.error('Failed to save settings:', err)
      toast({
        title: 'Save Failed',
        description: err?.message || 'Failed to update system parameters.',
        variant: 'destructive',
      })
    } finally {
      setSettingsSaving(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword) return

    if (newUserPassword.length < 8) {
      toast({
        title: 'Validation Error',
        description: 'Password must be at least 8 characters long.',
        variant: 'destructive',
      })
      return
    }

    setCreatingUser(true)
    try {
      await userManagementService.createUser({
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword,
        role: newUserRole,
      })
      toast({
        title: 'User Created',
        description: `Account for ${newUserName} has been created with role "${newUserRole}".`,
      })
      setCreateUserOpen(false)
      setNewUserName('')
      setNewUserEmail('')
      setNewUserPassword('')
      setNewUserRole('worker')
      loadUsers()
    } catch (err: any) {
      console.error('User creation failed:', err)
      toast({
        title: 'Creation Failed',
        description:
          err?.message || 'Failed to create user. Please check if the email is already in use.',
        variant: 'destructive',
      })
    } finally {
      setCreatingUser(false)
    }
  }

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await userManagementService.updateUserRole(userId, newRole)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)))
      toast({
        title: 'Role Updated',
        description: 'User access role updated successfully.',
      })
    } catch (err: any) {
      console.error('Role update failed:', err)
      toast({
        title: 'Update Failed',
        description: err?.message || 'Failed to update user role.',
        variant: 'destructive',
      })
      loadUsers()
    }
  }

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return
    setDeletingUser(true)
    try {
      await userManagementService.deleteUser(userToDelete.id)
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id))
      toast({
        title: 'User Deleted',
        description: `Account for ${userToDelete.name || userToDelete.email} has been removed.`,
      })
      setUserToDelete(null)
    } catch (err: any) {
      console.error('Delete failed:', err)
      toast({
        title: 'Delete Failed',
        description: err?.message || 'Failed to delete user account.',
        variant: 'destructive',
      })
    } finally {
      setDeletingUser(false)
    }
  }

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'supervisor':
        return (
          <Badge
            variant="default"
            className="bg-black text-white hover:bg-neutral-800 font-mono text-[10px] uppercase font-bold tracking-wider"
          >
            Supervisor (Admin)
          </Badge>
        )
      case 'team_lead':
        return (
          <Badge
            variant="secondary"
            className="bg-neutral-200 text-neutral-900 border border-neutral-400 font-mono text-[10px] uppercase font-bold tracking-wider"
          >
            Team Lead
          </Badge>
        )
      case 'worker':
      default:
        return (
          <Badge
            variant="outline"
            className="bg-neutral-50 text-neutral-600 border-neutral-300 font-mono text-[10px] uppercase font-semibold tracking-wider"
          >
            Worker (Operator)
          </Badge>
        )
    }
  }

  // Access check guard for non-supervisor/team_lead users
  if (!isLeadOrAbove) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center space-y-4 font-mono">
        <div className="w-12 h-12 rounded-full bg-neutral-100 border border-neutral-300 flex items-center justify-center mx-auto text-neutral-800">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold font-sans text-neutral-900">Access Restricted</h2>
        <p className="text-xs text-neutral-600 leading-relaxed">
          The Settings & Configuration area is reserved for <strong>Supervisors</strong> and{' '}
          <strong>Team Leads</strong>. Assembly workers do not have access to alter master
          collections or system parameters.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 font-mono">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-sans">
              Settings & Customization
            </h1>
            <Badge variant="outline" className="text-xs font-mono border-neutral-300">
              Master Control
            </Badge>
          </div>
          <p className="text-xs text-neutral-500 mt-1 font-mono">
            Customize defect types, workflow stages, priorities, and sidebar labels without code
            dependencies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshAll}
            className="text-xs font-mono border-neutral-300 hover:bg-neutral-100"
          >
            <RotateCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh All
          </Button>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)} className="space-y-6">
        <TabsList className="bg-neutral-100 p-1 border border-neutral-300 rounded-lg flex flex-wrap h-auto gap-1">
          <TabsTrigger
            value="defect_types"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
            Defect Types ({defectTypes.length})
          </TabsTrigger>
          <TabsTrigger
            value="stages"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            Production Stages ({stages.length})
          </TabsTrigger>
          <TabsTrigger
            value="priorities"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <Flag className="w-3.5 h-3.5 mr-1.5" />
            Priorities ({priorities.length})
          </TabsTrigger>
          <TabsTrigger
            value="menu"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <Navigation className="w-3.5 h-3.5 mr-1.5" />
            Menu Labels ({menuItems.length})
          </TabsTrigger>
          <TabsTrigger
            value="parameters"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <Sliders className="w-3.5 h-3.5 mr-1.5" />
            System Parameters
          </TabsTrigger>
          <TabsTrigger
            value="users"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" />
            Users ({users.length})
          </TabsTrigger>
          <TabsTrigger
            value="profile"
            className="text-xs font-mono data-[state=active]:bg-black data-[state=active]:text-white data-[state=active]:font-bold"
          >
            <UserCheck className="w-3.5 h-3.5 mr-1.5" />
            My Profile
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DEFECT TYPES */}
        <TabsContent value="defect_types" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-0.5">
                  <CardTitle className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-black" />
                    Quality Defect Types
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-500 font-mono">
                    Custom categories available in the Quality Log dropdown. Create, rename, or
                    deactivate without code edits.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={openCreateDefectTypeModal}
                  className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Add Defect Type
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {defectTypesLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading defect types from database...
                </div>
              ) : defectTypes.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No defect types configured.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  <div className="hidden sm:grid grid-cols-12 px-5 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider font-mono">
                    <div className="col-span-4">Type Name & Description</div>
                    <div className="col-span-3">Database Key</div>
                    <div className="col-span-2 text-center">Status</div>
                    <div className="col-span-3 text-right">Actions</div>
                  </div>

                  {defectTypes.map((dt) => (
                    <div
                      key={dt.id}
                      className="p-4 sm:px-5 sm:py-3.5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-4 hover:bg-neutral-50/80 transition"
                    >
                      <div className="sm:col-span-4 min-w-0">
                        <p className="text-xs font-bold text-neutral-900 truncate">{dt.name}</p>
                        <p className="text-[11px] text-neutral-500 truncate font-sans">
                          {dt.description || 'No description'}
                        </p>
                      </div>

                      <div className="sm:col-span-3 text-xs text-neutral-600 font-mono">
                        <code className="bg-neutral-100 px-1.5 py-0.5 rounded text-[11px] border border-neutral-300">
                          {dt.key}
                        </code>
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleToggleDefectTypeActive(dt)}
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border transition ${
                            dt.is_active !== false
                              ? 'bg-neutral-900 text-white border-black'
                              : 'bg-neutral-100 text-neutral-500 border-neutral-300 line-through'
                          }`}
                          title="Click to toggle active status"
                        >
                          <Power className="w-2.5 h-2.5" />
                          <span>{dt.is_active !== false ? 'Active' : 'Disabled'}</span>
                        </button>
                      </div>

                      <div className="sm:col-span-3 w-full flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDefectTypeModal(dt)}
                          className="h-8 px-2.5 text-xs font-mono border-neutral-300 hover:bg-neutral-100"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDefectToDelete(dt)}
                          className="h-8 px-2 text-xs font-mono text-neutral-500 hover:text-black hover:bg-neutral-200"
                          title="Delete defect type"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: PRODUCTION STAGES */}
        <TabsContent value="stages" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-0.5">
                  <CardTitle className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
                    <Layers className="w-4 h-4 text-black" />
                    Production & Assembly Stages
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-500 font-mono">
                    Configure shop-floor assembly order stages. Compatible with all existing order
                    records.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={openCreateStageModal}
                  className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Add Stage
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {stagesLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading stages from database...
                </div>
              ) : stages.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No production stages found.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  <div className="hidden sm:grid grid-cols-12 px-5 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider font-mono">
                    <div className="col-span-1 text-center">Step</div>
                    <div className="col-span-4">Stage Name & Purpose</div>
                    <div className="col-span-3">System Key</div>
                    <div className="col-span-2 text-center">Status</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>

                  {stages.map((st) => (
                    <div
                      key={st.id}
                      className="p-4 sm:px-5 sm:py-3.5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-4 hover:bg-neutral-50/80 transition"
                    >
                      <div className="sm:col-span-1 flex items-center justify-center">
                        <span className="w-7 h-7 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center font-mono">
                          {st.step_number}
                        </span>
                      </div>

                      <div className="sm:col-span-4 min-w-0">
                        <p className="text-xs font-bold text-neutral-900 truncate flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block border border-neutral-400"
                            style={{ backgroundColor: st.color || '#000000' }}
                          />
                          {st.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 truncate font-sans">
                          {st.description || 'No description'}
                        </p>
                      </div>

                      <div className="sm:col-span-3 text-xs text-neutral-600 font-mono">
                        <code className="bg-neutral-100 px-1.5 py-0.5 rounded text-[11px] border border-neutral-300">
                          {st.key}
                        </code>
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStageActive(st)}
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border transition ${
                            st.is_active !== false
                              ? 'bg-neutral-900 text-white border-black'
                              : 'bg-neutral-100 text-neutral-500 border-neutral-300 line-through'
                          }`}
                          title="Click to toggle active status"
                        >
                          <Power className="w-2.5 h-2.5" />
                          <span>{st.is_active !== false ? 'Active' : 'Disabled'}</span>
                        </button>
                      </div>

                      <div className="sm:col-span-2 w-full flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditStageModal(st)}
                          className="h-8 px-2.5 text-xs font-mono border-neutral-300 hover:bg-neutral-100"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStageToDelete(st)}
                          className="h-8 px-2 text-xs font-mono text-neutral-500 hover:text-black hover:bg-neutral-200"
                          title="Delete stage"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: ORDER PRIORITIES */}
        <TabsContent value="priorities" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-0.5">
                  <CardTitle className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
                    <Flag className="w-4 h-4 text-black" />
                    Order Priorities
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-500 font-mono">
                    Priority tiers for assembly scheduling and order dispatch (High, Medium, Low,
                    etc.)
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={openCreatePriorityModal}
                  className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Add Priority
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {prioritiesLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading order priorities from database...
                </div>
              ) : priorities.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No priority tiers found.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  <div className="hidden sm:grid grid-cols-12 px-5 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider font-mono">
                    <div className="col-span-4">Priority Name & Definition</div>
                    <div className="col-span-3">System Key</div>
                    <div className="col-span-2 text-center">Status</div>
                    <div className="col-span-3 text-right">Actions</div>
                  </div>

                  {priorities.map((pr) => (
                    <div
                      key={pr.id}
                      className="p-4 sm:px-5 sm:py-3.5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-4 hover:bg-neutral-50/80 transition"
                    >
                      <div className="sm:col-span-4 min-w-0">
                        <p className="text-xs font-bold text-neutral-900 truncate flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block border border-neutral-400"
                            style={{ backgroundColor: pr.color || '#000000' }}
                          />
                          {pr.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 truncate font-sans">
                          {pr.description || 'No description'}
                        </p>
                      </div>

                      <div className="sm:col-span-3 text-xs text-neutral-600 font-mono">
                        <code className="bg-neutral-100 px-1.5 py-0.5 rounded text-[11px] border border-neutral-300">
                          {pr.key}
                        </code>
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleTogglePriorityActive(pr)}
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border transition ${
                            pr.is_active !== false
                              ? 'bg-neutral-900 text-white border-black'
                              : 'bg-neutral-100 text-neutral-500 border-neutral-300 line-through'
                          }`}
                          title="Click to toggle active status"
                        >
                          <Power className="w-2.5 h-2.5" />
                          <span>{pr.is_active !== false ? 'Active' : 'Disabled'}</span>
                        </button>
                      </div>

                      <div className="sm:col-span-3 w-full flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditPriorityModal(pr)}
                          className="h-8 px-2.5 text-xs font-mono border-neutral-300 hover:bg-neutral-100"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPriorityToDelete(pr)}
                          className="h-8 px-2 text-xs font-mono text-neutral-500 hover:text-black hover:bg-neutral-200"
                          title="Delete priority"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: MENU LABELS CUSTOMIZATION */}
        <TabsContent value="menu" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="space-y-0.5">
                <CardTitle className="text-base font-bold text-neutral-900 font-sans flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-black" />
                  Sidebar Navigation Labels
                </CardTitle>
                <CardDescription className="text-xs text-neutral-500 font-mono">
                  Rename sidebar menu items (e.g. 'Work Instructions' → 'Assembly Instructions').
                  Persisted in the database.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {menuLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading navigation customizations...
                </div>
              ) : menuItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No menu customizations found.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  <div className="hidden sm:grid grid-cols-12 px-5 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider font-mono">
                    <div className="col-span-3">Route Path</div>
                    <div className="col-span-3">Default System Label</div>
                    <div className="col-span-4">Displayed Custom Label</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>

                  {menuItems.map((item) => {
                    const isEditing = editingMenuPath === item.path

                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:px-5 sm:py-3.5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-4 hover:bg-neutral-50/80 transition"
                      >
                        <div className="sm:col-span-3 text-xs text-neutral-600 font-mono">
                          <code className="bg-neutral-100 px-1.5 py-0.5 rounded text-[11px] border border-neutral-300">
                            {item.path}
                          </code>
                        </div>

                        <div className="sm:col-span-3 text-xs text-neutral-500 font-sans">
                          {item.default_label}
                        </div>

                        <div className="sm:col-span-4 w-full">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <Input
                                value={editingMenuLabel}
                                onChange={(e) => setEditingMenuLabel(e.target.value)}
                                className="h-8 text-xs font-mono bg-white border-neutral-400"
                                autoFocus
                              />
                              <Button
                                size="sm"
                                onClick={() => handleSaveMenuLabel(item)}
                                disabled={savingMenuId === item.id}
                                className="h-8 px-2 bg-black text-white hover:bg-neutral-800"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingMenuPath(null)}
                                className="h-8 px-2 border-neutral-300"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-neutral-900 font-sans">
                                {item.custom_label || item.default_label}
                              </span>
                              {item.custom_label && item.custom_label !== item.default_label && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] font-mono border-neutral-300"
                                >
                                  Customized
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="sm:col-span-2 w-full flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                          {!isEditing && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleStartEditMenu(item)}
                                className="h-8 px-2.5 text-xs font-mono border-neutral-300 hover:bg-neutral-100"
                              >
                                <Edit2 className="w-3.5 h-3.5 mr-1" />
                                Rename
                              </Button>
                              {item.custom_label !== item.default_label && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleResetMenuLabel(item)}
                                  className="h-8 px-2 text-xs font-mono text-neutral-500 hover:text-black"
                                  title="Reset to default label"
                                >
                                  <RotateCw className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: SYSTEM PARAMETERS */}
        <TabsContent value="parameters" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-neutral-900 font-sans">
                    System Parameters
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-500 font-mono">
                    Operational thresholds and facility configurations
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-6">
              <form onSubmit={handleSaveSettings} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="companyName"
                      className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 font-mono"
                    >
                      <Building className="w-3.5 h-3.5 text-neutral-500" />
                      Company Name
                    </Label>
                    <Input
                      id="companyName"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Assembly Ops Hub AB"
                      disabled={settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="siteName"
                      className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 font-mono"
                    >
                      <Building className="w-3.5 h-3.5 text-neutral-500" />
                      Site / Facility Name
                    </Label>
                    <Input
                      id="siteName"
                      type="text"
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      placeholder="e.g. Gothenburg Assembly Plant"
                      disabled={settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="dailyTarget"
                      className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 font-mono"
                    >
                      <Target className="w-3.5 h-3.5 text-neutral-500" />
                      Daily Production Target (Units)
                    </Label>
                    <Input
                      id="dailyTarget"
                      type="number"
                      min={1}
                      value={dailyTarget}
                      onChange={(e) => setDailyTarget(Number(e.target.value))}
                      disabled={settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="defectThreshold"
                      className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 font-mono"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-neutral-500" />
                      Defect Alert Threshold (Max Open)
                    </Label>
                    <Input
                      id="defectThreshold"
                      type="number"
                      min={0}
                      value={defectThreshold}
                      onChange={(e) => setDefectThreshold(Number(e.target.value))}
                      disabled={settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label
                      htmlFor="lowStockThreshold"
                      className="text-xs font-bold text-neutral-800 flex items-center gap-1.5 font-mono"
                    >
                      <Package className="w-3.5 h-3.5 text-neutral-500" />
                      Low Stock Threshold (BOM Components)
                    </Label>
                    <Input
                      id="lowStockThreshold"
                      type="number"
                      min={0}
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                      disabled={settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    disabled={settingsSaving}
                    className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                  >
                    {settingsSaving ? 'Saving Parameters...' : 'Save System Parameters'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: USER MANAGEMENT */}
        <TabsContent value="users" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-neutral-900 font-sans">
                      User Management
                    </CardTitle>
                    <CardDescription className="text-xs text-neutral-500 font-mono">
                      Accounts authorized to access the Assembly Ops Hub assembly system
                    </CardDescription>
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => setCreateUserOpen(true)}
                  className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  New User
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-4 p-0">
              {usersLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading user records...
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  <div className="hidden sm:grid grid-cols-12 px-5 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-600 uppercase tracking-wider font-mono">
                    <div className="col-span-4">User / Name</div>
                    <div className="col-span-3">Email</div>
                    <div className="col-span-3">Role</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>

                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id
                    const canEdit = isSupervisor || (isLeadOrAbove && u.role === 'worker')
                    const canDelete = isSupervisor && !isSelf

                    return (
                      <div
                        key={u.id}
                        className="p-4 sm:px-5 sm:py-3.5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-4 hover:bg-neutral-50/80 transition"
                      >
                        <div className="sm:col-span-4 flex items-center gap-2.5 min-w-0 w-full">
                          <div className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                            {u.name?.slice(0, 2).toUpperCase() || 'OP'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-neutral-900 truncate">
                              {u.name || 'Unnamed Operator'}
                              {isSelf && (
                                <span className="ml-2 text-[10px] text-neutral-600 bg-neutral-200 px-1.5 py-0.2 rounded font-mono font-medium">
                                  You
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="sm:col-span-3 text-xs text-neutral-700 truncate w-full font-mono">
                          {u.email}
                        </div>

                        <div className="sm:col-span-3 w-full">
                          {canEdit && !isSelf ? (
                            <Select
                              value={u.role || 'worker'}
                              onValueChange={(val: UserRole) => handleRoleChange(u.id, val)}
                            >
                              <SelectTrigger className="h-8 text-xs font-mono border-neutral-300 bg-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="supervisor" className="text-xs font-mono">
                                  Supervisor
                                </SelectItem>
                                <SelectItem value="team_lead" className="text-xs font-mono">
                                  Team Lead
                                </SelectItem>
                                <SelectItem value="worker" className="text-xs font-mono">
                                  Worker
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <div>{getRoleBadge(u.role || 'worker')}</div>
                          )}
                        </div>

                        <div className="sm:col-span-2 w-full flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                          {canDelete ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setUserToDelete(u)}
                              className="h-8 px-2 text-xs font-mono text-neutral-600 hover:text-black hover:bg-neutral-200"
                              title="Delete user account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          ) : (
                            <span className="text-[11px] text-neutral-400 font-mono">
                              {isSelf ? 'Active' : 'Protected'}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: PROFILE */}
        <TabsContent value="profile" className="space-y-4">
          <Card className="border-neutral-300 shadow-xs bg-white max-w-xl">
            <CardHeader className="border-b border-neutral-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-neutral-900 font-sans">
                    User Profile
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-500 font-mono">
                    Update your account details and password
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {profileSuccess && (
                  <div className="p-3 bg-neutral-100 border border-neutral-400 rounded-lg flex items-center gap-2 text-xs text-neutral-900 font-mono">
                    <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
                    <span>Profile successfully updated.</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label
                    htmlFor="profEmail"
                    className="text-xs font-bold text-neutral-800 font-mono"
                  >
                    Account Email
                  </Label>
                  <Input
                    id="profEmail"
                    type="email"
                    value={currentUser?.email || ''}
                    disabled
                    className="h-9 text-xs font-mono bg-neutral-100 border-neutral-300 text-neutral-600 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="profRole"
                    className="text-xs font-bold text-neutral-800 font-mono"
                  >
                    Current Role
                  </Label>
                  <div className="pt-1">{getRoleBadge(currentUser?.role || 'worker')}</div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="profName"
                    className="text-xs font-bold text-neutral-800 font-mono"
                  >
                    Display Name
                  </Label>
                  <Input
                    id="profName"
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Your full name"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                  />
                </div>

                <div className="border-t border-neutral-200 pt-4 space-y-3">
                  <span className="text-xs font-bold text-neutral-900 font-mono flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Change Password (Optional)
                  </span>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="profOldPass"
                      className="text-[11px] font-semibold text-neutral-700 font-mono"
                    >
                      Current Password
                    </Label>
                    <Input
                      id="profOldPass"
                      type="password"
                      value={profileOldPassword}
                      onChange={(e) => setProfileOldPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="profNewPass"
                      className="text-[11px] font-semibold text-neutral-700 font-mono"
                    >
                      New Password
                    </Label>
                    <Input
                      id="profNewPass"
                      type="password"
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="profNewPassConf"
                      className="text-[11px] font-semibold text-neutral-700 font-mono"
                    >
                      Confirm New Password
                    </Label>
                    <Input
                      id="profNewPassConf"
                      type="password"
                      value={profilePasswordConfirm}
                      onChange={(e) => setProfilePasswordConfirm(e.target.value)}
                      placeholder="Confirm new password"
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={profileLoading}
                  className="w-full bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold mt-2"
                >
                  {profileLoading ? 'Saving Profile...' : 'Update Profile'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* MODAL: CREATE / EDIT DEFECT TYPE */}
      <Dialog open={defectModalOpen} onOpenChange={setDefectModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border-neutral-300 font-mono">
          <form onSubmit={handleSaveDefectType}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-sans">
                {editingDefectType ? 'Edit Defect Type' : 'New Defect Type'}
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-mono">
                Define the defect classification used in assembly shop-floor quality reports.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Display Name *</Label>
                <Input
                  required
                  value={defectName}
                  onChange={(e) => setDefectName(e.target.value)}
                  placeholder="e.g. Paint Scratch & Finish"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              {!editingDefectType && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-800">
                    Unique Key (Optional)
                  </Label>
                  <Input
                    value={defectKey}
                    onChange={(e) => setDefectKey(e.target.value)}
                    placeholder="e.g. paint_scratch (auto-generated if empty)"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Description</Label>
                <Input
                  value={defectDesc}
                  onChange={(e) => setDefectDesc(e.target.value)}
                  placeholder="e.g. Cosmetic blemishes, uneven clear coat"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 bg-neutral-50">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-neutral-900">Active in Dropdowns</Label>
                  <p className="text-[11px] text-neutral-500">
                    If disabled, existing defect records remain intact but users cannot pick it for
                    new defects.
                  </p>
                </div>
                <Switch checked={defectActive} onCheckedChange={setDefectActive} />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDefectModalOpen(false)}
                className="text-xs font-mono border-neutral-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingDefectType}
                className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
              >
                {savingDefectType ? 'Saving...' : 'Save Defect Type'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: CREATE / EDIT PRODUCTION STAGE */}
      <Dialog open={stageModalOpen} onOpenChange={setStageModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border-neutral-300 font-mono">
          <form onSubmit={handleSaveStage}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-sans">
                {editingStage ? 'Edit Production Stage' : 'New Production Stage'}
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-mono">
                Add or rename assembly workflow stages. Keeps existing order history intact.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-800">Stage Name *</Label>
                  <Input
                    required
                    value={stageName}
                    onChange={(e) => setStageName(e.target.value)}
                    placeholder="e.g. Battery Testing"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-800">Step #</Label>
                  <Input
                    type="number"
                    min={1}
                    value={stageStepNumber}
                    onChange={(e) => setStageStepNumber(Number(e.target.value))}
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              </div>

              {!editingStage && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-800">
                    Unique Key (Optional)
                  </Label>
                  <Input
                    value={stageKey}
                    onChange={(e) => setStageKey(e.target.value)}
                    placeholder="e.g. battery_testing (auto-generated if empty)"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Description</Label>
                <Input
                  value={stageDesc}
                  onChange={(e) => setStageDesc(e.target.value)}
                  placeholder="e.g. Voltage diagnostics and BMS calibration"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Badge Color (Hex)</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={stageColor}
                    onChange={(e) => setStageColor(e.target.value)}
                    className="w-9 h-9 p-0.5 border border-neutral-300 rounded cursor-pointer"
                  />
                  <Input
                    value={stageColor}
                    onChange={(e) => setStageColor(e.target.value)}
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 bg-neutral-50">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-neutral-900">Active in Workflow</Label>
                  <p className="text-[11px] text-neutral-500">
                    If disabled, stages are hidden from newly created assembly orders.
                  </p>
                </div>
                <Switch checked={stageActive} onCheckedChange={setStageActive} />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStageModalOpen(false)}
                className="text-xs font-mono border-neutral-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingStage}
                className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
              >
                {savingStage ? 'Saving...' : 'Save Stage'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: CREATE / EDIT PRIORITY */}
      <Dialog open={priorityModalOpen} onOpenChange={setPriorityModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border-neutral-300 font-mono">
          <form onSubmit={handleSavePriority}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-sans">
                {editingPriority ? 'Edit Priority Tier' : 'New Priority Tier'}
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-mono">
                Configure assembly order priority classifications.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Priority Name *</Label>
                <Input
                  required
                  value={priorityName}
                  onChange={(e) => setPriorityName(e.target.value)}
                  placeholder="e.g. Critical Rush"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              {!editingPriority && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-800">
                    Unique Key (Optional)
                  </Label>
                  <Input
                    value={priorityKey}
                    onChange={(e) => setPriorityKey(e.target.value)}
                    placeholder="e.g. critical_rush"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Description</Label>
                <Input
                  value={priorityDesc}
                  onChange={(e) => setPriorityDesc(e.target.value)}
                  placeholder="e.g. Express same-day production priority"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-neutral-800">Color (Hex)</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={priorityColor}
                    onChange={(e) => setPriorityColor(e.target.value)}
                    className="w-9 h-9 p-0.5 border border-neutral-300 rounded cursor-pointer"
                  />
                  <Input
                    value={priorityColor}
                    onChange={(e) => setPriorityColor(e.target.value)}
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 bg-neutral-50">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-neutral-900">Active</Label>
                  <p className="text-[11px] text-neutral-500">
                    If disabled, users cannot assign this priority to new orders.
                  </p>
                </div>
                <Switch checked={priorityActive} onCheckedChange={setPriorityActive} />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPriorityModalOpen(false)}
                className="text-xs font-mono border-neutral-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingPriority}
                className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
              >
                {savingPriority ? 'Saving...' : 'Save Priority'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CONFIRM DELETE DEFECT TYPE */}
      <AlertDialog
        open={!!defectToDelete}
        onOpenChange={(open) => !open && setDefectToDelete(null)}
      >
        <AlertDialogContent className="bg-white border-neutral-300 font-mono">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold font-sans">
              Delete Defect Type?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-neutral-600 font-mono">
              Are you sure you want to remove defect type <strong>"{defectToDelete?.name}"</strong>?
              Existing defects will keep their key, but this type will no longer appear in filters
              or dropdowns.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-mono border-neutral-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDefectType}
              className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
            >
              Delete Defect Type
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* CONFIRM DELETE STAGE */}
      <AlertDialog open={!!stageToDelete} onOpenChange={(open) => !open && setStageToDelete(null)}>
        <AlertDialogContent className="bg-white border-neutral-300 font-mono">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold font-sans">
              Delete Production Stage?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-neutral-600 font-mono">
              Are you sure you want to delete stage <strong>"{stageToDelete?.name}"</strong>?
              Consider deactivating it instead to preserve timeline consistency.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-mono border-neutral-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStage}
              className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
            >
              Delete Stage
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* CONFIRM DELETE PRIORITY */}
      <AlertDialog
        open={!!priorityToDelete}
        onOpenChange={(open) => !open && setPriorityToDelete(null)}
      >
        <AlertDialogContent className="bg-white border-neutral-300 font-mono">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold font-sans">
              Delete Priority Level?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-neutral-600 font-mono">
              Are you sure you want to delete priority tier{' '}
              <strong>"{priorityToDelete?.name}"</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-mono border-neutral-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePriority}
              className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
            >
              Delete Priority
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* MODAL: CREATE USER */}
      <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
        <DialogContent className="sm:max-w-md bg-white border-neutral-300 font-mono">
          <form onSubmit={handleCreateUser}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-sans">
                Create New System User
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-mono">
                Register a new operator or supervisor for the Assembly Ops Hub assembly facility.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="nuName" className="text-xs font-bold text-neutral-800 font-mono">
                  Full Name
                </Label>
                <Input
                  id="nuName"
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Johan Lindqvist"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nuEmail" className="text-xs font-bold text-neutral-800 font-mono">
                  Email Address
                </Label>
                <Input
                  id="nuEmail"
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="operator@example.com"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nuPass" className="text-xs font-bold text-neutral-800 font-mono">
                  Temporary Password
                </Label>
                <Input
                  id="nuPass"
                  type="password"
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nuRole" className="text-xs font-bold text-neutral-800 font-mono">
                  System Role
                </Label>
                <Select value={newUserRole} onValueChange={(val: UserRole) => setNewUserRole(val)}>
                  <SelectTrigger
                    id="nuRole"
                    className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="supervisor" className="text-xs font-mono">
                      Supervisor (Full Admin Access)
                    </SelectItem>
                    <SelectItem value="team_lead" className="text-xs font-mono">
                      Team Lead (Assembly & QC Editor)
                    </SelectItem>
                    <SelectItem value="worker" className="text-xs font-mono">
                      Worker (Operator - View Only)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateUserOpen(false)}
                className="text-xs font-mono border-neutral-300"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creatingUser}
                className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
              >
                {creatingUser ? 'Creating...' : 'Create Account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CONFIRM DELETE USER */}
      <AlertDialog
        open={!!userToDelete}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null)
        }}
      >
        <AlertDialogContent className="bg-white border-neutral-300 font-mono">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold font-sans">
              Delete User Account?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-neutral-600 font-mono">
              Are you sure you want to delete the account for{' '}
              <strong>{userToDelete?.name || userToDelete?.email}</strong>? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-mono border-neutral-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteUser}
              disabled={deletingUser}
              className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
            >
              {deletingUser ? 'Deleting...' : 'Delete User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
