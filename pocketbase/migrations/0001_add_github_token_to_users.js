migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    if (!users.fields.getByName('github_token')) {
      users.fields.add(
        new TextField({
          name: 'github_token',
          required: false,
        }),
      )
      app.save(users)
    }
  },
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    const field = users.fields.getByName('github_token')
    if (field) {
      users.fields.remove(field)
      app.save(users)
    }
  },
)
