migrate(
  (app) => {
    // 1. Create defect_photos collection
    const defectsCol = app.findCollectionByNameOrId('defects')

    try {
      app.findCollectionByNameOrId('defect_photos')
    } catch (_) {
      const photosCol = new Collection({
        name: 'defect_photos',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead' || @request.auth.role = 'worker')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'supervisor' || @request.auth.role = 'team_lead')",
        fields: [
          {
            name: 'defect',
            type: 'relation',
            required: true,
            collectionId: defectsCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'photo',
            type: 'file',
            required: true,
            maxSelect: 1,
            maxSize: 10485760, // 10MB
            mimeTypes: [
              'image/jpeg',
              'image/png',
              'image/webp',
              'image/gif',
              'image/heic',
              'image/heif',
            ],
            thumbs: ['100x100', '400x300', '800x600'],
          },
          {
            name: 'caption',
            type: 'text',
            required: false,
          },
          {
            name: 'recorded_by',
            type: 'text',
            required: false,
          },
          {
            name: 'is_simulation',
            type: 'bool',
            required: false,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_defect_photos_defect ON defect_photos (defect)',
          'CREATE INDEX idx_defect_photos_created ON defect_photos (created)',
        ],
      })
      app.save(photosCol)
    }

    // 2. Add optional photo field to scrap_records collection
    const scrapCol = app.findCollectionByNameOrId('scrap_records')
    if (!scrapCol.fields.getByName('photo')) {
      scrapCol.fields.add(
        new FileField({
          name: 'photo',
          required: false,
          maxSelect: 1,
          maxSize: 10485760, // 10MB
          mimeTypes: [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
            'image/heic',
            'image/heif',
          ],
          thumbs: ['100x100', '400x300', '800x600'],
        }),
      )
      app.save(scrapCol)
    }
  },
  (app) => {
    try {
      const photosCol = app.findCollectionByNameOrId('defect_photos')
      app.delete(photosCol)
    } catch (_) {}

    try {
      const scrapCol = app.findCollectionByNameOrId('scrap_records')
      if (scrapCol.fields.getByName('photo')) {
        scrapCol.fields.removeByName('photo')
        app.save(scrapCol)
      }
    } catch (_) {}
  },
)
