migrate(
  (app) => {
    // 1. Clean work_instructions: remove Portuguese key_point and Portuguese photo_captions
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    try {
      const records = app.findRecordsByFilter('work_instructions', '', '', 100, 0)
      for (const wi of records) {
        let changed = false
        // Remove Portuguese key_point or fake specs
        if (
          wi.get('key_point') &&
          (wi.get('key_point').includes('Torque 14 Nm') ||
            wi.get('key_point').includes('torquímetro') ||
            wi.get('key_point').includes('pivô'))
        ) {
          wi.set('key_point', '')
          changed = true
        }

        // Clean any Portuguese photo captions in json field
        const captions = wi.get('photo_captions')
        if (captions && typeof captions === 'object') {
          let captionsChanged = false
          const newCaptions = { ...captions }
          for (const key of Object.keys(newCaptions)) {
            const val = String(newCaptions[key] || '')
            if (
              val.includes('Alinhamento') ||
              val.includes('Encaixe') ||
              val.includes('quadro') ||
              val.includes('segurança')
            ) {
              delete newCaptions[key]
              captionsChanged = true
            }
          }
          if (captionsChanged) {
            wi.set('photo_captions', newCaptions)
            changed = true
          }
        }

        if (changed) {
          app.save(wi)
        }
      }
    } catch (_) {}

    // 2. Clean instruction_steps: remove Portuguese key_point, reason, photo_caption
    // Retain step_number and clear English action title (step.text) so user can input their real specs
    const stepsCol = app.findCollectionByNameOrId('instruction_steps')
    try {
      const steps = app.findRecordsByFilter('instruction_steps', '', '', 100, 0)
      for (const st of steps) {
        let stepChanged = false

        // Check key_point for Portuguese or fake specs
        const kp = st.getString('key_point') || ''
        if (
          kp.includes('Trava') ||
          kp.includes('Torque 14 Nm') ||
          kp.includes('Girar guidão') ||
          kp.includes('batente') ||
          kp.includes('chicote') ||
          kp.includes('torquímetro')
        ) {
          st.set('key_point', '')
          stepChanged = true
        }

        // Check reason for Portuguese
        const reason = st.getString('reason') || ''
        if (
          reason.includes('Evita') ||
          reason.includes('Garante') ||
          reason.includes('Previne') ||
          reason.includes('quadro') ||
          reason.includes('fiação')
        ) {
          st.set('reason', '')
          stepChanged = true
        }

        // Check photo_caption for Portuguese
        const caption = st.getString('photo_caption') || ''
        if (
          caption.includes('Alinhamento') ||
          caption.includes('Pivô') ||
          caption.includes('Folga') ||
          caption.includes('quadro') ||
          caption.includes('pneus')
        ) {
          st.set('photo_caption', '')
          stepChanged = true
        }

        if (stepChanged) {
          app.save(st)
        }
      }
    } catch (_) {}
  },
  (app) => {
    // No-op revert
  },
)
