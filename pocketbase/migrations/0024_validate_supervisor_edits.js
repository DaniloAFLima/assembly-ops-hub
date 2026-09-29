migrate(
  (app) => {
    // 1. Rename workstation
    const ws = app.findCollectionByNameOrId('workstations')
    try {
      const station = app.findFirstRecordByData('workstations', 'name', 'Wheels Station')
      station.set('name', 'Station 06 — Wheels & Sub-assembly')
      app.save(station)
    } catch (_) {}

    // 2. Update existing work instruction with TWI key_point and photo_captions
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    try {
      const wi = app.findFirstRecordByData(
        'work_instructions',
        'title',
        'Attach the cargo box to the frame',
      )
      wi.set('key_point', '')
      wi.set('photo_captions', {})
      app.save(wi)
    } catch (_) {}
  },
  (app) => {
    try {
      const station = app.findFirstRecordByData(
        'workstations',
        'name',
        'Station 06 — Wheels & Sub-assembly',
      )
      station.set('name', 'Wheels Station')
      app.save(station)
    } catch (_) {}
  },
)
