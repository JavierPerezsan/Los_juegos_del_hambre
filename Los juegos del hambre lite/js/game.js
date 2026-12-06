import { MapManager } from "./map.js";
import { Player, CHARACTER_DEFINITIONS } from "./player.js";
import { Animator } from "./animator.js";
import { BulletManager } from "./weapon.js";
import { ChestManager } from "./chest.js";
import { InputController } from "./input.js";
import { Menu } from "./menu.js";
import { Hud } from "./hud.js";
import { AudioManager } from "./audio.js";

/** All the states the game can be in. */
const GameState = Object.freeze({
    MENU: "menu",
    COUNTDOWN: "countdown",
    PLAYING: "playing",
    ROUND_END: "roundEnd",
    GAME_OVER: "gameOver"
});

/**
 * Main class: connects all the managers and runs the game loop.
 */
export class Game {
    static WIDTH = 1200;
    static HEIGHT = 600;
    static ROUNDS_TO_WIN = 3;
    static COUNTDOWN_TIME = 1800;
    static ROUND_END_TIME = 2500;
    static NOTICE_TIME = 2500;

    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        canvas.width = Game.WIDTH;
        canvas.height = Game.HEIGHT;

        this.state = GameState.MENU;
        this.stateTimer = 0;
        this.roundNumber = 1;
        this.roundWinner = null;
        this.matchWinner = null;
        this.notices = [];
        this.lastTime = 0;

