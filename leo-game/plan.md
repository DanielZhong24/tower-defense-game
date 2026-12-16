# [Outpost//Zero]

## 1. Project overview

**Student:** [Leo Q.]  
**Game folder:** `[leo-game]`  
**Deployment URL:** [Add after deployment]  
**One-sentence pitch:** This is a sci-fi tower defense game with lots of plot-twists, unexpected surprises, and vfx and sfx

### Goals

- Players should enjoy the flow and the overall gameplay.
- The main challange is to stay standing as long as you can.

### Scope

#### Must have

- different towers and enemies.
- a leaderboard and pre-game upgrades
#### Nice to have

- tower skins
- tower upgrades
- bosses/milestones


## 2. Player experience

Describe the primary player flow from opening the game to viewing a score.

1. Log in/sign up to the home page and starting the game.
2. Use your starting materials to build towers.
3. Starting and surviving waves
4. Losing/ending the game.
5. Going back to the home page.
6. Viewing the leaderboard.

### Controls

| Action | Desktop control | Small-screen control |
| --- | --- | --- |
| Place a tower | [left click] | [tap plot] |
| Select a tower | [left click] | [tap tower] |
| Upgrade or sell | [left click + sell/upgrade] | [tap tower + sell/upgrade] |
| Start/pause a wave | [P/S key] | [tapping the icon] |

## 3. Game rules

### Map and objective

- **Player protects:** A Base
- **Map layout:** The Outpost map uses a winding route; the hangar also offers a horizontally mirrored route.
- **Tile legend:** Hazard zone (0), transit conduit (1), deployment pad (2), enemy gate (3), command core (4), perimeter plating (5). Futuristic terrain tiles use distinct panel textures and a matching tech palette.
- **Loss condition:** If enough enemies break into your base you lose.
- **Pause/restart behavior:** You can pause the game if you need to take a break or AFK.  You can restart the game if you already know that you're going to lose, but restarting will make you lose all your progress and rewards.
- **Game modes:** Endless survival and a 20-wave Campaign.
- **Tutorial:** Optional four-step field training, automatically offered to new local profiles.

### Resources and economy

- **Starting resources:** 3 scrap metal, 1 energy core, and 1 engine. (these may vary)
- **How resources are earned:** Defeating enemies
- **Tokens:** Before waves 5, 10, 15, etc., a notification announces the trader at the base. Click the base to open the trader and exchange 1 scrap for 1 token, 1 energy core for 3 tokens, or 1 engine for 5 tokens.
- **Permanent unlocks:** Spend saved tokens in the hangar to unlock Railgun (8 tokens) and Cryo Field (6 tokens).
- **Tower costs:** All tower costs vary
- **Upgrade costs:** All upgrade costs vary
- **Sell/refund rules:** May vary

### Towers

| Tower | Cost | Attack type | Range | Damage | Fire rate | Special behavior |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| [Gunner] | [3 scrap metal, 1 energy core, 1 engine] | [Pea shooter] | [25 pixels] | [3 dps] | [2 tps] | [selling will make it explode damaging nearby enemies] |
| [Lance] | [5 scrap metal, 2 energy cores, 3 engine] | [Piercing beam] | [2 tiles (about 216 pixels)] | [2 DPS (0.5 damage per shot)] | [4 shots per second] | [The laser pierces enemies; beam stays visible briefly] |
| [Devestator] | [7 scrap metal, 3 energy core, 5 engine] | [Aoe ] | [15 pixels] | [7 dps] | [6 tps] | [N/A ] |
| [Railgun] | [6 scrap, 2 cores, 3 engines] | [Long-range single target] | [2.4 tiles] | [12 per shot] | [0.8 shots per second] | [Unlocked for 8 tokens] |
| [Cryo Field] | [2 scrap, 1 core, 2 engines] | [Slow and damage] | [1.8 tiles] | [1 per shot] | [1 shot per second] | [Slows target by 45% for 2 seconds; unlocked for 6 tokens] |

### Enemies

| Enemy | First wave | Health | Speed | Reward | Special behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| [Normie] | [1] | [10 HP] | [72 px/s] | [Same as other enemies] | [Health and speed scale every 5 waves.] |
| [Heavy] | [3] | [24 HP] | [42 px/s] | [Same as other enemies] | [Can protect weaker enemies.] |
| [Weak Cavalry] | [1] | [6 HP] | [88 px/s] | [Same as other enemies] | [Fast-moving but fragile; 1-tile sprite; every fifth spawn except Strong Cavalry spawns.] |
| [Strong Cavalry] | [10] | [30 HP] | [70 px/s] | [Same as other enemies] | [Tougher cavalry; 1-tile sprite; replaces every tenth spawn from wave 10.] |

### Infinite-wave difficulty

Explain how waves are generated and how difficulty scales indefinitely.

- **Enemies per wave:** Start at 5, add 2 each wave (Max: 500); one spawn every 0.5 seconds. Weak Cavalry diversify the earliest waves.
- **Health scaling:** Every 5 waves, gain 2 hp
- **Speed scaling:** Same as hp
- **New enemy types:** 2 new enemies every 10 waves
- **Progression:** The local browser profile saves the commander name, highest cleared wave, tower unlocks, and token balance. No online account or cross-device sync is provided.
- **Boss or milestone behavior:** A trader offers resource-to-token exchanges before every fifth wave (5, 10, 15, etc.). Bosses are W.I.P.
- **Difficulty safeguards:** Difficutlty buttons

Example:

```text
health = baseHealth * (1 + waveNumber * 0.12)
enemyCount = baseCount + floor(waveNumber * 0.8)
```

## 4. Scoring

### Scoring formula

Write the exact formula and explain each part.

```text
finalScore = [Remaining resources + Remaining lives/base health+Wave reached + Enemies defeated]
```

- Enemies defeated: May vary
- Wave reached: May vary
- Remaining lives/base health: May vary
- Remaining resources: May vary

### Score submission

- **Player name rules:** 45 characters MAX
- **When a score is submitted:** Game over
- **What is stored:** Name, score, wave, and other fields
- **Leaderboard size and ordering:** It's ordered by score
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
