// Every price, threshold and piece of pacing lives here.

// Online saving. Empty means off: games stay on the device, and the controls for other devices are hidden.
// Keep a copy of the game on the device, so it opens without a connection? false takes it off every device again: see README.md.
export const OFFLINE = true

export const ONLINE = { api: 'https://fm8fv0y22c.execute-api.eu-west-1.amazonaws.com' }

export const ROUND = {
  questions: 15,
  learning: 10,      // still being learned; the rest are already known
  newPerRound: 3,    // at least this many brand new ones...
  maxInProgress: 40, // ...until this many are on the go at once
  firstTimeCoins: 10,
  retryCoins: 5,
  retryGap: 3        // a missed question comes back after this many others
}

export const LEARNED = { days: 3, underMs: 3000 }

// How much history a saved game holds, so it never grows without end
export const KEEP = { times: 5, slowestMs: 60000, days: 400 }

export const TABLES = {
  choices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], // what settings offers
  start: [2, 3, 4, 5, 6, 7, 8, 9, 10],      // what a new game asks
  later: [11, 12],
  unlockShare: 0.8   // 11s and 12s join when this share of the rest is learned
}

export const HOME_ITEMS = [
  { id: 'post', name: 'Scratching post', price: 550, praise: 'A scratching post! That will save your sofa.' },
  { id: 'bed', name: 'Cat bed', price: 450, praise: 'What a cosy bed.' },
  { id: 'carrier', name: 'Cat carrier', price: 450, praise: 'A carrier, for a safe trip home.' },
  { id: 'litter', name: 'Litter tray', price: 350, praise: 'The litter tray is in a good quiet spot.' },
  { id: 'bowls', name: 'Food and water bowls', price: 250, praise: 'Bowls for food and water. Perfect.' },
  { id: 'food', name: 'First bag of food', price: 200, praise: 'Dinner is ready and waiting!' }
]

export const VISITOR = 'Jo'
export const VISIT = { questions: 12, pass: 10 }

// Food and litter come in bags. One use a day: a meal, or a top-up after scooping the tray.
// Two good rounds (300 coins) should always cover both small bags, and one round a day keeps a cat fed and clean: see test/upkeep.test.mjs.
export const SUPPLIES = {
  maxBags: 3,  // of each kind
  firstBag: 4, // uses in the free bags that come with the first food and the litter tray
  food: { name: 'Cat food', use: 'meal', bags: [{ id: 'small', price: 200, uses: 2 }, { id: 'big', price: 450, uses: 5 }] },
  litter: { name: 'Cat litter', use: 'top-up', bags: [{ id: 'small', price: 80, uses: 2 }, { id: 'big', price: 210, uses: 6 }] }
}
export const CLUMPS = 3 // to scoop each day, however many days were missed

export const CARE = {
  vet: { price: 300, everyDays: 14, remindDays: 3 },
  groom: { price: 200, shinyDays: 3 },
  rope: { price: 600, everyDays: 60, remindDays: 7 } // for the scratching post. Counted in days of care, not calendar days.
}

export const EXTRAS = [
  { id: 'perch', name: 'Window perch', price: 3000, big: true },
  { id: 'tree', name: 'Cat tree', price: 8000, big: true },
  { id: 'garden', name: 'Cat garden and cat flap', price: 20000, big: true }
]

// One toy and one piece of outfit can be owned without a box. Each box allows more, and opens a room.
export const BOXES = [
  { id: 'toybox', name: 'Toy box', price: 1500, opens: 'toys', room: 'Play room' },
  { id: 'dressingbox', name: 'Dressing-up box', price: 1500, opens: 'outfits', room: 'Dressing room' }
]
// Names, slots and pictures are in coats.js and art.js, under the same ids. Ids are in saved games: never change one.
export const TOY_PRICES = { cardboard: 200, mouse: 300, ball: 400, feather: 500, yarn: 700, bubbles: 900, laser: 1500, tunnel: 2500, fish: 4000, catnip: 800, daffodil: 1200, egg: 1800, duck: 1500, whirly: 2600, pool: 3600 }
// The first day a toy is in the shop, by the device's own calendar. Before then it is not shown. Without a date it is always there.
export const TOY_FROM = { catnip: '2027-02-01', daffodil: '2027-03-01', egg: '2027-03-15', whirly: '2027-04-01', duck: '2027-05-01', pool: '2027-06-01' }
export const NEW_DAYS = 30 // how long it then says New!
// Some toys run down by being played with, never by time passing. The rest are free for ever, so there is always something to play with.
export const TOY_UPKEEP = {
  bubbles: { price: 60, plays: 6, says: 'The bubbles have all been blown! They need more mix.', fix: 'More bubble mix' },
  laser: { price: 80, plays: 8, says: 'The laser pointer is having a rest. It needs new batteries.', fix: 'New batteries' },
  fish: { price: 80, plays: 8, says: 'The robot fish is fast asleep. It needs new batteries.', fix: 'New batteries' },
  feather: { price: 50, plays: 8, says: 'The feather toy has been loved a lot. It needs some mending.', fix: 'Mend it' }
}
export const PLAY_MS = 5000 // a toy has to be out this long to count as played with
export const OUTFIT_PRICES = {
  flower: 400, party: 500, beanie: 600, beret: 700, sunhat: 800, tophat: 1200, pirate: 1500, wizard: 2500, crown: 5000,
  glasses: 500, sunglasses: 900, hearts: 1200,
  collar: 300, bow: 400, bandana: 500, scarf: 700, medal: 1500, pearls: 2500,
  jumper: 1500, tutu: 2500, cape: 4000
}

