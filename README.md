# Glowroom Arcade

A browser arcade: one walkable neon hub and eight games. Static files only, no build step.

Games: Clover Glen, Little Lumberjack, Solar Drift, Bramble — Field & Feather, Dragon Eater, EPOCH — Warfront, Moonlight Pop, Star Eater.

Archived: `family-fighters/` is still in the site (open /family-fighters/ directly) but is no longer on the hub. Dragon Eater took its cabinet.

## Run locally
    python3 -m http.server 8000
then open http://localhost:8000

## Host on GitHub Pages
Settings → Pages → Deploy from branch → `main` / root. (Free GitHub Pages needs a public repo.)

## Install as an app
The arcade is a web app (manifest + service worker). On Android/Chrome an install button appears in the hub's top-left corner; on iPhone use Share, then Add to Home Screen. Pages are fetched fresh when online and fall back to saved copies offline. Bump `CACHE` in `sw.js` only if you need to force-clear saved copies.
