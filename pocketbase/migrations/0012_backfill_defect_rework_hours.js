migrate(
  (app) => {
    const HOURLY_RATE_SEK = 172.62

    // Helper to extract rework hours from defect description or observations
    function extractHours(text) {
      if (!text || typeof text !== 'string') return 0

      // Pattern 1: "Required 0.5h rework" or "Required 1h rework" or "Required 2.5 hours rework"
      const match1 = text.match(/Required\s+([\d.]+)\s*h(?:ours?)?\s+rework/i)
      if (match1 && match1[1]) {
        const val = parseFloat(match1[1])
        if (!isNaN(val) && val > 0) return val
      }

      // Pattern 2: "1h rework logged" or "0.5h rework logged"
      const match2 = text.match(/([\d.]+)\s*h(?:ours?)?\s+rework\s+logged/i)
      if (match2 && match2[1]) {
        const val = parseFloat(match2[1])
        if (!isNaN(val) && val > 0) return val
      }

      // Pattern 3: "(0.5h @ 172.62 SEK/h)" or "(1h @ ...)"
      const match3 = text.match(/\(([\d.]+)\s*h(?:ours?)?\s*@/i)
      if (match3 && match3[1]) {
        const val = parseFloat(match3[1])
        if (!isNaN(val) && val > 0) return val
      }

      // Pattern 4: Generic "rework performed successfully in 0.5h" or "in 4h"
      const match4 = text.match(/in\s+([\d.]+)\s*h(?:ours?)?(?:\.|\s|$)/i)
      if (match4 && match4[1]) {
        const val = parseFloat(match4[1])
        if (!isNaN(val) && val > 0) return val
      }

      return 0
    }

    // Find defects where rework_hours is 0 or null
    // Filter can check rework_hours <= 0 or rework_hours = null
    const defects = app.findRecordsByFilter(
      'defects',
      'rework_hours = null || rework_hours <= 0',
      'created',
      5000,
      0,
    )

    for (let i = 0; i < defects.length; i++) {
      const record = defects[i]
      const desc = record.getString('description')
      const obs = record.getString('observations')
      const resNotes = record.getString('resolution_notes')

      let hours = extractHours(desc)
      if (hours <= 0) {
        hours = extractHours(obs)
      }
      if (hours <= 0) {
        hours = extractHours(resNotes)
      }

      // If hours could not be extracted, leave as is
      if (hours <= 0) {
        continue
      }

      const cost = hours * HOURLY_RATE_SEK
      record.set('rework_hours', hours)
      record.set('rework_cost_sek', cost)

      const status = record.getString('status')
      const resolvedAt = record.getString('resolved_at')
      const resEndedAt = record.getString('resolution_ended_at')

      // Para os que têm status resolved e resolution_ended_at vazio mas resolved_at preenchido:
      // resolution_ended_at = resolved_at
      // resolution_started_at = resolved_at menos as horas extraídas
      if (status === 'resolved' && resolvedAt && (!resEndedAt || resEndedAt.trim() === '')) {
        record.set('resolution_ended_at', resolvedAt)
        try {
          const resolvedDate = new Date(resolvedAt)
          const startedDate = new Date(resolvedDate.getTime() - hours * 60 * 60 * 1000)
          record.set('resolution_started_at', startedDate.toISOString())
        } catch (_) {
          // Keep as is if date parse fails
        }
      }

      app.save(record)
    }
  },
  (app) => {
    // Reversible backfill migration (no-op or leave data intact)
  },
)