// A cat that has just come home stays in its carrier until the first of any of these
export const ARRIVING = { id: 'peeking', until: ['feed', 'stroke'], text: '{cat} is peeking out. Try a meal or a stroke!' }

// Trust = number of days with food, water and a clean tray. It never goes down.
export const TRUST = [
  { at: 0, id: 'out', text: '{cat} has come out to explore.' },
  { at: 4, id: 'purring', text: '{cat} purrs when you come in.' },
  { at: 7, id: 'lap', text: '{cat} trusts you enough to sit on your lap.' }
]

// Anyone already saving for a cat keeps the price they were shown, if it goes up later
// How each one looks is in coats.js, under the same id. Ids are in saved games: never change one.
export const CATS = [
  { id: 'ginger', price: 1750, look: 'Ginger tabby', nature: 'Cheeky. Always first to breakfast.' },
  { id: 'black', price: 1500, look: 'Black cat', nature: 'Shy and gentle. Loves a quiet cuddle.' },
  { id: 'grey', price: 1500, look: 'Fluffy grey', nature: 'Sleepy. Naps are a hobby.' },
  { id: 'calico', price: 2250, look: 'Calico', nature: 'Bossy. Knows exactly what to ask for.' },
  { id: 'cream', price: 2250, look: 'Cream with dark ears', nature: 'Chatty. Has an opinion on everything.' },
  { id: 'tuxedo', price: 1750, look: 'Black and white', nature: 'Brave. Explores every cupboard.' },
  { id: 'golden', special: true, price: 3000, look: 'Golden leopard', nature: 'Graceful. Walks as if the floor is a stage.' },
  { id: 'snowdrop', special: true, price: 3500, look: 'Snow white', nature: 'Calm and kind, with one blue eye and one gold.' },
  { id: 'moonlight', special: true, price: 4000, look: 'Moonlight', nature: 'Dreamy. Has real stars in that fluffy fur.' },
  { id: 'candyfloss', special: true, price: 4500, look: 'Candyfloss', nature: 'Sweet as can be. Loves everyone.' },
  { id: 'milkyway', special: true, price: 5000, look: 'Milky Way', nature: 'Out of this world. Keeps a few planets close by.' },
  { id: 'lightning', special: true, price: 5500, look: 'Lightning Strike', nature: 'A rock star. Lights up every room.' },
  { id: 'aurora', special: true, price: 5500, look: 'Northern Lights', nature: 'Quiet and mysterious. Glows when happy.' },
  { id: 'nightwing', special: true, price: 5500, look: 'Midnight Butterfly', nature: 'Flies on tiptoe. Butterflies follow along.' },
  { id: 'rainbow', special: true, price: 6000, look: 'Rainbow', nature: 'Cheers everyone up, even on rainy days.' },
  { id: 'mermaid', special: true, price: 7000, look: 'Mermaid', nature: 'Blows bubbles. Dreams of fish.' },
  { id: 'unicorn', special: true, price: 8500, look: 'Unicorn', nature: 'Very rare. Makes wishes with that golden horn.' },
  { id: 'fairy', special: true, price: 11500, look: 'Flower fairy', nature: 'The rarest of all. Flutters when nobody is looking.' }
]

export const NAME_IDEAS = ['Biscuit', 'Pickle', 'Moon', 'Waffles', 'Pepper', 'Socks', 'Mango', 'Dot']
export const NAME_LENGTH = 14
