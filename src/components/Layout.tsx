import React, { useState, useEffect, useRef } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  Cpu,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  Menu,
  X,
  Bike,
  AlertTriangle,
  ArrowRight,
  Layers,
  ShieldAlert,
  UserCheck,
  Sparkles,
  Settings as SettingsIcon,
  Presentation as PresentationIcon,
  Video,
} from 'lucide-react'
import ecorideLogo from '@/assets/logo-ecoride-6df9c.png'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { assemblyOrdersService, defectsService } from '@/services/assembly'
import type { AssemblyOrder, DefectRecord } from '@/types/assembly'
import { menuCustomizationsService } from '@/services/settings'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// Inventory removed from main navigation (Option A) — still accessible by direct URL /inventory
const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Work Instructions', path: '/work-instructions', icon: Video },
  { label: 'Assembly Orders', path: '/orders', icon: ClipboardList },
  { label: 'Bike Models & BOM', path: '/bike-models', icon: Bike },
  { label: 'Defects & QC', path: '/defects', icon: ShieldAlert },
  { label: 'Production Sim', path: '/simulation', icon: Sparkles },
  { label: 'Workstations', path: '/workstations', icon: Cpu },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
  { label: 'Settings', path: '/settings', icon: SettingsIcon },
]

// Mobile bottom tab bar: exactly the 4 designated core entries
const mobileBottomTabs = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Orders', path: '/orders', icon: ClipboardList },
  { label: 'Workstations', path: '/workstations', icon: Cpu },
  { label: 'Reports', path: '/reports', icon: BarChart3 },
]

