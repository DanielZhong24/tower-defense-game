const MAP_WIDTH = 1728;
const MAP_HEIGHT = 972;
const TILE_SIZE = 108;
const ROW_COUNT = MAP_HEIGHT / TILE_SIZE;
const COLUMN_COUNT = MAP_WIDTH / TILE_SIZE;
const WAVES_BY_DIFFICULTY = {
	1: 25,
	2: 25,
	3: 30,
	4: 30,
	5: 35,
};

const MAP_DEFINITIONS = [
	{ name: "Goldenbrook Falls", difficulty: 1 },
	{ name: "Moonveil Cavern", difficulty: 1 },
	{ name: "Stormwatch Isle", difficulty: 2 },
	{ name: "The Grand Archive", difficulty: 2 },
	{ name: "Virtuosic Gallery", difficulty: 2 },
	{ name: "Sands of Eternity", difficulty: 3 },
	{ name: "Sakura Springs", difficulty: 3 },
	{ name: "Sunset Circuit", difficulty: 4 },
	{ name: "Verdant Heights", difficulty: 4 },
	{ name: "Mossveil", difficulty: 4 },
	{ name: "Emberfall", difficulty: 5 },
	{ name: "Celestia Gardens", difficulty: 5 },
];

const MAP_PALETTES = {
	"citadel-road": { grass_color: "#286653", road_color: "#687a8b", tile_color: "#315c70", start_color: "#b9783e", end_color: "#477f9c" },
	"goldenbrook-falls": { grass_color: "#547d43", road_color: "#b98454", tile_color: "#c5a873", start_color: "#e89f45", end_color: "#55b9cf" },
	"moonveil-cavern": { grass_color: "#253b67", road_color: "#66619a", tile_color: "#484273", start_color: "#9b71d3", end_color: "#55c8df" },
	"stormwatch-isle": { grass_color: "#28706f", road_color: "#d0b77a", tile_color: "#40899a", start_color: "#e58b50", end_color: "#72d3df" },
	"the-grand-archive": { grass_color: "#5c4937", road_color: "#c9ad7b", tile_color: "#88714f", start_color: "#b86b3f", end_color: "#a9c5bb" },
	"virtuosic-gallery": { grass_color: "#4b326d", road_color: "#c4a26a", tile_color: "#76538e", start_color: "#e5bd65", end_color: "#67c8c0" },
	"sands-of-eternity": { grass_color: "#887040", road_color: "#ddc383", tile_color: "#b4945d", start_color: "#e98745", end_color: "#63bdbb" },
	"sakura-springs": { grass_color: "#64826a", road_color: "#d28c9a", tile_color: "#a17b82", start_color: "#edaa78", end_color: "#75c9bd" },
	"sunset-circuit": { grass_color: "#345f79", road_color: "#db65af", tile_color: "#5e4d91", start_color: "#f38448", end_color: "#48d7df" },
	"verdant-heights": { grass_color: "#537947", road_color: "#d2925e", tile_color: "#79894b", start_color: "#df5545", end_color: "#7bc6c9" },
	"mossveil": { grass_color: "#526444", road_color: "#8b8060", tile_color: "#68734d", start_color: "#b77649", end_color: "#77958a" },
	"emberfall": { grass_color: "#34252d", road_color: "#ad493a", tile_color: "#56303a", start_color: "#f07934", end_color: "#c05a76" },
	"celestia-gardens": { grass_color: "#699c8b", road_color: "#d18ca9", tile_color: "#8294bf", start_color: "#edb457", end_color: "#78d4d0" },
};

