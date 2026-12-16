const STARTING_RUBIES = 200;

const TOWERS = [
  {
    id: "archer",
    name: "Archer Tower",
    image: "./sprites/ArcherTower.png",
    cost: 100,
    attackType: "Single Target Attack",
    range: "150 pixels",
    damage: "15 (0 upgrades)",
    fireRate: "1/sec",
    specialBehavior: "None (standard attack tower)",
    rangePixels: 150,
    damageAmount: 15,
    fireInterval: 1000,
  },
];

export function createTowerManager({
  map,
  configuration,
  layout,
  panel,
  status,
  rubiesDisplay,
}) {
  let isPlacing = false;
  let selectedTile = null;
  let previewTile = null;
  let previewIndicator = null;
  let towerCooldowns = new Map();
  let rubies = STARTING_RUBIES;
  const rangeLayer = document.createElement("span");
  rangeLayer.className = "tower-range-layer";
  rangeLayer.setAttribute("aria-hidden", "true");
  map.append(rangeLayer);
  const projectileLayer = document.createElement("span");
  projectileLayer.className = "tower-projectile-layer";
  projectileLayer.setAttribute("aria-hidden", "true");
  map.append(projectileLayer);

  const panelHeader = document.createElement("div");
  panelHeader.className = "tower-panel-header";
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "tower-panel-close";
  closeButton.textContent = "Close";
  closeButton.setAttribute("aria-label", "Close tower manager");
  closeButton.addEventListener("click", () => {
    isPlacing = false;
    selectedTile = null;
    clearRangePreview();
    updatePlacementTargets();
    panel.hidden = true;
    layout.classList.remove("has-tower-panel");
    status.textContent = "Tower manager closed.";
  });
  panelHeader.append(closeButton);

  const towerList = document.createElement("div");
  towerList.className = "tower-list";

  const feedback = document.createElement("p");
  feedback.className = "tower-manager-message";
  feedback.setAttribute("role", "status");

  panel.replaceChildren(panelHeader, towerList, feedback);

  function updateRubiesDisplay() {
    rubiesDisplay.textContent = String(rubies);
  }

  function canAfford(cost) {
    return rubies >= cost;
  }

  function spendRubies(cost) {
    if (!canAfford(cost)) {
      return false;
    }

    rubies -= cost;
    updateRubiesDisplay();
    return true;
  }

  function earnRubies(amount) {
    rubies += amount;
    updateRubiesDisplay();
    if (!panel.hidden) {
      renderPanel();
    }
  }

  function createRangeIndicator() {
    const indicator = document.createElement("span");
    indicator.className = "tower-range";
    indicator.dataset.rangeLabel = `${TOWERS[0].rangePixels} px`;
    indicator.setAttribute("aria-hidden", "true");
    indicator.classList.add("is-preview", "is-preview-hidden");
    rangeLayer.append(indicator);
    return indicator;
  }

  function positionRangeIndicator(indicator, tile) {
    const tileBounds = tile.getBoundingClientRect();
    const layerBounds = rangeLayer.getBoundingClientRect();
    const diameter = (tileBounds.width * 2 * TOWERS[0].rangePixels) / configuration.tileSize;
    indicator.style.width = `${diameter}px`;
    indicator.style.height = `${diameter}px`;
    const centerX = tileBounds.left - layerBounds.left + tileBounds.width / 2;
    const centerY = tileBounds.top - layerBounds.top + tileBounds.height / 2;
    indicator.style.transform =
      `translate3d(${centerX}px, ${centerY}px, 0) translate(-50%, -50%)`;
  }

  function updatePlacementTargets() {
    for (const tile of map.querySelectorAll('.map-tile[data-type="buildable"]')) {
      const available = !tile.dataset.tower;
      tile.classList.toggle("placement-target", isPlacing && available);
      tile.disabled = false;
      tile.tabIndex = 0;
    }
  }

  function renderPanel() {
    panel.hidden = false;
    layout.classList.add("has-tower-panel");
    panel.replaceChildren(panelHeader, towerList, feedback);
    const selectedTower = selectedTile && TOWERS.find((tower) => tower.id === selectedTile.dataset.tower);
    feedback.textContent = selectedTile
      ? "You can remove this tower from the map."
      : isPlacing
        ? "Archer Tower selected. Click an available tile to place it."
        : "";

    towerList.replaceChildren();
    for (const tower of TOWERS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "tower-card";
      card.setAttribute("aria-pressed", String(isPlacing && tower.id === "archer"));

      const infoBox = document.createElement("div");
      infoBox.className = "tower-info-box";

      const image = document.createElement("img");
      image.src = tower.image;
      image.alt = "";
      image.width = 100;
      image.height = 100;
      image.draggable = false;

      const summary = document.createElement("span");
      const name = document.createElement("span");
      name.className = "tower-card-name";
      name.textContent = tower.name;
      const cost = document.createElement("span");
      cost.className = "tower-card-cost";
      cost.textContent = `${tower.cost} Rubies`;
      summary.append(name, cost);
      card.append(image, summary);

      const stats = document.createElement("dl");
      stats.className = "tower-stats";
      const towerStats = [
        ["Attack type", tower.attackType],
        ["Range", tower.range],
        ["Damage", tower.damage],
        ["Fire rate", tower.fireRate],
        ["Special behavior", tower.specialBehavior],
      ];
      for (const [label, value] of towerStats) {
        const stat = document.createElement("div");
        stat.className = "tower-stat";
        const term = document.createElement("dt");
        term.textContent = label;
        const detail = document.createElement("dd");
        detail.textContent = value;
        stat.append(term, detail);
        stats.append(stat);
      }

      card.addEventListener("click", () => {
        if (!canAfford(tower.cost)) {
          const message = `Not enough Rubies. ${tower.name} costs ${tower.cost}; you have ${rubies}.`;
          feedback.textContent = message;
          status.textContent = message;
          return;
        }
        selectedTile = null;
        isPlacing = true;
        clearRangePreview();
        updatePlacementTargets();
        renderPanel();
        status.textContent = `${tower.name} selected. Choose an empty green tile to place it.`;
      });

      infoBox.append(card, stats);
      towerList.append(infoBox);
    }

    if (selectedTower) {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "tower-delete";
      deleteButton.textContent = `Delete ${selectedTower.name}`;
      deleteButton.addEventListener("click", () => {
        selectedTile.querySelector(".placed-tower")?.remove();
        delete selectedTile.dataset.tower;
        selectedTile.classList.remove("is-occupied");
        selectedTile.setAttribute(
          "aria-label",
          `Row ${Number(selectedTile.dataset.row) + 1}, column ${Number(selectedTile.dataset.column) + 1}: buildable`,
        );
        selectedTile.title =
          `buildable (${Number(selectedTile.dataset.row) + 1}, ${Number(selectedTile.dataset.column) + 1})`;
        selectedTile = null;
        isPlacing = false;
        updatePlacementTargets();
        renderPanel();
        status.textContent = `${selectedTower.name} deleted. The tile is available for building again.`;
      });
      towerList.append(deleteButton);
    }

    if (isPlacing) {
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "tower-cancel";
      cancel.textContent = "Cancel placement";
      cancel.addEventListener("click", () => {
        isPlacing = false;
        clearRangePreview();
        updatePlacementTargets();
        renderPanel();
        status.textContent = "Tower placement cancelled.";
      });
      towerList.append(cancel);
    }
  }

  function clearRangePreview() {
    if (previewIndicator) {
      previewIndicator.classList.add("is-preview-hidden");
    }
    previewTile = null;
  }

  function showRangePreview(tile) {
    if (previewTile === tile) {
      return;
    }

    if (!previewIndicator || !previewIndicator.isConnected) {
      previewIndicator = createRangeIndicator();
    }
    previewTile = tile;
    positionRangeIndicator(previewIndicator, tile);
    previewIndicator.classList.remove("is-preview-hidden");
  }

  function showArrow(from, to) {
    const arrow = document.createElement("span");
    arrow.className = "tower-arrow";
    projectileLayer.append(arrow);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const position = (point) =>
      `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) rotate(${angle}rad)`;
    arrow.animate(
      [{ transform: position(from) }, { transform: position(to) }],
      { duration: 220, easing: "ease-in", fill: "forwards" },
    ).onfinish = () => arrow.remove();
  }

  function updateAttacks(enemies, elapsed, damageEnemy) {
    const layerBounds = rangeLayer.getBoundingClientRect();
    for (const tile of map.querySelectorAll('.map-tile[data-type="buildable"][data-tower="archer"]')) {
      const tileBounds = tile.getBoundingClientRect();
      const origin = {
        x: tileBounds.left - layerBounds.left + tileBounds.width / 2,
        y: tileBounds.top - layerBounds.top + tileBounds.height / 2,
      };
      const attackRange = TOWERS[0].rangePixels * (tileBounds.width / configuration.tileSize);
      let cooldown = Math.max(0, (towerCooldowns.get(tile) ?? 0) - elapsed * 1000);
      if (cooldown === 0) {
        const target = [...enemies]
          .filter((enemy) => !enemy.defeated)
          .filter((enemy) => Math.hypot(enemy.x - origin.x, enemy.y - origin.y) <= attackRange)
          .sort((first, second) => second.distance - first.distance)[0];
        if (target) {
          showArrow(origin, target);
          damageEnemy(target, TOWERS[0].damageAmount);
          cooldown = TOWERS[0].fireInterval;
        }
      }
      towerCooldowns.set(tile, cooldown);
    }
  }

  function installTower(tile, tower) {
    previewIndicator?.remove();
    previewIndicator = null;
    previewTile = null;
    const image = document.createElement("img");
    image.className = "placed-tower";
    image.src = tower.image;
    image.alt = tower.name;
    image.draggable = false;
    tile.append(image);
    tile.dataset.tower = tower.id;
    tile.disabled = false;
    tile.tabIndex = -1;
    tile.classList.remove("placement-target");
    tile.classList.add("is-occupied");
    tile.setAttribute(
      "aria-label",
      `Row ${Number(tile.dataset.row) + 1}, column ${Number(tile.dataset.column) + 1}: ${tower.name}`,
    );
    tile.title = `${tower.name} (${Number(tile.dataset.row) + 1}, ${Number(tile.dataset.column) + 1})`;
  }

  function placeTower(tile) {
    const tower = TOWERS[0];
    if (!spendRubies(tower.cost)) {
      const message = `Not enough Rubies. ${tower.name} costs ${tower.cost}; you have ${rubies}.`;
      feedback.textContent = message;
      status.textContent = message;
      return;
    }
    installTower(tile, tower);

    selectedTile = null;
    isPlacing = false;
    updatePlacementTargets();
    renderPanel();
    status.textContent =
      `${tower.name} placed at row ${Number(tile.dataset.row) + 1}, ` +
      `column ${Number(tile.dataset.column) + 1}.`;
  }

  function reset() {
    isPlacing = false;
    selectedTile = null;
    towerCooldowns = new Map();
    rubies = STARTING_RUBIES;
    updateRubiesDisplay();
    clearRangePreview();
    projectileLayer.replaceChildren();
    for (const tile of map.querySelectorAll('.map-tile[data-type="buildable"][data-tower]')) {
      tile.querySelector(".placed-tower")?.remove();
      delete tile.dataset.tower;
      tile.classList.remove("is-occupied");
      tile.setAttribute(
        "aria-label",
        `Row ${Number(tile.dataset.row) + 1}, column ${Number(tile.dataset.column) + 1}: buildable`,
      );
      tile.title =
        `buildable (${Number(tile.dataset.row) + 1}, ${Number(tile.dataset.column) + 1})`;
    }
    updatePlacementTargets();
    panel.hidden = true;
    layout.classList.remove("has-tower-panel");
  }

  function getState() {
    return {
      rubies,
      towers: [...map.querySelectorAll('.map-tile[data-type="buildable"][data-tower]')]
        .map((tile) => ({
          row: Number(tile.dataset.row),
          column: Number(tile.dataset.column),
          id: tile.dataset.tower,
          cooldownMs: towerCooldowns.get(tile) ?? 0,
        })),
    };
  }

  function restore(savedState) {
    if (
      !Number.isSafeInteger(savedState?.rubies) ||
      savedState.rubies < 0 ||
      !Array.isArray(savedState.towers)
    ) {
      throw new Error("The save has invalid tower or Ruby data.");
    }

    const tiles = [...map.querySelectorAll('.map-tile[data-type="buildable"]')];
    const occupied = new Set();
    const savedTowers = savedState.towers.map((savedTower) => {
      if (
        !savedTower ||
        !Number.isSafeInteger(savedTower.row) ||
        !Number.isSafeInteger(savedTower.column) ||
        typeof savedTower.id !== "string"
      ) {
        throw new Error("The save contains an invalid tower placement.");
      }
      const tile = tiles.find(
        (candidate) =>
          Number(candidate.dataset.row) === savedTower.row &&
          Number(candidate.dataset.column) === savedTower.column,
      );
      const tower = TOWERS.find((candidate) => candidate.id === savedTower.id);
      if (
        !tile ||
        !tower ||
        occupied.has(tile) ||
        !Number.isFinite(savedTower.cooldownMs) ||
        savedTower.cooldownMs < 0 ||
        savedTower.cooldownMs > tower.fireInterval
      ) {
        throw new Error("The save contains an invalid tower placement.");
      }
      occupied.add(tile);
      return { tile, tower, cooldownMs: savedTower.cooldownMs };
    });

    reset();
    rubies = savedState.rubies;
    updateRubiesDisplay();
    for (const { tile, tower, cooldownMs } of savedTowers) {
      installTower(tile, tower);
      towerCooldowns.set(tile, cooldownMs);
    }
    updatePlacementTargets();
  }

  function setConfiguration(nextConfiguration) {
    configuration = nextConfiguration;
    map.append(rangeLayer, projectileLayer);
    updatePlacementTargets();
  }

  map.addEventListener("click", (event) => {
    const tile = event.target.closest?.('.map-tile[data-type="buildable"]');
    if (!tile || !map.contains(tile)) {
      return;
    }

    if (tile.dataset.tower) {
      clearRangePreview();
      selectedTile = tile;
      isPlacing = false;
      updatePlacementTargets();
      renderPanel();
      status.textContent = `${tile.querySelector(".placed-tower")?.alt ?? "Tower"} selected.`;
      return;
    }

    if (!isPlacing) {
      panel.hidden = false;
      layout.classList.add("has-tower-panel");
      renderPanel();
      return;
    }

    if (tile.dataset.tower) {
      status.textContent = "That tile already has a tower. Choose an empty green tile.";
      return;
    }

    placeTower(tile);
  });

  map.addEventListener("pointerover", (event) => {
    if (!isPlacing) {
      return;
    }

    const tile = event.target.closest?.('.map-tile[data-type="buildable"]');
    if (tile && map.contains(tile) && !tile.dataset.tower) {
      showRangePreview(tile);
    }
  });

  map.addEventListener("focusin", (event) => {
    if (!isPlacing) {
      return;
    }

    const tile = event.target.closest?.('.map-tile[data-type="buildable"]');
    if (tile && !tile.dataset.tower) {
      showRangePreview(tile);
    }
  });

  window.addEventListener("resize", () => {
    for (const indicator of rangeLayer.querySelectorAll(".tower-range[data-range-id]")) {
      const tile = map.querySelector(`[data-range-id="${indicator.dataset.rangeId}"]`);
      if (tile) {
        positionRangeIndicator(indicator, tile);
      }
    }
    if (previewIndicator && previewTile) {
      positionRangeIndicator(previewIndicator, previewTile);
    }
  });

  updateRubiesDisplay();

  return {
    get placing() {
      return isPlacing;
    },
    getState,
    reset,
    restore,
    setConfiguration,
    updateAttacks,
    earnRubies,
  };
}