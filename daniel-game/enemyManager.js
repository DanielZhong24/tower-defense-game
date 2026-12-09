/**
 * Generates endless enemy waves and moves enemies along the configured route.
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    } else {
        root.EnemyManager = factory();
    }
}(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    var spriteAvailability = Object.create(null);

    function hasSprite(source) {
        if (!spriteAvailability[source]) {
            spriteAvailability[source] = fetch(source, { method: "HEAD" })
                .then(function (response) {
                    return response.ok;
                })
                .catch(function () {
                    return false;
                });
        }
        return spriteAvailability[source];
    }

    var ENEMY_TYPES = [
        {
            type: "cavs", name: "Cavs LeBron", minWave: 1,
            health: 180, speed: 1, reward: 30, color: "#bc2626",
            sprite: "sprites/lebron/cavs_lebron.png"
        },
        { type: "heat", name: "Heat LeBron", minWave: 3, health: 260, speed: 1.2, reward: 40, color: "#d34b37" },
        { type: "lakers", name: "Lakers LeBron", minWave: 5, health: 500, speed: 0.8, reward: 75, color: "#6a3b9c" },
        { type: "sixers", name: "76ers LeBron", minWave: 8, health: 700, speed: 1.1, reward: 100, color: "#3677bd" },
        { type: "playoff", name: "Playoff LeBron", minWave: 12, health: 1500, speed: 0.65, reward: 200, color: "#d09b27", boss: true }
    ];

    function EnemyManager(mapContainer, status, towerManager, callbacks) {
        this.mapContainer = mapContainer;
        this.status = status;
        this.towerManager = towerManager;
        this.callbacks = callbacks || {};
        this.enemies = [];
        this.currentWave = 0;
        this.completedWaves = 0;
        this.waveActive = false;
        this.waveFinished = false;
        this.paused = false;
        this.gameOver = false;
        this.spawnQueue = [];
        this.spawnTimer = null;
        this.spawnDeadline = 0;
        this.spawnRemaining = 0;
        this.animationFrame = null;
        this.lastTimestamp = null;
        this.lives = 3;
        this.totalDefeated = 0;
        this.livesReachedBase = 0;
        this.nextEnemyId = 1;
        this.uiUpdateElapsed = 0;
        this.milestoneWavesPaid = {};
        this.map = this.readMap();
        this.path = this.findPath();
    }

    EnemyManager.prototype.readMap = function () {
        var tiles = Array.prototype.slice.call(
            this.mapContainer.querySelectorAll(".tile")
        );
        if (tiles.length === 0) {
            throw new Error("The map does not contain any tiles.");
        }
        var columns = getComputedStyle(this.mapContainer)
            .gridTemplateColumns
            .trim()
            .split(/\s+/)
            .length;
        var rows = [];
        tiles.forEach(function (tile, index) {
            var rowIndex = Math.floor(index / columns);
            if (!rows[rowIndex]) {
                rows[rowIndex] = [];
            }
            rows[rowIndex].push(tile.dataset.tileType);
        });
        var tileSize = parseFloat(getComputedStyle(tiles[0]).width);
        return { rows: rows, columns: columns, tileSize: tileSize };
    };

    EnemyManager.prototype.findPath = function () {
        var start = null;
        var end = null;
        this.map.rows.forEach(function (row, rowIndex) {
            row.forEach(function (tileType, columnIndex) {
                if (tileType === "start") {
                    start = { row: rowIndex, column: columnIndex };
                }
                if (tileType === "end") {
                    end = { row: rowIndex, column: columnIndex };
                }
            });
        });
        if (!start || !end) {
            throw new Error("The map must contain a start and end tile.");
        }

        var queue = [start];
        var previous = {};
        var visited = {};
        var key = function (point) { return point.row + "," + point.column; };
        visited[key(start)] = true;
        var directions = [
            { row: -1, column: 0 }, { row: 1, column: 0 },
            { row: 0, column: -1 }, { row: 0, column: 1 }
        ];
        while (queue.length > 0) {
            var current = queue.shift();
            if (current.row === end.row && current.column === end.column) {
                break;
            }
            directions.forEach(function (direction) {
                var next = {
                    row: current.row + direction.row,
                    column: current.column + direction.column
                };
                var nextKey = key(next);
                var row = this.map.rows[next.row];
                if (!row || visited[nextKey]) {
                    return;
                }
                var type = row[next.column];
                if (type !== "road" && type !== "start" && type !== "end") {
                    return;
                }
                visited[nextKey] = true;
                previous[nextKey] = current;
                queue.push(next);
            }, this);
        }
        if (!visited[key(end)]) {
            throw new Error("The start tile is not connected to the end tile.");
        }
        var points = [end];
        var currentKey = key(end);
        while (currentKey !== key(start)) {
            var previousPoint = previous[currentKey];
            points.push(previousPoint);
            currentKey = key(previousPoint);
        }
        return points.reverse().map(function (point) {
            return {
                x: (point.column + 0.5) * this.map.tileSize,
                y: (point.row + 0.5) * this.map.tileSize
            };
        }, this);
    };

    EnemyManager.prototype.getWavePlan = function (waveNumber) {
        if (!Number.isInteger(waveNumber) || waveNumber < 1) {
            throw new Error("Wave number must be a positive integer.");
        }
        var eligible = ENEMY_TYPES.filter(function (enemy) {
            return enemy.minWave <= waveNumber;
        });
        var baseCount = 6 + Math.floor(waveNumber * 1.5);
        var queue = [];
        for (var index = 0; index < baseCount; index += 1) {
            queue.push({ type: eligible[index % eligible.length].type });
        }
        if (waveNumber % 5 === 0) {
            var elite = eligible.filter(function (enemy) {
                return enemy.type !== "playoff";
            }).slice(-1)[0] || eligible[0];
            queue.push({ type: elite.type, elite: true });
        }
        if (waveNumber % 10 === 0) {
            queue.push({ type: "playoff", boss: true, milestoneWave: waveNumber });
        }
        return queue;
    };

    EnemyManager.prototype.getWavePreview = function (waveNumber) {
        var plan = this.getWavePlan(waveNumber);
        var names = [];
        plan.forEach(function (spawn) {
            var enemy = ENEMY_TYPES.find(function (type) {
                return type.type === spawn.type;
            });
            if (names.indexOf(enemy.name) === -1) {
                names.push(enemy.name);
            }
        });
        if (waveNumber % 5 === 0) {
            names.push("Elite");
        }
        return names.join(" · ");
    };

    EnemyManager.prototype.startWave = function () {
        if (this.waveActive || this.gameOver) {
            return false;
        }
        this.currentWave += 1;
        this.waveFinished = false;
        this.waveActive = true;
        this.paused = false;
        this.spawnQueue = this.getWavePlan(this.currentWave);
        this.updateUi();
        this.spawnNext();
        if (!this.animationFrame) {
            this.lastTimestamp = null;
            this.animationFrame = window.requestAnimationFrame(this.update.bind(this));
        }
        return true;
    };

    EnemyManager.prototype.spawnNext = function () {
        if (this.paused || !this.waveActive || this.spawnQueue.length === 0) {
            this.spawnTimer = null;
            return;
        }
        var next = this.spawnQueue.shift();
        this.spawnEnemy(next);
        if (this.spawnQueue.length === 0) {
            this.spawnTimer = null;
            return;
        }
        this.scheduleSpawn(700);
    };

    EnemyManager.prototype.scheduleSpawn = function (delay) {
        var manager = this;
        this.spawnRemaining = delay;
        this.spawnDeadline = Date.now() + delay;
        this.spawnTimer = window.setTimeout(function () {
            manager.spawnTimer = null;
            manager.spawnNext();
        }, delay);
    };

    EnemyManager.prototype.spawnEnemy = function (spawnOptions) {
        var options = spawnOptions || { type: "cavs" };
        var definition = ENEMY_TYPES.find(function (enemy) {
            return enemy.type === options.type;
        });
        if (!definition) {
            throw new Error("Unknown enemy type: " + options.type);
        }
        var waveScale = 1 + 0.12 * (this.currentWave - 1);
        var speedScale = Math.min(1.5, 1 + 0.015 * (this.currentWave - 1));
        var rewardScale = 1 + 0.05 * (this.currentWave - 1);
        var healthMultiplier = options.boss ? 4 : options.elite ? 1.75 : 1;
        var firstPoint = this.path[0];
        var element = document.createElement("div");
        element.className = "enemy enemy-" + definition.type +
            (options.elite ? " enemy-elite" : "") +
            (options.boss ? " enemy-boss" : "");
        element.style.setProperty("--enemy-color", definition.color);
        var enemySprite = definition.sprite ||
            "sprites/enemies/" + definition.type + "-lebron.png";
        hasSprite(enemySprite).then(function (available) {
            if (available && element.isConnected) {
                element.style.backgroundImage = "url('" + enemySprite + "')";
                element.classList.add("has-sprite");
            }
        });
        element.setAttribute("role", "img");
        element.setAttribute(
            "aria-label",
            (options.elite ? "Elite " : "") + definition.name
        );

        var healthBar = document.createElement("div");
        healthBar.className = "enemy-health";
        var healthFill = document.createElement("div");
        healthFill.className = "enemy-health-fill";
        healthBar.appendChild(healthFill);
        var label = document.createElement("span");
        label.className = "enemy-label";
        label.textContent = options.boss ? "BOSS" : options.elite ? "ELITE" : "LBJ";
        element.appendChild(healthBar);
        element.appendChild(label);
        this.mapContainer.appendChild(element);

        var maxHealth = Math.round(
            definition.health * waveScale * healthMultiplier
        );
        this.enemies.push({
            id: this.nextEnemyId++,
            type: definition.type,
            name: definition.name,
            element: element,
            healthFill: healthFill,
            health: maxHealth,
            maxHealth: maxHealth,
            speed: definition.speed * speedScale * this.map.tileSize,
            reward: Math.floor(definition.reward * rewardScale),
            pathIndex: 1,
            pathProgress: 0,
            x: firstPoint.x,
            y: firstPoint.y,
            reachedBase: false,
            defeated: false,
            rewardGranted: false,
            isElite: Boolean(options.elite),
            isBoss: Boolean(options.boss || definition.boss),
            milestoneWave: options.milestoneWave || 0,
            baseDamage: options.boss ? 2 : 1,
            damageCycles: {},
            slowUntil: 0,
            slowMultiplier: 1,
            clutch: definition.type === "heat"
        });
        element.style.transform = "translate3d(" + firstPoint.x + "px, " +
            firstPoint.y + "px, 0) translate(-50%, -50%)";
    };

    EnemyManager.prototype.togglePause = function () {
        if (!this.waveActive || this.gameOver) {
            return this.paused;
        }
        this.paused = !this.paused;
        if (this.paused) {
            if (this.spawnTimer !== null) {
                this.spawnRemaining = Math.max(0, this.spawnDeadline - Date.now());
                window.clearTimeout(this.spawnTimer);
                this.spawnTimer = null;
            }
        } else {
            this.lastTimestamp = null;
            if (this.spawnQueue.length > 0 && this.spawnTimer === null) {
                this.scheduleSpawn(this.spawnRemaining);
            }
        }
        if (this.towerManager) {
            this.towerManager.pauseProjectiles(this.paused);
        }
        this.updateUi();
        return this.paused;
    };

    EnemyManager.prototype.update = function (timestamp) {
        if (!this.lastTimestamp) {
            this.lastTimestamp = timestamp;
        }
        var deltaSeconds = this.paused ? 0 : Math.min(
            (timestamp - this.lastTimestamp) / 1000,
            0.05
        );
        this.lastTimestamp = timestamp;
        if (!this.paused && this.towerManager) {
            this.towerManager.update(this.enemies, deltaSeconds);
        }

        var manager = this;
        if (!this.paused) {
            this.enemies.forEach(function (enemy) {
                if (enemy.reachedBase || enemy.defeated) {
                    return;
                }
                var target = manager.path[enemy.pathIndex];
                if (!target) {
                    enemy.reachedBase = true;
                    enemy.element.remove();
                    manager.livesReachedBase += enemy.baseDamage;
                    manager.lives = Math.max(0, manager.lives - enemy.baseDamage);
                    return;
                }
                var dx = target.x - enemy.x;
                var dy = target.y - enemy.y;
                var distance = Math.sqrt(dx * dx + dy * dy);
                var speedMultiplier = enemy.slowUntil > performance.now() ?
                    enemy.slowMultiplier : 1;
                if (enemy.clutch && enemy.health / enemy.maxHealth < 0.3) {
                    speedMultiplier *= 1.25;
                }
                var movement = enemy.speed * speedMultiplier * deltaSeconds;
                if (distance <= movement) {
                    enemy.x = target.x;
                    enemy.y = target.y;
                    enemy.pathIndex += 1;
                } else if (distance > 0) {
                    enemy.x += dx / distance * movement;
                    enemy.y += dy / distance * movement;
                }
                enemy.pathProgress = enemy.pathIndex -
                    Math.sqrt(Math.pow(target.x - enemy.x, 2) +
                        Math.pow(target.y - enemy.y, 2)) / manager.map.tileSize;
                enemy.element.style.transform = "translate3d(" + enemy.x + "px, " +
                    enemy.y + "px, 0) translate(-50%, -50%)";
            });

            var defeated = this.enemies.filter(function (enemy) {
                return enemy.defeated && !enemy.rewardGranted;
            });
            defeated.forEach(function (enemy) {
                enemy.rewardGranted = true;
                manager.totalDefeated += 1;
                if (manager.towerManager) {
                    manager.towerManager.addCash(enemy.reward);
                    if (enemy.isBoss && enemy.milestoneWave &&
                        !manager.milestoneWavesPaid[enemy.milestoneWave]) {
                        manager.milestoneWavesPaid[enemy.milestoneWave] = true;
                        manager.towerManager.addCash(250);
                    }
                }
                if (enemy.isBoss) {
                    manager.spawnEnemy({ type: "cavs" });
                    manager.spawnEnemy({ type: "cavs" });
                }
                enemy.element.remove();
            });
            this.enemies = this.enemies.filter(function (enemy) {
                return !enemy.reachedBase && !enemy.defeated;
            });
            this.uiUpdateElapsed += deltaSeconds;
            if (this.uiUpdateElapsed >= 0.25) {
                this.uiUpdateElapsed = 0;
                this.updateUi();
            }

            if (this.lives <= 0) {
                this.endGame();
                return;
            }
            if (this.waveActive && this.spawnQueue.length === 0 &&
                this.spawnTimer === null && this.enemies.length === 0) {
                this.finishWave();
                return;
            }
        }
        this.animationFrame = window.requestAnimationFrame(this.update.bind(this));
    };

    EnemyManager.prototype.finishWave = function () {
        if (this.waveFinished || this.gameOver) {
            return;
        }
        this.animationFrame = null;
        this.waveFinished = true;
        this.waveActive = false;
        this.paused = false;
        this.completedWaves += 1;
        var bonus = 25 + this.currentWave * 10;
        if (this.towerManager) {
            this.towerManager.addCash(bonus);
        }
        this.updateUi();
        if (this.status) {
            this.status.textContent = "Wave " + this.currentWave +
                " cleared · +" + bonus + " wave bonus";
        }
    };

    EnemyManager.prototype.getScore = function () {
        var cash = this.towerManager ? this.towerManager.cash : 0;
        return this.totalDefeated * 100 + this.completedWaves * 500 +
            this.lives * 250 + cash;
    };

    EnemyManager.prototype.endGame = function () {
        if (this.gameOver) {
            return;
        }
        this.animationFrame = null;
        this.gameOver = true;
        this.waveActive = false;
        this.paused = false;
        if (this.spawnTimer !== null) {
            window.clearTimeout(this.spawnTimer);
            this.spawnTimer = null;
        }
        this.enemies.forEach(function (enemy) {
            enemy.element.remove();
        });
        this.enemies = [];
        if (this.status) {
            this.status.textContent = "Game over · reached wave " + this.currentWave;
        }
        this.updateUi();
        if (typeof this.callbacks.onGameOver === "function") {
            this.callbacks.onGameOver({
                wave: this.currentWave,
                completedWaves: this.completedWaves,
                defeated: this.totalDefeated,
                lives: this.lives,
                cash: this.towerManager ? this.towerManager.cash : 0,
                score: this.getScore()
            });
        }
    };

    EnemyManager.prototype.updateUi = function () {
        if (this.status && !this.gameOver && !this.waveFinished) {
            this.status.textContent = this.paused ?
                "Paused · Wave " + this.currentWave :
                this.waveActive ?
                    "Wave " + this.currentWave + " · " + this.enemies.length +
                        " enemies on court" :
                    "Build your lineup, then start wave 1";
        }
        if (typeof this.callbacks.onStateChange === "function") {
            this.callbacks.onStateChange({
                wave: this.currentWave,
                nextWave: this.currentWave + 1,
                lives: this.lives,
                score: this.getScore(),
                active: this.waveActive,
                paused: this.paused,
                gameOver: this.gameOver,
                preview: this.getWavePreview(this.waveActive ? this.currentWave : this.currentWave + 1)
            });
        }
    };

    EnemyManager.getEnemyTypes = function () {
        return ENEMY_TYPES;
    };

    return EnemyManager;
}));
