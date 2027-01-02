# Miaowtiply

A times tables game for a tablet. Right answers earn coins, coins get your home ready, and a ready home earns you a cat to look after.

Plain HTML, CSS and JavaScript with inline SVG artwork. No build step, and nothing it depends on: Playwright is only for testing. Made for the Silk browser on an Amazon Fire, portrait or landscape.

## How it plays

1. **Home:** buy the six things a cat needs (2,250 coins, or 15 perfect rounds).
2. **Visit:** the adoption centre asks 12 questions. 10 right passes and earns a certificate, and you can try again any time.
3. **Save up:** choose a cat to save for (1,500 to 11,500 coins). Change your mind any time. Then bring it home and name it.
4. **Care:** a new cat peeks out of its carrier until its first meal or stroke. A card at home shows today's jobs: food, water and the litter tray. Doing all three builds trust, which never drops. Food and litter come in bags from the cupboard; the tray is scooped by hand, then topped up. Missed days cost nothing, and only today's jobs are ever shown. Bubbles, the laser, the robot fish and the feather need topping up after so many plays; every other toy is free for ever. The scratching post wants new rope after 60 days of care. New toys come into the shop by date. Vet visits and grooming too, and big things to save for, up to a 20,000-coin cat garden.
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
| `js/offline.js`, `worker/` | Opening without a connection |
| `js/errors.js`, `js/scrub.js` | Reporting errors, with nothing personal in them |
| `js/progress.js` | The grown-ups' progress maps |
| `js/art.js`, `js/app.js` | Artwork and screens |
| `js/qr.js`, `js/passport.js` | QR codes, and the cat passport |
| `test/`, `browser/` | The tests, without and with a real browser |
| `aws/` | The server for online saving |

## Run it

    npm test
    npm ci && npx playwright install chromium-headless-shell webkit   # once, for the browser tests
    npm run browser                                                   # plays the game in real browsers
    npm start     # http://localhost:8123/
    npm run stamp # after changing any file of the game, before pushing

The stamp puts a version on every script, because the site's cache holds on to them for hours and an old one must never run beside a new one. It also makes `sw.js`. Changes don't show on a device that has opened the game before until they are stamped.

The browser tests are in `browser/`: whole journeys, every saved game there has been, playing offline, an update from the version before, and where everything is on six shapes of screen. They use a pretend saving service and can't reach the real one. To run some of them, add part of a name: `npm run browser -- journeys`. To see what happened in a failure, add `--trace on`, then `npx playwright show-trace` with the file it names. On macOS 14 only Chromium runs, and GitHub runs both.

## Publishing, and going back

Every push is tested on GitHub (`.github/workflows/publish.yml`), in Chromium and WebKit too. A push to `main` that passes is published, and one that fails is not: the site stays as it was. After publishing, `browser/live.mjs` opens the live game and asks the saving service a question that changes nothing. If that fails, the new version is still live, so look at once. GitHub tells whoever pushed about a failure, as set under Settings, Notifications, Actions on their GitHub account.

If a new version turns out to be bad, this goes back to the one before:

    npm run back                # a rehearsal: says what it would do, and checks it
    npm run back -- --publish   # does it, once the tests on GitHub pass

To go further back, add a commit: `npm run back -- COMMIT --publish`. The old code goes out as a new version, so open games and offline copies move to it as usual. History, the server and your own folder stay as they are. It refuses when saved games have changed format since, because the old version couldn't open them. The tests go back with the game; a version from before the browser tests gets the basic ones.

## Saving and upgrades

Each player gets a random ID on first run, and their game is kept under it in the browser. Settings shows the last five characters. Clearing the browser's data erases the game from that device. If it was saved online, the cat passport brings it back: a page to print or keep as a picture, in the settings under "Play on another device". It is drawn on the device and holds the whole player ID, so it is as private as the ID.

Saves carry a schema number, and `js/save.js` upgrades older ones a step at a time, keeping a copy of what was there before. **Never ship a change to the saved game without a migration and a fixture**: see `CLAUDE.md`.

An open game checks `version.json` once a minute and moves to a new version when it is next on the home screen.

## Playing offline

After one visit with a connection, the game opens without one. `sw.js` is a service worker for `/miaowtiply/` only. It stores every file of a version, checks each against its fingerprint, and uses a version only when it is complete. Then the page moves to it at home, as before. Saved games are not part of it, and `version.json` and online saving always go to the network.

If it goes wrong:

- **Switch it off everywhere:** set `OFFLINE = false` in `js/config.js`, stamp, test and push. Each device removes the worker and its files the next time it is online with the game open. Saved games stay. Don't just delete `sw.js`: devices would keep the one they have.
- **A new version can't be stored:** after half an hour of trying, the page removes the worker and loads from the site.
- **The old version keeps coming back:** the page removes the worker at its next try, 10 minutes later.
- **A stored version won't start:** a check in `index.html` removes the worker after 15 seconds, if there is a connection.

## Online saving

With an API address in `js/config.js`, games are also saved online and can be opened on another device by QR code, link or ID. The server is one Lambda and one DynamoDB table in `aws/`. Each save names the revision it follows, so an older device can't overwrite newer progress: the player is shown both games and chooses.

Playing never waits for it. Without an address, or offline, games stay on the device and are sent later.

## When something breaks

An error on any device is reported, and nothing is shown to the player. A report holds the game version, the error and where in the code it happened, the screen, the kind of browser and device, and whether it was online. It never holds a player ID, a name, an answer, a saved game or a full address: `js/scrub.js` takes those out on the device, and the server does it again. Each error goes once a session, 5 a day for each device at most, and reports are deleted after 30 days. To see them:

    ./aws/errors.sh --profile PROFILE

To deploy the server, remove it or list the players, see [aws/README.md](aws/README.md).
