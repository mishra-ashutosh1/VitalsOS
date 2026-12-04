# VitalsOS

> **Nutrition, Movement & Recovery** — a fast, local-first daily wellbeing cockpit built with React, TypeScript, Vite, and IndexedDB.

## Features

- **Today at a Glance (SVG Rings)**: Animated circular progress rings for **Calories**, **Protein**, **Exercise minutes**, and **Steps**, plus 1-click `+1k` / `+2.5k` step buttons and a live calorie budget bar.
- **Command Bar & Quick Log**: Step through dates (`‹ / ›`), jump to today, or log common entries (`+ Whey (24g)`, `+ 60m Gym`, `+ 30m Walk`) in a single click with toast feedback.
- **Interactive Weekly Focus**: Tap any day (`Mon`–`Sun`) to cycle its workout focus (`Gym`, `Cardio`, `Walk`, `Mixed`, `Rest`), saved locally.
- **Diet & Macros**: Log meals by `Breakfast`, `Lunch`, or `Dinner`, or use 1-click presets (`Whey scoop`, `Paneer meal`, `Dal + rice`, `Oats & curd`).
- **Workouts**: Track `Strength`, `Cardio`, and `Walk` sessions with quick duration chips (`15m`–`90m`), intensity levels, and optional calorie burn.
- **Global Profile & Targets**: Apply 1-click goal presets (`Fat loss`, `Maintenance`, `Muscle gain`) or customize targets—persisted globally across all dates.
- **7-Day Calorie Pulse & History**: Multi-day nutrition/protein averages, a 7-day calorie bar chart, and full day-by-day history stored in IndexedDB.
- **Privacy-First & Offline-Ready**: All data stays in your browser (`IndexedDB` + `localStorage`), with one-click **JSON backup export** and **Light / Dark** theme support.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6
- **Storage**: Browser `IndexedDB` (`healthyday-db`) + `localStorage`
- **Styling**: Custom CSS Bento & Sidebar layout with CSS variables (Light/Dark themes)

## Project Structure

```text
VitalsOS/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── types.ts
    ├── hooks/
    │   ├── useIndexedDb.ts
    │   └── useTheme.ts
    ├── utils/
    │   └── format.ts
    └── components/
        ├── DashboardView.tsx
        ├── DietView.tsx
        ├── ExerciseView.tsx
        ├── QuickAddModal.tsx
        ├── TodayHero.tsx
        └── WeeklyFocus.tsx
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build
```

## Author

© 2026 Ashutosh Mishra. All rights reserved.  
Portfolio: [https://ashutosh-m.vercel.app/](https://ashutosh-m.vercel.app/)
