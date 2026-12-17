(function (ns) {
  const {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    BORDER_THICKNESS,
    TOTAL_TIME_SECONDS,
    PHYSICS,
    TIMINGS,
    TILE,
    LEVELS,
    drawRunBatch,
    sound,
  } = ns;

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  class Game {
    constructor() {
      this.screen = 'start'; // 'start' | 'playing' | 'win' | 'lose'
      this.runLevels = drawRunBatch(5);
      this.levelIndex = 0;
      this.totalLevels = this.runLevels.length;
      this.timeLeft = TOTAL_TIME_SECONDS;
      this.deaths = 0;
      this.elapsed = 0;
      this.endScreenLockout = 0;

      this.wipe = {
        active: false,
        phase: 'in',
        timer: 0,
        onMidpoint: null,
      };

      this.ui = {
        startButton: { x: 64, y: 256, w: 148, h: 42, label: 'START' },
        playAgainButton: { x: 64, y: 256, w: 176, h: 42, label: 'PLAY AGAIN' },
        startHovered: false,
        playAgainHovered: false,
      };

      this.keys = {
        left: false,
        right: false,
        jumpHeld: false,
        jumpPressed: false,
      };

      this.pad = {
        connected: false,
        left: false,
        right: false,
        jumpHeld: false,
        prevJumpHeld: false,
        prevStartHeld: false,
        prevMuteHeld: false,
      };

      this.level = null;
      this.player = this.createPlayer(0, 0);
      this.deathParticles = [];
      this.fxParticles = [];
      this.loadLevel(0);
    }

    createPlayer(x, y) {
      return {
        x,
        y,
        w: PHYSICS.playerSize,
        h: PHYSICS.playerSize,
        vx: 0,
        vy: 0,
        gravityDir: 1,
        moveDir: 0,
        facing: 1,
        onGround: false,
        inReverse: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        squashTimer: 0,
        stretchTimer: 0,
        stepDustTimer: 0,
        blinkTimer: 2.2,
        eyeClosedTimer: 0,
        dead: false,
        deathTimer: 0,
        respawnBlinkTimer: 0,
        hidden: false,
        locked: false,
      };
    }

    loadLevel(index) {
      this.levelIndex = index;
      const raw = this.runLevels[index];
      this.level = {
        id: raw.id,
        title: raw.title,
        numLabel: String(index + 1).padStart(2, '0'),
        poolLabel: String(raw.id).padStart(2, '0'),
        hasCeiling: raw.hasCeiling,
        spawn: { ...raw.spawn },
        platforms: raw.platforms.map((p) => ({
          ...p,
          initialY: p.y,
          vy: 0,
          collapsing: false,
          collapseDelay: 0,
          fallen: false,
          vanishState: 'idle',
          vanishTimer: 0,
          respawnTimer: 0,
          alpha: 1,
          appeared: p.kind !== 'appear',
          flashFrames: 0,
        })),
        movingPlatforms: raw.movingPlatforms.map((mp) => ({
          ...mp,
          x: mp.x1,
          y: mp.y1,
          vx: 0,
          vy: 0,
          t: 0,
          dir: 1,
        })),
        spikes: raw.spikes.map((s) => ({
          ...s,
          triggered: false,
          progress: s.popOut ? 0 : 1,
        })),
        fallingBlocks: raw.fallingBlocks.map((fb) => ({
          ...fb,
          initialY: fb.y,
          vy: 0,
          triggered: false,
          landed: false,
        })),
        closingWalls: raw.closingWalls.map((cw) => ({
          ...cw,
          x: cw.x,
          y: cw.mode === 'gate_retract' ? cw.openY : cw.y,
          moving: false,
          triggered: false,
          openedByButton: false,
        })),
        gravityZones: raw.gravityZones.map((z) => ({ ...z })),
        reverseZones: raw.reverseZones.map((z) => ({ ...z })),
        buttons: raw.buttons.map((b) => ({
          ...b,
          pressed: false,
        })),
        doors: raw.doors.map((d) => ({
          ...d,
          opening: false,
          openTimer: 0,
          flipping: false,
          flipTimer: 0,
          flipped: false,
        })),
      };

      this.player = this.createPlayer(raw.spawn.x, raw.spawn.y);
      this.player.respawnBlinkTimer = TIMINGS.respawnBlinkDuration;
      this.deathParticles = [];
      this.fxParticles = [];
    }

    spawnDust(x, y, vx, vy, size = 3, color = 'grey', life = 0.22) {
      this.fxParticles.push({
        x,
        y,
        vx,
        vy,
        size,
        color,
        life,
        maxLife: life,
      });
    }

    spawnLandingDust(p) {
      const footY = p.gravityDir > 0 ? p.y + p.h - 3 : p.y;
      const dir = p.gravityDir > 0 ? -1 : 1;
      this.spawnDust(p.x + 2, footY, -45, dir * 28, 3, 'grey', 0.2);
      this.spawnDust(p.x + p.w - 5, footY, 45, dir * 28, 3, 'grey', 0.2);
      this.spawnDust(p.x + p.w / 2 - 1, footY, -18, dir * 40, 2, 'ink', 0.16);
      this.spawnDust(p.x + p.w / 2 + 1, footY, 18, dir * 40, 2, 'ink', 0.16);
    }

    spawnJumpDust(p) {
      const footY = p.gravityDir > 0 ? p.y + p.h - 2 : p.y;
      const dir = p.gravityDir > 0 ? -1 : 1;
      this.spawnDust(p.x + 4, footY, -35, dir * 22, 3, 'grey', 0.18);
      this.spawnDust(p.x + p.w - 7, footY, 35, dir * 22, 3, 'grey', 0.18);
    }

    startNewRun(reshuffle = false) {
      if (this.wipe.active) return;
      sound.unlock();
      this.triggerWipe(() => {
        if (reshuffle) {
          this.runLevels = drawRunBatch(5);
          this.totalLevels = this.runLevels.length;
        }
        this.deaths = 0;
        this.timeLeft = TOTAL_TIME_SECONDS;
        this.screen = 'playing';
        this.loadLevel(0);
      });
    }

    triggerWipe(onMidpoint) {
      this.wipe.active = true;
      this.wipe.phase = 'in';
      this.wipe.timer = 0;
      this.wipe.onMidpoint = onMidpoint;
    }

    handlePointerMove(x, y) {
      const inside = (btn) =>
        x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;

      this.ui.startHovered = this.screen === 'start' && inside(this.ui.startButton);
      this.ui.playAgainHovered =
        (this.screen === 'win' || this.screen === 'lose') &&
        inside(this.ui.playAgainButton);

      return this.ui.startHovered || this.ui.playAgainHovered;
    }

    handlePointerClick(x, y) {
      this.handlePointerMove(x, y);
      if (this.screen === 'start' && this.ui.startHovered) {
        this.startNewRun(false);
      } else if (
        (this.screen === 'win' || this.screen === 'lose') &&
        this.ui.playAgainHovered &&
        this.endScreenLockout <= 0
      ) {
        this.startNewRun(true);
      }
    }

    handleKeyDown(code) {
      sound.unlock();
      if (this.screen === 'start') {
        if (code === 'Space' || code === 'Enter') {
          this.startNewRun(false);
        }
        return;
      }

      if (this.screen === 'win' || this.screen === 'lose') {
        if ((code === 'Space' || code === 'Enter') && this.endScreenLockout <= 0) {
          this.startNewRun(true);
        }
        return;
      }

      if (code === 'ArrowLeft' || code === 'KeyA') this.keys.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') this.keys.right = true;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        if (!this.keys.jumpHeld) {
          this.keys.jumpPressed = true;
        }
        this.keys.jumpHeld = true;
      }
    }

    handleKeyUp(code) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.keys.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') this.keys.right = false;
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        this.keys.jumpHeld = false;
        if (!this.pad.jumpHeld) {
          this.applyJumpCut();
        }
      }
    }

    applyJumpCut() {
      if (
        this.screen === 'playing' &&
        !this.player.dead &&
        !this.player.locked &&
        this.player.vy * this.player.gravityDir < 0
      ) {
        this.player.vy *= PHYSICS.jumpCutMultiplier;
      }
    }

    triggerRumble(durationMs, weakMagnitude = 0.25, strongMagnitude = 0.4) {
      try {
        if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
        const pads = navigator.getGamepads();
        for (const gp of pads) {
          if (gp && gp.connected && gp.vibrationActuator && gp.vibrationActuator.playEffect) {
            gp.vibrationActuator
              .playEffect('dual-rumble', {
                startDelay: 0,
                duration: durationMs,
                weakMagnitude,
                strongMagnitude,
              })
              .catch(() => {});
          }
        }
      } catch (_) {}
    }

    pollGamepad() {
      if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      let activePad = null;
      for (const gp of pads) {
        if (gp && gp.connected) {
          activePad = gp;
          break;
        }
      }

      if (!activePad) {
        this.pad.connected = false;
        this.pad.left = false;
        this.pad.right = false;
        this.pad.jumpHeld = false;
        this.pad.prevJumpHeld = false;
        this.pad.prevStartHeld = false;
        this.pad.prevMuteHeld = false;
        return;
      }

      this.pad.connected = true;
      const btn = (idx) => Boolean(activePad.buttons[idx] && activePad.buttons[idx].pressed);
      const axisX = activePad.axes && activePad.axes.length > 0 ? activePad.axes[0] : 0;
      const deadzone = 0.26;

      this.pad.left = axisX < -deadzone || btn(14);
      this.pad.right = axisX > deadzone || btn(15);

      const jumpNow = btn(0) || btn(1) || btn(2) || btn(12);
      const startNow = btn(0) || btn(1) || btn(9);
      const muteNow = btn(3) || btn(8);

      if (muteNow && !this.pad.prevMuteHeld) {
        sound.unlock();
        sound.toggleMute();
      }
      this.pad.prevMuteHeld = muteNow;

      if (this.screen === 'start') {
        if (startNow && !this.pad.prevStartHeld) {
          sound.unlock();
          this.startNewRun(false);
        }
        this.pad.prevStartHeld = startNow;
        this.pad.prevJumpHeld = jumpNow;
        this.pad.jumpHeld = jumpNow;
        return;
      }

      if (this.screen === 'win' || this.screen === 'lose') {
        if (startNow && !this.pad.prevStartHeld && this.endScreenLockout <= 0) {
          sound.unlock();
          this.startNewRun(true);
        }
        this.pad.prevStartHeld = startNow;
        this.pad.prevJumpHeld = jumpNow;
        this.pad.jumpHeld = jumpNow;
        return;
      }

      this.pad.prevStartHeld = startNow;

      if (jumpNow && !this.pad.prevJumpHeld) {
        sound.unlock();
        this.keys.jumpPressed = true;
      } else if (!jumpNow && this.pad.prevJumpHeld && !this.keys.jumpHeld) {
        this.applyJumpCut();
      }

      this.pad.prevJumpHeld = jumpNow;
      this.pad.jumpHeld = jumpNow;
    }

    update(dt) {
      this.elapsed += dt;
      if (this.endScreenLockout > 0) {
        this.endScreenLockout = Math.max(0, this.endScreenLockout - dt);
      }

      if (this.wipe.active) {
        this.wipe.timer += dt;
        if (this.wipe.phase === 'in' && this.wipe.timer >= TIMINGS.wipeDuration) {
          if (this.wipe.onMidpoint) {
            this.wipe.onMidpoint();
            this.wipe.onMidpoint = null;
          }
          this.wipe.phase = 'out';
          this.wipe.timer = 0;
        } else if (this.wipe.phase === 'out' && this.wipe.timer >= TIMINGS.wipeDuration) {
          this.wipe.active = false;
        }
      }

      if (this.screen !== 'playing') {
        this.keys.jumpPressed = false;
        return;
      }

      if (!this.wipe.active) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.screen = 'lose';
          this.endScreenLockout = 0.25;
          this.keys.jumpPressed = false;
          return;
        }
      }

      this.updateFxParticles(dt);
      this.updateDoors(dt);
      this.updateDeath(dt);
      if (!this.player.dead && !this.player.locked && !this.wipe.active) {
        this.updateLevelMechanics(dt);
        this.updatePlayer(dt);
        this.checkHazardsAndDoors();
      } else {
        this.updateMovingPlatforms(dt);
        this.updateSpikes(dt);
      }

      this.keys.jumpPressed = false;
    }

    updateFxParticles(dt) {
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const pt = this.fxParticles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.fxParticles.splice(i, 1);
        }
      }
    }

    updateMovingPlatforms(dt) {
      for (const mp of this.level.movingPlatforms) {
        const dx = mp.x2 - mp.x1;
        const dy = mp.y2 - mp.y1;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) continue;

        const prevX = mp.x;
        const prevY = mp.y;

        mp.t += (mp.speed / dist) * dt * mp.dir;
        if (mp.t >= 1) {
          mp.t = 1;
          mp.dir = -1;
        } else if (mp.t <= 0) {
          mp.t = 0;
          mp.dir = 1;
        }

        mp.x = mp.x1 + dx * mp.t;
        mp.y = mp.y1 + dy * mp.t;
        mp.vx = (mp.x - prevX) / dt;
        mp.vy = (mp.y - prevY) / dt;
      }
    }

    updateSpikes(dt) {
      const pCenterX = this.player.x + this.player.w / 2;
      for (const s of this.level.spikes) {
        if (!s.popOut) continue;
        if (!s.triggered && !this.player.dead && pCenterX >= s.triggerX) {
          s.triggered = true;
          sound.playSpikeClick();
          const dir = s.dir === 'up' ? -1 : 1;
          this.spawnDust(s.x + 6, s.baseY, -18, dir * 35, 2, 'ink', 0.14);
        }
        if (s.triggered && s.progress < 1) {
          s.progress = Math.min(1, s.progress + dt / TIMINGS.popSpikeDuration);
        }
      }
    }

    updateLevelMechanics(dt) {
      const lvl = this.level;
      const pCenterX = this.player.x + this.player.w / 2;

      this.updateMovingPlatforms(dt);
      this.updateSpikes(dt);

      for (const p of lvl.platforms) {
        if (p.kind === 'appear') {
          if (!p.appeared && p.triggerX !== null && pCenterX >= p.triggerX) {
            p.appeared = true;
            p.flashFrames = 2;
            sound.playAppear();
          }
          if (p.appeared && p.flashFrames > 0) {
            p.flashFrames--;
          }
        } else if (p.kind === 'vanish') {
          if (p.vanishState === 'fading') {
            p.vanishTimer += dt;
            if (p.vanishTimer < 0.04) {
              p.alpha = 1.0;
            } else if (p.vanishTimer < TIMINGS.vanishDuration) {
              p.alpha = 0.5;
            } else {
              p.alpha = 0;
              p.vanishState = 'gone';
              p.respawnTimer = 1.6;
              this.spawnDust(p.x + 8, p.y + 4, -15, 20, 3, 'ink', 0.18);
              this.spawnDust(p.x + p.w - 11, p.y + 4, 15, 20, 3, 'ink', 0.18);
            }
          } else if (p.vanishState === 'gone') {
            p.respawnTimer -= dt;
            if (p.respawnTimer <= 0) {
              p.vanishState = 'idle';
              p.vanishTimer = 0;
              p.alpha = 1;
            }
          }
        } else if (p.kind === 'trap_collapse' && p.collapsing) {
          p.collapseDelay -= dt;
          if (p.collapseDelay <= 0) {
            p.vy += PHYSICS.gravity * 0.9 * dt;
            p.y += p.vy * dt;
            if (p.y > LOGICAL_HEIGHT + 40) {
              p.fallen = true;
            }
          }
        }
      }

      const solids = this.getSolidColliders();
      for (const fb of lvl.fallingBlocks) {
        if (!fb.triggered && pCenterX >= fb.triggerX) {
          fb.triggered = true;
        }
        if (fb.triggered && !fb.landed) {
          fb.vy += PHYSICS.gravity * dt;
          fb.y += fb.vy * dt;

          for (const s of solids) {
            if (s === fb) continue;
            if (
              fb.x < s.x + s.w &&
              fb.x + fb.w > s.x &&
              fb.y + fb.h >= s.y &&
              fb.y < s.y + s.h
            ) {
              fb.y = s.y - fb.h;
              fb.vy = 0;
              fb.landed = true;
              this.spawnDust(fb.x, fb.y + fb.h - 3, -45, -24, 3, 'grey', 0.22);
              this.spawnDust(fb.x + fb.w - 3, fb.y + fb.h - 3, 45, -24, 3, 'grey', 0.22);
              break;
            }
          }
          if (!fb.landed && fb.y + fb.h >= LOGICAL_HEIGHT - BORDER_THICKNESS) {
            fb.y = LOGICAL_HEIGHT - BORDER_THICKNESS - fb.h;
            fb.vy = 0;
            fb.landed = true;
          }
        }
      }

      for (const cw of lvl.closingWalls) {
        if (cw.mode === 'gate_retract') {
          if (cw.openedByButton) {
            if (cw.y > cw.openY) {
              cw.moving = true;
              cw.y = Math.max(cw.openY, cw.y - 260 * dt);
            } else {
              cw.moving = false;
            }
          } else {
            if (!cw.triggered && pCenterX >= 15.5 * TILE) {
              cw.triggered = true;
            }
            if (cw.triggered && cw.y < cw.closedY) {
              cw.moving = true;
              cw.y = Math.min(cw.closedY, cw.y + 195 * dt);
            } else {
              cw.moving = false;
            }
          }
        } else if (cw.mode === 'slide_trigger') {
          if (!cw.triggered && pCenterX >= cw.triggerX) {
            cw.triggered = true;
            cw.moving = true;
          }
          if (cw.moving) {
            cw.x += cw.vx * dt;
            cw.y += cw.vy * dt;
            if (cw.vx < 0 && cw.x <= cw.stopX) {
              cw.x = cw.stopX;
              cw.moving = false;
            } else if (cw.vx > 0 && cw.x >= cw.stopX) {
              cw.x = cw.stopX;
              cw.moving = false;
            }
          }
        }
      }

      for (const b of lvl.buttons) {
        if (b.pressed) continue;
        const btnRect = { x: b.x, y: b.floorY - 8, w: 24, h: 8 };
        if (rectsOverlap(this.player, btnRect)) {
          b.pressed = true;
          sound.playButton();
          this.spawnDust(b.x + 2, b.floorY - 6, -24, -30, 2, 'accent', 0.18);
          this.spawnDust(b.x + 20, b.floorY - 6, 24, -30, 2, 'accent', 0.18);
          this.activateTrigger(b.triggerId);
        }
      }
    }

    activateTrigger(triggerId) {
      if (!triggerId) return;
      for (const p of this.level.platforms) {
        if (p.kind === 'appear' && p.triggerId === triggerId && !p.appeared) {
          p.appeared = true;
          p.flashFrames = 2;
          sound.playAppear();
        }
      }
      for (const cw of this.level.closingWalls) {
        if (cw.triggerId === triggerId) {
          cw.openedByButton = true;
        }
      }
    }

    getSolidColliders() {
      const list = [];
      const lvl = this.level;

      list.push({ x: 0, y: 0, w: BORDER_THICKNESS, h: LOGICAL_HEIGHT, border: true });
      list.push({
        x: LOGICAL_WIDTH - BORDER_THICKNESS,
        y: 0,
        w: BORDER_THICKNESS,
        h: LOGICAL_HEIGHT,
        border: true,
      });
      list.push({
        x: 0,
        y: LOGICAL_HEIGHT - BORDER_THICKNESS,
        w: LOGICAL_WIDTH,
        h: BORDER_THICKNESS,
        border: true,
      });
      if (lvl.hasCeiling) {
        list.push({ x: 0, y: 0, w: LOGICAL_WIDTH, h: BORDER_THICKNESS, border: true });
      }

      for (const p of lvl.platforms) {
        if (p.kind === 'trap_passthrough') continue;
        if (p.kind === 'trap_collapse' && (p.fallen || (p.collapsing && p.collapseDelay <= 0))) {
          continue;
        }
        if (p.kind === 'vanish' && p.alpha <= 0) continue;
        if (p.kind === 'appear' && !p.appeared) continue;
        list.push(p);
      }

      for (const mp of lvl.movingPlatforms) {
        list.push(mp);
      }

      for (const fb of lvl.fallingBlocks) {
        if (fb.landed) {
          list.push(fb);
        }
      }

      for (const cw of lvl.closingWalls) {
        list.push(cw);
      }

      return list;
    }

    updatePlayer(dt) {
      const p = this.player;
      const lvl = this.level;

      if (p.respawnBlinkTimer > 0) p.respawnBlinkTimer = Math.max(0, p.respawnBlinkTimer - dt);
      if (p.squashTimer > 0) p.squashTimer = Math.max(0, p.squashTimer - dt);
      if (p.stretchTimer > 0) p.stretchTimer = Math.max(0, p.stretchTimer - dt);

      // Natural periodic eye blink
      if (p.eyeClosedTimer > 0) {
        p.eyeClosedTimer = Math.max(0, p.eyeClosedTimer - dt);
      } else {
        p.blinkTimer -= dt;
        if (p.blinkTimer <= 0) {
          p.eyeClosedTimer = 0.09;
          p.blinkTimer = 2.6 + (this.elapsed % 1.4);
        }
      }

      const pCenter = {
        x: p.x + p.w / 2,
        y: p.y + p.h / 2,
      };

      let nextGravity = 1;
      for (const gz of lvl.gravityZones) {
        if (
          pCenter.x >= gz.x &&
          pCenter.x <= gz.x + gz.w &&
          pCenter.y >= gz.y &&
          pCenter.y <= gz.y + gz.h
        ) {
          nextGravity = gz.dir;
          break;
        }
      }
      if (nextGravity !== p.gravityDir) {
        p.gravityDir = nextGravity;
        p.onGround = false;
        p.coyoteTimer = 0;
        this.spawnDust(p.x + p.w / 2, p.y + p.h / 2, -30, 0, 3, 'ink', 0.16);
        this.spawnDust(p.x + p.w / 2, p.y + p.h / 2, 30, 0, 3, 'ink', 0.16);
      }

      let reversed = false;
      for (const rz of lvl.reverseZones) {
        if (
          pCenter.x >= rz.x &&
          pCenter.x <= rz.x + rz.w &&
          pCenter.y >= rz.y &&
          pCenter.y <= rz.y + rz.h
        ) {
          reversed = true;
          break;
        }
      }
      p.inReverse = reversed;

      const moveRight = this.keys.right || this.pad.right;
      const moveLeft = this.keys.left || this.pad.left;
      let inputDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
      if (reversed) inputDir *= -1;
      p.moveDir = inputDir;
      if (inputDir !== 0) p.facing = inputDir;

      const targetVx = inputDir * PHYSICS.moveSpeed;
      const accel = p.onGround ? PHYSICS.groundAccel : PHYSICS.airAccel;
      if (inputDir !== 0) {
        if (p.vx < targetVx) {
          p.vx = Math.min(targetVx, p.vx + accel * dt);
        } else if (p.vx > targetVx) {
          p.vx = Math.max(targetVx, p.vx - accel * dt);
        }
      } else {
        const decel = p.onGround ? PHYSICS.groundFriction : PHYSICS.airAccel * 0.7;
        if (p.vx > 0) p.vx = Math.max(0, p.vx - decel * dt);
        else if (p.vx < 0) p.vx = Math.min(0, p.vx + decel * dt);
      }

      // Footstep dust while running
      if (p.onGround && Math.abs(p.vx) > 120) {
        p.stepDustTimer -= dt;
        if (p.stepDustTimer <= 0) {
          p.stepDustTimer = 0.11;
          const footY = p.gravityDir > 0 ? p.y + p.h - 2 : p.y;
          const footX = p.vx > 0 ? p.x + 2 : p.x + p.w - 4;
          this.spawnDust(footX, footY, -p.vx * 0.15, -p.gravityDir * 16, 2, 'grey', 0.16);
        }
      } else {
        p.stepDustTimer = 0.02;
      }

      if (p.onGround) {
        p.coyoteTimer = PHYSICS.coyoteTime;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.keys.jumpPressed) {
        p.jumpBufferTimer = PHYSICS.jumpBufferTime;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = -PHYSICS.jumpVelocity * p.gravityDir;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.stretchTimer = TIMINGS.stretchDuration;
        p.squashTimer = 0;
        this.spawnJumpDust(p);
        sound.playJump();
      }

      p.vy += PHYSICS.gravity * p.gravityDir * dt;
      if (p.gravityDir > 0) {
        p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy);
      } else {
        p.vy = Math.max(-PHYSICS.maxFallSpeed, p.vy);
      }

      const solids = this.getSolidColliders();

      if (p.onGround) {
        for (const mp of lvl.movingPlatforms) {
          const feetY = p.gravityDir > 0 ? p.y + p.h : p.y;
          const platSurfaceY = p.gravityDir > 0 ? mp.y : mp.y + mp.h;
          if (
            Math.abs(feetY - platSurfaceY) <= 2 &&
            p.x + p.w > mp.x &&
            p.x < mp.x + mp.w
          ) {
            p.x += mp.vx * dt;
            p.y += mp.vy * dt;
            break;
          }
        }
      }

      p.x += p.vx * dt;
      for (const s of solids) {
        if (rectsOverlap(p, s)) {
          if (p.vx > 0) {
            p.x = s.x - p.w;
            p.vx = 0;
          } else if (p.vx < 0) {
            p.x = s.x + s.w;
            p.vx = 0;
          }
        }
      }

      const wasOnGround = p.onGround;
      p.onGround = false;
      p.y += p.vy * dt;

      for (const s of solids) {
        if (rectsOverlap(p, s)) {
          if (p.vy * p.gravityDir > 0) {
            if (p.gravityDir > 0) {
              p.y = s.y - p.h;
            } else {
              p.y = s.y + s.h;
            }
            p.vy = 0;
            p.onGround = true;

            if (s.kind === 'vanish' && s.vanishState === 'idle') {
              s.vanishState = 'fading';
              s.vanishTimer = 0;
            } else if (s.kind === 'trap_collapse' && !s.collapsing) {
              s.collapsing = true;
              s.collapseDelay = 0.04;
            }
          } else if (p.vy * p.gravityDir < 0) {
            if (p.gravityDir > 0) {
              p.y = s.y + s.h;
            } else {
              p.y = s.y - p.h;
            }
            p.vy = 0;
          }
        }
      }

      if (!wasOnGround && p.onGround) {
        p.squashTimer = TIMINGS.squashDuration;
        p.stretchTimer = 0;
        this.spawnLandingDust(p);
      }

      if (!lvl.hasCeiling && p.y < -60) {
        p.y = -60;
      }
    }

    checkHazardsAndDoors() {
      const p = this.player;
      const lvl = this.level;

      const hurtbox = {
        x: p.x + 2,
        y: p.y + 2,
        w: p.w - 4,
        h: p.h - 4,
      };

      for (const s of lvl.spikes) {
        if (s.popOut && s.progress < 0.25) continue;
        const spikeBox =
          s.dir === 'up'
            ? { x: s.x + 4, y: s.baseY - 11 * s.progress, w: 8, h: 11 * s.progress }
            : { x: s.x + 4, y: s.baseY, w: 8, h: 11 * s.progress };
        if (rectsOverlap(hurtbox, spikeBox)) {
          this.killPlayer();
          return;
        }
      }

      for (const fb of lvl.fallingBlocks) {
        if (fb.triggered && !fb.landed && rectsOverlap(hurtbox, fb)) {
          this.killPlayer();
          return;
        }
      }

      for (const cw of lvl.closingWalls) {
        const isClosing = cw.moving && !cw.openedByButton;
        if (isClosing && rectsOverlap(hurtbox, cw)) {
          this.killPlayer();
          return;
        }
      }

      for (const d of lvl.doors) {
        if (d.opening || d.flipped || d.flipping) continue;
        const doorBox = { x: d.x + 3, y: d.y + 3, w: d.w - 6, h: d.h - 6 };
        if (rectsOverlap(p, doorBox)) {
          if (d.isReal) {
            d.opening = true;
            d.openTimer = 0;
            p.locked = true;
            p.hidden = true;
            sound.playDoorOpen();
          } else {
            d.flipping = true;
            d.flipTimer = 0;
            this.killPlayer();
          }
          return;
        }
      }
    }

    updateDoors(dt) {
      for (const d of this.level.doors) {
        if (d.opening) {
          d.openTimer += dt;
          if (d.openTimer >= TIMINGS.doorOpenDuration && !this.wipe.active) {
            this.advanceLevel();
          }
        }
        if (d.flipping && !d.flipped) {
          d.flipTimer += dt;
          if (d.flipTimer >= TIMINGS.fakeDoorFlipDuration) {
            d.flipping = false;
            d.flipped = true;
          }
        }
      }
    }

    advanceLevel() {
      if (this.levelIndex + 1 < this.totalLevels) {
        this.triggerWipe(() => {
          this.loadLevel(this.levelIndex + 1);
        });
      } else {
        this.triggerWipe(() => {
          this.screen = 'win';
          this.endScreenLockout = 0.25;
        });
      }
    }

    killPlayer() {
      if (this.player.dead) return;
      this.deaths++;
      this.player.dead = true;
      this.player.deathTimer = TIMINGS.deathDuration;
      sound.playDeath();
      this.triggerRumble(110, 0.35, 0.55);

      const cx = this.player.x + this.player.w / 2 - 3;
      const cy = this.player.y + this.player.h / 2 - 3;
      const angles = [-2.5, -1.9, -1.2, -0.6, -2.8, -0.3];
      const speeds = [170, 210, 195, 165, 130, 140];

      this.deathParticles = angles.map((ang, i) => ({
        x: cx + (i % 2 === 0 ? -4 : 4),
        y: cy + (i < 3 ? -4 : 4),
        vx: Math.cos(ang) * speeds[i],
        vy: Math.sin(ang) * speeds[i] - 40,
        size: 7,
      }));
    }

    updateDeath(dt) {
      if (!this.player.dead) return;

      for (const part of this.deathParticles) {
        part.vy += 1250 * dt;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
      }

      this.player.deathTimer -= dt;
      if (this.player.deathTimer <= 0) {
        this.loadLevel(this.levelIndex);
      }
    }
  }

  ns.Game = Game;
})(window.LevelRush = window.LevelRush || {});
