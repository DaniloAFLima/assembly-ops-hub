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
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-black border border-black px-2.5 py-1 rounded-full font-mono">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            Operacional
          </span>
        )
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2.5 py-1 rounded-full font-mono">
            <AlertTriangle className="w-3.5 h-3.5 text-neutral-700" />
            Manutenção
          </span>
        )
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 bg-neutral-100 border border-neutral-300 px-2.5 py-1 rounded-full font-mono">
            <XCircle className="w-3.5 h-3.5 text-neutral-500" />
            Offline
          </span>
        )
    }
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-black text-white border border-black">
            Crítico
          </span>
        )
      case 'high':
        return (
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-neutral-300 text-black border border-neutral-500">
            Alto
          </span>
        )
      case 'medium':
        return (
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-neutral-200 text-neutral-800 border border-neutral-400">
            Médio
          </span>
        )
      default:
        return (
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-neutral-100 text-neutral-700 border border-neutral-300">
            Baixo
          </span>
        )
    }
  }

  return (
    <div
      className={`flex flex-col bg-white border border-neutral-300 rounded-2xl shadow-xl overflow-hidden font-mono ${
        isMobileModal
          ? 'w-full max-h-[85vh]'
          : 'w-full lg:w-[420px] shrink-0 sticky top-20 h-fit max-h-[calc(100vh-100px)]'
      }`}
    >
      {/* Header do Painel */}
      <div className="p-4 sm:p-5 border-b border-neutral-200 bg-neutral-100 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                stageConfig?.bgLight || 'bg-neutral-200 text-neutral-900 border-neutral-300'
              }`}
            >
              {stageConfig?.label || station.station_type}
            </span>
            <span className="text-xs font-mono text-neutral-500">ID #{station.id.slice(0, 6)}</span>
          </div>
          <h2 className="text-lg font-bold text-neutral-900 tracking-tight font-sans">
            {station.name}
          </h2>
          <div className="pt-0.5">{getStatusBadge(station.status)}</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-8 w-8 p-0 text-neutral-500 hover:text-black hover:bg-neutral-200 rounded-full"
          aria-label="Fechar painel"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 overflow-y-auto max-h-[calc(100vh-230px)]">
        <div className="p-4 sm:p-5 space-y-6 text-sm text-neutral-800">
          {/* Card de Operador e Métricas Principais */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-neutral-300 bg-neutral-100 p-3">
              <span className="text-[11px] font-mono font-medium text-neutral-600 uppercase tracking-wider flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-black" />
                Operador Líder
              </span>
              <p className="mt-1 font-bold text-neutral-900 truncate font-sans">
                {station.operator_name || 'Não alocado'}
              </p>
              <span className="text-[10px] text-neutral-600 font-mono font-medium">
                Turno Matutino / A
              </span>
            </div>

            <div className="rounded-xl border border-neutral-300 bg-neutral-100 p-3">
              <span className="text-[11px] font-mono font-medium text-neutral-600 uppercase tracking-wider flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-black" />
                Carga Ativa
              </span>
              <p className="mt-1 font-bold text-neutral-900 font-mono">
                {activeOrders.length} {activeOrders.length === 1 ? 'ordem' : 'ordens'}
              </p>
              <span className="text-[10px] text-neutral-500 font-mono">
                {completedOrders.length} concluídas hoje
              </span>
            </div>
          </div>

          {/* Barra de Utilização de Capacidade */}
          <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-black" />
                Utilização da Capacidade
              </span>
              <span className="font-bold text-neutral-900 font-mono text-sm">
                {station.capacity_percentage}%
              </span>
            </div>
            <Progress value={station.capacity_percentage} className="h-2.5 [&>div]:bg-black" />
            <div className="flex justify-between text-[11px] text-neutral-500 pt-0.5 font-mono">
              <span>0% Ocioso</span>
              <span>Alvo: 75%</span>
              <span>100% Saturado</span>
            </div>
          </div>

          {/* Seção 1: Ordens Ativas Atribuídas */}
          <div className="space-y-2.5 font-mono">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-black" />
                Ordens em Execução / Fila ({activeOrders.length})
              </h3>
              <span className="text-[11px] text-neutral-500">Clique para abrir</span>
            </div>

            {activeOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-100 p-4 text-center text-xs text-neutral-500">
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
                      className="w-full text-left rounded-xl border border-neutral-300 bg-white hover:border-black hover:bg-neutral-50 p-3 transition shadow-xs group flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-black font-mono text-xs">
                            #{order.order_id}
                          </span>
                          {isLoader ? (
                            <span className="rounded-xs bg-black text-white px-1.5 py-0.2 text-[10px] font-mono font-semibold">
                              Linha Loader
                            </span>
                          ) : (
                            <span className="rounded-xs bg-neutral-200 text-black px-1.5 py-0.2 text-[10px] font-mono font-semibold">
                              Linha Standard
                            </span>
                          )}
                          <Badge
                            variant="outline"
                            className="text-[10px] uppercase font-mono font-bold py-0 border-neutral-400"
                          >
                            {order.priority}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-neutral-900 truncate font-sans">
                          {order.bike_model}
                        </p>
                        <p className="text-[11px] text-neutral-500 flex items-center gap-2 mt-0.5 font-mono">
                          <span>Qtd: {order.quantity} unid.</span>
                          <span>•</span>
                          <span>Fase: {order.stage}</span>
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 transition" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Seção 2: Defeitos Vinculados a esta Estação */}
          <div className="space-y-2.5 font-mono">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-black" />
                Defeitos e Apontamentos ({stationDefects.length})
              </h3>
              {stationDefects.length > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => navigate('/defects')}
                  className="h-auto p-0 text-[11px] text-black font-bold hover:underline"
                >
                  Ver Central &rarr;
                </Button>
              )}
            </div>

            {stationDefects.length === 0 ? (
              <div className="rounded-xl border border-neutral-300 bg-neutral-100 p-3 text-center text-xs text-neutral-800 flex items-center justify-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-black" />
                <span>Nenhum defeito aberto ou apontado para esta estação.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {stationDefects.slice(0, 4).map((defect) => (
                  <div
                    key={defect.id}
                    className="rounded-xl border border-neutral-300 bg-white p-3 text-xs shadow-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-neutral-900 line-clamp-1 font-sans">
                        {defect.title}
                      </span>
                      {getSeverityBadge(defect.severity)}
                    </div>
                    <p className="text-[11px] text-neutral-600 line-clamp-2">
                      {defect.description}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-1 border-t border-neutral-200">
                      <span>Componente: {defect.component}</span>
                      <span className="font-bold text-black">Status: {defect.status}</span>
                    </div>
                  </div>
                ))}
                {stationDefects.length > 4 && (
                  <p className="text-[11px] text-center text-neutral-500">
                    + {stationDefects.length - 4} outros defeitos registrados
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Seção 3: Peças & Componentes Alocados */}
          <div className="space-y-2.5 font-mono">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
              <Boxes className="h-4 w-4 text-black" />
              Estoque da Bancada / Componentes ({stationParts.length})
            </h3>

            {stationParts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-100 p-3 text-center text-xs text-neutral-500">
                Nenhum componente alocado diretamente a esta estação.
              </div>
            ) : (
              <div className="space-y-1.5">
                {stationParts.slice(0, 4).map((part) => (
                  <div
                    key={part.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-100 p-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-neutral-900 font-sans">{part.part_name}</p>
                      <p className="text-[10px] font-mono text-neutral-500">SKU: {part.sku}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-neutral-900">
                        {part.quantity} {part.unit}
                      </span>
                      <p className="text-[10px] text-neutral-500">Mín: {part.min_threshold}</p>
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
