# TravelRankings

TravelRankings is a static single-page app for ranking destinations you have visited across multiple factors like food, nightlife, culture, scenery, value, and relaxation.

## MVP

- Add destinations with notes and visit details
- Compare destinations head-to-head by factor
- Adjust factor weights to match your priorities
- Generate a traveler profile from your ranking behavior
- Persist everything locally in the browser with `localStorage`

## Project structure

- `index.html`: application shell
- `styles.css`: layout, visual system, and responsive styling
- `app.js`: app state, ranking engine, rendering, and persistence
- `render.yaml`: Render static-site configuration

## Deploy on Render

1. Create a new Git repository from this folder.
2. Push it to GitHub.
3. Create a new Static Site on Render and point it at the repository.
4. Render should detect `render.yaml` and publish the site directly from the project root.

## Local development

Because this is a zero-build static app, you can preview it with any static file server. For example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser from the `travelrankings` directory.