function createRandomRoute(seedText) {
	let seed = 2166136261;
	for (const character of seedText) {
		seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
	}
	const random = () => {
		seed += 0x6d2b79f5;
		let value = seed;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};

	const start = [1, 1];
	const destination = [ROW_COUNT - 4, COLUMN_COUNT - 3];
	const keyOf = ([row, column]) => `${row},${column}`;
	const parentByCell = new Map([[keyOf(start), null]]);
	const stack = [start];
	const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

	while (stack.length) {
		const [row, column] = stack[stack.length - 1];
		const neighbors = directions
			.map(([rowStep, columnStep]) => [row + rowStep * 2, column + columnStep * 2])
			.filter(([nextRow, nextColumn]) =>
				nextRow >= 1 && nextRow < ROW_COUNT - 1 &&
				nextColumn >= 1 && nextColumn < COLUMN_COUNT - 1 &&
				!(nextRow === destination[0] && nextColumn === destination[1] && row > destination[0]) &&
				!parentByCell.has(`${nextRow},${nextColumn}`),
			);
		if (!neighbors.length) {
			stack.pop();
			continue;
		}

		const [nextRow, nextColumn] = neighbors[Math.floor(random() * neighbors.length)];
		parentByCell.set(`${nextRow},${nextColumn}`, [row, column]);
		stack.push([nextRow, nextColumn]);
	}

	const route = [];
	let cursor = destination;
	while (cursor) {
		route.unshift(cursor);
		cursor = parentByCell.get(keyOf(cursor));
	}
	const expandedRoute = [[0, 1], start];
	for (const [row, column] of route.slice(1)) {
		const previous = expandedRoute[expandedRoute.length - 1];
		if (previous[0] !== row || previous[1] !== column) {
			expandedRoute.push([(previous[0] + row) / 2, (previous[1] + column) / 2], [row, column]);
		}
	}
	expandedRoute.push([destination[0] + 1, destination[1]], [destination[0] + 1, destination[1] + 1], [destination[0] + 1, destination[1] + 2]);
	return expandedRoute;
}

function createCrossroad(path, rows) {
	const keyOf = ([row, column]) => `${row},${column}`;
	const roadKeys = new Set();
	rows.forEach((row, rowIndex) => row.forEach((tile, columnIndex) => {
		if (tile === 1) roadKeys.add(`${rowIndex},${columnIndex}`);
	}));
	const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
	const roadNeighbors = (cell) => directions
		.map(([rowStep, columnStep]) => [cell[0] + rowStep, cell[1] + columnStep])
		.filter((neighbor) => roadKeys.has(keyOf(neighbor)));
	const interiorNeighbors = (cell) => directions
		.map(([rowStep, columnStep]) => [cell[0] + rowStep, cell[1] + columnStep])
		.filter(([row, column]) =>
			row > 0 && row < rows.length - 1 &&
			column > 0 && column < rows[0].length - 1,
		);

	for (let startIndex = 1; startIndex < path.length - 5; startIndex += 1) {
		for (let endIndex = startIndex + 5; endIndex < path.length - 1; endIndex += 1) {
			const start = path[startIndex];
			const end = path[endIndex];
			const safeCorridorCell = (cell) => {
				if (roadKeys.has(keyOf(cell))) return false;
				return roadNeighbors(cell).every((neighbor) =>
					keyOf(neighbor) === keyOf(start) || keyOf(neighbor) === keyOf(end),
				);
			};
			const starts = interiorNeighbors(start).filter((cell) =>
				safeCorridorCell(cell) &&
				roadNeighbors(cell).some((neighbor) => keyOf(neighbor) === keyOf(start)),
			);
			const ends = new Set(interiorNeighbors(end)
				.filter((cell) =>
					safeCorridorCell(cell) &&
					roadNeighbors(cell).some((neighbor) => keyOf(neighbor) === keyOf(end)),
				)
				.map(keyOf));

			for (const firstCell of starts) {
				const queue = [firstCell];
				const parentByCell = new Map([[keyOf(firstCell), null]]);
				let foundEnd;
				for (let index = 0; index < queue.length && !foundEnd; index += 1) {
					const current = queue[index];
					for (const neighbor of interiorNeighbors(current)) {
						const key = keyOf(neighbor);
						if (parentByCell.has(key) || !safeCorridorCell(neighbor)) continue;
						parentByCell.set(key, current);
						if (ends.has(key)) {
							foundEnd = neighbor;
							break;
						}
						queue.push(neighbor);
					}
				}

				if (!foundEnd) continue;
				const branch = [];
				let cursor = foundEnd;
				while (cursor) {
					branch.unshift(cursor);
					cursor = parentByCell.get(keyOf(cursor));
				}
				if (branch.length < 3) continue;
				const cleanAttachments = branch.every((cell, index) => {
					const attachedRoads = roadNeighbors(cell).map(keyOf);
					const expectedRoad = index === 0
						? keyOf(start)
						: index === branch.length - 1
							? keyOf(end)
							: null;
					return expectedRoad ? attachedRoads.length === 1 && attachedRoads[0] === expectedRoad : attachedRoads.length === 0;
				});
				if (!cleanAttachments) continue;
				const branchKeys = new Set(branch.map(keyOf));
				const cleanBranch = branch.every((cell, index) =>
					interiorNeighbors(cell).filter((neighbor) => branchKeys.has(keyOf(neighbor))).length ===
					(index === 0 || index === branch.length - 1 ? 1 : 2),
				);
				if (!cleanBranch) continue;
				return branch;
			}
		}
	}
	return [];
}

