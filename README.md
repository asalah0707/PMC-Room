# Mission Control Demo

An executive-grade control room dashboard for managing multi-project portfolios. Built with React, TypeScript, TailwindCSS, Framer Motion, and Recharts.

## Features

- **Executive Mode**: Program health trends, project leaderboard, top risks, and pending decisions
- **Operations Mode**: Project-specific command view with zones, milestones, constraints, and action boards
- **Department Mode**: QC/HSE/PCM KPI dashboards with trends and targets
- **Incident Mode**: Active incident timeline with escalation events and response actions
- **Wall Mode**: Full-screen, no-scroll layout optimized for large displays (1920x1080)
- **Gesture Support**: Swipe navigation for touch displays (wall mode only)
- **Keyboard Shortcuts**: Arrow keys, W for wall toggle, Esc to close drawers
- **Dark/Light Mode**: System-aware with manual toggle
- **Deep Linking**: URL parameters for mode, project, and wall state

## Demo Data

Includes 6 realistic GCC construction projects with:
- Health scores, schedule/cost variance, safety/quality indices
- Weekly performance trends
- Zone progress with blockers
- Milestones with status tracking
- Department KPIs (QC, HSE, PCM)
- Active risks and decisions

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Deep Links

| URL | Description |
|-----|-------------|
| `/?wall=1&mode=exec` | Wall mode, Executive view |
| `/?wall=1&mode=ops&project=p3` | Wall mode, Ops view for NEOM Bay Resort |
| `/?wall=1&mode=dept&project=p2` | Wall mode, Department view for King Abdullah Port |
| `/?wall=1&mode=incident` | Wall mode, Incident view |
| `/?mode=ops&project=p5` | Normal mode, Ops view for Abu Dhabi Data Center |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `→` | Change mode (Executive → Ops → Department → Incident) |
| `↑` / `↓` | Cycle selected project (or department in Dept mode) |
| `W` | Toggle Wall mode |
| `Esc` | Close drawer |

## Gesture Controls (Wall Mode Only)

| Gesture | Action |
|---------|--------|
| Swipe Left/Right | Change mode |
| Swipe Up/Down | Cycle project (or department in Dept mode) |
| Tap | Open detail drawer |

## Wall Mode Behavior

When wall mode is enabled (`?wall=1`):
- Body scroll is locked
- Content fits within viewport (no scrolling)
- Info block and footer are hidden
- Compact rendering (smaller charts, fewer list items)
- Live data simulation (values update every 5 seconds)

## Deploy to Vercel

1. Push to GitHub
2. Import project in Vercel
3. Settings:
   - Framework: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Deploy

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Icons**: Lucide React

## Project Structure

```
src/
├── App.tsx      # Main application (single file)
├── index.css    # Tailwind imports + custom styles
└── main.tsx     # React entry point
```

## License

MIT
