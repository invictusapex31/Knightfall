import Phaser from 'phaser';

export interface VirtualPadState {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  roll: boolean;
}

class InputBridgeClass {
  virtual: VirtualPadState = {
    left: false,
    right: false,
    jump: false,
    attack: false,
    roll: false,
  };

  setButton(btn: keyof VirtualPadState, down: boolean): void {
    this.virtual[btn] = down;
  }

  resetAll(): void {
    this.virtual.left = false;
    this.virtual.right = false;
    this.virtual.jump = false;
    this.virtual.attack = false;
    this.virtual.roll = false;
  }
}

export const inputBridge = new InputBridgeClass();

export class InputManager {
  private keys: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    x: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };

  private prevVirtualJump = false;
  private prevVirtualAttack = false;
  private prevVirtualRoll = false;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      x: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };
  }

  read() {
    const left = this.keys.left.isDown || this.keys.a.isDown || inputBridge.virtual.left;
    const right = this.keys.right.isDown || this.keys.d.isDown || inputBridge.virtual.right;

    const jumpHeld =
      this.keys.up.isDown ||
      this.keys.w.isDown ||
      this.keys.space.isDown ||
      inputBridge.virtual.jump;

    const virtualJumpJust = inputBridge.virtual.jump && !this.prevVirtualJump;
    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      virtualJumpJust;

    const virtualAttackJust = inputBridge.virtual.attack && !this.prevVirtualAttack;
    const attackJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.j) ||
      Phaser.Input.Keyboard.JustDown(this.keys.x) ||
      virtualAttackJust;

    const virtualRollJust = inputBridge.virtual.roll && !this.prevVirtualRoll;
    const rollJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.shift) ||
      Phaser.Input.Keyboard.JustDown(this.keys.k) ||
      virtualRollJust;

    const pauseJustPressed = Phaser.Input.Keyboard.JustDown(this.keys.esc);

    this.prevVirtualJump = inputBridge.virtual.jump;
    this.prevVirtualAttack = inputBridge.virtual.attack;
    this.prevVirtualRoll = inputBridge.virtual.roll;

    return {
      left,
      right,
      jumpHeld,
      jumpJustPressed,
      attackJustPressed,
      rollJustPressed,
      pauseJustPressed,
    };
  }
}
