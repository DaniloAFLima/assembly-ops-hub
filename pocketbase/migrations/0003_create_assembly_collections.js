migrate(
  (app) => {
    // 1. assembly_orders collection
    const ordersCollection = new Collection({
      name: 'assembly_orders',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'order_id', type: 'text', required: true },
        { name: 'bike_model', type: 'text', required: true },
        { name: 'customer_name', type: 'text' },
        { name: 'quantity', type: 'number', required: true, min: 1 },
        {
          name: 'priority',
          type: 'select',
          required: true,
          values: ['high', 'medium', 'low'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pending', 'in_progress', 'completed', 'delivered'],
          maxSelect: 1,
        },
        {
          name: 'stage',
          type: 'select',
          required: true,
          values: [
            'parts_receiving',
            'frame_assembly',
            'electrical_wiring',
            'quality_control',
            'final_packaging',
          ],
          maxSelect: 1,
        },
        { name: 'assigned_workstation', type: 'text' },
        { name: 'estimated_completion', type: 'date' },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_assembly_orders_order_id ON assembly_orders (order_id)',
        'CREATE INDEX idx_assembly_orders_status ON assembly_orders (status)',
        'CREATE INDEX idx_assembly_orders_stage ON assembly_orders (stage)',
        'CREATE INDEX idx_assembly_orders_priority ON assembly_orders (priority)',
        'CREATE INDEX idx_assembly_orders_created ON assembly_orders (created)',
      ],
    })
    app.save(ordersCollection)

    // 2. inventory_parts collection
    const partsCollection = new Collection({
      name: 'inventory_parts',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'part_name', type: 'text', required: true },
        { name: 'sku', type: 'text', required: true },
        {
          name: 'category',
          type: 'select',
          required: true,
          values: ['frame', 'motor', 'battery', 'electronics', 'wheels', 'brakes', 'accessories'],
          maxSelect: 1,
        },
        { name: 'quantity', type: 'number', required: true, min: 0 },
        { name: 'min_threshold', type: 'number', required: true, min: 0 },
        { name: 'unit', type: 'text', required: true },
        { name: 'station_location', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_inventory_parts_sku ON inventory_parts (sku)',
        'CREATE INDEX idx_inventory_parts_category ON inventory_parts (category)',
        'CREATE INDEX idx_inventory_parts_quantity ON inventory_parts (quantity)',
      ],
    })
    app.save(partsCollection)

    // 3. workstations collection
    const workstationsCollection = new Collection({
      name: 'workstations',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'station_type',
          type: 'select',
          required: true,
          values: [
            'parts_receiving',
            'frame_assembly',
            'electrical_wiring',
            'quality_control',
            'final_packaging',
          ],
          maxSelect: 1,
        },
        { name: 'operator_name', type: 'text' },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['operational', 'maintenance', 'offline'],
          maxSelect: 1,
        },
        { name: 'capacity_percentage', type: 'number', min: 0, max: 100 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_workstations_name ON workstations (name)'],
    })
    app.save(workstationsCollection)
  },
  (app) => {
    try {
      const o = app.findCollectionByNameOrId('assembly_orders')
      app.delete(o)
    } catch (_) {}
    try {
      const p = app.findCollectionByNameOrId('inventory_parts')
      app.delete(p)
    } catch (_) {}
    try {
      const w = app.findCollectionByNameOrId('workstations')
      app.delete(w)
    } catch (_) {}
  },
)
