migrate(
  (app) => {
    // 1. Add resolution time & rework fields to defects collection
    const defectsCol = app.findCollectionByNameOrId('defects')

    if (!defectsCol.fields.getByName('resolution_started_at')) {
      defectsCol.fields.add(
        new DateField({
          name: 'resolution_started_at',
          required: false,
        }),
      )
    }

    if (!defectsCol.fields.getByName('resolution_ended_at')) {
      defectsCol.fields.add(
        new DateField({
          name: 'resolution_ended_at',
          required: false,
        }),
      )
    }

    if (!defectsCol.fields.getByName('rework_hours')) {
      defectsCol.fields.add(
        new NumberField({
          name: 'rework_hours',
          min: 0,
          required: false,
        }),
      )
    }

    if (!defectsCol.fields.getByName('rework_cost_sek')) {
      defectsCol.fields.add(
        new NumberField({
          name: 'rework_cost_sek',
          min: 0,
          required: false,
        }),
      )
    }

    app.save(defectsCol)

    // 2. Create scrap_records collection
    const ordersCol = app.findCollectionByNameOrId('assembly_orders')
    const savedDefectsCol = app.findCollectionByNameOrId('defects')

    try {
      app.findCollectionByNameOrId('scrap_records')
    } catch (_) {
      const scrapCol = new Collection({
        name: 'scrap_records',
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
          {
            name: 'component',
            type: 'select',
            required: true,
            values: [
              'frame',
              'motor',
              'battery',
              'brakes',
              'transmission',
              'wheels',
              'electronics',
              'other',
            ],
            maxSelect: 1,
          },
          { name: 'quantity', type: 'number', required: true, min: 1 },
          {
            name: 'reason',
            type: 'select',
            required: true,
            values: ['damaged', 'obsolete', 'received_damaged', 'production_scrap', 'other'],
            maxSelect: 1,
          },
          { name: 'material_cost_sek', type: 'number', min: 0, required: true },
          { name: 'notes', type: 'text' },
          {
            name: 'assembly_order',
            type: 'relation',
            collectionId: ordersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          {
            name: 'defect',
            type: 'relation',
            collectionId: savedDefectsCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'recorded_by', type: 'text' },
          { name: 'is_simulation', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_scrap_component ON scrap_records (component)',
          'CREATE INDEX idx_scrap_reason ON scrap_records (reason)',
          'CREATE INDEX idx_scrap_is_simulation ON scrap_records (is_simulation)',
          'CREATE INDEX idx_scrap_created ON scrap_records (created)',
        ],
      })
      app.save(scrapCol)
    }
  },
  (app) => {
    try {
      const s = app.findCollectionByNameOrId('scrap_records')
      app.delete(s)
    } catch (_) {}

    try {
      const defectsCol = app.findCollectionByNameOrId('defects')
      if (defectsCol.fields.getByName('resolution_started_at')) {
        defectsCol.fields.removeByName('resolution_started_at')
      }
      if (defectsCol.fields.getByName('resolution_ended_at')) {
        defectsCol.fields.removeByName('resolution_ended_at')
      }
      if (defectsCol.fields.getByName('rework_hours')) {
        defectsCol.fields.removeByName('rework_hours')
      }
      if (defectsCol.fields.getByName('rework_cost_sek')) {
        defectsCol.fields.removeByName('rework_cost_sek')
      }
      app.save(defectsCol)
    } catch (_) {}
  },
)
