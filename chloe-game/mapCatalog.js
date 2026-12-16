const TILE_SIZE = 120;
const COLORS = {
  grass: "#416d45",
  road: "#c6a575",
  buildable: "#b8c395",
  start: "#6f455f",
  end: "#576d5d",
};
const ORTHOGONAL_OFFSETS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const MAP_DEFINITIONS = [
  {
    id: "meadow-run",
    name: "Meadow Run",
    crowns: 1,
    description: "A straight, open road. A gentle first defense.",
    colors: {
      grass: "#688b4e",
      road: "#cbb378",
      buildable: "#b9c68d",
      start: "#845878",
      end: "#516e49",
      accent: "#d3b86e",
    },
    columns: 7,
    rows: 5,
    waypoints: [[2, 0], [2, 6]],
  },
  {
    id: "pine-trail",
    name: "Pine Trail",
    crowns: 1,
    description: "A zigzagging trail that winds between the pines.",
    colors: {
      grass: "#345a3f",
      road: "#896b4c",
      buildable: "#8eaa78",
      start: "#5c483f",
      end: "#526b55",
      accent: "#8eac7a",
    },
    columns: 8,
    rows: 6,
    waypoints: [[5, 0], [5, 2], [2, 2], [2, 5], [4, 5], [4, 7]],
  },
  {
    id: "riverbend",
    name: "Riverbend",
    crowns: 2,
    description: "An upstream switchback climbs from the riverbank.",
    colors: {
      grass: "#42736e",
      road: "#5f9da8",
      buildable: "#a0c4b8",
      start: "#405d78",
      end: "#386e83",
      accent: "#75c1ce",
    },
    columns: 9,
    rows: 7,
    waypoints: [[0, 0], [0, 2], [4, 2], [4, 6], [1, 6], [1, 8]],
  },
  {
    id: "old-wall",
    name: "Old Wall",
    crowns: 2,
    description: "A broad switchback with fewer safe building pockets.",
    colors: {
      grass: "#606b68",
      road: "#a4a9a4",
      buildable: "#bcc0b8",
      start: "#4d5354",
      end: "#79817e",
      accent: "#b3b8b2",
    },
    columns: 10,
    rows: 7,
    waypoints: [[3, 0], [3, 2], [1, 2], [1, 7], [5, 7], [5, 4], [6, 4]],
  },
  {
    id: "ruined-causeway",
    name: "Ruined Causeway",
    crowns: 3,
    description: "A stepped causeway climbs through the old stone ruins.",
    colors: {
      grass: "#70785b",
      road: "#b28b62",
      buildable: "#adae91",
      start: "#704c47",
      end: "#65735a",
      accent: "#c9a46c",
    },
    columns: 10,
    rows: 8,
    waypoints: [[7, 0], [7, 2], [4, 2], [4, 6], [1, 6], [1, 9]],
  },
  {
    id: "moonlit-hollow",
    name: "Moonlit Hollow",
    crowns: 3,
    description: "A long, narrow route doubles back through the hollow.",
    colors: {
      grass: "#3e456f",
      road: "#9693c0",
      buildable: "#9c9abd",
      start: "#65527f",
      end: "#626c9b",
      accent: "#c0b9ee",
    },
    columns: 11,
    rows: 8,
    waypoints: [[7, 0], [7, 2], [4, 2], [4, 5], [7, 5], [7, 8], [2, 8], [2, 10]],
  },
  {
    id: "kings-pass",
    name: "King's Pass",
    crowns: 4,
    description: "A descending switchback cuts across the mountain pass.",
    colors: {
      grass: "#668391",
      road: "#c2ccd1",
      buildable: "#b0c2b9",
      start: "#5b6d84",
      end: "#587a86",
      accent: "#b2dae8",
    },
    columns: 12,
    rows: 9,
    waypoints: [[7, 0], [7, 3], [2, 3], [2, 6], [5, 6], [5, 9], [8, 9], [8, 11]],
  },
  {
    id: "cursed-crossing",
    name: "Cursed Crossing",
    crowns: 4,
    description: "A stepped crossing cuts diagonally across three lanes.",
    colors: {
      grass: "#45444f",
      road: "#8b6989",
      buildable: "#8b9690",
      start: "#593954",
      end: "#53685a",
      accent: "#b97ab0",
    },
    columns: 14,
    rows: 11,
    waypoints: [[1, 0], [1, 3], [4, 3], [4, 7], [8, 7], [8, 11], [5, 11], [5, 13]],
  },
  {
    id: "blackthorn-maze",
    name: "Blackthorn Maze",
    crowns: 5,
    description: "A tight, multi-turn maze with scarce clearings.",
    colors: {
      grass: "#314638",
      road: "#8a7563",
      buildable: "#7a8a6c",
      start: "#563746",
      end: "#495e49",
      accent: "#9b6b7b",
    },
    columns: 14,
    rows: 10,
    waypoints: [[8, 0], [8, 2], [5, 2], [5, 5], [1, 5], [1, 9], [4, 9], [4, 12], [7, 12], [7, 13]],
  },
  {
    id: "dragons-teeth",
    name: "Dragon's Teeth",
    crowns: 5,
    description: "A twisting dragon-shaped route snakes across the kingdom.",
    colors: {
      grass: "#4c4540",
      road: "#cf744b",
      buildable: "#887b6a",
      start: "#743a35",
      end: "#c17a43",
      accent: "#e59a54",
    },
    columns: 15,
    rows: 11,
    waypoints: [[1, 0], [1, 4], [3, 4], [3, 1], [6, 1], [6, 7], [2, 7], [2, 11], [8, 11], [8, 14]],
  },
];

