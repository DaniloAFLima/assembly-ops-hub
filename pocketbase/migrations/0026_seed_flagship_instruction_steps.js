migrate(
  (app) => {
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    const stepsCol = app.findCollectionByNameOrId('instruction_steps')

    // Find the existing instruction or create the showcase instruction
    let wi
    try {
      wi = app.findFirstRecordByData(
        'work_instructions',
        'title',
        'Attach the cargo box to the frame',
      )
    } catch (_) {
      // If not found by exact title, take first instruction
      try {
        const list = app.findRecordsByFilter('work_instructions', '', '-created', 1, 0)
        if (list.length > 0) {
          wi = list[0]
        }
      } catch (_) {}
    }

    if (!wi) return

    // Ensure TWI steps are seeded for this flagship instruction
    // Step 1: Pre-position hook & alignment
    try {
      app.findFirstRecordByData(
        'instruction_steps',
        'text',
        'Hang the pre-assembled frame onto the hook',
      )
    } catch (_) {
      const step1 = new Record(stepsCol)
      step1.set('instruction', wi.id)
      step1.set('step_number', 1)
      step1.set('text', 'Hang the pre-assembled frame onto the suspension hook')
      step1.set(
        'photo_caption',
        'Alinhamento do gancho de suspensão com ponto de ancoragem do quadro',
      )
      step1.set('key_point', 'Trava do gancho deve fechar com clique auditivo')
      step1.set('reason', 'Evita queda acidental do quadro durante manuseio da caixa de carga')
      app.save(step1)
    }

    // Step 2: Bring box and central pivot alignment (with full TWI Key Point + Reason)
    try {
      app.findFirstRecordByData(
        'instruction_steps',
        'text',
        'Position the cargo box and align central pivot',
      )
    } catch (_) {
      const step2 = new Record(stepsCol)
      step2.set('instruction', wi.id)
      step2.set('step_number', 2)
      step2.set('text', 'Position the cargo box and align central pivot')
      step2.set('photo_caption', 'Pivô central alinhado na bucha de bronze sinterizado')
      step2.set(
        'key_point',
        'Torque 14 Nm com torquímetro calibrado; aplicar trava-rosca médio (azul)',
      )
      step2.set(
        'reason',
        'Garante rigidez torsional sem travar a articulação da direção e evita folga no cubo',
      )
      app.save(step2)
    }

    // Step 3: Secure secondary fasteners and verify clearance
    try {
      app.findFirstRecordByData(
        'instruction_steps',
        'text',
        'Tighten the lower cross-bolts and verify wheel clearance',
      )
    } catch (_) {
      const step3 = new Record(stepsCol)
      step3.set('instruction', wi.id)
      step3.set('step_number', 3)
      step3.set('text', 'Tighten the lower cross-bolts and verify wheel clearance')
      step3.set('photo_caption', 'Folga mínima de 15 mm entre caixa e pneus dianteiros')
      step3.set(
        'key_point',
        'Girar guidão de batente a batente: verificar ausência de atrito no chicote',
      )
      step3.set(
        'reason',
        'Previne rompimento prematuro da fiação dos faróis e freios em curvas fechadas',
      )
      app.save(step3)
    }
  },
  (app) => {
    try {
      // Revert if needed
      const stepsCol = app.findCollectionByNameOrId('instruction_steps')
      const records = app.findRecordsByFilter('instruction_steps', "text ~ 'cargo'", '', 10, 0)
      for (const r of records) {
        app.delete(r)
      }
    } catch (_) {}
  },
)
