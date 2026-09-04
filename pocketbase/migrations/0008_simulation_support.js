migrate(
  (app) => {
    // 1. Add is_simulation boolean field to assembly_orders
    const ordersCol = app.findCollectionByNameOrId('assembly_orders')
    if (!ordersCol.fields.getByName('is_simulation')) {
      ordersCol.fields.add(
        new BoolField({
          name: 'is_simulation',
          required: false,
        }),
      )
      ordersCol.addIndex('idx_assembly_orders_is_simulation', false, 'is_simulation', '')
      app.save(ordersCol)
    }

    // 2. Add is_simulation boolean field to defects
    const defectsCol = app.findCollectionByNameOrId('defects')
    if (!defectsCol.fields.getByName('is_simulation')) {
      defectsCol.fields.add(
        new BoolField({
          name: 'is_simulation',
          required: false,
        }),
      )
      defectsCol.addIndex('idx_defects_is_simulation', false, 'is_simulation', '')
      app.save(defectsCol)
    }

    // 3. Create simulation_runs collection
    try {
      app.findCollectionByNameOrId('simulation_runs')
    } catch (_) {
      const runsCol = new Collection({
        name: 'simulation_runs',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
        fields: [
          { name: 'params', type: 'json' },
          { name: 'total_units', type: 'number', required: true, min: 0 },
          { name: 'total_defects', type: 'number', required: true, min: 0 },
          { name: 'total_rework_hours', type: 'number', required: true, min: 0 },
          { name: 'total_cost_sek', type: 'number', required: true, min: 0 },
          { name: 'standard_units', type: 'number', required: true, min: 0 },
          { name: 'loader_units', type: 'number', required: true, min: 0 },
          { name: 'start_date', type: 'date', required: true },
          { name: 'end_date', type: 'date', required: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_simulation_runs_created ON simulation_runs (created)'],
      })
      app.save(runsCol)
    }
  },
  (app) => {
    try {
      const runsCol = app.findCollectionByNameOrId('simulation_runs')
      app.delete(runsCol)
    } catch (_) {}

    try {
      const ordersCol = app.findCollectionByNameOrId('assembly_orders')
      ordersCol.removeIndex('idx_assembly_orders_is_simulation')
      ordersCol.fields.removeByName('is_simulation')
      app.save(ordersCol)
    } catch (_) {}

    try {
      const defectsCol = app.findCollectionByNameOrId('defects')
      defectsCol.removeIndex('idx_defects_is_simulation')
      defectsCol.fields.removeByName('is_simulation')
      app.save(defectsCol)
    } catch (_) {}
  },
)
