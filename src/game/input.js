import { GAME_HEIGHT, GAME_WIDTH } from "./config.js";
import { clamp } from "./utils.js";

export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointerActive = false;
    this.pointerX = GAME_WIDTH / 2;
    this.pointerY = GAME_HEIGHT - 120;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  mount() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
  }

  onKeyDown(event) {
    this.keys.add(event.code);
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
  }

  onPointerDown(event) {
    this.pointerActive = true;
    this.setPointerFromEvent(event);
  }

  onPointerMove(event) {
    if (!this.pointerActive) {
      return;
    }
    this.setPointerFromEvent(event);
  }

  onPointerUp() {
    this.pointerActive = false;
  }

  setPointerFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    this.pointerX = clamp((event.clientX - rect.left) * scaleX, 0, GAME_WIDTH);
    this.pointerY = clamp((event.clientY - rect.top) * scaleY, 0, GAME_HEIGHT);
  }

  getAxis() {
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA");
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD");
    const up = this.keys.has("ArrowUp") || this.keys.has("KeyW");
    const down = this.keys.has("ArrowDown") || this.keys.has("KeyS");

    return {
      x: (right ? 1 : 0) - (left ? 1 : 0),
      y: (down ? 1 : 0) - (up ? 1 : 0),
    };
  }

  isFiring() {
    return this.keys.has("Space") || this.pointerActive;
  }

  isPausePressed() {
    return this.keys.has("KeyP");
  }

  isConfirmPressed() {
    return this.keys.has("Enter");
  }
}