function addBoundaryPortal(rows, side, tileType, preferredPosition) {
	const rowCount = rows.length;
	const columnCount = rows[0].length;
	const boundaryCells = {
		top: Array.from({ length: columnCount - 2 }, (_, index) => [0, index + 1]),
		left: Array.from({ length: rowCount - 2 }, (_, index) => [index + 1, 0]),
		bottom: Array.from({ length: columnCount - 2 }, (_, index) => [rowCount - 1, index + 1]),
		right: Array.from({ length: rowCount - 2 }, (_, index) => [index + 1, columnCount - 1]),
	};
	if (preferredPosition !== undefined) {
		const positionIndex = side === "left" || side === "right" ? 0 : 1;
		boundaryCells[side].sort((first, second) =>
			Math.abs(first[positionIndex] - preferredPosition) -
			Math.abs(second[positionIndex] - preferredPosition),
		);
	}
	const innerStepBySide = {
		top: [1, 0],
		left: [0, 1],
		bottom: [-1, 0],
		right: [0, -1],
	};
	const innerStep = innerStepBySide[side];
	const positionIndex = side === "left" || side === "right" ? 0 : 1;
	const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

	for (const [boundaryRow, boundaryColumn] of boundaryCells[side]) {
		if ([3, 4].includes(rows[boundaryRow][boundaryColumn])) continue;
		const position = positionIndex === 0 ? boundaryRow : boundaryColumn;
		const tooCloseToAnotherPortal = boundaryCells[side].some(([row, column]) =>
			[3, 4].includes(rows[row][column]) &&
			Math.abs((positionIndex === 0 ? row : column) - position) < 2,
		);
		if (tooCloseToAnotherPortal) continue;
		const inner = [boundaryRow + innerStep[0], boundaryColumn + innerStep[1]];
		const keyOf = ([row, column]) => `${row},${column}`;
		const parentByCell = new Map([[keyOf(inner), null]]);
		const queue = [inner];
		let roadCell = rows[inner[0]][inner[1]] === 1 ? inner : null;

		for (let index = 0; index < queue.length && !roadCell; index += 1) {
			const [row, column] = queue[index];
			for (const [rowStep, columnStep] of directions) {
				const next = [row + rowStep, column + columnStep];
				const tile = rows[next[0]]?.[next[1]];
				const key = keyOf(next);
				if (parentByCell.has(key) || ![1, 2].includes(tile)) continue;
				parentByCell.set(key, [row, column]);
				if (tile === 1) {
					roadCell = next;
					break;
				}
				queue.push(next);
			}
		}

		if (!roadCell) continue;
		let cursor = roadCell;
		while (cursor) {
			rows[cursor[0]][cursor[1]] = 1;
			cursor = parentByCell.get(keyOf(cursor));
		}
		rows[boundaryRow][boundaryColumn] = tileType;
		return;
	}

	throw new Error(`Unable to connect a map boundary ${tileType === 3 ? "entrance" : "exit"} on the ${side} side.`);
}

function addScenicClearings(rows, mapId) {
	const paths = [];
	for (const [row, cells] of rows.entries()) {
		for (const [column, tile] of cells.entries()) {
			if (tile === 1 || tile === 3 || tile === 4) paths.push([row, column]);
		}
	}
	const restaurantClearing = mapId === "sunset-circuit";
	const regions = restaurantClearing
		? [{ rows: [1, rows.length - 1], columns: [1, rows[0].length - 1] }]
		: [
			{ rows: [1, 4], columns: [1, 8] },
			{ rows: [1, 4], columns: [8, 15] },
			{ rows: [4, 8], columns: [1, 8] },
			{ rows: [4, 8], columns: [8, 15] },
		];
	const clearingHeight = restaurantClearing ? 3 : 2;
	const clearingWidth = restaurantClearing ? 4 : 2;
	const sceneryTiles = [];
	for (const region of regions) {
		const candidates = [];
		const tileCandidates = [];
		for (let row = region.rows[0]; row <= region.rows[1] - clearingHeight; row += 1) {
			for (let column = region.columns[0]; column <= region.columns[1] - clearingWidth; column += 1) {
				const clearing = Array.from({ length: clearingHeight }, (_, rowOffset) =>
					Array.from({ length: clearingWidth }, (_, columnOffset) =>
						[row + rowOffset, column + columnOffset],
					),
				).flat();
				const safeTile = (clearRow, clearColumn) =>
					rows[clearRow][clearColumn] === 2 &&
					paths.every(([pathRow, pathColumn]) =>
						Math.max(Math.abs(clearRow - pathRow), Math.abs(clearColumn - pathColumn)) >= 2,
					);
				for (const [clearRow, clearColumn] of clearing) {
					if (!safeTile(clearRow, clearColumn)) continue;
					let score = 2166136261;
					for (const character of `${mapId}:${clearRow}:${clearColumn}`) {
						score = Math.imul(score ^ character.charCodeAt(0), 16777619);
					}
					tileCandidates.push({ cell: [clearRow, clearColumn], score: score >>> 0 });
				}
				if (clearing.every(([clearRow, clearColumn]) => safeTile(clearRow, clearColumn))) {
					let score = 2166136261;
					for (const character of `${mapId}:${row}:${column}`) {
						score = Math.imul(score ^ character.charCodeAt(0), 16777619);
					}
					candidates.push({ clearing, score: score >>> 0 });
				}
			}
		}
		candidates.sort((first, second) => first.score - second.score);
		tileCandidates.sort((first, second) => first.score - second.score);
		const selected = candidates[0]?.clearing ?? (tileCandidates[0] ? [tileCandidates[0].cell] : []);
		for (const [row, column] of selected) {
			rows[row][column] = 0;
			sceneryTiles.push(row * rows[row].length + column);
		}
		if (restaurantClearing && selected.length) break;
	}
	return sceneryTiles;
}

