migrate(
  (app) => {
    // Busca a instrução flagship 'Handlebar Installation, Height Adjustment, and Hydraulic Brake Setup'
    let inst
    try {
      inst = app.findFirstRecordByData(
        'work_instructions',
        'title',
        'Handlebar Installation, Height Adjustment, and Hydraulic Brake Setup',
      )
    } catch (_) {
      try {
        const rows = app.findRecordsByFilter('work_instructions', '', '-created', 1, 0)
        if (rows.length > 0) inst = rows[0]
      } catch (err) {
        console.warn('No work instruction found to add annotation validation:', err)
        return
      }
    }

    if (!inst) return

    const photosRaw = inst.getStringSlice('photos') || []
    if (photosRaw.length === 0) return

    const firstPhoto = photosRaw[0]

    // Criar marcações reais com seta (arrow) e círculo (circle)
    const annotationsList = [
      {
        id: 'ann_val_arrow_1',
        type: 'arrow',
        color: 'green',
        x: 48.5,
        y: 35.2,
      },
      {
        id: 'ann_val_circle_2',
        type: 'circle',
        color: 'black',
        x: 62.1,
        y: 44.8,
      },
    ]

    // Normalizado de forma resiliente tanto por nome do arquivo quanto por índice posicional '0'
    const annotationsMap = {
      0: annotationsList,
      [firstPhoto]: annotationsList,
    }

    inst.set('photo_annotations', annotationsMap)
    app.save(inst)
  },
  (app) => {
    // no-op revert
  },
)
