/**
 * Parse and render the text-based map.configuration format.
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    } else {
        root.MapLoader = factory();
    }
}(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    var TILE_TYPES = {
        0: { name: "grass", colorKey: "grass_color" },
        1: { name: "road", colorKey: "road_color" },
        2: { name: "buildable", colorKey: "tile_color" },
        3: { name: "start", colorKey: "start_color" },
        4: { name: "end", colorKey: "end_color" }
    };

    function parseMapConfiguration(source) {
        if (typeof source !== "string" || source.trim() === "") {
            throw new Error("Map configuration is empty.");
        }

        var values = {};
        var detailStart = source.indexOf("map_detail=");
        if (detailStart === -1) {
            throw new Error("Map configuration is missing map_detail.");
        }

        source.slice(0, detailStart).split(/\r?\n/).forEach(function (line) {
            var valueLine = line.replace(/\/\/.*$/, "").trim();
            var separator = valueLine.indexOf("=");
            if (separator > 0) {
                values[valueLine.slice(0, separator).trim()] =
                    valueLine.slice(separator + 1).trim();
            }
        });

        var detail = source.slice(detailStart).replace(/\/\/.*$/, "");
        var rows = [];
        var rowPattern = /\{([^{}]*)\}/g;
        var match;
        while ((match = rowPattern.exec(detail)) !== null) {
            var row = match[1].split(",").map(function (value) {
                return Number(value.trim());
            });
            if (row.length === 0 || row.some(function (value) {
                return !Number.isInteger(value) || !TILE_TYPES[value];
            })) {
                throw new Error("Map detail contains an invalid tile value.");
            }
            rows.push(row);
        }

        if (rows.length === 0) {
            throw new Error("Map detail does not contain any rows.");
        }

        var columnCount = rows[0].length;
        if (rows.some(function (row) { return row.length !== columnCount; })) {
            throw new Error("Map detail rows must all have the same number of tiles.");
        }

        var width = Number(values.Width);
        var height = Number(values.Height);
        var tileSize = Number(values.tile_size);
        if (![width, height, tileSize].every(function (value) {
            return Number.isFinite(value) && value > 0;
        })) {
            throw new Error("Width, Height, and tile_size must be positive numbers.");
        }
        if (width !== columnCount * tileSize || height !== rows.length * tileSize) {
            throw new Error("Map dimensions do not match the tile grid.");
        }

        var colors = {};
        Object.keys(TILE_TYPES).forEach(function (type) {
            var color = values[TILE_TYPES[type].colorKey];
            if (!/^#[0-9a-f]{6}$/i.test(color || "")) {
                throw new Error("Missing or invalid color for " + TILE_TYPES[type].name + ".");
            }
            colors[TILE_TYPES[type].name] = color;
        });

        return {
            width: width,
            height: height,
            tileSize: tileSize,
            rows: rows,
            colors: colors
        };
    }

    function renderMap(map, container) {
        if (!container || typeof container.appendChild !== "function") {
            throw new Error("A valid map container is required.");
        }

        container.replaceChildren();
        container.className = "map";
        container.setAttribute("role", "grid");
        container.setAttribute("aria-label", "Tower defense map");
        container.style.gridTemplateColumns =
            "repeat(" + map.rows[0].length + ", " + map.tileSize + "px)";
        container.style.gridTemplateRows =
            "repeat(" + map.rows.length + ", " + map.tileSize + "px)";
        container.style.width = map.width + "px";
        container.style.height = map.height + "px";

        map.rows.forEach(function (row, rowIndex) {
            row.forEach(function (tileValue, columnIndex) {
                var tileType = TILE_TYPES[tileValue];
                var tile = document.createElement("div");
                tile.className = "tile tile-" + tileType.name;
                tile.style.backgroundColor = map.colors[tileType.name];
                tile.setAttribute("role", "gridcell");
                tile.setAttribute(
                    "aria-label",
                    tileType.name + " tile, row " + (rowIndex + 1) +
                    ", column " + (columnIndex + 1)
                );
                tile.dataset.tileType = tileType.name;
                container.appendChild(tile);
            });
        });

        return container;
    }

    return {
        parseMapConfiguration: parseMapConfiguration,
        renderMap: renderMap
    };
}));