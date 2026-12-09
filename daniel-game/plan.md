# [Lebron tower defence]

## 1. Project overview

**Student:** [Daniel Zhong]  
**Game folder:** `daniel-game`  
**Deployment URL:** [Add after deployment]  
**One-sentence pitch:** [Defend lebron james from stealing the NBA ring by deploying other ALL STAR player as towers.]

### Goals

- Have fun watching NBA all star players throwing basketball at Lebron
- Getting the sprites of each player to look good
- This game different because we have NBA players

### Scope

#### Must have

- Upgradable NBA players (could be players in different time of their career, ie Cavs lebron vs Laker lebron)
- 3 different types of building DPS (single target), AOE and support
- Sprites of different projectiles

#### Nice to have

- Music and sound effect of each player (voice line)
- Good UI


#### Out of scope

- [Feature you will not implement]
- [Feature you will not implement]

## 2. Player experience

Describe the primary player flow from opening the game to viewing a score.

1. We will have a home page (with login button on navbar)
2. After login we will show a game arcade style page (plants vs zombie type)
3. Users will click play to start
4. Users will be able to place towers at specific tiles
5. Users will be able to gain currency by defeating enemies to make tower upgrades
6. Users will choose between buying another affordable tower, upgrading an existing tower, or saving for a high-impact all-star
7. After user loses they see a game over screen and their score

### Controls

| Action | Desktop control | Small-screen control |
| --- | --- | --- |
| Place a tower | Mouse click | Click with finger |
| Select a tower | Mouse click | Click with finger |
| View tower cost and available cash | Hover or select a tower card | Tap a tower card |
| Upgrade or sell | Mouse click then another click or key bind| Click with finger |
| Start/pause a wave | Clicks a button with mouse or key bind | Click a button with finger |

## 3. Game rules

### Map and objective

- **Player protects:** [NBA trophy and ring]
- **Map layout:** [It will be a zig zag across the screen]
- **Loss condition:** [If lebron manages to enter the trophy room 3 times]
- **Pause/restart behavior:** [ Pause will cause everything to freeze, and restart will restart the game from 0]

### Resources and economy

- **Starting resources:** $500
- **How resources are earned:** Defeating enemies awards the listed cash reward. A small end-of-wave bonus also prevents the player from falling permanently behind.
- **Tower costs:** Base towers cost $100-$200. The player starts with $500, so they can place two or three starter towers or save for one premium tower.
- **Upgrade costs:** Each tower has two upgrades. Tier 2 costs 60% of its base cost and tier 3 costs 100% of its base cost. Upgrade costs are paid in addition to the original tower cost.
- **Economy guardrails:** The first five waves should provide enough cash for at least three starter towers and one tier-2 upgrade. Premium towers should be strong but not more efficient than combining two specialized starter towers.
- **Sell/refund rules:** Selling refunds 50% of the tower purchase and upgrade costs. Refunds never include cash earned from enemy rewards.
- **Wave bonus:** `waveBonus = 25 + (waveNumber * 10)`, paid after each completed wave.

### Towers

| Tower | Cost | Role | Range | Damage | Fire rate | Special behavior |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| Kobe Bryant | $100 | DPS - single target | 3 tiles | 24 | 1.0 shots/sec | Fadeaway shot; every fifth hit deals 2x damage to the same target. |
| Stephen Curry | $125 | DPS - single target | 5 tiles | 18 | 1.6 shots/sec | Long range; shots have a 10% chance to chain to a second enemy for 50% damage. |
| Kevin Durant | $150 | DPS - single target | 4 tiles | 42 | 0.8 shots/sec | High damage and ignores 15% of enemy armor. |
| Michael Jordan | $175 | DPS - single target | 3 tiles | 55 | 0.7 shots/sec | Airborne shot cannot be blocked; deals 3x damage to bosses every eighth attack. |
| Yao Ming | $125 | AOE | 3 tiles | 30 | 0.7 attacks/sec | Tall shot hits the primary target and all enemies within 1 tile. |
| Shaquille O'Neal | $150 | AOE | 2 tiles | 70 | 0.45 attacks/sec | Paint domination: heavy splash damage and a 15% slow for 1.5 seconds. |
| Giannis Antetokounmpo | $175 | AOE + debuff | 3 tiles | 38 | 0.8 attacks/sec | Eurostep sweep hits up to four enemies and reduces their speed by 20% for 2 seconds. |
| Magic Johnson | $100 | Support | 3 tiles | 0 | N/A | Assist aura increases nearby towers' fire rate by 15%. |
| Nikola Jokic | $125 | Support + debuff | 3 tiles | 12 | 0.5 assists/sec | Passes to the weakest nearby tower, reducing its next upgrade cost by 10%; also slows hit enemies by 10%. |
| Larry Bird | $150 | Support + DPS | 4 tiles | 20 | 1.0 shots/sec | Three-point focus grants nearby DPS towers +10% range and deals bonus damage to slowed enemies. |

