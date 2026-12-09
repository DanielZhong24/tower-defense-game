const LEVEL_RANGES = [108, 216, 324, 432, 540];
const LEVEL_FIRE_INTERVALS = [800, 750, 700, 650, 600];

const TOWER_DEFINITIONS = [
	{
		id: "stone",
		name: "Stone Tower",
		description: "Hurls heavy rocks down the enemy path.",
		unlockCost: 100,
		projectile: "rock",
		costs: [200, 400, 1000, 3500, 5200],
		damage: [30, 50, 80, 100, 150],
	},
	{
		id: "archer",
		name: "Archer Tower",
		description: "A quick, precise tower that fires arrows from farther away than other towers.",
		unlockCost: 200,
		projectile: "arrow",
		ranges: [216, 324, 432, 540, 648],
		costs: [300, 900, 2400, 4000, 5000],
		damage: [20, 40, 60, 90, 120],
	},
	{
		id: "cannon",
		name: "Cannon Tower",
		description: "Blasts enemies with powerful cannon shots.",
		unlockCost: 250,
		projectile: "cannonball",
		costs: [500, 1500, 3000, 4500, 5400],
		damage: [70, 90, 120, 150, 200],
	},
	{
		id: "crystal",
		name: "Crystal Tower",
		description: "Channels crystal energy into focused attacks.",
		unlockCost: 400,
		projectile: "crystal",
		costs: [600, 1200, 2400, 4800, 5600],
		damage: [50, 90, 150, 175, 200],
	},
].map((definition) => ({
	...definition,
	levels: definition.costs.map((cost, index) => ({
		sprite: `./sprites/new-towers/${definition.id}_tower_level_${index + 1}.png`,
		cost,
		damage: definition.damage[index],
		range: definition.ranges?.[index] ?? LEVEL_RANGES[index],
		fireInterval: LEVEL_FIRE_INTERVALS[index],
	})),
}));

export function getShopTowerDefinitions() {
	return TOWER_DEFINITIONS;
}

export function getShopTowerDefinition(towerId) {
	return TOWER_DEFINITIONS.find((tower) => tower.id === towerId);
}
