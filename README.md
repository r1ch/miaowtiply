# Miaowtiply

A times tables game for a tablet. Right answers earn coins, coins get your home ready, and a ready home earns you a cat to look after.

Plain HTML, CSS and JavaScript with inline SVG artwork. No build step and no dependencies. Made for the Silk browser on an Amazon Fire, portrait or landscape.

## How it plays

1. **Home:** buy the six things a cat needs (2,250 coins, or 15 perfect rounds).
2. **Visit:** the adoption centre asks 12 questions. 10 right passes, and you can try again any time.
3. **Choose:** pick one of six cats and name it.
4. **Care:** fresh water, food and a clean tray each day build trust, which never drops. Vet visits, grooming and toys too.

A round is 15 questions with no countdown, multiplying and dividing. Right first time earns 10 coins. A missed question shows its answer, comes back later, and then earns 5. Race mode is the same round against your own best time.

A question counts as **learned** when it is right first time in under 3 seconds on 3 different days. 11s and 12s join when 80% of the rest is learned, or from the grown-ups' settings.

## Where things are

| File | What |
|---|---|
| `js/config.js` | Every price, threshold and the cats |
| `js/facts.js`, `js/learning.js` | The questions, and which to ask next |
| `js/round.js`, `js/game.js` | Rounds, shop, visit and cat care |
| `js/save.js` | Saving: `load()` and `save(state)` |
| `js/art.js`, `js/app.js` | Artwork and screens |
| `aws/` | Draft server for saved games. **Not deployed or used yet** |

## Run it

    npm test
    npm start     # http://localhost:8123/
    npm run stamp # after changing any js or css, before pushing

The stamp puts a version on every script, because the site's cache holds on to them for hours and an old one must never run beside a new one.

## Saving

Progress is kept in the browser on one device. Clearing Silk's data erases it.

`aws/` is a draft Lambda and DynamoDB table that would keep it online instead. A long random id is the only key to a saved game, and each save names the revision it follows so an old tablet can't overwrite newer progress. To use it: set the deploy bucket in `aws/package.json`, run `cd aws && npm run deploy`, then add a second store to `js/save.js` that calls it.
