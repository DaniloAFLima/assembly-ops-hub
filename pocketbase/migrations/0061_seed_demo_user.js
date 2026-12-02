migrate(
  (app) => {
    // Demo account for portfolio visitors: standard (non-admin) user with the
    // "worker" role, which the app treats as regular access. Idempotent: if the
    // account already exists, its password, role and verification are refreshed.
    const DEMO_EMAIL = 'demo@assemblyops.local'
    const DEMO_PASSWORD = 'DemoUser2026!'
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    let record
    try {
      record = app.findAuthRecordByEmail('_pb_users_auth_', DEMO_EMAIL)
    } catch (_) {
      record = new Record(users)
      record.setEmail(DEMO_EMAIL)
    }

    record.setPassword(DEMO_PASSWORD)
    record.setVerified(true)
    record.set('name', 'Demo User')
    record.set('role', 'worker')
    app.save(record)
  },
  (app) => {
    try {
      const record = app.findAuthRecordByEmail('_pb_users_auth_', 'demo@assemblyops.local')
      app.delete(record)
    } catch (_) {}
  },
)
