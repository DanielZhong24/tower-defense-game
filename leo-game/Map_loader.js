const TILE_TYPES = new Set([0, 1, 2, 3, 4, 5]);

const COLOR_KEYS = {
  grass: "grass_color",
  road: "road_color",
  buildable: "tile_color",
  start: "start_color",
  end: "end_color",
};

function readNumber(source, key) {
  const match = source.match(new RegExp(`^\\s*${key}\\s*=\\s*(\\d+)\\s*$`, "m"));
  if (!match) {
    throw new Error(`Map configuration is missing a valid "${key}" value.`);
  }

  return Number(match[1]);
}

function readColor(source, key) {
  const match = source.match(
    new RegExp(`^\\s*${key}\\s*=\\s*(#(?:[\\da-fA-F]{3,4}|[\\da-fA-F]{6}|[\\da-fA-F]{8}))\\s*$`, "m"),
  );
  if (!match) {
    throw new Error(`Map configuration is missing a valid "${key}" color.`);
  }

  return match[1];
}

function readMapRows(source) {
  const mapStart = source.match(/^\s*map_detail\s*=\s*\{/m);
  if (!mapStart) {
    throw new Error('Map configuration is missing the "map_detail" grid.');
  }

  const openingBrace = source.indexOf("{", mapStart.index);
  let depth = 0;
  let closingBrace = -1;

  for (let index = openingBrace; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") depth -= 1;
    if (depth === 0) {
      closingBrace = index;
      break;
    }
  }

  if (closingBrace === -1) {
    throw new Error('Map configuration has an unterminated "map_detail" grid.');
  }

  const gridSource = source.slice(openingBrace + 1, closingBrace);
  const rows = [...gridSource.matchAll(/\{([^{}]*)\}/g)].map(([, row]) =>
    row.split(",").map((value) => value.trim()).filter(Boolean).map(Number),
  );

  if (rows.length === 0 || rows[0].length === 0) {
    throw new Error('Map configuration contains an empty "map_detail" grid.');
  }

  const columnCount = rows[0].length;
  if (rows.some((row) => row.length !== columnCount)) {
    throw new Error("Every map row must have the same number of tiles.");
  }

  if (rows.some((row) => row.some((tile) => !Number.isInteger(tile) || !TILE_TYPES.has(tile)))) {
    throw new Error("Map tiles must use the supported values 0, 1, 2, 3, 4, or 5.");
  }

  return rows;
}

export function parseMapConfiguration(configurationText) {
  if (typeof configurationText !== "string") {
    throw new TypeError("Map configuration must be provided as text.");
  }

  const source = configurationText.replace(/\/\/.*$/gm, "");
  const rows = readMapRows(source);
  const startTiles = [];
  const endTiles = [];

  rows.forEach((row, rowIndex) => {
    row.forEach((tile, columnIndex) => {
      if (tile === 3) startTiles.push({ row: rowIndex, column: columnIndex });
      if (tile === 4) endTiles.push({ row: rowIndex, column: columnIndex });
    });
  });

  if (startTiles.length !== 1 || endTiles.length !== 1) {
    throw new Error("The map must contain exactly one starting tile (3) and one ending tile (4).");
  }

  const colors = Object.fromEntries(
    Object.entries(COLOR_KEYS).map(([name, key]) => [name, readColor(source, key)]),
  );

  const width = readNumber(source, "Width");
  const height = readNumber(source, "Height");
  const tileSize = readNumber(source, "tile_size");
  if (width === 0 || height === 0 || tileSize === 0) {
    throw new Error("Map width, height, and tile size must be greater than zero.");
  }

  return {
    width,
    height,
    tileSize,
    rows,
    colors,
    start: startTiles[0],
    end: endTiles[0],
  };
}

export async function loadMapConfiguration(url = "./map.configuration") {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load map configuration (${response.status} ${response.statusText}).`);
  }

  return parseMapConfiguration(await response.text());
}

export function renderMap(canvas, map, { theme = "configuration", occupiedBuildSites = [] } = {}) {
  if (!canvas || typeof canvas.getContext !== "function" || typeof canvas.setAttribute !== "function") {
    throw new TypeError("Map rendering requires an HTMLCanvasElement.");
  }
  if (theme !== "configuration" && theme !== "futuristic") {
    throw new Error(`Unknown map rendering theme "${theme}".`);
  }

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not create a 2D canvas context for the map.");
  }

  const rowCount = map.rows.length;
  const columnCount = map.rows[0]?.length ?? 0;
  if (rowCount === 0 || columnCount === 0 || map.rows.some((row) => row.length !== columnCount)) {
    throw new Error("Cannot render a map with an empty or uneven tile grid.");
  }

  canvas.width = map.width;
  canvas.height = map.height;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Tower defense map");

  const tileWidth = map.width / columnCount;
  const tileHeight = map.height / rowCount;
  const occupiedSites = new Set(
    occupiedBuildSites.map(({ row, column }) => `${row},${column}`),
  );
  const tileColors = theme === "futuristic"
    ? {
        0: "#17352b",
        1: "#123d50",
        2: "#1a303a",
        3: "#451b36",
        4: "#291d4d",
        5: "#263c4b",
      }
    : {
        0: map.colors.grass,
        1: map.colors.road,
        2: map.colors.buildable,
        3: map.colors.start,
        4: map.colors.end,
        5: map.colors.border ?? "#164858",
      };

  map.rows.forEach((row, rowIndex) => {
    row.forEach((tile, columnIndex) => {
      const x = columnIndex * tileWidth;
      const y = rowIndex * tileHeight;
      context.fillStyle = tileColors[tile];
      context.fillRect(x, y, tileWidth, tileHeight);
      if (theme === "futuristic") {
        context.strokeStyle = "rgba(64, 190, 218, 0.2)";
        context.lineWidth = 2;
        context.strokeRect(x + 1, y + 1, tileWidth - 2, tileHeight - 2);

        if (tile === 0) {
          context.strokeStyle = "rgba(111, 201, 140, 0.14)";
          context.lineWidth = 2;
          for (let stripe = 1; stripe < 4; stripe += 1) {
            const stripeY = y + tileHeight * stripe / 4;
            context.beginPath();
            context.moveTo(x + tileWidth * 0.08, stripeY);
            context.lineTo(x + tileWidth * 0.92, stripeY);
            context.stroke();
          }
          context.fillStyle = "rgba(140, 225, 160, 0.55)";
          context.fillRect(x + tileWidth * 0.2, y + tileHeight * 0.22, 5, 5);
          context.fillRect(x + tileWidth * 0.72, y + tileHeight * 0.68, 4, 4);
          context.fillStyle = "rgba(14, 26, 24, 0.35)";
          context.fillRect(x + tileWidth * 0.38, y + tileHeight * 0.58, tileWidth * 0.24, tileHeight * 0.08);
        } else if (tile === 1) {
          context.fillStyle = "rgba(32, 192, 229, 0.12)";
          context.fillRect(x + tileWidth * 0.08, y + tileHeight * 0.08, tileWidth * 0.84, tileHeight * 0.84);
          context.strokeStyle = "#43d9f2";
          context.lineWidth = 3;
          context.strokeRect(x + tileWidth * 0.12, y + tileHeight * 0.12, tileWidth * 0.76, tileHeight * 0.76);
          context.fillStyle = "rgba(136, 244, 255, 0.8)";
          context.fillRect(x + tileWidth * 0.22, y + tileHeight * 0.46, tileWidth * 0.16, 5);
          context.fillRect(x + tileWidth * 0.62, y + tileHeight * 0.46, tileWidth * 0.16, 5);
        } else if (tile === 2 && !occupiedSites.has(`${rowIndex},${columnIndex}`)) {
          const centerX = x + tileWidth / 2;
          const centerY = y + tileHeight / 2;
          const radius = Math.min(tileWidth, tileHeight) * 0.3;
          context.beginPath();
          for (let point = 0; point < 6; point += 1) {
            const angle = (Math.PI / 3) * point - Math.PI / 6;
            const pointX = centerX + Math.cos(angle) * radius;
            const pointY = centerY + Math.sin(angle) * radius;
            if (point === 0) context.moveTo(pointX, pointY);
            else context.lineTo(pointX, pointY);
          }
          context.closePath();
          context.strokeStyle = "#2ca4bb";
          context.lineWidth = 3;
          context.stroke();
          context.fillStyle = "#61e9f4";
          context.fillRect(centerX - 4, centerY - 4, 8, 8);
          context.fillStyle = "rgba(97, 233, 244, 0.55)";
          context.fillRect(x + tileWidth * 0.12, y + tileHeight * 0.12, 7, 7);
          context.fillRect(x + tileWidth * 0.82, y + tileHeight * 0.82, 7, 7);
        } else if (tile === 3 || tile === 4) {
          const centerX = x + tileWidth / 2;
          const centerY = y + tileHeight / 2;
          context.beginPath();
          context.arc(centerX, centerY, Math.min(tileWidth, tileHeight) * 0.3, 0, Math.PI * 2);
          context.strokeStyle = tile === 3 ? "#ff548e" : "#c176ff";
          context.lineWidth = 5;
          context.stroke();
          context.beginPath();
          context.arc(centerX, centerY, Math.min(tileWidth, tileHeight) * 0.18, 0, Math.PI * 2);
          context.fillStyle = tile === 3 ? "#ff548e" : "#c176ff";
          context.fill();
        } else if (tile === 5) {
          context.strokeStyle = "rgba(116, 190, 214, 0.8)";
          context.lineWidth = 5;
          context.strokeRect(x + tileWidth * 0.08, y + tileHeight * 0.08, tileWidth * 0.84, tileHeight * 0.84);
          context.fillStyle = "rgba(134, 181, 198, 0.22)";
          context.fillRect(x + tileWidth * 0.14, y + tileHeight * 0.14, tileWidth * 0.72, tileHeight * 0.72);
          context.fillStyle = "#8eb7c6";
          const boltSize = Math.max(3, Math.min(tileWidth, tileHeight) * 0.045);
          context.fillRect(x + tileWidth * 0.15, y + tileHeight * 0.15, boltSize, boltSize);
          context.fillRect(x + tileWidth * 0.85 - boltSize, y + tileHeight * 0.15, boltSize, boltSize);
          context.fillRect(x + tileWidth * 0.15, y + tileHeight * 0.85 - boltSize, boltSize, boltSize);
          context.fillRect(x + tileWidth * 0.85 - boltSize, y + tileHeight * 0.85 - boltSize, boltSize, boltSize);
        }
      } else {
        context.strokeStyle = "rgba(0, 0, 0, 0.18)";
        context.lineWidth = 1;
      }
      context.strokeRect(x, y, tileWidth, tileHeight);
    });
  });
}

export async function loadAndRenderMap(canvas, url = "./map.configuration") {
  const map = await loadMapConfiguration(url);
  renderMap(canvas, map);
  return map;
}