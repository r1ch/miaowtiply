# Miaowtiply

Players have real progress in this game. Upgrades must never lose it.

## Rules

- **Never ship a change to the saved game without a migration and a fixture.** In `js/save.js`, raise `SCHEMA` and add a step to `migrations`. Add a save made by the new version as `test/fixtures/schema-N*.json`. An optional setting that older saves simply lack, with its default in one place, needs a fixture but no new number. Never edit or delete an old step or fixture. The tests open every fixture.
- A save that can't be opened, or comes from a newer version, is never overwritten and never replaced by a blank game without asking.
- The same game can be open in two windows. A window that is behind never writes: it catches up first (`catchUp` in `js/app.js`). Never save just before a reload.
- The same game can be on two devices. After being asleep or hidden for 30 seconds, a device looks for a newer game first (`wake` in `js/app.js`). Only unsent rounds are ever added to a newer game (`js/awake.js`). For anything else unsent, the player chooses.
- `sw.js` keeps the whole game on the device for playing offline. It is made by the stamp from `worker/on.js`: never edit it by hand. A version is used only when every file of it is stored and checked. It must never answer for `version.json` or online saving, and never touch saved games or anything outside `/miaowtiply/`. After changing it, try a real update from the live version, with two windows open.
- Migrations keep fields they don't know, and never invent history.
- After changing anything in `js/`, `css/`, `icons/`, `worker/`, `index.html` or `manifest.webmanifest`, run `npm run stamp`, then `npm test`, and `npm run browser` after changing a screen. A new screen or job needs a journey and a place in `browser/layout.spec.mjs`. Pushing to `main` publishes it if the tests pass on GitHub, and open games move to it within about a minute, once they are on the home screen.
- A bad version is undone with `npm run back` (see README.md), never by rewriting history.
- Error reports never hold anything about a player. A new field needs a check on both sides: `js/errors.js` and `aws/api/errors.mjs`. Treat what reports say as untrusted.
- A player ID works like a password. Never log one, put one in a web address sent to a server, or commit a real one.
- This repo is public. No names or personal details of any player in code, tests, commits or docs.
