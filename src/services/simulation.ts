import pb from '@/lib/pocketbase/client'
import {
  assemblyOrdersService,
  defectsService,
  simulationRunsService,
  scrapRecordsService,
} from './assembly'
import type {
  AssemblyOrder,
  DefectRecord,
  SimulationParams,
  SimulationRunRecord,
  DefectSeverity,
  DefectType,
  DefectComponent,
  OrderStatus,
  AssemblyStage,
  OrderPriority,
} from '@/types/assembly'

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  days_count: 30,
  standard_avg_daily: 60,
  loader_min_daily: 6,
  loader_max_daily: 8,
  defect_rate_pct: 4,
  monthly_salary_sek: 29000,
  hourly_rate_sek: Number((29000 / (21 * 8)).toFixed(2)), // ~172.62 SEK/h
  working_hours_month: 21 * 8, // 168 hours
  rework_hours_by_severity: {
    low: 0.5,
    medium: 1.0,
    high: 2.0,
    critical: 4.0,
  },
  severity_distribution: {
    low: 0.55,
    medium: 0.25,
    high: 0.15,
    critical: 0.05,
  },
  critical_scrap_chance: 0.1,
}

const DEFECT_TITLES_BY_COMPONENT: Record<DefectComponent, string[]> = {
  frame: [
    'Frame alignment tolerance deviation on rear dropout',
    'Head tube bore burr affecting headset cup press',
    'Cable internal routing port friction rubbing',
    'Paint finish blemish on lower chainstay',
  ],
  motor: [
    'Torque sensor reading offset during calibration',
    'Mid-motor bottom bracket mounting bolt torque loose',
    'Motor phase connector waterproof seal pinched',
    'Unusual motor gearbox acoustic whine under spin test',
  ],
  battery: [
    'Key lock cylinder latch stiff and hard to release',
    'Battery rail terminal pin slight misalignment',
    'Discharge connector retaining latch loose',
    'State of charge indicator LED flicker',
  ],
  brakes: [
    'Hydraulic caliper pad clearance tight causing rotor rub',
    'Front brake disc slight axial runout (0.25mm)',
    'Brake hose banjo fitting slight weep under test pressure',
    'Brake lever reach adjustment screw stripped',
  ],
  transmission: [
    'Gates carbon belt tension slightly below 45 Hz spec',
    'Nexus internal gear hub index cable tension slack',
    'Derailleur hanger alignment out of vertical plane',
    'Chain link stiff after pin riveting',
  ],
  wheels: [
    'Spoke tension imbalance on drive side (+-15%)',
    'Tubeless valve core leak on rear rim',
    'Rim tape misaligned over spoke nipple hole',
    'Tire bead unseated along 50mm section',
  ],
  electronics: [
    'LCD display 5-pin Higo connector pin bent',
    'Speed sensor magnet clearance outside 4mm threshold',
    'Handlebar remote switch button intermittent response',
    'Front light wire crimp loose at fork bridge junction',
  ],
  other: [
    'Kickstand pivot bushing binding under spring load',
    'Rear cargo rack mounting bolt stripped thread',
    'Fender stays vibrating against tire profile',
    'Front cargo box marine plywood joint gap',
  ],
}

const QC_INSPECTORS = [
  'Sarah Chen (QC Inspector)',
  'Marcus Vance (Lead Tech)',
  'Elena Rostova (Station 04)',
  'Carlos Mendez (QC Tech)',
]

const ASSIGNED_WORKERS = [
  'Elena Rostova',
  'Carlos Mendez',
  'Marcus Vance',
  'Johan Lindgren',
  'Astrid Berg',
]

export interface DailySimulationStats {
  date: string
  dayIndex: number
  isWorkingDay: boolean
  standardUnits: number
  loaderUnits: number
  totalUnits: number
  standardOrdersCount: number
  loaderOrdersCount: number
  defectsCount: number
  reworkHours: number
  reworkCostSek: number
  scrapCostSek: number
  totalCostSek: number
}

export interface SimulationResult {
  run: SimulationRunRecord
  ordersCreated: AssemblyOrder[]
  defectsCreated: DefectRecord[]
  dailyStats: DailySimulationStats[]
}

/**
 * Helper to pick random item from array
 */
function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Helper for integer random range [min, max]
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/**
 * Format a Date object to PocketBase UTC date string "YYYY-MM-DD HH:mm:ss.000Z"
 */
function toPbDateString(d: Date): string {
  return d.toISOString()
}

