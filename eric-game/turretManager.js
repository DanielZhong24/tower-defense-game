import {
	awardRunestone,
	getRunestone,
	isForsakenRuinsUnlocked,
	isShopTowerUnlocked,
	isTowerLeftUnlocked,
} from "./gameProgress.js";
import { getShopTowerDefinition, getShopTowerDefinitions } from "./towerCatalog.js";

const TOWER_LEVELS = [
	{ sprite: "./sprites/tower_stage_1_transparent.png", cost: 250, damage: 30, range: 108, fireInterval: 800 },
	{ sprite: "./sprites/tower_stage_2_transparent (13).png", cost: 1000, damage: 60, range: 216, fireInterval: 750 },
	{ sprite: "./sprites/tower_stage_3_transparent (6).png", cost: 2000, damage: 400, range: 324, fireInterval: 700 },
	{ sprite: "./sprites/tower_stage_4_transparent (6).png", cost: 3300, damage: 600, range: 432, fireInterval: 650 },
	{ sprite: "./sprites/tower_stage_5_transparent (6).png", cost: 5000, damage: 1000, range: 540, fireInterval: 600 },
];
const KILL_REWARD = 100;
const STARTING_SIEGESTONE = 250;
const MAX_TOWERS = 20;
const TOWER_LEFT = {
	sprite: "./sprites/tower_right.png",
	cost: 1000,
	damage: 5000,
	rangeTiles: 8,
	fireInterval: 400,
};
const FORSAKEN_RUINS_LEVELS = [
	{ sprite: "./sprites/forsaken_level_1.png", cost: 900, damage: 300, range: 108, fireInterval: 200 },
	{ sprite: "./sprites/forsaken_level_2.png", cost: 2000, damage: 350, range: 216, fireInterval: 200 },
	{ sprite: "./sprites/forsaken_level_3.png", cost: 4500, damage: 400, range: 324, fireInterval: 200 },
	{ sprite: "./sprites/forsaken_level_4.png", cost: 10000, damage: 425, range: 432, fireInterval: 200 },
];
const FORSAKEN_RUINS_NAME = "Tower of the Forsaken Ruins";
const TALL_TOWER_HEIGHTS = {
	3: 4 / 3,
	4: 1.5,
	5: 1.75,
};

