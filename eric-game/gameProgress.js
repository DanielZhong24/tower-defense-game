const RUNESTONE_KEY = "siege-runestone";
const LEGACY_STAFTOS_KEY = "siege-staftos";
const TOWER_LEFT_UNLOCKED_KEY = "siege-tower-left-unlocked";
const FORSAKEN_RUINS_UNLOCKED_KEY = "siege-forsaken-ruins-unlocked";
const CLEARED_CAMPAIGN_MAPS_KEY = "siege-cleared-campaign-maps";
const SHOP_TOWER_IDS = new Set(["stone", "archer", "cannon", "crystal"]);
export const TOWER_LEFT_UNLOCK_COST = 50000;
export const FORSAKEN_RUINS_UNLOCK_COST = 45000;

function readRunestone() {
	const stored = window.localStorage.getItem(RUNESTONE_KEY);
	if (stored === null) return 0;

	const balance = Number(stored);
	if (!Number.isSafeInteger(balance) || balance < 0) {
		throw new Error("Saved Runestone balance is invalid.");
	}
	return balance;
}

function getStoredRunestone() {
	const stored = window.localStorage.getItem(RUNESTONE_KEY);
	if (stored !== null) return readRunestone();

	const legacyBalance = window.localStorage.getItem(LEGACY_STAFTOS_KEY);
	if (legacyBalance === null) return 0;
	const balance = Number(legacyBalance);
	if (!Number.isSafeInteger(balance) || balance < 0) {
		throw new Error("Saved Runestone balance is invalid.");
	}
	window.localStorage.setItem(RUNESTONE_KEY, String(balance));
	window.localStorage.removeItem(LEGACY_STAFTOS_KEY);
	return balance;
}

export function getRunestone() {
	return getStoredRunestone();
}

export function awardRunestone(amount) {
	if (!Number.isSafeInteger(amount) || amount <= 0) {
		throw new Error("Runestone rewards must be a positive whole number.");
	}
	const balance = getStoredRunestone() + amount;
	if (!Number.isSafeInteger(balance)) throw new Error("Runestone balance exceeds the supported limit.");
	window.localStorage.setItem(RUNESTONE_KEY, String(balance));
	return balance;
}

export function spendRunestone(amount) {
	if (!Number.isSafeInteger(amount) || amount <= 0) {
		throw new Error("Runestone purchases must be a positive whole number.");
	}
	const balance = getStoredRunestone();
	if (balance < amount) return false;
	window.localStorage.setItem(RUNESTONE_KEY, String(balance - amount));
	return true;
}

export function isTowerLeftUnlocked() {
	return window.localStorage.getItem(TOWER_LEFT_UNLOCKED_KEY) === "true";
}

export function unlockTowerLeft() {
	window.localStorage.setItem(TOWER_LEFT_UNLOCKED_KEY, "true");
}

export function isForsakenRuinsUnlocked() {
	return window.localStorage.getItem(FORSAKEN_RUINS_UNLOCKED_KEY) === "true";
}

export function unlockForsakenRuins() {
	window.localStorage.setItem(FORSAKEN_RUINS_UNLOCKED_KEY, "true");
}

export function isShopTowerUnlocked(towerId) {
	if (!SHOP_TOWER_IDS.has(towerId)) throw new Error("Unknown shop tower.");
	return window.localStorage.getItem(`siege-tower-${towerId}-unlocked`) === "true";
}

export function unlockShopTower(towerId) {
	if (!SHOP_TOWER_IDS.has(towerId)) throw new Error("Unknown shop tower.");
	window.localStorage.setItem(`siege-tower-${towerId}-unlocked`, "true");
}

export function getClearedCampaignMaps() {
	const stored = window.localStorage.getItem(CLEARED_CAMPAIGN_MAPS_KEY);
	if (stored === null) return [];

	let mapIds;
	try {
		mapIds = JSON.parse(stored);
	} catch {
		throw new Error("Saved campaign progress is invalid.");
	}
	if (!Array.isArray(mapIds) || mapIds.some((mapId) => typeof mapId !== "string" || !mapId)) {
		throw new Error("Saved campaign progress is invalid.");
	}
	return [...new Set(mapIds)];
}

export function markCampaignMapCleared(mapId) {
	if (typeof mapId !== "string" || !mapId) {
		throw new Error("A valid campaign map ID is required to save a clear.");
	}
	const clearedMaps = new Set(getClearedCampaignMaps());
	clearedMaps.add(mapId);
	window.localStorage.setItem(CLEARED_CAMPAIGN_MAPS_KEY, JSON.stringify([...clearedMaps]));
}
