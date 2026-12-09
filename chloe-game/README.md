# Cursed Kingdom — Map Preview

The title screen offers three save slots. Each slot can hold a separate
kingdom; progress, including towers and an active wave, saves automatically in
the browser. Choose **Continue** to resume a save or **Delete** to clear that
slot. Saves are stored locally in the browser and are not shared across
browsers or devices.

Starting a new game opens the battlefield selection. There are two maps at
each crown rating from one to five; higher ratings have longer routes and
tougher enemy waves. Every battlefield has its own road layout and a distinct
color palette inspired by its name, visible both in its preview and on the game
map. A save remembers its selected map; continuing it restores the map before
loading the saved towers and wave.

The map loads `map.configuration` and renders each tile as a black-outlined,
square cell. You start with 200 Rubies. An Archer Tower costs 100 Rubies when
placed, and each defeated Skeleton rewards 5 Rubies. Your current balance is
shown above the map. Buildable tiles on the selectable maps are directly beside
the enemy road, keeping tower placements within range. Click an empty buildable
tile to open the tower manager, select the Archer Tower, then click an empty
buildable tile to place it. The tower panel
stays open after placement. Use Close to dismiss the panel; closing also cancels
an active placement. Click an empty buildable tile or placed tower to open it
again.
The 100x100 sprite scales proportionally to fit its tile.
The Archer Tower displays a translucent, to-scale 150px range circle while
choosing a placement tile; the preview disappears when the tower is placed.
The Archer Tower targets the furthest-along Skeleton within its 150px range,
fires an arrow once per second, and deals 15 damage per hit. Skeletons start
with 30 health, so two Archer hits defeat them in the first five waves. Their
health increases by 15 at the start of each five-wave block. Their health bars
shrink with damage, and they leave the path when defeated. Waves continue
indefinitely: enemy counts cycle through 5, 8, 11, 14, and 17, then reset to 5.
Higher-crown maps increase enemy counts and movement speed, but enemy health
always follows the same wave-based rule regardless of map.
Start each wave to send Skeleton enemies along the road from the start to the
goal. The keep starts with 100 health and loses 2
health for every enemy that reaches the goal; the game ends only when its
health reaches zero. Each 100x100 sprite is scaled to fit within its map tile.
Pause freezes movement, spawning, and attacks. Start Over lets you restart the
current/last wave or restart the whole game, including restoring keep health
and Ruby balance, and removing placed towers.

Serve this folder over HTTP so the browser can fetch the configuration:

```bash
cd chloe-game
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The configuration's `Width`, `Height`, and
`tile_size` must match the dimensions of `map_detail`. Tile values are `0`
(grass), `1` (road), `2` (buildable), `3` (start), and `4` (end).
