import React, { useState, useEffect } from 'react'
import {
  Download,
  Calendar,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  PieChart as PieIcon,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react'
import {
  assemblyOrdersService,
  inventoryPartsService,
  workstationsService,
  defectsService,
  bikeModelsService,
} from '@/services/assembly'
import type {
  AssemblyOrder,
  InventoryPart,
  Workstation,
  AssemblyStage,
  DefectRecord,
  BikeModel,
} from '@/types/assembly'
import { STAGE_CONFIG, STAGES_ORDERED } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'

export default function Reports() {
  const { toast } = useToast()
  const [dateRange, setDateRange] = useState('7d')
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [bikeModels, setBikeModels] = useState<BikeModel[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      assemblyOrdersService.getAll(),
      inventoryPartsService.getAll(),
      workstationsService.getAll(),
      defectsService.getAll(),
      bikeModelsService.getAll(),
    ]).then(([ords, prts, ws, defs, models]) => {
      setOrders(ords)
      setParts(prts)
      setWorkstations(ws)
      setDefects(defs)
      setBikeModels(models)
      setLoading(false)
    })
  }, [])

  // 1. Units produced over time data
  const productionDays = [
    { day: 'Mon', units: 4 },
    { day: 'Tue', units: 7 },
    { day: 'Wed', units: 5 },
    { day: 'Thu', units: 9 },
    { day: 'Fri', units: 12 },
    { day: 'Sat', units: 8 },
    { day: 'Sun', units: 3 },
  ]
  const maxDayUnits = Math.max(...productionDays.map((d) => d.units), 1)

  // 2. Production by stage
  const stageDistribution = STAGES_ORDERED.map((stageKey) => {
    const count = orders.filter((o) => o.stage === stageKey).length
    return {
      stageKey,
      label: STAGE_CONFIG[stageKey].label,
      color: STAGE_CONFIG[stageKey].color,
      count,
    }
  })
  const maxStageCount = Math.max(...stageDistribution.map((s) => s.count), 1)

  // 3. Parts consumption per week (Top Categories)
  const partCategories = [
    { name: 'Frames', consumed: 28, max: 40, color: '#10B981' },
    { name: 'Motors', consumed: 24, max: 40, color: '#3B82F6' },
    { name: 'Batteries', consumed: 22, max: 40, color: '#8B5CF6' },
    { name: 'Brakes', consumed: 34, max: 40, color: '#F59E0B' },
    { name: 'Wheels', consumed: 38, max: 40, color: '#06B6D4' },
    { name: 'Electronics', consumed: 19, max: 40, color: '#EC4899' },
  ]

  // 4. Station utilization
  const avgUtilization =
    workstations.length > 0
      ? Math.round(
          workstations.reduce((acc, curr) => acc + (curr.capacity_percentage || 0), 0) /
            workstations.length,
        )
      : 34

  // 5. Quality & Defect Metrics from Live defects collection
  const openDefects = defects.filter((d) => d.status === 'open' || d.status === 'in_review').length
  const totalScrapSek = defects.reduce((sum, d) => sum + (d.scrap_cost_sek || 0), 0)

  // Defect breakdown by component
  const defectByComponent: Record<string, number> = {}
  defects.forEach((d) => {
    defectByComponent[d.component] = (defectByComponent[d.component] || 0) + 1
  })

  const qualityTrend = [
    { label: 'Wk 31', defects: 4 },
    { label: 'Wk 32', defects: 6 },
    { label: 'Wk 33', defects: 3 },
    { label: 'Wk 34', defects: 2 },
    { label: 'Wk 35', defects: 1 },
    { label: 'Current', defects: openDefects },
  ]
  const maxDefects = Math.max(...qualityTrend.map((q) => q.defects), 1)

  // 6. Top Assembled Models
  const modelCounts: Record<string, number> = {}
  orders.forEach((o) => {
    modelCounts[o.bike_model] = (modelCounts[o.bike_model] || 0) + (o.quantity || 1)
  })
  const sortedModels = Object.entries(modelCounts)
    .map(([model, count]) => ({ model, count }))
    .sort((a, b) => b.count - a.count)
  const totalBikesInOrders = sortedModels.reduce((acc, curr) => acc + curr.count, 0) || 1

  const handleExportCSV = () => {
    // Generate complete production and quality CSV report
    const headers = [
      'Order ID',
      'Bike Model',
      'Quantity (Units)',
      'Status',
      'Stage',
      'Priority',
      'Workstation',
      'Created Date',
    ]
    const rows = orders.map((o) => [
      o.order_id,
      `"${o.bike_model}"`,
      o.quantity,
      o.status,
      o.stage.replace('_', ' '),
      o.priority,
      `"${o.assigned_workstation || ''}"`,
      new Date(o.created).toLocaleDateString(),
    ])

    const defectHeader = ['', '--- DEFECTS & SCRAP AUDIT LOG ---', '', '', '', '', '', '']
    const defectSubheaders = [
      'Defect ID',
      'Title',
      'Component',
      'Severity',
      'Status',
      'Scrap Cost (SEK)',
      'Reported By',
      'Date',
    ]
    const defectRows = defects.map((d) => [
      d.id.slice(-6),
      `"${d.title}"`,
      d.component,
      d.severity,
      d.status,
      `${d.scrap_cost_sek || 0} SEK`,
      `"${d.reported_by || ''}"`,
      new Date(d.created).toLocaleDateString(),
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
      defectHeader.join(','),
      defectSubheaders.join(','),
      ...defectRows.map((d) => d.join(',')),
    ].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `eco_bike_production_report_${dateRange}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: 'Report Exported Successfully',
      description: `CSV file prepared and downloaded for range: ${dateRange.toUpperCase()}.`,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Production Reports & Analytics
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time manufacturing throughput, yield metrics, and parts utilization
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-36 h-9 text-xs bg-white border-gray-200">
              <Calendar className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={handleExportCSV}
            className="text-xs h-9 border-neutral-400 text-black hover:bg-neutral-100 font-mono font-bold"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Report (CSV)
          </Button>
        </div>
      </div>

      {/* 2-Column Responsive Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono">
        {/* Chart 1: Units Produced Over Time (Line / Bar monochrome) */}
        <Card className="border-neutral-300 shadow-xs bg-white font-mono">
          <CardHeader className="pb-3 border-b border-neutral-200">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-neutral-900 font-mono">
                  Units Produced Over Time
                </CardTitle>
                <CardDescription className="text-xs text-neutral-500 font-mono">
                  Bikes fully assembled and QC-approved per day
                </CardDescription>
              </div>
              <Badge className="bg-black text-white border-black font-mono font-bold">
                +18% Yield
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 px-2 pt-6 pb-2 bg-neutral-100 rounded-xl border border-neutral-300">
              {productionDays.map((d) => {
                const heightPct = Math.max((d.units / maxDayUnits) * 100, 10)
                return (
                  <div
                    key={d.day}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                  >
                    <span className="text-xs font-bold text-black transition-transform group-hover:-translate-y-1">
                      {d.units}
                    </span>
                    <div
                      className="w-full max-w-[36px] bg-neutral-300 rounded-t-md overflow-hidden flex flex-col justify-end"
                      style={{ height: '75%' }}
                    >
                      <div
                        className="w-full bg-black rounded-t-md transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-neutral-600">{d.day}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Production by Stage (Horizontal bar chart) */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-gray-100">
            <CardTitle className="text-sm font-bold text-gray-900">
              Production by Assembly Stage
            </CardTitle>
            <CardDescription className="text-xs text-gray-500">
              Current active order workload per pipeline workstation
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            {stageDistribution.map((item) => {
              const widthPct = Math.max((item.count / maxStageCount) * 100, 8)
              return (
                <div key={item.stageKey} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700">{item.label}</span>
                    <span className="font-bold text-gray-900">{item.count} orders</span>
                  </div>
                  <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Chart 3: Parts Consumption (Weekly Top categories) */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-gray-100">
            <CardTitle className="text-sm font-bold text-gray-900">
              Parts Consumption (Weekly)
            </CardTitle>
            <CardDescription className="text-xs text-gray-500">
              High-throughput BOM components issued to workstations
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-3.5">
            {partCategories.map((cat) => {
              const pct = Math.round((cat.consumed / cat.max) * 100)
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700">{cat.name}</span>
                    <span className="text-gray-500">
                      <strong className="text-gray-900">{cat.consumed}</strong> / {cat.max} units (
                      {pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Chart 4: Station Utilization (Donut with center label + breakdown) */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-gray-100">
            <CardTitle className="text-sm font-bold text-gray-900">
              Station Capacity Utilization
            </CardTitle>
            <CardDescription className="text-xs text-gray-500">
              Floor efficiency ratio vs maximum nominal capacity
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Circular gauge */}
              <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-gray-100"
                    strokeWidth="3.8"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-black"
                    strokeDasharray={`${avgUtilization}, 100`}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-bold text-gray-900">{avgUtilization}%</span>
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                    Average
                  </span>
                </div>
              </div>

              {/* Station summary list */}
              <div className="flex-1 w-full space-y-2">
                {workstations.slice(0, 4).map((ws) => (
                  <div key={ws.id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 truncate max-w-[150px]">
                      {ws.name.split('—')[1] || ws.name}
                    </span>
                    <span className="font-semibold text-gray-900">{ws.capacity_percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Chart 5: Quality Issues Trend & Scrap Costs in Swedish Kr */}
        <Card className="border-gray-200 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-gray-900">
                  Quality Control Defects & Scrap Costs
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Recorded in Swedish Krona (Kr) based on scrap materials
                </CardDescription>
              </div>
              <Badge className="bg-neutral-100 text-black border-neutral-300 font-mono">
                {totalScrapSek.toLocaleString()} SEK Total Scrap
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="h-36 flex items-end justify-between gap-3 px-4 pt-4 pb-2 bg-neutral-100 rounded-xl border border-neutral-300">
              {qualityTrend.map((q) => {
                const heightPct = Math.max((q.defects / maxDefects) * 100, 8)
                return (
                  <div
                    key={q.label}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end font-mono"
                  >
                    <span className="text-[11px] font-bold text-black">{q.defects}</span>
                    <div
                      className="w-full max-w-[28px] bg-neutral-200 rounded-t-sm overflow-hidden flex flex-col justify-end"
                      style={{ height: '70%' }}
                    >
                      <div
                        className="w-full bg-black rounded-t-sm transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-neutral-600">{q.label}</span>
                  </div>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-neutral-200 font-mono">
              <div className="p-2 rounded bg-neutral-100 border border-neutral-300">
                <span className="text-neutral-500 text-[11px] block">Open / In-Review</span>
                <span className="font-bold text-neutral-900">{openDefects} Active issues</span>
              </div>
              <div className="p-2 rounded bg-neutral-100 border border-neutral-300">
                <span className="text-neutral-500 text-[11px] block">Financial Scrap Impact</span>
                <span className="font-bold text-black font-mono">
                  {totalScrapSek.toLocaleString()} SEK
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Chart 6: Top Assembled E-Bike Models */}
        <Card className="border-neutral-300 shadow-xs bg-white font-mono">
          <CardHeader className="pb-3 border-b border-neutral-200">
            <CardTitle className="text-sm font-bold text-neutral-900 font-mono">
              Most Assembled Bike Models
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 font-mono">
              Breakdown by volume in current production batch
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-3.5">
            {sortedModels.map((item) => {
              const pct = Math.round((item.count / totalBikesInOrders) * 100)
              return (
                <div key={item.model} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-900 font-sans">{item.model}</span>
                    <span className="text-neutral-500 font-mono">
                      <strong className="text-black">{item.count} units</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-black rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
