## SUPANIGA – Game Prototype

This folder contains a small web-based prototype for **SUPANIGA**, an action / platformer about **strength in service, endurance, and legacy**.

### How to Run

- **Option 1**: Open `index.html` directly in your browser (double-click it in Finder).
- **Option 2**: From this folder, run a simple web server, e.g.:

```bash
cd /Users/mac/SupaNiga
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

### Current Prototype Features

- Side-scrolling **Level 1: The Broken Way** greyboxed layout.
- Playable character that:
  - Runs and jumps with **momentum-based** movement.
  - Has a **balance meter** affected by hard landings.
  - Can **Protect Carry** the Elder (taking reduced impact by careful play).
- Simple cutscene-style **opening narration** and **chapter-end theme reveal** presented in overlay text.

This is a **foundation**, not a finished game. The intent is to capture the core feel and theme so we can later:

- Add art (collapsing Afro-futurist city, ritual symbols, bridges, rooftops).
- Expand the move set and enemy hazards (spinning blades, crumbling platforms).
- Build more levels and narrative moments.

