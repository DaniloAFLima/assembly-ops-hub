migrate(
  (app) => {
    // 1. Defect Types Collection (CRUD: create, rename, deactivate)
    const defectTypesCol = new Collection({
      name: 'defect_types',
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
        { name: 'key', type: 'text', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'is_active', type: 'bool' },
        { name: 'order_index', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_defect_types_key ON defect_types (key)',
        'CREATE INDEX idx_defect_types_active ON defect_types (is_active)',
      ],
    })
    app.save(defectTypesCol)

    // Seed default defect types
    const defaultDefectTypes = [
      {
        key: 'assembly',
        name: 'Assembly Workstation',
        description: 'Assembly error or installation mismatch on workstation',
        is_active: true,
        order_index: 1,
      },
      {
        key: 'manufacturing',
        name: 'Supplier / Manufacturing',
        description: 'Raw material defect or component supplier anomaly',
        is_active: true,
        order_index: 2,
      },
      {
        key: 'other',
        name: 'Other',
        description: 'Miscellaneous or unclassified issue',
        is_active: true,
        order_index: 3,
      },
    ]
    for (const dt of defaultDefectTypes) {
      try {
        const rec = new Record(defectTypesCol)
        rec.set('key', dt.key)
        rec.set('name', dt.name)
        rec.set('description', dt.description)
        rec.set('is_active', dt.is_active)
        rec.set('order_index', dt.order_index)
        app.save(rec)
      } catch (_) {}
    }

    // 2. Production Stages Collection
    const stagesCol = new Collection({
      name: 'production_stages',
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
        { name: 'key', type: 'text', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'step_number', type: 'number', required: true },
        { name: 'color', type: 'text' },
        { name: 'is_active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_production_stages_key ON production_stages (key)',
        'CREATE INDEX idx_production_stages_order ON production_stages (step_number)',
        'CREATE INDEX idx_production_stages_active ON production_stages (is_active)',
      ],
    })
    app.save(stagesCol)

    // Seed default production stages (matching existing assembly order stages for full compatibility)
    const defaultStages = [
      {
        key: 'parts_receiving',
        name: 'Parts Receiving',
        step_number: 1,
        color: '#000000',
        description: 'Initial receiving and inspection of frames, motors and BOM kits',
        is_active: true,
      },
      {
        key: 'frame_assembly',
        name: 'Frame Assembly',
        step_number: 2,
        color: '#262626',
        description: 'Mechanical mounting of frame, fork, bottom bracket and wheels',
        is_active: true,
      },
      {
        key: 'electrical_wiring',
        name: 'Electrical Wiring',
        step_number: 3,
        color: '#525252',
        description: 'Harness routing, controller, display, sensor and battery connection',
        is_active: true,
      },
      {
        key: 'quality_control',
        name: 'Quality Control',
        step_number: 4,
        color: '#737373',
        description: 'Full bench diagnostics, safety torque checks and firmware flashing',
        is_active: true,
      },
      {
        key: 'final_packaging',
        name: 'Final Packaging',
        step_number: 5,
        color: '#171717',
        description: 'Box assembly, user manual inclusion, charger packing and shipping label',
        is_active: true,
      },
    ]
    for (const st of defaultStages) {
      try {
        const rec = new Record(stagesCol)
        rec.set('key', st.key)
        rec.set('name', st.name)
        rec.set('step_number', st.step_number)
        rec.set('color', st.color)
        rec.set('description', st.description)
        rec.set('is_active', st.is_active)
        app.save(rec)
      } catch (_) {}
    }

    // 3. Order Priorities Collection
    const prioritiesCol = new Collection({
      name: 'order_priorities',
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
        { name: 'key', type: 'text', required: true },
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'color', type: 'text' },
        { name: 'order_index', type: 'number' },
        { name: 'is_active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_order_priorities_key ON order_priorities (key)',
        'CREATE INDEX idx_order_priorities_active ON order_priorities (is_active)',
      ],
    })
    app.save(prioritiesCol)

    // Seed default priorities (High, Medium, Low)
    const defaultPriorities = [
      {
        key: 'high',
        name: 'High',
        description: 'Urgent express delivery or critical rush batch',
        color: '#000000',
        order_index: 1,
        is_active: true,
      },
      {
        key: 'medium',
        name: 'Medium',
        description: 'Standard planned assembly batch',
        color: '#525252',
        order_index: 2,
        is_active: true,
      },
      {
        key: 'low',
        name: 'Low',
        description: 'Buffer stock or secondary production plan',
        color: '#a3a3a3',
        order_index: 3,
        is_active: true,
      },
    ]
    for (const pr of defaultPriorities) {
      try {
        const rec = new Record(prioritiesCol)
        rec.set('key', pr.key)
        rec.set('name', pr.name)
        rec.set('description', pr.description)
        rec.set('color', pr.color)
        rec.set('order_index', pr.order_index)
        rec.set('is_active', pr.is_active)
        app.save(rec)
      } catch (_) {}
    }

    // 4. Menu Customizations Collection (Rename sidebar items dynamically)
    const menuCol = new Collection({
      name: 'menu_customizations',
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
        { name: 'path', type: 'text', required: true },
        { name: 'default_label', type: 'text', required: true },
        { name: 'custom_label', type: 'text', required: true },
        { name: 'order_index', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_menu_custom_path ON menu_customizations (path)'],
    })
    app.save(menuCol)

    // Seed default navigation items
    const defaultNav = [
      { path: '/', default_label: 'Dashboard', custom_label: 'Dashboard', order_index: 1 },
      {
        path: '/work-instructions',
        default_label: 'Work Instructions',
        custom_label: 'Work Instructions',
        order_index: 2,
      },
      {
        path: '/orders',
        default_label: 'Assembly Orders',
        custom_label: 'Assembly Orders',
        order_index: 3,
      },
      {
        path: '/bike-models',
        default_label: 'Bike Models & BOM',
        custom_label: 'Bike Models & BOM',
        order_index: 4,
      },
      {
        path: '/defects',
        default_label: 'Defects & QC',
        custom_label: 'Defects & QC',
        order_index: 5,
      },
      {
        path: '/simulation',
        default_label: 'Production Sim',
        custom_label: 'Production Sim',
        order_index: 6,
      },
      {
        path: '/workstations',
        default_label: 'Workstations',
        custom_label: 'Workstations',
        order_index: 7,
      },
      { path: '/reports', default_label: 'Reports', custom_label: 'Reports', order_index: 8 },
      { path: '/settings', default_label: 'Settings', custom_label: 'Settings', order_index: 9 },
    ]
    for (const mn of defaultNav) {
      try {
        const rec = new Record(menuCol)
        rec.set('path', mn.path)
        rec.set('default_label', mn.default_label)
        rec.set('custom_label', mn.custom_label)
        rec.set('order_index', mn.order_index)
        app.save(rec)
      } catch (_) {}
    }
  },
  (app) => {
    try {
      const c4 = app.findCollectionByNameOrId('menu_customizations')
      app.delete(c4)
    } catch (_) {}
    try {
      const c3 = app.findCollectionByNameOrId('order_priorities')
      app.delete(c3)
    } catch (_) {}
    try {
      const c2 = app.findCollectionByNameOrId('production_stages')
      app.delete(c2)
    } catch (_) {}
    try {
      const c1 = app.findCollectionByNameOrId('defect_types')
      app.delete(c1)
    } catch (_) {}
  },
)
