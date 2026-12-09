(function () {
    "use strict";

    var status = document.getElementById("status");
    var startButton = document.getElementById("start-wave");
    var pauseButton = document.getElementById("pause-game");
    var gameOverPanel = document.getElementById("game-over");

    function renderState(state) {
        document.getElementById("wave-value").textContent =
            state.gameOver ? state.wave : state.active ? state.wave : state.nextWave;
        document.getElementById("lives-value").textContent = state.lives;
        document.getElementById("score-value").textContent =
            state.score.toLocaleString();
        document.getElementById("wave-heading").textContent = state.gameOver ?
            "Game over · wave " + state.wave :
            state.active ?
            "Wave " + state.wave + (state.paused ? " paused" : " in progress") :
                "Prepare for wave " + state.nextWave;
        document.getElementById("wave-preview").textContent =
            "Next up: " + state.preview;
        startButton.textContent = state.active ?
            state.paused ? "Resume wave" : "Wave running" :
                "Start wave " + state.nextWave;
        startButton.disabled = state.active && !state.paused || state.gameOver;
        pauseButton.disabled = !state.active || state.gameOver;
        pauseButton.textContent = state.paused ? "Resume" : "Pause";
    }

    async function initializeGame() {
        try {
            var response = await fetch("map.configuration");
            if (!response.ok) {
                throw new Error("Could not load map.configuration (" + response.status + ").");
            }
            var map = MapLoader.parseMapConfiguration(await response.text());
            var mapContainer = document.getElementById("map");
            MapLoader.renderMap(map, mapContainer);
            var towerManager = new TowerManager(
                mapContainer,
                document.getElementById("tower-shop"),
                document.getElementById("shop-toggle-cash"),
                document.getElementById("shop-toggle"),
                function (cash) {
                    document.getElementById("cash-value").textContent = "$" + cash;
                }
            );
            var enemyManager = new EnemyManager(
                mapContainer,
                status,
                towerManager,
                {
                    onStateChange: renderState,
                    onGameOver: function (result) {
                        document.getElementById("game-over-summary").textContent =
                            "You stopped " + result.defeated + " LeBrons and cleared " +
                            result.completedWaves + " waves. You reached wave " +
                            result.wave + ".";
                        document.getElementById("final-score").textContent =
                            result.score.toLocaleString();
                        gameOverPanel.hidden = false;
                        document.getElementById("play-again").focus();
                    }
                }
            );
            enemyManager.updateUi();

            var towerShop = document.getElementById("tower-shop");
            var shopToggle = document.getElementById("shop-toggle");
            shopToggle.addEventListener("click", function () {
                towerShop.hidden = !towerShop.hidden;
                shopToggle.setAttribute("aria-expanded", String(!towerShop.hidden));
            });
            startButton.addEventListener("click", function () {
                if (enemyManager.paused) {
                    enemyManager.togglePause();
                } else {
                    enemyManager.startWave();
                }
            });
            pauseButton.addEventListener("click", function () {
                enemyManager.togglePause();
            });
            document.getElementById("restart-game").addEventListener("click", function () {
                window.location.reload();
            });
            document.getElementById("play-again").addEventListener("click", function () {
                window.location.reload();
            });
            document.addEventListener("keydown", function (event) {
                if ((event.key === "p" || event.key === "P") &&
                    !event.repeat && !enemyManager.gameOver) {
                    enemyManager.togglePause();
                }
            });

            setupMapViewport(
                document.getElementById("map-viewport"),
                mapContainer,
                map.width,
                map.height
            );
            status.textContent = "Build your lineup, then start wave 1";
        } catch (error) {
            status.textContent = "Map error: " + error.message;
            status.setAttribute("role", "alert");
            startButton.disabled = true;
            pauseButton.disabled = true;
        }
    }

    function setupMapViewport(viewport, map, mapWidth, mapHeight) {
        var scale;
        var minScale;
        var offsetX = 0;
        var offsetY = 0;
        var pointerStart;

        function clampOffsets() {
            var scaledWidth = mapWidth * scale;
            var scaledHeight = mapHeight * scale;
            var maxX = Math.max(0, scaledWidth - viewport.clientWidth);
            var maxY = Math.max(0, scaledHeight - viewport.clientHeight);
            offsetX = maxX > 0 ?
                Math.min(0, Math.max(-maxX, offsetX)) :
                (viewport.clientWidth - scaledWidth) / 2;
            offsetY = maxY > 0 ?
                Math.min(0, Math.max(-maxY, offsetY)) :
                (viewport.clientHeight - scaledHeight) / 2;
        }

        function render() {
            map.style.transform =
                "translate(" + offsetX + "px, " + offsetY + "px) scale(" + scale + ")";
            map.style.setProperty(
                "--tile-border-width",
                Math.min(8, Math.max(0.5, 1.25 / scale)) + "px"
            );
        }

        function zoomAt(nextScale, clientX, clientY) {
            var oldScale = scale;
            scale = Math.min(2.5, Math.max(minScale, nextScale));
            var localX = (clientX - offsetX) / oldScale;
            var localY = (clientY - offsetY) / oldScale;
            offsetX = clientX - localX * scale;
            offsetY = clientY - localY * scale;
            clampOffsets();
            render();
        }

        function fitMap() {
            var coverScale = Math.max(
                viewport.clientWidth / mapWidth,
                viewport.clientHeight / mapHeight
            );
            minScale = coverScale * 0.35;
            scale = coverScale;
            offsetX = (viewport.clientWidth - mapWidth * scale) / 2;
            offsetY = (viewport.clientHeight - mapHeight * scale) / 2;
            render();
        }

        viewport.addEventListener("wheel", function (event) {
            event.preventDefault();
            var rect = viewport.getBoundingClientRect();
            zoomAt(
                scale * (event.deltaY < 0 ? 1.1 : 0.9),
                event.clientX - rect.left,
                event.clientY - rect.top
            );
        }, { passive: false });

        viewport.addEventListener("pointerdown", function (event) {
            if (event.button !== 0) {
                return;
            }
            pointerStart = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                offsetX: offsetX,
                offsetY: offsetY
            };
            map.dataset.dragged = "false";
            viewport.classList.add("is-panning");
        });

        viewport.addEventListener("pointermove", function (event) {
            if (!pointerStart || pointerStart.id !== event.pointerId) {
                return;
            }
            offsetX = pointerStart.offsetX + event.clientX - pointerStart.x;
            offsetY = pointerStart.offsetY + event.clientY - pointerStart.y;
            if (Math.abs(event.clientX - pointerStart.x) > 4 ||
                Math.abs(event.clientY - pointerStart.y) > 4) {
                map.dataset.dragged = "true";
                if (!pointerStart.captured) {
                    viewport.setPointerCapture(event.pointerId);
                    pointerStart.captured = true;
                }
            }
            clampOffsets();
            render();
        });

        viewport.addEventListener("pointerup", function (event) {
            if (pointerStart && pointerStart.id === event.pointerId) {
                pointerStart = null;
                viewport.classList.remove("is-panning");
            }
        });

        viewport.addEventListener("click", function (event) {
            if (map.dataset.dragged === "true") {
                event.preventDefault();
                event.stopImmediatePropagation();
                map.dataset.dragged = "false";
            }
        }, true);

        document.getElementById("zoom-in").addEventListener("click", function () {
            zoomAt(scale * 1.2, viewport.clientWidth / 2, viewport.clientHeight / 2);
        });
        document.getElementById("zoom-out").addEventListener("click", function () {
            zoomAt(scale / 1.2, viewport.clientWidth / 2, viewport.clientHeight / 2);
        });
        window.addEventListener("resize", fitMap);
        fitMap();
    }

    initializeGame();
}());