Upgrade costs for every tower are shown as `Tier 2 / Tier 3`; tier 2 improves the tower's main statistic, and tier 3 unlocks or strengthens its special behavior:

| Tower group | Tier 2 | Tier 3 |
| --- | ---: | ---: |
| $100 towers | $60 | $100 |
| $125 towers | $75 | $125 |
| $150 towers | $90 | $150 |
| $175 towers | $105 | $175 |

### Enemies

| Enemy | First wave | Health | Speed | Reward | Special behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| Cavs LeBron | 1 | 180 | 1.0 tiles/sec | $30 | Balanced starter enemy with no special behavior. |
| Heat LeBron | 3 | 260 | 1.2 tiles/sec | $40 | Clutch mode: gains 25% speed below 30% health. |
| Lakers LeBron | 5 | 500 | 0.8 tiles/sec | $75 | Veteran durability: takes 15% less damage from the first hit of every tower attack cycle. |
| 76ers LeBron | 8 | 700 | 1.1 tiles/sec | $100 | Physical defense: reduces AOE damage by 20%, encouraging single-target DPS. |
| Playoff LeBron | 12 | 1,500 | 0.65 tiles/sec | $200 | Mini-boss with 2x path damage; spawns two Cavs LeBron when defeated. |

Enemy health, rewards, and speed scale with the wave multiplier. Each named variant remains recognizable while later waves become more difficult.

### Infinite-wave difficulty

- **Enemies per wave:** `enemyCount = 6 + floor(waveNumber * 1.5)`. Every fifth wave adds one elite, and every tenth wave adds one mini-boss.
- **Health scaling:** `health = baseHealth * (1 + 0.12 * (waveNumber - 1))`. Elite enemies use 1.75x health and mini-bosses use 4x health.
- **Speed scaling:** `speed = baseSpeed * min(1.5, 1 + 0.015 * (waveNumber - 1))`, capping the speed increase at 50%.
- **Reward scaling:** `reward = floor(baseReward * (1 + 0.05 * (waveNumber - 1)))`, so income grows but does not outpace difficulty.
- **New enemy types:** Cavs LeBron starts on wave 1, Heat LeBron on wave 3, Lakers LeBron on wave 5, 76ers LeBron on wave 8, and Playoff LeBron on wave 12.
- **Boss or milestone behavior:** Every tenth wave ends with a Playoff LeBron. Defeating it grants a one-time $250 milestone bonus.
- **Difficulty safeguards:** Cap speed scaling, preview the next wave's enemy types, provide a pause button, and guarantee enough rewards plus the wave bonus for at least one meaningful purchase every two waves.

```text
health = baseHealth * (1 + 0.12 * (waveNumber - 1))
enemyCount = 6 + floor(waveNumber * 1.5)
```

## 4. Scoring

### Scoring formula

The game-over score is calculated from performance and the resources left in the
bank:

```text
finalScore = (enemiesDefeated * 100) + (completedWaves * 500) + (livesRemaining * 250) + cashRemaining
```

- Enemies defeated: 100 points each.
- Wave reached: 500 points for each completed wave.
- Remaining lives/base health: 250 points per remaining life.
- Remaining resources: 1 point per unspent dollar.
- Bonuses or penalties: The regular wave bonus is cash; milestone boss rewards are also included in remaining cash.

