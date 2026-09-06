migrate(
  (app) => {
    // 1. Delete defect_photos linked to simulated defects or marked as simulation
    if (app.hasTable('defect_photos')) {
      app
        .db()
        .newQuery(`
        DELETE FROM defect_photos
        WHERE is_simulation = 1
           OR defect IN (SELECT id FROM defects WHERE is_simulation = 1)
      `)
        .execute()
    }

    // 2. Delete scrap_records linked to simulated defects, simulated orders, or marked as simulation
    if (app.hasTable('scrap_records')) {
      app
        .db()
        .newQuery(`
        DELETE FROM scrap_records
        WHERE is_simulation = 1
           OR defect IN (SELECT id FROM defects WHERE is_simulation = 1)
           OR (assembly_order != '' AND assembly_order IN (SELECT id FROM assembly_orders WHERE is_simulation = 1))
      `)
        .execute()
    }

    // 3. Delete defects marked as simulation
    if (app.hasTable('defects')) {
      app
        .db()
        .newQuery(`
        DELETE FROM defects
        WHERE is_simulation = 1
      `)
        .execute()
    }

    // 4. Also ensure any leftover simulated assembly_orders are deleted
    if (app.hasTable('assembly_orders')) {
      app
        .db()
        .newQuery(`
        DELETE FROM assembly_orders
        WHERE is_simulation = 1
      `)
        .execute()
    }
  },
  (app) => {
    // Irreversible data wipe
  },
)
