migrate(
  (app) => {
    // 1. Add role & monthly salary to users collection if not present
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (!users.fields.getByName('role')) {
      users.fields.add(
        new SelectField({
          name: 'role',
          values: ['supervisor', 'team_lead', 'worker'],
          maxSelect: 1,
          required: false,
        }),
      )
    }
    if (!users.fields.getByName('salary_monthly')) {
      users.fields.add(
        new NumberField({
          name: 'salary_monthly',
          required: false,
        }),
      )
    }
    app.save(users)

    // Update Danilo Lima to supervisor role
    try {
      const danilo = app.findAuthRecordByEmail('_pb_users_auth_', 'danilolima45@hotmail.com')
      danilo.set('role', 'supervisor')
      danilo.set('salary_monthly', 42000)
      app.save(danilo)
    } catch (_) {}

    // 2. bike_models collection
    const bikeModelsCol = new Collection({
      name: 'bike_models',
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
        { name: 'name', type: 'text', required: true },
        { name: 'brand', type: 'text', required: true },
        { name: 'year', type: 'number', required: true, onlyInt: true },
        { name: 'category', type: 'text' },
        { name: 'driveline', type: 'text' },
        { name: 'motor_type', type: 'text' },
        { name: 'brake_type', type: 'text' },
        { name: 'price_sek', type: 'number' },
        { name: 'description', type: 'text' },
        { name: 'image_url', type: 'text' },
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_bike_models_name ON bike_models (name)',
        'CREATE INDEX idx_bike_models_brand ON bike_models (brand)',
        'CREATE INDEX idx_bike_models_active ON bike_models (active)',
      ],
    })
    app.save(bikeModelsCol)

    const savedBikeModelsCol = app.findCollectionByNameOrId('bike_models')

    // 3. components_bom collection
    const bomCol = new Collection({
      name: 'components_bom',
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
          name: 'bike_model',
          type: 'relation',
          required: true,
          collectionId: savedBikeModelsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        {
          name: 'category',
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
        { name: 'part_number', type: 'text' },
        { name: 'quantity', type: 'number', required: true, min: 1, onlyInt: true },
        { name: 'unit_cost_sek', type: 'number' },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_bom_bike_model ON components_bom (bike_model)',
        'CREATE INDEX idx_bom_category ON components_bom (category)',
      ],
    })
    app.save(bomCol)

    // 4. defects collection
    const ordersCol = app.findCollectionByNameOrId('assembly_orders')
    const defectsCol = new Collection({
      name: 'defects',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
      fields: [
        {
          name: 'order',
          type: 'relation',
          collectionId: ordersCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'serial_number', type: 'text' },
        { name: 'title', type: 'text', required: true },
        {
          name: 'defect_type',
          type: 'select',
          required: true,
          values: ['manufacturing', 'assembly', 'other'],
          maxSelect: 1,
        },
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
        {
          name: 'severity',
          type: 'select',
          required: true,
          values: ['low', 'medium', 'high', 'critical'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['open', 'in_review', 'resolved', 'scrapped'],
          maxSelect: 1,
        },
        { name: 'description', type: 'text', required: true },
        { name: 'observations', type: 'text' },
        { name: 'scrap_cost_sek', type: 'number', min: 0 },
        { name: 'resolution_notes', type: 'text' },
        { name: 'reported_by', type: 'text' },
        { name: 'assigned_to', type: 'text' },
        { name: 'resolved_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_defects_severity ON defects (severity)',
        'CREATE INDEX idx_defects_status ON defects (status)',
        'CREATE INDEX idx_defects_component ON defects (component)',
        'CREATE INDEX idx_defects_defect_type ON defects (defect_type)',
      ],
    })
    app.save(defectsCol)
  },
  (app) => {
    try {
      const d = app.findCollectionByNameOrId('defects')
      app.delete(d)
    } catch (_) {}
    try {
      const b = app.findCollectionByNameOrId('components_bom')
      app.delete(b)
    } catch (_) {}
    try {
      const m = app.findCollectionByNameOrId('bike_models')
      app.delete(m)
    } catch (_) {}
  },
)
