import { initializeTowerManager } from "./turretManager.js";
import { getMapCatalog } from "./mapCatalog.js";
import {
	FORSAKEN_RUINS_UNLOCK_COST,
	getClearedCampaignMaps,
	getRunestone,
	isForsakenRuinsUnlocked,
	isShopTowerUnlocked,
	isTowerLeftUnlocked,
	markCampaignMapCleared,
	spendRunestone,
	TOWER_LEFT_UNLOCK_COST,
	unlockForsakenRuins,
	unlockShopTower,
	unlockTowerLeft,
} from "./gameProgress.js";
import { getShopTowerDefinitions } from "./towerCatalog.js";

const TILE_TYPES = {
	0: { name: "Grass", colorKey: "grass_color" },
	1: { name: "Road", colorKey: "road_color" },
	2: { name: "Buildable", colorKey: "tile_color" },
	3: { name: "Start", colorKey: "start_color" },
	4: { name: "End", colorKey: "end_color" },
};
const MAP_SCENERY = {
	"citadel-road": ["castle", "banner", "pine", "boulder"],
	"goldenbrook-falls": ["fern", "lily", "waterfall", "broadleaf"],
	"moonveil-cavern": ["crystal", "starlight", "cave-rock", "bat"],
	"stormwatch-isle": ["anchor", "wave", "sailboat", "seashell"],
	"the-grand-archive": ["books", "scroll", "candle", "bookstack"],
	"virtuosic-gallery": ["statue", "easel", "painting", "urn"],
	"sands-of-eternity": ["cactus", "small-cactus", "flower-cactus", "desert-rock"],
	"sakura-springs": ["blossom-tree", "sakura", "maple", "lantern"],
	"sunset-circuit": ["racecar", "plate", "teapot", "chair"],
	"verdant-heights": ["oak", "fern", "flower", "log"],
	mossveil: ["mushroom", "small-mushroom", "fern", "stump"],
	emberfall: ["torch", "lava-rock", "ash-tree", "ember"],
	"celestia-gardens": ["moonflower", "star-bloom", "cosmic-flower", "moonstone"],
};
const MAP_SCENERY_ROWS = Object.fromEntries(
	Object.keys(MAP_SCENERY).map((mapId, index) => [mapId, index]),
);
const MAP_ENEMY_SPRITE_CELLS = Object.fromEntries(
	Object.keys(MAP_SCENERY).map((mapId, index) => [
		mapId,
		{ column: index % 4, row: Math.floor(index / 4) },
	]),
);
const VELVET_TILE_COLORS = {
	0: "#391827",
	1: "#743846",
	2: "#4b2639",
	3: "#863b49",
	4: "#702943",
};
const NORMAL_WAVE_COUNT = 25;
const ENEMIES_PER_NORMAL_WAVE = 5;
const ENEMY_TYPES = [
	{ id: "scout", name: "Scout", health: 0.7, speed: 1.3, filter: "hue-rotate(25deg) saturate(1.2)" },
	{ id: "runner", name: "Runner", health: 0.8, speed: 1.2, filter: "hue-rotate(65deg) saturate(1.35)" },
	{ id: "slime", name: "Common", health: 1, speed: 1, filter: "saturate(0.9)" },
	{ id: "sneak", name: "Sneak", health: 0.9, speed: 1.1, filter: "hue-rotate(115deg) saturate(1.25)" },
	{ id: "guard", name: "Guard", health: 1.3, speed: 0.92, filter: "hue-rotate(180deg) saturate(1.2)" },
	{ id: "armored", name: "Armored", health: 1.7, speed: 0.8, filter: "hue-rotate(225deg) saturate(1.25)" },
	{ id: "brute", name: "Brute", health: 2.2, speed: 0.68, filter: "hue-rotate(285deg) saturate(1.3)" },
	{ id: "elite", name: "Elite", health: 1.55, speed: 1.05, filter: "hue-rotate(320deg) saturate(1.4)" },
];
const NORMAL_SPAWN_ACCELERATION_MS = 50;
const MINIMUM_SPAWN_INTERVAL_MS = 650;
const ENDLESS_MUTATIONS = [
	{ id: "hardened", name: "Hardened", description: "Enemies gain 35% more health per stack." },
	{ id: "swift", name: "Swift", description: "Enemies move 12% faster per stack." },
	{ id: "swarm", name: "Swarm", description: "Two more enemies spawn each wave per stack." },
];
const MODE_MAP_COLORS = {
	fractured: { grass_color: "#382b5e", road_color: "#b08aff", tile_color: "#55427d", start_color: "#e284ff", end_color: "#63f1ef" },
	velvet: { grass_color: "#512331", road_color: "#bd5269", tile_color: "#71354c", start_color: "#f18a86", end_color: "#ffbac2" },
	bloodrush: { grass_color: "#4b251f", road_color: "#f06a3f", tile_color: "#743a2e", start_color: "#ffb14f", end_color: "#ff554f" },
	endless: { grass_color: "#26352e", road_color: "#90a69a", tile_color: "#3d4038", start_color: "#c5d39a", end_color: "#a64d62" },
	frozen: { grass_color: "#274563", road_color: "#9bdcf5", tile_color: "#396c92", start_color: "#d8f6ff", end_color: "#81bfff" },
	colossus: { grass_color: "#46351f", road_color: "#d3a253", tile_color: "#70512c", start_color: "#f8d37a", end_color: "#e87d53" },
	fortune: { grass_color: "#384525", road_color: "#c5d76c", tile_color: "#667a38", start_color: "#ffe27a", end_color: "#8be0a0" },
	voidwalk: { grass_color: "#282044", road_color: "#a38aff", tile_color: "#4a3973", start_color: "#e4a6ff", end_color: "#6edbff" },
	weekly: { grass_color: "#19454d", road_color: "#62dbe1", tile_color: "#286b72", start_color: "#a2fae4", end_color: "#a68bff" },
};

