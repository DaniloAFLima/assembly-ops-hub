migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('work_instructions')
      return
    } catch (_) {}

    const bikeModelsCol = app.findCollectionByNameOrId('bike_models')
    const workstationsCol = app.findCollectionByNameOrId('workstations')

    const workInstructionsCol = new Collection({
      name: 'work_instructions',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        {
          name: 'model',
          type: 'relation',
          collectionId: bikeModelsCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'station',
          type: 'relation',
          collectionId: workstationsCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'video',
          type: 'file',
          maxSelect: 1,
          maxSize: 52428800,
          mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
        },
        { name: 'duration_seconds', type: 'number', min: 0 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_work_instructions_model ON work_instructions (model)',
        'CREATE INDEX idx_work_instructions_station ON work_instructions (station)',
        'CREATE INDEX idx_work_instructions_created ON work_instructions (created)',
      ],
    })
    app.save(workInstructionsCol)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('work_instructions')
      app.delete(col)
    } catch (_) {}
  },
)
