# Glowroom Arcade

A browser arcade: one walkable neon hub and fourteen games. Static files only, no build step.

Games: Clover Glen, Little Lumberjack, Solar Drift, Bramble — Field & Feather, Dragon Eater, EPOCH — Warfront, Moonlight Pop, Star Eater, Terms and Collisions, Neon Nova 84, Puppy Adventure, Goose Boss, Draw a World, Funkhouse Hold'em.

## Daily runs and personal bests
`GlowScores.daily(game)` (in `glow-scores.js`) gives every player the same seed until midnight Ontario time, plus a mode like `daily-2026-12-22` so each day has its own board. Star Eater, Neon Nova 84, Solar Drift (Asteroid Run), Terms and Collisions, Moonlight Pop (Tonight) and Puppy Adventure (Today's Rush) use it. The hub's TODAY button lists them; also add the game's id to `DAILY` in `index.html`. Finishing one a day builds a streak (`GlowScores.streak()`), kept on the player's device.

After saving a score, "Challenge a friend" shares a link like `star-eater/play.html?beat=4200&by=GAR`. The friend sees the score to beat, and the score card says if they beat it. The number in a link is not checked against the board.

To add a daily run to another game: seed the level with `daily.rng('some name')`, submit with `mode: daily.mode`, and add the game id to `DAILY` in the hub. The hub also shows your own best score under each cabinet (kept on the device).

## Poker
`poker/` is Texas Hold'em. Everyone starts with $1,000 of play money, kept in the same Supabase project as the scores. Against the computers you keep what you win and losses are free; at the real-people table, what you lose the winner keeps. The slot machine takes a bet, has no daily limit and gives back 99.4% over time (the database function `poker_pull`). The table chat keeps the last 40 messages, has no word filter, and clears when the table empties. Cards are dealt and money is moved on the server (edge function `poker`, whose code is `poker/server/`, `poker/host.js`, `poker/engine.js` and `poker/goods.js`), so nobody can peek at cards or edit their bankroll. After changing `engine.js`, `host.js` or `goods.js`, redeploy the function too: the site and the server share those files. The hub lights up the table while anyone is playing, and the High Rollers board at the bottom is poker only. Database changes only ever add columns or functions (`poker/server/schema*.sql`), so bankrolls carry over through updates.

`puppy-adventure/` keeps the free-play world, gems and quests on the player's own device; only Puppy Rush (a 90 second run in a fresh world) posts to the shared scoreboard, mode `rush`.

`goose-boss/` is one file. Every finished run posts to the shared scoreboard, all towns on one board. Crumbs, upgrades, hats and unlocked towns stay on the player's own device (`goose-boss-v1`). To add a town, add an entry to `TOWNS` (its `kinds` are block layouts in `fill()`, its `foes` are in `HP`/`SP` and the attack tables).

`draw-a-world/` is one file, with its map outlines and map maths built in. The world you draw stays on the player's own device (`draw-a-world`). Zoomed in, players build towns (`builds`) and draw roads or bridges (`roads`) that people walk along; worlds saved before towns existed get a few starter houses. Getting every country on one team offers a score for the shared scoreboard: 100 a country, 10 for each kind of goods traded for, 1 for each person.

Archived: `family-fighters/` is still in the site (open /family-fighters/ directly) but is no longer on the hub. Dragon Eater took its cabinet.

## The hub room
`index.html` runs the room; `hub-art.js` only draws; `hub-music.js` is the jukebox (made live with Web Audio, no audio files).

- **Add a cabinet demo:** a function in `DEMO` in `hub-art.js`, named after the game's folder. Without one the cabinet shows its icon.
- **Add a hat or pet:** a line at the END of `HATS` or `PETS` in `hub-art.js` (other players receive the line number). `need` and `how` lock it until earned. Looks and unlocks are kept on the player's device.
- **Add a track:** an entry in `tracks` in `hub-music.js`.
- The window follows the clock on the player's device. `season()` decides snow, Christmas lights, Halloween bats and fireworks (Dec 31, Jan 1, Jul 1).
- `hub-winter.js` is the holiday dress-up. Christmas (tree with a daily present, candy cane path, lights) runs December 1 to January 6, and the tree always gets the last spot on the right, so adding games never pushes it out. Snow, the ice rink and snowballs stay to the end of February. It all comes and goes by itself; the dates are in `season()` in `hub-art.js`.
- The picture gets less detailed by itself on a phone that can't keep up.

## Other players in the hub
`hub-live.js` connects every open hub to a Supabase Realtime broadcast channel (`glowroom-hub`) over a plain WebSocket, with no database table and no library. Players see each other walk (name tag from the poker name, or GUEST plus a number), tap someone to throw an egg, pie or confetti, high-five or wave, send emotes, see each other's look and dance together on the dance floor, and the pigeon button turns on peace mode so nobody can throw things at you. It is best effort: if the socket can't connect the hub is just single player. Positions and the display name are public to everyone in the hub. Mugging is not built yet; it would need a server-side poker function.

## Device preview
Open `/preview/` to see one game running on a laptop, a tablet and a phone side by side, for testing. Pick a game from the row at the top; `/preview/?game=star-eater` opens straight to that game. Each device has a restart button, and the tablet and phone can be turned sideways. It isn't linked from the hub.

## Run locally
    python3 -m http.server 8000
then open http://localhost:8000

## Host on GitHub Pages
Settings → Pages → Deploy from branch → `main` / root. (Free GitHub Pages needs a public repo.)

## Install as an app
The arcade is a web app (manifest + service worker). On Android/Chrome an install button appears in the hub's top-left corner; on iPhone use Share, then Add to Home Screen. Pages are fetched fresh when online and fall back to saved copies offline. Bump `CACHE` in `sw.js` only if you need to force-clear saved copies.

## Star Eater online

"Play online" in Star Eater opens a waiting room for real players. With two or more people a countdown starts, and up to 6 play one live match with computer stars filling the galaxy. The hub shows "1 WAITING" over the cabinet, and `star-eater/play.html?online=1` opens straight into the waiting room.

- `glow-link.js`: one live connection (Supabase Realtime broadcast, no database table) that any game can use. The comment at the top shows how.
- `star-eater/online.js`: the waiting room, the match and the results. One phone runs the match and the rest follow it. If that phone leaves, the next one takes over.
- The free Supabase plan allows 100 live messages a second for the whole arcade. A full match uses about 60 (`RATE` and `INRATE` in `online.js`), so two full matches at once would go over.
