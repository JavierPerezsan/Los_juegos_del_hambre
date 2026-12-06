/**
 * Main menu with two screens: the main buttons and the controls/help screen.
 * Works with keyboard (arrows or W/S + Enter) and with the mouse.
 */
export class Menu {
    static BUTTON_WIDTH = 320;
    static BUTTON_HEIGHT = 58;

    static KEY_NAMES = {
        KeyA: "A", KeyD: "D", KeyW: "W", KeyF: "F", KeyK: "K",
        ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑"
    };

    constructor(width, height, audio) {
        this.width = width;
        this.height = height;
        this.audio = audio;
        this.options = [
            { label: "JUGAR", action: "play" },
            { label: "CONTROLES", action: "controls" }
        ];
        this.reset();
    }

    reset() {
        this.screen = "main"; // "main" or "controls"
        this.selected = 0;
    }

    getButtonRect(index) {
        return {
            x: this.width / 2 - Menu.BUTTON_WIDTH / 2,
            y: 300 + index * 80,
            width: Menu.BUTTON_WIDTH,
            height: Menu.BUTTON_HEIGHT
        };
    }

    /**
     * @param {InputController} input
     * @returns {string|null} "play" when the player starts the game
     */
    update(input) {
        if (this.screen === "controls") {
            const goBack = input.wasPressed("Escape") || input.wasPressed("Enter") || input.clicked;
            if (goBack) {
                this.audio.play("menu_select");
                this.screen = "main";
            }
            return null;
        }

        const previous = this.selected;

        if (input.wasPressed("ArrowDown") || input.wasPressed("KeyS")) {
            this.selected = (this.selected + 1) % this.options.length;
        }
        if (input.wasPressed("ArrowUp") || input.wasPressed("KeyW")) {
            this.selected = (this.selected - 1 + this.options.length) % this.options.length;
        }

        const hovered = this.getHoveredIndex(input.mouse);
        if (input.mouseMoved && hovered !== -1) this.selected = hovered;

        if (this.selected !== previous) this.audio.play("menu_move");

        const confirmed = input.wasPressed("Enter") || input.wasPressed("Space") ||
                          (input.clicked && hovered !== -1);
        return confirmed ? this.activate(this.options[this.selected].action) : null;
    }

    getHoveredIndex(mouse) {
        return this.options.findIndex((_, index) => {
            const rect = this.getButtonRect(index);
            return mouse.x >= rect.x && mouse.x <= rect.x + rect.width &&
                   mouse.y >= rect.y && mouse.y <= rect.y + rect.height;
        });
    }

    activate(action) {
        this.audio.play("menu_select");

        if (action === "controls") {
            this.screen = "controls";
            return null;
        }
        return action;
    }

    draw(ctx, players) {
        ctx.fillStyle = "rgba(10, 8, 6, 0.85)";
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.textAlign = "center";

        if (this.screen === "controls") this.drawControls(ctx, players);
        else this.drawMain(ctx);
    }

    drawMain(ctx) {
        ctx.fillStyle = "#ffd23f";
        ctx.font = "bold 66px Arial";
        ctx.fillText("LOS JUEGOS DEL HAMBRE", this.width / 2, 150);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 30px Arial";
        ctx.fillText("lite", this.width / 2, 195);

        this.options.forEach((option, index) => {
            const rect = this.getButtonRect(index);
            const isSelected = index === this.selected;

            ctx.fillStyle = isSelected ? "#ffd23f" : "#3b2d22";
            ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
            ctx.strokeStyle = "#ffd23f";
            ctx.lineWidth = 3;
            ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

            ctx.fillStyle = isSelected ? "#1c1c1c" : "#fff";
            ctx.font = "bold 28px Arial";
            ctx.fillText(option.label, this.width / 2, rect.y + 39);
        });

        ctx.fillStyle = "#bbb";
        ctx.font = "16px Arial";
        ctx.fillText("↑ ↓ para moverte · ENTER para elegir · o usa el ratón", this.width / 2, 520);
    }

    drawControls(ctx, players) {
        ctx.fillStyle = "#ffd23f";
        ctx.font = "bold 46px Arial";
        ctx.fillText("CONTROLES", this.width / 2, 80);

        this.drawPlayerControls(ctx, players[0], this.width / 2 - 270, "Atacar");
        this.drawPlayerControls(ctx, players[1], this.width / 2 + 270, "Atacar");

        ctx.fillStyle = "#fff";
        ctx.font = "18px Arial";
        const rules = [
            "Sin arma pegas cuerpo a cuerpo. Los cofres aparecen en las plataformas: tócalos para abrirlos.",
            "Dentro hay armas con munición limitada (pistola, metralleta, escopeta) o un botiquín.",
            "Gana la ronda quien deje al rival sin vida. Gana la partida el primero en ganar 3 rondas."
        ];
        rules.forEach((rule, index) => ctx.fillText(rule, this.width / 2, 390 + index * 32));

        ctx.fillStyle = "#bbb";
        ctx.font = "16px Arial";
        ctx.fillText("ESC o ENTER para volver · En partida, ESC vuelve al menú · M silencia el sonido", this.width / 2, 540);
    }

    drawPlayerControls(ctx, player, centerX, attackLabel) {
        const names = Menu.KEY_NAMES;
        const { left, right, jump, attack } = player.controls;

        ctx.fillStyle = "#fff";
        ctx.font = "bold 28px Arial";
        ctx.fillText(player.name, centerX, 150);
        ctx.font = "22px Arial";
        ctx.fillText(`Mover: ${names[left]} / ${names[right]}`, centerX, 200);
        ctx.fillText(`Saltar: ${names[jump]}`, centerX, 240);
        ctx.fillText(`${attackLabel}: ${names[attack]}`, centerX, 280);
    }
}
