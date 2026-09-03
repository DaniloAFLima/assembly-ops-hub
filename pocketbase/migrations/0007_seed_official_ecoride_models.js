migrate(
  (app) => {
    const bikeModelsCol = app.findCollectionByNameOrId('bike_models')
    const bomCol = app.findCollectionByNameOrId('components_bom')

    // Official 17 EcoRide bike models with exact specs, pricing in SEK, and CDN images
    const officialModels = [
      {
        name: 'Ambassador 3',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Foot brake',
        price_sek: 21995,
        description:
          'Classic Scandinavian low-entry city electric bike. Powered by a responsive front hub motor with low maintenance foot coaster brake and chain drive. Features new 2026 ergonomics and frame-integrated lighting.',
        image_url:
          'https://images.ecoride.com/product-images/19_55b616ede1-101-green_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Hub motor | Chain | Foot brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Foot brake',
        price_sek: 24995,
        description:
          'Effortless daily city commuting with a smooth hub motor, intuitive coaster foot brake, and clean modern frame geometry.',
        image_url:
          'https://images.ecoride.com/product-images/4_d392196ed3-501_black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Hub motor | Chain | Disk brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Disk brake',
        price_sek: 25495,
        description:
          'Dynamic city e-bike with powerful disc brakes for all-weather Nordic stopping confidence, combined with a reliable front hub drive.',
        image_url:
          'https://images.ecoride.com/product-images/6_988be7bf77-502_black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Hub motor | Belt drive | Foot brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Belt drive',
        motor_type: 'Hub motor',
        brake_type: 'Foot brake',
        price_sek: 27495,
        description:
          'Grease-free, whisper-quiet carbon belt drive paired with a classic coaster foot brake and dependable hub assistance.',
        image_url:
          'https://images.ecoride.com/product-images/7_275467fd2e-505-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Hub motor | Belt | Disc brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Belt',
        motor_type: 'Hub motor',
        brake_type: 'Disc brake',
        price_sek: 27995,
        description:
          'Clean belt drive performance paired with hydraulic disc brakes and integrated GPS tracking protection.',
        image_url:
          'https://images.ecoride.com/product-images/8_85f9c742ba-506-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Mid motor | Chain | Coaster brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Coaster brake',
        price_sek: 32995,
        description:
          'High-torque center-drive motor for effortless hill climbing, balanced center of gravity, and classic foot brake safety.',
        image_url:
          'https://images.ecoride.com/product-images/9_ecb0c4c019-551-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Mid motor | Belt | Coaster brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Belt',
        motor_type: 'Mid motor',
        brake_type: 'Coaster brake',
        price_sek: 35495,
        description:
          'Premium silent mid-drive motor with Gates carbon belt transmission and coaster braking. The pinnacle of low-maintenance Swedish engineering.',
        image_url:
          'https://images.ecoride.com/product-images/10_f4c325dd5a-552-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Ambassador 4 Mid motor | Belt drive | Disc brakes',
        brand: 'Ecoride',
        year: 2026,
        category: 'Comfort / City',
        driveline: 'Belt drive',
        motor_type: 'Mid motor',
        brake_type: 'Disc brakes',
        price_sek: 35995,
        description:
          'Flagship comfort e-bike. High-torque mid-motor, Gates CDX carbon belt, dual hydraulic disc brakes, and GPS theft tracking hardware.',
        image_url:
          'https://images.ecoride.com/product-images/11_5f1777d8d0-555-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Tripper 4 Hybrid | Hub motor | Low-step',
        brand: 'Ecoride',
        year: 2026,
        category: 'Sport / Commuter',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Disc brakes',
        price_sek: 25995,
        description:
          'Sporty hybrid geometry with easy step-through frame, fast-rolling gravel-ready tires, and responsive rear hub motor.',
        image_url:
          'https://images.ecoride.com/product-images/13_5e6f33af77-601-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Tripper 4 Hybrid | Hub motor | Disc brakes (High-step)',
        brand: 'Ecoride',
        year: 2026,
        category: 'Sport / Commuter',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Disc brakes',
        price_sek: 25995,
        description:
          'Diamond top-tube athletic commuter frame. Stiff, fast, and agile with puncture-resistant tires and hydraulic disc brakes.',
        image_url:
          'https://images.ecoride.com/product-images/14_b9a2204c0e-661-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Tripper 4 Hybrid | Mid motor | Disc brakes',
        brand: 'Ecoride',
        year: 2026,
        category: 'Sport / Trekking',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Disc brakes',
        price_sek: 34995,
        description:
          'High-performance all-road hybrid equipped with Shimano mid-drive system, Shimano Deore derailleur, and 504Wh semi-integrated battery.',
        image_url:
          'https://images.ecoride.com/product-images/12_ef0e88b5d3-556-black_1-original.jpg',
        active: true,
      },
      {
        name: 'Flexer 3 Hub motor | Foldable | Foot brake',
        brand: 'Ecoride',
        year: 2025,
        category: 'Folding / Compact',
        driveline: 'Chain',
        motor_type: 'Hub motor',
        brake_type: 'Foot brake',
        price_sek: 21995,
        description:
          'Clever Swedish folding mechanism folds in 15 seconds. Compact 20-inch wheels, front hub motor, and rear coaster brake for easy storage in boats, campers, and apartments.',
        image_url:
          'https://images.ecoride.com/product-images/22_684d173cf1-101e-421-bk10-original.jpg',
        active: true,
      },
      {
        name: 'Loader 401 v.2 Cargo bike | Mid motor | Disc brake',
        brand: 'Ecoride',
        year: 2025,
        category: 'Cargo / Commercial',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Disc brake',
        price_sek: 41995,
        description:
          '3-wheel family and commercial cargo trike with marine-plywood front cabin. High-torque mid-motor and hydraulic disc brakes on all three wheels.',
        image_url: 'https://images.ecoride.com/product-images/77_d57a22d2b0-401_1-original.jpg',
        active: true,
      },
      {
        name: 'Loader 421 Cargo Bike | Mid Motor | Disc Brakes',
        brand: 'Ecoride',
        year: 2026,
        category: 'Cargo / Commercial',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Disc brakes',
        price_sek: 49995,
        description:
          'Heavy-capacity cargo trike with tilting steering geometry, high-torque 90Nm mid-drive, and rain canopy for child transport.',
        image_url:
          'https://images.ecoride.com/product-images/76_fc7a23f043-401_1-older-box-original.jpg',
        active: true,
      },
      {
        name: 'Loader 812 Longtail | Mid Motor | Disc Brakes',
        brand: 'Ecoride',
        year: 2026,
        category: 'Cargo / Family',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Disc brakes',
        price_sek: 41995,
        description:
          'Two-wheel longtail cargo bike rated for 200kg total system payload. Carries up to two child seats or large cargo crates with dual battery capability.',
        image_url: 'https://images.ecoride.com/product-images/74_ae0d70c988-812_1-original.jpg',
        active: true,
      },
      {
        name: 'Loader 802 Midmotor | Chain | Disc brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Cargo / Family',
        driveline: 'Chain',
        motor_type: 'Mid motor',
        brake_type: 'Disc brake',
        price_sek: 46995,
        description:
          'Preorder edition of our heavy-duty longtail cargo family bike. Optimized chain driveline and heavy-duty 4-piston hydraulic disc brakes.',
        image_url: 'https://images.ecoride.com/product-images/70_7c02783989-802_1-original.jpg',
        active: true,
      },
      {
        name: 'Loader 806 Midmotor | Belt | Disc brake',
        brand: 'Ecoride',
        year: 2026,
        category: 'Cargo / Family',
        driveline: 'Belt',
        motor_type: 'Mid motor',
        brake_type: 'Disc brake',
        price_sek: 49995,
        description:
          'Preorder flagship longtail cargo bike with grease-free Gates carbon belt, Enviolo stepless shifting hub, and massive hauling capacity.',
        image_url: 'https://images.ecoride.com/product-images/69_f4830841b2-806_1-original.jpg',
        active: true,
      },
    ]

    for (let i = 0; i < officialModels.length; i++) {
      const m = officialModels[i]
      let rec
      try {
        rec = app.findFirstRecordByData('bike_models', 'name', m.name)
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
    }

    // Ensure BOM exists for key models
    try {
      const amb3 = app.findFirstRecordByData('bike_models', 'name', 'Ambassador 3')
      const amb3Bom = [
        {
          name: 'Ambassador 3 Low-Step 6061 Alloy Frame (Forest Green)',
          category: 'frame',
          part_number: 'BOM-AMB3-FRM-01',
          quantity: 1,
          unit_cost_sek: 2900,
          notes: 'Low step-through geometry, internal routing',
        },
        {
          name: 'Front Hub Motor 250W 40Nm Brushless',
          category: 'motor',
          part_number: 'BOM-AMB3-MTR-02',
          quantity: 1,
          unit_cost_sek: 3200,
          notes: 'Waterproof 9-pin motor connector',
        },
        {
          name: 'Ecoride PowerPack 418Wh (36V 11.6Ah)',
          category: 'battery',
          part_number: 'BOM-AMB3-BAT-03',
          quantity: 1,
          unit_cost_sek: 4100,
          notes: 'Rear rack carrier integrated battery',
        },
        {
          name: 'Shimano Nexus 3-Speed Coaster Brake Hub',
          category: 'transmission',
          part_number: 'BOM-AMB3-TRN-04',
          quantity: 1,
          unit_cost_sek: 1250,
          notes: 'Integrated foot coaster brake',
        },
        {
          name: 'Promax V-Brake Front Caliper',
          category: 'brakes',
          part_number: 'BOM-AMB3-BRK-05',
          quantity: 1,
          unit_cost_sek: 350,
          notes: 'Linear-pull rim brake',
        },
      ]

      for (let j = 0; j < amb3Bom.length; j++) {
        const item = amb3Bom[j]
        try {
          app.findFirstRecordByData('components_bom', 'part_number', item.part_number)
        } catch (_) {
          const bomRec = new Record(bomCol)
          bomRec.set('bike_model', amb3.id)
          bomRec.set('name', item.name)
          bomRec.set('category', item.category)
          bomRec.set('part_number', item.part_number)
          bomRec.set('quantity', item.quantity)
          bomRec.set('unit_cost_sek', item.unit_cost_sek)
          bomRec.set('notes', item.notes)
          app.save(bomRec)
        }
      }
    } catch (_) {}
  },
  (app) => {},
)
