/**
 * Static data of every map: name, colors and platforms.
 * The first platform of each map is always the main floor.
 */
export const maps = {
    forest: {
        name: "El Bosque",
        sky: ["#8fd3ff", "#cfeec0"],
        color: "#6b4226",
        platforms: [
            { x: 0, y: 550, width: 1200, height: 50 },
            { x: 150, y: 400, width: 200, height: 20 },
            { x: 850, y: 400, width: 200, height: 20 },
            { x: 500, y: 300, width: 200, height: 20 }
        ]
    },

    desert: {
        name: "El Desierto",
        sky: ["#ffd27a", "#f6e6b4"],
        color: "#a8672a",
        platforms: [
            { x: 0, y: 550, width: 1200, height: 50 },
            { x: 400, y: 450, width: 350, height: 20 },
            { x: 150, y: 300, width: 200, height: 20 },
            { x: 850, y: 300, width: 200, height: 20 }
        ]
    },

    snow: {
        name: "La Nieve",
        sky: ["#b8d8f0", "#f2f8ff"],
        color: "#5f7fa0",
        platforms: [
            { x: 0, y: 550, width: 1200, height: 50 },
            { x: 100, y: 400, width: 250, height: 20 },
            { x: 850, y: 400, width: 250, height: 20 },
            { x: 475, y: 250, width: 250, height: 20 }
        ]
    }
};

/**
 * Draws the current map and handles collisions between players and platforms.
 */
export class MapManager {
    constructor() {
        this.keys = Object.keys(maps);
        this.current = maps[this.keys[0]];
    }

    /** Picks a map by round number, cycling through all of them. */
    loadForRound(roundNumber) {
        this.current = maps[this.keys[(roundNumber - 1) % this.keys.length]];
    }

    get name() {
        return this.current.name;
    }

    get platforms() {
        return this.current.platforms;
    }

    get groundY() {
        return this.current.platforms[0].y;
    }

    /** Random point on top of a random platform, used to place chests. */
    getRandomSpot(objectWidth) {
        const platform = this.platforms[Math.floor(Math.random() * this.platforms.length)];
        const margin = 30;
        const x = platform.x + margin + Math.random() * (platform.width - objectWidth - margin * 2);
        return { x, y: platform.y };
    }

    /** Lands the player on a platform if it is falling onto it from above (one-way platforms). */
    resolveCollisions(player) {
        for (const platform of this.platforms) {
            const overlapsX = player.x < platform.x + platform.width &&
                              player.x + player.width > platform.x;
            const wasAbove = player.previousY + player.height <= platform.y + 1;
            const isCrossingTop = player.bottom >= platform.y;

            if (overlapsX && wasAbove && isCrossingTop && player.velocityY >= 0) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.onGround = true;
            }
        }
    }

    draw(ctx, width, height) {
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, this.current.sky[0]);
        gradient.addColorStop(1, this.current.sky[1]);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        for (const platform of this.platforms) {
            ctx.fillStyle = this.current.color;
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

            // Lighter strip on top to give some depth
            ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ctx.fillRect(platform.x, platform.y, platform.width, 4);
        }
    }
}
