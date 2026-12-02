# EcoRide Assembly Management

Sistema web de gestão de montagem de e-bikes da **EcoRide AB**. Cobre o fluxo completo da fábrica: pedidos de montagem (assembly orders), estações de trabalho, inventário de peças, dashboard de acompanhamento, relatórios e — peça central do produto — **Work Instructions** no padrão TWI (Training Within Industry), com geração de PDF imprimível para a linha de montagem.

O app é 100% em inglês. Repositório: [DaniloAFLima/ecoride_assembly_management](https://github.com/DaniloAFLima/ecoride_assembly_management).

## 🚀 Funcionalidades principais

### Work Instructions (TWI)
- Instruções de trabalho no padrão TWI: passos numerados com **Key Point** e **Reason**.
- Fotos por passo, gravadas/adicionadas diretamente na plataforma, com marcações de **seta**, **círculo preto** e **círculo verde** sobre a imagem.
- Fotos reordenáveis (limite de 20 por instrução) e galeria de referência.
- Figuras numeradas (**"Figure N"**) e referência clicável nos passos — *as per Figure N* — que leva direto à foto correspondente.
- **Gerador de PDF imprimível A4**: margem de encadernação de 25 mm à esquerda, fotos de 210×210 px mantendo proporção natural (`object-fit: contain`), cabeçalho de tabela repetível entre páginas (`thead`), marcações preservadas no PDF e bloco de **sign-off**.
- Seletor de **modelo de bicicleta + estação de trabalho** para o montador ver os vídeos/instruções da etapa dele.

### Settings (supervisor / team lead)
- Gestão de **tipos de defeito**, **estágios de produção** e **prioridades de pedido**.
- **Renomear itens do menu** (customização de navegação).
- Tudo persistido no backend PocketBase, em tempo real.

### Operação da fábrica
- **Dashboard** — visão geral de pedidos, produção e alertas em tempo real.
- **Assembly Orders** — criação e acompanhamento de ordens de montagem, com detalhe por pedido e simulação de produção.
- **Workstations** — mapa do chão de fábrica e monitoramento por estação.
- **Inventory** — peças, categorias e níveis de estoque.
- **Reports** — relatórios de produção, defeitos e sucata (scrap).
- **Defects** — registro de defeitos com fotos e taxa horária (SEK/h).
- **Bike Models** — catálogo de modelos de e-bike com variações (swatches) e imagens.
- **Presentation** — apresentações do produto (deck do curso + EcoRide Presentation) com blocos prontos para pitch, incluindo readiness de integração (API REST nativa, webhooks, import/export).
- Login com papéis (roles) e rotas protegidas por permissão.

## 🛠 Stack Tecnológica

- **React 19** - Biblioteca JavaScript para construção de interfaces
- **Vite** - Build tool extremamente rápida
- **TypeScript** - Superset tipado do JavaScript
- **PocketBase (Skip Cloud)** - Backend com banco de dados, auth e tempo real
- **Shadcn UI** - Componentes reutilizáveis e acessíveis (Radix UI)
- **Tailwind CSS** - Framework CSS utility-first
- **React Router** - Roteamento para aplicações React
- **React Hook Form** - Gerenciamento de formulários performático
- **Zod** - Validação de schemas TypeScript-first
- **Recharts** - Biblioteca de gráficos para React

## 📋 Pré-requisitos

- Node.js 18+
- npm

## 🔧 Instalação

```bash
npm install
```

## 💻 Scripts Disponíveis

### Desenvolvimento

```bash
# Iniciar servidor de desenvolvimento
npm start
# ou
npm run dev
```

Abre a aplicação em modo de desenvolvimento em [http://localhost:5173](http://localhost:5173).

### Build

```bash
# Build para produção
npm run build

# Build para desenvolvimento
npm run build:dev
```

Gera os arquivos otimizados para produção na pasta `dist/`.

### Preview

```bash
# Visualizar build de produção localmente
npm run preview
```

Permite visualizar a build de produção localmente antes do deploy.

### Linting e Formatação

```bash
# Executar linter (Oxlint)
npm run lint

# Executar linter e corrigir problemas automaticamente
npm run lint:fix

# Formatar código com Oxfmt
npm run format
```

## 🗄 Backend (PocketBase / Skip Cloud)

O app é servido por um backend **PocketBase** gerenciado na plataforma **Skip Cloud**:

- O cliente frontend é criado em `src/lib/pocketbase/client.ts` (não recrie a instância em outro lugar).
- O espelho do schema ao vivo fica em `src/lib/pocketbase/schema.json`.
- **Mudanças de banco são feitas apenas via migrations JS** em `pocketbase/migrations/` — nunca a partir do código do app.
- Lógica server-side fica em `pocketbase/hooks/` (pb_hooks).
- Configurações e credenciais são gerenciadas como variáveis de ambiente da plataforma (nunca commitadas).

## 🔗 Integração com GitHub

O repositório [DaniloAFLima/ecoride_assembly_management](https://github.com/DaniloAFLima/ecoride_assembly_management) está conectado ao projeto: cada versão publicada do app é enviada para o GitHub, mantendo o repositório sincronizado com o código em produção.

## 📁 Estrutura do Projeto

```
.
├── src/                          # Código fonte da aplicação (React)
│   ├── components/               # Componentes (Layout, mapa de fábrica, overlays...)
│   ├── pages/                    # Telas (Orders, Workstations, WorkInstructions...)
│   ├── services/                 # Serviços de acesso ao PocketBase
│   ├── lib/pocketbase/           # Cliente, erros e espelho do schema
│   └── types/                    # Tipos de domínio
├── pocketbase/
│   ├── migrations/               # Migrations JS do banco
│   └── hooks/                    # Lógica server-side (pb_hooks)
├── public/                       # Arquivos estáticos
├── dist/                         # Build de produção (gerado)
└── package.json                  # Configurações e dependências do projeto
```

## 🔄 Workflow de Desenvolvimento

1. Instale as dependências: `npm install`
2. Inicie o servidor de desenvolvimento: `npm start`
3. Faça suas alterações
4. Verifique o código: `npm run lint`
5. Formate o código: `npm run format`
6. Crie a build: `npm run build`
7. Visualize a build: `npm run preview`

## 📦 Build e Deploy

Para criar uma build otimizada para produção:

```bash
npm run build
```

Os arquivos otimizados serão gerados na pasta `dist/` e estarão prontos para deploy via Skip Cloud.