function createMap(definition) {
	const rows = Array.from({ length: ROW_COUNT }, (_, row) =>
		Array.from({ length: COLUMN_COUNT }, (_, column) =>
			row === 0 || row === ROW_COUNT - 1 || column === 0 || column === COLUMN_COUNT - 1 ? 0 : 2,
		),
	);
	const path = [];

	const route = createRandomRoute(definition.name);
	for (let index = 0; index < route.length - 1; index += 1) {
		const [row, column] = route[index];
		const [nextRow, nextColumn] = route[index + 1];
		const rowStep = Math.sign(nextRow - row);
		const columnStep = Math.sign(nextColumn - column);
		let pathRow = row;
		let pathColumn = column;
		while (pathRow !== nextRow || pathColumn !== nextColumn) {
			pathRow += rowStep;
			pathColumn += columnStep;
			path.push([pathRow, pathColumn]);
		}
	}

	for (const [row, column] of path) rows[row][column] = 1;
	if (definition.difficulty >= 3) {
		const crossroadCount = definition.difficulty === 5 ? 3 : 1;
		for (let index = 0; index < crossroadCount; index += 1) {
			for (const [row, column] of createCrossroad(path, rows)) rows[row][column] = 1;
		}
	}
	const [startRow, startColumn] = route[0];
	const [endRow, endColumn] = route.at(-1);
	rows[startRow][startColumn] = 3;
	rows[endRow][endColumn] = 4;
	if (definition.difficulty >= 4) {
		addBoundaryPortal(rows, "left", 3, Math.floor(ROW_COUNT / 2));
		addBoundaryPortal(rows, "bottom", 4, Math.floor(COLUMN_COUNT / 2));
		if (definition.difficulty === 5) {
			addBoundaryPortal(rows, "bottom", 3, Math.floor(COLUMN_COUNT * 2 / 3));
			addBoundaryPortal(rows, "top", 4, Math.floor(COLUMN_COUNT * 2 / 3));
		}
	}
	const id = definition.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
	const sceneryTiles = addScenicClearings(rows, id);

	return {
		id,
		name: definition.name,
		difficulty: definition.difficulty,
		waveCount: WAVES_BY_DIFFICULTY[definition.difficulty],
		width: MAP_WIDTH,
		height: MAP_HEIGHT,
		tileSize: TILE_SIZE,
		colors: { ...MAP_PALETTES[id] },
		sceneryTiles,
		rows,
	};
}

export function getMapCatalog(citadelRoad) {
	const maps = [
		{
			...citadelRoad,
			id: "citadel-road",
			name: "Citadel Road",
			difficulty: 1,
			waveCount: WAVES_BY_DIFFICULTY[1],
			colors: { ...MAP_PALETTES["citadel-road"] },
		},
		...MAP_DEFINITIONS.map(createMap),
	];
	return Array.from({ length: 5 }, (_, index) => {
		const difficulty = index + 1;
		return {
			difficulty,
			waveCount: WAVES_BY_DIFFICULTY[difficulty],
			maps: maps.filter((map) => map.difficulty === difficulty),
		};
	});
}
