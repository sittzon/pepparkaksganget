# Pepparkaksgänget

*Den stora julrymningen*: a cooperative 3D platformer for three players aged 5-9, each on their own device (phone,
tablet or computer), playable in any modern browser and installable as an app. Kanel, Ingefära and Nejlika have just
jumped out of the oven and must get through the kitchen, the pantry and up the Christmas tree to the gingerbread
house. Nobody can lose, and nobody finishes until all three are there.

- **The song**: like the three gingerbread men in the Swedish children's song, they set off hand in hand, while the
  tomte and the goat stay home by their stove with their gingerbread pig. But the pig sneaks after them and hides
  somewhere in every level (behind a pot on the kitchen window sill, behind the jam jar, behind a pine cone in the
  tree); whoever touches him finds him, gets a happy oink and five bonus sprinkles for the jar, and he runs ahead to
  the next level. After 45 seconds a small pink arrow shows where he is. Friends standing still side by side hold hands.
- **Menu**: *Spela själv* (the room runs on the device itself: no server, works offline), *Ny grupp* (a group on the
  server, named by three pictures shown in the lobby, such as star, fir tree, mitten) or *Gå med* (tap a friend's three
  pictures). A link with `?grupp=` and the digits goes straight in, and a reload goes back into the same group. The
  house button in the lobby goes back to the menu.
- **Lobby**: tap a gingerbread man (one each; taken ones go grey with a tick), dress him in the wardrobe (hat, glasses,
  face thing; the die picks a fun mix; saved on the device), press *Klar!*. When everyone is ready: 3, 2, 1.
