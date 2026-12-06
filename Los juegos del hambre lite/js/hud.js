/**
 * Draws everything that is not part of the world: health bars, score, weapons and messages.
 */
export class Hud {
    constructor(width, height) {
        this.width = width;
        this.height = height;
    }

    drawGameplay(ctx, players, roundNumber, mapName, roundsToWin) {
        this.drawPlayerPanel(ctx, players[0], 20, false, roundsToWin);
        this.drawPlayerPanel(ctx, players[1], this.width - 20 - 300, true, roundsToWin);

        ctx.textAlign = "center";
        ctx.fillStyle = "#1c1c1c";
        ctx.font = "bold 22px Arial";
        ctx.fillText(`Ronda ${roundNumber}`, this.width / 2, 32);
        ctx.font = "16px Arial";
        ctx.fillText(mapName, this.width / 2, 54);
    }

    drawPlayerPanel(ctx, player, x, alignRight, roundsToWin) {
        const barWidth = 300;
        const ratio = player.health / player.maxHealth;
        const textX = alignRight ? x + barWidth : x;

        ctx.textAlign = alignRight ? "right" : "left";
        ctx.fillStyle = "#1c1c1c";
        ctx.font = "bold 18px Arial";
        ctx.fillText(player.name, textX, 18);

        // Health bar
        ctx.fillStyle = "#3a3a3a";
        ctx.fillRect(x, 24, barWidth, 20);
        ctx.fillStyle = ratio > 0.5 ? "#3ecf4a" : ratio > 0.25 ? "#f0b429" : "#e63946";
        const fillWidth = barWidth * ratio;
        ctx.fillRect(alignRight ? x + barWidth - fillWidth : x, 24, fillWidth, 20);
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 24, barWidth, 20);

        // One circle per round needed to win; filled when already won
        for (let i = 0; i < roundsToWin; i++) {
            const circleX = alignRight ? x + barWidth - 10 - i * 24 : x + 10 + i * 24;
            ctx.beginPath();
            ctx.arc(circleX, 62, 8, 0, Math.PI * 2);
            ctx.fillStyle = i < player.roundsWon ? "#ffd23f" : "rgba(0, 0, 0, 0.25)";
            ctx.fill();
            ctx.stroke();
        }

        // Current weapon
        ctx.fillStyle = "#1c1c1c";
        ctx.font = "bold 16px Arial";
        ctx.fillText(player.weapon.label, textX, 92);
    }

    /** Temporary messages, for example "Jugador 1 consigue: Pistola". */
    drawNotices(ctx, notices) {
        ctx.textAlign = "center";
        ctx.font = "bold 20px Arial";

        notices.forEach((notice, index) => {
            const y = 120 + index * 30;
            const textWidth = ctx.measureText(notice.text).width;

            ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
            ctx.fillRect(this.width / 2 - textWidth / 2 - 12, y - 22, textWidth + 24, 30);
            ctx.fillStyle = "#ffd23f";
            ctx.fillText(notice.text, this.width / 2, y);
        });
    }

    drawMutedIndicator(ctx) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#1c1c1c";
        ctx.font = "bold 16px Arial";
        ctx.fillText("Sonido desactivado (M)", this.width - 20, this.height - 14);
    }

    /** Big centered message with an optional smaller line below. */
    drawMessage(ctx, title, subtitle = "") {
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 6;
        ctx.font = "bold 64px Arial";
        ctx.strokeText(title, this.width / 2, this.height / 2 - 20);
        ctx.fillText(title, this.width / 2, this.height / 2 - 20);

        if (subtitle) {
            ctx.font = "bold 26px Arial";
            ctx.lineWidth = 4;
            ctx.strokeText(subtitle, this.width / 2, this.height / 2 + 30);
            ctx.fillText(subtitle, this.width / 2, this.height / 2 + 30);
        }
    }
}
