import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Play,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  Info,
  Calendar,
  Layers,
  Bike,
  Wrench,
  Clock,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  Trash2,
  ExternalLink,
  ChevronRight,
  Filter,
  BarChart3,
  Flame,
  ArrowRight,
  Loader2,
  Box,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/hooks/use-toast'
import {
  productionSimulationService,
  DEFAULT_SIMULATION_PARAMS,
  type DailySimulationStats,
} from '@/services/simulation'
import type { AssemblyOrder, DefectRecord, SimulationRunRecord } from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function ProductionSimulationPage() {
  const navigate = useNavigate()
  const { user, isSupervisor, isTeamLead, isLeadOrAbove } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [progressPct, setProgressPct] = useState(0)
  const [progressStatus, setProgressStatus] = useState('')

  const [hasData, setHasData] = useState(false)
  const [orderCount, setOrderCount] = useState(0)
  const [defectCount, setDefectCount] = useState(0)
  const [latestRun, setLatestRun] = useState<SimulationRunRecord | null>(null)

  const [simulatedOrders, setSimulatedOrders] = useState<AssemblyOrder[]>([])
  const [simulatedDefects, setSimulatedDefects] = useState<DefectRecord[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'defects' | 'daily'>(
    'overview',
  )

  const [clearDialogOpen, setClearDialogOpen] = useState(false)

  // Load existing simulation state
  const loadSimulationState = async () => {
    setLoading(true)
    try {
      const status = await productionSimulationService.getSimulationStatus()
      setHasData(status.hasData)
      setOrderCount(status.orderCount)
      setDefectCount(status.defectCount)
      setLatestRun(status.latestRun)

      if (status.hasData) {
        const [orders, defects] = await Promise.all([
          productionSimulationService.getSimulatedOrders(),
          productionSimulationService.getSimulatedDefects(),
        ])
        setSimulatedOrders(orders)
        setSimulatedDefects(defects)
      } else {
        setSimulatedOrders([])
        setSimulatedDefects([])
      }
    } catch (err) {
      console.error('Error loading simulation status:', err)
      toast({
        title: 'Error loading simulation data',
        description: 'Failed to inspect existing simulation records.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSimulationState()
  }, [])

  // Run 30-day simulation
  const handleRunSimulation = async () => {
    if (!isLeadOrAbove) {
      toast({
        title: 'Permission Denied',
        description: 'Only Supervisors and Team Leads can execute production simulations.',
        variant: 'destructive',
      })
      return
    }

    setRunning(true)
    setProgressPct(0)
    setProgressStatus('Starting production pipeline simulation...')

    try {
      const result = await productionSimulationService.runSimulation((pct, text) => {
        setProgressPct(pct)
        setProgressStatus(text)
      })

      toast({
        title: 'Simulation Complete!',
        description: `Generated ${result.ordersCreated.length} assembly orders and ${result.defectsCreated.length} defects across 30 days.`,
      })

      await loadSimulationState()
      setActiveTab('overview')
    } catch (err) {
      console.error('Simulation error:', err)
      toast({
        title: 'Simulation Failed',
        description: 'An unexpected error occurred during data generation.',
        variant: 'destructive',
      })
    } finally {
      setRunning(false)
    }
  }

  // Clear simulated data
  const handleClearSimulationData = async () => {
    if (!isLeadOrAbove) {
      toast({
        title: 'Permission Denied',
        description: 'Only Supervisors and Team Leads can clear simulated records.',
        variant: 'destructive',
      })
      return
    }

    setClearing(true)
    setClearDialogOpen(false)

    try {
      const { deletedOrders, deletedDefects, deletedScraps, deletedPhotos } =
        await productionSimulationService.clearSimulationData((msg) => {
          setProgressStatus(msg)
        })

      const details = [
        `${deletedOrders} simulated orders`,
        `${deletedDefects} defects`,
        deletedScraps ? `${deletedScraps} scrap records` : null,
        deletedPhotos ? `${deletedPhotos} photos` : null,
      ]
        .filter(Boolean)
        .join(', ')

      toast({
        title: 'Simulation Data Cleared',
        description: `Successfully wiped ${details}.`,
      })

      await loadSimulationState()
    } catch (err) {
      console.error('Error clearing simulation data:', err)
      toast({
        title: 'Clear Failed',
        description: 'Could not remove simulated records.',
        variant: 'destructive',
      })
    } finally {
      setClearing(false)
    }
  }

  // Summary Metrics
  const totalUnits =
    latestRun?.total_units || simulatedOrders.reduce((sum, o) => sum + (o.quantity || 1), 0)
  const standardUnits =
    latestRun?.standard_units ||
    simulatedOrders
      .filter((o) => !o.bike_model.toLowerCase().includes('loader'))
      .reduce((sum, o) => sum + (o.quantity || 1), 0)
  const loaderUnits =
    latestRun?.loader_units ||
    simulatedOrders
      .filter((o) => o.bike_model.toLowerCase().includes('loader'))
      .reduce((sum, o) => sum + (o.quantity || 1), 0)
  const totalDefectsCount = latestRun?.total_defects || simulatedDefects.length
  const totalReworkHours =
    latestRun?.total_rework_hours || Number((simulatedDefects.length * 1.1).toFixed(1))
  const totalCostSek =
    latestRun?.total_cost_sek ||
    Math.round(
      simulatedDefects.reduce((sum, d) => sum + (d.scrap_cost_sek || 0), 0) +
        totalReworkHours * DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
    )
  const avgCostPerBike = totalUnits > 0 ? (totalCostSek / totalUnits).toFixed(1) : '0'

  // Severity Distribution of Defects
  const severityBreakdown = {
    low: simulatedDefects.filter((d) => d.severity === 'low').length,
    medium: simulatedDefects.filter((d) => d.severity === 'medium').length,
    high: simulatedDefects.filter((d) => d.severity === 'high').length,
    critical: simulatedDefects.filter((d) => d.severity === 'critical').length,
  }

  // Component breakdown
  const componentBreakdown: Record<string, number> = {}
  simulatedDefects.forEach((d) => {
    componentBreakdown[d.component] = (componentBreakdown[d.component] || 0) + 1
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-neutral-100 text-neutral-800 border border-neutral-300 mb-1 uppercase">
            <Sparkles className="w-3.5 h-3.5 text-black" />
            Factory Digital Twin
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-mono">
            Production Simulation
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5 font-mono">
            Simulate 30 consecutive calendar days of shop-floor assembly, dual assembly lines,
            defect labor costs, and scrap impact.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 font-mono">
          {hasData && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setClearDialogOpen(true)}
              disabled={running || clearing || !isLeadOrAbove}
              className="text-xs text-black border-neutral-300 hover:bg-neutral-100 h-9 font-mono font-bold"
            >
              {clearing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Clearing...
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Clear Simulation Data
                </>
              )}
            </Button>
          )}

          <Button
            size="sm"
            onClick={handleRunSimulation}
            disabled={running || clearing || !isLeadOrAbove}
            className="bg-black hover:bg-neutral-800 text-white text-xs h-9 font-mono font-bold shadow-xs"
          >
            {running ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Simulating...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 mr-1.5 fill-white" />
                Run 30-Day Simulation
              </>
            )}
          </Button>
        </div>
      </div>

      {/* RBAC notice if worker */}
      {!isLeadOrAbove && (
        <div className="p-3 bg-neutral-100 border border-neutral-300 rounded-xl flex items-center gap-2.5 text-xs text-neutral-800 font-mono">
          <AlertTriangle className="w-4 h-4 text-black shrink-0" />
          <span>
            You are logged in with the <strong>Worker</strong> role (read-only). To trigger or clear
            simulations, switch to <strong>Supervisor</strong> or <strong>Team Lead</strong> using
            the top-right profile menu.
          </span>
        </div>
      )}

      {/* Live impact warning */}
      <div className="p-3.5 bg-neutral-100 border border-neutral-300 rounded-xl flex items-start gap-3 text-xs text-neutral-900 font-mono">
        <Info className="w-4 h-4 text-black shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold">Simulated data appears throughout the app until cleared</p>
          <p className="text-neutral-700 leading-relaxed">
            All generated orders and defects are stamped with{' '}
            <code className="bg-neutral-200 text-black px-1 py-0.5 rounded text-[11px] font-mono">
              is_simulation: true
            </code>
            . They seamlessly populate the <strong>Dashboard</strong>,{' '}
            <strong>Assembly Orders</strong>, <strong>Defects & QC</strong>, and{' '}
            <strong>Reports</strong> pages so you can test realistic factory volume. Use "Clear
            Simulation Data" whenever you want to restore original records.
          </p>
        </div>
      </div>

      {/* Progress Bar during simulation */}
      {running && (
        <Card className="border-neutral-300 bg-neutral-100 shadow-xs animate-in fade-in font-mono">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-900 font-mono">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                {progressStatus || 'Running simulation...'}
              </span>
              <span>{progressPct}%</span>
            </div>
            <Progress value={progressPct} className="h-2 bg-neutral-200 [&>div]:bg-black" />
          </CardContent>
        </Card>
      )}

      {/* Simulation Parameter Specifications Card */}
      <Card className="border-gray-200 shadow-xs bg-white">
        <CardHeader className="pb-3 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-black" />
                Line A vs Line B — Dual Assembly Line Capacity Comparison
              </CardTitle>
              <CardDescription className="text-xs text-neutral-500 font-mono">
                Balanced load tracking between standard commuter bikes vs reinforced cargo loaders
              </CardDescription>
            </div>
            <Badge className="bg-neutral-100 text-neutral-900 border-neutral-300 font-mono font-bold">
              Dual-Line Balanced
            </Badge>{' '}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Standard Line */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Standard Line (Light E-Bikes)
              </span>
              <p className="text-base font-bold text-gray-900">~60 bikes / day</p>
              <p className="text-gray-500 text-[11px] leading-tight">
                Ambassador, Tripper, Flexer models. Batch orders of 50–100 units.
              </p>
            </div>

            {/* Loader Line */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Loader Line (Cargo E-Bikes)
              </span>
              <p className="text-base font-bold text-gray-900">6–8 bikes / day</p>
              <p className="text-gray-500 text-[11px] leading-tight">
                Loader 401, 802, 806. Grouped into 12–16 unit batches (~every 2 days).
              </p>
            </div>

            {/* Defect Rate */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Defect Incidence & Severities
              </span>
              <p className="text-base font-bold text-gray-900">4% of units</p>
              <p className="text-gray-500 text-[11px] leading-tight">
                55% low (0.5h), 25% med (1.0h), 15% high (2.0h), 5% crit (4.0h).
              </p>
            </div>

            {/* Labor Hourly Rate */}
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Labor & Scrap Rate
              </span>
              <p className="text-base font-bold text-gray-900">172.6 SEK / hour</p>
              <p className="text-gray-500 text-[11px] leading-tight">
                29,000 SEK / (21 days × 8h). Critical scrap has 10% chance of BOM write-off.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total bikes */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Total Produced
            </span>
            <div className="text-xl sm:text-2xl font-bold text-gray-900">{totalUnits}</div>
            <p className="text-[11px] text-gray-500">Across 30 days</p>
          </CardContent>
        </Card>

        {/* Standard vs Loader split */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Line Output
            </span>
            <div className="text-sm font-bold text-gray-900 flex items-center justify-between">
              <span>Std: {standardUnits}</span>
              <span className="text-neutral-900 font-bold">Ldr: {loaderUnits}</span>
            </div>
            <Progress
              value={totalUnits > 0 ? (standardUnits / totalUnits) * 100 : 90}
              className="h-1.5 bg-neutral-200 [&>div]:bg-black"
            />
            <p className="text-[10px] text-gray-400 pt-0.5">
              {totalUnits > 0 ? Math.round((standardUnits / totalUnits) * 100) : 90}% Standard line
            </p>
          </CardContent>
        </Card>

        {/* Defect count */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Total Defects
            </span>
            <div className="text-xl sm:text-2xl font-bold text-black font-mono">
              {totalDefectsCount}
            </div>
            <p className="text-[11px] text-gray-500">
              {totalUnits > 0 ? ((totalDefectsCount / totalUnits) * 100).toFixed(1) : '4.0'}% avg
              defect rate
            </p>
          </CardContent>
        </Card>

        {/* Rework hours */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Rework Labor
            </span>
            <div className="text-xl sm:text-2xl font-bold text-gray-900 font-mono">
              {totalReworkHours}h
            </div>
            <p className="text-[11px] text-gray-500">
              {totalDefectsCount > 0 ? (totalReworkHours / totalDefectsCount).toFixed(1) : '1.1'}h
              per defect
            </p>
          </CardContent>
        </Card>

        {/* Total Cost SEK */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Total Defect Cost
            </span>
            <div className="text-xl sm:text-2xl font-bold text-black font-mono">
              {totalCostSek.toLocaleString()} SEK
            </div>
            <p className="text-[11px] text-gray-500">Labor + scrap losses</p>
          </CardContent>
        </Card>

        {/* Avg cost per bike */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardContent className="p-4 space-y-1">
            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Cost / Bike
            </span>
            <div className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono">
              {avgCostPerBike} SEK
            </div>
            <p className="text-[11px] text-gray-500">Warranty reserve / unit</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section: Overview, Orders List, Defects List, Daily Breakdown */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="bg-gray-100 p-1 border border-gray-200">
          <TabsTrigger value="overview" className="text-xs">
            Analytics & Charts
          </TabsTrigger>
          <TabsTrigger value="orders" className="text-xs">
            Simulated Orders ({simulatedOrders.length})
          </TabsTrigger>
          <TabsTrigger value="defects" className="text-xs">
            Simulated Defects ({simulatedDefects.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Analytics & Charts */}
        <TabsContent value="overview" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Chart: Defect Severity Distribution */}
            <Card className="border-gray-200 shadow-xs bg-white">
              <CardHeader className="pb-3 border-b border-gray-100">
                <CardTitle className="text-sm font-bold text-gray-900">
                  Defects by Severity & Labor Impact
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Labor hours and Swedish salary cost allocation
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-neutral-900">Low Severity (0.5h rework)</span>
                    <span className="text-neutral-600 font-medium">
                      {severityBreakdown.low} defects •{' '}
                      {Math.round(
                        severityBreakdown.low * 0.5 * DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
                      ).toLocaleString()}{' '}
                      SEK
                    </span>
                  </div>
                  <Progress
                    value={
                      totalDefectsCount > 0 ? (severityBreakdown.low / totalDefectsCount) * 100 : 55
                    }
                    className="h-2 bg-neutral-200 [&>div]:bg-black"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-neutral-800">
                      Medium Severity (1.0h rework)
                    </span>
                    <span className="text-neutral-600 font-medium">
                      {severityBreakdown.medium} defects •{' '}
                      {Math.round(
                        severityBreakdown.medium * 1.0 * DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
                      ).toLocaleString()}{' '}
                      SEK
                    </span>
                  </div>
                  <Progress
                    value={
                      totalDefectsCount > 0
                        ? (severityBreakdown.medium / totalDefectsCount) * 100
                        : 25
                    }
                    className="h-2 bg-neutral-200 [&>div]:bg-neutral-700"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-neutral-800">
                      High Severity (2.0h rework)
                    </span>
                    <span className="text-neutral-600 font-medium">
                      {severityBreakdown.high} defects •{' '}
                      {Math.round(
                        severityBreakdown.high * 2.0 * DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
                      ).toLocaleString()}{' '}
                      SEK
                    </span>
                  </div>
                  <Progress
                    value={
                      totalDefectsCount > 0
                        ? (severityBreakdown.high / totalDefectsCount) * 100
                        : 15
                    }
                    className="h-2 bg-neutral-200 [&>div]:bg-neutral-800"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-black">
                      Critical (4.0h rework + Scrap Risk)
                    </span>
                    <span className="text-neutral-600 font-medium">
                      {severityBreakdown.critical} defects •{' '}
                      {Math.round(
                        severityBreakdown.critical *
                          4.0 *
                          DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
                      ).toLocaleString()}{' '}
                      SEK
                    </span>
                  </div>
                  <Progress
                    value={
                      totalDefectsCount > 0
                        ? (severityBreakdown.critical / totalDefectsCount) * 100
                        : 5
                    }
                    className="h-2 bg-neutral-200 [&>div]:bg-black"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Chart: Component Vulnerability */}
            <Card className="border-gray-200 shadow-xs bg-white">
              <CardHeader className="pb-3 border-b border-gray-100">
                <CardTitle className="text-sm font-bold text-gray-900">
                  Defects by Component Category
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Sub-assembly failure frequency in the 30-day run
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-3">
                {Object.keys(componentBreakdown).length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center">
                    No defects recorded yet. Click "Run 30-Day Simulation" above.
                  </p>
                ) : (
                  Object.entries(componentBreakdown)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5)
                    .map(([component, count]) => {
                      const pct =
                        totalDefectsCount > 0 ? Math.round((count / totalDefectsCount) * 100) : 0
                      return (
                        <div key={component} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="capitalize font-medium text-gray-700">
                              {component}
                            </span>
                            <span className="text-gray-500">
                              <strong className="text-gray-900">{count}</strong> ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-black rounded-full"
                              style={{ width: `${Math.max(pct, 5)}%` }}
                            />
                          </div>
                        </div>
                      )
                    })
                )}
              </CardContent>
            </Card>
          </div>

          {/* Dual Assembly Line Comparison */}
          <Card className="border-gray-200 shadow-xs bg-white">
            <CardHeader className="pb-3 border-b border-gray-100">
              <CardTitle className="text-sm font-bold text-gray-900">
                Assembly Line Production Profile (Standard vs Loader)
              </CardTitle>
              <CardDescription className="text-xs text-gray-500">
                Comparison of unit volume, order batching cadence, and defect distribution
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Standard Line Profile */}
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between font-mono">
                    <div className="flex items-center gap-2">
                      <Bike className="w-5 h-5 text-black" />
                      <h3 className="font-bold text-sm text-neutral-900">Standard Line</h3>
                    </div>
                    <Badge className="bg-neutral-100 text-neutral-900 border-neutral-300 text-xs font-mono font-bold">
                      High Volume
                    </Badge>
                  </div>
                  <ul className="text-xs text-gray-600 space-y-1.5 list-disc list-inside">
                    <li>
                      <strong>Target:</strong> 60 bikes/day (Produced ~{standardUnits} units)
                    </li>
                    <li>
                      <strong>Batch size:</strong> 50–100 bikes per assembly order (1 order/day)
                    </li>
                    <li>
                      <strong>Models:</strong> Ambassador (3 & 4), Tripper 4, Flexer 3
                    </li>
                    <li>
                      <strong>Line mechanics:</strong> Balanced assembly track with high takt time
                    </li>
                  </ul>
                </div>

                {/* Loader Line Profile */}
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Box className="w-5 h-5 text-black" />
                      <h3 className="font-bold text-sm text-neutral-900">Loader Line</h3>
                    </div>
                    <Badge className="bg-neutral-200 text-neutral-900 border-neutral-400 text-xs font-mono font-bold">
                      Heavy Commercial
                    </Badge>
                  </div>
                  <ul className="text-xs text-gray-600 space-y-1.5 list-disc list-inside">
                    <li>
                      <strong>Target:</strong> 6–8 bikes/day (Produced ~{loaderUnits} units)
                    </li>
                    <li>
                      <strong>Batch size:</strong> 12–16 bikes accumulated over ~2 working days
                    </li>
                    <li>
                      <strong>Models:</strong> Loader 401 v.2, Loader 802, Loader 806
                    </li>
                    <li>
                      <strong>Line mechanics:</strong> Multi-wheel calibration, cargo plywood box
                      mounting
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Orders List */}
        <TabsContent value="orders" className="space-y-4 pt-4">
          <Card className="border-gray-200 shadow-xs bg-white">
            <CardHeader className="pb-3 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-gray-900">
                    Generated Assembly Orders ({simulatedOrders.length})
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500">
                    Click any order to open its full production view in OrderDetail
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/orders')}
                  className="text-xs h-8 text-black border-neutral-300 hover:bg-neutral-100 font-mono font-bold"
                >
                  View in Main Orders Page →
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500 border-b border-gray-200">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Order ID</th>
                      <th className="py-2.5 px-4 font-semibold">Bike Model</th>
                      <th className="py-2.5 px-4 font-semibold">Line</th>
                      <th className="py-2.5 px-4 font-semibold">Quantity</th>
                      <th className="py-2.5 px-4 font-semibold">Stage</th>
                      <th className="py-2.5 px-4 font-semibold">Status</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {simulatedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-xs text-gray-500">
                          No simulated orders exist yet. Click "Run 30-Day Simulation".
                        </td>
                      </tr>
                    ) : (
                      simulatedOrders.map((o) => {
                        const isLoader = o.bike_model.toLowerCase().includes('loader')
                        const stageCfg = STAGE_CONFIG[o.stage]

                        return (
                          <tr
                            key={o.id}
                            className="hover:bg-neutral-100 cursor-pointer transition font-mono"
                            onClick={() => navigate(`/orders/${o.id}`)}
                          >
                            <td className="py-3 px-4 font-bold text-black font-mono">
                              {o.order_id}
                            </td>
                            <td className="py-3 px-4 font-medium text-neutral-900">
                              {o.bike_model}
                            </td>
                            <td className="py-3 px-4">
                              <Badge
                                className={
                                  isLoader
                                    ? 'bg-neutral-200 text-neutral-900 border-neutral-400 text-[10px] font-mono'
                                    : 'bg-black text-white border-black text-[10px] font-mono'
                                }
                              >
                                {isLoader ? 'Loader' : 'Standard'}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 font-bold text-gray-800">
                              {o.quantity} units
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${stageCfg?.bgLight || 'bg-gray-100 text-gray-700'}`}
                              >
                                {stageCfg?.label || o.stage}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-[11px] capitalize font-medium text-gray-700">
                                {o.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <ChevronRight className="w-4 h-4 text-gray-400 inline" />
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Defects List */}
        <TabsContent value="defects" className="space-y-4 pt-4">
          <Card className="border-gray-200 shadow-xs bg-white">
            <CardHeader className="pb-3 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-gray-900">
                    Simulated Defect Audit Log ({simulatedDefects.length})
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500">
                    Defects linked to simulated assembly orders with calculated rework and scrap
                    costs
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/defects')}
                  className="text-xs h-8 text-black border-neutral-300 hover:bg-neutral-100 font-mono font-bold"
                >
                  View in Defects & QC →
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 font-mono">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-neutral-100 text-[11px] uppercase tracking-wider text-neutral-600 border-b border-neutral-300">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Title</th>
                      <th className="py-2.5 px-4 font-bold">Component</th>
                      <th className="py-2.5 px-4 font-bold">Severity</th>
                      <th className="py-2.5 px-4 font-bold">Status</th>
                      <th className="py-2.5 px-4 font-bold">Rework Cost</th>
                      <th className="py-2.5 px-4 font-bold">Scrap Cost</th>
                      <th className="py-2.5 px-4 font-bold">Inspector</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {simulatedDefects.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-xs text-neutral-500 font-mono"
                        >
                          No simulated defects found.
                        </td>
                      </tr>
                    ) : (
                      simulatedDefects.map((d) => {
                        const reworkHours =
                          DEFAULT_SIMULATION_PARAMS.rework_hours_by_severity[d.severity]
                        const laborCost = Math.round(
                          reworkHours * DEFAULT_SIMULATION_PARAMS.hourly_rate_sek,
                        )

                        return (
                          <tr key={d.id} className="hover:bg-neutral-50 transition">
                            <td className="py-3 px-4 font-medium text-neutral-900 max-w-xs truncate">
                              {d.title}
                            </td>
                            <td className="py-3 px-4 uppercase text-[10px] font-bold text-neutral-600">
                              {d.component}
                            </td>
                            <td className="py-3 px-4">
                              <Badge
                                className={
                                  d.severity === 'critical'
                                    ? 'bg-black text-white border-black font-mono font-bold'
                                    : d.severity === 'high'
                                      ? 'bg-neutral-400 text-black border-neutral-600 font-mono font-bold'
                                      : d.severity === 'medium'
                                        ? 'bg-neutral-200 text-neutral-900 border-neutral-400 font-mono font-bold'
                                        : 'bg-neutral-100 text-neutral-800 border-neutral-300 font-mono font-medium'
                                }
                              >
                                {d.severity} ({reworkHours}h)
                              </Badge>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full font-mono ${
                                  d.status === 'scrapped'
                                    ? 'bg-black text-white'
                                    : d.status === 'resolved'
                                      ? 'bg-neutral-800 text-white'
                                      : 'bg-neutral-200 text-neutral-900'
                                }`}
                              >
                                {d.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-semibold text-gray-800">
                              {laborCost} SEK
                            </td>
                            <td className="py-3 px-4 font-semibold text-black font-mono">
                              {d.scrap_cost_sek ? `${d.scrap_cost_sek.toLocaleString()} SEK` : '—'}
                            </td>
                            <td className="py-3 px-4 text-gray-500 text-[11px]">
                              {d.reported_by || 'QC Inspector'}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog to Clear Data */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-black font-mono font-bold">
              <AlertTriangle className="w-5 h-5 text-black" />
              Clear Simulated Data?
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-600 pt-2 space-y-2 font-mono">
              <p>
                This will safely delete all simulated assembly orders, simulated defects, and run
                analytics marked with{' '}
                <code className="bg-neutral-200 text-black px-1 py-0.5 rounded font-mono">
                  is_simulation: true
                </code>
                .
              </p>
              <p className="font-semibold text-black">
                Your original models, stock parts, workstations, and non-simulated orders will
                remain 100% untouched.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setClearDialogOpen(false)}
              className="text-xs border-neutral-300 font-mono"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearSimulationData}
              className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Yes, Clear Simulation Records
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
