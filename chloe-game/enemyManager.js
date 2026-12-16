const ENEMY_SPRITE = "./sprites/SkeletonEnemy.png";
const ENEMY_SPEED = 50;
const STARTING_ENEMY_HEALTH = 30;
const ENEMY_REWARD = 5;
const SPAWN_INTERVAL = 750;
const KEEP_HEALTH = 100;
const GOAL_DAMAGE = 2;
const WAVES_PER_CYCLE = 5;
const HEALTH_INCREASE_PER_CYCLE = 15;
const LEGACY_MAP_HEALTH_BONUS_PER_CROWN = 15;

function getWaveEnemyCount(number, difficulty = 1) {
  return 5 + ((number - 1) % WAVES_PER_CYCLE) * 3 + (difficulty - 1) * 2;
}

function getSkeletonHealth(number) {
  const completedCycles = Math.floor((number - 1) / WAVES_PER_CYCLE);
  return STARTING_ENEMY_HEALTH + completedCycles * HEALTH_INCREASE_PER_CYCLE;
}

export function findEnemyPath(configuration) {
  const { rows } = configuration;
  const start = [];
  const end = [];

  rows.forEach((row, rowIndex) => {
    row.forEach((tile, columnIndex) => {
      if (tile === 3) start.push({ row: rowIndex, column: columnIndex });
      if (tile === 4) end.push({ row: rowIndex, column: columnIndex });
    });
  });

  if (start.length !== 1 || end.length !== 1) {
    throw new Error("The map must have exactly one enemy start and one goal.");
  }

  const columnCount = rows[0].length;
  const toKey = ({ row, column }) => row * columnCount + column;
  const startKey = toKey(start[0]);
  const endKey = toKey(end[0]);
  const parents = new Map([[startKey, null]]);
  const queue = [start[0]];
  const directions = [
    { row: -1, column: 0 },
    { row: 0, column: 1 },
    { row: 1, column: 0 },
    { row: 0, column: -1 },
  ];

  for (let cursor = 0; cursor < queue.length && !parents.has(endKey); cursor += 1) {
    const current = queue[cursor];
    for (const direction of directions) {
      const neighbor = {
        row: current.row + direction.row,
        column: current.column + direction.column,
      };
      if (
        neighbor.row < 0 ||
        neighbor.row >= rows.length ||
        neighbor.column < 0 ||
        neighbor.column >= columnCount ||
        ![1, 3, 4].includes(rows[neighbor.row][neighbor.column])
      ) {
        continue;
      }

      const neighborKey = toKey(neighbor);
      if (!parents.has(neighborKey)) {
        parents.set(neighborKey, toKey(current));
        queue.push(neighbor);
      }
    }
  }

  if (!parents.has(endKey)) {
    throw new Error("No road path connects the enemy start to the goal.");
  }

  const path = [];
  for (let key = endKey; key !== null; key = parents.get(key)) {
    path.push({ row: Math.floor(key / columnCount), column: key % columnCount });
  }
  return path.reverse();
}

