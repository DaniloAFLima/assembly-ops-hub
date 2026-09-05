import React from 'react'
import {
  Boxes,
  Wrench,
  Zap,
  CheckCircle2,
  PackageCheck,
  AlertTriangle,
  XCircle,
  Activity,
  Layers,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'
import type { Workstation, AssemblyOrder, StationType } from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Badge } from '@/components/ui/badge'

interface FactoryFloorMapProps {
  workstations: Workstation[]
  orders: AssemblyOrder[]
  selectedStationId: string | null
  onSelectStation: (station: Workstation) => void
}

interface StationLayoutConfig {
  type: StationType
  stationNumber: string
  defaultName: string
  icon: React.ComponentType<{ className?: string }>
  standardZoneLabel: string
  loaderZoneLabel: string
  descriptionPt: string
}

const STATION_FLOW: StationLayoutConfig[] = [
  {
    type: 'parts_receiving',
    stationNumber: '01',
    defaultName: 'Recepção de Peças',
    icon: Boxes,
    standardZoneLabel: 'Recebimento Geral / Kits',
    loaderZoneLabel: 'Chassis Pesado & Baterias Loader',
    descriptionPt: 'Desembalagem, inspeção de entrada e alocação de componentes',
  },
  {
    type: 'frame_assembly',
    stationNumber: '02',
    defaultName: 'Montagem de Quadro',
    icon: Wrench,
    standardZoneLabel: 'Giga Linha Standard (401/802/806)',
    loaderZoneLabel: 'Bancada Reforçada Cargo Loader',
    descriptionPt: 'Fixação mecânica, suspensão dianteira e alinhamento',
  },
  {
    type: 'electrical_wiring',
    stationNumber: '03',
    defaultName: 'Fiação Elétrica & Motor',
    icon: Zap,
    standardZoneLabel: 'Chicote Elétrico & Sensores PAS',
    loaderZoneLabel: 'Motor Central High-Torque & Bateria Dupla',
    descriptionPt: 'Instalação de motor, bateria, cablagem e displays',
  },
  {
    type: 'quality_control',
    stationNumber: '04',
    defaultName: 'Controle de Qualidade',
    icon: CheckCircle2,
    standardZoneLabel: 'Bancada de Teste Dinâmico Standard',
    loaderZoneLabel: 'Dinamômetro & Carga Heavy Cargo',
    descriptionPt: 'Teste elétrico de torque, alinhamento e calibração de freios',
  },
  {
    type: 'final_packaging',
    stationNumber: '05',
    defaultName: 'Embalagem Final & Expedição',
    icon: PackageCheck,
    standardZoneLabel: 'Encaixotamento Eco Standard',
    loaderZoneLabel: 'Paletização Estruturada Cargo',
    descriptionPt: 'Checklist final, manual, proteções e selo de expedição',
  },
]

