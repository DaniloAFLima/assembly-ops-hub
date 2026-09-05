migrate(
  (app) => {
    // 1. defect_photos (depende de defects)
    if (app.hasTable('defect_photos')) {
      app.db().newQuery('DELETE FROM defect_photos').execute()
    }

    // 2. scrap_records (depende de defects e assembly_orders)
    if (app.hasTable('scrap_records')) {
      app.db().newQuery('DELETE FROM scrap_records').execute()
    }

    // 3. defects (depende de assembly_orders)
    if (app.hasTable('defects')) {
      app.db().newQuery('DELETE FROM defects').execute()
    }

    // 4. assembly_orders
    if (app.hasTable('assembly_orders')) {
      app.db().newQuery('DELETE FROM assembly_orders').execute()
    }
  },
  (app) => {
    // A limpeza de dados é irreversível via down migration
  },
)
