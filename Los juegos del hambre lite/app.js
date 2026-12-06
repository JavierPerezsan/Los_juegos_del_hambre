import { Game } from "./js/game.js";

const canvas = document.getElementById("game");

new Game(canvas).init().catch((error) => {
    console.error(error);
    document.body.insertAdjacentHTML(
        "beforeend",
        "<p style='color:#fff;font-family:Arial'>No se pudo cargar el juego. Abre la carpeta con un servidor local (por ejemplo la extensión Live Server de VS Code).</p>"
    );
});
