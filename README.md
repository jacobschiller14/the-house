# The House

A minimal session tracker for hosting table games as the house. Start a session, log each player's buy-ins and cash-outs, and the app adds up your house net (the negative of all player nets combined).

- **Session** – live timer, players with buy-in / rebuy / cash-out, house net as you go
- **Graphs** – cumulative house net, net per session, filter by player (house view or player view)
- **Stats** – net per hour, average net per session, profitability (% winning sessions), hold %, best/worst session, streak, per-player table
- **History** – every finished session, editable
- **Players** – saved players (they show up in a dropdown when you seat someone), rename, backup/export

Games default to Blackjack and Ultimate Texas Hold'em; add more with "+ Add a game…" in the game dropdown.

It's a single `index.html` with no build step and no server.

## Where your data lives

Data is saved in the browser's local storage, **on that device only**. Clearing your browser data or deleting the home-screen app erases it.

- Use **Players → Backup → Export backup** regularly. You get a `.json` file.
- **Import backup** loads that file into any copy of the app (another phone, a laptop), merging it with what's there.
- **Export CSV** gives every player-entry row for Excel, Google Sheets or Numbers.

## Put it on GitHub Pages (free)

1. Create a new repository on GitHub, e.g. `the-house`. It can be public or private (Pages on a private repo needs a paid GitHub plan).
2. Upload these files to the repo root: `index.html`, `manifest.webmanifest`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `README.md`.
   - On github.com: **Add file → Upload files**, drag them in, **Commit changes**.
   - Or from a terminal in this folder:
     ```bash
     git init
     git add .
     git commit -m "The House"
     git branch -M main
     git remote add origin https://github.com/<your-username>/the-house.git
     git push -u origin main
     ```
3. In the repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
4. After a minute your app is live at `https://<your-username>.github.io/the-house/`.

## Add it to your phone

- **iPhone (Safari):** open the Pages link → Share → **Add to Home Screen**.
- **Android (Chrome):** open the link → ⋮ menu → **Add to Home screen** / **Install app**.

On iPhone, the home-screen app keeps its own storage, separate from Safari. Do your logging from the home-screen icon so all your sessions are in one place.

## Moving data from the claude.ai version

Open the claude.ai version → **Players → Backup → Export backup**, then in the GitHub version use **Import backup** with that file.