export function initializeTowerManager(board, statusElement, currencyElement, hotbarElement) {
	const towers = new Map();
	const hotbarSlots = hotbarElement.querySelector(".tower-hotbar-slots");
	const hotbarPrevious = hotbarElement.querySelector(".tower-hotbar-previous");
	const hotbarNext = hotbarElement.querySelector(".tower-hotbar-next");
	const hotbarStatus = hotbarElement.querySelector(".tower-hotbar-status");
	const towerCount = hotbarElement.querySelector(".tower-hotbar-count");
	const rangeIndicator = document.createElement("div");
	rangeIndicator.className = "tower-range-indicator";
	rangeIndicator.hidden = true;
	rangeIndicator.setAttribute("aria-hidden", "true");
	board.append(rangeIndicator);
	const menu = document.createElement("section");
	menu.className = "tower-build-menu";
	menu.hidden = true;
	menu.setAttribute("role", "dialog");
	menu.setAttribute("aria-label", "Build a tower");

	const heading = document.createElement("p");
	heading.className = "tower-build-heading";
	heading.textContent = "Build on this tile";

	const actionButton = document.createElement("button");
	actionButton.className = "tower-build-option";
	actionButton.type = "button";
	const sellButton = document.createElement("button");
	sellButton.className = "tower-sell-option";
	sellButton.type = "button";
	const towerLeftButton = document.createElement("button");
	towerLeftButton.className = "tower-build-option tower-left-option";
	towerLeftButton.type = "button";
	const forsakenRuinsButton = document.createElement("button");
	forsakenRuinsButton.className = "tower-build-option tower-forsaken-ruins-option";
	forsakenRuinsButton.type = "button";
	const shopTowerButtons = getShopTowerDefinitions().map((tower) => {
		const button = document.createElement("button");
		button.className = `tower-build-option shop-tower-option shop-tower-${tower.id}-option`;
		button.type = "button";
		button.addEventListener("click", () => placeShopTower(tower));
		return { tower, button };
	});
	menu.append(
		heading,
		actionButton,
		towerLeftButton,
		forsakenRuinsButton,
		...shopTowerButtons.map(({ button }) => button),
		sellButton,
	);
	document.body.append(menu);

	let siegestone = STARTING_SIEGESTONE;
	let runestone = getRunestone();
	let activeCell = null;
	let suppressNextFocus = false;
	let selectedTower = null;
	let hotbarPage = 0;
	let firstTowerPlaced = false;
	let currentWave = 0;
	const hotbarTowers = [
		{
			id: "sprite",
			name: "Sprite Tower",
			sprite: TOWER_LEVELS[0].sprite,
			cost: TOWER_LEVELS[0].cost,
			placeButton: actionButton,
		},
		...(isTowerLeftUnlocked()
			? [{
				id: "tower-left",
				name: "The One Above All",
				sprite: TOWER_LEFT.sprite,
				cost: TOWER_LEFT.cost,
				placeButton: towerLeftButton,
			}]
			: []),
		...(isForsakenRuinsUnlocked()
			? [{
				id: "forsaken-ruins",
				name: FORSAKEN_RUINS_NAME,
				sprite: FORSAKEN_RUINS_LEVELS[0].sprite,
				cost: FORSAKEN_RUINS_LEVELS[0].cost,
				placeButton: forsakenRuinsButton,
			}]
			: []),
		...getShopTowerDefinitions()
			.filter((tower) => isShopTowerUnlocked(tower.id))
			.map((tower) => ({
				id: `shop-${tower.id}`,
				name: tower.name,
				sprite: tower.levels[0].sprite,
				cost: tower.levels[0].cost,
				placeButton: shopTowerButtons.find(({ tower: entry }) => entry.id === tower.id).button,
			})),
	];

	function updatePlacementHighlights() {
		const placementMode = selectedTower !== null;
		board.classList.toggle("tower-placement-mode", placementMode);
		for (const cell of board.querySelectorAll('.map-tile[data-tile-type="2"]')) {
			const key = `${cell.dataset.row}:${cell.dataset.column}`;
			const canPlace = placementMode &&
				towers.size < MAX_TOWERS &&
				!towers.has(key) &&
				siegestone >= selectedTower.cost;
			cell.classList.toggle("tower-placement-valid", canPlace);
		}
	}

	function updateTowerCount() {
		towerCount.textContent = `${towers.size}/${MAX_TOWERS}`;
		towerCount.setAttribute("aria-label", `${towers.size} of ${MAX_TOWERS} towers placed`);
	}

	function reportTowerLimitReached() {
		if (statusElement) {
			statusElement.textContent = `Tower limit reached (${MAX_TOWERS}/${MAX_TOWERS}). Sell a tower before placing another.`;
		}
	}

	function renderHotbar() {
		const pageCount = Math.ceil(hotbarTowers.length / 6);
		hotbarPage = Math.min(hotbarPage, pageCount - 1);
		hotbarPrevious.hidden = pageCount <= 1;
		hotbarNext.hidden = pageCount <= 1;
		hotbarPrevious.disabled = hotbarPage === 0;
		hotbarNext.disabled = hotbarPage === pageCount - 1;
		hotbarSlots.replaceChildren();

		for (const tower of hotbarTowers.slice(hotbarPage * 6, hotbarPage * 6 + 6)) {
			const button = document.createElement("button");
			button.className = "tower-hotbar-item";
			button.type = "button";
			button.setAttribute("aria-pressed", String(selectedTower?.id === tower.id));
			button.setAttribute(
				"aria-label",
				`${tower.name}, ${tower.cost ? `place for ${tower.cost.toLocaleString()} Siegestone` : "no placement cost"}`,
			);
			button.title = tower.cost
				? `${tower.name} · ${tower.cost.toLocaleString()} Siegestone to place`
				: `${tower.name} · No placement cost`;
			const image = document.createElement("img");
			image.src = tower.sprite;
			image.alt = "";
			image.draggable = false;
			const label = document.createElement("span");
			label.textContent = tower.name;
			const cost = document.createElement("small");
			cost.textContent = tower.cost ? `${tower.cost.toLocaleString()} Siege` : "Free";
			button.append(image, label, cost);
			button.addEventListener("click", () => {
				selectedTower = selectedTower?.id === tower.id ? null : tower;
				hotbarStatus.textContent = selectedTower
					? `${tower.name} selected. Hover a highlighted tile, then click to place it.`
					: "Tower selection cleared. Choose a tower, then a buildable tile.";
				updatePlacementHighlights();
				renderHotbar();
			});
			hotbarSlots.append(button);
		}
	}

	hotbarPrevious.addEventListener("click", () => {
		hotbarPage -= 1;
		renderHotbar();
	});
	hotbarNext.addEventListener("click", () => {
		hotbarPage += 1;
		renderHotbar();
	});
	updateTowerCount();
	renderHotbar();

	function showRange(cell) {
		const tower = towers.get(`${cell.dataset.row}:${cell.dataset.column}`);
		if (!tower) {
			rangeIndicator.hidden = true;
			return;
		}

		rangeIndicator.hidden = false;
		rangeIndicator.style.left = `${cell.offsetLeft + cell.offsetWidth / 2}px`;
		rangeIndicator.style.top = `${cell.offsetTop + cell.offsetHeight / 2}px`;
		rangeIndicator.style.width = `${tower.range * 2}px`;
		rangeIndicator.style.height = `${tower.range * 2}px`;
	}

	function updateCurrency() {
		runestone = getRunestone();
		if (currencyElement) currencyElement.textContent = `Siegestone: ${siegestone} · Runestone: ${runestone}`;
		updatePlacementHighlights();
		if (activeCell) showMenu(activeCell);
	}

	function towerMarkup(tower, label) {
		return `<img class="tower-build-swatch" src="${tower.sprite}" alt="" /><span>${label}</span>`;
	}

	function getTowerLevels(tower) {
		if (tower?.isForsakenRuins) return FORSAKEN_RUINS_LEVELS;
		if (tower?.shopTowerId) return getShopTowerDefinition(tower.shopTowerId).levels;
		return TOWER_LEVELS;
	}

	function markFirstTower(tower) {
		if (firstTowerPlaced) return false;
		firstTowerPlaced = true;
		if (currentWave !== 1) return false;
		tower.oneShotUntilUpgrade = true;
		return true;
	}

	function setWave(wave) {
		currentWave = wave;
		if (wave > 1) {
			let effectExpired = false;
			for (const tower of towers.values()) {
				if (!tower.oneShotUntilUpgrade) continue;
				tower.oneShotUntilUpgrade = false;
				effectExpired = true;
			}
			if (effectExpired) {
				if (statusElement) {
					statusElement.textContent = "Wave 1 ended. The first tower's one-shot effect has expired.";
				}
				if (activeCell) showMenu(activeCell);
			}
		}
	}

	function hideMenu() {
		if (activeCell) activeCell.setAttribute("aria-expanded", "false");
		activeCell = null;
		menu.hidden = true;
	}

	function showMenu(cell) {
		if (cell.dataset.tileType !== "2") {
			hideMenu();
			return;
		}
		activeCell?.setAttribute("aria-expanded", "false");
		activeCell = cell;
		activeCell.setAttribute("aria-expanded", "true");
		const towerKey = `${cell.dataset.row}:${cell.dataset.column}`;
		const tower = towers.get(towerKey);
		if (tower) {
			heading.textContent = tower.isTowerLeft
				? "The One Above All"
				: `${tower.isForsakenRuins ? FORSAKEN_RUINS_NAME : tower.name ?? "Sprite Tower"} — Level ${tower.level}`;
			sellButton.hidden = false;
			sellButton.disabled = false;
			sellButton.textContent = tower.isTowerLeft
				? `Remove The One Above All · ${Math.floor(tower.cost * 0.9)} Siegestone refund`
				: `Sell tower · ${Math.floor(tower.cost * 0.9)} Siegestone`;
			towerLeftButton.hidden = true;
			forsakenRuinsButton.hidden = true;
			for (const { button } of shopTowerButtons) button.hidden = true;
			const levels = getTowerLevels(tower);
			if (tower.isTowerLeft || tower.level === levels.length) {
				actionButton.disabled = true;
				actionButton.innerHTML = towerMarkup(
					tower,
					tower.isTowerLeft ? "Permanent unlock · no upgrades" : "Maximum level reached",
				);
			} else {
				const nextLevel = levels[tower.level];
				const oneShotNotice = tower.oneShotUntilUpgrade
					? " · One-shot active during Wave 1 or until upgraded"
					: "";
				actionButton.disabled = siegestone < nextLevel.cost;
				actionButton.innerHTML = towerMarkup(
					nextLevel,
					tower.isForsakenRuins
						? `Upgrade to Level ${tower.level + 1}<small>${nextLevel.damage} damage · ${nextLevel.range / 108}-tile range · 0.2-second cooldown · Cost: ${nextLevel.cost.toLocaleString()} Siegestone${oneShotNotice}</small>`
						: `Upgrade to Level ${tower.level + 1}<small>${nextLevel.damage} damage · ${nextLevel.range / 108}-tile range · ${(nextLevel.fireInterval / 1000).toFixed(2)}-second attack · Cost: ${nextLevel.cost.toLocaleString()} Siegestone${oneShotNotice}</small>`,
				);
			}
		} else {
			sellButton.hidden = true;
			sellButton.disabled = false;
			forsakenRuinsButton.hidden = !isForsakenRuinsUnlocked();
			const firstLevel = TOWER_LEVELS[0];
			heading.textContent = "Build on this tile";
			actionButton.disabled = siegestone < firstLevel.cost;
			actionButton.innerHTML = towerMarkup(
				firstLevel,
				`Sprite Tower — Level 1<small>Cost: ${firstLevel.cost} Siegestone</small>`,
			);
			const towerLeftUnlocked = isTowerLeftUnlocked();
			towerLeftButton.hidden = !towerLeftUnlocked;
			towerLeftButton.disabled = siegestone < TOWER_LEFT.cost;
			towerLeftButton.innerHTML = towerMarkup(
				{ sprite: TOWER_LEFT.sprite },
				`Place The One Above All<small>Unlocked · 5,000 damage · 8-tile range · ${TOWER_LEFT.cost} Siegestone</small>`,
			);
			forsakenRuinsButton.disabled = siegestone < FORSAKEN_RUINS_LEVELS[0].cost;
			forsakenRuinsButton.innerHTML = towerMarkup(
				FORSAKEN_RUINS_LEVELS[0],
				`Place ${FORSAKEN_RUINS_NAME}<small>Level 1 · 300 damage · 1-tile range · 0.2-second cooldown · ${FORSAKEN_RUINS_LEVELS[0].cost.toLocaleString()} Siegestone</small>`,
			);
			for (const { tower: shopTower, button } of shopTowerButtons) {
				button.hidden = !isShopTowerUnlocked(shopTower.id);
				button.disabled = siegestone < shopTower.levels[0].cost;
				button.innerHTML = towerMarkup(
					shopTower.levels[0],
					`Place ${shopTower.name}<small>Level 1 · ${shopTower.levels[0].damage} damage · ${shopTower.levels[0].range / 108}-tile range · ${(shopTower.levels[0].fireInterval / 1000).toFixed(2)}-second attack · ${shopTower.levels[0].cost.toLocaleString()} Siegestone</small>`,
				);
			}
			menu.hidden = true;
			return;
		}
		menu.hidden = false;

		const tileBounds = cell.getBoundingClientRect();
		const menuWidth = menu.offsetWidth;
		const menuHeight = menu.offsetHeight;
		const left = tileBounds.right + menuWidth + 12 <= window.innerWidth
			? tileBounds.right - 1
			: Math.max(8, tileBounds.left - menuWidth + 1);
		const top = Math.min(
			Math.max(8, tileBounds.top),
			window.innerHeight - menuHeight - 8,
		);
		menu.style.left = `${left}px`;
		menu.style.top = `${top}px`;
	}

	function getBuildableCell(target) {
		const cell = target instanceof Element ? target.closest(".map-tile") : null;
		return cell && board.contains(cell) ? cell : null;
	}

	board.addEventListener("pointerover", (event) => {
		const cell = getBuildableCell(event.target);
		if (cell) {
			if (selectedTower) {
				hideMenu();
				rangeIndicator.hidden = true;
				return;
			}
			showRange(cell);
			showMenu(cell);
		}
	});

	board.addEventListener("pointerout", (event) => {
		const cell = getBuildableCell(event.target);
		if (!cell || cell.contains(event.relatedTarget) || menu.contains(event.relatedTarget)) return;
		if (cell === activeCell) hideMenu();
		if (!cell.contains(event.relatedTarget)) rangeIndicator.hidden = true;
	});

	board.addEventListener("focusin", (event) => {
		const cell = getBuildableCell(event.target);
		if (!cell) return;
		if (selectedTower) {
			hideMenu();
			rangeIndicator.hidden = true;
			return;
		}
		if (suppressNextFocus) {
			suppressNextFocus = false;
			return;
		}
		showRange(cell);
		showMenu(cell);
		actionButton.focus({ preventScroll: true });
	});

	board.addEventListener("focusout", (event) => {
		if (menu.contains(event.relatedTarget)) return;
		if (getBuildableCell(event.target) === activeCell) hideMenu();
		if (!board.contains(event.relatedTarget)) rangeIndicator.hidden = true;
	});

	board.addEventListener("click", (event) => {
		const cell = getBuildableCell(event.target);
		if (cell) {
			showRange(cell);
			showMenu(cell);
			if (selectedTower && !towers.has(`${cell.dataset.row}:${cell.dataset.column}`)) {
				if (towers.size >= MAX_TOWERS) {
					reportTowerLimitReached();
					return;
				}
				if (siegestone < selectedTower.cost) {
					if (statusElement) {
						statusElement.textContent =
							`You need ${selectedTower.cost.toLocaleString()} Siegestone to place ${selectedTower.name}.`;
					}
					return;
				}
				selectedTower.placeButton.click();
			}
		}
	});

	menu.addEventListener("pointerout", (event) => {
		if (menu.contains(event.relatedTarget) || activeCell?.contains(event.relatedTarget)) return;
		hideMenu();
		rangeIndicator.hidden = true;
	});

	menu.addEventListener("focusout", (event) => {
		if (!board.contains(event.relatedTarget)) rangeIndicator.hidden = true;
	});

	menu.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			const cell = activeCell;
			hideMenu();
			if (cell) {
				suppressNextFocus = true;
				cell.focus({ preventScroll: true });
			}
		}
	});

	actionButton.addEventListener("click", () => {
		if (!activeCell) return;
		const row = Number(activeCell.dataset.row);
		const column = Number(activeCell.dataset.column);
		const towerKey = `${row}:${column}`;
		let tower = towers.get(towerKey);
		const level = tower ? tower.level + 1 : 1;
		if (tower?.isTowerLeft) return;
		if (!tower && towers.size >= MAX_TOWERS) {
			reportTowerLimitReached();
			return;
		}
		const levels = getTowerLevels(tower);
		const levelData = levels[level - 1];
		if (!levelData || siegestone < levelData.cost) return;

		siegestone -= levelData.cost;
		const oneShotEffectEnded = Boolean(tower?.oneShotUntilUpgrade);
		if (tower) {
			tower.level = level;
			Object.assign(tower, levelData);
			tower.oneShotUntilUpgrade = false;
		} else {
			const element = document.createElement("div");
			element.className = "placed-tower";
			element.setAttribute("role", "img");
			const sprite = document.createElement("img");
			sprite.alt = "";
			sprite.draggable = false;
			element.append(sprite);
			activeCell.append(element);
			tower = { ...levelData, level, row, column, element, lastAttackAt: -Infinity };
			markFirstTower(tower);
			towers.set(towerKey, tower);
			updateTowerCount();
		}

		const towerName = tower.isForsakenRuins
			? `${FORSAKEN_RUINS_NAME} Level ${level}`
			: `${tower.name ?? "Sprite Tower"} Level ${level}`;
		tower.element.setAttribute("aria-label", towerName);
		tower.element.title = towerName;
		tower.element.querySelector("img").src = levelData.sprite;
		activeCell.classList.toggle("tower-tall", level >= 3);
		if (level >= 3) {
			tower.element.style.height = `${activeCell.offsetHeight * TALL_TOWER_HEIGHTS[level]}px`;
		} else {
			tower.element.style.removeProperty("height");
		}
		showRange(activeCell);
		activeCell.setAttribute("aria-label", `Buildable, occupied by ${towerName}`);
		updateCurrency();
		if (statusElement) {
			statusElement.textContent = level === 1 && tower.oneShotUntilUpgrade
				? `${towerName} placed. Your first tower can one-shot enemies during Wave 1 or until upgraded.`
				: `${towerName} ${level === 1 ? "placed" : "upgraded"}${oneShotEffectEnded ? ". Its one-shot effect has ended." : "."}`;
		}
		showMenu(activeCell);
	});

	function placeShopTower(shopTower) {
		if (!activeCell || !isShopTowerUnlocked(shopTower.id)) return;
		if (towers.size >= MAX_TOWERS) {
			reportTowerLimitReached();
			return;
		}
		const levelData = shopTower.levels[0];
		if (siegestone < levelData.cost) return;
		const row = Number(activeCell.dataset.row);
		const column = Number(activeCell.dataset.column);
		const towerKey = `${row}:${column}`;
		if (towers.has(towerKey)) return;

		siegestone -= levelData.cost;
		const element = document.createElement("div");
		element.className = `placed-tower shop-placed-tower shop-placed-${shopTower.id}`;
		element.setAttribute("role", "img");
		element.setAttribute("aria-label", `${shopTower.name} Level 1`);
		element.title = `${shopTower.name} Level 1`;
		const sprite = document.createElement("img");
		sprite.src = levelData.sprite;
		sprite.alt = "";
		sprite.draggable = false;
		element.append(sprite);
		activeCell.append(element);

		const tower = {
			...levelData,
			name: shopTower.name,
			projectileType: shopTower.projectile,
			shopTowerId: shopTower.id,
			level: 1,
			row,
			column,
			element,
			lastAttackAt: -Infinity,
		};
		const isFirstTower = markFirstTower(tower);
		towers.set(towerKey, tower);
		updateTowerCount();
		activeCell.setAttribute("aria-label", `Buildable, occupied by ${shopTower.name} Level 1`);
		showRange(activeCell);
		updateCurrency();
		if (statusElement) {
			statusElement.textContent = isFirstTower
				? `${shopTower.name} Level 1 placed. Your first tower can one-shot enemies during Wave 1 or until upgraded.`
				: `${shopTower.name} Level 1 placed.`;
		}
		showMenu(activeCell);
	}

	forsakenRuinsButton.addEventListener("click", () => {
		if (!activeCell || !isForsakenRuinsUnlocked()) return;
		if (towers.size >= MAX_TOWERS) {
			reportTowerLimitReached();
			return;
		}
		const levelData = FORSAKEN_RUINS_LEVELS[0];
		if (siegestone < levelData.cost) return;
		const row = Number(activeCell.dataset.row);
		const column = Number(activeCell.dataset.column);
		const towerKey = `${row}:${column}`;
		if (towers.has(towerKey)) return;

		siegestone -= levelData.cost;
		const element = document.createElement("div");
		element.className = "placed-tower tower-forsaken-ruins";
		element.setAttribute("role", "img");
		element.setAttribute("aria-label", `${FORSAKEN_RUINS_NAME} Level 1`);
		element.title = `${FORSAKEN_RUINS_NAME} Level 1`;
		const sprite = document.createElement("img");
		sprite.src = levelData.sprite;
		sprite.alt = "";
		sprite.draggable = false;
		element.append(sprite);
		activeCell.append(element);

		const tower = {
			...levelData,
			name: FORSAKEN_RUINS_NAME,
			level: 1,
			row,
			column,
			element,
			isForsakenRuins: true,
			lastAttackAt: -Infinity,
		};
		const isFirstTower = markFirstTower(tower);
		towers.set(towerKey, tower);
		updateTowerCount();
		activeCell.setAttribute("aria-label", `Buildable, occupied by ${FORSAKEN_RUINS_NAME} Level 1`);
		showRange(activeCell);
		updateCurrency();
		if (statusElement) {
			statusElement.textContent = isFirstTower
				? `${FORSAKEN_RUINS_NAME} Level 1 placed. Your first tower can one-shot enemies during Wave 1 or until upgraded.`
				: `${FORSAKEN_RUINS_NAME} Level 1 placed.`;
		}
		showMenu(activeCell);
	});

	towerLeftButton.addEventListener("click", () => {
		if (!activeCell || !isTowerLeftUnlocked()) return;
		if (towers.size >= MAX_TOWERS) {
			reportTowerLimitReached();
			return;
		}
		if (siegestone < TOWER_LEFT.cost) return;
		const row = Number(activeCell.dataset.row);
		const column = Number(activeCell.dataset.column);
		const towerKey = `${row}:${column}`;
		if (towers.has(towerKey)) return;

		siegestone -= TOWER_LEFT.cost;
		const element = document.createElement("div");
		element.className = "placed-tower tower-left";
		element.setAttribute("role", "img");
		element.setAttribute("aria-label", "The One Above All");
		element.title = "The One Above All";
		const sprite = document.createElement("img");
		sprite.src = TOWER_LEFT.sprite;
		sprite.alt = "";
		sprite.draggable = false;
		element.append(sprite);
		activeCell.append(element);

		const tower = {
			...TOWER_LEFT,
			name: "The One Above All",
			range: activeCell.offsetWidth * TOWER_LEFT.rangeTiles,
			level: 1,
			row,
			column,
			element,
			isTowerLeft: true,
			lastAttackAt: -Infinity,
		};
		const isFirstTower = markFirstTower(tower);
		towers.set(towerKey, tower);
		updateTowerCount();
		showRange(activeCell);
		activeCell.setAttribute("aria-label", "Buildable, occupied by The One Above All");
		if (statusElement) {
			statusElement.textContent = isFirstTower
				? "The One Above All placed. Your first tower can one-shot enemies during Wave 1 or until upgraded."
				: "The One Above All placed.";
		}
		showMenu(activeCell);
	});

	sellButton.addEventListener("click", () => {
		if (!activeCell) return;
		const towerKey = `${activeCell.dataset.row}:${activeCell.dataset.column}`;
		const tower = towers.get(towerKey);
		if (!tower) return;

		tower.element.remove();
		towers.delete(towerKey);
		updateTowerCount();
		activeCell.classList.remove("tower-tall");
		tower.element.style.removeProperty("height");
		activeCell.setAttribute("aria-label", "Buildable");
		const refund = Math.floor(tower.cost * 0.9);
		siegestone += refund;
		if (statusElement) {
			statusElement.textContent = tower.isTowerLeft
				? `The One Above All removed for a ${refund} Siegestone refund. Its permanent unlock is retained.`
				: `Tower sold for ${refund} Siegestone.`;
		}
		showRange(activeCell);
		updateCurrency();
		showMenu(activeCell);
	});

	function damageEnemyAt(enemy, now) {
		let damage = 0;
		const enemyCenter = {
			x: enemy.left + enemy.size / 2,
			y: enemy.top + enemy.size / 2,
		};
		for (const tower of towers.values()) {
			if (now - tower.lastAttackAt < tower.fireInterval) continue;
			const cell = board.querySelector(
				`[data-row="${tower.row}"][data-column="${tower.column}"]`,
			);
			const towerCenter = {
				x: cell.offsetLeft + cell.offsetWidth / 2,
				y: cell.offsetTop + cell.offsetHeight / 2,
			};
			if (Math.hypot(enemyCenter.x - towerCenter.x, enemyCenter.y - towerCenter.y) > tower.range) continue;
			tower.lastAttackAt = now;
			if (tower.isForsakenRuins) {
				const projectile = document.createElement("span");
				projectile.className = "dark-matter-projectile";
				projectile.setAttribute("aria-hidden", "true");
				projectile.style.left = `${towerCenter.x - 7}px`;
				projectile.style.top = `${towerCenter.y - 7}px`;
				projectile.style.setProperty("--shot-x", `${enemyCenter.x - towerCenter.x}px`);
				projectile.style.setProperty("--shot-y", `${enemyCenter.y - towerCenter.y}px`);
				projectile.style.animationDuration = `${Math.max(120, Math.min(280, Math.hypot(enemyCenter.x - towerCenter.x, enemyCenter.y - towerCenter.y) / 2))}ms`;
				projectile.addEventListener("animationend", () => projectile.remove(), { once: true });
				board.append(projectile);
			} else if (tower.projectileType) {
				const projectile = document.createElement("span");
				projectile.className = `tower-projectile tower-projectile-${tower.projectileType}`;
				projectile.setAttribute("aria-hidden", "true");
				projectile.style.left = `${towerCenter.x - 7}px`;
				projectile.style.top = `${towerCenter.y - 7}px`;
				projectile.style.setProperty("--shot-x", `${enemyCenter.x - towerCenter.x}px`);
				projectile.style.setProperty("--shot-y", `${enemyCenter.y - towerCenter.y}px`);
				projectile.style.animationDuration = `${Math.max(120, Math.min(280, Math.hypot(enemyCenter.x - towerCenter.x, enemyCenter.y - towerCenter.y) / 2))}ms`;
				projectile.addEventListener("animationend", () => projectile.remove(), { once: true });
				board.append(projectile);
			}
			damage += tower.oneShotUntilUpgrade ? enemy.health : tower.damage;
		}
		return damage;
	}

	function rewardEnemyKill() {
		siegestone += KILL_REWARD;
		updateCurrency();
		if (statusElement) statusElement.textContent = `Enemy defeated! +${KILL_REWARD} Siegestone.`;
	}

	function rewardRunestone(amount, reason) {
		runestone = awardRunestone(amount);
		if (currencyElement) currencyElement.textContent = `Siegestone: ${siegestone} · Runestone: ${runestone}`;
		if (statusElement) statusElement.textContent = `${reason} +${amount} Runestones.`;
		if (activeCell) showMenu(activeCell);
	}

	window.addEventListener("resize", hideMenu);
	board.parentElement?.addEventListener("scroll", hideMenu);

	updateCurrency();
	return { towers, damageEnemyAt, rewardEnemyKill, rewardRunestone, setWave };
}
