routerAdd(
  'GET',
  '/backend/v1/github-repos',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.json(401, { error: 'Não autenticado' })
    }

    // Obter o token do usuário
    let token = authRecord.getString('github_token')
    if (!token) {
      // Também tentar recarregar o usuário do banco caso o token tenha sido recém-atualizado
      try {
        const freshUser = $app.findRecordById('users', authRecord.id)
        token = freshUser.getString('github_token')
      } catch (_) {}
    }

    if (!token) {
      return e.json(400, {
        error:
          'Token do GitHub não configurado. Por favor, conecte seu token de acesso pessoal do GitHub.',
      })
    }

    // Fazer requisição para a API do GitHub (buscar repositórios do usuário autenticado)
    try {
      const res = $http.send({
        url: 'https://api.github.com/user/repos?sort=updated&per_page=100&type=all',
        method: 'GET',
        headers: {
          Accept: 'application/vnd.github.v3+json',
          Authorization: 'Bearer ' + token.trim(),
          'User-Agent': 'GitHub-Project-Search-App',
        },
        timeout: 20,
      })

      if (res.statusCode === 401) {
        return e.json(401, {
          error: 'Token do GitHub inválido ou expirado. Verifique seu token e tente novamente.',
        })
      }

      if (res.statusCode < 200 || res.statusCode >= 300) {
        return e.json(502, {
          error: 'Erro ao consultar a API do GitHub: status ' + res.statusCode,
          details: res.json,
        })
      }

      const reposData = res.json
      if (!Array.isArray(reposData)) {
        return e.json(200, { repos: [] })
      }

      // Mapear apenas os dados necessários e formatados
      const repos = reposData.map((repo) => {
        return {
          id: repo.id,
          name: repo.name,
          full_name: repo.full_name,
          owner: {
            login: repo.owner && repo.owner.login ? repo.owner.login : '',
            avatar_url: repo.owner && repo.owner.avatar_url ? repo.owner.avatar_url : '',
            html_url: repo.owner && repo.owner.html_url ? repo.owner.html_url : '',
          },
          private: Boolean(repo.private),
          html_url: repo.html_url || '',
          description: repo.description || '',
          fork: Boolean(repo.fork),
          created_at: repo.created_at || '',
          updated_at: repo.updated_at || '',
          pushed_at: repo.pushed_at || '',
          clone_url: repo.clone_url || '',
          size: repo.size || 0,
          stargazers_count: repo.stargazers_count || 0,
          forks_count: repo.forks_count || 0,
          open_issues_count: repo.open_issues_count || 0,
          language: repo.language || null,
          topics: Array.isArray(repo.topics) ? repo.topics : [],
          default_branch: repo.default_branch || 'main',
          license: repo.license
            ? {
                key: repo.license.key || '',
                name: repo.license.name || '',
                spdx_id: repo.license.spdx_id || '',
              }
            : null,
        }
      })

      return e.json(200, { repos })
    } catch (err) {
      return e.json(502, {
        error: 'Falha na conexão com a API do GitHub: ' + (err.message || String(err)),
      })
    }
  },
  $apis.requireAuth(),
)
