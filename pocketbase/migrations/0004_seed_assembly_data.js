migrate(
  (app) => {
    // 1. Seed or ensure initial user
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'danilolima45@hotmail.com')
    } catch (_) {
      const userRec = new Record(users)
      userRec.setEmail('danilolima45@hotmail.com')
      userRec.setPassword('Skip@Pass')
      userRec.setVerified(true)
      userRec.set('name', 'Danilo Lima')
      app.save(userRec)
    }

    // 2. Seed Workstations
    const wsCol = app.findCollectionByNameOrId('workstations')
    const defaultStations = [
      {
        name: 'Station 01 — Parts Receiving',
        station_type: 'parts_receiving',
        operator_name: 'Marcus Vance',
        status: 'operational',
        capacity_percentage: 40,
      },
      {
        name: 'Station 02 — Frame Assembly',
        station_type: 'frame_assembly',
        operator_name: 'Elena Rostova',
        status: 'operational',
        capacity_percentage: 60,
      },
      {
        name: 'Station 03 — Electrical Wiring',
        station_type: 'electrical_wiring',
        operator_name: 'Carlos Mendez',
        status: 'operational',
        capacity_percentage: 35,
      },
      {
        name: 'Station 04 — Quality Control',
        station_type: 'quality_control',
        operator_name: 'Sarah Chen',
        status: 'operational',
        capacity_percentage: 20,
      },
      {
        name: 'Station 05 — Final Packaging',
        station_type: 'final_packaging',
        operator_name: "Liam O'Connor",
        status: 'operational',
        capacity_percentage: 15,
      },
    ]

    for (let i = 0; i < defaultStations.length; i++) {
      const s = defaultStations[i]
      try {
        app.findFirstRecordByData('workstations', 'name', s.name)
      } catch (_) {
        const rec = new Record(wsCol)
        rec.set('name', s.name)
        rec.set('station_type', s.station_type)
        rec.set('operator_name', s.operator_name)
        rec.set('status', s.status)
        rec.set('capacity_percentage', s.capacity_percentage)
        app.save(rec)
      }
    }

    // 3. Seed Inventory Parts (12 parts across categories)
    const partsCol = app.findCollectionByNameOrId('inventory_parts')
    const defaultParts = [
      {
        part_name: 'Aluminum Frame 26in',
        sku: 'FRM-101',
        category: 'frame',
        quantity: 18,
        min_threshold: 5,
        unit: 'units',
        station_location: 'Station 02 — Frame Assembly',
      },
      {
        part_name: 'Carbon Step-Thru Frame',
        sku: 'FRM-102',
        category: 'frame',
        quantity: 8,
        min_threshold: 4,
        unit: 'units',
        station_location: 'Station 02 — Frame Assembly',
      },
      {
        part_name: 'Hub Motor 500W High-Torque',
        sku: 'MTR-202',
        category: 'motor',
        quantity: 6,
        min_threshold: 5,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      },
      {
        part_name: 'Mid-Drive Motor 750W',
        sku: 'MTR-203',
        category: 'motor',
        quantity: 2,
        min_threshold: 4,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      }, // LOW STOCK
      {
        part_name: 'Lithium Battery 48V 15Ah',
        sku: 'BAT-303',
        category: 'battery',
        quantity: 3,
        min_threshold: 5,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      }, // LOW STOCK
      {
        part_name: 'Battery Pack 36V 12.8Ah',
        sku: 'BAT-304',
        category: 'battery',
        quantity: 10,
        min_threshold: 5,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      },
      {
        part_name: 'LCD Color Display & Throttle',
        sku: 'ELC-501',
        category: 'electronics',
        quantity: 14,
        min_threshold: 6,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      },
      {
        part_name: 'Wiring Harness Pro V2',
        sku: 'ELC-502',
        category: 'electronics',
        quantity: 4,
        min_threshold: 8,
        unit: 'units',
        station_location: 'Station 03 — Electrical Wiring',
      }, // LOW STOCK
      {
        part_name: 'Hydraulic Disc Brake Set',
        sku: 'BRK-404',
        category: 'brakes',
        quantity: 12,
        min_threshold: 8,
        unit: 'pairs',
        station_location: 'Station 02 — Frame Assembly',
      },
      {
        part_name: 'All-Terrain Wheelset 27.5in',
        sku: 'WHL-601',
        category: 'wheels',
        quantity: 16,
        min_threshold: 6,
        unit: 'pairs',
        station_location: 'Station 02 — Frame Assembly',
      },
      {
        part_name: 'Puncture-Resistant Commuter Tires',
        sku: 'WHL-602',
        category: 'wheels',
        quantity: 22,
        min_threshold: 10,
        unit: 'pairs',
        station_location: 'Station 01 — Parts Receiving',
      },
      {
        part_name: 'Integrated LED Headlight / Taillight',
        sku: 'ACC-701',
        category: 'accessories',
        quantity: 25,
        min_threshold: 10,
        unit: 'sets',
        station_location: 'Station 05 — Final Packaging',
      },
    ]

    for (let i = 0; i < defaultParts.length; i++) {
      const p = defaultParts[i]
      try {
        app.findFirstRecordByData('inventory_parts', 'sku', p.sku)
      } catch (_) {
        const rec = new Record(partsCol)
        rec.set('part_name', p.part_name)
        rec.set('sku', p.sku)
        rec.set('category', p.category)
        rec.set('quantity', p.quantity)
        rec.set('min_threshold', p.min_threshold)
        rec.set('unit', p.unit)
        rec.set('station_location', p.station_location)
        app.save(rec)
      }
    }

    // 4. Seed Assembly Orders (8 realistic orders)
    const ordersCol = app.findCollectionByNameOrId('assembly_orders')
    const defaultOrders = [
      {
        order_id: 'ECO-2038',
        bike_model: 'EcoRide Commuter Pro',
        customer_name: 'Nordic Cycle Fleet Co.',
        quantity: 5,
        priority: 'high',
        status: 'in_progress',
        stage: 'quality_control',
        assigned_workstation: 'Station 04 — Quality Control',
        estimated_completion: '2026-09-15 17:00:00.000Z',
        notes: 'Commercial fleet order. Stringent brake calibration required.',
      },
      {
        order_id: 'ECO-2039',
        bike_model: 'EcoRide City S1',
        customer_name: 'Metropolis Mobility',
        quantity: 3,
        priority: 'medium',
        status: 'in_progress',
        stage: 'electrical_wiring',
        assigned_workstation: 'Station 03 — Electrical Wiring',
        estimated_completion: '2026-09-18 16:00:00.000Z',
        notes: 'Integrated front basket and rear cargo rack attached.',
      },
      {
        order_id: 'ECO-2040',
        bike_model: 'EcoRide Trail X',
        customer_name: 'Mountain Adventure Guides',
        quantity: 1,
        priority: 'high',
        status: 'completed',
        stage: 'final_packaging',
        assigned_workstation: 'Station 05 — Final Packaging',
        estimated_completion: '2026-09-10 14:00:00.000Z',
        notes: 'Final QC approved with 0 defects. Packaged for express freight.',
      },
      {
        order_id: 'ECO-2041',
        bike_model: 'EcoRide Cargo Plus',
        customer_name: 'GreenDelivery Logistics',
        quantity: 2,
        priority: 'low',
        status: 'pending',
        stage: 'parts_receiving',
        assigned_workstation: 'Station 01 — Parts Receiving',
        estimated_completion: '2026-09-24 12:00:00.000Z',
        notes: 'Heavy-duty frame kits arriving Tuesday morning.',
      },
      {
        order_id: 'ECO-2042',
        bike_model: 'EcoRide Trail X',
        customer_name: 'Alpine Eco Rentals',
        quantity: 4,
        priority: 'medium',
        status: 'in_progress',
        stage: 'frame_assembly',
        assigned_workstation: 'Station 02 — Frame Assembly',
        estimated_completion: '2026-09-20 18:00:00.000Z',
        notes: 'Torque checks verified on front fork suspension assembly.',
      },
      {
        order_id: 'ECO-2043',
        bike_model: 'EcoRide Aero Speed',
        customer_name: 'Sprint Velodrome Club',
        quantity: 1,
        priority: 'high',
        status: 'in_progress',
        stage: 'electrical_wiring',
        assigned_workstation: 'Station 03 — Electrical Wiring',
        estimated_completion: '2026-09-16 11:30:00.000Z',
        notes: 'Custom 750W mid-drive powertrain test pending.',
      },
      {
        order_id: 'ECO-2044',
        bike_model: 'EcoRide City S1',
        customer_name: 'EcoCommute GmbH',
        quantity: 8,
        priority: 'medium',
        status: 'delivered',
        stage: 'final_packaging',
        assigned_workstation: 'Station 05 — Final Packaging',
        estimated_completion: '2026-09-05 10:00:00.000Z',
        notes: 'Shipped via DHL Freight tracking #DH-992144.',
      },
      {
        order_id: 'ECO-2045',
        bike_model: 'EcoRide Trail X',
        customer_name: 'Sierra Bike Shop',
        quantity: 2,
        priority: 'low',
        status: 'pending',
        stage: 'parts_receiving',
        assigned_workstation: 'Station 01 — Parts Receiving',
        estimated_completion: '2026-09-28 17:00:00.000Z',
        notes: 'Awaiting hydraulic brake kit shipment.',
      },
    ]

    for (let i = 0; i < defaultOrders.length; i++) {
      const o = defaultOrders[i]
      try {
        app.findFirstRecordByData('assembly_orders', 'order_id', o.order_id)
      } catch (_) {
        const rec = new Record(ordersCol)
        rec.set('order_id', o.order_id)
        rec.set('bike_model', o.bike_model)
        rec.set('customer_name', o.customer_name)
        rec.set('quantity', o.quantity)
        rec.set('priority', o.priority)
        rec.set('status', o.status)
        rec.set('stage', o.stage)
        rec.set('assigned_workstation', o.assigned_workstation)
        rec.set('estimated_completion', o.estimated_completion)
        rec.set('notes', o.notes)
        app.save(rec)
      }
    }
  },
  (app) => {
    // rollback seed if necessary
  },
)
