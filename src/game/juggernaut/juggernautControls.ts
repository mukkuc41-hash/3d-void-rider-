/**
 * VOID-RIDER 3D — UNIFIED DESKTOP, MOBILE & GAMEPAD CONTROL ADAPTER
 *
 * Upgraded input pipeline supporting:
 * - HTML5 Gamepad API with custom button maps, configurable deadzone, analog triggers,
 *   right-stick yaw/pitch aim, vibration/haptics, and clean disconnect/reconnect handling.
 * - Backward-compatible `pollGamepadInput()` and `applyDeadzone()` exports.
 */

import { DEFAULT_GAMEPAD_CONFIG, GamepadControlConfig } from './juggernautFlightConfig';

export interface GamepadInputSnapshot {
  connected: boolean;
  name: string;
  steerX: number; // -1..1 left stick X (strafe or yaw depending on mode)
  pitchY: number; // -1..1 left stick Y (forward/reverse or pitch)
  rightStickX: number; // -1..1 right stick yaw
  rightStickY: number; // -1..1 right stick pitch
  throttle: number; // -1..1 analog thrust
  triggerLeft: number; // 0..1 analog LT
  triggerRight: number; // 0..1 analog RT
  firePrimary: boolean;
  fireSecondary: boolean;
  boost: boolean;
  drift: boolean;
  brake: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  transformPressed: boolean;
  barrelRollPressed: boolean;
  barrelRollLeft: boolean;
  barrelRollRight: boolean;
  evadePressed: boolean;
  reverseTurnPressed: boolean;
  cameraSwitchPressed: boolean;
  targetLockPressed: boolean;
  cycleTargetPressed: boolean;
  specialPressed: boolean;
  signaturePressed: boolean;
}

const DEFAULT_DEADZONE = 0.14;

export function applyDeadzone(val: number, deadzone = DEFAULT_DEADZONE): number {
  const dz = Math.max(0.02, Math.min(0.45, deadzone));
  if (Math.abs(val) < dz) return 0;
  return (val - Math.sign(val) * dz) / (1 - dz);
}

let prevButtons: boolean[] = [];
let wasConnected = false;

export function resetGamepadState(): void {
  prevButtons = [];
  wasConnected = false;
}

export function pollGamepadInput(
  config: GamepadControlConfig = DEFAULT_GAMEPAD_CONFIG
): GamepadInputSnapshot | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    resetGamepadState();
    return null;
  }
  const pads = navigator.getGamepads();
  const pad = Array.from(pads).find((p) => p && p.connected);
  if (!pad) {
    if (wasConnected) {
      resetGamepadState();
    }
    return null;
  }
  wasConnected = true;

  const dz = config.deadzone ?? DEFAULT_DEADZONE;
  const bm = config.buttons ?? DEFAULT_GAMEPAD_CONFIG.buttons;

  const pressed = (idx: number) => Boolean(idx >= 0 && pad.buttons[idx]?.pressed);
  const justPressed = (idx: number) => pressed(idx) && !prevButtons[idx];
  const analog = (idx: number) => (idx >= 0 ? pad.buttons[idx]?.value ?? (pressed(idx) ? 1 : 0) : 0);

  const rawLeftX = applyDeadzone(pad.axes[0] ?? 0, dz);
  const rawLeftY = applyDeadzone(pad.axes[1] ?? 0, dz);
  const rawRightX = applyDeadzone(pad.axes[2] ?? 0, dz);
  const rawRightY = applyDeadzone(pad.axes[3] ?? 0, dz);

  const yawSign = config.invertYaw ? -1 : 1;
  const pitchSign = config.invertPitch ? -1 : 1;
  const ltVal = analog(bm.fireSecondary);
  const rtVal = analog(bm.firePrimary);

  const snap: GamepadInputSnapshot = {
    connected: true,
    name: pad.id,
    steerX: rawLeftX,
    pitchY: rawLeftY,
    rightStickX: rawRightX * yawSign * config.lookSensitivity,
    rightStickY: rawRightY * pitchSign * config.lookSensitivity,
    throttle: -rawLeftY,
    triggerLeft: ltVal,
    triggerRight: rtVal,
    firePrimary: rtVal > 0.25 || pressed(bm.firePrimary),
    fireSecondary: ltVal > 0.25 || pressed(bm.fireSecondary),
    boost: pressed(bm.boost),
    drift: pressed(bm.drift),
    brake: pressed(bm.brake),
    rollLeft: pressed(bm.rollLeft),
    rollRight: pressed(bm.rollRight),
    transformPressed: justPressed(bm.transform),
    barrelRollPressed: justPressed(bm.barrelRoll),
    barrelRollLeft: justPressed(bm.rollLeft),
    barrelRollRight: justPressed(bm.rollRight),
    evadePressed: justPressed(bm.evade),
    reverseTurnPressed: justPressed(bm.reverseTurn),
    cameraSwitchPressed: justPressed(bm.cameraSwitch),
    targetLockPressed: justPressed(bm.targetLock),
    cycleTargetPressed: justPressed(bm.cycleTarget),
    specialPressed: justPressed(bm.specialSlot1),
    signaturePressed: justPressed(9), // Start/Options
  };

  prevButtons = pad.buttons.map((b) => Boolean(b.pressed));
  return snap;
}

/**
 * Trigger controller vibration/haptics if supported by the browser and enabled in preferences.
 */
export function triggerGamepadVibration(
  durationMs: number,
  weakMagnitude = 0.25,
  strongMagnitude = 0.45,
  enabled = true
): void {
  if (!enabled || typeof navigator === 'undefined' || !navigator.getGamepads) return;
  try {
    const pad = Array.from(navigator.getGamepads()).find((p) => p && p.connected);
    const actuator = (pad as any)?.vibrationActuator;
    if (actuator && typeof actuator.playEffect === 'function') {
      actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(20, Math.min(800, durationMs)),
          weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
        })
        .catch(() => {});
    }
  } catch {
    // ignore unsupported browsers
  }
}

/**
 * Attach clean gamepad connect/disconnect listeners that notify callers and zero stale state.
 */
export function registerGamepadLifecycleListeners(
  onStatusChange: (connected: boolean, name: string) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const onConnect = (e: GamepadEvent) => {
    onStatusChange(true, e.gamepad?.id || 'Gamepad');
  };
  const onDisconnect = () => {
    resetGamepadState();
    onStatusChange(false, '');
  };
  window.addEventListener('gamepadconnected', onConnect);
  window.addEventListener('gamepaddisconnected', onDisconnect);
  return () => {
    window.removeEventListener('gamepadconnected', onConnect);
    window.removeEventListener('gamepaddisconnected', onDisconnect);
  };
}
