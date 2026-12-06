/**
 * Plays frame-based animations from sprite sheets (frames laid out horizontally).
 */
export class Animator {
    /**
     * @param {Object<string, {image: HTMLImageElement, frames: number, fps: number, loop: boolean}>} animations
     */
    constructor(animations) {
        this.animations = animations;
        this.currentName = null;
        this.frameIndex = 0;
        this.elapsed = 0;
    }

    /** Loads every sprite sheet of a character definition. */
    static async load(definition) {
        const animations = {};

        await Promise.all(Object.entries(definition.animations).map(async ([name, data]) => {
            const image = await Animator.loadImage(definition.folder + data.file);
            animations[name] = { image, frames: data.frames, fps: data.fps, loop: data.loop };
        }));

        return new Animator(animations);
    }

    static loadImage(path) {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error(`Could not load image ${path}`));
            image.src = path;
        });
    }

    /** Starts an animation. With force = true it restarts even if it is already playing. */
    play(name, force = false) {
        if (name === this.currentName && !force) return;
        this.currentName = name;
        this.frameIndex = 0;
        this.elapsed = 0;
    }

    /** Total duration of an animation in milliseconds. */
    getDuration(name) {
        const animation = this.animations[name];
        return (animation.frames / animation.fps) * 1000;
    }

    update(deltaMs) {
        const animation = this.animations[this.currentName];
        const frameTime = 1000 / animation.fps;
        this.elapsed += deltaMs;

        while (this.elapsed >= frameTime) {
            this.elapsed -= frameTime;
            this.frameIndex++;

            if (this.frameIndex >= animation.frames) {
                // Looping animations restart, the others hold their last frame
                this.frameIndex = animation.loop ? 0 : animation.frames - 1;
            }
        }
    }

    /** Draws the current frame with its feet anchored at (centerX, bottomY). */
    draw(ctx, centerX, bottomY, facing, scale, offsetX) {
        const animation = this.animations[this.currentName];
        const frameSize = animation.image.height;
        const drawSize = frameSize * scale;

        ctx.save();
        ctx.translate(centerX, bottomY);
        ctx.scale(facing, 1); // facing = -1 mirrors the sprite
        ctx.drawImage(
            animation.image,
            this.frameIndex * frameSize, 0, frameSize, frameSize,
            -drawSize / 2 + offsetX, -drawSize, drawSize, drawSize
        );
        ctx.restore();
    }
}
