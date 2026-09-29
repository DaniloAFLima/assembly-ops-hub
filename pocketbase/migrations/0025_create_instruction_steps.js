migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('instruction_steps')
      return
    } catch (_) {}

    const workInstructionsCol = app.findCollectionByNameOrId('work_instructions')

    const instructionStepsCol = new Collection({
      name: 'instruction_steps',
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
          name: 'instruction',
          type: 'relation',
          required: true,
          collectionId: workInstructionsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'step_number',
          type: 'number',
          required: true,
          onlyInt: true,
          min: 1,
        },
        {
          name: 'text',
          type: 'text',
          required: true,
        },
        {
          name: 'photo',
          type: 'file',
          maxSelect: 1,
          maxSize: 10485760, // 10MB
          mimeTypes: [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/heic',
            'image/heif',
            'image/jpg',
          ],
        },
        {
          name: 'photo_caption',
          type: 'text',
        },
        {
          name: 'key_point',
          type: 'text',
        },
        {
          name: 'reason',
          type: 'text',
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_instruction_steps_instruction ON instruction_steps (instruction)',
        'CREATE INDEX idx_instruction_steps_order ON instruction_steps (instruction, step_number)',
      ],
    })

    app.save(instructionStepsCol)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('instruction_steps')
      app.delete(col)
    } catch (_) {}
  },
)
