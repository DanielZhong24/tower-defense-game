# [Game title]

## 1. Project overview

**Student:** [Chloe]  
**Game folder:** `[student-folder]`  
**Deployment URL:** [Add after deployment]  
**One-sentence pitch:** [Describe what makes your tower defense game unique.]

### Goals

- [A player should enjoy the ability to place different types of towers, grind for money then spend it, and to eliminate enemies and protect their homebase.]
- [The main challenege is to fight off waves of enemies trying to reach and attack your homeb]
- [What makes this game different from the other projects?]

### Scope

#### Must have

- [ Infinite waves of enemies. The game should continue generating waves until the player loses or chooses to end the game.]
- [A meaningful tower defense loop: place or upgrade towers, defend a target, defeat enemies, and earn or spend resources.]
- [A score calculated from the player's performance.]
- [A way for the player to start a game and see when the game is over.]
- [A scoreboard or score submission flow backed by Cloudflare D1.]
- [A production deployment hosted on Cloudflare.]
- [A responsive interface that works on desktop and, where practical, smaller screens.]
- [The levels and waves getting harder as the game goes on.]


#### Nice to have

- [Gambling system]
- [Players could customize their own colors for the map]
- [Enemies drop materials/items and it's slightly rng based on what items the enemies can drop which you sell for currency.]

#### Out of scope

- [Player making their own maps]
- [In-game purchases (real $$$)]

## 2. Player experience

Describe the primary player flow from opening the game to viewing a score.

1. [Start screen or onboarding]
2. [Placing or selecting towers]
3. [Starting and surviving waves]
4. [Losing or ending the game]
5. [Submitting a name and score]
6. [Viewing the leaderboard]

### Controls

| Action | Desktop control | Small-screen control |
| --- | --- | --- |
| Place a tower | [Clicking] | [E] |
| Select a tower | [Clicking] | [R] |
| Upgrade or sell | [DoubleClick] | [C] |
| Start/pause a wave | [SpaceBar] | [P] |

## 3. Game rules

### Map and objective

- **Player protects:** [Their castle]
- **Map layout:** [It's in one big field and the path will be preset with turns]
- **Loss condition:** [The keep starts with 100 health and loses 2 for each enemy that reaches the goal; the game ends at 0 health.]
- **Pause/restart behavior:** [When the player pauses the game, the enemies and towers freeze, including attacks. When the player restarts, they have a option to restart the entire game or just that wave.]

### Resources and economy

- **Starting resources:** [200 Rubies]
- **How resources are earned:** [Defeating a Skeleton awards 5 Rubies.]
- **Tower purchases:** [Placing an Archer Tower deducts 100 Rubies; placement is blocked when the player cannot afford it.]
- **Tower costs:** [Cheapest: 100| Most Expensive: 450]
- **Upgrade costs:** [First Upgrade: 25 Rubies] [Second Upgrade: 50 Rubies] [Third Upgrade: 100 Rubies] [Fourth Upgrade: 150 Rubies] [Fifth and Final Upgrade: 250 Rubies]
- **Sell/refund rules:** [Selling gives you 50% or 75% of the amount you spent to buy the tower back depending on the tower type]

### Towers

| Tower | Cost | Attack type | Range | Damage | Fire rate | Special behavior |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| [Archer Tower] | [100 Rubies] | [Single Target Attack] | [150 pixels] | [15(0 upg)] | [1/sec] | [Your average attack tower(none)] |
| [Crossbow Tower] | [160 Rubies] | [Single Target Attack] | [125 pixels] | [8(no upg)] | [4/sec] | [It fires rapidly so the damage adds up quick.] |
| [Sniper Tower] | [250 Rubies] | [Single Target Attack] | [500 pixels] | [100(no upg)] | [1/2sec] | [Long range and can one-shot lower enemies] |
| [Poison Tower] | [220 Rubies] | [Multiple Target Attack] | [140 pixels] | [8(no upg)] | [1/sec] | [Deals damage overtime as the effects last on all enemies that pass by it] |
| [Ice Tower] | [250 Rubies] | [Multiple Target Attack] | [135 pixels] | [5(no upg)] | [1/sec] | [Reduces enemy movement speed by 40% for 3 seconds] |
| [Bomb Tower] | [350 Rubies] | [Area Target Attack] | [170 pixels] | [45(no upg)] | [1/5sec] | [Explodes on impact and it damages all enemies within it's range] |
| [Lightning Tower] | [400 Rubies] | [Multiple Target Attack] | [180 pixels] | [35(no upg)] | [4/sec] | [It hits up to 4 enemies one after the other] |
| [Support Tower] | [375 Rubies] | [Area Target Support] | [130 pixels] | [0(no upg)] | [0/sec] | [It increases the nearby towers' fire rate and damage by 20%] |
| [Flame Tower] | [500 Rubies] | [Single Target Attack] | [125 pixels] | [20(no upg)] | [2/sec] | [Burns enemies over time and effect does not go out] |

### Enemies

| Enemy | First wave | Health | Speed | Reward | Special behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| [Skeleton] | [ ] | [30 base, +15 every 5 waves] | [50p/Sec] | [5 Rubies] | [Your average enemy(None)] |
| [Goblin] | [ ] | [30] | [90p/Sec] | [12 Rubies] | [Very Fast] |
| [Armored Knights] | [ ] | [180] | [35p/Sec] | [25 Rubies] | [Blocks 25% of damage] |
| [Troll] | [ ] | [250] | [25p/Sec] | [35 Rubies] | [Slower than most] |
| [Cursed Beast] | [ ] | [150] | [45p/Sec] | [30 Rubies] | [Regenerate HP over time] |
| [Splitting Slime] | [ ] | [120] | [40p/Sec] | [20 Rubies] | [Splits into two smaller slimes with lower HP when defeated] |
| [Necromancer] | [ ] | [200] | [30p/Sec] | [40 Rubies] | [Occasionally summons a small army of skeletons] |

### Infinite-wave difficulty

Explain how waves are generated and how difficulty scales indefinitely.

- **Enemies per wave:** [Cycles through 5, 8, 11, 14, and 17 enemies every 5 waves.]
- **Skeleton health:** [Starts at 30 and increases by 15 every 5-wave block.]
- **Keep health:** [Starts at 100; each enemy that reaches the goal deals 2 damage.]
- **Speed scaling:** [Depending on the type of enemies, speed may vary]
- **New enemy types:** [A new enemy type appears every 3 waves]
- **Boss or milestone behavior:** [Every 50 waves the player gets free 1,000 Rubies]
- **Difficulty safeguards:** [Enemy counts reset every 5 waves; each wave has at most 17 Skeletons.]

Example:

```text
health = 30 + floor((waveNumber - 1) / 5) * 15
enemyCount = 5 + ((waveNumber - 1) % 5) * 3
```

4. Scoring system
Score formula
finalScore = (enemiesDefeated × 10)
           + (waveReached × 100)
           + (remainingLives × 50)
           + (remainingResources × 2)
           + bonusPoints
           - penaltyPoints


Explanation of each part:
- Enemies defeated: 10 points for every enemy defeated. Rewards players for successfully defending their kingdom.
- Wave reached: 100 points for every wave completed. Rewards players for surviving longer and progressing further.
- Remaining lives/base health: 50 points for each remaining base health point. Rewards players for protecting their kingdom.
- Remaining resources: 2 points for every remaining coin/resource. Rewards players for managing their resources carefully.
- Bonuses or penalties: Bonus points are awarded for defeating boss enemies (200 points per boss) and special achievements. Players lose 50 points for every enemy that reaches the base.
Score submission
- Player name rules: Names must contain at least 3 characters and no more than 15 characters. Names cannot be empty.
- When a score is submitted: Automatically when the player loses and the game-over screen appears. The player can enter their name before submitting.
- What is stored: Player name, final score, wave reached, timestamp, and Rubies earned.
- Duplicate submission behavior: If a player tries to submit the same score twice, the game will display a message saying "This score has already been submitted."
- Leaderboard size and ordering: The leaderboard displays the top 10 players, ordered from highest score to lowest score.
5. Technical design
Frontend
- Framework/build tool: React + Vite.
- Rendering approach: HTML DOM and CSS for the user interface, with Canvas for the actual tower defense gameplay.
- State management: React state (useState) to manage resources, enemy health, waves, towers, upgrades, and player information.
- Important components:
  - MainMenu – Displays the title screen and start button.
  - GameBoard – Displays the map, enemies, towers, and enemy paths.
  - Tower – Handles tower placement, attacking, and upgrades.
  - Enemy – Controls enemy movement, health, and damage.
  - WaveManager – Generates enemies and increases difficulty between waves.
  - ResourceManager – Tracks coins and Rubies.
  - UpgradeMenu – Allows players to upgrade their towers.
  - Shop – Allows players to purchase towers and items.
  - GameOver – Displays the final score and score submission.
  - Leaderboard – Displays the highest-scoring players.
Cloudflare architecture
- Frontend hosting: Cloudflare Pages.
- Score API: Cloudflare Workers.
- Database: Cloudflare D1 database cursed-kingdom-db.
- Bindings/environment variables:
  - DB – D1 database binding.
  - API_BASE_URL – API endpoint for score requests.
  - ENVIRONMENT – Identifies the development or production environment.
Request flow:
React game -> score API -> D1
React leaderboard <- score API <- D1


The game sends the player's score to the Cloudflare Worker, which validates the information and stores it in the D1 database. When the leaderboard is opened, the Worker retrieves the highest scores and sends them back to the game.
Data model
-- Create the scores table
CREATE TABLE scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    wave_reached INTEGER NOT NULL,
    rubies INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster leaderboard sorting
CREATE INDEX idx_scores_leaderboard
ON scores(score DESC);


API contract
Submit score
- Method/path: POST /api/scores
- Request body:
{
  "playerName": "Player",
  "score": 1500,
  "waveReached": 10,
  "rubies": 25
}


- Success response: Status 201 Created.
{
  "success": true,
  "message": "Score submitted successfully!",
  "scoreId": 1
}


- Validation errors: Status 400 Bad Request for invalid names, negative scores, or missing information.
{
  "success": false,
  "error": "Invalid player name. Must be 3-15 characters."
}


Get leaderboard
- Method/path: GET /api/scores
- Query parameters: limit (number of scores to display, maximum 10).
- Success response: Status 200 OK.
{
  "success": true,
  "leaderboard": [
    {
      "playerName": "Player",
      "score": 1500,
      "waveReached": 10,
      "rubies": 25
    }
  ]
}


6. UI and visual design
- Theme: Cursed Kingdom – A dark fantasy medieval kingdom that has been taken over by monsters and dark magic. Players must defend their kingdom from increasingly powerful enemies.
- Color palette:
  - Dark purple – Main background and magical elements.
  - Black – Dark atmosphere and backgrounds.
  - Grey – Stone walls and structures.
  - Crimson red – Enemy health bars and danger indicators.
  - Green – Poison towers and poison effects.
  - Gold – Coins, rewards, and upgrades.
  - Blue – Ice and slowing effects.
- Typography: Medieval/fantasy-inspired fonts for titles and simple, readable fonts for menus, instructions, and gameplay information.
- Important screens:
  - Start menu: Game title, play button, instructions, and leaderboard.
  - Game screen: Map, towers, enemies, resources, health, and wave counter.
  - Pause screen: Resume, restart, and main menu options.
  - Game-over screen: Final score, enemies defeated, highest wave, Rubies earned, and score submission.
  - Leaderboard: Displays the top 10 players and their scores.
- Accessibility considerations: Keyboard controls for menus, readable text, strong colour contrast, clear buttons, and options to reduce animations.
- Responsive behavior: The game will be designed mainly for computers. On smaller screens, menus and information panels will resize, and the game board will scale to fit the screen.
- Audio/animation plan: Background dark fantasy music, sound effects for tower attacks, enemy defeats, upgrades, and boss appearances. Towers will have attack animations, enemies will have movement animations, and special effects will appear when poison, slowing, or double-damage abilities are activated.
7. Implementation plan
#	Task	Depends on	Owner	Status
1	Set up the React app	-	Me	Not started
2	Implement the map and enemy path	1	Me	Not started
3	Implement enemy movement and wave generation	2	Me	Not started
4	Implement tower placement and targeting	2, 3	Me	Not started
5	Add resources, upgrades, and game-over rules	4	Me	Not started
6	Add scoring and the game-over screen	5	Me	Not started
7	Add the Worker score API and D1 schema	1	Me	Not started
8	Connect score submission and leaderboard	6, 7	Me	Not started
9	Add responsive and accessible UI	6, 8	Me	Not started
10	Test and deploy to Cloudflare	8, 9	Me	Not started

8. Testing plan
Manual tests
- [ ] A new game starts correctly.
- [ ] A tower can be placed only in valid locations.
- [ ] Towers attack valid targets.
- [ ] Enemies follow the path and reach the base correctly.
- [ ] Start with 200 Rubies, spend 100 to place an Archer, earn 5 per defeated Skeleton, and block purchases the player cannot afford.
- [ ] Waves repeat the 5, 8, 11, 14, 17 enemy-count cycle and increase Skeleton health by 15 every five waves.
- [ ] Difficulty increases without breaking the game.
- [ ] Boss enemies appear every 10 waves.
- [ ] Poison, slowing, and double-damage towers work correctly.
- [ ] Each enemy reaching the goal removes 2 keep health, and game over occurs at 0 health.
- [ ] The score matches the documented formula.
- [ ] A valid score appears on the leaderboard.
- [ ] Invalid score input is rejected.
- [ ] Duplicate score submissions are handled correctly.
- [ ] Rubies are awarded correctly.
- [ ] The game works after deployment.
Automated tests
- [ ] Wave generation test: Check that enemy counts reset every five waves and Skeleton health increases by 15 per block.
- [ ] Scoring formula test: Check that enemies defeated, waves reached, remaining health, and resources calculate the correct final score.
- [ ] Archer targeting test: Check that the Archer attacks the furthest enemy within 150 pixels, deals 15 damage once per second, and defeats first-block 30-health Skeletons in two hits.
- [ ] Score API validation test: Check that invalid names, negative scores, and missing information are rejected.
- [ ] Boss wave test: Check that a boss appears every 10 waves.
- [ ] Resource test: Check the starting balance, Archer purchase cost, 5-Ruby Skeleton reward, insufficient-funds behavior, and game reset.
9. Risks and decisions
Risk or decision	Impact	Mitigation or chosen approach
Too many enemies on screen	Game may lag or become slow.	Limit the number of active enemies and optimize enemy movement.
Difficulty becomes too high	Players may find later waves impossible.	Gradually increase enemy health and damage instead of making sudden difficulty jumps.
Towers become overpowered	Players may defeat enemies too easily.	Balance tower damage, attack speed, range, and upgrade costs.
Boss enemies are too difficult	Players may lose too early.	Give bosses larger health bars and special abilities while keeping them beatable.
Players exploit the leaderboard	Unfair or fake scores could appear.	Validate scores through the API and prevent negative or unrealistic values.
Game becomes too complicated	Development may take too long.	Build the basic tower defense mechanics first, then add special features.

10. Final reflection
What was completed?
The final game is a tower defense game called Cursed Kingdom. Players defend their kingdom from waves of enemies by strategically placing and upgrading different towers. Each tower has different abilities, including poison damage, slowing enemies, and dealing double damage. Players earn resources by defeating enemies and use them to purchase new towers and upgrades. A boss enemy appears every 10 waves, making the game progressively more challenging. The game also includes a scoring system, a game-over screen, Rubies as a special currency, and a leaderboard where players can compare their scores.
What changed from the original plan?
The original concept was a more general tower defense game, but the theme was changed to a cursed medieval kingdom to make the game more unique and visually interesting. Instead of a space-themed environment, the game uses dark fantasy elements, monsters, medieval towers, and magical abilities. Additional features, such as boss battles every 10 waves, random item drops, selling items, and a gambling system using in-game currency, were also added to make gameplay more engaging.
Known limitations
- The game may experience lag when too many enemies appear at once.
- Some tower abilities may need additional balancing.
- The leaderboard requires an internet connection.
- The game is primarily optimized for desktop rather than mobile devices.
- The difficulty of later waves may not be perfectly balanced.
- The random item drop and gambling systems may need further testing.
Future improvements
- Add more tower types with unique abilities.
- Introduce additional enemy types with different strengths and weaknesses.
- Add more boss enemies with unique attack patterns.
- Create additional maps and kingdom environments.
- Add more upgrades and special abilities.
- Expand the Ruby shop with exclusive towers and cosmetic items.
- Add achievements and daily challenges.
- Add player accounts so players can save their progress.
- Improve mobile compatibility.
- Add more animations, sound effects, and background music.