function createConfiguration(definition) {
  const rows = Array.from(
    { length: definition.rows },
    () => Array(definition.columns).fill(0),
  );
  const route = [];

  for (let index = 0; index < definition.waypoints.length - 1; index += 1) {
    const [startRow, startColumn] = definition.waypoints[index];
    const [endRow, endColumn] = definition.waypoints[index + 1];
    if (startRow !== endRow && startColumn !== endColumn) {
      throw new Error(`Map "${definition.id}" has a diagonal route segment.`);
    }

    const rowStep = Math.sign(endRow - startRow);
    const columnStep = Math.sign(endColumn - startColumn);
    const length = Math.abs(endRow - startRow) + Math.abs(endColumn - startColumn);
    for (let step = index === 0 ? 0 : 1; step <= length; step += 1) {
      const point = [startRow + rowStep * step, startColumn + columnStep * step];
      if (
        point[0] < 0 ||
        point[0] >= definition.rows ||
        point[1] < 0 ||
        point[1] >= definition.columns
      ) {
        throw new Error(`Map "${definition.id}" has a route outside its grid.`);
      }
      route.push(point);
    }
  }

  const routeIndexes = new Map(
    route.map(([row, column], index) => [`${row},${column}`, index]),
  );
  rows.forEach((tiles, row) => {
    tiles.forEach((_, column) => {
      if (routeIndexes.has(`${row},${column}`)) return;
      const isBesideRoad = ORTHOGONAL_OFFSETS.some(
        ([rowOffset, columnOffset]) =>
          routeIndexes.has(`${row + rowOffset},${column + columnOffset}`),
      );
      tiles[column] = isBesideRoad ? 2 : 0;
    });
  });
  route.forEach(([row, column], index) => {
    for (const [rowOffset, columnOffset] of ORTHOGONAL_OFFSETS) {
      const neighborIndex = routeIndexes.get(`${row + rowOffset},${column + columnOffset}`);
      if (neighborIndex !== undefined && Math.abs(neighborIndex - index) !== 1) {
        throw new Error(`Map "${definition.id}" route crosses itself.`);
      }
    }
    rows[row][column] = 1;
  });

  const [startRow, startColumn] = route[0];
  const [endRow, endColumn] = route.at(-1);
  rows[startRow][startColumn] = 3;
  rows[endRow][endColumn] = 4;

  return {
    width: definition.columns * TILE_SIZE,
    height: definition.rows * TILE_SIZE,
    tileSize: TILE_SIZE,
    rows,
    colors: { ...definition.colors },
    crowns: definition.crowns,
    difficulty: definition.crowns,
  };
}

export function createMapCatalog(originalConfiguration) {
  const legacyConfiguration = {
    ...originalConfiguration,
    colors: { ...COLORS },
    crowns: 1,
    difficulty: 1,
  };
  const legacyMap = {
    id: "legacy-road",
    name: "Original Road",
    crowns: 1,
    description: "Your saved game on the original battlefield.",
    configuration: legacyConfiguration,
    legacy: true,
  };

  return [
    legacyMap,
    ...MAP_DEFINITIONS.map((definition) => ({
      ...definition,
      configuration: createConfiguration(definition),
      legacy: false,
    })),
  ];
}
