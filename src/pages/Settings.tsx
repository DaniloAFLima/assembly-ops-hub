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
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/context/AuthContext'
import {
  systemSettingsService,
  userManagementService,
  type SystemSettings,
  type UserRecord,
} from '@/services/settings'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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

  // Delete user confirmation
  const [userToDelete, setUserToDelete] = useState<UserRecord | null>(null)
  const [deletingUser, setDeletingUser] = useState(false)

  // Load Settings
  const loadSettings = async () => {
    setSettingsLoading(true)
    try {
      const data = await systemSettingsService.getSettings()
      setSettings(data)
      setCompanyName(data.company_name || 'EcoRide AB')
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

  // Load Users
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

  useEffect(() => {
    loadSettings()
    loadUsers()
  }, [])

  useEffect(() => {
    if (currentUser?.name) {
      setProfileName(currentUser.name)
    }
  }, [currentUser])

  // Profile Save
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

  // System Settings Save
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

  // Create User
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

  // Update Role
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

  // Delete User
  const handleConfirmDelete = async () => {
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

  return (
    <div className="space-y-8 font-mono">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-sans">
              Settings & Administration
            </h1>
            <Badge variant="outline" className="text-xs font-mono border-neutral-300">
              System v0.0.27
            </Badge>
          </div>
          <p className="text-xs text-neutral-500 mt-1 font-mono">
            Manage user accounts, site-wide parameters, and personal profile credentials.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadSettings()
              loadUsers()
            }}
            className="text-xs font-mono border-neutral-300 hover:bg-neutral-100"
          >
            <RotateCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 cols wide): User Management & System Parameters */}
        <div className="lg:col-span-2 space-y-8">
          {/* SECTION 1: USER MANAGEMENT */}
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
                      Accounts authorized to access the EcoRide assembly system
                    </CardDescription>
                  </div>
                </div>

                {isLeadOrAbove && (
                  <Button
                    size="sm"
                    onClick={() => setCreateUserOpen(true)}
                    className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    New User
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-4 p-0">
              {usersLoading ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  Loading user records...
                </div>
              ) : users.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 font-mono">
                  No registered users found.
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
                        {/* Name & Avatar */}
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
                            <p className="text-[10px] text-neutral-500 font-mono">
                              Joined{' '}
                              {u.created
                                ? new Intl.DateTimeFormat('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  }).format(new Date(u.created))
                                : '—'}
                            </p>
                          </div>
                        </div>

                        {/* Email */}
                        <div className="sm:col-span-3 text-xs text-neutral-700 truncate w-full">
                          <span className="sm:hidden font-bold text-neutral-500 mr-1">Email:</span>
                          <span className="font-mono">{u.email}</span>
                        </div>

                        {/* Role selection or badge */}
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

                        {/* Actions */}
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
                              <span className="sm:hidden ml-1">Delete</span>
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

          {/* SECTION 2: SYSTEM PARAMETERS */}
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
                  {/* Company Name */}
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
                      placeholder="e.g. EcoRide AB"
                      disabled={!isLeadOrAbove || settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  {/* Site Name */}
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
                      disabled={!isLeadOrAbove || settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                  </div>

                  {/* Daily Target */}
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
                      disabled={!isLeadOrAbove || settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                    <p className="text-[10px] text-neutral-500 font-mono">
                      Target assembled e-bikes per standard work shift.
                    </p>
                  </div>

                  {/* Defect Alert Threshold */}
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
                      disabled={!isLeadOrAbove || settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                    <p className="text-[10px] text-neutral-500 font-mono">
                      Triggers shop-floor alert when active defects exceed this count.
                    </p>
                  </div>

                  {/* Low Stock Threshold */}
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
                      disabled={!isLeadOrAbove || settingsLoading}
                      className="h-9 text-xs font-mono border-neutral-300 bg-neutral-50 focus-visible:ring-1 focus-visible:ring-black"
                    />
                    <p className="text-[10px] text-neutral-500 font-mono">
                      Highlights components in Inventory when quantity drops below threshold.
                    </p>
                  </div>
                </div>

                {isLeadOrAbove && (
                  <div className="pt-2 flex justify-end">
                    <Button
                      type="submit"
                      disabled={settingsSaving}
                      className="bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold"
                    >
                      {settingsSaving ? (
                        <div className="flex items-center gap-2">
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Saving Parameters...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Save className="w-3.5 h-3.5" />
                          <span>Save System Parameters</span>
                        </div>
                      )}
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: User Profile & Security */}
        <div className="space-y-8">
          {/* SECTION 3: USER PROFILE */}
          <Card className="border-neutral-300 shadow-xs bg-white">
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
                  <p className="text-[10px] text-neutral-500 font-mono">
                    Email address cannot be changed from this panel.
                  </p>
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
                  {profileLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Profile...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <Save className="w-3.5 h-3.5" />
                      <span>Update Profile</span>
                    </div>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Quick Info Card */}
          <div className="p-4 rounded-xl border border-neutral-300 bg-neutral-50 text-xs text-neutral-600 font-mono space-y-2">
            <div className="flex items-center gap-2 text-neutral-900 font-bold">
              <Shield className="w-4 h-4 text-black" />
              <span>Security & Roles</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              <strong>Supervisor:</strong> Full access to system configuration, user creation, role
              assignment, and assembly records.
            </p>
            <p className="text-[11px] leading-relaxed">
              <strong>Team Lead:</strong> Production floor edits, defect triage, workstation
              updates, and new user creation.
            </p>
            <p className="text-[11px] leading-relaxed">
              <strong>Worker:</strong> Read-only access to assembly plans, active lines, and
              personal profile management.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: CREATE USER */}
      <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
        <DialogContent className="sm:max-w-md bg-white border-neutral-300 font-mono">
          <form onSubmit={handleCreateUser}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold font-sans">
                Create New System User
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 font-mono">
                Register a new operator or supervisor for the EcoRide assembly facility.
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
                  placeholder="operator@ecoride.se"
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
                <p className="text-[10px] text-neutral-500 font-mono">
                  User can change their password under their Settings profile once logged in.
                </p>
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

      {/* CONFIRM DELETE DIALOG */}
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
              onClick={handleConfirmDelete}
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