        this.input = new InputController(canvas);
        this.audio = new AudioManager();
        this.map = new MapManager();
        this.bullets = new BulletManager(Game.WIDTH);
        this.chests = new ChestManager(this.audio);
        this.hud = new Hud(Game.WIDTH, Game.HEIGHT);
        this.menu = new Menu(Game.WIDTH, Game.HEIGHT, this.audio);
        this.players = [];
    }

    /** Loads the sprites, prepares the menu and starts the loop. */
    async init() {
        this.players = await Promise.all(
            CHARACTER_DEFINITIONS.map(async (definition) => new Player(definition, await Animator.load(definition), this.audio))
        );

        this.returnToMenu();
        requestAnimationFrame((time) => this.loop(time));
    }

    // ---------- Game flow ----------

    startMatch() {
        this.roundNumber = 1;
        this.matchWinner = null;
        this.players.forEach((player) => { player.roundsWon = 0; });
        this.startRound();
    }

    startRound() {
        this.map.loadForRound(this.roundNumber);
        this.bullets.clear();
        this.chests.reset(this.map);
        this.notices = [];
        this.roundWinner = null;
        this.players.forEach((player) => player.prepareRound(this.map.groundY));
        this.setState(GameState.COUNTDOWN);
    }

    returnToMenu() {
        this.startMatch();
        this.chests.chests = []; // No chests behind the menu
        this.menu.reset();
        this.setState(GameState.MENU);
    }

    setState(state) {
        this.state = state;
        this.stateTimer = 0;
        this.updateMusic();
    }

    /** Menu music in the menu, combat music during the match, silence on the final screen. */
    updateMusic() {
        if (this.state === GameState.MENU) this.audio.playMusic("menu");
        else if (this.state === GameState.GAME_OVER) this.audio.playMusic(null);
        else this.audio.playMusic("combat");
    }

    checkRoundEnd() {
        const [first, second] = this.players;
        if (first.isAlive && second.isAlive) return;

        // If both die at the same time nobody scores
        this.roundWinner = first.isAlive ? first : second.isAlive ? second : null;
        if (this.roundWinner) {
            this.roundWinner.roundsWon++;
            this.audio.play("round_win");
        }

        this.setState(GameState.ROUND_END);
    }

    finishRound() {
        const champion = this.players.find((player) => player.roundsWon >= Game.ROUNDS_TO_WIN);

        if (champion) {
            this.matchWinner = champion;
            this.audio.play("match_win");
            this.setState(GameState.GAME_OVER);
        } else {
            this.roundNumber++;
            this.startRound();
        }
    }

    addNotice(text) {
        this.notices.push({ text, timer: Game.NOTICE_TIME });
    }

    // ---------- Loop ----------

    loop(time) {
        const deltaMs = Math.min(time - this.lastTime, 50); // Avoid huge jumps after switching tabs
        this.lastTime = time;

        this.update(deltaMs);
        this.draw();
        this.input.endFrame();

        requestAnimationFrame((nextTime) => this.loop(nextTime));
    }

    update(deltaMs) {
        this.stateTimer += deltaMs;

        if (this.input.wasPressed("KeyM")) this.audio.toggleMute();

        // ESC leaves the match at any moment (inside the menu it has its own use)
        const isInMatch = this.state !== GameState.MENU;
        if (isInMatch && this.input.wasPressed("Escape")) {
            this.returnToMenu();
            return;
        }

        switch (this.state) {
            case GameState.MENU:
                this.updateFighters(deltaMs, false);
                if (this.menu.update(this.input) === "play") this.startMatch();
                break;

            case GameState.COUNTDOWN:
                this.updateFighters(deltaMs, false);
                if (this.stateTimer >= Game.COUNTDOWN_TIME) {
                    this.audio.play("fight_start");
                    this.setState(GameState.PLAYING);
                }
                break;

            case GameState.PLAYING:
                this.updateFighters(deltaMs, true);
                this.bullets.update(deltaMs, this.players);
                this.chests.update(deltaMs, this.players, this.map, (text) => this.addNotice(text));
                this.updateNotices(deltaMs);
                this.checkRoundEnd();
                break;

            case GameState.ROUND_END:
                this.updateFighters(deltaMs, false);
                this.bullets.update(deltaMs, this.players);
                this.updateNotices(deltaMs);
                if (this.stateTimer >= Game.ROUND_END_TIME) this.finishRound();
                break;

            case GameState.GAME_OVER:
                this.updateFighters(deltaMs, false);
                if (this.input.wasPressed("Enter")) this.startMatch();
                break;
        }
    }

    /** @param {boolean} acceptInput  False while the players must stay still */
    updateFighters(deltaMs, acceptInput) {
        this.players.forEach((player, index) => {
            const opponent = this.players[1 - index];

            if (acceptInput) player.readInput(this.input);
            else player.clearInput();

            player.update(deltaMs, Game.WIDTH);
            this.map.resolveCollisions(player);
            player.tryAttack({ bullets: this.bullets, opponent });
        });
    }

    updateNotices(deltaMs) {
        this.notices.forEach((notice) => { notice.timer -= deltaMs; });
        this.notices = this.notices.filter((notice) => notice.timer > 0);
    }

    // ---------- Drawing ----------

    draw() {
        this.map.draw(this.ctx, Game.WIDTH, Game.HEIGHT);
        this.chests.draw(this.ctx);
        this.players.forEach((player) => player.draw(this.ctx));
        this.bullets.draw(this.ctx);

        if (this.state === GameState.MENU) {
            this.menu.draw(this.ctx, this.players);
            return;
        }

        this.hud.drawGameplay(this.ctx, this.players, this.roundNumber, this.map.name, Game.ROUNDS_TO_WIN);
        this.hud.drawNotices(this.ctx, this.notices);
        this.drawStateMessage();
        if (this.audio.isMuted) this.hud.drawMutedIndicator(this.ctx);
    }

    drawStateMessage() {
        switch (this.state) {
            case GameState.COUNTDOWN:
                this.hud.drawMessage(
                    this.ctx,
                    this.stateTimer < Game.COUNTDOWN_TIME * 0.6 ? `Ronda ${this.roundNumber}` : "¡PELEA!"
                );
                break;

            case GameState.ROUND_END:
                this.hud.drawMessage(
                    this.ctx,
                    this.roundWinner ? `${this.roundWinner.name} gana la ronda` : "¡Empate!"
                );
                break;

            case GameState.GAME_OVER:
                this.hud.drawMessage(
                    this.ctx,
                    `${this.matchWinner.name} gana la partida`,
                    "ENTER para jugar otra vez · ESC para el menú"
                );
                break;
        }
    }
}
