
const TILE_TYPES = {
  0: "grass",
  1: "road",
  2: "buildable",
  3: "start",
  4: "end",
};

function parseInteger(value, name) {
  if (!/^\d+$/.test(value)) {
    throw new Error(`Map configuration has an invalid ${name}.`);
  }

  const parsedValue = Number(value);
  if (!Number.isSafeInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`Map configuration has an invalid ${name}.`);
  }

  return parsedValue;
}

export function parseMapConfiguration(source) {
  const content = source
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, ""))
    .join("\n");
  const mapStart = content.match(/map_detail\s*=\s*\{/);
  if (!mapStart) {
    throw new Error("Map configuration is missing map_detail.");
  }

  let depth = 1;
  let mapEnd = mapStart.index + mapStart[0].length;
  while (depth > 0 && mapEnd < content.length) {
    if (content[mapEnd] === "{") depth += 1;
    if (content[mapEnd] === "}") depth -= 1;
    mapEnd += 1;
  }
  if (depth !== 0) {
    throw new Error("Map configuration has an incomplete map_detail block.");
  }
  const mapContent = content.slice(mapStart.index + mapStart[0].length, mapEnd - 1);

  const settings = {};
  for (const line of content.slice(0, mapStart.index).split(/\r?\n/)) {
    const setting = line.match(/^\s*([a-z_]+)\s*=\s*(.*?)\s*$/i);
    if (setting) {
      settings[setting[1]] = setting[2];
    }
  }

  const rowMatches = [...mapContent.matchAll(/\{([^{}]*)\}/g)];
  const remainingMapContent = mapContent.replace(/\{[^{}]*\}/g, "").replace(/[\s,]/g, "");
  if (remainingMapContent) {
    throw new Error("Map configuration contains invalid map_detail syntax.");
  }

  const rows = rowMatches.map((match) => {
    const values = match[1].split(",").map((value) => value.trim());
    if (values.length === 0 || values.some((value) => !/^\d+$/.test(value))) {
      throw new Error("Map configuration contains an invalid map row.");
    }
    return values.map(Number);
  });

  if (rows.length === 0) {
    throw new Error("Map configuration does not contain any rows.");
  }

  const columns = rows[0].length;
  if (columns === 0 || rows.some((row) => row.length !== columns)) {
    throw new Error("Map configuration rows must all have the same number of tiles.");
  }

  for (const row of rows) {
    for (const tile of row) {
      if (!(tile in TILE_TYPES)) {
        throw new Error(`Map configuration contains an unknown tile type: ${tile}.`);
      }
    }
  }

  const width = parseInteger(settings.Width ?? "", "Width");
  const height = parseInteger(settings.Height ?? "", "Height");
  const tileSize = parseInteger(settings.tile_size ?? "", "tile_size");
  if (width !== columns * tileSize || height !== rows.length * tileSize) {
    throw new Error("Map dimensions must match the grid and tile_size.");
  }

  const colors = {
    grass: settings.grass_color,
    road: settings.road_color,
    buildable: settings.tile_color,
    start: settings.start_color,
    end: settings.end_color,
  };
  for (const [type, color] of Object.entries(colors)) {
    if (!color || !/^#[\da-f]{6}$/i.test(color)) {
      throw new Error(`Map configuration has an invalid ${type}_color.`);
    }
  }

  return { width, height, tileSize, rows, colors };
}

export async function loadMapConfiguration(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load map configuration (${response.status}).`);
  }
  return parseMapConfiguration(await response.text());
}

export function renderMap(configuration, container) {
  container.replaceChildren();
  const themeHost = container.closest(".game-screen");
  for (const [type, color] of Object.entries(configuration.colors)) {
    if (type === "accent") continue;
    const property = `--tile-${type}`;
    container.style.setProperty(property, color);
    themeHost?.style.setProperty(property, color);
  }
  themeHost?.style.setProperty(
    "--map-accent",
    configuration.colors.accent ?? configuration.colors.road,
  );
  container.style.gridTemplateColumns = `repeat(${configuration.rows[0].length}, minmax(0, 1fr))`;
  container.style.gridTemplateRows = `repeat(${configuration.rows.length}, minmax(0, 1fr))`;
  container.style.aspectRatio = `${configuration.width} / ${configuration.height}`;
  container.setAttribute("aria-rowcount", String(configuration.rows.length));
  container.setAttribute("aria-colcount", String(configuration.rows[0].length));

  const tiles = document.createDocumentFragment();
  configuration.rows.forEach((row, rowIndex) => {
    row.forEach((tile, columnIndex) => {
      const type = TILE_TYPES[tile];
      const element = document.createElement("button");
      element.type = "button";
      element.className = "map-tile";
      element.dataset.type = type;
      element.dataset.row = String(rowIndex);
      element.dataset.column = String(columnIndex);
      element.style.backgroundColor = configuration.colors[type];
      element.setAttribute("role", "gridcell");
      element.tabIndex = tile === 2 ? 0 : -1;
      element.disabled = tile !== 2;
      element.setAttribute(
        "aria-label",
        `Row ${rowIndex + 1}, column ${columnIndex + 1}: ${type}`,
      );
      element.title = `${type} (${rowIndex + 1}, ${columnIndex + 1})`;
      tiles.append(element);
    });
  });

  container.append(tiles);
}