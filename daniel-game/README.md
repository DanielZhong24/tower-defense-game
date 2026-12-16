# Kingdom Defense

## Run locally

Serve this folder over HTTP so the game can load `map.configuration` and check
for optional sprites. From the repository root, run:

```powershell
Set-Location .\daniel-game
python -m http.server 8000
```

Then open `http://localhost:8000/`. The home page links to `game.html`.

## Controls

- Choose a player in the Lineup shop, then click an empty green tile.
- Click a placed tower to upgrade it or sell it for half its purchase and
  upgrade cost.
- Start the next wave when ready. Pause with the Pause button or the `P` key.
- Use the mouse wheel or + / − to zoom; drag the map to pan.

The sprite paths and folder list are in [`sprites/README.md`](./sprites/README.md).
