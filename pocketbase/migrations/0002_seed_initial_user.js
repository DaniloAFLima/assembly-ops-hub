migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'danilolima45@hotmail.com')
      return // Já existe
    } catch (_) {}

    const record = new Record(users)
    record.setEmail('danilolima45@hotmail.com')
    record.setPassword('Skip@Pass')
    record.setVerified(true)
    record.set('name', 'Danilo Lima')
    app.save(record)
  },
  (app) => {
    try {
      const record = app.findAuthRecordByEmail('_pb_users_auth_', 'danilolima45@hotmail.com')
      app.delete(record)
    } catch (_) {}
  },
)
