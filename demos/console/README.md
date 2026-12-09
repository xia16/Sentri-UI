# Sentri console: interactive prototype

Live: https://xia16.github.io/Sentri-UI/demos/console/

This is a copy of the desktop console from the design canvas ("Sentri AI-first desktop", board `Main` on Home), so developers can click through it without the canvas.

- `index.html` scales the 1440 × 900 console to the window.
- `Main.dc.html` is the console. It opens `HomeGPane`, `Treatment` and the `Act*` pages in its tabs.
- `support.js` is the canvas runtime, with React loaded from `vendor/` instead of a CDN.
- `ActLayout3JS` (Farm view) uses `vendor/three.module.min.js`, `pigs.module.js`, `layout.engine.js` and `farms/`.

Tabs marked **WIP** (Farm setup, Production line, Transfers, Schedule) are still being designed. The chat is scripted; it does not call a model.

The canvas is the source. To refresh this copy, download the same files from the canvas's `project/` folder and replace them here.
