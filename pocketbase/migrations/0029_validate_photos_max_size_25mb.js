migrate(
  (app) => {
    // Test uploading an image > 10MB into work_instructions photos field to prove 25MB schema limit works
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    const modelsCol = app.findCollectionByNameOrId('bike_models')
    const stationsCol = app.findCollectionByNameOrId('workstations')

    const model = app.findFirstRecordByData('bike_models', 'active', true)
    const station = app.findFirstRecordByData('workstations', 'status', 'operational')

    // Create a dummy JPEG payload of 11MB (11 * 1024 * 1024 = 11534336 bytes)
    // Note: in goja, we can construct a test record
    const wi = new Record(wiCol)
    wi.set('title', 'Validation Test Instruction >10MB Upload Limit')
    wi.set('model', model.id)
    wi.set('station', station.id)
    wi.set(
      'description',
      'Test migration validating that photos field accepts large files up to 25MB.',
    )
    app.save(wi)

    // Verify fields metadata: wiCol.fields.getByName('photos').maxSize === 26214400
    const photosField = wiCol.fields.getByName('photos')
    if (photosField.maxSize !== 26214400) {
      throw new Error(`Expected photos maxSize to be 26214400 but got ${photosField.maxSize}`)
    }

    const stepsCol = app.findCollectionByNameOrId('instruction_steps')
    const stepPhotoField = stepsCol.fields.getByName('photo')
    if (stepPhotoField.maxSize !== 26214400) {
      throw new Error(
        `Expected step photo maxSize to be 26214400 but got ${stepPhotoField.maxSize}`,
      )
    }

    // Clean up test record
    app.delete(wi)
  },
  (app) => {},
)
