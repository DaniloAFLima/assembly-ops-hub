migrate(
  (app) => {
    // Rebranding: replaces the brand name "EcoRide" with "Eco Bike" in user-visible text fields only.
    // Idempotent: a record is saved only when its text still contains the old name.
    // Any other field, and any URL (ecoride.com), is left untouched.
    const targets = [
      { collection: 'bike_models', fields: ['name', 'brand', 'description'] },
      { collection: 'assembly_orders', fields: ['bike_model', 'notes'] },
      { collection: 'inventory_parts', fields: ['name', 'description'] },
      { collection: 'workstations', fields: ['name', 'description'] },
      { collection: 'work_instructions', fields: ['title', 'description'] },
      { collection: 'system_settings', fields: ['company_name'] },
      { collection: 'menu_customizations', fields: ['default_label', 'custom_label'] },
    ]

    for (const target of targets) {
      let records = []
      try {
        records = app.findRecordsByFilter(target.collection, '', '', 1000, 0)
      } catch (_) {
        continue
      }

      for (const record of records) {
        let changed = false
        for (const field of target.fields) {
          const value = record.get(field)
          if (typeof value !== 'string') continue
          if (value.toLowerCase().indexOf('ecoride') === -1) continue
          const replaced = value.replace(/ecoride(?!\.com)/gi, 'Eco Bike')
          if (replaced !== value) {
            record.set(field, replaced)
            changed = true
          }
        }
        if (changed) {
          app.save(record)
        }
      }
    }
  },
  (app) => {
    // No-op revert: the old brand name is not restored automatically.
  },
)
