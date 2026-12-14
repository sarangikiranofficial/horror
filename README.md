# JB Phase 1 Games

This repository contains two browser games. **Behind the Apron** is a standalone HTML5 Canvas stealth and investigation game in `behind-the-apron/dist`.

## Run Behind the Apron

The game uses native JavaScript ES modules, so serve the folder over HTTP instead of opening `index.html` as a `file://` URL.

```powershell
cd behind-the-apron/dist
py -m http.server 8000
```

Open <http://127.0.0.1:8000/> in a browser.

## Controls

- Move: `WASD` or arrow keys
- Sneak: `Shift`
- Interact: `E`
- Investigate: `Q`
- Notebook and duties: `Tab`
- Floor map: `M`
- Briefing: `Space` or `Enter` to continue, `Escape` to skip

## Code layout

- `behind-the-apron/dist/main.js` starts the ES module application.
- `game.js` handles gameplay, controls, chores, AI, and HUD updates.
- `cutscene.js` contains the opening story panels.
- `behind-the-apron/dist/assets/cutscenes/` contains the five supplied cutscene illustrations.
- `maps.js` defines floors, rooms, interactable stations, and navigation geometry.
- `renderer.js` draws the world, cutscenes, maps, and chore minigames.
- `audio.js` synthesizes sound effects and ambience with the Web Audio API.
- `styles.css` contains the responsive interface styles.
