migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('work_instructions')

    // 1. Add key_point field (TWI attention point: torque, connection feedback, etc.)
    if (!col.fields.getByName('key_point')) {
      col.fields.add(
        new TextField({
          name: 'key_point',
          required: false,
        }),
      )
    }

    // 2. Add photos field (multiple image upload, max 10MB per photo, up to 10 photos)
    if (!col.fields.getByName('photos')) {
      col.fields.add(
        new FileField({
          name: 'photos',
          maxSelect: 10,
          maxSize: 10485760, // 10MB
          mimeTypes: [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/heic',
            'image/heif',
            'image/jpg',
          ],
        }),
      )
    }

    // 3. Add photo_captions JSON field to store optional per-photo captions: { [filenameOrIndex]: string } or string[]
    if (!col.fields.getByName('photo_captions')) {
      col.fields.add(
        new JSONField({
          name: 'photo_captions',
          maxSize: 1048576,
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('work_instructions')
      if (col.fields.getByName('key_point')) {
        col.fields.removeByName('key_point')
      }
      if (col.fields.getByName('photos')) {
        col.fields.removeByName('photos')
      }
      if (col.fields.getByName('photo_captions')) {
        col.fields.removeByName('photo_captions')
      }
      app.save(col)
    } catch (_) {}
  },
)