function createSeededRandom(seedText) {
	let seed = 2166136261;
	for (const character of seedText) {
		seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
	}
	return () => {
		seed += 0x6d2b79f5;
		let value = seed;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

function createModeMap(mode) {
	const rowCount = 12;
	const columnCount = 25;
	const tileSize = 108;
	const rows = Array.from({ length: rowCount }, (_, row) =>
		Array.from({ length: columnCount }, (_, column) =>
			row === 0 || row === rowCount - 1 || column === 0 || column === columnCount - 1 ? 0 : 2,
		),
	);
	const random = createSeededRandom(mode.name);
	const shuffle = (values) => {
		for (let index = values.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(random() * (index + 1));
			[values[index], values[swapIndex]] = [values[swapIndex], values[index]];
		}
		return values;
	};
	const cellRows = 5;
	const cellColumns = 12;
	const cellToTile = ([cellRow, cellColumn]) => [1 + cellRow * 2, 1 + cellColumn * 2];
	const startCell = [2, 0];
	const visitedCells = new Set([startCell.join(",")]);
	const mazeStack = [startCell];
	rows[5][1] = 1;

	while (mazeStack.length) {
		const current = mazeStack[mazeStack.length - 1];
		const [row, column] = current;
		const neighbors = shuffle([
			[row - 1, column],
			[row + 1, column],
			[row, column - 1],
			[row, column + 1],
		].filter(([nextRow, nextColumn]) =>
			nextRow >= 0 && nextRow < cellRows &&
			nextColumn >= 0 && nextColumn < cellColumns &&
			!visitedCells.has(`${nextRow},${nextColumn}`),
		));
		if (!neighbors.length) {
			mazeStack.pop();
			continue;
		}

		const next = neighbors[0];
		const [currentTileRow, currentTileColumn] = cellToTile(current);
		const [nextTileRow, nextTileColumn] = cellToTile(next);
		rows[(currentTileRow + nextTileRow) / 2][(currentTileColumn + nextTileColumn) / 2] = 1;
		rows[nextTileRow][nextTileColumn] = 1;
		visitedCells.add(next.join(","));
		mazeStack.push(next);
	}

	const crossPathCandidates = [];
	for (let row = 1; row < rowCount - 1; row += 1) {
		for (let column = 1; column < columnCount - 1; column += 1) {
			if (rows[row][column] !== 2) continue;
			const joinsRoads =
				(rows[row - 1]?.[column] === 1 && rows[row + 1]?.[column] === 1) ||
				(rows[row]?.[column - 1] === 1 && rows[row]?.[column + 1] === 1);
			if (joinsRoads) crossPathCandidates.push([row, column]);
		}
	}
	const crossPaths = [];
	for (const candidate of shuffle(crossPathCandidates)) {
		if (!crossPaths.every(([row, column]) =>
			Math.abs(candidate[0] - row) + Math.abs(candidate[1] - column) >= 4
		)) continue;

		const [candidateRow, candidateColumn] = candidate;
		rows[candidateRow][candidateColumn] = 1;
		let createsDenseBlock = false;
		for (let row = candidateRow - 1; row <= candidateRow && !createsDenseBlock; row += 1) {
			for (let column = candidateColumn - 1; column <= candidateColumn; column += 1) {
				if (
					[rows[row]?.[column], rows[row]?.[column + 1], rows[row + 1]?.[column], rows[row + 1]?.[column + 1]]
						.every((tile) => [1, 3, 4].includes(tile))
				) {
					createsDenseBlock = true;
					break;
				}
			}
		}
		if (createsDenseBlock) {
			rows[candidateRow][candidateColumn] = 2;
			continue;
		}
		crossPaths.push(candidate);
		if (crossPaths.length === 6) break;
	}

	const start = [5, 0];
	const exitCount = 2 + Math.floor(random() * 3);
	rows[start[0]][start[1]] = 3;

	const boundaryCandidates = {
		top: Array.from({ length: cellColumns }, (_, cellColumn) => [0, cellToTile([0, cellColumn])[1]]),
		bottom: Array.from({ length: cellColumns }, (_, cellColumn) =>
			[rowCount - 1, cellToTile([cellRows - 1, cellColumn])[1]],
		),
		left: Array.from({ length: cellRows }, (_, cellRow) => [cellToTile([cellRow, 0])[0], 0])
			.filter(([row]) => row !== start[0]),
		right: Array.from({ length: cellRows }, (_, cellRow) =>
			[cellToTile([cellRow, cellColumns - 1])[0], columnCount - 1],
		),
	};
	const sideOffsets = {
		top: [1, 0],
		bottom: [-2, 0],
		left: [0, 1],
		right: [0, -1],
	};
	const internalStart = [start[0], start[1] + 1];
	const distances = new Map([[internalStart.join(","), 0]]);
	const queue = [internalStart];
	const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
	for (let index = 0; index < queue.length; index += 1) {
		const [row, column] = queue[index];
		for (const [rowOffset, columnOffset] of directions) {
			const next = [row + rowOffset, column + columnOffset];
			const key = next.join(",");
			if (rows[next[0]]?.[next[1]] === 1 && !distances.has(key)) {
				distances.set(key, distances.get(`${row},${column}`) + 1);
				queue.push(next);
			}
		}
	}

	const exitSides = shuffle(["top", "bottom", "left", "right"]).slice(0, exitCount);
	const exits = [];
	for (const side of exitSides) {
		const candidates = boundaryCandidates[side]
			.map(([row, column]) => {
				const [rowOffset, columnOffset] = sideOffsets[side];
				const inside = [row + rowOffset, column + columnOffset];
				return { row, column, distance: distances.get(inside.join(",")) ?? -1 };
			})
			.filter((candidate) => candidate.distance >= 0)
			.sort((first, second) => second.distance - first.distance);
		const farCandidates = candidates.slice(0, Math.max(1, Math.ceil(candidates.length / 3)));
		const { row, column } = farCandidates[Math.floor(random() * farCandidates.length)];
		if (side === "bottom") rows[row - 1][column] = 1;
		rows[row][column] = 4;
		exits.push([row, column]);
	}

	const protectedTiles = new Set([start, ...exits].map(([row, column]) => `${row},${column}`));
	let removedRoad = true;
	while (removedRoad) {
		removedRoad = false;
		for (let row = 1; row < rowCount - 1; row += 1) {
			for (let column = 1; column < columnCount - 1; column += 1) {
				if (rows[row][column] !== 1) continue;
				const neighbors = directions
					.map(([rowOffset, columnOffset]) => [row + rowOffset, column + columnOffset])
					.filter(([nextRow, nextColumn]) => [1, 3, 4].includes(rows[nextRow]?.[nextColumn]));
				if (
					neighbors.length <= 1 &&
					!neighbors.some(([nextRow, nextColumn]) => protectedTiles.has(`${nextRow},${nextColumn}`))
				) {
					rows[row][column] = 2;
					removedRoad = true;
				}
			}
		}
	}

	return {
		width: columnCount * tileSize,
		height: rowCount * tileSize,
		tileSize,
		rows,
		colors: MODE_MAP_COLORS[mode.theme],
	};
}

const GAME_MODES = [
	{
		name: "Fractured Reality",
		theme: "fractured",
		difficulty: 9,
		description: "Reality is breaking apart, and nothing can be trusted.",
		details: [
			"Every few waves, reality shifts and introduces a new gameplay rule.",
			"Distortions can change enemy behavior, tower function, or resource rewards.",
			"Some shifts help your defense while others make survival harder.",
		],
	},
	{
		name: "Velvet Trials",
		theme: "velvet",
		difficulty: 6,
		description: "Only the strongest strategies survive the trials ahead.",
		details: [
			"Wave 1 begins with 5 slimes; each wave adds 2 more.",
			"Slimes gain 25 health and move faster with each wave.",
			"Spawns get faster over time. Tower costs and kill rewards stay the same.",
		],
	},
	{
		name: "Bloodrush",
		theme: "bloodrush",
		difficulty: 7,
		description: "When the pace quickens, hesitation becomes your greatest enemy.",
		details: [
			"Enemies move faster and arrive more frequently.",
			"Surviving the pressure earns greater rewards.",
			"Hold your defenses for as long as possible.",
		],
	},
	{
		name: "Endless Descent",
		theme: "endless",
		difficulty: 10,
		description: "The deeper you go, the less familiar the world becomes.",
		details: [
			"Survive an endless progression of increasingly powerful enemies.",
			"Permanent mutations stack every 10 waves.",
			"Elite enemies arrive every 25 waves; major bosses arrive every 50.",
		],
	},
	{
		name: "Frozen Fate",
		theme: "frozen",
		difficulty: 7,
		description: "The battlefield changes, but survival remains your responsibility.",
		details: [
			"Environmental conditions shift throughout the run.",
			"A random modifier activates every few waves.",
			"Expect challenges like weaker towers, faster enemies, or limited resources.",
		],
	},
	{
		name: "Colossus Protocol",
		theme: "colossus",
		difficulty: 9,
		description: "Giants awaken, and your defenses will be put to the ultimate test.",
		details: [
			"Fight through a boss-focused series of waves.",
			"Powerful bosses and dangerous mini-bosses appear throughout the challenge.",
			"Plan carefully and build strong defenses to overcome them.",
		],
	},
	{
		name: "Fortune's Favor",
		theme: "fortune",
		difficulty: 6,
		description: "Fortune is unpredictable. Make the most of what you're given.",
		details: [
			"Receive a randomized selection every few waves.",
			"Choices may include upgrades, bonuses, or restrictions.",
			"Adapt your strategy to make the most of each draw.",
		],
	},
	{
		name: "Voidwalk",
		theme: "voidwalk",
		difficulty: 8,
		description: "With nothing guaranteed, every decision carries weight.",
		details: [
			"Currency is limited, so every purchase matters.",
			"Some tower upgrades are restricted.",
			"Carefully manage your resources and defenses.",
		],
	},
	{
		name: "Weekly Mutations",
		theme: "weekly",
		difficulty: 8,
		description: "A new week brings a new set of impossible odds.",
		details: [
			"Take on a rotating challenge with special gameplay modifiers.",
			"Each week brings a new combination of effects for every player.",
			"Return for a fresh challenge each week.",
		],
	},
];
for (const mode of GAME_MODES) mode.map = createModeMap(mode);
const MAP_COLOR_VARIABLES = {
	grass_color: "--map-grass",
	road_color: "--map-road",
	tile_color: "--map-buildable",
	start_color: "--map-start",
	end_color: "--map-end",
};

function applyMapPalette(element, colors) {
	for (const [colorKey, variable] of Object.entries(MAP_COLOR_VARIABLES)) {
		element.style.setProperty(variable, colors[colorKey]);
	}
}

function getMapScenery(map) {
	const scenery = MAP_SCENERY[map.id];
	if (!scenery) return new Map();
	const pathTiles = [];
	for (const [rowIndex, row] of map.rows.entries()) {
		for (const [columnIndex, tile] of row.entries()) {
			if (tile === 1 || tile === 3 || tile === 4) pathTiles.push([rowIndex, columnIndex]);
		}
	}
	const score = (index) => {
		let hash = 2166136261;
		for (const character of `${map.id}:${index}`) {
			hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
		}
		return hash >>> 0;
	};
	const candidates = [];
	const guaranteedTiles = new Set(map.sceneryTiles ?? []);
	for (const [rowIndex, row] of map.rows.entries()) {
		for (const [columnIndex, tile] of row.entries()) {
			if (tile !== 0) continue;
			const tooCloseToPath = pathTiles.some(([pathRow, pathColumn]) =>
				Math.max(Math.abs(rowIndex - pathRow), Math.abs(columnIndex - pathColumn)) < 2,
			);
			if (tooCloseToPath) continue;
			const index = rowIndex * row.length + columnIndex;
			const tileScore = score(index);
			if (!guaranteedTiles.has(index) && tileScore % 100 >= 38) continue;
			candidates.push({ index, score: tileScore });
		}
	}
	candidates.sort((first, second) => first.score - second.score);
	const decorations = new Map(candidates.map(({ index }, sceneryIndex) => [
		index,
		scenery[sceneryIndex % scenery.length],
	]));
	if (map.id === "sunset-circuit") {
		const diningLayout = [
			"plate", null, "plate", null,
			"chair", "teapot", "chair", "chair",
			null, "plate", null, "plate",
		];
		[...guaranteedTiles].forEach((index, sceneryIndex) => {
			decorations.delete(index);
			if (diningLayout[sceneryIndex]) decorations.set(index, diningLayout[sceneryIndex]);
		});
	}
	return decorations;
}

function createMapScenery(spriteId, mapId, size) {
	const decoration = document.createElement("span");
	decoration.className = "map-scenery";
	decoration.style.width = `${size}px`;
	decoration.style.height = `${size}px`;
	decoration.dataset.scenery = spriteId;
	decoration.setAttribute("aria-hidden", "true");
	const spriteColumn = MAP_SCENERY[mapId].indexOf(spriteId);
	const spriteRow = MAP_SCENERY_ROWS[mapId];
	decoration.style.backgroundPosition =
		`${(spriteColumn / 3) * 100}% ${(spriteRow / 12) * 100}%`;
	return decoration;
}

export function parseMapConfiguration(source) {
	const mapMatch = /^\s*map_detail\s*=/im.exec(source);
	if (!mapMatch) throw new Error("Missing map_detail in the map configuration.");

	const settings = new Map();
	for (const line of source.slice(0, mapMatch.index).split(/\r?\n/)) {
		const setting = line.match(/^\s*([\w]+)\s*=\s*(.*?)\s*$/);
		if (setting) settings.set(setting[1].toLowerCase(), setting[2]);
	}

	const readNumber = (key) => {
		const value = Number(settings.get(key));
		if (!Number.isFinite(value) || value <= 0) {
			throw new Error(`Missing or invalid ${key} in the map configuration.`);
		}
		return value;
	};

	const colors = {};
	for (const type of Object.values(TILE_TYPES)) {
		const color = settings.get(type.colorKey);
		if (!color || !/^#[\da-f]{6}$/i.test(color)) {
			throw new Error(`Missing or invalid ${type.colorKey} in the map configuration.`);
		}
		colors[type.colorKey] = color;
	}

	const mapSource = source.slice(mapMatch.index + mapMatch[0].length);
	const rows = [...mapSource.matchAll(/\{([^{}]*)\}/g)].map((match) =>
		match[1].split(",").map((value) => Number(value.trim())),
	);
	if (rows.length === 0 || rows[0].length === 0) {
		throw new Error("The map configuration does not contain any tiles.");
	}

	const columnCount = rows[0].length;
	if (rows.some((row) => row.length !== columnCount)) {
		throw new Error("Every map row must contain the same number of tiles.");
	}
	for (const row of rows) {
		for (const tile of row) {
			if (!Number.isInteger(tile) || !TILE_TYPES[tile]) {
				throw new Error(`Unknown tile type: ${tile}.`);
			}
		}
	}

	return {
		width: readNumber("width"),
		height: readNumber("height"),
		tileSize: readNumber("tile_size"),
		colors,
		rows,
	};
}

function findEnemyPath(rows) {
	const starts = rows.flatMap((row, rowIndex) =>
		row.map((tile, columnIndex) => tile === 3 ? [rowIndex, columnIndex] : null),
	).filter(Boolean);
	const ends = rows.flatMap((row, rowIndex) =>
		row.map((tile, columnIndex) => tile === 4 ? [rowIndex, columnIndex] : null),
	).filter(Boolean);
	if (!starts.length || !ends.length) return [];

	const start = starts[Math.floor(Math.random() * starts.length)];
	const end = ends[Math.floor(Math.random() * ends.length)];
	const endKey = end.join(",");
	const stack = [start];
	const visited = new Map([[start.join(","), null]]);
	const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

	while (stack.length) {
		const [rowIndex, columnIndex] = stack[stack.length - 1];
		if (rowIndex === end[0] && columnIndex === end[1]) break;

		const neighbors = directions
			.map(([rowOffset, columnOffset]) => [rowIndex + rowOffset, columnIndex + columnOffset])
			.filter(([nextRow, nextColumn]) => {
				const tile = rows[nextRow]?.[nextColumn];
				return (tile === 1 || tile === 3 || tile === 4) &&
					(tile !== 4 || `${nextRow},${nextColumn}` === endKey) &&
					!visited.has(`${nextRow},${nextColumn}`);
			});
		for (let index = neighbors.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(Math.random() * (index + 1));
			[neighbors[index], neighbors[swapIndex]] = [neighbors[swapIndex], neighbors[index]];
		}
		if (!neighbors.length) {
			stack.pop();
			continue;
		}

		const [nextRow, nextColumn] = neighbors[0];
		visited.set(`${nextRow},${nextColumn}`, [rowIndex, columnIndex]);
		stack.push([nextRow, nextColumn]);
	}

	if (!visited.has(endKey)) return [];
	const path = [];
	let cursor = end;
	while (cursor) {
		path.unshift(cursor);
		cursor = visited.get(cursor.join(","));
	}
	return path;
}

export function renderMap(map, container, mode = "siege", gameMode = null) {
	const citadelMaxHealth = 5000;
	const board = document.createElement("div");
	board.className = "map-grid";
	board.setAttribute("role", "grid");
	board.setAttribute("aria-label", "Tower defense map");
	board.style.gridTemplateColumns = `repeat(${map.rows[0].length}, ${map.tileSize}px)`;
	applyMapPalette(board, map.colors);
	const mapScenery = getMapScenery(map);
	const velvetTrial = mode === "velvet-trial";
	let citadelHealth = citadelMaxHealth;
	let gameOver = false;
	let spawnTimeout;
	let waveTimeout;
	let wave = 0;
	let waveEnemyCount = 0;
	let enemiesSpawnedInWave = 0;
	const enemies = new Set();
	const citadelHealthText = document.querySelector("#citadel-health-text");
	const citadelHealthBar = document.querySelector("#citadel-health-bar");
	const gameOverDialog = document.querySelector("#game-over");
	const gameOverTitle = document.querySelector("#game-over-title");
	const gameOverMessage = gameOverDialog.querySelector("p");
	const modeStatus = document.querySelector("#mode-status");
	const waveNumber = modeStatus.querySelector(".wave-status-number");
	const waveProgress = modeStatus.querySelector(".wave-status-progress");
	const mutationStatus = modeStatus.querySelector(".wave-status-mutations");
	const endlessDescent = gameMode?.theme === "endless";
	const mutationStacks = new Map(ENDLESS_MUTATIONS.map((mutation) => [mutation.id, 0]));
	let mutationNotice = "";

	function updateCitadelHealth() {
		citadelHealthText.textContent =
			`${citadelHealth.toLocaleString()} / ${citadelMaxHealth.toLocaleString()} HP`;
		citadelHealthBar.style.width = `${(citadelHealth / citadelMaxHealth) * 100}%`;
	}

	function updateMutationStatus() {
		if (!endlessDescent) {
			mutationStatus.hidden = true;
			return;
		}

		const activeMutations = ENDLESS_MUTATIONS
			.filter(({ id }) => mutationStacks.get(id) > 0)
			.map(({ name, id }) => `${name} ×${mutationStacks.get(id)}`);
		const nextMutationWave = Math.floor(wave / 10) * 10 + 10;
		mutationStatus.hidden = false;
		mutationStatus.textContent =
			`${mutationNotice ? `${mutationNotice} · ` : ""}` +
			`Active: ${activeMutations.length ? activeMutations.join(" · ") : "None"} · ` +
			`Next mutation: Wave ${nextMutationWave}`;
	}

	function damageCitadel() {
		if (gameOver) return;
		citadelHealth = Math.max(0, citadelHealth - 100);
		updateCitadelHealth();
		document.querySelector("#tower-status").textContent =
			`Citadel hit! -100 health (${citadelHealth.toLocaleString()} remaining).`;
		if (citadelHealth > 0) return;

		endGame(false);
	}

	function endGame(victory) {
		gameOver = true;
		window.clearTimeout(spawnTimeout);
		window.clearTimeout(waveTimeout);
		for (const enemy of enemies) enemy.remove();
		enemies.clear();
		gameOverTitle.textContent = victory ? "Citadel Defended" : "The Citadel Has Fallen";
		let runestoneReward = 0;
		if (victory) {
			runestoneReward = gameMode
				? 75
				: Math.round(20 + ((map.difficulty ?? 1) - 1) * 7.5);
			if (!gameMode && map.id) markCampaignMapCleared(map.id);
			towerManager.rewardRunestone(
				runestoneReward,
				gameMode ? `${gameMode.name} completed.` : `${map.name ?? "Map"} cleared.`,
			);
		}
		gameOverMessage.textContent = victory
			? `You survived all ${map.waveCount ?? NORMAL_WAVE_COUNT} waves and defended the Citadel. You earned ${runestoneReward} Runestones.`
			: "The slimes broke through your defenses.";
		gameOverDialog.hidden = false;
		document.querySelector("#restart-button").focus({ preventScroll: true });
	}

	for (const [rowIndex, row] of map.rows.entries()) {
		for (const [columnIndex, tile] of row.entries()) {
			const type = TILE_TYPES[tile];
			const cell = document.createElement("div");
			cell.className = "map-tile";
			cell.setAttribute("role", "gridcell");
			cell.setAttribute("aria-label", type.name);
			cell.dataset.tileType = String(tile);
			cell.dataset.row = String(rowIndex);
			cell.dataset.column = String(columnIndex);
			if (tile === 2) {
				cell.tabIndex = 0;
				cell.setAttribute("aria-haspopup", "dialog");
				cell.setAttribute("aria-expanded", "false");
			}
			cell.title = type.name;
			cell.style.width = `${map.tileSize}px`;
			cell.style.height = `${map.tileSize}px`;
			cell.style.backgroundColor = velvetTrial
				? VELVET_TILE_COLORS[tile]
				: map.colors[type.colorKey];
			if (gameMode?.theme === "endless") {
				const depth = rowIndex / (map.rows.length - 1);
				cell.style.filter = `brightness(${1 - depth * 0.48})`;
			}
			const scenery = mapScenery.get(rowIndex * row.length + columnIndex);
			if (scenery) cell.append(createMapScenery(scenery, map.id, map.tileSize * 0.64));
			board.append(cell);
		}
	}
	if (gameMode) board.dataset.theme = gameMode.theme;
	updateCitadelHealth();
	document.querySelector("#restart-button").addEventListener("click", () => window.location.reload());

	container.replaceChildren(board);

	const scaleBoard = () => {
		const scale = Math.min(container.clientWidth / (map.width || 1728), container.clientHeight / (map.height || 972));
		board.style.transform = `scale(${scale})`;
		board.dataset.scale = String(scale);
	};

	container.style.aspectRatio = `${map.rows[0].length} / ${map.rows.length}`;
	scaleBoard();
	const resizeObserver = new ResizeObserver(scaleBoard);
	resizeObserver.observe(container);
	const towerManager = initializeTowerManager(
		board,
		document.querySelector("#tower-status"),
		document.querySelector("#currency-status"),
		document.querySelector("#tower-hotbar"),
	);

	if (findEnemyPath(map.rows).length > 1) {
		const enemySize = Math.round(map.tileSize * 0.96);
		function updateWaveStatus() {
			waveNumber.textContent = `${wave}/${velvetTrial || endlessDescent ? "∞" : map.waveCount ?? NORMAL_WAVE_COUNT}`;
			waveProgress.textContent = `${enemiesSpawnedInWave}/${waveEnemyCount} slimes spawned${mutationNotice ? ` · ${mutationNotice}` : ""}`;
		}

		function scheduleNextWave() {
			if (gameOver || waveTimeout !== undefined) return;
			const waveLimit = map.waveCount ?? NORMAL_WAVE_COUNT;
			waveNumber.textContent = `${wave}/${velvetTrial || endlessDescent ? "∞" : waveLimit}`;
			if (!velvetTrial && !endlessDescent && wave >= waveLimit) {
				waveProgress.textContent = "All waves cleared";
				endGame(true);
				return;
			}
			waveProgress.textContent = "Wave cleared · next wave preparing";
			waveTimeout = window.setTimeout(() => {
				waveTimeout = undefined;
				startWave();
			}, 4000);
		}

		function removeEnemy(enemy) {
			enemy.remove();
			enemies.delete(enemy);
			if (enemiesSpawnedInWave === waveEnemyCount && enemies.size === 0) {
				scheduleNextWave();
			}
		}

		function spawnEnemy(health = 75, duration = 500, enemyType = ENEMY_TYPES[2]) {
			if (gameOver) return;
			const path = findEnemyPath(map.rows);
			if (path.length < 2) return;
			const maxHealth = health;
			const enemy = document.createElement("div");
			enemy.className = "spawned-enemy";
			enemy.dataset.enemyType = enemyType.id;
			enemy.setAttribute("role", "group");
			enemy.setAttribute("aria-label", `${enemyType.name} Slime, ${health} of ${maxHealth} health`);
			const sprite = document.createElement("span");
			sprite.className = "enemy-sprite";
			sprite.setAttribute("aria-hidden", "true");
			const spriteCell = MAP_ENEMY_SPRITE_CELLS[map.id] ?? MAP_ENEMY_SPRITE_CELLS["citadel-road"];
			sprite.style.backgroundPosition =
				`${(spriteCell.column / 3) * 100}% ${(spriteCell.row / 3) * 100}%`;
			sprite.style.filter = `${enemyType.filter} drop-shadow(0 4px 3px rgb(14 35 15 / 48%))`;
			const healthDisplay = document.createElement("span");
			healthDisplay.className = "enemy-health";
			const enemyTypeLabel = document.createElement("span");
			enemyTypeLabel.className = "enemy-type-name";
			enemyTypeLabel.textContent = enemyType.name;
			const healthTrack = document.createElement("span");
			healthTrack.className = "enemy-health-track";
			healthTrack.setAttribute("role", "progressbar");
			healthTrack.setAttribute("aria-label", "Enemy health");
			healthTrack.setAttribute("aria-valuemin", "0");
			healthTrack.setAttribute("aria-valuemax", String(maxHealth));
			healthTrack.setAttribute("aria-valuenow", String(health));
			const healthFill = document.createElement("span");
			healthFill.className = "enemy-health-fill";
			const healthText = document.createElement("span");
			healthText.className = "enemy-health-text";
			healthDisplay.append(enemyTypeLabel, healthTrack, healthText);
			healthTrack.append(healthFill);
			enemy.append(sprite, healthDisplay);
			board.append(enemy);
			enemies.add(enemy);

			enemy.style.width = `${enemySize}px`;
			enemy.style.height = `${enemySize}px`;
			function updateEnemyHealth() {
				const remainingHealth = Math.max(0, health);
				healthText.textContent = `${remainingHealth}/${maxHealth}`;
				healthTrack.setAttribute("aria-valuenow", String(remainingHealth));
				enemy.setAttribute("aria-label", `${enemyType.name} Slime, ${remainingHealth} of ${maxHealth} health`);
				healthFill.style.width = `${(remainingHealth / maxHealth) * 100}%`;
			}
			updateEnemyHealth();
			let segment = 0;
			let segmentStartedAt = null;

			function positionAt([rowIndex, columnIndex]) {
				const cell = board.querySelector(`[data-row="${rowIndex}"][data-column="${columnIndex}"]`);
				return {
					left: cell.offsetLeft + (cell.offsetWidth - enemySize) / 2,
					top: cell.offsetTop + (cell.offsetHeight - enemySize) / 2,
				};
			}

			function animate(timestamp) {
				if (gameOver || !enemy.isConnected) return;
				const from = positionAt(path[segment]);
				const to = positionAt(path[segment + 1]);
				if (segmentStartedAt === null) segmentStartedAt = timestamp;
				const progress = Math.min((timestamp - segmentStartedAt) / duration, 1);
				enemy.style.left = `${from.left + (to.left - from.left) * progress}px`;
				enemy.style.top = `${from.top + (to.top - from.top) * progress}px`;

				const damage = towerManager.damageEnemyAt({
					left: Number.parseFloat(enemy.style.left),
					top: Number.parseFloat(enemy.style.top),
					size: enemySize,
					health,
				}, timestamp);
				if (damage > 0) {
					health -= damage;
					updateEnemyHealth();
					if (health <= 0) {
						removeEnemy(enemy);
						towerManager.rewardEnemyKill();
						return;
					}
				}

				if (progress >= 1) {
					segment += 1;
					segmentStartedAt = null;
					if (segment >= path.length - 1) {
						damageCitadel();
						removeEnemy(enemy);
						return;
					}
				}
				requestAnimationFrame(animate);
			}

			const firstPosition = positionAt(path[0]);
			enemy.style.left = `${firstPosition.left}px`;
			enemy.style.top = `${firstPosition.top}px`;
			requestAnimationFrame(animate);
		}

		function spawnNextWaveEnemy() {
			if (gameOver) return;
			const enemyTypeIndex =
				((wave - 1) * ENEMIES_PER_NORMAL_WAVE + enemiesSpawnedInWave) % ENEMY_TYPES.length;
			const enemyType = ENEMY_TYPES[enemyTypeIndex];
			const hardenedStacks = mutationStacks.get("hardened");
			const baseHealth = velvetTrial
				? 100 + (wave - 1) * 25
				: endlessDescent
					? Math.round((100 + (wave - 1) * 12) * (1 + hardenedStacks * 0.35))
					: 100;
			const health = Math.max(1, Math.round(baseHealth * enemyType.health));
			const swiftStacks = mutationStacks.get("swift");
			const baseDuration = velvetTrial
				? Math.max(250, 500 - (wave - 1) * 20)
				: endlessDescent
					? Math.max(220, 500 - (wave - 1) * 3) * 0.88 ** swiftStacks
					: 500;
			spawnEnemy(health, baseDuration / enemyType.speed, enemyType);
			enemiesSpawnedInWave += 1;
			updateWaveStatus();
			if (enemiesSpawnedInWave < waveEnemyCount) {
				const delay = velvetTrial
					? Math.max(MINIMUM_SPAWN_INTERVAL_MS, 1800 - (wave - 1) * 100)
					: Math.max(
						MINIMUM_SPAWN_INTERVAL_MS,
						2000 + Math.random() * 3000 - (wave - 1) * NORMAL_SPAWN_ACCELERATION_MS,
					);
				spawnTimeout = window.setTimeout(spawnNextWaveEnemy, delay);
			} else if (enemies.size === 0) {
				scheduleNextWave();
			}
		}

		function startWave() {
			if (gameOver) return;
			wave += 1;
			towerManager.setWave(wave);
			if (endlessDescent && wave % 10 === 0) {
				const mutation = ENDLESS_MUTATIONS[Math.floor(Math.random() * ENDLESS_MUTATIONS.length)];
				mutationStacks.set(mutation.id, mutationStacks.get(mutation.id) + 1);
				mutationNotice = `Wave ${wave}: ${mutation.name} — ${mutation.description}`;
				updateMutationStatus();
			}
			if (gameMode && (velvetTrial || endlessDescent) && wave % 10 === 0) {
				towerManager.rewardRunestone(75, `Wave ${wave} milestone reached.`);
			}
			waveEnemyCount = velvetTrial
				? 5 + (wave - 1) * 2
				: Math.max(
					map.id ? ENEMY_TYPES.length : ENEMIES_PER_NORMAL_WAVE,
					ENEMIES_PER_NORMAL_WAVE + (endlessDescent ? mutationStacks.get("swarm") * 2 : 0),
				);
			enemiesSpawnedInWave = 0;
			updateWaveStatus();
			spawnNextWaveEnemy();
		}

		modeStatus.hidden = false;
		updateMutationStatus();
		startWave();
	}
}

async function loadMap(mode = "siege", selectedMap = null, gameMode = null) {
	const status = document.querySelector("#map-status");
	const container = document.querySelector("#map-container");

	try {
		let map = selectedMap;
		if (!map) {
			const response = await fetch("./map.configuration");
			if (!response.ok) throw new Error(`Could not load map.configuration (${response.status}).`);
			map = parseMapConfiguration(await response.text());
		}
		renderMap(map, container, mode, gameMode);
		status.textContent = `${map.rows[0].length} columns x ${map.rows.length} rows`;
	} catch (error) {
		status.textContent = error.message;
		status.classList.add("error");
	}
}

let selectedCampaignMap = null;
let campaignMapsById = new Map();

async function showMapSelection() {
	const mapMenu = document.querySelector("#map-select-menu");
	const mapCatalog = document.querySelector("#map-choice-grid");
	const launchButton = document.querySelector("#launch-siege-button");
	const status = document.querySelector("#map-select-status");

	document.querySelector("#start-menu").hidden = true;
	mapMenu.hidden = false;
	launchButton.disabled = true;
	status.textContent = "";
	mapCatalog.replaceChildren();
	selectedCampaignMap = null;
	campaignMapsById = new Map();

	try {
		const response = await fetch("./map.configuration");
		if (!response.ok) throw new Error(`Could not load map.configuration (${response.status}).`);
		const citadelRoad = parseMapConfiguration(await response.text());
		citadelRoad.id = "citadel-road";
		const difficulties = getMapCatalog(citadelRoad);
		const clearedMapIds = new Set(getClearedCampaignMaps());
		for (const { difficulty, maps } of difficulties) {
			const group = document.createElement("section");
			group.className = "map-difficulty-group";

			const heading = document.createElement("h3");
			heading.className = "map-difficulty-heading";
			heading.textContent = `Difficulty ${difficulty}`;
			const groupDetails = document.createElement("span");
			groupDetails.textContent =
				`· ${maps.length} ${maps.length === 1 ? "map" : "maps"} · ${maps[0].waveCount} waves`;
			heading.append(groupDetails);

			const cards = document.createElement("div");
			cards.className = "map-difficulty-cards";
			for (const map of maps) {
				campaignMapsById.set(map.id, map);
				const choice = document.createElement("button");
				choice.className = "map-choice";
				choice.type = "button";
				choice.dataset.mapId = map.id;
				choice.setAttribute("aria-pressed", "false");

				const title = document.createElement("span");
				title.className = "map-choice-heading";
				const name = document.createElement("strong");
				name.textContent = map.name;
				const dimensions = document.createElement("span");
				dimensions.textContent = `${map.rows[0].length} × ${map.rows.length}`;
				title.append(name);
				if (clearedMapIds.has(map.id)) {
					const completion = document.createElement("span");
					completion.className = "map-choice-completion";
					completion.textContent = "Cleared";
					title.append(completion);
				}
				title.append(dimensions);

				const difficultyRating = document.createElement("span");
				difficultyRating.className = "map-choice-rating";
				difficultyRating.setAttribute(
					"role",
					"img",
				);
				difficultyRating.setAttribute(
					"aria-label",
					`Difficulty rating: ${map.difficulty} out of 5 stars`,
				);
				const ratingLabel = document.createElement("span");
				ratingLabel.className = "map-choice-rating-label";
				ratingLabel.textContent = "Difficulty";
				const ratingStars = document.createElement("span");
				ratingStars.className = "map-choice-rating-stars";
				ratingStars.setAttribute("aria-hidden", "true");
				ratingStars.textContent = `${"★".repeat(map.difficulty)}${"☆".repeat(5 - map.difficulty)}`;
				const ratingValue = document.createElement("span");
				ratingValue.className = "map-choice-rating-value";
				ratingValue.textContent = `${map.difficulty}/5`;
				difficultyRating.append(ratingLabel, ratingStars, ratingValue);

				const preview = document.createElement("span");
				preview.className = "map-preview";
				preview.setAttribute("aria-hidden", "true");
				preview.style.gridTemplateColumns = `repeat(${map.rows[0].length}, minmax(0, 1fr))`;
				applyMapPalette(preview, map.colors);
				const mapScenery = getMapScenery(map);
				preview.replaceChildren(...map.rows.flatMap((row, rowIndex) => row.map((tile, columnIndex) => {
					const cell = document.createElement("span");
					cell.className = "map-preview-tile";
					cell.dataset.tileType = String(tile);
					const scenery = mapScenery.get(rowIndex * row.length + columnIndex);
					if (scenery) cell.append(createMapScenery(scenery, map.id, 10));
					return cell;
				})));

				choice.append(title, difficultyRating, preview);
				cards.append(choice);
			}
			group.append(heading, cards);
			mapCatalog.append(group);
		}
	} catch (error) {
		status.textContent = error.message;
	}
}

function startGame(mode, selectedMap = null, gameMode = null) {
	document.querySelector("#start-menu").hidden = true;
	document.querySelector("#mode-menu").hidden = true;
	document.querySelector("#map-select-menu").hidden = true;
	const game = document.querySelector("main");
	game.hidden = false;
	game.dataset.gameMode = gameMode?.theme ?? "";
	game.classList.toggle("velvet-trial", mode === "velvet-trial");
	document.body.classList.toggle("velvet-trial-mode", mode === "velvet-trial");
	document.querySelector(".game-heading").textContent =
		gameMode?.name ?? (mode === "velvet-trial" ? "Velvet Trials" : selectedMap?.name ?? "Siege of the Citadel");
	document.querySelector(".game-kicker").textContent =
		gameMode
			? "Mode Challenge"
			: mode === "velvet-trial"
				? "Wave Challenge"
				: selectedMap
					? `Difficulty ${selectedMap.difficulty} · ${selectedMap.waveCount} Waves`
					: "Citadel Command";
	document.querySelector("#mode-status").hidden = false;
	loadMap(mode, selectedMap, gameMode);
}

document.querySelector("#play-button").addEventListener("click", showMapSelection);
document.querySelector("#map-choice-grid").addEventListener("click", (event) => {
	if (!(event.target instanceof Element)) return;
	const mapChoice = event.target.closest(".map-choice");
	if (!mapChoice) return;

	const wasSelected = mapChoice.getAttribute("aria-pressed") === "true";
	for (const choice of document.querySelectorAll(".map-choice")) {
		choice.setAttribute("aria-pressed", "false");
	}
	selectedCampaignMap = null;
	if (wasSelected) {
		document.querySelector("#map-select-status").textContent = "";
		document.querySelector("#launch-siege-button").disabled = true;
		return;
	}

	mapChoice.setAttribute("aria-pressed", "true");
	selectedCampaignMap = campaignMapsById.get(mapChoice.dataset.mapId);
	if (!selectedCampaignMap) return;
	document.querySelector("#map-select-status").textContent =
		`${selectedCampaignMap.name} selected · Difficulty ${selectedCampaignMap.difficulty} · ${selectedCampaignMap.waveCount} waves`;
	document.querySelector("#launch-siege-button").disabled = false;
});
document.querySelector("#launch-siege-button").addEventListener("click", () => {
	if (selectedCampaignMap) startGame("siege", selectedCampaignMap);
});
document.querySelector("#back-from-maps-button").addEventListener("click", () => {
	document.querySelector("#map-select-menu").hidden = true;
	document.querySelector("#start-menu").hidden = false;
	document.querySelector("#play-button").focus({ preventScroll: true });
});
document.querySelector("#return-to-menu").addEventListener("click", () => window.location.reload());
const shopMenu = document.querySelector("#shop-menu");
const shopBalance = document.querySelector("#shop-runestone-balance");
const shopStatus = document.querySelector("#shop-status");
const buyTowerLeftButton = document.querySelector("#buy-tower-left");
const forsakenRuinsShopStatus = document.querySelector("#forsaken-ruins-shop-status");
const buyForsakenRuinsButton = document.querySelector("#buy-forsaken-ruins");
const shopTowerControls = new Map();
const shopItems = document.querySelector("#shop-items");
buyTowerLeftButton.closest(".shop-item").dataset.unlockCost = String(TOWER_LEFT_UNLOCK_COST);
buyForsakenRuinsButton.closest(".shop-item").dataset.unlockCost = String(FORSAKEN_RUINS_UNLOCK_COST);
for (const tower of getShopTowerDefinitions()) {
	const article = document.createElement("article");
	article.className = "shop-item shop-tower-shop-item";
	article.setAttribute("aria-labelledby", `shop-${tower.id}-title`);
	article.dataset.unlockCost = String(tower.unlockCost);

	const title = document.createElement("h3");
	title.className = "shop-item-title";
	title.id = `shop-${tower.id}-title`;
	title.textContent = tower.name;

	const art = document.createElement("img");
	art.className = "shop-tower-art";
	art.src = tower.levels[tower.levels.length - 1].sprite;
	art.alt = "";

	const description = document.createElement("p");
	description.className = "shop-tower-description";
	description.textContent = tower.description;

	const stats = document.createElement("p");
	stats.className = "shop-tower-stats";
	const firstRange = tower.levels[0].range / 108;
	const lastRange = tower.levels.at(-1).range / 108;
	stats.textContent =
		`${tower.damage.join(" / ")} damage · ${firstRange}–${lastRange} tile range · ` +
		`${tower.levels[0].fireInterval / 1000}–${tower.levels.at(-1).fireInterval / 1000}-second attack · ` +
		`Siegestone costs: ${tower.costs.join(" / ")}`;

	const button = document.createElement("button");
	button.className = "shop-unlock-button";
	button.type = "button";
	button.addEventListener("click", () => {
		if (isShopTowerUnlocked(tower.id) || !spendRunestone(tower.unlockCost)) return;
		unlockShopTower(tower.id);
		renderShop();
	});

	const status = document.createElement("p");
	status.className = "shop-tower-unlock-status";
	status.id = `shop-${tower.id}-status`;
	status.setAttribute("role", "status");
	status.setAttribute("aria-live", "polite");

	article.append(title, art, description, stats, button, status);
	shopItems.append(article);
	shopTowerControls.set(tower.id, { tower, button, status });
}
for (const article of [...shopItems.querySelectorAll(".shop-item")].sort(
	(first, second) => Number(first.dataset.unlockCost) - Number(second.dataset.unlockCost),
)) {
	shopItems.append(article);
}
function renderShop() {
	const unlocked = isTowerLeftUnlocked();
	const forsakenRuinsUnlocked = isForsakenRuinsUnlocked();
	const balance = getRunestone();
	shopBalance.textContent = `Runestone: ${balance.toLocaleString()}`;
	buyTowerLeftButton.disabled = unlocked || balance < TOWER_LEFT_UNLOCK_COST;
	buyTowerLeftButton.textContent = unlocked
		? "The One Above All Unlocked"
		: `Unlock The One Above All · ${TOWER_LEFT_UNLOCK_COST.toLocaleString()} Runestones`;
	if (unlocked) shopStatus.textContent = "The One Above All is permanently unlocked and can be placed during a run.";
	else if (balance < TOWER_LEFT_UNLOCK_COST) {
		shopStatus.textContent = "Earn more Runestones to permanently unlock The One Above All.";
	} else {
		shopStatus.textContent = "You have enough Runestones to permanently unlock The One Above All.";
	}
	buyForsakenRuinsButton.disabled = forsakenRuinsUnlocked || balance < FORSAKEN_RUINS_UNLOCK_COST;
	buyForsakenRuinsButton.textContent = forsakenRuinsUnlocked
		? "Tower of the Forsaken Ruins Unlocked"
		: `Unlock Tower of the Forsaken Ruins · ${FORSAKEN_RUINS_UNLOCK_COST.toLocaleString()} Runestones`;
	if (forsakenRuinsUnlocked) {
		forsakenRuinsShopStatus.textContent = "Permanently unlocked. Place and upgrade it with Siegestone during a run.";
	} else if (balance < FORSAKEN_RUINS_UNLOCK_COST) {
		forsakenRuinsShopStatus.textContent = "Earn more Runestones to permanently unlock this tower.";
	} else {
		forsakenRuinsShopStatus.textContent = "You have enough Runestones to permanently unlock this tower.";
	}
	for (const { tower, button, status } of shopTowerControls.values()) {
		const towerUnlocked = isShopTowerUnlocked(tower.id);
		button.disabled = towerUnlocked || balance < tower.unlockCost;
		button.textContent = towerUnlocked
			? `${tower.name} Unlocked`
			: `Unlock ${tower.name} · ${tower.unlockCost.toLocaleString()} Runestones`;
		status.textContent = towerUnlocked
			? "Permanently unlocked. Place and upgrade it with Siegestone during a run."
			: balance < tower.unlockCost
				? "Earn more Runestones to permanently unlock this tower."
				: `Unlock available for ${tower.unlockCost.toLocaleString()} Runestones.`;
	}
}

document.querySelector("#shop-button").addEventListener("click", () => {
	renderShop();
	shopMenu.hidden = false;
	buyTowerLeftButton.focus({ preventScroll: true });
});
document.querySelector("#close-shop-button").addEventListener("click", () => {
	shopMenu.hidden = true;
	document.querySelector("#shop-button").focus({ preventScroll: true });
});
buyTowerLeftButton.addEventListener("click", () => {
	if (isTowerLeftUnlocked() || !spendRunestone(TOWER_LEFT_UNLOCK_COST)) return;
	unlockTowerLeft();
	shopStatus.textContent = "The One Above All permanently unlocked! It is now available from buildable tiles.";
	renderShop();
});
buyForsakenRuinsButton.addEventListener("click", () => {
	if (isForsakenRuinsUnlocked() || !spendRunestone(FORSAKEN_RUINS_UNLOCK_COST)) return;
	unlockForsakenRuins();
	renderShop();
});
shopMenu.addEventListener("click", (event) => {
	if (event.target === shopMenu) {
		shopMenu.hidden = true;
		document.querySelector("#shop-button").focus({ preventScroll: true });
	}
});
const creditsMenu = document.querySelector("#credits-menu");
document.querySelector("#credits-button").addEventListener("click", () => {
	creditsMenu.hidden = false;
	document.querySelector("#close-credits-button").focus({ preventScroll: true });
});
document.querySelector("#close-credits-button").addEventListener("click", () => {
	creditsMenu.hidden = true;
	document.querySelector("#credits-button").focus({ preventScroll: true });
});
creditsMenu.addEventListener("click", (event) => {
	if (event.target === creditsMenu) {
		creditsMenu.hidden = true;
		document.querySelector("#credits-button").focus({ preventScroll: true });
	}
});
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape" && !shopMenu.hidden) {
		shopMenu.hidden = true;
		document.querySelector("#shop-button").focus({ preventScroll: true });
	}
	if (event.key === "Escape" && !creditsMenu.hidden) {
		creditsMenu.hidden = true;
		document.querySelector("#credits-button").focus({ preventScroll: true });
	}
});
let selectedModeIndex = GAME_MODES.findIndex((mode) => mode.name === "Velvet Trials");
function renderGameMode() {
	const mode = GAME_MODES[selectedModeIndex];
	const details = document.querySelector("#mode-details");
	const rating = document.querySelector("#velvet-rating");
	const startButton = document.querySelector("#start-velvet-trial");
	const difficulty = mode.difficulty;
	document.querySelector("#mode-menu").dataset.theme = mode.theme;
	document.querySelector("#mode-menu-title").textContent = mode.name;
	document.querySelector("#mode-description").textContent = mode.description;
	const mapPreview = document.querySelector("#mode-map-preview");
	mapPreview.setAttribute("aria-label", `${mode.name} map preview, 25 columns by 12 rows`);
	mapPreview.style.gridTemplateColumns = `repeat(${mode.map.rows[0].length}, minmax(0, 1fr))`;
	applyMapPalette(mapPreview, mode.map.colors);
	mapPreview.replaceChildren(...mode.map.rows.flatMap((row, rowIndex) => row.map((tile) => {
		const cell = document.createElement("span");
		cell.className = "map-preview-tile";
		cell.dataset.tileType = String(tile);
		if (mode.theme === "endless") {
			const depth = rowIndex / (mode.map.rows.length - 1);
			cell.style.setProperty("--descent-depth", String(depth));
			cell.style.setProperty("--descent-shadow", `${Math.round(depth * 68)}%`);
		}
		return cell;
	})));
	mapPreview.dataset.theme = mode.theme;
	rating.hidden = false;
	rating.setAttribute("aria-label", `Difficulty rating: ${difficulty} out of 10 stars`);
	rating.querySelector(".mode-rating-stars").textContent =
		`${"★".repeat(difficulty)}${"☆".repeat(10 - difficulty)}`;
	rating.querySelector(".mode-rating-value").textContent = `${difficulty}/10`;
	details.replaceChildren(...(mode.details ?? []).map((detail) => {
		const item = document.createElement("li");
		item.textContent = detail;
		return item;
	}));
	details.hidden = !mode.details;
	startButton.disabled = false;
	startButton.textContent = "Play";
	startButton.setAttribute("aria-label", `Play ${mode.name}`);
	document.querySelector("#previous-mode").disabled = false;
	document.querySelector("#next-mode").disabled = false;
}

function moveGameMode(offset) {
	selectedModeIndex = (selectedModeIndex + offset + GAME_MODES.length) % GAME_MODES.length;
	renderGameMode();
}

renderGameMode();
document.querySelector("#previous-mode").addEventListener("click", () => moveGameMode(-1));
document.querySelector("#next-mode").addEventListener("click", () => moveGameMode(1));
document.querySelector("#gamemodes-button").addEventListener("click", () => {
	renderGameMode();
	document.querySelector("#mode-menu").hidden = false;
	document.querySelector("#start-velvet-trial").focus({ preventScroll: true });
});
document.querySelector("#back-to-menu").addEventListener("click", () => {
	document.querySelector("#mode-menu").hidden = true;
	document.querySelector("#gamemodes-button").focus({ preventScroll: true });
});
document.querySelector("#start-velvet-trial").addEventListener("click", () => {
	const mode = GAME_MODES[selectedModeIndex];
	startGame(mode.theme === "velvet" ? "velvet-trial" : "game-mode", mode.map, mode);
});
