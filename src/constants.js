(function (ns) {
  ns.LOGICAL_WIDTH = 800;
  ns.LOGICAL_HEIGHT = 450;
  ns.TILE = 32;
  ns.BORDER_THICKNESS = 8;

  ns.COLORS = Object.freeze({
    paper: '#F3F0E8',
    ink: '#141414',
    accent: '#E5432B',
    grey: '#D9D5CA',
    white: '#FFFFFF',
  });

  ns.FONT_STACK = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  ns.TOTAL_TIME_SECONDS = 30.0;

  ns.PHYSICS = Object.freeze({
    gravity: 1650,
    maxFallSpeed: 680,
    moveSpeed: 235,
    groundAccel: 2600,
    airAccel: 1900,
    groundFriction: 2800,
    jumpVelocity: 575,
    jumpCutMultiplier: 0.48,
    coyoteTime: 0.085,
    jumpBufferTime: 0.1,
    playerSize: 24,
  });

  ns.TIMINGS = Object.freeze({
    wipeDuration: 0.18,
    doorOpenDuration: 0.15,
    deathDuration: 0.35,
    respawnBlinkDuration: 0.15,
    squashDuration: 0.08,
    stretchDuration: 0.11,
    idleBreathPeriod: 1.5,
    popSpikeDuration: 0.08,
    vanishDuration: 0.12,
    fakeDoorFlipDuration: 0.1,
  });
})(window.LevelRush = window.LevelRush || {});
