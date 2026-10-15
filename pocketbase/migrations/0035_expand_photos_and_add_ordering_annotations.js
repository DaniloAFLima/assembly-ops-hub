migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('work_instructions')

    // 1. Expand photos maxSelect from 10 to 20
    const photosField = col.fields.getByName('photos')
    if (photosField) {
      photosField.maxSelect = 20
    }

    // 2. Add photo_order JSON field (array of filenames representing user-defined order)
    if (!col.fields.getByName('photo_order')) {
      col.fields.add(
        new JSONField({
          name: 'photo_order',
          maxSize: 1048576,
        }),
      )
    }

    // 3. Add photo_annotations JSON field:
    // Structure: Record<filename, Array<{ id: string, type: 'arrow' | 'circle', color: 'black' | 'green', x: number, y: number, label?: string }>>
    if (!col.fields.getByName('photo_annotations')) {
      col.fields.add(
        new JSONField({
          name: 'photo_annotations',
          maxSize: 2097152,
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('work_instructions')
      const photosField = col.fields.getByName('photos')
      if (photosField) {
        photosField.maxSelect = 10
      }
      if (col.fields.getByName('photo_order')) {
        col.fields.removeByName('photo_order')
      }
      if (col.fields.getByName('photo_annotations')) {
        col.fields.removeByName('photo_annotations')
      }
      app.save(col)
    } catch (_) {}
  },
)
