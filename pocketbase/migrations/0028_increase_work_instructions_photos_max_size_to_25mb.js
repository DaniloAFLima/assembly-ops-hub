migrate(
  (app) => {
    // 1. Update work_instructions photos field to 25MB (26214400 bytes)
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    const wiPhotosField = wiCol.fields.getByName('photos')
    if (wiPhotosField) {
      wiPhotosField.maxSize = 26214400 // 25MB
      app.save(wiCol)
    }

    // 2. Update instruction_steps photo field to 25MB (26214400 bytes)
    const stepsCol = app.findCollectionByNameOrId('instruction_steps')
    const stepPhotoField = stepsCol.fields.getByName('photo')
    if (stepPhotoField) {
      stepPhotoField.maxSize = 26214400 // 25MB
      app.save(stepsCol)
    }
  },
  (app) => {
    try {
      const wiCol = app.findCollectionByNameOrId('work_instructions')
      const wiPhotosField = wiCol.fields.getByName('photos')
      if (wiPhotosField) {
        wiPhotosField.maxSize = 10485760 // 10MB
        app.save(wiCol)
      }
    } catch (_) {}

    try {
      const stepsCol = app.findCollectionByNameOrId('instruction_steps')
      const stepPhotoField = stepsCol.fields.getByName('photo')
      if (stepPhotoField) {
        stepPhotoField.maxSize = 10485760 // 10MB
        app.save(stepsCol)
      }
    } catch (_) {}
  },
)
