migrate(
  (app) => {
    // 1. Update users collection access rules to allow supervisors/team leads to list and manage users
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.createRule =
      "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')"
    users.updateRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'supervisor')"
    users.deleteRule = "@request.auth.id != '' && @request.auth.role = 'supervisor'"
    app.save(users)

    // 2. Create system_settings collection
    const settingsCol = new Collection({
      name: 'system_settings',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'supervisor'",
      fields: [
        { name: 'key', type: 'text', required: true },
        { name: 'company_name', type: 'text' },
        { name: 'site_name', type: 'text' },
        { name: 'daily_production_target', type: 'number', min: 1 },
        { name: 'defect_alert_threshold', type: 'number', min: 0 },
        { name: 'low_stock_threshold', type: 'number', min: 0 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_system_settings_key ON system_settings (key)'],
    })
    app.save(settingsCol)

    // Seed default settings record
    try {
      const savedCol = app.findCollectionByNameOrId('system_settings')
      const record = new Record(savedCol)
      record.set('key', 'default')
      record.set('company_name', 'EcoRide AB')
      record.set('site_name', 'Gothenburg Assembly Plant')
      record.set('daily_production_target', 45)
      record.set('defect_alert_threshold', 5)
      record.set('low_stock_threshold', 10)
      app.save(record)
    } catch (_) {}
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('system_settings')
      app.delete(col)
    } catch (_) {}

    try {
      const users = app.findCollectionByNameOrId('_pb_users_auth_')
      users.listRule = 'id = @request.auth.id'
      users.viewRule = 'id = @request.auth.id'
      users.createRule = ''
      users.updateRule = 'id = @request.auth.id'
      users.deleteRule = 'id = @request.auth.id'
      app.save(users)
    } catch (_) {}
  },
)
