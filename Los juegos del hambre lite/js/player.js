import { Weapon } from "./weapon.js";

/**
 * Data of each playable character: sprites, controls and stats.
 * Both characters have a melee animation and a shooting animation.
 */
export const CHARACTER_DEFINITIONS = [
    {
        name: "Jugador 1",
        folder: "assets/characters/player1/",
        spawnX: 100,
        facing: 1,
        drawOffsetX: 11,
        speed: 5,
        jumpForce: 13,
        muzzle: { x: 45, y: 50 },
        meleeRange: 60,
        meleeHitDelay: 120,
        controls: { left: "KeyA", right: "KeyD", jump: "KeyW", attack: "KeyF" },
        animations: {
            idle:  { file: "Idle.png",     frames: 6,  fps: 8,  loop: true },
            run:   { file: "Run.png",      frames: 10, fps: 14, loop: true },
            jump:  { file: "Jump.png",     frames: 10, fps: 12, loop: false },
            melee: { file: "Attack_1.png", frames: 3,  fps: 12, loop: false },
            shoot: { file: "Shot.png",     frames: 4,  fps: 16, loop: false },
            hurt:  { file: "Hurt.png",     frames: 5,  fps: 18, loop: false },
            dead:  { file: "Dead.png",     frames: 5,  fps: 8,  loop: false }
        }
    },
    {
        name: "Jugador 2",
        folder: "assets/characters/player2/",
        spawnX: 1060,
        facing: -1,
        drawOffsetX: 5,
        speed: 5.5,
        jumpForce: 13,
        muzzle: { x: 40, y: 55 },
        meleeRange: 70,
        meleeHitDelay: 220,
        controls: { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", attack: "KeyK" },
        animations: {
            idle:  { file: "Idle.png",     frames: 7,  fps: 8,  loop: true },
            run:   { file: "Run.png",      frames: 10, fps: 14, loop: true },
            jump:  { file: "Jump.png",     frames: 10, fps: 12, loop: false },
            melee: { file: "Attack_1.png", frames: 6,  fps: 14, loop: false },
            shoot: { file: "Attack_2.png", frames: 4,  fps: 14, loop: false },
            hurt:  { file: "Hurt.png",     frames: 4,  fps: 16, loop: false },
            dead:  { file: "Dead.png",     frames: 5,  fps: 8,  loop: false }
        }
    }
];

/**
 * A fighter controlled from the keyboard: physics, health, weapon and animation.
 */
export class Player {
    static WIDTH = 40;
    static HEIGHT = 88;
    static SPRITE_SCALE = 1.25;
    static GRAVITY = 0.5;
    static HURT_DURATION = 250;
    static MAX_HEALTH = 100;

    /**
     * @param {Object} definition  One entry of CHARACTER_DEFINITIONS
     * @param {Animator} animator
     * @param {AudioManager} audio
     */
    constructor(definition, animator, audio) {
        this.definition = definition;
        this.name = definition.name;
        this.controls = definition.controls;
        this.animator = animator;
        this.audio = audio;

        this.width = Player.WIDTH;
        this.height = Player.HEIGHT;
        this.maxHealth = Player.MAX_HEALTH;
        this.roundsWon = 0;

        this.reset();
    }

    /** Puts the player back at its spawn point with full health and no weapon. */
    reset() {
        this.x = this.definition.spawnX;
        this.y = 0;
        this.previousY = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.health = this.maxHealth;
        this.facing = this.definition.facing;
        this.weapon = new Weapon("fists");

        this.moveDirection = 0;
        this.wantsJump = false;
        this.wantsAttack = false;

        this.attackCooldown = 0;
        this.attackTimer = 0;
        this.hurtTimer = 0;
        this.pendingHitTimer = 0;
        this.target = null;
        this.animator.play("idle");
    }

    prepareRound(groundY) {
        this.reset();
        this.y = groundY - this.height;
        this.previousY = this.y;
    }

    get isAlive() {
        return this.health > 0;
    }

    get centerX() {
        return this.x + this.width / 2;
    }

    get bottom() {
        return this.y + this.height;
    }

    /** Reads the keyboard and stores what the player wants to do this frame. */
    readInput(input) {
        const { left, right, jump, attack } = this.controls;
        this.moveDirection = (input.isDown(right) ? 1 : 0) - (input.isDown(left) ? 1 : 0);
        this.wantsJump = input.isDown(jump);
        this.wantsAttack = input.isDown(attack);
    }

    clearInput() {
        this.moveDirection = 0;
        this.wantsJump = false;
        this.wantsAttack = false;
    }

    update(deltaMs, worldWidth) {
        const scale = deltaMs / (1000 / 60);
        const wasOnGround = this.onGround;

        this.attackCooldown = Math.max(0, this.attackCooldown - deltaMs);
        this.attackTimer = Math.max(0, this.attackTimer - deltaMs);
        this.hurtTimer = Math.max(0, this.hurtTimer - deltaMs);

        if (this.isAlive) {
            if (this.moveDirection !== 0) {
                this.facing = this.moveDirection;
                this.x += this.moveDirection * this.definition.speed * scale;
            }

            if (this.wantsJump && this.onGround) {
                this.velocityY = -this.definition.jumpForce;
                this.onGround = false;
                this.audio.play("jump");
            }
        }

        this.x = Math.min(Math.max(this.x, 0), worldWidth - this.width);

        this.previousY = this.y;
        this.velocityY += Player.GRAVITY * scale;
        this.y += this.velocityY * scale;
        this.onGround = false; // The map sets it back to true when landing

        this.updatePendingHit(deltaMs);
        this.updateAnimation(deltaMs, wasOnGround && this.velocityY >= 0);
    }

    updateAnimation(deltaMs, isGrounded) {
        let name = "idle";

        if (!this.isAlive) name = "dead";
        else if (this.hurtTimer > 0) name = "hurt";
        else if (this.attackTimer > 0) name = this.attackAnimation;
        else if (!isGrounded) name = "jump";
        else if (this.moveDirection !== 0) name = "run";

        this.animator.play(name);
        this.animator.update(deltaMs);
    }

    /** Animation used by the current weapon. */
    get attackAnimation() {
        return this.weapon.isRanged ? "shoot" : "melee";
    }

    // ---------- Combat ----------

    /**
     * Attacks if the player asks for it and the weapon is ready.
     * @param {{bullets: BulletManager, opponent: Player}} context
     */
    tryAttack(context) {
        if (!this.isAlive || !this.wantsAttack || this.attackCooldown > 0) return;

        const weapon = this.weapon;
        const animationName = this.attackAnimation;

        this.attackCooldown = weapon.cooldown;
        this.attackTimer = Math.min(this.animator.getDuration(animationName), weapon.cooldown);
        this.animator.play(animationName, true);

        if (weapon.isRanged) this.shoot(context.bullets);
        else this.startMelee(context.opponent);
    }

    shoot(bullets) {
        const { x: muzzleX, y: muzzleY } = this.definition.muzzle;

        bullets.spawn(
            this.centerX + this.facing * muzzleX,
            this.bottom - muzzleY,
            this.facing,
            this,
            this.weapon
        );

        this.audio.play(this.weapon.sound);

        this.weapon.ammo--;
        if (this.weapon.isEmpty) {
            this.weapon = new Weapon("fists"); // Out of ammo
            this.audio.play("empty");
        }
    }

    /** The hit lands after a short delay so it matches the animation. */
    startMelee(opponent) {
        this.target = opponent;
        this.pendingHitTimer = this.definition.meleeHitDelay;
    }

    updatePendingHit(deltaMs) {
        if (this.pendingHitTimer <= 0) return;

        this.pendingHitTimer -= deltaMs;
        if (this.pendingHitTimer <= 0) this.resolveMelee();
    }

    resolveMelee() {
        if (!this.isAlive || !this.target) return;

        const range = this.definition.meleeRange;
        const hitLeft = this.facing === 1 ? this.centerX : this.centerX - range - this.width / 2;
        const hitRight = hitLeft + range + this.width / 2;

        const target = this.target;
        const overlapsX = hitLeft < target.x + target.width && hitRight > target.x;
        const overlapsY = this.y < target.bottom && this.bottom > target.y;

        if (overlapsX && overlapsY) {
            this.audio.play("punch");
            target.takeDamage(Weapon.CATALOG.fists.damage);
        }
    }

    equip(weapon) {
        this.weapon = weapon;
    }

    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }

    takeDamage(amount) {
        if (!this.isAlive) return;

        this.health = Math.max(0, this.health - amount);
        this.hurtTimer = Player.HURT_DURATION;
        this.audio.play(this.isAlive ? "hurt" : "death");
    }

    draw(ctx) {
        this.animator.draw(
            ctx,
            this.centerX,
            this.bottom,
            this.facing,
            Player.SPRITE_SCALE,
            this.definition.drawOffsetX
        );
    }
}