- **The level map**: six stops along a path in the lobby, a picture for each level. A level opens once someone in
  the room has finished the one before it (each device remembers its own finished levels, and they're pooled), and
  finished ones carry a star. Anyone taps a stop (or presses 1-6) and everyone starts there.
- **Köksbänken**: run, jump, collect sprinkles; sprinkle arcs show where to jump; a candy-cane bridge over the sink;
  falling in turns you into a soap bubble that floats you to the nearest friend.
- **Skafferiet**: a marshmallow trampoline, a gingerbread tower (jump on a friend's head and he carries you), a
  coloured button only one tie can press (a different tie each time) that drops the spaghetti ladder, and a sugar
  cube to push into a step.
- **Julbordet**: the Christmas table at lunch. A friend jumping on the ladle's handle throws whoever stands in its
  bowl up onto the cake stand, where a button tips the candy cane over the gap between the tables; the gravy-boat scale
  lifts the one on its right pan by as many friends as stand on its left, and up on the tins a button drops the
  licorice ladder. The rice pudding is slow to wade through (the almond is in it), and a clementine rolls about. The
  tomte and the goat have come looking for their pig: with a friend missing, the goat works the ladle and weighs the
  scale (alone, the tomte helps too).
- **Fönsterbrädan**: the window sill at dusk. A walkway of candle light crosses the gap between the sills only while
  someone stands on one of its two switches (hold it for the others, then they hold it for you). The Advent
  candlestick is a staircase of seven candles, lit by touching them; the top one needs a friend's head. When all seven
  glow, the inner window opens. A sleeping cat is a soft, purring bounce. Alone, the goat holds the switch and the tomte
  lights the top candle.
- **Julgranen**: present stairs, branches, a bouncy pink bauble; each player lights the bauble with their own tie's
  pattern, the star lights and grows a light bridge to the gingerbread house, which is decorated with every sprinkle
  collected.
- **Camera**: each device follows its own gingerbread man, zoomed in a little and looking ahead of where he runs, never past the level's edges; the lobby and in-between moments show the whole level.
- **Pepparkakshuset**: Christmas Eve at the gingerbread house, dark and bare. Each friend carries the gumdrop in his
  tie's colour on his head up the stepped candy roof to his own spot and lights his own window; two carry the big
  candy cane to the door together (it only moves while one holds each end) where it becomes a lamp post. Then the
  house lights up, the door opens, and all six are home: the three friends, the tomte, the goat and the pig. Alone,
  the tomte holds the cane's other end.
- **Hints**: arrows in your tie colour, each with a picture bubble of what to do there (bounce, stack on a friend,
  press the button in your colour, climb, push, stand in the ladle / jump on its handle, stand on the scale, hold
  the switch for a friend, touch the candle, carry your gumdrop, carry the cane together). They follow where you are
  and what is left, so two friends get the two halves of a teamwork step.
- **Playing with fewer**: a button or bauble whose tie isn't playing works for anyone / is lit already, and one player
  alone finds the ladder down. Someone joining mid-level floats in to a friend in a bubble.

Everything follows the design sketches (*Pepparkaksgänget – skisser*): the three builds, ties and faces, the
wardrobe's rules (the tie is never covered; no orange, blue or yellow accessories), the level layouts and props, the
animation notes (squash and stretch, breathing, blinking, eyes that follow friends, trailing ties and hats, each
character's own run and celebration), and the screen layouts.

## How it's built

On [fieldkit](https://github.com/sittzon/fieldkit), kept in `fieldkit/` as a git subtree. Plain ES modules, no
dependencies, no build step.

- **Server** (`server.js`): fieldkit's static host (brotli / gzip, ETags) and its generated service worker, so the
  game updates itself and plays offline once installed; fieldkit's WebSocket endpoint and fixed 20 Hz loop.
- **The room** (`shared/room.js`, `shared/protocol.js`): one room of up to three, one per group on the server
  (`Groups` in `server.js`; an empty group goes after three minutes), or in the page when playing alone
  (`public/local.js`). Each device is the authority on its own
  gingerbread man and sends where he is; the server keeps what they share (lobby, phase and level, the sprinkle jar,
  button and ladder, sugar cube, baubles, star and bridge, the goal) and sends it in fieldkit delta snapshots.
- **Levels and physics** (`shared/levels.js`, `shared/physics.js`): the three levels as data, and a forgiving
  platformer (coyote time, jump buffering, small hops, one-way shelves, bouncing, ladders, standing on and being
  carried by a friend) that the tests also run.
- **Page** (`public/`): `render.js` a WebGL2 renderer (instanced rounded shapes from `fieldkit/gfx/geometry.js`,
  a sun shadow map, soft cartoon light and an ink outline pass); `figures.js` the gingerbread men, faces and wardrobe;
  `scene.js` the levels' furniture and props; `game.js` this device's man, the friends between snapshots, moods and
  motion; `app.js` layout, input (`fieldkit/input/devices.js` for keyboard and gamepad, touch buttons), lobby and
  wardrobe; `audio.js` procedural sounds on `fieldkit/audio/core.js`; `net.js` fieldkit's `Connection`.

## Run

```sh
npm start             # http://localhost:8080  (PORT, HOST)
npm run dev           # reads files from disk on each request; GET /api/dev/level?n=0..3 jumps to a level (from this machine)
npm test
```

Node 20+ (the tests use Node 22's WebSocket for two headless players). The other devices open the address the server
prints for the home network. Browsers only install it as an app over HTTPS (or on `localhost`).

## Docker

```sh
PUBLIC_URL=http://$(ipconfig getifaddr en0):8643 docker compose up -d --build    # http://localhost:8643
```

`PUBLIC_URL` is the address the other devices open (the lobby shows it; inside a container the server can't see the
home network's address). `PORT=9000` changes the port; `MAX_GROUPS` (40) caps the groups at once. Health check: `GET /healthz`.

Older devices: the page needs WebGL 2 and Safari 15 or newer (an iPad Air 2 is fine). The CSP allows `ws:` and
`wss:` as Safari before 15.4 doesn't count a same-host WebSocket as `'self'`. Weaker devices start with fewer pixels,
no multisampling and a smaller shadow map, and every device lowers its resolution while frames run late. To host it for real, put it
behind a TLS reverse proxy that passes WebSocket upgrades on `/ws`.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Walk | ◀ ▶ buttons | ← → or A D | D-pad or left stick |
| Jump (hold to jump higher; hold on a ladder to climb) | the round button in your tie colour | Space, ↑ or W | A / ✕ |
| Wardrobe | tap | ← → change, ↑ ↓ tab, Enter ready, Esc back | |

## fieldkit subtree

```sh
git subtree pull --prefix fieldkit https://github.com/sittzon/fieldkit.git main --squash   # update the engine
```
