/**
 * VOID-RIDER 3D — DESKTOP, MOUSE, MOBILE & GAMEPAD CONTROL ADAPTER
 *
 * Phase 19: Unified input layer for Keyboard+Mouse (with custom bindings),
 * Mobile Touch presets, and HTML5 Gamepad API controllers.
 */

export interface GamepadInputSnapshot {
  connected: boolean;
  name: string;
  steerX: number; // -1..1
  pitchY: number; // -1..1
  throttle: number; // -1..1
  firePrimary: boolean;
  fireSecondary: boolean;
  boost: boolean;
  brake: boolean;
  transformPressed: boolean;
  barrelRollLeft: boolean;
  barrelRollRight: boolean;
  specialPressed: boolean;
  signaturePressed: boolean;
  evadePressed: boolean;
}

const DEADZONE = 0.16;

export function applyDeadzone(val: number): number {
  if (Math.abs(val) < DEADZONE) return 0;
  return (val - Math.sign(val) * DEADZONE) / (1 - DEADZONE);
}

let prevButtons: boolean[] = [];

export function pollGamepadInput(): GamepadInputSnapshot | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    prevButtons = [];
    return null;
  }
  const pads = navigator.getGamepads();
  const pad = Array.from(pads).find((p) => p && p.connected);
  if (!pad) {
    prevButtons = [];
    return null;
  }

  const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
  const justPressed = (idx: number) => pressed(idx) && !prevButtons[idx];

  const snap: GamepadInputSnapshot = {
    connected: true,
    name: pad.id,
    steerX: applyDeadzone(pad.axes[0] ?? 0),
    pitchY: applyDeadzone(pad.axes[1] ?? 0),
    throttle: -(applyDeadzone(pad.axes[3] ?? 0)),
    firePrimary: pressed(7) || pressed(0), // RT or A/Cross
    fireSecondary: pressed(6) || pressed(2), // LT or X/Square
    boost: pressed(5), // RB
    brake: pressed(4), // LB
    transformPressed: justPressed(3), // Y/Triangle
    specialPressed: justPressed(1), // B/Circle
    signaturePressed: justPressed(9), // Start/Menu alt
    barrelRollLeft: justPressed(14), // D-pad Left
    barrelRollRight: justPressed(15), // D-pad Right
    evadePressed: justPressed(12), // D-pad Up
  };

  prevButtons = pad.buttons.map((b) => Boolean(b.pressed));
  return snap;
}
