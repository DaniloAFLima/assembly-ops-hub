import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  User,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Boxes,
  ClipboardList,
  RotateCw,
  LayoutGrid,
} from 'lucide-react'
import { useRealtime } from '@/hooks/use-realtime'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  workstationsService,
  assemblyOrdersService,
  inventoryPartsService,
  defectsService,
} from '@/services/assembly'
import type {
  Workstation,
  StationStatus,
  StationType,
  AssemblyOrder,
  InventoryPart,
  DefectRecord,
} from '@/types/assembly'
import { STAGE_CONFIG } from '@/types/assembly'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { FactoryFloorMap } from '@/components/FactoryFloorMap'
import { StationMonitoringPanel } from '@/components/StationMonitoringPanel'

type ViewMode = 'map' | 'cards'

export default function Workstations() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const isMobile = useIsMobile()

  const [workstations, setWorkstations] = useState<Workstation[]>([])
  const [orders, setOrders] = useState<AssemblyOrder[]>([])
  const [parts, setParts] = useState<InventoryPart[]>([])
  const [defects, setDefects] = useState<DefectRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Modo de exibição: Mapa (padrão) vs Cards
  const [viewMode, setViewMode] = useState<ViewMode>('map')

  // Estação selecionada no mapa / painel
  const [selectedStation, setSelectedStation] = useState<Workstation | null>(null)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  // Add station modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [newStationName, setNewStationName] = useState('')
  const [newStationType, setNewStationType] = useState<StationType>('frame_assembly')
  const [newOperator, setNewOperator] = useState('')
  const [newStatus, setNewStatus] = useState<StationStatus>('operational')
  const [newCapacity, setNewCapacity] = useState(50)

  // Station Detail Modal legado (usado no modo Cards)
  const [cardDetailModalOpen, setCardDetailModalOpen] = useState(false)
  const [cardActiveStation, setCardActiveStation] = useState<Workstation | null>(null)

  const loadData = async () => {
    try {
      const [ws, ord, prt, df] = await Promise.all([
        workstationsService.getAll(),
        assemblyOrdersService.getAll(),
        inventoryPartsService.getAll(),
        defectsService.getAll().catch(() => [] as DefectRecord[]),
      ])
      setWorkstations(ws)
      setOrders(ord)
      setParts(prt)
      setDefects(df)
    } catch (err) {
      console.error('Falha ao carregar postos de trabalho:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime<Workstation>('workstations', () => {
    loadData()
  })

  useRealtime<AssemblyOrder>('assembly_orders', () => {
    assemblyOrdersService.getAll().then(setOrders)
  })

  useRealtime<DefectRecord>('defects', () => {
    defectsService
      .getAll()
      .then(setDefects)
      .catch(() => {})
  })

  const handleCreateStation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStationName.trim()) return

    try {
      const created = await workstationsService.create({
        name: newStationName.trim(),
        station_type: newStationType,
        operator_name: newOperator.trim() || undefined,
        status: newStatus,
        capacity_percentage: Number(newCapacity),
      })
      toast({
        title: 'Estação criada com sucesso',
        description: `${newStationName} foi registrada no pavilhão de montagem.`,
      })
      setAddModalOpen(false)
      setNewStationName('')
      setNewOperator('')
      setSelectedStation(created)
      loadData()
    } catch (_err) {
      toast({
        title: 'Erro',
        description: 'Falha ao criar estação de trabalho. Verifique se o nome é único.',
        variant: 'destructive',
      })
    }
  }

  const handleSelectStationOnMap = (station: Workstation) => {
    setSelectedStation(station)
    if (isMobile) {
      setMobileDrawerOpen(true)
    }
  }

  const getStatusBadge = (status: StationStatus) => {
    switch (status) {
      case 'operational':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-black border border-black px-2 py-0.5 rounded-full font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Operacional
          </span>
        )
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-neutral-200 border border-neutral-400 px-2 py-0.5 rounded-full font-mono">
            <AlertTriangle className="w-3 h-3 text-neutral-700" />
            Manutenção
          </span>
        )
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-600 bg-neutral-100 border border-neutral-300 px-2 py-0.5 rounded-full font-mono">
            <XCircle className="w-3 h-3 text-neutral-500" />
            Offline
          </span>
        )
    }
  }

  const openCardStationDetail = (station: Workstation) => {
    setCardActiveStation(station)
    setSelectedStation(station)
    setCardDetailModalOpen(true)
  }

  // Ordens para o modal de cards
  const modalStationOrders = cardActiveStation
    ? orders.filter(
        (o) =>
          o.assigned_workstation?.toLowerCase().includes(cardActiveStation.name.toLowerCase()) ||
          o.stage === cardActiveStation.station_type,
      )
    : []

  const modalStationParts = cardActiveStation
    ? parts.filter(
        (p) =>
          p.station_location?.toLowerCase().includes(cardActiveStation.name.toLowerCase()) ||
          (cardActiveStation.station_type === 'frame_assembly' && p.category === 'frame') ||
          (cardActiveStation.station_type === 'electrical_wiring' &&
            (p.category === 'battery' || p.category === 'motor' || p.category === 'electronics')),
      )
    : []

  // Métricas rápidas da fábrica
  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'delivered',
  ).length

  const avgCapacity =
    workstations.length > 0
      ? Math.round(
          workstations.reduce((acc, curr) => acc + (curr.capacity_percentage || 0), 0) /
            workstations.length,
        )
      : 0

  return (
    <div className="space-y-6">
      {/* Header com Título, Métricas Rápidas, Toggle de Visualização e Botão Adicionar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Estações de Trabalho
            </h1>
            <Badge variant="secondary" className="font-mono text-xs">
              {workstations.length} postos ativos
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Planta esquemática do pavilhão de montagem, balanceamento de linhas Standard e Loader, e
            monitoramento em tempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Toggle Factory Gear View vs Card View */}
          <div className="inline-flex items-center rounded-lg border border-neutral-300 bg-neutral-100 p-1 shadow-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'map'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Factory Gear View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'cards'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Card View</span>
            </button>
          </div>

          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-black hover:bg-neutral-800 text-white font-mono font-bold text-sm shadow-xs"
          >
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Estação
          </Button>
        </div>
      </div>

      {/* Cards de Métricas Consolidadas da Fábrica */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 font-mono">
        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Estações Operacionais
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">
              {workstations.filter((w) => w.status === 'operational').length} /{' '}
              {workstations.length}
            </span>
            <span className="text-xs text-neutral-600 font-medium">100% ativas</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Ordens em Produção
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-black font-mono">{activeOrdersCount}</span>
            <span className="text-xs text-neutral-500">em esteira</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Utilização Média
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">{avgCapacity}%</span>
            <span className="text-xs text-neutral-600 font-medium">Capacidade total</span>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-300 bg-white p-3.5 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
            Linhas Integradas
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-neutral-900 font-mono">2</span>
            <span className="text-xs text-neutral-600 font-medium">Standard + Loader</span>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal de acordo com o viewMode */}
      {viewMode === 'map' ? (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Mapa esquemático interativo da fábrica: ocupa 100% da largura quando nenhuma estação selecionada */}
            <div className="flex-1 w-full min-w-0">
              <FactoryFloorMap
                workstations={workstations}
                orders={orders}
                selectedStationId={selectedStation?.id || null}
                onSelectStation={handleSelectStationOnMap}
              />
            </div>

            {/* Painel lateral de monitoramento (desktop) - renderizado apenas quando uma estação está selecionada */}
            {selectedStation && (
              <div className="hidden lg:block shrink-0">
                <StationMonitoringPanel
                  station={selectedStation}
                  orders={orders}
                  parts={parts}
                  defects={defects}
                  onClose={() => setSelectedStation(null)}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Vista alternativa em Cards clássicos */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workstations.map((ws) => {
            const typeConfig = STAGE_CONFIG[ws.station_type]
            const assignedCount = orders.filter(
              (o) =>
                (o.assigned_workstation?.toLowerCase().includes(ws.name.toLowerCase()) ||
                  o.stage === ws.station_type) &&
                o.status !== 'completed' &&
                o.status !== 'delivered',
            ).length

            return (
              <Card
                key={ws.id}
                onClick={() => openCardStationDetail(ws)}
                className="border-neutral-300 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all cursor-pointer flex flex-col justify-between group bg-white font-mono"
              >
                <CardHeader className="pb-3 border-b border-neutral-200">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-bold text-neutral-900 group-hover:text-black transition font-sans">
                        {ws.name}
                      </CardTitle>
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border mt-1.5 ${
                          typeConfig?.bgLight ||
                          'bg-neutral-100 text-neutral-800 border-neutral-300'
                        }`}
                      >
                        {typeConfig?.label || ws.station_type}
                      </span>
                    </div>
                    <div>{getStatusBadge(ws.status)}</div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Operador */}
                    <div className="flex items-center gap-2 text-xs text-neutral-600">
                      <User className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>
                        Operador:{' '}
                        <strong className="text-neutral-900 font-sans">
                          {ws.operator_name || 'Não alocado'}
                        </strong>
                      </span>
                    </div>

                    {/* Carga Ativa */}
                    <div className="flex items-center gap-2 text-xs text-neutral-600">
                      <ClipboardList className="w-4 h-4 text-neutral-400 shrink-0" />
                      <span>
                        Carga Ativa:{' '}
                        <strong className="text-black font-bold">{assignedCount} ordens</strong>
                      </span>
                    </div>

                    {/* Barra de Capacidade */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-neutral-500 font-medium">Capacidade Utilizada</span>
                        <span className="font-bold text-neutral-900">
                          {ws.capacity_percentage}%
                        </span>
                      </div>
                      <Progress value={ws.capacity_percentage} className="h-2 [&>div]:bg-black" />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-xs text-black font-bold group-hover:translate-x-0.5 transition-transform">
                    <span>Ver ordens atribuídas e peças</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal/Drawer de Monitoramento em Mobile */}
      <Dialog open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <DialogContent className="p-0 sm:max-w-lg border-none bg-transparent shadow-none max-h-[90vh]">
          {selectedStation && (
            <StationMonitoringPanel
              station={selectedStation}
              orders={orders}
              parts={parts}
              defects={defects}
              onClose={() => setMobileDrawerOpen(false)}
              isMobileModal={true}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Legado de Detalhes da Estação (Modo Cards) */}
      <Dialog open={cardDetailModalOpen} onOpenChange={setCardDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {cardActiveStation && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between pr-4">
                  <DialogTitle className="text-lg font-bold text-gray-900">
                    {cardActiveStation.name}
                  </DialogTitle>
                  {getStatusBadge(cardActiveStation.status)}
                </div>
                <DialogDescription className="text-xs text-gray-500">
                  Operador Líder:{' '}
                  <strong>{cardActiveStation.operator_name || 'Não alocado'}</strong> • Utilização:{' '}
                  {cardActiveStation.capacity_percentage}%
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-3">
                {/* Ordens nesta estação */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 mb-2 flex items-center gap-1.5 font-mono">
                    <ClipboardList className="w-4 h-4 text-black" />
                    Ordens em Execução ou Fila ({modalStationOrders.length})
                  </h4>
                  {modalStationOrders.length === 0 ? (
                    <div className="p-4 bg-neutral-100 rounded-lg text-center text-xs text-neutral-500 border border-neutral-300 font-mono">
                      Nenhuma ordem atribuída no momento a esta estação.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 border border-neutral-300 rounded-lg overflow-hidden font-mono">
                      {modalStationOrders.map((o) => (
                        <div
                          key={o.id}
                          onClick={() => {
                            setCardDetailModalOpen(false)
                            navigate(`/orders/${o.id}`)
                          }}
                          className="p-3 hover:bg-neutral-100 cursor-pointer flex items-center justify-between text-xs transition"
                        >
                          <div>
                            <span className="font-bold text-black mr-2">#{o.order_id}</span>
                            <span className="font-semibold text-neutral-900 font-sans">
                              {o.bike_model}
                            </span>
                            <span className="text-neutral-500 ml-2 font-mono">
                              ×{o.quantity} unid.
                            </span>
                          </div>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono">
                            {o.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Peças estocadas nesta estação */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800 mb-2 flex items-center gap-1.5 font-mono">
                    <Boxes className="w-4 h-4 text-black" />
                    Peças Alocadas / Estocadas nesta Estação ({modalStationParts.length})
                  </h4>
                  {modalStationParts.length === 0 ? (
                    <div className="p-4 bg-gray-50 rounded-lg text-center text-xs text-gray-500 border border-gray-200">
                      Nenhum componente registrado nesta localização.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                      {modalStationParts.map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 flex items-center justify-between text-xs bg-white"
                        >
                          <div>
                            <p className="font-semibold text-gray-800">{p.part_name}</p>
                            <p className="text-[11px] text-gray-400 font-mono">SKU: {p.sku}</p>
                          </div>
                          <div className="text-right">
                            <span
                              className={`font-bold font-mono ${
                                p.quantity <= p.min_threshold
                                  ? 'text-black underline'
                                  : 'text-neutral-800'
                              }`}
                            >
                              {p.quantity} {p.unit}
                            </span>
                            <p className="text-[10px] text-gray-400 font-mono">
                              Mín: {p.min_threshold}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCardDetailModalOpen(false)}
                  className="text-xs"
                >
                  Fechar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Adicionar Estação */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateStation}>
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-gray-900">
                Adicionar Estação de Trabalho
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500">
                Cadastrar um novo posto de produção no pavilhão de montagem
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="ws_name" className="text-xs font-semibold text-gray-700">
                  Nome da Estação *
                </Label>
                <Input
                  id="ws_name"
                  required
                  placeholder="Ex: Station 06 — Testes de Bateria"
                  value={newStationName}
                  onChange={(e) => setNewStationName(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">
                  Especialização do Posto *
                </Label>
                <Select
                  value={newStationType}
                  onValueChange={(v) => setNewStationType(v as StationType)}
                >
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="parts_receiving">1. Recepção de Peças</SelectItem>
                    <SelectItem value="frame_assembly">2. Montagem de Quadro</SelectItem>
                    <SelectItem value="electrical_wiring">3. Fiação Elétrica</SelectItem>
                    <SelectItem value="quality_control">4. Controle de Qualidade</SelectItem>
                    <SelectItem value="final_packaging">5. Embalagem Final</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ws_operator" className="text-xs font-semibold text-gray-700">
                  Operador Líder Atribuído
                </Label>
                <Input
                  id="ws_operator"
                  placeholder="Ex: Carlos Silva"
                  value={newOperator}
                  onChange={(e) => setNewOperator(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-gray-700">Status Operacional</Label>
                <Select value={newStatus} onValueChange={(v) => setNewStatus(v as StationStatus)}>
                  <SelectTrigger className="h-9 text-xs bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operational">Operacional</SelectItem>
                    <SelectItem value="maintenance">Manutenção</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label htmlFor="ws_cap" className="text-xs font-semibold text-gray-700">
                    Capacidade Inicial Utilizada (%)
                  </Label>
                  <span className="font-bold text-gray-800">{newCapacity}%</span>
                </div>
                <Input
                  id="ws_cap"
                  type="range"
                  min={0}
                  max={100}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                  className="h-6"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                className="text-xs bg-black hover:bg-neutral-800 text-white font-mono font-bold"
              >
                Cadastrar Estação
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
