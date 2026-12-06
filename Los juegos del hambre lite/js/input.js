/**
 * Keeps track of keyboard and mouse state.
 * Uses event.code so the controls work with any keyboard layout.
 */
export class InputController {
    static BLOCKED_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];

    constructor(canvas) {
        this.canvas = canvas;
        this.pressedKeys = new Set();
        this.justPressedKeys = new Set();
        this.mouse = { x: -1, y: -1 };
        this.mouseMoved = false;
        this.clicked = false;

        window.addEventListener("keydown", (event) => this.handleKeyDown(event));
        window.addEventListener("keyup", (event) => this.pressedKeys.delete(event.code));
        canvas.addEventListener("mousemove", (event) => this.handleMouseMove(event));
        canvas.addEventListener("click", (event) => {
            this.handleMouseMove(event);
            this.clicked = true;
        });
    }

    handleKeyDown(event) {
        if (InputController.BLOCKED_KEYS.includes(event.code)) event.preventDefault();

        if (!event.repeat) this.justPressedKeys.add(event.code);
        this.pressedKeys.add(event.code);
    }

    /** Converts the mouse position to canvas coordinates (the canvas is scaled with CSS). */
    handleMouseMove(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
        this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
        this.mouseMoved = true;
    }

    /** True while the key is held down. */
    isDown(code) {
        return this.pressedKeys.has(code);
    }

    /** True only during the frame in which the key was pressed. */
    wasPressed(code) {
        return this.justPressedKeys.has(code);
    }

    /** Must be called once at the end of every frame. */
    endFrame() {
        this.justPressedKeys.clear();
        this.mouseMoved = false;
        this.clicked = false;
    }
}