export function createEnemyManager({
  map,
  configuration,
  status,
  startButton,
  pauseButton,
  waveNumber,
  enemiesSpawned,
  enemiesOnPath,
  keepHealthDisplay,
  startOverButton,
  startOverOptions,
  restartWaveButton,
  restartGameButton,
  cancelStartOverButton,
  resetTowers,
  updateTowerAttacks,
  awardRubies,
}) {
  let path = findEnemyPath(configuration);
  const enemyLayer = document.createElement("span");
  enemyLayer.className = "path-enemy-layer";
  enemyLayer.setAttribute("aria-hidden", "true");
  map.append(enemyLayer);

  let pathPoints = [];
  let tileWidth = 0;
  let currentWave = null;
  let nextWave = 1;
  let lastStartedWave = 0;
  let lastWaveState = { number: 1, count: getWaveEnemyCount(1), spawned: 0 };
  let keepHealth = KEEP_HEALTH;
  let isGameOver = false;
  let isPaused = false;
  let animationFrame = null;
  let previousFrameTime = null;
  const activeEnemies = new Set();

  function getDifficulty() {
    return configuration.difficulty ?? configuration.crowns ?? 1;
  }

  function updatePathGeometry() {
    const layerBounds = enemyLayer.getBoundingClientRect();
    if (layerBounds.width === 0) return;

    pathPoints = path.map(({ row, column }) => {
      const tile = map.querySelector(
        `.map-tile[data-row="${row}"][data-column="${column}"]`,
      );
      if (!tile) {
        throw new Error("Could not find a tile on the enemy path.");
      }
      const bounds = tile.getBoundingClientRect();
      return {
        x: bounds.left - layerBounds.left + bounds.width / 2,
        y: bounds.top - layerBounds.top + bounds.height / 2,
      };
    });
    const firstTile = map.querySelector(
      `.map-tile[data-row="${path[0].row}"][data-column="${path[0].column}"]`,
    );
    tileWidth = firstTile.getBoundingClientRect().width;

    for (const enemy of activeEnemies) {
      enemy.element.style.width = `${tileWidth * 100 / configuration.tileSize}px`;
      enemy.element.style.height = `${tileWidth * 100 / configuration.tileSize}px`;
    }
  }

  function updateSummary() {
    const upcomingWave = {
      number: nextWave,
      count: getWaveEnemyCount(nextWave, getDifficulty()),
      spawned: 0,
    };
    const displayedWave = currentWave ?? (isGameOver ? lastWaveState : upcomingWave);
    waveNumber.textContent = String(displayedWave.number);
    enemiesSpawned.textContent =
      `${displayedWave.spawned} / ${displayedWave.count}`;
    enemiesOnPath.textContent = String(activeEnemies.size);
    keepHealthDisplay.textContent = `${keepHealth} / ${KEEP_HEALTH}`;
    startButton.disabled = Boolean(currentWave) || isGameOver;
    startButton.textContent = isGameOver
      ? "Game Over"
      : currentWave
        ? `Wave ${currentWave.number} in progress`
        : `Start Wave ${nextWave}`;
    pauseButton.disabled = !currentWave;
    pauseButton.textContent = isPaused ? "Resume" : "Pause";
    restartWaveButton.disabled = isGameOver || lastStartedWave === 0;
    const restartNumber = currentWave?.number ?? lastStartedWave;
    restartWaveButton.textContent = restartNumber
      ? `Restart Wave ${restartNumber}`
      : "Restart Wave";
  }

  function updateWaveStatus() {
    if (!currentWave) return;
    status.textContent =
      `${isPaused ? "Paused · " : ""}Wave ${currentWave.number}: ` +
      `${currentWave.spawned} of ${currentWave.count} enemies spawned; ` +
      `${activeEnemies.size} on path.`;
  }

  function requestGameFrame() {
    if (!isPaused && !isGameOver && animationFrame === null) {
      animationFrame = window.requestAnimationFrame(animate);
    }
  }

  function positionEnemy(enemy) {
    const segment = Math.floor(enemy.distance / configuration.tileSize);
    const progress = (enemy.distance % configuration.tileSize) / configuration.tileSize;
    const from = pathPoints[segment];
    const to = pathPoints[segment + 1];
    enemy.x = from.x + (to.x - from.x) * progress;
    enemy.y = from.y + (to.y - from.y) * progress;
    enemy.element.style.transform =
      `translate3d(${enemy.x}px, ${enemy.y}px, 0) translate(-50%, -50%)`;
  }

  function createEnemy(health, maxHealth, distance) {
    const element = document.createElement("span");
    element.className = "path-enemy";
    const sprite = document.createElement("img");
    sprite.className = "path-enemy-sprite";
    sprite.src = ENEMY_SPRITE;
    sprite.alt = "";
    sprite.draggable = false;
    const healthTrack = document.createElement("span");
    healthTrack.className = "enemy-health-track";
    const healthBar = document.createElement("span");
    healthBar.className = "enemy-health-bar";
    healthBar.style.width = `${(health / maxHealth) * 100}%`;
    healthTrack.append(healthBar);
    element.append(sprite, healthTrack);
    element.style.width = `${tileWidth * 100 / configuration.tileSize}px`;
    element.style.height = `${tileWidth * 100 / configuration.tileSize}px`;
    enemyLayer.append(element);

    const enemy = {
      element,
      healthBar,
      health,
      maxHealth,
      distance,
      x: 0,
      y: 0,
      defeated: false,
    };
    positionEnemy(enemy);
    activeEnemies.add(enemy);
  }

  function endGame() {
    if (isGameOver) return;
    isGameOver = true;
    lastWaveState = currentWave ?? lastWaveState;
    currentWave = null;
    isPaused = false;
    for (const enemy of activeEnemies) {
      enemy.element.remove();
    }
    activeEnemies.clear();
    status.setAttribute("role", "alert");
    status.dataset.state = "game-over";
    status.textContent =
      `Game over! Your keep fell in wave ${lastStartedWave}. ` +
      "Restart the game to defend the kingdom again.";
    updateSummary();
  }

  function spawnEnemy() {
    if (!currentWave || currentWave.spawned >= currentWave.count) return;

    const maxHealth = getSkeletonHealth(currentWave.number);
    createEnemy(maxHealth, maxHealth, 0);
    currentWave.spawned += 1;
    updateSummary();
    updateWaveStatus();
    requestGameFrame();
  }

  function damageEnemy(enemy, damage) {
    if (!activeEnemies.has(enemy) || enemy.defeated) {
      return;
    }

    enemy.health = Math.max(0, enemy.health - damage);
    enemy.healthBar.style.width = `${(enemy.health / enemy.maxHealth) * 100}%`;
    if (enemy.health === 0) {
      enemy.defeated = true;
      enemy.element.remove();
      activeEnemies.delete(enemy);
      awardRubies(ENEMY_REWARD);
      updateSummary();
      updateWaveStatus();
    }
  }

  function animate(timestamp) {
    animationFrame = null;
    if (isPaused || isGameOver) {
      previousFrameTime = null;
      return;
    }

    const elapsed = previousFrameTime === null
      ? 0
      : Math.min((timestamp - previousFrameTime) / 1000, 0.1);
    previousFrameTime = timestamp;
    let enemyCountChanged = false;

    for (const enemy of activeEnemies) {
      enemy.distance += (ENEMY_SPEED + (getDifficulty() - 1) * 5) * elapsed;
      const totalDistance = (pathPoints.length - 1) * configuration.tileSize;
      if (enemy.distance >= totalDistance) {
        enemy.element.remove();
        activeEnemies.delete(enemy);
        enemyCountChanged = true;
        keepHealth = Math.max(0, keepHealth - GOAL_DAMAGE);
        if (keepHealth === 0) {
          endGame();
          break;
        }
        continue;
      }

      positionEnemy(enemy);
    }

    if (currentWave && currentWave.spawned < currentWave.count) {
      currentWave.spawnCountdown -= elapsed * 1000;
      if (currentWave.spawnCountdown <= 0) {
        currentWave.spawnCountdown = SPAWN_INTERVAL;
        spawnEnemy();
      }
    }

    updateTowerAttacks(activeEnemies, elapsed, damageEnemy);

    if (currentWave && currentWave.spawned === currentWave.count && activeEnemies.size === 0) {
      const completedWave = currentWave.number;
      lastWaveState = currentWave;
      currentWave = null;
      nextWave = Math.max(nextWave, completedWave + 1);
      isPaused = false;
      status.textContent = `Wave ${completedWave} complete. Start Wave ${nextWave} when ready.`;
      updateSummary();
    } else if (enemyCountChanged) {
      updateSummary();
      updateWaveStatus();
    }

    if (currentWave || activeEnemies.size > 0) {
      requestGameFrame();
    } else {
      previousFrameTime = null;
    }
  }

  function beginWave(number) {
    for (const enemy of activeEnemies) {
      enemy.element.remove();
    }
    activeEnemies.clear();

    const count = getWaveEnemyCount(number, getDifficulty());
    currentWave = { number, count, spawned: 0, spawnCountdown: SPAWN_INTERVAL };
    lastStartedWave = number;
    lastWaveState = currentWave;
    isPaused = false;
    previousFrameTime = null;
    spawnEnemy();
    updateSummary();
    updateWaveStatus();
  }

  function startWave() {
    if (currentWave || isGameOver) return;
    beginWave(nextWave);
  }

  function togglePause() {
    if (!currentWave || isGameOver) return;
    isPaused = !isPaused;
    previousFrameTime = null;
    updateSummary();
    updateWaveStatus();
    requestGameFrame();
  }

  function closeStartOverOptions(restoreFocus = true) {
    startOverOptions.hidden = true;
    startOverButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) startOverButton.focus();
  }

  function restartWave() {
    const waveToRestart = currentWave?.number ?? lastStartedWave;
    if (waveToRestart === 0 || isGameOver) return;
    closeStartOverOptions();
    beginWave(waveToRestart);
  }

  function restartGame() {
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    for (const enemy of activeEnemies) {
      enemy.element.remove();
    }
    activeEnemies.clear();
    resetTowers();
    currentWave = null;
    nextWave = 1;
    lastStartedWave = 0;
    lastWaveState = {
      number: 1,
      count: getWaveEnemyCount(1, getDifficulty()),
      spawned: 0,
    };
    keepHealth = KEEP_HEALTH;
    isGameOver = false;
    isPaused = false;
    previousFrameTime = null;
    closeStartOverOptions();
    status.setAttribute("role", "status");
    delete status.dataset.state;
    status.textContent = "Game reset. Ready for wave 1.";
    updateSummary();
  }

  function getState() {
    return {
      currentWave: currentWave ? { ...currentWave } : null,
      nextWave,
      lastStartedWave,
      lastWaveState: {
        number: lastWaveState.number,
        count: lastWaveState.count,
        spawned: lastWaveState.spawned,
      },
      keepHealth,
      isGameOver,
      isPaused,
      enemies: [...activeEnemies].map(({ health, maxHealth, distance }) => ({
        health,
        maxHealth,
        distance,
      })),
    };
  }

  function setConfiguration(nextConfiguration) {
    configuration = nextConfiguration;
    path = findEnemyPath(nextConfiguration);
    pathPoints = [];
    tileWidth = 0;
    if (!currentWave && lastStartedWave === 0) {
      lastWaveState = {
        number: 1,
        count: getWaveEnemyCount(1, getDifficulty()),
        spawned: 0,
      };
    }
    map.append(enemyLayer);
    updatePathGeometry();
    updateSummary();
  }

  function restore(savedState) {
    const isValidWave = (wave, allowMissingCountdown = false) =>
      wave &&
      Number.isSafeInteger(wave.number) &&
      wave.number >= 1 &&
      wave.count === getWaveEnemyCount(wave.number, getDifficulty()) &&
      Number.isSafeInteger(wave.spawned) &&
      wave.spawned >= 0 &&
      wave.spawned <= wave.count &&
      (allowMissingCountdown ||
        (Number.isFinite(wave.spawnCountdown) &&
          wave.spawnCountdown >= 0 &&
          wave.spawnCountdown <= SPAWN_INTERVAL));
    if (
      !savedState ||
      !Number.isSafeInteger(savedState.nextWave) ||
      savedState.nextWave < 1 ||
      !Number.isSafeInteger(savedState.lastStartedWave) ||
      savedState.lastStartedWave < 0 ||
      !isValidWave(savedState.lastWaveState, true) ||
      !Number.isSafeInteger(savedState.keepHealth) ||
      savedState.keepHealth < 0 ||
      savedState.keepHealth > KEEP_HEALTH ||
      typeof savedState.isGameOver !== "boolean" ||
      typeof savedState.isPaused !== "boolean" ||
      !Array.isArray(savedState.enemies) ||
      (savedState.currentWave !== null && !isValidWave(savedState.currentWave)) ||
      (savedState.isGameOver && savedState.keepHealth !== 0) ||
      (savedState.isGameOver && savedState.currentWave !== null) ||
      (!savedState.currentWave && savedState.enemies.length > 0) ||
      (savedState.currentWave &&
        savedState.currentWave.spawned < savedState.enemies.length)
    ) {
      throw new Error("The save has invalid wave or keep data.");
    }

    let adjustedDefeatedEnemies = 0;
    const savedWaveNumber = savedState.currentWave?.number;
    const maxHealth = savedWaveNumber ? getSkeletonHealth(savedWaveNumber) : null;
    const oldMapBonus =
      (getDifficulty() - 1) * LEGACY_MAP_HEALTH_BONUS_PER_CROWN;
    const restoredEnemies = savedState.currentWave
      ? savedState.enemies.flatMap((enemy) => {
          if (
            oldMapBonus === 0 ||
            !enemy ||
            enemy.maxHealth !== maxHealth + oldMapBonus ||
            !Number.isSafeInteger(enemy.health) ||
            enemy.health < 1 ||
            enemy.health > enemy.maxHealth
          ) {
            return [enemy];
          }

          // Older saves included a crown-based health bonus; remove it while preserving damage dealt.
          const adjustedHealth = enemy.health - oldMapBonus;
          if (adjustedHealth <= 0) {
            adjustedDefeatedEnemies += 1;
            return [];
          }
          return [{ ...enemy, health: adjustedHealth, maxHealth }];
        })
      : savedState.enemies;

    updatePathGeometry();
    const totalDistance = (pathPoints.length - 1) * configuration.tileSize;
    if (
      pathPoints.length < 2 ||
      restoredEnemies.some(
        (enemy) =>
          !enemy ||
          !Number.isSafeInteger(enemy.health) ||
          !Number.isSafeInteger(enemy.maxHealth) ||
          enemy.health < 1 ||
          enemy.health > enemy.maxHealth ||
          !Number.isFinite(enemy.distance) ||
          enemy.distance < 0 ||
          enemy.distance >= totalDistance ||
          (savedState.currentWave &&
            enemy.maxHealth !== getSkeletonHealth(savedState.currentWave.number)),
      )
    ) {
      throw new Error("The save contains invalid enemy progress.");
    }

    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    for (const enemy of activeEnemies) {
      enemy.element.remove();
    }
    activeEnemies.clear();
    currentWave = savedState.currentWave ? { ...savedState.currentWave } : null;
    nextWave = savedState.nextWave;
    lastStartedWave = savedState.lastStartedWave;
    lastWaveState = { ...savedState.lastWaveState };
    keepHealth = savedState.keepHealth;
    isGameOver = savedState.isGameOver;
    isPaused = savedState.isPaused;
    previousFrameTime = null;
    for (const enemy of restoredEnemies) {
      createEnemy(enemy.health, enemy.maxHealth, enemy.distance);
    }
    for (let index = 0; index < adjustedDefeatedEnemies; index += 1) {
      awardRubies(ENEMY_REWARD);
    }

    if (isGameOver) {
      status.setAttribute("role", "alert");
      status.dataset.state = "game-over";
      status.textContent =
        `Game over! Your keep fell in wave ${lastStartedWave}. ` +
        "Restart the game to defend the kingdom again.";
    } else {
      status.setAttribute("role", "status");
      delete status.dataset.state;
      status.textContent = currentWave
        ? ""
        : lastStartedWave
          ? `Wave ${lastStartedWave} complete. Start Wave ${nextWave} when ready.`
          : "Ready for wave 1.";
      if (currentWave) {
        updateWaveStatus();
      }
    }
    updateSummary();
    requestGameFrame();
  }

  updatePathGeometry();
  new ResizeObserver(updatePathGeometry).observe(map);
  updateSummary();
  startButton.addEventListener("click", startWave);
  pauseButton.addEventListener("click", togglePause);
  startOverButton.addEventListener("click", () => {
    const isOpen = startOverButton.getAttribute("aria-expanded") === "true";
    startOverOptions.hidden = isOpen;
    startOverButton.setAttribute("aria-expanded", String(!isOpen));
    if (!isOpen) {
      (restartWaveButton.disabled ? restartGameButton : restartWaveButton).focus();
    }
  });
  restartWaveButton.addEventListener("click", restartWave);
  restartGameButton.addEventListener("click", restartGame);
  cancelStartOverButton.addEventListener("click", () => closeStartOverOptions());

  return { getState, restartGame, restore, setConfiguration };
}
