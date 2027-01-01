# Miaowtiply

A times tables game for a tablet. Right answers earn coins, coins get your home ready, and a ready home earns you a cat to look after.

Plain HTML, CSS and JavaScript with inline SVG artwork. No build step and no dependencies. Made for the Silk browser on an Amazon Fire, portrait or landscape.

## How it plays

1. **Home:** buy the six things a cat needs (2,250 coins, or 15 perfect rounds).
2. **Visit:** the adoption centre asks 12 questions. 10 right passes and earns a certificate, and you can try again any time.
3. **Save up:** choose a cat to save for (2,500 to 20,000 coins). Change your mind any time. Then bring it home and name it.
4. **Care:** a new cat peeks out of its carrier until its first meal or stroke. Fresh water, food and a clean tray each day build trust, which never drops. Food and litter come in bags from the cupboard; the tray is scooped by hand, then topped up. Missed days cost nothing. Vet visits and grooming too, and big things to save for, up to a 20,000-coin cat garden.
5. **Play and dress up:** nine toys and 21 things to wear. The first of each can be owned straight away. The toy box and the dressing-up box allow more, and open the play room and the dressing room. Playing and dressing up are free, and earn nothing.

A round is 15 questions with no countdown, multiplying and dividing, mixing all the tables from 2 to 10. Right first time earns 10 coins. A missed question shows its answer, comes back later, and then earns 5. Race mode is the same round against your own best time.

A question counts as **learned** when it is right first time in under 3 seconds on 3 different days. 11s and 12s join when 80% of the rest is learned, or from the grown-ups' settings.

## Where things are

| File | What |
|---|---|
| `js/config.js` | Every price, threshold and the cats |
| `js/facts.js`, `js/learning.js` | The questions, and which to ask next |
| `js/dots.js` | Young mode: questions as rows of dots to count |
| `js/round.js`, `js/game.js` | Rounds, shop, visit and cat care |
| `js/save.js`, `js/sync.js` | Saving on the device, and online |
| `js/update.js` | Moving to a new version |
| `js/progress.js` | The grown-ups' progress maps |
| `js/art.js`, `js/app.js` | Artwork and screens |
| `js/qr.js` | QR codes |
| `aws/` | The server for online saving |

## Run it

    npm test
    npm start     # http://localhost:8123/
    npm run stamp # after changing any js or css, before pushing

The stamp puts a version on every script, because the site's cache holds on to them for hours and an old one must never run beside a new one.

## Saving and upgrades

Each player gets a random ID on first run, and their game is kept under it in the browser. Settings shows the last five characters. Clearing the browser's data erases the game.

Saves carry a schema number, and `js/save.js` upgrades older ones a step at a time, keeping a copy of what was there before. **Never ship a change to the saved game without a migration and a fixture**: see `CLAUDE.md`.

An open game checks `version.json` once a minute and moves to a new version when it is next on the home screen.

## Online saving

With an API address in `js/config.js`, games are also saved online and can be opened on another device by QR code, link or ID. The server is one Lambda and one DynamoDB table in `aws/`. Each save names the revision it follows, so an older device can't overwrite newer progress: the player is shown both games and chooses.

Playing never waits for it. Without an address, or offline, games stay on the device and are sent later.

To deploy it, remove it or list the players, see [aws/README.md](aws/README.md).
