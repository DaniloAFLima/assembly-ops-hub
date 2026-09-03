routerAdd(
  'GET',
  '/backend/v1/github-repos/{repoName}',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.json(401, { error: 'Não autenticado' })
    }

    const repoName = e.request.pathValue('repoName')
    if (!repoName) {
      return e.json(400, { error: 'Nome do repositório é obrigatório' })
    }

    // Obter o token do usuário
    let token = authRecord.getString('github_token')
    if (!token) {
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

    try {
      // 1. Obter usuário autenticado no GitHub para saber o login se repoName não tiver owner
      let targetRepoPath = repoName
      if (!repoName.includes('/')) {
        const userRes = $http.send({
          url: 'https://api.github.com/user',
          method: 'GET',
          headers: {
            Accept: 'application/vnd.github.v3+json',
            Authorization: 'Bearer ' + token.trim(),
            'User-Agent': 'GitHub-Project-Search-App',
          },
          timeout: 10,
        })

        if (userRes.statusCode === 200 && userRes.json && userRes.json.login) {
          targetRepoPath = userRes.json.login + '/' + repoName
        }
      }

      // 2. Buscar detalhes do repositório
      const res = $http.send({
        url: 'https://api.github.com/repos/' + targetRepoPath,
        method: 'GET',
        headers: {
          Accept: 'application/vnd.github.v3+json',
          Authorization: 'Bearer ' + token.trim(),
          'User-Agent': 'GitHub-Project-Search-App',
        },
        timeout: 20,
      })

      if (res.statusCode === 404) {
        return e.json(404, { error: 'Repositório não encontrado no GitHub' })
      }

      if (res.statusCode < 200 || res.statusCode >= 300) {
        return e.json(502, {
          error: 'Erro ao buscar detalhes no GitHub: status ' + res.statusCode,
        })
      }

      const repo = res.json

      // 3. Tentar buscar contagem de branches
      let branchCount = 1
      try {
        const branchesRes = $http.send({
          url: 'https://api.github.com/repos/' + targetRepoPath + '/branches?per_page=100',
          method: 'GET',
          headers: {
            Accept: 'application/vnd.github.v3+json',
            Authorization: 'Bearer ' + token.trim(),
            'User-Agent': 'GitHub-Project-Search-App',
          },
          timeout: 10,
        })
        if (branchesRes.statusCode === 200 && Array.isArray(branchesRes.json)) {
          branchCount = branchesRes.json.length
        }
      } catch (_) {}

      return e.json(200, {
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
        ssh_url: repo.ssh_url || '',
        size: repo.size || 0,
        stargazers_count: repo.stargazers_count || 0,
        watchers_count: repo.watchers_count || 0,
        forks_count: repo.forks_count || 0,
        open_issues_count: repo.open_issues_count || 0,
        language: repo.language || null,
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        default_branch: repo.default_branch || 'main',
        branches_count: branchCount,
        license: repo.license
          ? {
              key: repo.license.key || '',
              name: repo.license.name || '',
              spdx_id: repo.license.spdx_id || '',
            }
          : null,
      })
    } catch (err) {
      return e.json(502, {
        error: 'Falha na conexão com a API do GitHub: ' + (err.message || String(err)),
      })
    }
  },
  $apis.requireAuth(),
)