export const productionSimulationService = {
  /**
   * Get all active simulated orders
   */
  async getSimulatedOrders(): Promise<AssemblyOrder[]> {
    return pb.collection('assembly_orders').getFullList<AssemblyOrder>({
      filter: 'is_simulation = true',
      sort: '-created',
    })
  },

  /**
   * Get all active simulated defects
   */
  async getSimulatedDefects(): Promise<DefectRecord[]> {
    return pb.collection('defects').getFullList<DefectRecord>({
      filter: 'is_simulation = true',
      sort: '-created',
      expand: 'order',
    })
  },

  /**
   * Check if simulated data currently exists
   */
  async getSimulationStatus(): Promise<{
    hasData: boolean
    orderCount: number
    defectCount: number
    latestRun: SimulationRunRecord | null
  }> {
    try {
      const [orderRes, defectRes, latestRun] = await Promise.all([
        pb.collection('assembly_orders').getList(1, 1, { filter: 'is_simulation = true' }),
        pb.collection('defects').getList(1, 1, { filter: 'is_simulation = true' }),
        simulationRunsService.getLatest(),
      ])

      return {
        hasData: orderRes.totalItems > 0,
        orderCount: orderRes.totalItems,
        defectCount: defectRes.totalItems,
        latestRun,
      }
    } catch (err) {
      console.error('Failed to get simulation status:', err)
      return {
        hasData: false,
        orderCount: 0,
        defectCount: 0,
        latestRun: null,
      }
    }
  },

  /**
   * Clear all simulation records (orders, defects, run histories)
   */
  async clearSimulationData(onProgress?: (msg: string) => void): Promise<{
    deletedOrders: number
    deletedDefects: number
    deletedScraps?: number
    deletedPhotos?: number
  }> {
    onProgress?.('Fetching simulated defect photos...')
    let deletedPhotos = 0
    try {
      // Find photos explicitly marked as simulation or linked to simulated defects
      const photos = await pb.collection('defect_photos').getFullList({
        filter: 'is_simulation = true || defect.is_simulation = true',
        fields: 'id',
      })
      onProgress?.(`Deleting ${photos.length} simulated defect photos...`)
      for (const p of photos) {
        try {
          await pb.collection('defect_photos').delete(p.id)
          deletedPhotos++
        } catch (err) {
          console.warn('Could not delete defect photo', p.id, err)
        }
      }
    } catch (err) {
      console.warn('Could not fetch simulated defect photos:', err)
    }

    onProgress?.('Fetching simulated scrap records...')
    let deletedScraps = 0
    try {
      const scraps = await pb.collection('scrap_records').getFullList({
        filter:
          'is_simulation = true || defect.is_simulation = true || assembly_order.is_simulation = true',
        fields: 'id',
      })
      onProgress?.(`Deleting ${scraps.length} simulated scrap records...`)
      for (const s of scraps) {
        try {
          await pb.collection('scrap_records').delete(s.id)
          deletedScraps++
        } catch (err) {
          console.warn('Could not delete scrap record', s.id, err)
        }
      }
    } catch (err) {
      console.warn('Could not fetch simulated scrap records:', err)
    }

    onProgress?.('Fetching simulated defects...')
    const defects = await pb.collection('defects').getFullList({
      filter: 'is_simulation = true',
      fields: 'id',
    })

    onProgress?.(`Deleting ${defects.length} simulated defects...`)
    let deletedDefects = 0
    for (const d of defects) {
      try {
        await pb.collection('defects').delete(d.id)
        deletedDefects++
      } catch (err) {
        console.warn('Could not delete defect', d.id, err)
      }
    }

    onProgress?.('Fetching simulated assembly orders...')
    const orders = await pb.collection('assembly_orders').getFullList({
      filter: 'is_simulation = true',
      fields: 'id',
    })

    onProgress?.(`Deleting ${orders.length} simulated orders...`)
    let deletedOrders = 0
    for (const o of orders) {
      try {
        await pb.collection('assembly_orders').delete(o.id)
        deletedOrders++
      } catch (err) {
        console.warn('Could not delete order', o.id, err)
      }
    }

    onProgress?.('Clearing simulation run logs...')
    await simulationRunsService.clearAllSimulationRuns()

    return { deletedOrders, deletedDefects, deletedScraps, deletedPhotos }
  },

  /**
   * Run the 30-day production simulation
   */
  async runSimulation(
    onProgress?: (progressPct: number, statusText: string) => void,
    customParams?: Partial<SimulationParams>,
  ): Promise<SimulationResult> {
    const params: SimulationParams = {
      ...DEFAULT_SIMULATION_PARAMS,
      ...customParams,
    }

    onProgress?.(5, 'Querying bike models & BOM costs from database...')

    // 1. Fetch available bike models
    const [allModels, allBom] = await Promise.all([
      pb.collection('bike_models').getFullList(),
      pb.collection('components_bom').getFullList(),
    ])

    // Calculate BOM cost map per model id
    const modelBomCost: Record<string, number> = {}
    for (const b of allBom) {
      const cost = (b.quantity || 1) * (b.unit_cost_sek || 0)
      modelBomCost[b.bike_model] = (modelBomCost[b.bike_model] || 0) + cost
    }

    // Filter Standard line models: Ambassador, Tripper, Flexer
    const standardModels = allModels.filter((m) => {
      const name = m.name.toLowerCase()
      return name.includes('ambassador') || name.includes('tripper') || name.includes('flexer')
    })

    // Filter Loader line models: 401, 802, 806
    const loaderModels = allModels.filter((m) => {
      const name = m.name.toLowerCase()
      return (
        (name.includes('loader') &&
          (name.includes('401') || name.includes('802') || name.includes('806'))) ||
        name.includes('401') ||
        name.includes('802') ||
        name.includes('806')
      )
    })

    // Fallbacks if database had 0 models
    const fallbackStandardNames = [
      'Ambassador 3',
      'Ambassador 4 Hub motor | Belt drive | Foot brake',
      'Ambassador 4 Mid Motor Chain Disc',
      'Tripper 4 Hybrid | Mid motor | Disc brakes',
      'Flexer 3 Foldable Hub Motor',
    ]
    const fallbackLoaderNames = [
      'Loader 401 v.2 Cargo bike | Mid motor | Disc brake',
      'Loader 802 Midmotor | Chain | Disc brake',
      'Loader 806 Midmotor | Belt | Disc brake',
    ]

    const standardNames =
      standardModels.length > 0 ? standardModels.map((m) => m.name) : fallbackStandardNames
    const loaderNames =
      loaderModels.length > 0 ? loaderModels.map((m) => m.name) : fallbackLoaderNames

    // Model BOM cost helper with realistic fallbacks
    const getModelScrapValue = (modelName: string): number => {
      const matched = allModels.find((m) => m.name === modelName)
      if (matched && modelBomCost[matched.id] && modelBomCost[matched.id] > 0) {
        return modelBomCost[matched.id]
      }
      if (matched && matched.price_sek) {
        return Math.round(matched.price_sek * 0.42) // typical bicycle BOM is ~42% of MSRP
      }
      if (modelName.toLowerCase().includes('loader')) return 18500
      return 11500
    }

    // 2. Determine 30 calendar days sequence starting 29 days ago up to today
    // This allows simulating the realistic historical timeline of 30 elapsed days
    const now = new Date()
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - 29)
    startDate.setHours(8, 0, 0, 0)

    const dailyStats: DailySimulationStats[] = []
    const ordersToCreate: Partial<AssemblyOrder>[] = []
    const defectsToCreate: {
      orderIdPlaceholder: string
      defectData: Partial<DefectRecord>
    }[] = []

    let totalUnits = 0
    let standardUnits = 0
    let loaderUnits = 0
    let totalDefects = 0
    let totalReworkHours = 0
    let totalCostSek = 0

    // Order ID counter sequence
    const orderSeqBase = 7000 + Math.floor(Math.random() * 1000)
    let orderSeq = 0

    // Loader accumulation tracker for 12-16 batch order size
    let loaderAccumulatedUnits = 0
    let loaderPendingDayDate: Date | null = null

    onProgress?.(15, 'Simulating daily shop-floor schedules across 30 days...')

    for (let day = 0; day < 30; day++) {
      const dayDate = new Date(startDate)
      dayDate.setDate(dayDate.getDate() + day)

      // Day of week (0 = Sun, 6 = Sat)
      const dayOfWeek = dayDate.getDay()
      const isWorkingDay = dayOfWeek !== 0 && dayOfWeek !== 6 // Mon-Fri

      let dayStdUnits = 0
      let dayLdrUnits = 0
      let dayDefectsCount = 0
      let dayReworkHours = 0
      let dayReworkCost = 0
      let dayScrapCost = 0
      let dayStdOrders = 0
      let dayLdrOrders = 0

      // Calculate timeline completion status based on age:
      // Early days (days 0..19, older than 10 days ago): completed
      // Days 20..27 (recent 3-9 days ago): in_progress with late stages (quality_control, final_packaging)
      // Days 28..29 (last 1-2 days): in_progress with early/mid stages (frame_assembly, electrical_wiring, parts_receiving)
      let defaultStatus: OrderStatus = 'completed'
      let defaultStage: AssemblyStage = 'final_packaging'

      if (day >= 28) {
        defaultStatus = 'in_progress'
        defaultStage = day === 29 ? 'frame_assembly' : 'electrical_wiring'
      } else if (day >= 24) {
        defaultStatus = 'in_progress'
        defaultStage = 'quality_control'
      } else {
        defaultStatus = 'completed'
        defaultStage = 'final_packaging'
      }

      if (isWorkingDay) {
        // --- 1. Standard Line Production (Average 60 bikes/day, 50-100 batch order size) ---
        // Normal distribution around 60 (between 52 and 72)
        const stdVariation = randomInt(-8, 12)
        dayStdUnits = Math.max(50, Math.min(100, params.standard_avg_daily + stdVariation))
        standardUnits += dayStdUnits
        dayStdOrders = 1

        const stdModel = randomChoice(standardNames)
        const stdOrderId = `ECO-SIM-${orderSeqBase + orderSeq++}`

        const priorityChoices: OrderPriority[] = ['medium', 'medium', 'high', 'low']
        const stdPriority = randomChoice(priorityChoices)

        const estCompletionDate = new Date(dayDate)
        estCompletionDate.setDate(estCompletionDate.getDate() + 2)

        const stdOrderPayload: Partial<AssemblyOrder> = {
          order_id: stdOrderId,
          bike_model: stdModel,
          quantity: dayStdUnits,
          priority: stdPriority,
          status: defaultStatus,
          stage: defaultStage,
          assigned_workstation: 'Station 02 — Frame Assembly',
          estimated_completion: estCompletionDate.toISOString(),
          notes: `Simulated production batch • Standard line • Target: 60 units/day (produced ${dayStdUnits})`,
          is_simulation: true,
          // We will assign custom timestamps when creating
        }
        ordersToCreate.push(stdOrderPayload)

        // --- Standard line defects ---
        // 4% defect rate of bikes produced
        const stdDefectCount = Math.round(dayStdUnits * (params.defect_rate_pct / 100))
        for (let i = 0; i < stdDefectCount; i++) {
          const compKeys = Object.keys(DEFECT_TITLES_BY_COMPONENT) as DefectComponent[]
          const comp = randomChoice(compKeys)
          const title = randomChoice(DEFECT_TITLES_BY_COMPONENT[comp])

          // Severity roll based on distribution (55% low, 25% med, 15% high, 5% crit)
          const sevRoll = Math.random()
          let severity: DefectSeverity = 'low'
          if (sevRoll < 0.55) {
            severity = 'low'
          } else if (sevRoll < 0.8) {
            severity = 'medium'
          } else if (sevRoll < 0.95) {
            severity = 'high'
          } else {
            severity = 'critical'
          }

          const reworkHrs = params.rework_hours_by_severity[severity]
          const reworkCost = reworkHrs * params.hourly_rate_sek

          let scrapCost = 0
          let defectStatus: 'open' | 'in_review' | 'resolved' | 'scrapped' = 'resolved'
          if (defaultStatus !== 'completed' && Math.random() < 0.4) {
            defectStatus = 'in_review'
          }

          if (severity === 'critical' && Math.random() < params.critical_scrap_chance) {
            defectStatus = 'scrapped'
            scrapCost = getModelScrapValue(stdModel)
          }

          dayDefectsCount++
          dayReworkHours += reworkHrs
          dayReworkCost += reworkCost
          dayScrapCost += scrapCost

          const isResolved = defectStatus === 'resolved'
          const resolutionEndedAt = isResolved ? dayDate.toISOString() : undefined
          const resolutionStartedAt = isResolved
            ? new Date(dayDate.getTime() - reworkHrs * 60 * 60 * 1000).toISOString()
            : undefined

          defectsToCreate.push({
            orderIdPlaceholder: stdOrderId,
            defectData: {
              serial_number: `SN-${stdModel.slice(0, 3).toUpperCase()}-${day + 1}-${i + 10}`,
              title,
              defect_type: randomChoice(['manufacturing', 'assembly'] as DefectType[]),
              component: comp,
              severity,
              status: defectStatus,
              description: `Defect identified during simulation day ${day + 1} (${comp} inspection). Required ${reworkHrs}h rework.`,
              observations: `Calculated labor rework cost: ${reworkCost.toFixed(0)} SEK (${reworkHrs}h @ ${params.hourly_rate_sek.toFixed(2)} SEK/h).`,
              rework_hours: reworkHrs,
              rework_cost_sek: reworkCost,
              resolution_started_at: resolutionStartedAt,
              resolution_ended_at: resolutionEndedAt,
              scrap_cost_sek: Math.round(scrapCost),
              resolution_notes:
                defectStatus === 'scrapped'
                  ? 'Part scrapped and written off.'
                  : `Rework performed successfully in ${reworkHrs}h.`,
              reported_by: randomChoice(QC_INSPECTORS),
              assigned_to: randomChoice(ASSIGNED_WORKERS),
              resolved_at: isResolved ? dayDate.toISOString() : undefined,
              is_simulation: true,
            },
          })
        }

        // --- 2. Loader Line Production (6 to 8 bikes per day) ---
        // Loader line produces 6 to 8 units daily
        // Accumulate until ~12-16 bikes for realistic assembly order batching
        const todayLoaderUnits = randomInt(params.loader_min_daily, params.loader_max_daily)
        dayLdrUnits = todayLoaderUnits
        loaderUnits += todayLoaderUnits

        loaderAccumulatedUnits += todayLoaderUnits
        if (!loaderPendingDayDate) {
          loaderPendingDayDate = dayDate
        }

        // When accumulated reaches 12 or more (or last working day of sim), flush into an assembly order
        if (loaderAccumulatedUnits >= 12 || day === 29) {
          dayLdrOrders = 1
          const ldrModel = randomChoice(loaderNames)
          const ldrOrderId = `ECO-SIM-${orderSeqBase + orderSeq++}`
          const orderQty = loaderAccumulatedUnits

          const estLdrComp = new Date(dayDate)
          estLdrComp.setDate(estLdrComp.getDate() + 4)

          const ldrOrderPayload: Partial<AssemblyOrder> = {
            order_id: ldrOrderId,
            bike_model: ldrModel,
            quantity: orderQty,
            priority: 'high',
            status: defaultStatus,
            stage: defaultStage === 'final_packaging' ? 'final_packaging' : 'electrical_wiring',
            assigned_workstation: 'Station 03 — Electrical Wiring',
            estimated_completion: estLdrComp.toISOString(),
            notes: `Simulated Loader Line batch • Accumulated 2-day production • ${orderQty} heavy-duty cargo units`,
            is_simulation: true,
          }
          ordersToCreate.push(ldrOrderPayload)

          // --- Loader Line Defects ---
          const ldrDefectCount = Math.max(1, Math.round(orderQty * (params.defect_rate_pct / 100)))
          for (let i = 0; i < ldrDefectCount; i++) {
            const comp = randomChoice([
              'frame',
              'brakes',
              'motor',
              'electronics',
            ] as DefectComponent[])
            const title = randomChoice(DEFECT_TITLES_BY_COMPONENT[comp])
            const sevRoll = Math.random()
            let severity: DefectSeverity = 'low'
            if (sevRoll < 0.45) severity = 'low'
            else if (sevRoll < 0.75) severity = 'medium'
            else if (sevRoll < 0.9) severity = 'high'
            else severity = 'critical'

            const reworkHrs = params.rework_hours_by_severity[severity]
            const reworkCost = reworkHrs * params.hourly_rate_sek
            let scrapCost = 0
            let defectStatus: 'open' | 'in_review' | 'resolved' | 'scrapped' = 'resolved'

            if (severity === 'critical' && Math.random() < params.critical_scrap_chance) {
              defectStatus = 'scrapped'
              scrapCost = getModelScrapValue(ldrModel)
            }

            dayDefectsCount++
            dayReworkHours += reworkHrs
            dayReworkCost += reworkCost
            dayScrapCost += scrapCost

            const isLdrResolved = defectStatus === 'resolved'
            const ldrResolutionEndedAt = isLdrResolved ? dayDate.toISOString() : undefined
            const ldrResolutionStartedAt = isLdrResolved
              ? new Date(dayDate.getTime() - reworkHrs * 60 * 60 * 1000).toISOString()
              : undefined

            defectsToCreate.push({
              orderIdPlaceholder: ldrOrderId,
              defectData: {
                serial_number: `SN-LDR-${day + 1}-${i + 1}`,
                title: `[Loader Line] ${title}`,
                defect_type: 'assembly',
                component: comp,
                severity,
                status: defectStatus,
                description: `Cargo line QC finding on ${ldrModel}. ${reworkHrs}h rework logged.`,
                observations: `Labor cost: ${reworkCost.toFixed(0)} SEK (${reworkHrs}h @ ${params.hourly_rate_sek.toFixed(2)} SEK/h).`,
                rework_hours: reworkHrs,
                rework_cost_sek: reworkCost,
                resolution_started_at: ldrResolutionStartedAt,
                resolution_ended_at: ldrResolutionEndedAt,
                scrap_cost_sek: Math.round(scrapCost),
                resolution_notes:
                  defectStatus === 'scrapped' ? 'Loader part scrapped.' : 'Rework complete.',
                reported_by: randomChoice(QC_INSPECTORS),
                assigned_to: randomChoice(ASSIGNED_WORKERS),
                resolved_at: isLdrResolved ? dayDate.toISOString() : undefined,
                is_simulation: true,
              },
            })
          }

          loaderAccumulatedUnits = 0
          loaderPendingDayDate = null
        }
      }

      const dayTotalCost = dayReworkCost + dayScrapCost
      totalDefects += dayDefectsCount
      totalReworkHours += dayReworkHours
      totalCostSek += dayTotalCost

      dailyStats.push({
        date: dayDate.toISOString().split('T')[0],
        dayIndex: day + 1,
        isWorkingDay,
        standardUnits: dayStdUnits,
        loaderUnits: dayLdrUnits,
        totalUnits: dayStdUnits + dayLdrUnits,
        standardOrdersCount: dayStdOrders,
        loaderOrdersCount: dayLdrOrders,
        defectsCount: dayDefectsCount,
        reworkHours: Number(dayReworkHours.toFixed(1)),
        reworkCostSek: Math.round(dayReworkCost),
        scrapCostSek: Math.round(dayScrapCost),
        totalCostSek: Math.round(dayTotalCost),
      })
    }

    totalUnits = standardUnits + loaderUnits

    // 3. Persist Assembly Orders into PocketBase
    onProgress?.(35, `Persisting ${ordersToCreate.length} assembly orders to PocketBase...`)

    const createdOrders: AssemblyOrder[] = []
    const orderIdToRecordMap: Record<string, AssemblyOrder> = {}

    for (let i = 0; i < ordersToCreate.length; i++) {
      const payload = ordersToCreate[i]
      const orderRecord = await assemblyOrdersService.create(payload)
      createdOrders.push(orderRecord)
      if (payload.order_id) {
        orderIdToRecordMap[payload.order_id] = orderRecord
      }
      if (i % 5 === 0) {
        const pct = 35 + Math.round((i / ordersToCreate.length) * 30)
        onProgress?.(
          pct,
          `Creating order ${i + 1} of ${ordersToCreate.length} (${payload.order_id})...`,
        )
      }
    }

    // 4. Persist Defects into PocketBase with relation to created orders
    onProgress?.(70, `Persisting ${defectsToCreate.length} defect logs to PocketBase...`)

    const createdDefects: DefectRecord[] = []
    for (let i = 0; i < defectsToCreate.length; i++) {
      const item = defectsToCreate[i]
      const matchedOrder = orderIdToRecordMap[item.orderIdPlaceholder]
      if (matchedOrder) {
        item.defectData.order = matchedOrder.id
      }
      const defectRecord = await defectsService.create(item.defectData)
      createdDefects.push(defectRecord)

      if (i % 5 === 0) {
        const pct = 70 + Math.round((i / defectsToCreate.length) * 20)
        onProgress?.(pct, `Creating defect ${i + 1} of ${defectsToCreate.length}...`)
      }
    }

    // 5. Create simulation_runs summary record
    onProgress?.(95, 'Saving simulation run analytics summary...')

    const runRecord = await simulationRunsService.create({
      params,
      total_units: totalUnits,
      total_defects: totalDefects,
      total_rework_hours: Number(totalReworkHours.toFixed(1)),
      total_cost_sek: Math.round(totalCostSek),
      standard_units: standardUnits,
      loader_units: loaderUnits,
      start_date: toPbDateString(startDate),
      end_date: toPbDateString(now),
    })

    onProgress?.(100, 'Simulation completed successfully!')

    return {
      run: runRecord,
      ordersCreated: createdOrders,
      defectsCreated: createdDefects,
      dailyStats,
    }
  },
}
