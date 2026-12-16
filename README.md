# glowroom-arcade
## Install as an app
The arcade is a web app (manifest + service worker). On Android/Chrome an install button appears in the hub's top-left corner; on iPhone use Share, then Add to Home Screen. Pages are fetched fresh when online and fall back to saved copies offline. Bump `CACHE` in `sw.js` only if you need to force-clear saved copies.
