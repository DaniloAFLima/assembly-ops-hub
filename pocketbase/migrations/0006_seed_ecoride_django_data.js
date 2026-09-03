migrate(
  (app) => {
    const bikeModelsCol = app.findCollectionByNameOrId('bike_models')
    const bomCol = app.findCollectionByNameOrId('components_bom')
    const defectsCol = app.findCollectionByNameOrId('defects')
    const ordersCol = app.findCollectionByNameOrId('assembly_orders')

    // 1. Seed Real Ecoride Bike Models (derived from ecoride.com)
    const ecorideModels = [
      {
        name: 'Ambassador 4 Mid Motor Chain Disc',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Chain',
        motor_type: 'Mid motor (250W 65Nm)',
        brake_type: 'Hydraulic Disc Brakes',
        price_sek: 33495,
        description:
          'Comfortable, stable, and easy-to-ride e-bike designed for modern cyclists. Features a high-efficiency mid-drive motor, hydraulic disc brakes, low step-through frame, and integrated GPS theft protection.',
        image_url: 'https://img.usecurling.com/p/800/600?q=electric+city+bike+black',
        active: true,
      },
      {
        name: 'Ambassador 4 Mid Motor Belt Coaster',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Gates Carbon Belt',
        motor_type: 'Mid motor (250W 60Nm)',
        brake_type: 'Coaster Brake + Front Disc',
        price_sek: 35495,
        description:
          'Clean, low-maintenance belt-driven Swedish e-bike. Grease-free Gates belt drive paired with reliable foot coaster brake and silent mid motor.',
        image_url: 'https://img.usecurling.com/p/800/600?q=white+urban+electric+bike',
        active: true,
      },
      {
        name: 'Tripper 4 Hybrid Mid Motor',
        brand: 'Ecoride',
        year: 2026,
        category: 'Sport / Trekking',
        driveline: 'Shimano Deore 10-spd Chain',
        motor_type: 'Mid motor (250W 75Nm)',
        brake_type: 'Shimano Hydraulic Disc Brakes',
        price_sek: 34995,
        description:
          'Sporty e-bike with active forward-leaning geometry. Responsive acceleration, long-range 520Wh battery, and rugged all-terrain capability for daily commuting and gravel adventures.',
        image_url: 'https://img.usecurling.com/p/800/600?q=sport+gravel+ebike+grey',
        active: true,
      },
      {
        name: 'Tripper 4 Hub Motor Low-Step',
        brand: 'Ecoride',
        year: 2026,
        category: 'Sport / Commuter',
        driveline: 'Shimano 8-spd Chain',
        motor_type: 'Rear Hub Motor (250W 45Nm)',
        brake_type: 'Hydraulic Disc Brakes',
        price_sek: 25995,
        description:
          'Agile urban hybrid with smooth rear-hub assistance, low step-through convenience, and puncture-resistant puncture-proof tires.',
        image_url: 'https://img.usecurling.com/p/800/600?q=commuter+bicycle+green',
        active: true,
      },
      {
        name: 'Loader 812 Longtail Mid Motor',
        brand: 'Ecoride',
        year: 2026,
        category: 'Cargo / Family',
        driveline: 'Enviolo Stepless Heavy Duty Chain',
        motor_type: 'Shimano EP6 Cargo Mid Motor (85Nm)',
        brake_type: '4-Piston Hydraulic Disc Brakes',
        price_sek: 41995,
        description:
          'Heavy-duty electric longtail cargo bike built to carry groceries, two child seats, or cargo crates up to 200 kg total payload. Heavy-duty double kickstand and dual battery capability.',
        image_url: 'https://img.usecurling.com/p/800/600?q=longtail+cargo+bike+heavy',
        active: true,
      },
      {
        name: 'Loader 401 v.2 Cargo Front Box',
        brand: 'Ecoride',
        year: 2025,
        category: 'Cargo / Commercial',
        driveline: 'Enviolo Heavy-duty Cargo Hub',
        motor_type: 'Ananda High-Torque Mid Motor (90Nm)',
        brake_type: 'Tektro Hydraulic Disc Brakes',
        price_sek: 41995,
        description:
          'Traditional Scandinavian front-box cargo bike. Safe marine-grade plywood cabin with rain cover, hydraulic disc brakes on all 3 wheels, and easy-entry step frame.',
        image_url: 'https://img.usecurling.com/p/800/600?q=trike+cargo+bike+wooden+box',
        active: true,
      },
      {
        name: 'Flexer 3 Foldable Hub Motor',
        brand: 'Ecoride',
        year: 2025,
        category: 'Folding / Compact',
        driveline: 'Shimano Nexus 3-spd',
        motor_type: 'Front Hub Motor (250W 35Nm)',
        brake_type: 'Foot Coaster + V-Brake',
        price_sek: 21995,
        description:
          'Ultra-compact foldable electric bike designed for boat, caravan, train commuting, and apartment storage. Folds in under 15 seconds.',
        image_url: 'https://img.usecurling.com/p/800/600?q=folding+electric+bicycle',
        active: true,
      },
    ]

    const createdModelRecords = []

    for (let i = 0; i < ecorideModels.length; i++) {
      const m = ecorideModels[i]
      let rec
      try {
        rec = app.findFirstRecordByData('bike_models', 'name', m.name)
      } catch (_) {
        rec = new Record(bikeModelsCol)
        rec.set('name', m.name)
        rec.set('brand', m.brand)
        rec.set('year', m.year)
        rec.set('category', m.category)
        rec.set('driveline', m.driveline)
        rec.set('motor_type', m.motor_type)
        rec.set('brake_type', m.brake_type)
        rec.set('price_sek', m.price_sek)
        rec.set('description', m.description)
        rec.set('image_url', m.image_url)
        rec.set('active', m.active)
        app.save(rec)
      }
      createdModelRecords.push(rec)
    }

    // 2. Seed BOM Components for the primary models
    const ambassadorModel = createdModelRecords[0]
    const tripperModel = createdModelRecords[2]
    const loaderModel = createdModelRecords[4]

    const sampleBOM = [
      // Ambassador BOM
      {
        bike_model: ambassadorModel.id,
        name: 'Ambassador 4 Step-Thru 6061 Frame (Matte Black)',
        category: 'frame',
        part_number: 'BOM-AMB-FRM-01',
        quantity: 1,
        unit_cost_sek: 3200,
        notes: 'Robotic TIG welded with internal routing cables',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'Bafang M400 Mid-Drive 250W 65Nm Motor',
        category: 'motor',
        part_number: 'BOM-AMB-MTR-02',
        quantity: 1,
        unit_cost_sek: 4100,
        notes: 'Pre-calibrated torque sensor and CAN bus connector',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'Ecoride PowerPack 504Wh (36V 14Ah) Semi-Integrated',
        category: 'battery',
        part_number: 'BOM-AMB-BAT-03',
        quantity: 1,
        unit_cost_sek: 4800,
        notes: 'Samsung/LG Li-ion cells, integrated key lock',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'Shimano MT200 Hydraulic Disc Brake Set 160mm',
        category: 'brakes',
        part_number: 'BOM-AMB-BRK-04',
        quantity: 1,
        unit_cost_sek: 750,
        notes: 'Mineral oil pre-bled hoses',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'Shimano Nexus 8-Speed Internal Hub & Chain',
        category: 'transmission',
        part_number: 'BOM-AMB-TRN-05',
        quantity: 1,
        unit_cost_sek: 1650,
        notes: 'Low-maintenance sealed gearing system',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'AlexRims 28in Double Wall with Puncture-Proof Tires',
        category: 'wheels',
        part_number: 'BOM-AMB-WHL-06',
        quantity: 2,
        unit_cost_sek: 820,
        notes: 'Schwalbe Energizer Plus 47-622 with reflective stripes',
      },
      {
        bike_model: ambassadorModel.id,
        name: 'Ecoride Connect Color Display + IoT GPS Tracker',
        category: 'electronics',
        part_number: 'BOM-AMB-ELC-07',
        quantity: 1,
        unit_cost_sek: 1200,
        notes: 'Bluetooth & 4G cellular IoT telemetry unit',
      },

      // Tripper BOM
      {
        bike_model: tripperModel.id,
        name: 'Tripper 4 Hydroformed Aluminum Frame (Gunmetal)',
        category: 'frame',
        part_number: 'BOM-TRP-FRM-01',
        quantity: 1,
        unit_cost_sek: 3600,
        notes: 'Reinforced headtube and integrated battery cavity',
      },
      {
        bike_model: tripperModel.id,
        name: 'Shimano Steps E6100 Mid-Drive Motor 250W 70Nm',
        category: 'motor',
        part_number: 'BOM-TRP-MTR-02',
        quantity: 1,
        unit_cost_sek: 5200,
        notes: 'Ultra-smooth pedal assist response',
      },
      {
        bike_model: tripperModel.id,
        name: 'Shimano Deore 10-Speed Shadow+ Rear Derailleur',
        category: 'transmission',
        part_number: 'BOM-TRP-TRN-03',
        quantity: 1,
        unit_cost_sek: 950,
        notes: 'Clutch mechanism for gravel chain retention',
      },
      {
        bike_model: tripperModel.id,
        name: 'Shimano 504Wh Down-tube Integrated Battery',
        category: 'battery',
        part_number: 'BOM-TRP-BAT-04',
        quantity: 1,
        unit_cost_sek: 5100,
        notes: '1000 charging cycles rated',
      },

      // Loader Longtail BOM
      {
        bike_model: loaderModel.id,
        name: 'Loader Longtail Heavy-Duty Chrome-Moly Frame',
        category: 'frame',
        part_number: 'BOM-LDR-FRM-01',
        quantity: 1,
        unit_cost_sek: 6500,
        notes: 'Tested to 210kg total gross payload',
      },
      {
        bike_model: loaderModel.id,
        name: 'Cargo Mid Motor 85Nm High Torque',
        category: 'motor',
        part_number: 'BOM-LDR-MTR-02',
        quantity: 1,
        unit_cost_sek: 5900,
        notes: 'Reinforced steel drive gears for uphill full payload',
      },
      {
        bike_model: loaderModel.id,
        name: 'Tektro HD-E745 4-Piston Hydraulic Cargo Brakes',
        category: 'brakes',
        part_number: 'BOM-LDR-BRK-03',
        quantity: 1,
        unit_cost_sek: 1450,
        notes: '203mm heat-dissipation rotors',
      },
    ]

    for (let i = 0; i < sampleBOM.length; i++) {
      const item = sampleBOM[i]
      try {
        app.findFirstRecordByData('components_bom', 'part_number', item.part_number)
      } catch (_) {
        const rec = new Record(bomCol)
        rec.set('bike_model', item.bike_model)
        rec.set('name', item.name)
        rec.set('category', item.category)
        rec.set('part_number', item.part_number)
        rec.set('quantity', item.quantity)
        rec.set('unit_cost_sek', item.unit_cost_sek)
        rec.set('notes', item.notes)
        app.save(rec)
      }
    }

    // 3. Seed Defects & Quality Control Records
    let firstOrder = null
    let secondOrder = null
    try {
      firstOrder = app.findFirstRecordByData('assembly_orders', 'order_id', 'ECO-2038')
    } catch (_) {}
    try {
      secondOrder = app.findFirstRecordByData('assembly_orders', 'order_id', 'ECO-2042')
    } catch (_) {}

    const sampleDefects = [
      {
        order: firstOrder ? firstOrder.id : null,
        serial_number: 'SN-ECO-AMB-9921',
        title: 'Brake Disc Caliper Misalignment & Rubbing',
        defect_type: 'assembly',
        component: 'brakes',
        severity: 'medium',
        status: 'open',
        description:
          'Front brake rotor rubs against the inner hydraulic caliper pad under wheel rotation. Rotor appears true, mount brackets need shimming.',
        observations: 'Observed during Station 04 roller dynamo spin check.',
        scrap_cost_sek: 150,
        resolution_notes: '',
        reported_by: 'Sarah Chen (QC Inspector)',
        assigned_to: 'Elena Rostova (Station 02)',
      },
      {
        order: firstOrder ? firstOrder.id : null,
        serial_number: 'SN-ECO-AMB-9924',
        title: 'Wiring Harness Connector Pin Bent on LCD Harness',
        defect_type: 'manufacturing',
        component: 'electronics',
        severity: 'high',
        status: 'in_review',
        description:
          'CAN bus 5-pin waterproof Higo connector had pin #3 recessed and bent from factory supplier packaging.',
        observations: 'Display powers on but throttle gives Error 21 communication fail.',
        scrap_cost_sek: 420,
        resolution_notes: 'Supplier RMA requested. Replaced harness from buffer stock.',
        reported_by: 'Carlos Mendez',
        assigned_to: 'Marcus Vance',
      },
      {
        order: secondOrder ? secondOrder.id : null,
        serial_number: 'SN-ECO-TRL-8041',
        title: 'Head Tube Thread Burr Preventing Smooth Bearings',
        defect_type: 'manufacturing',
        component: 'frame',
        severity: 'critical',
        status: 'resolved',
        description:
          'Deep metal burr inside headtube bore prevented lower headset cup from pressing flush.',
        observations: 'Headset reamed and re-faced using Park Tool HTR-1.',
        scrap_cost_sek: 0,
        resolution_notes:
          'Precision machined and re-faced. Bearings now seat within 0.02mm tolerance. Passed QC inspection.',
        reported_by: 'Elena Rostova',
        assigned_to: 'Elena Rostova',
        resolved_at: '2026-09-02 15:30:00.000Z',
      },
      {
        order: null,
        serial_number: 'SN-ECO-BAT-5510',
        title: 'Battery Lock Cylinder Key Jammed',
        defect_type: 'assembly',
        component: 'battery',
        severity: 'low',
        status: 'resolved',
        description:
          'Key lock barrel latch was stiff and would not release battery without excessive force.',
        observations: 'Lubricated lock cylinder and adjusted latch retention screw.',
        scrap_cost_sek: 25,
        resolution_notes: 'Lubricated with Teflon spray, operates smoothly now.',
        reported_by: 'Danilo Lima',
        assigned_to: 'Carlos Mendez',
        resolved_at: '2026-09-01 11:00:00.000Z',
      },
    ]

    for (let i = 0; i < sampleDefects.length; i++) {
      const def = sampleDefects[i]
      try {
        app.findFirstRecordByData('defects', 'title', def.title)
      } catch (_) {
        const rec = new Record(defectsCol)
        if (def.order) rec.set('order', def.order)
        rec.set('serial_number', def.serial_number)
        rec.set('title', def.title)
        rec.set('defect_type', def.defect_type)
        rec.set('component', def.component)
        rec.set('severity', def.severity)
        rec.set('status', def.status)
        rec.set('description', def.description)
        rec.set('observations', def.observations)
        rec.set('scrap_cost_sek', def.scrap_cost_sek)
        rec.set('resolution_notes', def.resolution_notes)
        rec.set('reported_by', def.reported_by)
        rec.set('assigned_to', def.assigned_to)
        if (def.resolved_at) rec.set('resolved_at', def.resolved_at)
        app.save(rec)
      }
    }
  },
  (app) => {},
)
