# Eco Bike Assembly Management

Web system for managing e-bike assembly at the **Eco Bike AB** factory. It covers the full shop-floor flow: assembly orders, workstations, parts inventory, a monitoring dashboard, reports and — the core of the product — **Work Instructions** in the TWI (Training Within Industry) format, with a printable A4 PDF generator for the assembly line.

The app is 100% in English. Repository: [DaniloAFLima/ecoride_assembly_management](https://github.com/DaniloAFLima/ecoride_assembly_management).

## 🚀 Main Features

### Work Instructions (TWI)
- TWI-style work instructions: numbered steps with a **Key Point** and a **Reason**.
- Step photos added directly in the platform, with **arrow**, **black circle** and **green circle** annotations drawn on the image.
- Reorderable photos (up to 20 per instruction) and a reference gallery.
- Numbered figures (**"Figure N"**) and clickable references in the steps — *as per Figure N* — that jump straight to the matching photo.
- **Printable A4 PDF generator**: 25 mm binding margin on the left, 210×210 px photos that keep their natural proportions (`object-fit: contain`), a table header that repeats across pages (`thead`), annotations preserved in the PDF, and a **sign-off** block.
- A **bike model + workstation** selector so the assembler sees the instructions and videos for their own station.

### Settings (supervisor / team lead)
- Manage **defect types**, **production stages** and **order priorities**.
- **Rename menu items** (navigation customization).
- Everything is persisted in the PocketBase backend and updates in real time.

### Factory Operations
- **Dashboard** — overview of orders, production and real-time alerts.
- **Assembly Orders** — create and track assembly orders, with per-order details and production simulation.
- **Workstations** — shop-floor map and per-station monitoring.
- **Inventory** — parts, categories and stock levels.
- **Reports** — production, defect and scrap reports.
- **Defects** — defect records with photos and an hourly labour rate (SEK/h).
- **Bike Models** — e-bike model catalogue with variants (swatches), images and bill of materials.
- **Presentation** — product presentations (course deck + Eco Bike Presentation) with pitch-ready blocks, including integration readiness (native REST API, webhooks, import/export).
- Login with roles, and routes protected by permission.

## 🛠 Tech Stack

- **React 19** - JavaScript library for building user interfaces
- **Vite** - Fast build tool
- **TypeScript** - Typed superset of JavaScript
- **PocketBase (Skip Cloud)** - Backend with database, auth and realtime
- **shadcn/ui** - Reusable, accessible components (Radix UI)
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Routing for React applications
- **React Hook Form** - Performant form handling
- **Zod** - TypeScript-first schema validation
- **Recharts** - Charting library for React

## 📋 Prerequisites

- Node.js 18+
- npm

## 🔧 Installation

```bash
npm install
```

## 💻 Available Scripts

Scripts as defined in `package.json`:

| Script | Command | What it does |
| --- | --- | --- |
| Start | `npm start` | Starts the development server (same as `vite dev`) |
| Dev | `npm run dev` | Starts the development server (`vite`) |
| Build | `npm run build` | Production build into `dist/` (`vite build`) |
| Build (dev mode) | `npm run build:dev` | Build using development mode (`vite build --mode development`) |
| Preview | `npm run preview` | Serves the production build locally (`vite preview`) |
| Lint | `npm run lint` | Runs the Oxlint linter on `src` |
| Lint + fix | `npm run lint:fix` | Runs Oxlint on `src` and fixes what it can |
| Format | `npm run format` | Formats the code with Oxfmt |
| Format check | `npm run format:check` | Checks formatting with Oxfmt without changing files |

The development server opens the app at [http://localhost:5173](http://localhost:5173).

The project has no test suite: `npm test` and `npm run test:watch` only print a notice.

## 🗄 Backend (PocketBase / Skip Cloud)

The app is served by a **PocketBase** backend managed on the **Skip Cloud** platform:

- The frontend client is created in `src/lib/pocketbase/client.ts` (do not recreate the instance elsewhere).
- The live schema mirror is in `src/lib/pocketbase/schema.json`.
- **Database changes are made only through JS migrations** in `pocketbase/migrations/` — never from the app code.
- Server-side logic lives in `pocketbase/hooks/` (pb_hooks).
- Secrets and credentials are managed as platform environment variables (never committed).

## 🔗 GitHub Integration

The [DaniloAFLima/ecoride_assembly_management](https://github.com/DaniloAFLima/ecoride_assembly_management) repository is connected to the project: each published version of the app is pushed to GitHub, keeping the repository in sync with the production code.

## 📁 Project Structure

```
.
├── src/                          # Application source code (React)
│   ├── components/               # Components (Layout, factory map, overlays...)
│   ├── pages/                    # Screens (Orders, Workstations, WorkInstructions...)
│   ├── services/                 # PocketBase data access services
│   ├── lib/pocketbase/           # Client, errors and schema mirror
│   └── types/                    # Domain types
├── pocketbase/
│   ├── migrations/               # Database JS migrations
│   └── hooks/                    # Server-side logic (pb_hooks)
├── public/                       # Static files
├── dist/                         # Production build (generated)
└── package.json                  # Project configuration and dependencies
```

## 🔄 Development Workflow

1. Install dependencies: `npm install`
2. Start the development server: `npm start`
3. Make your changes
4. Lint the code: `npm run lint`
5. Format the code: `npm run format`
6. Create the build: `npm run build`
7. Preview the build: `npm run preview`

## 📦 Build and Deploy

To create an optimized production build:

```bash
npm run build
```

The optimized files are generated in the `dist/` folder, ready to deploy via Skip Cloud.
