/**
 * A weapon the player can hold. Melee weapons have infinite uses,
 * ranged weapons shoot bullets and run out of ammo.
 */
export class Weapon {
    static CATALOG = {
        fists:      { name: "Puños",       ranged: false, damage: 10, cooldown: 450, ammo: Infinity, sound: "punch" },
        pistol:     { name: "Pistola",     ranged: true,  damage: 12, cooldown: 400, ammo: 10, bulletSpeed: 12, bulletSize: 14, color: "#ffe14d", sound: "shot_pistol" },
        machinegun: { name: "Metralleta",  ranged: true,  damage: 6,  cooldown: 120, ammo: 30, bulletSpeed: 15, bulletSize: 10, color: "#ff9f43", sound: "shot_machinegun" },
        shotgun:    { name: "Escopeta",    ranged: true,  damage: 28, cooldown: 900, ammo: 4,  bulletSpeed: 10, bulletSize: 24, color: "#ff5e5e", sound: "shot_shotgun" }
    };

    constructor(key) {
        const data = Weapon.CATALOG[key];

        this.key = key;
        this.name = data.name;
        this.isRanged = data.ranged;
        this.damage = data.damage;
        this.cooldown = data.cooldown;
        this.ammo = data.ammo;
        this.bulletSpeed = data.bulletSpeed;
        this.bulletSize = data.bulletSize;
        this.color = data.color;
        this.sound = data.sound; // Name of the shot sound in AudioManager
    }

    get isEmpty() {
        return this.ammo <= 0;
    }

    /** Text shown in the HUD, for example "Pistola x8". */
    get label() {
        return this.isRanged ? `${this.name} x${this.ammo}` : this.name;
    }
}

/**
 * A projectile that travels horizontally until it hits someone or leaves the screen.
 */
export class Bullet {
    constructor(x, y, direction, owner, weapon) {
        this.x = x;
        this.y = y;
        this.width = weapon.bulletSize;
        this.height = 5;
        this.speed = weapon.bulletSpeed;
        this.direction = direction;
        this.owner = owner;
        this.damage = weapon.damage;
        this.color = weapon.color;
        this.active = true;
    }

    update(deltaScale) {
        this.x += this.speed * this.direction * deltaScale;
    }

    isOutOfBounds(worldWidth) {
        return this.x + this.width < 0 || this.x > worldWidth;
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.fillRect(this.x, this.y + 1, this.width, 2);
    }
}

/**
 * Creates, moves, draws and removes bullets, and applies their damage.
 */
export class BulletManager {
    constructor(worldWidth) {
        this.worldWidth = worldWidth;
        this.bullets = [];
    }

    spawn(x, y, direction, owner, weapon) {
        this.bullets.push(new Bullet(x, y, direction, owner, weapon));
    }

    clear() {
        this.bullets = [];
    }

    update(deltaMs, players) {
        const scale = deltaMs / (1000 / 60);

        for (const bullet of this.bullets) {
            bullet.update(scale);

            for (const player of players) {
                if (player === bullet.owner || !player.isAlive) continue;

                if (this.isColliding(bullet, player)) {
                    player.takeDamage(bullet.damage);
                    bullet.active = false; // A bullet only hits once
                    break;
                }
            }

            if (bullet.isOutOfBounds(this.worldWidth)) bullet.active = false;
        }

        this.bullets = this.bullets.filter((bullet) => bullet.active);
    }

    isColliding(bullet, player) {
        return bullet.x < player.x + player.width &&
               bullet.x + bullet.width > player.x &&
               bullet.y < player.bottom &&
               bullet.y + bullet.height > player.y;
    }

    draw(ctx) {
        this.bullets.forEach((bullet) => bullet.draw(ctx));
    }
}