export const FactoryFloorMap: React.FC<FactoryFloorMapProps> = ({
  workstations,
  orders,
  selectedStationId,
  onSelectStation,
}) => {
  // Helpers para encontrar e calcular dados da estação
  const findStation = (type: StationType) => {
    return workstations.find((ws) => ws.station_type === type)
  }

  const getStationOrders = (ws?: Workstation, type?: StationType) => {
    if (!ws && !type) return []
    return orders.filter((o) => {
      if (o.status === 'completed' || o.status === 'delivered') return false
      if (ws?.name && o.assigned_workstation?.toLowerCase().includes(ws.name.toLowerCase())) {
        return true
      }
      if (type && o.stage === type) return true
      return false
    })
  }

  const getLineCount = (stationOrders: AssemblyOrder[], isLoader: boolean) => {
    return stationOrders.filter((o) => {
      const isLdr =
        o.bike_model.toLowerCase().includes('loader') ||
        o.order_id.toLowerCase().includes('loader') ||
        (o.notes && o.notes.toLowerCase().includes('loader'))
      return isLoader ? isLdr : !isLdr
    }).length
  }

  return (
    <div className="relative w-full rounded-2xl border border-gray-200 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-4 sm:p-6 text-slate-100 shadow-xl overflow-hidden">
      {/* Grid esquemático de fundo do piso fabril */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0), linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
          backgroundSize: '24px 24px, 48px 48px, 48px 48px',
        }}
      />

      {/* Faixas refletivas e sinalização de segurança perimetral */}
      <div className="relative z-10 flex flex-col gap-4">
        {/* Cabeçalho do Piso de Produção */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold uppercase tracking-wider text-slate-200">
                  Planta Baixa — Pavilhão Principal de Montagem
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-500/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  EcoRide Factory 4.0
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Fluxo linear serial sincronizado • Corredores operacionais com separação entre Linha
                Standard e Linha Loader (401/802/806)
              </p>
            </div>
          </div>

          {/* Legenda visual compacta */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">
              Status:
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
              Operacional
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Manutenção
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Offline
            </span>
            <div className="h-3 w-px bg-slate-700 mx-1 hidden sm:block" />
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Clique em uma estação para inspecionar
            </span>
          </div>
        </div>

        {/* Linhas de Produção paralelas indicadas */}
        <div className="grid grid-cols-1 gap-2 pt-1 text-[11px] font-semibold tracking-wider uppercase">
          <div className="flex items-center justify-between rounded-md bg-blue-950/40 border border-blue-800/30 px-3 py-1.5 text-blue-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm bg-blue-400" />
              <span>Linha A — Produção Standard (Modelos 401, 802, 806)</span>
            </div>
            <span className="text-[10px] text-blue-400 font-mono">FLUXO CONTINUO &rarr;</span>
          </div>
        </div>

        {/* Área do Mapa: Grid de 5 estações com conectores de fluxo */}
        <div className="relative grid grid-cols-1 md:grid-cols-5 gap-3 lg:gap-4 my-2">
          {STATION_FLOW.map((cfg, index) => {
            const station = findStation(cfg.type)
            const activeOrders = getStationOrders(station, cfg.type)
            const standardOrdersCount = getLineCount(activeOrders, false)
            const loaderOrdersCount = getLineCount(activeOrders, true)
            const isSelected = station ? selectedStationId === station.id : false
            const isOperational = station ? station.status === 'operational' : true
            const isMaintenance = station ? station.status === 'maintenance' : false
            const isOffline = station ? station.status === 'offline' : false
            const capacity = station ? station.capacity_percentage : 0
            const hasOrders = activeOrders.length > 0

            const Icon = cfg.icon
            const stageColor = STAGE_CONFIG[cfg.type]?.color || '#3b82f6'

            return (
              <div key={cfg.type} className="relative flex flex-col">
                {/* Conector de fluxo para o próximo bloco (desktop) */}
                {index < STATION_FLOW.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:flex absolute -right-3 lg:-right-3.5 top-1/2 -translate-y-1/2 z-20 items-center justify-center pointer-events-none"
                  >
                    <div className="h-6 w-6 rounded-full bg-slate-800/90 border border-slate-600 text-slate-400 flex items-center justify-center shadow-md">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                )}

                {/* Card da Estação (Clicável) */}
                <button
                  type="button"
                  onClick={() => station && onSelectStation(station)}
                  disabled={!station}
                  className={`group relative text-left w-full rounded-xl border transition-all duration-200 p-3.5 sm:p-4 flex flex-col justify-between min-h-[290px] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isSelected
                      ? 'bg-slate-800/95 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.35)] ring-2 ring-emerald-400/50 -translate-y-1'
                      : hasOrders
                        ? 'bg-slate-800/60 hover:bg-slate-800/90 border-slate-700/80 hover:border-slate-500 hover:-translate-y-0.5 shadow-md'
                        : 'bg-slate-900/50 hover:bg-slate-800/60 border-slate-800/80 opacity-80 hover:opacity-100'
                  }`}
                >
                  {/* Luz indicadora de status e identificação no topo */}
                  <div className="w-full flex items-start justify-between gap-2 border-b border-slate-700/60 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400 px-1.5 py-0.5 rounded-sm bg-slate-900 border border-slate-700">
                        EST {cfg.stationNumber}
                      </span>
                      <div
                        className="flex h-7 w-7 items-center justify-center rounded-md border"
                        style={{
                          backgroundColor: `${stageColor}15`,
                          borderColor: `${stageColor}40`,
                          color: stageColor,
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>

                    {/* Indicador de Status com Pulse */}
                    <div>
                      {isOperational && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981] animate-pulse" />
                          Ativa
                        </span>
                      )}
                      {isMaintenance && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Manut.
                        </span>
                      )}
                      {isOffline && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                          <XCircle className="h-2.5 w-2.5" />
                          Offline
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Nome da Estação */}
                  <div className="my-2.5 space-y-1">
                    <h3 className="font-bold text-sm text-slate-100 group-hover:text-emerald-300 transition-colors line-clamp-1">
                      {station?.name || cfg.defaultName}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-tight">
                      {cfg.descriptionPt}
                    </p>
                  </div>

                  {/* Detalhes de Linhas Standard vs Loader nesta estação */}
                  <div className="my-2 space-y-1.5 rounded-lg bg-slate-900/70 p-2 border border-slate-800 text-[11px]">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="flex items-center gap-1.5 text-slate-400 text-[10px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                        Linha Standard:
                      </span>
                      <span className="font-mono font-bold text-slate-200">
                        {standardOrdersCount} ord.
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="flex items-center gap-1.5 text-amber-400/90 text-[10px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        Linha Loader:
                      </span>
                      <span className="font-mono font-bold text-amber-300">
                        {loaderOrdersCount} ord.
                      </span>
                    </div>
                  </div>

                  {/* Métricas: Ordens Ativas + Barra de Capacidade */}
                  <div className="w-full space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Ordens Ativas:</span>
                      <span
                        className={`font-mono font-bold ${
                          hasOrders ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {activeOrders.length} {activeOrders.length === 1 ? 'ordem' : 'ordens'}
                      </span>
                    </div>

                    {/* Barra de progresso / capacidade */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Capacidade Utilizada</span>
                        <span className="font-mono font-semibold text-slate-200">{capacity}%</span>
                      </div>
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full transition-all duration-300 ${
                            capacity > 85
                              ? 'bg-rose-500'
                              : capacity > 65
                                ? 'bg-amber-400'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(capacity, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Operador atribuído */}
                    <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                      <span className="truncate">
                        Op: {station?.operator_name || 'Não alocado'}
                      </span>
                      <span className="text-emerald-400 text-[10px] font-semibold group-hover:translate-x-0.5 transition-transform flex items-center">
                        Ver &rarr;
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            )
          })}
        </div>

        {/* Linha Loader paralela no rodapé esquemático */}
        <div className="grid grid-cols-1 gap-2 text-[11px] font-semibold tracking-wider uppercase">
          <div className="flex items-center justify-between rounded-md bg-amber-950/40 border border-amber-800/30 px-3 py-1.5 text-amber-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-sm bg-amber-400" />
              <span>Linha B — Cargas Especiais Loader (Modelos 401 Cargo / 802 / 806)</span>
            </div>
            <span className="text-[10px] text-amber-400 font-mono">BANCADAS REFORÇADAS &rarr;</span>
          </div>
        </div>

        {/* Corredores de circulação e esteiras de transporte esquemáticas */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-950/70 border border-slate-800 px-3.5 py-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 font-mono text-[11px] text-slate-300">
              <span className="h-1.5 w-3 bg-slate-600 rounded-xs" />
              <span>Corredor Central de AGV / Empilhadeiras: Livre</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              Gargalo Atual: <strong className="text-slate-200 ml-1">Nenhum identificado</strong>
            </span>
            <span className="text-slate-500 hidden sm:inline">
              Layout conforme Lean Manufacturing & Six Sigma EcoRide
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