export default function Layout() {
  const { user, logout, isLeadOrAbove, setRoleOverride } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResultsOpen, setSearchResultsOpen] = useState(false)
  const [desktopAlertsOpen, setDesktopAlertsOpen] = useState(false)
  const [mobileAlertsOpen, setMobileAlertsOpen] = useState(false)
  const [openDefects, setOpenDefects] = useState<DefectRecord[]>([])
  const [matchingOrders, setMatchingOrders] = useState<AssemblyOrder[]>([])
  const [matchingDefects, setMatchingDefects] = useState<DefectRecord[]>([])
  const [menuLabelsMap, setMenuLabelsMap] = useState<Record<string, string>>({})
  const [allOrders, setAllOrders] = useState<AssemblyOrder[]>([])
  const [allDefects, setAllDefects] = useState<DefectRecord[]>([])
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // Fetch custom menu labels from database
  const loadMenuLabels = async () => {
    try {
      const customs = await menuCustomizationsService.getAll()
      const map: Record<string, string> = {}
      for (const item of customs) {
        if (item.custom_label) {
          map[item.path] = item.custom_label
        }
      }
      setMenuLabelsMap(map)
    } catch (err) {
      console.warn('Failed to load menu label customizations:', err)
    }
  }

  useEffect(() => {
    loadMenuLabels()
    // Subscribe to menu customization updates
    const sub = pb
      .collection('menu_customizations')
      .subscribe('*', () => {
        loadMenuLabels()
      })
      .catch(() => {})

    return () => {
      pb.collection('menu_customizations')
        .unsubscribe('*')
        .catch(() => {})
    }
  }, [])

  // Filter out Settings for workers - only supervisor or team_lead can see Settings
  const visibleNavItems = navItems
    .filter((item) => {
      if (item.path === '/settings') {
        return isLeadOrAbove
      }
      return true
    })
    .map((item) => ({
      ...item,
      label: menuLabelsMap[item.path] || item.label,
    }))

  // Fetch defect alerts and searchable data
  const loadAlertsAndSearchData = async () => {
    try {
      const [defectList, orders] = await Promise.all([
        defectsService.getAll(),
        assemblyOrdersService.getAll(),
      ])
      setAllDefects(defectList)
      setOpenDefects(defectList.filter((d) => d.status === 'open' || d.status === 'in_review'))
      setAllOrders(orders)
    } catch (err) {
      console.error('Error fetching layout data:', err)
    }
  }

  useEffect(() => {
    if (user) {
      loadAlertsAndSearchData()
    }
  }, [user])

  // Real-time updates for defects and orders
  useRealtime<DefectRecord>('defects', () => {
    loadAlertsAndSearchData()
  })

  useRealtime<AssemblyOrder>('assembly_orders', () => {
    loadAlertsAndSearchData()
  })

  // Search logic across orders and defects
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) {
      setMatchingOrders([])
      setMatchingDefects([])
      setSearchResultsOpen(false)
      return
    }

    const filteredOrders = allOrders.filter(
      (o) =>
        o.order_id.toLowerCase().includes(q) ||
        o.bike_model.toLowerCase().includes(q) ||
        (o.assigned_workstation && o.assigned_workstation.toLowerCase().includes(q)),
    )
    const filteredDefects = allDefects.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.serial_number && d.serial_number.toLowerCase().includes(q)) ||
        d.component.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q)),
    )

    setMatchingOrders(filteredOrders.slice(0, 5))
    setMatchingDefects(filteredDefects.slice(0, 5))
    setSearchResultsOpen(true)
  }, [searchQuery, allOrders, allDefects])

  // Close search results on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchResultsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Format today's date in subtle format
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  const handleSignOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col md:flex-row antialiased font-sans">
      {/* DESKTOP SIDEBAR */}
      <aside
        className={`hidden md:flex flex-col fixed top-0 bottom-0 left-0 z-30 transition-all duration-300 bg-[#111827] text-white ${
          collapsed ? 'w-16' : 'w-64'
        } border-r border-gray-800 shadow-xl`}
      >
        {/* Brand Header (Official Eco Bike Logo) */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer overflow-hidden transition-all group select-none min-w-0"
            title="Eco Bike AB — Production & Assembly Management"
          >
            {collapsed ? (
              <div className="w-10 h-10 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0 shadow-md border border-neutral-700 group-hover:bg-neutral-100 transition">
                <img src={ecorideLogo} alt="Eco Bike" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="flex flex-col min-w-0">
                <div className="bg-white px-2.5 py-1.5 rounded-md flex items-center justify-center shadow-xs border border-neutral-700/60 group-hover:bg-neutral-100 transition">
                  <img
                    src={ecorideLogo}
                    alt="Eco Bike"
                    className="h-5 w-auto max-w-[130px] object-contain"
                  />
                </div>
                <span className="text-[9px] text-neutral-400 font-mono font-semibold tracking-widest uppercase mt-1 pl-0.5 truncate">
                  Assembly Management
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-gray-800 transition"
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive: active }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                    active || isActive
                      ? 'bg-neutral-800 text-white border-l-4 border-white pl-2 font-semibold shadow-xs'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-white' : 'text-neutral-400 group-hover:text-white'
                  }`}
                />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}

          {/* Discrete presentation shortcut in sidebar */}
          <div className="pt-2 mt-2 border-t border-gray-800/80">
            <NavLink
              to="/presentation"
              className={({ isActive: active }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-mono uppercase tracking-wider transition-all group ${
                  active
                    ? 'bg-neutral-800 text-white border-l-4 border-white pl-2 font-bold shadow-xs'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
                } ${collapsed ? 'justify-center px-0' : ''}`
              }
              title={collapsed ? 'Presentation Deck' : undefined}
            >
              <PresentationIcon className="w-4 h-4 shrink-0 text-neutral-400 group-hover:text-white" />
              {!collapsed && <span>Presentation</span>}
            </NavLink>
          </div>
        </nav>

        {/* User Profile & Sign Out Footer */}
        <div className="p-3 border-t border-gray-800 bg-[#0B0F19]">
          <div
            className={`flex items-center gap-3 ${
              collapsed ? 'justify-center flex-col' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="w-8 h-8 rounded-full border border-neutral-700 bg-neutral-800">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-white text-black text-xs font-bold">
                  {user?.name?.slice(0, 2).toUpperCase() || 'OP'}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">
                    {user?.name || 'Operator'}
                  </p>
                  <p className="text-[11px] text-neutral-300 font-mono font-semibold truncate capitalize">
                    {user?.role || 'Supervisor'}
                  </p>
                  <p className="text-xs text-neutral-400 truncate">{user?.email}</p>
                </div>
              )}
            </div>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="text-neutral-400 hover:text-white p-1.5 rounded-md hover:bg-neutral-800 transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden sticky top-0 z-40 bg-[#111827] text-white px-4 py-3 flex items-center justify-between border-b border-neutral-800 shadow-md">
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
          <div className="bg-white px-2 py-1 rounded-md flex items-center justify-center border border-neutral-700 shadow-xs">
            <img
              src={ecorideLogo}
              alt="Eco Bike"
              className="h-4.5 w-auto max-w-[110px] object-contain"
            />
          </div>
          <span className="font-bold text-xs tracking-wider text-neutral-300 font-mono uppercase">
            Assembly
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Notifications bell */}
          <Popover open={mobileAlertsOpen} onOpenChange={setMobileAlertsOpen}>
            <PopoverTrigger asChild>
              <button
                aria-label="Notifications"
                className="relative p-2 text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <Bell className="w-5 h-5" />
                {openDefects.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-white rounded-full ring-2 ring-[#111827]" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 shadow-lg border-neutral-300 bg-white" align="end">
              <div className="p-3 bg-neutral-100 border-b border-neutral-200 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-900 font-mono">
                  Quality Alerts
                </span>
                <span className="text-xs bg-black text-white px-2 py-0.5 rounded-full font-mono font-bold">
                  {openDefects.length} Active Defects
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-neutral-100 p-2">
                {openDefects.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-4 text-center font-mono">
                    All defects resolved. Quality control is on track.
                  </p>
                ) : (
                  openDefects.slice(0, 5).map((defect) => (
                    <div
                      key={defect.id}
                      onClick={() => {
                        setMobileAlertsOpen(false)
                        navigate(`/defects?defect=${encodeURIComponent(defect.id)}`)
                      }}
                      className="p-2.5 text-xs hover:bg-neutral-100 rounded cursor-pointer transition flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-semibold text-neutral-900 truncate">{defect.title}</p>
                        <p className="text-neutral-500 text-[11px] capitalize font-mono">
                          {defect.component} • {defect.severity} severity
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* Hamburger toggle */}
          <button
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open Navigation Drawer"
            className="p-2 text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-[#111827] text-white flex flex-col h-full shadow-2xl z-10 animate-in slide-in-from-left duration-250">
            <div className="h-16 flex items-center justify-between px-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <div className="bg-white px-2 py-1 rounded-md flex items-center justify-center border border-neutral-700 shadow-xs">
                  <img
                    src={ecorideLogo}
                    alt="Eco Bike"
                    className="h-5 w-auto max-w-[110px] object-contain"
                  />
                </div>
                <span className="text-xs font-mono font-semibold text-neutral-300 uppercase tracking-wider">
                  Assembly
                </span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-neutral-400 hover:text-white rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 px-2 space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path)

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'bg-neutral-800 text-white border-l-4 border-white pl-2 font-semibold'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}

              <div className="pt-2 mt-2 border-t border-gray-800">
                <NavLink
                  to="/presentation"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white hover:bg-neutral-800"
                >
                  <PresentationIcon className="w-4 h-4" />
                  <span>Presentation Deck</span>
                </NavLink>
              </div>
            </nav>

            <div className="p-4 border-t border-gray-800 bg-[#0B0F19]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMobileDrawerOpen(false)
                    handleSignOut()
                  }}
                  className="text-neutral-300 hover:text-white hover:bg-neutral-800 text-xs"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? 'md:pl-16' : 'md:pl-64'
        } pb-16 md:pb-0`}
      >
        {/* DESKTOP TOP BAR */}
        <header className="hidden md:flex sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-gray-200 px-6 items-center justify-between shadow-xs">
          {/* Search container */}
          <div className="relative w-80 lg:w-96" ref={searchContainerRef}>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search orders, defects, stations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim()) setSearchResultsOpen(true)
                }}
                className="pl-9 pr-4 py-1.5 h-9 text-sm bg-neutral-100 border-neutral-300 focus-visible:ring-1 focus-visible:ring-black focus-visible:border-black rounded-lg font-mono text-xs"
              />
            </div>

            {/* Live Search dropdown overlay */}
            {searchResultsOpen && (
              <div className="absolute top-11 left-0 w-full bg-white rounded-lg shadow-xl border border-neutral-300 overflow-hidden z-50 animate-in fade-in-up duration-150">
                <div className="p-2 divide-y divide-neutral-100 max-h-80 overflow-y-auto">
                  {matchingOrders.length === 0 && matchingDefects.length === 0 ? (
                    <div className="py-4 text-center text-xs text-neutral-500 font-mono">
                      No matching orders or defects found for "{searchQuery}"
                    </div>
                  ) : (
                    <>
                      {matchingOrders.length > 0 && (
                        <div className="py-1">
                          <p className="px-2 py-1 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider font-mono">
                            Assembly Orders
                          </p>
                          {matchingOrders.map((o) => (
                            <div
                              key={o.id}
                              onClick={() => {
                                setSearchResultsOpen(false)
                                setSearchQuery('')
                                navigate(`/orders/${o.id}`)
                              }}
                              className="px-2 py-1.5 hover:bg-neutral-100 rounded text-xs cursor-pointer flex items-center justify-between"
                            >
                              <div>
                                <span className="font-bold text-black font-mono mr-2">
                                  {o.order_id}
                                </span>
                                <span className="text-neutral-800">{o.bike_model}</span>
                              </div>
                              <span className="text-[10px] bg-neutral-200 px-1.5 py-0.5 rounded text-neutral-800 font-mono uppercase font-semibold">
                                {o.stage.replace('_', ' ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {matchingDefects.length > 0 && (
                        <div className="py-1">
                          <p className="px-2 py-1 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider font-mono">
                            Defects & Quality Control
                          </p>
                          {matchingDefects.map((d) => (
                            <div
                              key={d.id}
                              onClick={() => {
                                setSearchResultsOpen(false)
                                setSearchQuery('')
                                navigate(`/defects?defect=${encodeURIComponent(d.id)}`)
                              }}
                              className="px-2 py-1.5 hover:bg-neutral-100 rounded text-xs cursor-pointer flex items-center justify-between"
                            >
                              <div>
                                <span className="font-bold text-black mr-2 font-mono">
                                  {d.title}
                                </span>
                                <span className="text-neutral-500 text-[11px] capitalize font-mono">
                                  ({d.component})
                                </span>
                              </div>
                              <span className="text-[10px] uppercase font-bold text-black bg-neutral-200 px-1.5 py-0.5 rounded font-mono">
                                {d.severity}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Header items */}
          <div className="flex items-center gap-5">
            <span className="text-xs font-mono font-medium text-neutral-600 tracking-wide uppercase">
              {todayFormatted}
            </span>

            {/* Notification Popover */}
            <Popover open={desktopAlertsOpen} onOpenChange={setDesktopAlertsOpen}>
              <PopoverTrigger asChild>
                <button
                  aria-label="Pending alerts and notifications"
                  className="relative p-2 text-neutral-600 hover:text-black rounded-lg hover:bg-neutral-100 transition focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <Bell className="w-5 h-5" />
                  {openDefects.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 bg-black text-white rounded-full text-[10px] font-mono font-bold flex items-center justify-center ring-2 ring-white">
                      {openDefects.length}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-84 p-0 shadow-xl border-neutral-300 bg-white"
                align="end"
              >
                <div className="p-3.5 bg-neutral-100 border-b border-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-black" />
                    <span className="text-xs font-semibold text-neutral-900 font-mono uppercase">
                      Quality Alerts
                    </span>
                  </div>
                  <span className="text-[11px] bg-black text-white px-2 py-0.5 rounded-full font-mono font-bold">
                    {openDefects.length} Active Defects
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 p-2">
                  {openDefects.length === 0 ? (
                    <div className="p-4 text-center">
                      <p className="text-xs font-mono font-medium text-neutral-800">
                        ✓ All shop-floor defect logs resolved
                      </p>
                    </div>
                  ) : (
                    openDefects.slice(0, 6).map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setDesktopAlertsOpen(false)
                          navigate(`/defects?defect=${encodeURIComponent(item.id)}`)
                        }}
                        className="p-2.5 text-xs hover:bg-neutral-100 rounded cursor-pointer transition flex items-center justify-between group"
                      >
                        <div>
                          <p className="font-semibold text-neutral-900 group-hover:text-black">
                            {item.title}
                          </p>
                          <p className="text-neutral-500 text-[11px] capitalize font-mono">
                            Component: {item.component} • Severity: {item.severity}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-black transition" />
                      </div>
                    ))
                  )}
                </div>
                {openDefects.length > 0 && (
                  <div className="p-2 bg-neutral-100 border-t border-neutral-200">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDesktopAlertsOpen(false)
                        navigate('/defects')
                      }}
                      className="w-full text-xs text-black font-mono font-bold hover:bg-neutral-200"
                    >
                      View All in Defects & QC →
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {/* User status capsule & Role Selector */}
            <div className="flex items-center gap-3 pl-3 border-l border-neutral-200">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-neutral-100 transition text-left">
                    <Avatar className="w-8 h-8 rounded-full border border-neutral-300">
                      <AvatarImage src={user?.avatar} />
                      <AvatarFallback className="bg-black text-white text-xs font-bold">
                        {user?.name?.slice(0, 2).toUpperCase() || 'OP'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-neutral-900 leading-tight">
                        {user?.name || 'Operator'}
                      </span>
                      <span className="text-[10px] text-neutral-700 font-mono font-bold uppercase tracking-wider leading-tight flex items-center gap-1">
                        <UserCheck className="w-3 h-3" />
                        {user?.role === 'supervisor'
                          ? 'Supervisor'
                          : user?.role === 'team_lead'
                            ? 'Team Lead'
                            : 'Worker (View Only)'}
                      </span>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="text-xs">Django Role Switcher</DropdownMenuLabel>
                  <p className="px-2 pb-1.5 text-[11px] text-gray-500">
                    Switch role to test Team Lead/Supervisor edit rights vs Worker view-only
                  </p>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setRoleOverride && setRoleOverride('supervisor')}
                    className="text-xs cursor-pointer font-medium"
                  >
                    👑 Supervisor (Full Edit & Admin)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setRoleOverride && setRoleOverride('team_lead')}
                    className="text-xs cursor-pointer font-medium"
                  >
                    🛠️ Team Lead (Full Edit)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setRoleOverride && setRoleOverride('worker')}
                    className="text-xs cursor-pointer font-medium"
                  >
                    👷 Worker (Read-Only)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => navigate('/presentation')}
                    className="text-xs cursor-pointer font-medium"
                  >
                    📽️ Presentation Deck (Pitch)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/settings')}
                    className="text-xs cursor-pointer font-medium"
                  >
                    ⚙️ Settings & System Admin
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-300">
          <Outlet />
        </main>
      </div>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-black text-white border-t border-neutral-800 shadow-xl px-2 py-1 flex items-center justify-around">
        {mobileBottomTabs.map((item) => {
          const Icon = item.icon
          const isActive =
            item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-3 rounded text-[10px] font-mono uppercase font-medium transition ${
                isActive ? 'text-white font-bold' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-white' : 'text-neutral-400'}`} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
