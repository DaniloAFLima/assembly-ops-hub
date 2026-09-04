import React, { useState, useEffect, useRef } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  Cpu,
  Boxes,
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
  Leaf,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { inventoryPartsService, assemblyOrdersService } from '@/services/assembly'
import type { InventoryPart, AssemblyOrder } from '@/types/assembly'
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

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Assembly Orders', path: '/orders', icon: ClipboardList },
  { label: 'Bike Models & BOM', path: '/bike-models', icon: Bike },
  { label: 'Defects & QC', path: '/defects', icon: ShieldAlert },
  { label: 'Production Sim', path: '/simulation', icon: Sparkles },
  { label: 'Workstations', path: '/workstations', icon: Cpu },
  { label: 'Inventory', path: '/inventory', icon: Boxes },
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
  const [lowStockParts, setLowStockParts] = useState<InventoryPart[]>([])
  const [matchingOrders, setMatchingOrders] = useState<AssemblyOrder[]>([])
  const [matchingParts, setMatchingParts] = useState<InventoryPart[]>([])
  const [allOrders, setAllOrders] = useState<AssemblyOrder[]>([])
  const [allParts, setAllParts] = useState<InventoryPart[]>([])
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // Fetch low stock items and all searchable data
  const loadAlertsAndSearchData = async () => {
    try {
      const parts = await inventoryPartsService.getAll()
      setAllParts(parts)
      setLowStockParts(parts.filter((p) => p.quantity <= p.min_threshold))

      const orders = await assemblyOrdersService.getAll()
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

  // Real-time updates for low stock notifications and orders
  useRealtime<InventoryPart>('inventory_parts', () => {
    loadAlertsAndSearchData()
  })

  useRealtime<AssemblyOrder>('assembly_orders', () => {
    loadAlertsAndSearchData()
  })

  // Search logic across orders and parts
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) {
      setMatchingOrders([])
      setMatchingParts([])
      setSearchResultsOpen(false)
      return
    }

    const filteredOrders = allOrders.filter(
      (o) =>
        o.order_id.toLowerCase().includes(q) ||
        o.bike_model.toLowerCase().includes(q) ||
        (o.customer_name && o.customer_name.toLowerCase().includes(q)) ||
        (o.assigned_workstation && o.assigned_workstation.toLowerCase().includes(q)),
    )
    const filteredParts = allParts.filter(
      (p) =>
        p.part_name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.station_location && p.station_location.toLowerCase().includes(q)),
    )

    setMatchingOrders(filteredOrders.slice(0, 5))
    setMatchingParts(filteredParts.slice(0, 5))
    setSearchResultsOpen(true)
  }, [searchQuery, allOrders, allParts])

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
        {/* Brand Header (EcoRide leaf + Scandinavian wordmark) */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer overflow-hidden transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-[#16A34A] flex items-center justify-center shrink-0 shadow-md shadow-emerald-950 group-hover:bg-[#15803D] transition">
              <Leaf className="w-5 h-5 text-white fill-white" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-lg tracking-tight text-white leading-none">
                  EcoRide
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase mt-1">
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
          {navItems.map((item) => {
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
                      ? 'bg-[#16A34A]/20 text-emerald-400 border-l-4 border-[#16A34A] pl-2 font-semibold'
                      : 'text-gray-300 hover:text-white hover:bg-gray-800/70'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-emerald-400' : 'text-gray-400 group-hover:text-white'
                  }`}
                />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        {/* User Profile & Sign Out Footer */}
        <div className="p-3 border-t border-gray-800 bg-[#0B0F19]">
          <div
            className={`flex items-center gap-3 ${
              collapsed ? 'justify-center flex-col' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="w-8 h-8 rounded-full border border-gray-700 bg-gray-800">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-[#16A34A] text-white text-xs font-semibold">
                  {user?.name?.slice(0, 2).toUpperCase() || 'OP'}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">
                    {user?.name || 'Operator'}
                  </p>
                  <p className="text-[11px] text-emerald-400 font-semibold truncate capitalize">
                    {user?.role || 'Supervisor'}
                  </p>
                  <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                </div>
              )}
            </div>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="text-gray-400 hover:text-red-400 p-1.5 rounded-md hover:bg-gray-800 transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden sticky top-0 z-40 bg-[#111827] text-white px-4 py-3 flex items-center justify-between border-b border-gray-800 shadow-md">
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-8 h-8 rounded-lg bg-[#16A34A] flex items-center justify-center">
            <Leaf className="w-4 h-4 text-white fill-white" />
          </div>
          <span className="font-bold text-base tracking-tight text-white">EcoRide Assembly</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Notifications bell */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                aria-label="Notifications"
                className="relative p-2 text-gray-300 hover:text-white rounded-lg hover:bg-gray-800"
              >
                <Bell className="w-5 h-5" />
                {lowStockParts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-[#111827]" />
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 shadow-lg border-gray-200" align="end">
              <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-700">
                  Alerts & Notifications
                </span>
                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                  {lowStockParts.length} Low Stock
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 p-2">
                {lowStockParts.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    All parts inventory levels are optimal.
                  </p>
                ) : (
                  lowStockParts.map((part) => (
                    <div
                      key={part.id}
                      onClick={() => navigate('/inventory')}
                      className="p-2.5 text-xs hover:bg-gray-50 rounded cursor-pointer transition flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-gray-800">{part.part_name}</p>
                        <p className="text-gray-500 text-[11px]">
                          Stock: <span className="text-red-600 font-bold">{part.quantity}</span> /
                          Min: {part.min_threshold} {part.unit}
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
            className="p-2 text-gray-300 hover:text-white rounded-lg hover:bg-gray-800"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-[#111827] text-white flex flex-col h-full shadow-2xl z-10 animate-in slide-in-from-left duration-250">
            <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#16A34A] flex items-center justify-center">
                  <Leaf className="w-4 h-4 text-white fill-white" />
                </div>
                <span className="font-bold text-base text-white">EcoRide Assembly</span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-gray-400 hover:text-white rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 px-2 space-y-1">
              {navItems.map((item) => {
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
                        ? 'bg-[#16A34A]/20 text-emerald-400 border-l-4 border-[#16A34A] pl-2 font-semibold'
                        : 'text-gray-300 hover:text-white hover:bg-gray-800/70'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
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
                  className="text-red-400 hover:text-red-300 hover:bg-gray-800 text-xs"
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
                placeholder="Search orders, parts, stations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim()) setSearchResultsOpen(true)
                }}
                className="pl-9 pr-4 py-1.5 h-9 text-sm bg-gray-50 border-gray-200 focus-visible:ring-1 focus-visible:ring-[#16A34A] focus-visible:border-[#16A34A] rounded-lg"
              />
            </div>

            {/* Live Search dropdown overlay */}
            {searchResultsOpen && (
              <div className="absolute top-11 left-0 w-full bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-50 animate-in fade-in-up duration-150">
                <div className="p-2 divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {matchingOrders.length === 0 && matchingParts.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-500">
                      No matching orders or parts found for "{searchQuery}"
                    </div>
                  ) : (
                    <>
                      {matchingOrders.length > 0 && (
                        <div className="py-1">
                          <p className="px-2 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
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
                              className="px-2 py-1.5 hover:bg-emerald-50 rounded text-xs cursor-pointer flex items-center justify-between"
                            >
                              <div>
                                <span className="font-semibold text-emerald-700 mr-2">
                                  {o.order_id}
                                </span>
                                <span className="text-gray-700">{o.bike_model}</span>
                              </div>
                              <span className="text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 uppercase">
                                {o.stage.replace('_', ' ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {matchingParts.length > 0 && (
                        <div className="py-1">
                          <p className="px-2 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                            Parts Inventory
                          </p>
                          {matchingParts.map((p) => (
                            <div
                              key={p.id}
                              onClick={() => {
                                setSearchResultsOpen(false)
                                setSearchQuery('')
                                navigate('/inventory')
                              }}
                              className="px-2 py-1.5 hover:bg-emerald-50 rounded text-xs cursor-pointer flex items-center justify-between"
                            >
                              <div>
                                <span className="font-semibold text-gray-800 mr-2">
                                  {p.part_name}
                                </span>
                                <span className="text-gray-500 text-[11px]">({p.sku})</span>
                              </div>
                              <span
                                className={`text-[10px] font-bold ${
                                  p.quantity <= p.min_threshold ? 'text-red-600' : 'text-gray-600'
                                }`}
                              >
                                {p.quantity} {p.unit}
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
            <span className="text-xs font-medium text-gray-500 tracking-wide">
              {todayFormatted}
            </span>

            {/* Notification Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  aria-label="Pending alerts and notifications"
                  className="relative p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                >
                  <Bell className="w-5 h-5" />
                  {lowStockParts.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 bg-red-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center ring-2 ring-white animate-pulse">
                      {lowStockParts.length}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-84 p-0 shadow-xl border-gray-200" align="end">
                <div className="p-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-semibold text-gray-800">Inventory Alerts</span>
                  </div>
                  <span className="text-[11px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">
                    {lowStockParts.length} Low Stock
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 p-2">
                  {lowStockParts.length === 0 ? (
                    <div className="p-4 text-center">
                      <p className="text-xs font-medium text-emerald-600">
                        ✓ All stock levels are sufficient
                      </p>
                    </div>
                  ) : (
                    lowStockParts.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => navigate('/inventory')}
                        className="p-2.5 text-xs hover:bg-red-50/50 rounded cursor-pointer transition flex items-center justify-between group"
                      >
                        <div>
                          <p className="font-semibold text-gray-800 group-hover:text-red-700">
                            {item.part_name}
                          </p>
                          <p className="text-gray-500 text-[11px]">
                            SKU: {item.sku} • In stock:{' '}
                            <span className="text-red-600 font-bold">{item.quantity}</span> (min:{' '}
                            {item.min_threshold})
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-red-600 transition" />
                      </div>
                    ))
                  )}
                </div>
                {lowStockParts.length > 0 && (
                  <div className="p-2 bg-gray-50 border-t border-gray-100">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('/inventory')}
                      className="w-full text-xs text-[#16A34A] font-semibold hover:text-[#15803D]"
                    >
                      View All in Inventory →
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {/* User status capsule & Role Selector */}
            <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-gray-100 transition text-left">
                    <Avatar className="w-8 h-8 rounded-full border border-gray-200">
                      <AvatarImage src={user?.avatar} />
                      <AvatarFallback className="bg-emerald-600 text-white text-xs font-semibold">
                        {user?.name?.slice(0, 2).toUpperCase() || 'OP'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-gray-800 leading-tight">
                        {user?.name || 'Operator'}
                      </span>
                      <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider leading-tight flex items-center gap-1">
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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg px-2 py-1 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive =
            item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path)

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-2 rounded text-[10px] font-medium transition ${
                isActive ? 'text-[#16A34A] font-semibold' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-[#16A34A]' : 'text-gray-400'}`} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
