# Sprite folders

The game starts with CSS player/enemy shapes and automatically uses an image
when the matching file below is added. Keep transparent backgrounds where
possible. PNG files are recommended.

## Images already in use

These supplied images are connected to the home preview and game entities:

- Kobe: `kobe_bryant/kobe_bryant_lv1.png` and `kobe_bryant/kobe_bryant_shop.png`
- Stephen Curry: `stephen_curry/stephen_curry_lv1.png` and `stephen_curry/stephen_curry_shop.png`
- Cavs LeBron: `lebron/cavs_lebron.png`

## Tower images

Each tower uses `towers/<player>/tier-1.png`, `tier-2.png`, `tier-3.png`, and
`shop.png`. The shop image is optional; the game falls back to initials.

- `towers/kobe_bryant/`
- `towers/stephen_curry/`
- `towers/kevin_durant/`
- `towers/michael_jordan/`
- `towers/yao_ming/`
- `towers/shaquille_oneal/`
- `towers/giannis_antetokounmpo/`
- `towers/magic_johnson/`
- `towers/nikola_jokic/`
- `towers/larry_bird/`

## Enemy images

Add these files in `enemies/` to replace the colored placeholder figures:

- `cavs-lebron.png`
- `heat-lebron.png`
- `lakers-lebron.png`
- `sixers-lebron.png`
- `playoff-lebron.png`

## Projectiles

Add `projectiles/basketball.png` to replace the CSS basketball projectile.