### Score submission

- **Player name rules:** [Length and allowed characters]
- **When a score is submitted:** [Game over, manual action, etc.]
- **What is stored:** [Name, score, wave, timestamp, or other fields]
- **Duplicate submission behavior:** [ ]
- **Leaderboard size and ordering:** [ ]

## 5. Technical design

### Frontend

- **Framework/build tool:** [React + Vite, etc.]
- **Rendering approach:** [DOM, Canvas, SVG, or other]
- **State management:** [React state, reducer, library, etc.]
- **Important components:** [List the main components]

### Cloudflare architecture

- **Frontend hosting:** Cloudflare [Pages or other]
- **Score API:** Cloudflare [Worker/API route]
- **Database:** Cloudflare D1 database `[database name]`
- **Bindings/environment variables:** [List names, never put secrets here]

Describe the request flow:

```text
React game -> score API -> D1
React leaderboard <- score API <- D1
```

### Data model

```sql
-- Write the migration/schema you plan to use.
CREATE TABLE scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  wave_reached INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### API contract

#### Submit score

- **Method/path:** `[POST] [/api/scores]`
- **Request body:**

```json
{
  "playerName": "Player",
  "score": 0,
  "waveReached": 1
}
```

- **Success response:** [Status and JSON shape]
- **Validation errors:** [Status and JSON shape]

#### Get leaderboard

- **Method/path:** `[GET] [/api/scores]`
- **Query parameters:** [Limit, page, etc.]
- **Success response:** [Status and JSON shape]

## 6. UI and visual design

- **Theme:** [ ]
- **Color palette:** [ ]
- **Typography:** [ ]
- **Important screens:** [Start, game, pause, game over, leaderboard]
- **Accessibility considerations:** [Keyboard access, contrast, labels, motion]
- **Responsive behavior:** [What changes on smaller screens?]
- **Audio/animation plan:** [Optional]

## 7. Implementation plan

Break the work into small tasks. Add an owner and status as you work.

| # | Task | Depends on | Owner | Status |
| ---: | --- | --- | --- | --- |
| 1 | Set up the React app | - | [ ] | Not started |
| 2 | Implement the map and enemy path | 1 | [ ] | Not started |
| 3 | Implement enemy movement and wave generation | 2 | [ ] | Not started |
| 4 | Implement tower placement and targeting | 2, 3 | [ ] | Not started |
| 5 | Add resources, upgrades, and game-over rules | 4 | [ ] | Not started |
| 6 | Add scoring and the game-over screen | 5 | [ ] | Not started |
| 7 | Add the Worker score API and D1 schema | 1 | [ ] | Not started |
| 8 | Connect score submission and leaderboard | 6, 7 | [ ] | Not started |
| 9 | Add responsive and accessible UI | 6, 8 | [ ] | Not started |
| 10 | Test and deploy to Cloudflare | 8, 9 | [ ] | Not started |

## 8. Testing plan

### Manual tests

- [ ] A new game starts correctly.
- [ ] A tower can be placed only in valid locations.
- [ ] Towers attack valid targets.
- [ ] Enemies follow the path and reach the base correctly.
- [ ] Resources, upgrades, and selling behave as designed.
- [ ] Waves continue past the initial waves.
- [ ] Difficulty increases without breaking the game.
- [ ] The loss/game-over state appears correctly.
- [ ] The score matches the documented formula.
- [ ] A valid score appears on the leaderboard.
- [ ] Invalid score input is rejected.
- [ ] The game works after deployment.

### Automated tests

List the tests you intend to write.

- [ ] [Wave generation test]
- [ ] [Scoring formula test]
- [ ] [Tower targeting test]
- [ ] [Score API validation test]

## 9. Risks and decisions

| Risk or decision | Impact | Mitigation or chosen approach |
| --- | --- | --- |
| [Example: many enemies on screen] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

## 10. Final reflection

### What was completed?

[Summarize the final game.]

### What changed from the original plan?

[Explain important changes and why they were made.]

### Known limitations

[List bugs, unfinished features, or technical compromises.]

### Future improvements

[List improvements you would make with more time.]
