<p align="center">
  <img src="docs/hero.svg" alt="APTimetable — APU Campus Timetable & Classroom Finder" width="100%" />
</p>

<p align="center">
  <a href="https://kwan-desu.github.io/aptimetable/">
    <img src="https://img.shields.io/badge/Live_Demo-Launch_App-4F46E5?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/Kwan-desu/aptimetable/actions/workflows/deploy.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/Kwan-desu/aptimetable/deploy.yml?style=for-the-badge&label=GitHub%20Pages" alt="Deploy Status" />
  </a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
</p>

<p align="center">
  <strong>APTimetable</strong> is a fast, clutter-free campus timetable viewer, study-gap planner, and classroom finder built for <strong>Asia Pacific University (APU)</strong> students.
</p>

---

## Interactive Overview

<p align="center">
  <img src="docs/demo-preview.svg" alt="APTimetable Features Preview" width="100%" />
</p>

---

## Key Features

| Feature | What It Does |
| :--- | :--- |
| **5-Day Timetable (Mon–Fri)** | Opens directly to today's weekday (defaults to Monday on weekends) with both Daily and zero-scroll 5-column Weekly views. |
| **Live Class Status** | Automatically updates `In session` and `Completed` states every 30 seconds without reloading. |
| **Smart Study Gap Finder** | Detects gaps `>= 20 minutes` between classes, ranks nearby empty rooms (`Same floor` > `Same building` > `Nearby`), and respects the 7:00 PM lab closing rule. |
| **Shorthand Classroom Finder** | Type quick queries like `b89`, `b 8 6`, `b-8-9`, or `aud 1` to find rooms, inspect full daily schedules, and filter by week, day, room category, or time presets. |
| **Calendar Export (.ics & GCal)** | Export a full week to `.ics` (Apple Calendar, Outlook, Google Calendar) or add individual classes directly to Google Calendar. |
| **Sorting & Filtering** | Filter by intake, grouping, week, or keyword, and sort classes by earliest/latest time, module name, or room code. |
| **Offline-Ready Persistence** | Remembers your intake, grouping, view mode, sort order, and theme in `localStorage` with cached timetable fallback. |

---

## Shorthand Room Search Examples

No need to type dashes or leading zeros in **Classroom Finder** or the **Timetable** filter:

| You Type | Matches |
| :--- | :--- |
| `b89` · `b 8 9` · `b-8-9` | `B-08-09` |
| `b86` · `b 8 6` · `b-08-6` | `B-08-06` |
| `b102` | `B-10-02` |
| `aud 1` | `Auditorium 1` |

---

## Dynamic Themes

Supports **System**, **Light**, and **Dark** modes across 5 curated Material tonal palettes:

| Palette | Accent | Style |
| :--- | :---: | :--- |
| **Indigo Material** *(Default)* | ![#3949AB](https://img.shields.io/badge/-%233949AB-3949AB?style=flat-square) | Deep indigo & crisp neutral surfaces |
| **Emerald Botanical** | ![#046C4E](https://img.shields.io/badge/-%23046C4E-046C4E?style=flat-square) | Forest green & soft mint accents |
| **Rose Material** | ![#983B5E](https://img.shields.io/badge/-%23983B5E-983B5E?style=flat-square) | Warm rose & blush tonal surfaces |
| **Amber Sunset** | ![#945200](https://img.shields.io/badge/-%23945200-945200?style=flat-square) | Golden amber & warm neutral contrast |
| **Violet Lavender** | ![#6849A0](https://img.shields.io/badge/-%236849A0-6849A0?style=flat-square) | Deep violet & soft lavender containers |

---

## How It Works

```mermaid
flowchart LR
    A[APU Weekly Timetable Feed] --> B[Local Cache + Local-Date Week Keys]
    B --> C[Student Timetable Tab]
    B --> D[Classroom Finder Tab]
    C --> E[Smart Gap Finder<br/>Proximity + 7 PM Lab Rule]
    C --> F[ICS & Google Calendar Export]
    D --> G[Shorthand Search<br/>b89 / b 8 6 / aud 1]
```

---

## Live Demo

Deployed automatically to GitHub Pages via GitHub Actions:

**https://kwan-desu.github.io/aptimetable/**

---

## Local Development

```bash
# Clone the repository
git clone https://github.com/Kwan-desu/aptimetable.git
cd aptimetable

# Install dependencies
npm install

# Start the Vite dev server (http://localhost:3000)
npm run dev

# Build for production
npm run build
```

---

<p align="center">
  If APTimetable helps you navigate campus, consider leaving a star on GitHub!
</p>
