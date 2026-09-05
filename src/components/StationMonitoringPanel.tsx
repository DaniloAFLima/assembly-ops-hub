import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X,
  User,
  ClipboardList,
  AlertTriangle,
  Boxes,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Activity,
  ShieldAlert,
  Clock,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import type {
  Workstation,
  AssemblyOrder,
  InventoryPart,
  DefectRecord,
  StationStatus,
} from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'

interface StationMonitoringPanelProps {
  station: Workstation | null
  orders: AssemblyOrder[]
  parts: InventoryPart[]
  defects: DefectRecord[]
  onClose: () => void
  isMobileModal?: boolean
}

export const StationMonitoringPanel: React.FC<StationMonitoringPanelProps> = ({
  station,
  orders,
  parts,
  defects,
  onClose,
  isMobileModal = false,
}) => {
  const navigate = useNavigate()

  if (!station) return null

  const stageConfig = STAGE_CONFIG[station.station_type]

  // Ordens ativas vinculadas a esta estação
  const activeOrders = orders.filter((o) => {
    const isAssigned =
      o.assigned_workstation?.toLowerCase().includes(station.name.toLowerCase()) ||
      o.stage === station.station_type
    return isAssigned && o.status !== 'completed' && o.status !== 'delivered'
  })

  // Ordens concluídas recentemente nesta estação (histórico)
  const completedOrders = orders.filter((o) => {
    const isAssigned =
      o.assigned_workstation?.toLowerCase().includes(station.name.toLowerCase()) ||
      o.stage === station.station_type
    return isAssigned && (o.status === 'completed' || o.status === 'delivered')
  })

  // Peças alocadas a esta estação
  const stationParts = parts.filter(
    (p) =>
      p.station_location?.toLowerCase().includes(station.name.toLowerCase()) ||
      (station.station_type === 'frame_assembly' && p.category === 'frame') ||
      (station.station_type === 'electrical_wiring' &&
        (p.category === 'battery' || p.category === 'motor' || p.category === 'electronics')),
  )

  // Defeitos vinculados a esta estação:
  // 1) defeitos de ordens ativas/atribuídas a esta estação OU
  // 2) defeitos reportados/atribuídos ao operador ou com menção à estação
  const stationOrderIds = new Set(
    orders
      .filter(
        (o) =>
          o.assigned_workstation?.toLowerCase().includes(station.name.toLowerCase()) ||
          o.stage === station.station_type,
      )
      .map((o) => o.id),
  )

  const stationDefects = defects.filter((d) => {
    if (d.order && stationOrderIds.has(d.order)) return true
    if (d.reported_by && d.reported_by.toLowerCase().includes(station.name.toLowerCase()))
      return true
    if (station.operator_name) {
      if (d.reported_by?.toLowerCase().includes(station.operator_name.toLowerCase())) return true
      if (d.assigned_to?.toLowerCase().includes(station.operator_name.toLowerCase())) return true
    }
    return false
  })

  const getStatusBadge = (status: StationStatus) => {
    switch (status) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Operacional
          </span>
        )
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Manutenção
          </span>
        )
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Offline
          </span>
        )
    }
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-rose-100 text-rose-800 border border-rose-200">
            Crítico
          </span>
        )
      case 'high':
        return (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-orange-100 text-orange-800 border border-orange-200">
            Alto
          </span>
        )
      case 'medium':
        return (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-amber-100 text-amber-800 border border-amber-200">
            Médio
          </span>
        )
      default:
        return (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-200">
            Baixo
          </span>
        )
    }
  }

  return (
    <div
      className={`flex flex-col bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden ${
        isMobileModal
          ? 'w-full max-h-[85vh]'
          : 'w-full lg:w-[420px] shrink-0 sticky top-20 h-fit max-h-[calc(100vh-100px)]'
      }`}
    >
      {/* Header do Painel */}
      <div className="p-4 sm:p-5 border-b border-gray-100 bg-slate-50/70 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                stageConfig?.bgLight || 'bg-gray-100 text-gray-700'
              }`}
            >
              {stageConfig?.label || station.station_type}
            </span>
            <span className="text-xs font-mono text-gray-400">ID #{station.id.slice(0, 6)}</span>
          </div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">{station.name}</h2>
          <div className="pt-0.5">{getStatusBadge(station.status)}</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-8 w-8 p-0 text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 rounded-full"
          aria-label="Fechar painel"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 overflow-y-auto max-h-[calc(100vh-230px)]">
        <div className="p-4 sm:p-5 space-y-6 text-sm text-gray-700">
          {/* Card de Operador e Métricas Principais */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-gray-400" />
                Operador Líder
              </span>
              <p className="mt-1 font-bold text-gray-900 truncate">
                {station.operator_name || 'Não alocado'}
              </p>
              <span className="text-[10px] text-emerald-700 font-medium">Turno Matutino / A</span>
            </div>

            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-gray-400" />
                Carga Ativa
              </span>
              <p className="mt-1 font-bold text-gray-900 font-mono">
                {activeOrders.length} {activeOrders.length === 1 ? 'ordem' : 'ordens'}
              </p>
              <span className="text-[10px] text-gray-500">
                {completedOrders.length} concluídas hoje
              </span>
            </div>
          </div>

          {/* Barra de Utilização de Capacidade */}
          <div className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-700 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                Utilização da Capacidade
              </span>
              <span className="font-bold text-gray-900 font-mono text-sm">
                {station.capacity_percentage}%
              </span>
            </div>
            <Progress
              value={station.capacity_percentage}
              className={`h-2.5 ${
                station.capacity_percentage > 80
                  ? '[&>div]:bg-red-500'
                  : station.capacity_percentage > 50
                    ? '[&>div]:bg-amber-500'
                    : '[&>div]:bg-[#16A34A]'
              }`}
            />
            <div className="flex justify-between text-[11px] text-gray-400 pt-0.5">
              <span>0% Ocioso</span>
              <span>Alvo: 75%</span>
              <span>100% Saturado</span>
            </div>
          </div>

          {/* Seção 1: Ordens Ativas Atribuídas */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-emerald-600" />
                Ordens em Execução / Fila ({activeOrders.length})
              </h3>
              <span className="text-[11px] text-gray-400">Clique para abrir</span>
            </div>

            {activeOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-4 text-center text-xs text-gray-500">
                Nenhuma ordem ativa na fila desta estação.
              </div>
            ) : (
              <div className="space-y-2">
                {activeOrders.map((order) => {
                  const isLoader =
                    order.bike_model.toLowerCase().includes('loader') ||
                    order.order_id.toLowerCase().includes('loader')

                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="w-full text-left rounded-xl border border-gray-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/30 p-3 transition shadow-xs group flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-emerald-700 font-mono text-xs">
                            #{order.order_id}
                          </span>
                          {isLoader ? (
                            <span className="rounded-xs bg-amber-100 text-amber-800 px-1.5 py-0.2 text-[10px] font-semibold">
                              Linha Loader
                            </span>
                          ) : (
                            <span className="rounded-xs bg-blue-100 text-blue-800 px-1.5 py-0.2 text-[10px] font-semibold">
                              Linha Standard
                            </span>
                          )}
                          <Badge variant="outline" className="text-[10px] uppercase font-bold py-0">
                            {order.priority}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-gray-900 truncate">
                          {order.bike_model}
                        </p>
                        <p className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                          <span>Qtd: {order.quantity} unid.</span>
                          <span>•</span>
                          <span>Fase: {order.stage}</span>
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Seção 2: Defeitos Vinculados a esta Estação */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Defeitos e Apontamentos ({stationDefects.length})
              </h3>
              {stationDefects.length > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => navigate('/defects')}
                  className="h-auto p-0 text-[11px] text-rose-600 hover:text-rose-700"
                >
                  Ver Central &rarr;
                </Button>
              )}
            </div>

            {stationDefects.length === 0 ? (
              <div className="rounded-xl border border-gray-100 bg-emerald-50/40 p-3 text-center text-xs text-emerald-800 flex items-center justify-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Nenhum defeito aberto ou apontado para esta estação.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {stationDefects.slice(0, 4).map((defect) => (
                  <div
                    key={defect.id}
                    className="rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-gray-900 line-clamp-1">
                        {defect.title}
                      </span>
                      {getSeverityBadge(defect.severity)}
                    </div>
                    <p className="text-[11px] text-gray-600 line-clamp-2">{defect.description}</p>
                    <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1 border-t border-gray-50">
                      <span>Componente: {defect.component}</span>
                      <span
                        className={`font-semibold ${
                          defect.status === 'resolved' ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        Status: {defect.status}
                      </span>
                    </div>
                  </div>
                ))}
                {stationDefects.length > 4 && (
                  <p className="text-[11px] text-center text-gray-500">
                    + {stationDefects.length - 4} outros defeitos registrados
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Seção 3: Peças & Componentes Alocados */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
              <Boxes className="h-4 w-4 text-purple-600" />
              Estoque da Bancada / Componentes ({stationParts.length})
            </h3>

            {stationParts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-3 text-center text-xs text-gray-500">
                Nenhum componente alocado diretamente a esta estação.
              </div>
            ) : (
              <div className="space-y-1.5">
                {stationParts.slice(0, 4).map((part) => (
                  <div
                    key={part.id}
                    className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/60 p-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{part.part_name}</p>
                      <p className="text-[10px] font-mono text-gray-400">SKU: {part.sku}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-bold ${
                          part.quantity <= part.min_threshold ? 'text-rose-600' : 'text-gray-900'
                        }`}
                      >
                        {part.quantity} {part.unit}
                      </span>
                      <p className="text-[10px] text-gray-400">Mín: {part.min_threshold}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
