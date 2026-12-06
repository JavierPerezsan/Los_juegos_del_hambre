import { Weapon } from "./weapon.js";

/**
 * A chest lying on a platform. Touching it gives the player a random reward.
 */
export class Chest {
    static WIDTH = 44;
    static HEIGHT = 34;
    static OPEN_TIME = 500;

    // Possible rewards. A higher weight means it appears more often.
    static LOOT = [
        { type: "weapon", key: "pistol", weight: 3 },
        { type: "weapon", key: "machinegun", weight: 2 },
        { type: "weapon", key: "shotgun", weight: 2 },
        { type: "medkit", weight: 2 }
    ];
    static MEDKIT_HEAL = 35;

    constructor(x, platformY) {
        this.x = x;
        this.y = platformY - Chest.HEIGHT;
        this.width = Chest.WIDTH;
        this.height = Chest.HEIGHT;
        this.isOpen = false;
        this.openTimer = 0;
        this.remove = false;
    }

    /** Chooses a reward using the weights of the loot table. */
    static rollLoot() {
        const totalWeight = Chest.LOOT.reduce((sum, loot) => sum + loot.weight, 0);
        let roll = Math.random() * totalWeight;

        for (const loot of Chest.LOOT) {
            roll -= loot.weight;
            if (roll <= 0) return loot;
        }
        return Chest.LOOT[0];
    }

    isTouching(player) {
        return this.x < player.x + player.width &&
               this.x + this.width > player.x &&
               this.y < player.bottom &&
               this.y + this.height > player.y;
    }

    /** Gives the reward to the player and returns a message to show on screen. */
    open(player, audio) {
        this.isOpen = true;
        this.openTimer = Chest.OPEN_TIME;

        const loot = Chest.rollLoot();
        if (loot.type === "medkit") {
            audio.play("medkit");
            player.heal(Chest.MEDKIT_HEAL);
            return `${player.name} encuentra un botiquín (+${Chest.MEDKIT_HEAL} vida)`;
        }

        audio.play("chest_open");
        const weapon = new Weapon(loot.key);
        player.equip(weapon);
        return `${player.name} consigue: ${weapon.name}`;
    }

    update(deltaMs) {
        if (!this.isOpen) return;

        this.openTimer -= deltaMs;
        if (this.openTimer <= 0) this.remove = true;
    }

    draw(ctx) {
        const { x, y, width, height } = this;

        // Body
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(x, y + 12, width, height - 12);
        ctx.fillStyle = "#5e3a17";
        ctx.fillRect(x, y + 20, width, 4);

        // Lid: closed on the body, lifted when open
        const lidY = this.isOpen ? y - 8 : y;
        ctx.fillStyle = "#a36d33";
        ctx.fillRect(x - 2, lidY, width + 4, 12);

        if (this.isOpen) {
            ctx.fillStyle = "rgba(255, 230, 120, 0.8)";
            ctx.fillRect(x + 6, y + 6, width - 12, 8);
        } else {
            // Gold lock
            ctx.fillStyle = "#ffd23f";
            ctx.fillRect(x + width / 2 - 5, y + 8, 10, 12);
        }

        ctx.strokeStyle = "#2b1a0a";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y + 12, width, height - 12);
        ctx.strokeRect(x - 2, lidY, width + 4, 12);
    }
}

/**
 * Spawns chests over time on the platforms and gives them to the players that touch them.
 */
export class ChestManager {
    static MAX_CHESTS = 2;
    static SPAWN_INTERVAL = 6000;

    constructor(audio) {
        this.audio = audio;
        this.chests = [];
        this.spawnTimer = 0;
    }

    /** Called at the start of every round. */
    reset(map) {
        this.chests = [];
        this.spawnTimer = 0;
        this.spawn(map);
    }

    spawn(map) {
        if (this.chests.length >= ChestManager.MAX_CHESTS) return;

        const spot = map.getRandomSpot(Chest.WIDTH);
        this.chests.push(new Chest(spot.x, spot.y));
    }

    /**
     * @param {Player[]} players
     * @param {MapManager} map
     * @param {Function} notify  Called with a message when a chest is opened
     */
    update(deltaMs, players, map, notify) {
        this.spawnTimer += deltaMs;
        if (this.spawnTimer >= ChestManager.SPAWN_INTERVAL) {
            this.spawnTimer = 0;
            this.spawn(map);
        }

        for (const chest of this.chests) {
            chest.update(deltaMs);
            if (chest.isOpen) continue;

            const opener = players.find((player) => player.isAlive && chest.isTouching(player));
            if (opener) notify(chest.open(opener, this.audio));
        }

        this.chests = this.chests.filter((chest) => !chest.remove);
    }

    draw(ctx) {
        this.chests.forEach((chest) => chest.draw(ctx));
    }
}
