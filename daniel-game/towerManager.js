/**
 * Handles tower placement, combat, upgrades, support effects, and selling.
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    } else {
        root.TowerManager = factory();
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

    var TOWER_TYPES = {
        kobe: {
            name: "Kobe Bryant", initials: "KB", className: "tower-kobe", cost: 100,
            sprite: "sprites/kobe_bryant/kobe_bryant_lv1.png",
            shopSprite: "sprites/kobe_bryant/kobe_bryant_shop.png",
            role: "Fadeaway single-target scorer", range: 3, damage: 24, shotsPerSecond: 1
        },
        curry: {
            name: "Stephen Curry", initials: "SC", className: "tower-curry", cost: 125,
            sprite: "sprites/stephen_curry/stephen_curry_lv1.png",
            shopSprite: "sprites/stephen_curry/stephen_curry_shop.png",
            role: "Long range; 10% chain chance", range: 5, damage: 18, shotsPerSecond: 1.6
        },
        durant: {
            name: "Kevin Durant", initials: "KD", className: "tower-durant", cost: 150,
            sprite: "sprites/towers/kevin_durant/tier-1.png",
            shopSprite: "sprites/towers/kevin_durant/shop.png",
            role: "High damage; ignores armor", range: 4, damage: 42, shotsPerSecond: 0.8
        },
        jordan: {
            name: "Michael Jordan", initials: "MJ", className: "tower-jordan", cost: 175,
            sprite: "sprites/towers/michael_jordan/tier-1.png",
            shopSprite: "sprites/towers/michael_jordan/shop.png",
            role: "Airborne shot; boss bonus every 8th attack", range: 3, damage: 55, shotsPerSecond: 0.7
        },
        yao: {
            name: "Yao Ming", initials: "YM", className: "tower-yao", cost: 125,
            sprite: "sprites/towers/yao_ming/tier-1.png",
            shopSprite: "sprites/towers/yao_ming/shop.png",
            role: "Splash damage within 1 tile", range: 3, damage: 30, shotsPerSecond: 0.7
        },
        shaq: {
            name: "Shaquille O'Neal", initials: "SO", className: "tower-shaq", cost: 150,
            sprite: "sprites/towers/shaquille_oneal/tier-1.png",
            shopSprite: "sprites/towers/shaquille_oneal/shop.png",
            role: "Heavy splash and 15% slow", range: 2, damage: 70, shotsPerSecond: 0.45
        },
        giannis: {
            name: "Giannis Antetokounmpo", initials: "GA", className: "tower-giannis", cost: 175,
            sprite: "sprites/towers/giannis_antetokounmpo/tier-1.png",
            shopSprite: "sprites/towers/giannis_antetokounmpo/shop.png",
            role: "Sweeps up to 4; slows 20%", range: 3, damage: 38, shotsPerSecond: 0.8
        },
        magic: {
            name: "Magic Johnson", initials: "MJ", className: "tower-magic", cost: 100,
            sprite: "sprites/towers/magic_johnson/tier-1.png",
            shopSprite: "sprites/towers/magic_johnson/shop.png",
            role: "Nearby towers fire 15% faster", range: 3, damage: 0, shotsPerSecond: 0
        },
        jokic: {
            name: "Nikola Jokic", initials: "NJ", className: "tower-jokic", cost: 125,
            sprite: "sprites/towers/nikola_jokic/tier-1.png",
            shopSprite: "sprites/towers/nikola_jokic/shop.png",
            role: "Slows enemies; discounts an upgrade", range: 3, damage: 12, shotsPerSecond: 0.5
        },
        bird: {
            name: "Larry Bird", initials: "LB", className: "tower-bird", cost: 150,
            sprite: "sprites/towers/larry_bird/tier-1.png",
            shopSprite: "sprites/towers/larry_bird/shop.png",
            role: "Boosts nearby DPS range; bonus vs slowed", range: 4, damage: 20, shotsPerSecond: 1
        }
    };

    function TowerManager(mapContainer, shop, cashDisplay, shopToggle, onCashChange) {
        if (!mapContainer || !shop) {
            throw new Error("A map container and tower shop are required.");
        }
        this.mapContainer = mapContainer;
        this.shop = shop;
        this.cashDisplay = cashDisplay || null;
        this.shopToggle = shopToggle || null;
        this.onCashChange = onCashChange || function () {};
        this.cash = 500;
        this.towers = [];
        this.selectedTower = null;
        this.selectedPlacedTower = null;
        this.preview = null;
        this.rangePreview = null;
        this.nextTowerId = 1;
        this.animations = [];
        this.bindShop();
        this.bindTiles();
        this.renderShop();
    }

    TowerManager.prototype.bindShop = function () {
        var manager = this;
        this.shop.addEventListener("click", function (event) {
            var button = event.target.closest("[data-tower-type]");
            if (button) {
                manager.selectTower(button.dataset.towerType);
                return;
            }
            if (event.target.closest("[data-upgrade]")) {
                manager.upgradeSelected();
            } else if (event.target.closest("[data-sell]")) {
                manager.sellSelected();
            }
        });
    };

    TowerManager.prototype.bindTiles = function () {
        var manager = this;
        this.mapContainer.querySelectorAll(".tile").forEach(function (tile) {
            if (tile.dataset.tileType === "buildable") {
                tile.addEventListener("pointerdown", function (event) {
                    if (manager.selectedTower) {
                        event.stopPropagation();
                    }
                });
                tile.addEventListener("mouseenter", function () {
                    manager.showPreview(tile);
                });
                tile.addEventListener("mouseleave", function () {
                    manager.removePreview(tile);
                });
            }
            tile.addEventListener("click", function () {
                if (manager.selectedTower && tile.dataset.tileType === "buildable" &&
                    tile.dataset.occupied !== "true") {
                    manager.placeTower(tile, manager.selectedTower);
                    return;
                }
                var placed = manager.towers.find(function (tower) {
                    return tower.tile === tile;
                });
                manager.selectPlacedTower(placed || null);
            });
        });
    };

    TowerManager.prototype.renderShop = function () {
        this.shop.replaceChildren();
        this.shop.setAttribute("aria-label", "Tower shop");
        if (this.cashDisplay) {
            this.cashDisplay.textContent = "$" + this.cash;
        }
        this.onCashChange(this.cash);

        var header = document.createElement("div");
        header.className = "shop-header";
        var heading = document.createElement("strong");
        heading.className = "shop-title";
        heading.textContent = "All-Star Lineup";
        var cash = document.createElement("span");
        cash.className = "cash-display";
        cash.setAttribute("aria-live", "polite");
        cash.textContent = "$" + this.cash;
        header.appendChild(heading);
        header.appendChild(cash);
        this.shop.appendChild(header);

        if (this.selectedPlacedTower) {
            this.renderSelectedTower();
        }

        var sectionLabel = document.createElement("span");
        sectionLabel.className = "shop-section-label";
        sectionLabel.textContent = this.selectedPlacedTower ? "Build another defender" : "Choose a defender";
        this.shop.appendChild(sectionLabel);

        var manager = this;
        Object.keys(TOWER_TYPES).forEach(function (type) {
            var stats = TOWER_TYPES[type];
            var button = document.createElement("button");
            button.type = "button";
            button.dataset.towerType = type;
            button.className = "tower-card" +
                (manager.selectedTower === type ? " selected" : "");
            button.disabled = manager.cash < stats.cost;
            var icon = document.createElement("span");
            icon.className = "tower-icon " + stats.className;
            icon.textContent = stats.initials;
            manager.loadSprite(icon, stats.shopSprite);
            var details = document.createElement("span");
            details.className = "tower-details";
            var name = document.createElement("strong");
            name.textContent = stats.name;
            var role = document.createElement("small");
            role.className = "tower-role";
            role.textContent = stats.role;
            var towerStats = document.createElement("small");
            towerStats.className = "tower-stats";
            towerStats.textContent = stats.damage ?
                stats.damage + " dmg · " + stats.shotsPerSecond + "/sec · " +
                    stats.range + " tile range" :
                stats.range + " tile aura · support";
            details.appendChild(name);
            details.appendChild(role);
            details.appendChild(towerStats);
            var cost = document.createElement("strong");
            cost.className = "tower-cost";
            cost.textContent = "$" + stats.cost;
            button.appendChild(icon);
            button.appendChild(details);
            button.appendChild(cost);
            manager.shop.appendChild(button);
        });

        var hint = document.createElement("span");
        hint.className = "shop-hint";
        hint.textContent = this.selectedTower ?
            "Click an empty green tile to place " + TOWER_TYPES[this.selectedTower].name + "." :
            "Select a player, then click an empty green tile. Select a placed player to upgrade or sell.";
        this.shop.appendChild(hint);
    };

    TowerManager.prototype.renderSelectedTower = function () {
        var tower = this.selectedPlacedTower;
        var stats = TOWER_TYPES[tower.type];
        var panel = document.createElement("section");
        panel.className = "selected-tower-panel";
        var heading = document.createElement("strong");
        heading.textContent = stats.name + " · Tier " + tower.tier;
        var details = document.createElement("small");
        details.textContent = tower.tier < 3 ?
            "Next upgrade: $" + this.getUpgradeCost(tower) :
            "Maximum tier reached · resale $" + Math.floor(tower.spent * 0.5);
        if (tower.nextUpgradeDiscount) {
            details.textContent += " · 10% assist discount ready";
        }
        var buttons = document.createElement("div");
        buttons.className = "tower-actions";
        var upgrade = document.createElement("button");
        upgrade.type = "button";
        upgrade.dataset.upgrade = "true";
        upgrade.textContent = tower.tier < 3 ?
            "Upgrade $" + this.getUpgradeCost(tower) : "Max tier";
        upgrade.disabled = tower.tier >= 3 || this.cash < this.getUpgradeCost(tower);
        var sell = document.createElement("button");
        sell.type = "button";
        sell.dataset.sell = "true";
        sell.textContent = "Sell +" + Math.floor(tower.spent * 0.5);
        buttons.appendChild(upgrade);
        buttons.appendChild(sell);
        panel.appendChild(heading);
        panel.appendChild(details);
        panel.appendChild(buttons);
        this.shop.appendChild(panel);
    };

    TowerManager.prototype.closeShop = function () {
        this.shop.hidden = true;
        if (this.shopToggle) {
            this.shopToggle.setAttribute("aria-expanded", "false");
        }
    };

    TowerManager.prototype.selectTower = function (type) {
        if (!TOWER_TYPES[type] || this.cash < TOWER_TYPES[type].cost) {
            return;
        }
        if (this.selectedPlacedTower) {
            this.selectedPlacedTower.element.classList.remove("tower-selected");
            this.selectedPlacedTower.tile.classList.remove("tile-selected");
        }
        this.selectedPlacedTower = null;
        if (this.selectedTower === type) {
            this.selectedTower = null;
        } else {
            this.selectedTower = type;
        }
        this.removeAllPreviews();
        this.renderShop();
        this.closeShop();
    };

    TowerManager.prototype.selectPlacedTower = function (tower) {
        if (this.selectedPlacedTower && this.selectedPlacedTower.element) {
            this.selectedPlacedTower.element.classList.remove("tower-selected");
            this.selectedPlacedTower.tile.classList.remove("tile-selected");
        }
        this.selectedTower = null;
        this.selectedPlacedTower = tower;
        if (tower) {
            tower.element.classList.add("tower-selected");
            tower.tile.classList.add("tile-selected");
            this.shop.hidden = false;
            if (this.shopToggle) {
                this.shopToggle.setAttribute("aria-expanded", "true");
            }
        }
        this.renderShop();
    };

    TowerManager.prototype.getUpgradeCost = function (tower) {
        if (!tower || tower.tier >= 3) {
            return 0;
        }
        var rawCost = tower.tier === 1 ?
            Math.ceil(TOWER_TYPES[tower.type].cost * 0.6) :
            TOWER_TYPES[tower.type].cost;
        return tower.nextUpgradeDiscount ? Math.ceil(rawCost * 0.9) : rawCost;
    };

    TowerManager.prototype.upgradeSelected = function () {
        var tower = this.selectedPlacedTower;
        var cost = this.getUpgradeCost(tower);
        if (!tower || tower.tier >= 3 || this.cash < cost) {
            return;
        }
        this.cash -= cost;
        tower.spent += cost;
        tower.tier += 1;
        tower.nextUpgradeDiscount = false;
        tower.element.dataset.tier = tower.tier;
        tower.element.style.filter = "brightness(" + (1 + (tower.tier - 1) * 0.18) + ")";
        tower.element.classList.remove("has-sprite");
        this.loadTowerTierSprite(
            tower.element,
            TOWER_TYPES[tower.type],
            tower.tier
        );
        tower.element.title = TOWER_TYPES[tower.type].name + " · Tier " + tower.tier;
        this.renderShop();
    };

    TowerManager.prototype.sellSelected = function () {
        var tower = this.selectedPlacedTower;
        if (!tower) {
            return;
        }
        tower.tile.dataset.occupied = "false";
        tower.tile.classList.remove("tile-occupied");
        tower.element.remove();
        this.towers = this.towers.filter(function (candidate) {
            return candidate !== tower;
        });
        this.cash += Math.floor(tower.spent * 0.5);
        this.selectedPlacedTower = null;
        this.renderShop();
    };

    TowerManager.prototype.showPreview = function (tile) {
        this.removeAllPreviews();
        if (!this.selectedTower || tile.dataset.occupied === "true" ||
            this.cash < TOWER_TYPES[this.selectedTower].cost) {
            return;
        }
        var stats = TOWER_TYPES[this.selectedTower];
        var preview = document.createElement("div");
        preview.className = "tower tower-preview " + stats.className;
        preview.dataset.initials = stats.initials;
        this.loadSprite(preview, stats.sprite);
        preview.setAttribute("aria-hidden", "true");
        tile.appendChild(preview);
        this.preview = preview;

        var range = stats.range * 2 * tile.offsetWidth;
        var rangePreview = document.createElement("div");
        rangePreview.className = "tower-range-preview";
        rangePreview.style.width = range + "px";
        rangePreview.style.height = range + "px";
        rangePreview.setAttribute("aria-hidden", "true");
        tile.appendChild(rangePreview);
        this.rangePreview = rangePreview;
    };

    TowerManager.prototype.removePreview = function (tile) {
        if (this.preview && this.preview.parentElement === tile) {
            this.preview.remove();
            this.preview = null;
        }
        if (this.rangePreview) {
            this.rangePreview.remove();
            this.rangePreview = null;
        }
    };

    TowerManager.prototype.removeAllPreviews = function () {
        if (this.preview) {
            this.preview.remove();
            this.preview = null;
        }
        if (this.rangePreview) {
            this.rangePreview.remove();
            this.rangePreview = null;
        }
    };

    TowerManager.prototype.placeTower = function (tile, type) {
        if (!TOWER_TYPES[type] || tile.dataset.occupied === "true" ||
            tile.dataset.tileType !== "buildable" || this.cash < TOWER_TYPES[type].cost) {
            return null;
        }
        var stats = TOWER_TYPES[type];
        var element = document.createElement("div");
        element.className = "tower " + stats.className;
        element.dataset.initials = stats.initials;
        element.dataset.tier = "1";
        element.setAttribute("role", "img");
        element.setAttribute("aria-label", stats.name + " tower, tier 1");
        element.title = stats.name + " · Tier 1";
        this.loadSprite(element, stats.sprite);
        tile.appendChild(element);
        tile.dataset.occupied = "true";
        tile.classList.add("tile-occupied");
        this.cash -= stats.cost;

        var placed = {
            id: this.nextTowerId++,
            type: type,
            tile: tile,
            element: element,
            tier: 1,
            spent: stats.cost,
            cooldown: 0,
            attackCount: 0,
            target: null,
            cycleId: 1,
            nextUpgradeDiscount: false,
            jokicCooldown: 0
        };
        this.towers.push(placed);
        this.selectedTower = null;
        this.removeAllPreviews();
        this.renderShop();
        return placed;
    };

    TowerManager.prototype.addCash = function (amount) {
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new Error("Cash rewards must be positive finite numbers.");
        }
        this.cash += amount;
        this.renderShop();
    };

    TowerManager.prototype.loadSprite = function (element, source) {
        element.classList.remove("has-sprite");
        element.style.backgroundImage = "none";
        hasSprite(source).then(function (available) {
            if (available && element.isConnected) {
                element.style.backgroundImage = "url('" + source + "')";
                element.classList.add("has-sprite");
            }
        });
    };

    TowerManager.prototype.loadTowerTierSprite = function (element, stats, tier) {
        var tierSprite = stats.sprite.replace("tier-1.png", "tier-" + tier + ".png");
        if (tierSprite === stats.sprite) {
            this.loadSprite(element, stats.sprite);
            return;
        }
        var manager = this;
        hasSprite(tierSprite).then(function (available) {
            manager.loadSprite(element, available ? tierSprite : stats.sprite);
        });
    };

    TowerManager.prototype.createProjectile = function (startX, startY, targetX, targetY) {
        var projectile = document.createElement("div");
        projectile.className = "basketball-projectile";
        projectile.setAttribute("aria-hidden", "true");
        projectile.style.left = startX + "px";
        projectile.style.top = startY + "px";
        this.mapContainer.appendChild(projectile);
        if (typeof projectile.animate === "function") {
            hasSprite("sprites/projectiles/basketball.png").then(function (available) {
                if (!available || !projectile.isConnected) {
                    return;
                }
                projectile.style.backgroundImage =
                    "url('sprites/projectiles/basketball.png')";
                projectile.classList.add("has-sprite");
            });
            var animation = projectile.animate([
                { left: startX + "px", top: startY + "px" },
                { left: targetX + "px", top: targetY + "px" }
            ], { duration: 300, easing: "ease-out" });
            this.animations.push(animation);
            var manager = this;
            animation.onfinish = function () {
                projectile.remove();
                manager.animations = manager.animations.filter(function (candidate) {
                    return candidate !== animation;
                });
            };
        } else {
            projectile.remove();
        }
    };

    TowerManager.prototype.pauseProjectiles = function (paused) {
        this.animations = this.animations.filter(function (animation) {
            if (animation.playState === "finished" || animation.playState === "idle") {
                return false;
            }
            if (paused) {
                animation.pause();
            } else {
                animation.play();
            }
            return true;
        });
    };

    TowerManager.prototype.getAuras = function (tower) {
        var tileSize = tower.tile.offsetWidth;
        var x = tower.tile.offsetLeft + tileSize / 2;
        var y = tower.tile.offsetTop + tileSize / 2;
        var aura = { fireRate: 1, range: 1 };
        this.towers.forEach(function (support) {
            var supportStats = TOWER_TYPES[support.type];
            if (support === tower || (support.type !== "magic" && support.type !== "bird")) {
                return;
            }
            var supportX = support.tile.offsetLeft + support.tile.offsetWidth / 2;
            var supportY = support.tile.offsetTop + support.tile.offsetHeight / 2;
            var dx = x - supportX;
            var dy = y - supportY;
            if (dx * dx + dy * dy > Math.pow(supportStats.range * tileSize, 2)) {
                return;
            }
            if (support.type === "magic") {
                aura.fireRate *= support.tier >= 3 ?
                    1.25 : support.tier >= 2 ? 1.2 : 1.15;
            } else if (support.type === "bird" && TOWER_TYPES[tower.type].damage > 0) {
                aura.range *= support.tier >= 3 ?
                    1.2 : support.tier >= 2 ? 1.15 : 1.1;
            }
        });
        return aura;
    };

    TowerManager.prototype.damageEnemy = function (enemy, tower, damage, areaAttack) {
        if (enemy.reachedBase || enemy.defeated) {
            return;
        }
        var reduction = enemy.type === "sixers" && areaAttack ? 0.2 : 0;
        if (enemy.type === "lakers" && enemy.damageCycles[tower.id] !== tower.cycleId) {
            reduction = Math.max(reduction, 0.15);
            enemy.damageCycles[tower.id] = tower.cycleId;
        }
        if (tower.type === "durant") {
            reduction = Math.max(0, reduction - 0.15);
        }
        var appliedDamage = damage * (1 - reduction);
        if (tower.type === "bird" && enemy.slowUntil > performance.now()) {
            appliedDamage *= tower.tier >= 3 ? 1.5 : 1.25;
        }
        enemy.health = Math.max(0, enemy.health - appliedDamage);
        enemy.healthFill.style.width = (enemy.health / enemy.maxHealth * 100) + "%";
        if (enemy.health === 0) {
            enemy.defeated = true;
        }
    };

    TowerManager.prototype.applySlow = function (enemy, percent, duration) {
        enemy.slowMultiplier = Math.min(enemy.slowMultiplier || 1, 1 - percent);
        enemy.slowUntil = Math.max(enemy.slowUntil || 0, performance.now() + duration * 1000);
    };

    TowerManager.prototype.update = function (enemies, deltaSeconds) {
        var manager = this;
        var now = performance.now();
        this.towers.forEach(function (tower) {
            var stats = TOWER_TYPES[tower.type];
            if (tower.type === "magic" || stats.damage === 0) {
                return;
            }
            var tileSize = tower.tile.offsetWidth;
            var towerX = tower.tile.offsetLeft + tileSize / 2;
            var towerY = tower.tile.offsetTop + tileSize / 2;
            var aura = manager.getAuras(tower);
            var range = stats.range * tileSize * aura.range *
                (tower.tier >= 2 ? 1.1 : 1);
            tower.cooldown += deltaSeconds * aura.fireRate *
                (tower.tier >= 2 ? 1.15 : 1);
            if (tower.cooldown < 1 / stats.shotsPerSecond) {
                return;
            }
            var target = null;
            var targetProgress = -1;
            enemies.forEach(function (enemy) {
                if (enemy.reachedBase || enemy.defeated) {
                    return;
                }
                var dx = enemy.x - towerX;
                var dy = enemy.y - towerY;
                if (dx * dx + dy * dy > range * range) {
                    return;
                }
                if (enemy.pathProgress > targetProgress) {
                    target = enemy;
                    targetProgress = enemy.pathProgress;
                }
            });
            if (tower.type === "jokic") {
                tower.jokicCooldown += deltaSeconds;
                if (tower.jokicCooldown >= 2) {
                    tower.jokicCooldown = 0;
                    var weakest = manager.towers.filter(function (candidate) {
                        return candidate !== tower && !candidate.nextUpgradeDiscount &&
                            candidate.tier < 3 && Math.pow(
                                candidate.tile.offsetLeft + candidate.tile.offsetWidth / 2 - towerX, 2
                            ) + Math.pow(
                                candidate.tile.offsetTop + candidate.tile.offsetHeight / 2 - towerY, 2
                            ) <= Math.pow(stats.range * tileSize, 2);
                    }).sort(function (a, b) {
                        return TOWER_TYPES[a.type].damage - TOWER_TYPES[b.type].damage;
                    })[0];
                    if (weakest) {
                        weakest.nextUpgradeDiscount = true;
                        if (manager.selectedPlacedTower === weakest) {
                            manager.renderShop();
                        }
                    }
                }
            }
            if (!target) {
                return;
            }
            tower.cooldown = 0;
            if (tower.target !== target) {
                tower.target = target;
                tower.cycleId += 1;
                tower.targetHitCount = 0;
            }
            tower.targetHitCount += 1;
            tower.attackCount += 1;
            manager.createProjectile(towerX, towerY, target.x, target.y);

            var damage = stats.damage * (tower.tier >= 3 ? 1.35 : 1);
            if (tower.type === "kobe" && tower.targetHitCount % 5 === 0) {
                damage *= 2;
            }
            if (tower.type === "jordan" && target.isBoss && tower.attackCount % 8 === 0) {
                damage *= 3;
            }
            if (tower.type === "giannis") {
                var sweepTargets = enemies.filter(function (enemy) {
                    if (enemy.reachedBase || enemy.defeated) {
                        return false;
                    }
                    var dx = enemy.x - target.x;
                    var dy = enemy.y - target.y;
                    return dx * dx + dy * dy <= tileSize * tileSize;
                }).sort(function (a, b) {
                    return b.pathProgress - a.pathProgress;
                }).slice(0, tower.tier >= 3 ? 5 : 4);
                sweepTargets.forEach(function (enemy) {
                    manager.damageEnemy(enemy, tower, damage, true);
                    manager.applySlow(enemy, 0.2, 2);
                });
                return;
            }
            manager.damageEnemy(target, tower, damage, false);
            if (tower.type === "yao" || tower.type === "shaq") {
                var radius = tower.type === "yao" ? tileSize : tileSize * 1.25;
                enemies.forEach(function (enemy) {
                    if (enemy === target || enemy.reachedBase || enemy.defeated) {
                        return;
                    }
                    var dx = enemy.x - target.x;
                    var dy = enemy.y - target.y;
                    if (dx * dx + dy * dy <= radius * radius) {
                        manager.damageEnemy(
                            enemy,
                            tower,
                            damage * (tower.type === "shaq" ? 0.8 : 1),
                            true
                        );
                        if (tower.type === "shaq") {
                            manager.applySlow(enemy, 0.15, 1.5);
                        }
                    }
                });
            }
            if (tower.type === "jokic") {
                manager.applySlow(target, 0.1, 1.5);
            }
            if (tower.type === "curry" &&
                Math.random() < (tower.tier >= 3 ? 0.15 : 0.1)) {
                var chainTarget = enemies.find(function (enemy) {
                    return enemy !== target && !enemy.reachedBase && !enemy.defeated &&
                        Math.pow(enemy.x - target.x, 2) + Math.pow(enemy.y - target.y, 2) <
                            Math.pow(tileSize * 1.5, 2);
                });
                if (chainTarget) {
                    manager.createProjectile(target.x, target.y, chainTarget.x, chainTarget.y);
                    manager.damageEnemy(chainTarget, tower, damage * 0.5, false);
                }
            }
        });
        enemies.forEach(function (enemy) {
            if (enemy.slowUntil && now >= enemy.slowUntil) {
                enemy.slowUntil = 0;
                enemy.slowMultiplier = 1;
            }
        });
    };

    TowerManager.prototype.getTowerTypes = function () {
        return TOWER_TYPES;
    };

    return TowerManager;
}));
