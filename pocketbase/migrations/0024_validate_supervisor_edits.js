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
      wi.set(
        'key_point',
        'Torque 14 Nm com torquímetro calibrado. Verificar trava mecânica do pivô central antes de liberar a fixação.',
      )
      wi.set('photo_captions', {
        'step1.jpg': 'Alinhamento do gancho de suspensão com o ponto de ancoragem do quadro',
        'step2.jpg': 'Encaixe do pivô central com trava de segurança em posição fechada',
      })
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
