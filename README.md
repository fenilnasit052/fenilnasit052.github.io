# Beyond Limits — Helion Protocol

An interactive browser game portfolio for **Fenil Nasit**, focused on software quality, SQL, technical support and practical technology projects.

Explore three dimensions, defeat sentinel guards and unlock eight portfolio buildings. F-HELION is an original armored character with solar absorption, flight and a two-handed arcane projectile.

**Live portfolio:** https://fenilnasit052.github.io/

## Highlights

- HTML, CSS and JavaScript browser game with no build step or runtime dependencies.
- WebGL model renderer with model-rendered animation sheet fallback.
- Original Blender character source, GLB geometry and animated poses.
- Real-time perspective road texture with a precomputed software-rendering atlas.
- Automatic, High and Smooth graphics settings; mobile joystick and desktop controls.
- Portfolio gates, combat, three connected realms and an original soundtrack.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Pointer drag | Look |
| F / Attack | Solar bolt |
| Q / Magic | Conjure and throw a Void Sphere |
| R / Solar | Absorb sunlight |
| Space / Fly | Toggle flight |
| Shift / Boost | Boost |
| C / E | Camera distance / center |

## Run locally

This is a static website. Serve the repository root with a local HTTP server; for example, if Python 3 is installed:

```sh
python -m http.server 8000
```

Then visit http://localhost:8000. On GitHub Pages, use the main branch and /(root) as the publishing source.

## Project structure

- `index.html`, `style.css`: UI and layout
- `world.js`: game rules, rendering, camera, controls, portfolio content
- `hero3d.js`, `powerpose.js`: articulated character renderer and power poses
- `road3d.js`: WebGL and software road renderers
- `asset-*`, `hero-*`, and `audio-*`: original environment, character assets and soundtrack
- `source-model.zip`: Blender model and asset-generation scripts
- `game-logic.cjs`, `model-loading.cjs`, `road-benchmark.cjs`: game simulation, geometry and software-road checks

## Verification

Run from the repository root with Node.js:

```sh
node game-logic.cjs
node model-loading.cjs
node road-benchmark.cjs
```

The simulation tests cover all eight gates, realm transitions, mission progression, magic, solar charging, graphics switching and reset. Model loading is tested with a simulated WebGL interface. The road benchmark is an isolated CPU test, not a device frame-rate guarantee. Real mobile and GPU performance varies by device.

## Development and attribution

This repository is a truthful import of the existing Beyond Limits project, including its original character and assets. The game was developed using AI-assisted coding and asset generation under Fenil's creative direction. No claim of independent manual coding or completed certifications is made. The portfolio describes technical focus and planned projects as appropriate.

The browser game and associated creative assets are retained for Fenil's portfolio; a public repository does not imply permission to reuse all of them. No additional license is granted here.
