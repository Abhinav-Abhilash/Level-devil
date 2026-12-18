(function (ns) {
  const {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    TILE,
    BORDER_THICKNESS,
    COLORS,
    FONT_STACK,
    TIMINGS,
  } = ns;

  const R = (v) => Math.round(v);

  function setLetterSpacing(ctx, spacing) {
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = spacing;
    }
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.dpr = 1;
      this.resize();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = R(LOGICAL_WIDTH * this.dpr);
      this.canvas.height = R(LOGICAL_HEIGHT * this.dpr);
    }

    render(state) {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      if (state.screen === 'start') {
        this.drawStartScreen(state);
      } else if (state.screen === 'win' || state.screen === 'lose') {
        this.drawEndScreen(state);
      } else {
        this.drawGame(state);
      }

      if (state.wipe.active) {
        this.drawWipe(state.wipe);
      }
    }

    drawPaperAndGrid(drawGrid = true, drawBlueprint = true) {
      const ctx = this.ctx;
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (!drawGrid) return;

      ctx.save();
      // Minor 32px graph lines
      ctx.fillStyle = COLORS.grey;
      ctx.globalAlpha = 0.45;
      for (let x = TILE; x < LOGICAL_WIDTH; x += TILE) {
        if (x % (TILE * 4) === 0) continue;
        ctx.fillRect(x, 0, 1, LOGICAL_HEIGHT);
      }
      for (let y = TILE; y < LOGICAL_HEIGHT; y += TILE) {
        if (y % (TILE * 4) === 0) continue;
        ctx.fillRect(0, y, LOGICAL_WIDTH, 1);
      }

      // 16px half-tile micro dots at grid centers
      ctx.globalAlpha = 0.35;
      for (let x = 16; x < LOGICAL_WIDTH; x += TILE) {
        for (let y = 16; y < LOGICAL_HEIGHT; y += TILE) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Major 128px blueprint grid lines + intersection crosshairs
      ctx.globalAlpha = 0.9;
      for (let x = TILE * 4; x < LOGICAL_WIDTH; x += TILE * 4) {
        ctx.fillRect(x, 0, 1, LOGICAL_HEIGHT);
      }
      for (let y = TILE * 4; y < LOGICAL_HEIGHT; y += TILE * 4) {
        ctx.fillRect(0, y, LOGICAL_WIDTH, 1);
      }

      ctx.globalAlpha = 1;
      for (let x = TILE * 4; x < LOGICAL_WIDTH; x += TILE * 4) {
        for (let y = TILE * 4; y < LOGICAL_HEIGHT; y += TILE * 4) {
          ctx.fillRect(x - 3, y, 7, 1);
          ctx.fillRect(x, y - 3, 1, 7);
        }
      }

      if (drawBlueprint) {
        // Subtle inner drafting sheet frame & floor datum line
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = COLORS.grey;
        ctx.lineWidth = 1;
        ctx.strokeRect(16.5, 16.5, LOGICAL_WIDTH - 33, LOGICAL_HEIGHT - 33);

        // Floor elevation datum dashed line at row 12 (y = 384)
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(16, 12 * TILE + 0.5);
        ctx.lineTo(LOGICAL_WIDTH - 16, 12 * TILE + 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    drawLevelBackdrop(lvl) {
      const ctx = this.ctx;

      // Very faint architectural support columns behind upper platforms/doors (strictly background)
      ctx.save();
      ctx.fillStyle = COLORS.grey;
      ctx.globalAlpha = 0.28;
      for (const p of lvl.platforms) {
        if (p.kind === 'solid' && p.h <= 32 && p.y < 11 * TILE && p.y > 0) {
          const colW = 8;
          ctx.fillRect(R(p.x + 8), R(p.y + p.h), colW, LOGICAL_HEIGHT - BORDER_THICKNESS - R(p.y + p.h));
          if (p.w >= 3 * TILE) {
            ctx.fillRect(R(p.x + p.w - 16), R(p.y + p.h), colW, LOGICAL_HEIGHT - BORDER_THICKNESS - R(p.y + p.h));
          }
        }
      }
      ctx.restore();

      // Huge level number bottom-left behind platforms
      ctx.fillStyle = COLORS.grey;
      ctx.font = `700 176px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.04em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(lvl.numLabel, 24, 412);

      // Clean blueprint registration frame & label above level number
      ctx.fillRect(28, 294, 236, 1);
      ctx.fillRect(28, 272, 1, 22);
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.12em');
      ctx.fillText(`TRIAL #${lvl.poolLabel} // ${lvl.title}`, 34, 286);
      setLetterSpacing(ctx, '0px');
    }

    drawBorders(hasCeiling) {
      const ctx = this.ctx;
      const b = BORDER_THICKNESS;

      // Margin ruler ticks every 16px / 32px along inner border edge
      ctx.fillStyle = COLORS.grey;
      for (let y = 16; y < LOGICAL_HEIGHT - b; y += 16) {
        const len = y % TILE === 0 ? 5 : 2;
        ctx.fillRect(b, y, len, 1);
        ctx.fillRect(LOGICAL_WIDTH - b - len, y, len, 1);
      }
      for (let x = 16; x < LOGICAL_WIDTH - b; x += 16) {
        const len = x % TILE === 0 ? 5 : 2;
        ctx.fillRect(x, LOGICAL_HEIGHT - b - len, 1, len);
      }

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(0, 0, b, LOGICAL_HEIGHT);
      ctx.fillRect(LOGICAL_WIDTH - b, 0, b, LOGICAL_HEIGHT);
      ctx.fillRect(0, LOGICAL_HEIGHT - b, LOGICAL_WIDTH, b);
      if (hasCeiling) {
        ctx.fillRect(0, 0, LOGICAL_WIDTH, b);
      }

      // Crisp 1px grey inner hairline along border edge
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(b - 1, hasCeiling ? b - 1 : 0, 1, LOGICAL_HEIGHT - b + 1);
      ctx.fillRect(LOGICAL_WIDTH - b, hasCeiling ? b - 1 : 0, 1, LOGICAL_HEIGHT - b + 1);
      ctx.fillRect(b - 1, LOGICAL_HEIGHT - b, LOGICAL_WIDTH - 2 * b + 2, 1);
    }

    drawButtonRect(btn, hovered) {
      const ctx = this.ctx;
      const x = R(btn.x);
      const y = R(btn.y);
      const w = R(btn.w);
      const h = R(btn.h);

      // Hard offset shadow
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x + 4, y + 4, w, h);

      // Button body
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);

      // Accent hover underline (2px+ crisp bar) + subtle top highlight tick
      if (hovered) {
        ctx.fillStyle = COLORS.accent;
        ctx.fillRect(x, y + h - 3, w, 3);
      }

      // Label + right arrow glyph
      ctx.fillStyle = COLORS.paper;
      ctx.font = `700 14px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, x + 22, R(y + h / 2) + 1);
      setLetterSpacing(ctx, '0px');

      // Crisp geometric play triangle on right
      const ax = x + w - 26;
      const ay = R(y + h / 2);
      ctx.fillStyle = hovered ? COLORS.accent : COLORS.paper;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 5);
      ctx.lineTo(ax + 8, ay);
      ctx.lineTo(ax, ay + 5);
      ctx.closePath();
      ctx.fill();
    }

    drawTagPill(x, y, text, accentBg = false) {
      const ctx = this.ctx;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      const padX = 10;
      const textW = Math.ceil(ctx.measureText(text).width);
      const w = textW + padX * 2 + 10;
      const h = 22;

      ctx.fillStyle = accentBg ? COLORS.accent : COLORS.ink;
      ctx.fillRect(R(x), R(y), w, h);

      if (!accentBg) {
        ctx.fillStyle = COLORS.accent;
        ctx.fillRect(R(x), R(y), 4, h);
      }

      ctx.fillStyle = COLORS.paper;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, R(x) + (accentBg ? padX : padX + 4), R(y + h / 2) + 1);
      setLetterSpacing(ctx, '0px');
      return w;
    }

    drawKeyChip(x, y, keyText, descText, accent = false) {
      const ctx = this.ctx;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.06em');
      const kw = Math.ceil(ctx.measureText(keyText).width) + 14;
      const kh = 22;

      ctx.fillStyle = accent ? COLORS.accent : COLORS.ink;
      ctx.fillRect(R(x), R(y), kw, kh);
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(R(x) + 1, R(y) + 1, kw - 2, kh - 2);

      ctx.fillStyle = accent ? COLORS.accent : COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(keyText, R(x + kw / 2), R(y + kh / 2) + 1);

      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'left';
      ctx.fillText(descText, R(x) + kw + 7, R(y + kh / 2) + 1);
      const dw = Math.ceil(ctx.measureText(descText).width);
      setLetterSpacing(ctx, '0px');
      return kw + 7 + dw + 18;
    }

    drawStatCard(x, y, w, h, label, value, valueColor = COLORS.ink, sub = '') {
      const ctx = this.ctx;
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(R(x) + 3, R(y) + 3, R(w), R(h));

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(R(x), R(y), R(w), R(h));
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(R(x) + 2, R(y) + 2, R(w) - 4, R(h) - 4);

      // Top-left accent/ink micro bar
      ctx.fillStyle = valueColor === COLORS.accent ? COLORS.accent : COLORS.ink;
      ctx.fillRect(R(x) + 2, R(y) + 2, R(w) - 4, 3);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(label, R(x) + 12, R(y) + 12);

      ctx.fillStyle = valueColor;
      ctx.font = `700 26px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.02em');
      ctx.fillText(value, R(x) + 12, R(y) + 30);

      if (sub) {
        ctx.fillStyle = COLORS.accent;
        ctx.font = `700 10px ${FONT_STACK}`;
        setLetterSpacing(ctx, '0.08em');
        ctx.textAlign = 'right';
        ctx.fillText(sub, R(x + w) - 10, R(y) + 12);
      }
      setLetterSpacing(ctx, '0px');
    }

    drawStartScreen(state) {
      const ctx = this.ctx;
      this.drawPaperAndGrid(true, true);

      // Right-hand framed Level Devil preview diorama card
      const card = { x: 458, y: 78, w: 292, h: 244 };
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(card.x + 5, card.y + 5, card.w, card.h);
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(card.x, card.y, card.w, card.h);
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(card.x + 2, card.y + 2, card.w - 4, card.h - 4);

      // Mini graph grid inside diorama
      ctx.save();
      ctx.beginPath();
      ctx.rect(card.x + 2, card.y + 2, card.w - 4, card.h - 30);
      ctx.clip();

      ctx.fillStyle = COLORS.grey;
      ctx.globalAlpha = 0.5;
      for (let gx = card.x + 32; gx < card.x + card.w; gx += 32) {
        ctx.fillRect(gx, card.y, 1, card.h);
      }
      for (let gy = card.y + 32; gy < card.y + card.h; gy += 32) {
        ctx.fillRect(card.x, gy, card.w, 1);
      }
      ctx.globalAlpha = 1;

      // Watermark "56" inside preview card
      ctx.fillStyle = COLORS.grey;
      ctx.font = `700 104px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.04em');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('56', card.x + card.w - 14, card.y + 178);
      setLetterSpacing(ctx, '0px');

      // Diorama ground, fake hairline ledge, spikes, exit door, and hero sprite
      const floorY = card.y + 184;
      this.drawPlatform({ x: card.x + 2, y: floorY, w: 120, h: 36, kind: 'solid' });
      this.drawPlatform({ x: card.x + 122, y: floorY + 18, w: 64, h: 20, kind: 'solid' });
      this.drawSpike({ x: card.x + 122, baseY: floorY + 18, dir: 'up', popOut: false });
      this.drawSpike({ x: card.x + 138, baseY: floorY + 18, dir: 'up', popOut: false });
      this.drawSpike({ x: card.x + 154, baseY: floorY + 18, dir: 'up', popOut: false });
      this.drawSpike({ x: card.x + 170, baseY: floorY + 18, dir: 'up', popOut: false });
      this.drawPlatform({ x: card.x + 186, y: floorY, w: 104, h: 36, kind: 'solid' });
      this.drawPlatform({
        x: card.x + 122,
        y: floorY - 36,
        w: 64,
        h: 20,
        kind: 'trap_passthrough',
        tell: true,
      });
      this.drawDoor({
        x: card.x + 236,
        y: floorY - 46,
        w: 30,
        h: 46,
        isReal: true,
        knobSide: 'right',
      });

      const blink = Math.sin(state.elapsed * 1.4) > 0.96;
      this.drawHeroSprite(
        card.x + 42,
        floorY - 24,
        24,
        24,
        1,
        0,
        1,
        true,
        blink,
        false,
        state.elapsed,
        0
      );
      ctx.restore();

      // Diorama footer strip
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(card.x + 2, card.y + card.h - 28, card.w - 4, 26);
      ctx.fillStyle = COLORS.paper;
      ctx.font = `700 10px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.1em');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TRUST NOTHING // WATCH FOR TELLS', card.x + card.w / 2, card.y + card.h - 14);
      setLetterSpacing(ctx, '0px');

      this.drawBorders(false);

      // Left column: Tag, Title, Rule, Start Button
      const leftX = 64;
      this.drawTagPill(leftX, 88, '56-LEVEL POOL // 5 RANDOM TRIALS', false);

      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 64px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.03em');
      ctx.fillText('LEVEL RUSH', leftX, 178);

      // Accent divider bar under title
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(leftX, 192, 48, 3);
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(leftX + 54, 193, 290, 1);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `400 13px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.fillText(
        `BEAT 5 TRIALS BEFORE THE ${Math.round(ns.TOTAL_TIME_SECONDS)}S CLOCK RUNS OUT.`,
        leftX,
        224
      );
      setLetterSpacing(ctx, '0px');

      this.drawButtonRect(state.ui.startButton, state.ui.startHovered);

      // Subtle next-batch preview note right of button
      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPACE OR A TO START', leftX + 186, 285);
      setLetterSpacing(ctx, '0px');

      // Bottom keycap controls bar
      let kx = leftX;
      const ky = 388;
      kx += this.drawKeyChip(kx, ky, 'WASD / ARROWS', 'MOVE');
      kx += this.drawKeyChip(kx, ky, 'SPACE / A', 'JUMP');
      const soundLabel = ns.sound && ns.sound.muted ? 'MUTED' : 'SOUND';
      kx += this.drawKeyChip(kx, ky, 'M', soundLabel);
      if (state.pad && state.pad.connected) {
        this.drawKeyChip(kx, ky, 'PAD', 'READY', true);
      }
    }

    drawEndScreen(state) {
      const ctx = this.ctx;
      const isWin = state.screen === 'win';
      const leftX = 64;

      // Full-paper background with ultra-faint blueprint grid
      this.drawPaperAndGrid(true, false);

      // Giant subtle watermark in bottom-right
      ctx.fillStyle = COLORS.grey;
      ctx.font = `700 164px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.04em');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(isWin ? '5/5' : '00.0', LOGICAL_WIDTH - 40, 412);
      setLetterSpacing(ctx, '0px');

      this.drawBorders(false);

      // Top status badge
      this.drawTagPill(
        leftX,
        66,
        isWin ? 'RUN COMPLETE // ALL 5 TRIALS CLEARED' : 'CLOCK EXPIRED // NEXT 5 LEVELS SHUFFLED',
        isWin
      );

      // Huge result word ("CLEARED" or "TIME UP")
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 64px ${FONT_STACK}`;
      setLetterSpacing(ctx, '-0.03em');
      ctx.fillText(isWin ? 'CLEARED' : 'TIME UP', leftX, 152);

      // Accent rule under headline
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(leftX, 166, 64, 3);
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(leftX + 70, 167, 580, 1);

      // 3 Crisp Stat Cards
      const cardY = 186;
      const cardW = 198;
      const cardH = 68;
      const gap = 18;

      if (isWin) {
        const timeUsed = Math.max(0, ns.TOTAL_TIME_SECONDS - state.timeLeft);
        this.drawStatCard(
          leftX,
          cardY,
          cardW,
          cardH,
          'TIME LEFT',
          `${state.timeLeft.toFixed(1)}S`,
          COLORS.accent
        );
        this.drawStatCard(
          leftX + cardW + gap,
          cardY,
          cardW,
          cardH,
          'CLEAR TIME',
          `${timeUsed.toFixed(1)}S`,
          COLORS.ink
        );
        this.drawStatCard(
          leftX + (cardW + gap) * 2,
          cardY,
          cardW,
          cardH,
          'DEATHS',
          `${state.deaths}`,
          COLORS.ink,
          state.deaths === 0 ? 'FLAWLESS' : ''
        );
      } else {
        const currentTrial = state.runLevels && state.runLevels[state.levelIndex];
        const trialTag = currentTrial ? `#${String(currentTrial.id).padStart(2, '0')}` : '--';
        this.drawStatCard(
          leftX,
          cardY,
          cardW,
          cardH,
          'LEVEL REACHED',
          `${state.levelIndex + 1}/${state.totalLevels}`,
          COLORS.accent
        );
        this.drawStatCard(
          leftX + cardW + gap,
          cardY,
          cardW,
          cardH,
          'STOPPED AT',
          `TRIAL ${trialTag}`,
          COLORS.ink
        );
        this.drawStatCard(
          leftX + (cardW + gap) * 2,
          cardY,
          cardW,
          cardH,
          'DEATHS',
          `${state.deaths}`,
          COLORS.ink
        );
      }

      // 5-Trial Batch Recap Strip
      const stripY = 278;
      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(isWin ? 'TRIALS CLEARED' : 'RUN PROGRESS', leftX, stripY);

      const chipY = stripY + 18;
      const chipW = 118;
      const chipH = 28;
      const chipGap = 10;
      const levelsList = state.runLevels || [];
      for (let i = 0; i < state.totalLevels; i++) {
        const cx = leftX + i * (chipW + chipGap);
        const lvlObj = levelsList[i];
        const num = lvlObj ? String(lvlObj.id).padStart(2, '0') : String(i + 1).padStart(2, '0');
        const cleared = isWin || i < state.levelIndex;
        const failedHere = !isWin && i === state.levelIndex;

        ctx.fillStyle = cleared ? COLORS.ink : failedHere ? COLORS.accent : COLORS.grey;
        ctx.fillRect(cx, chipY, chipW, chipH);

        if (!cleared && !failedHere) {
          ctx.fillStyle = COLORS.paper;
          ctx.fillRect(cx + 1, chipY + 1, chipW - 2, chipH - 2);
        }

        ctx.fillStyle = cleared || failedHere ? COLORS.paper : COLORS.ink;
        ctx.font = `700 11px ${FONT_STACK}`;
        setLetterSpacing(ctx, '0.06em');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${i + 1}. #${num}`, cx + 10, chipY + chipH / 2 + 1);

        // Status dot on right of chip
        ctx.fillStyle = cleared ? COLORS.accent : failedHere ? COLORS.paper : COLORS.grey;
        ctx.fillRect(cx + chipW - 14, chipY + 11, 6, 6);
      }
      setLetterSpacing(ctx, '0px');

      // Play Again Button + next batch hint
      this.drawButtonRect(state.ui.playAgainButton, state.ui.playAgainHovered);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 11px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'NEXT 5 RANDOM LEVELS READY  ·  SPACE OR A',
        leftX + state.ui.playAgainButton.w + 20,
        state.ui.playAgainButton.y + state.ui.playAgainButton.h / 2 + 1
      );
      setLetterSpacing(ctx, '0px');
    }

    drawGame(state) {
      const lvl = state.level;

      this.drawPaperAndGrid(true, true);
      this.drawLevelBackdrop(lvl);

      for (const z of lvl.gravityZones) {
        this.drawGravityZone(z, state.elapsed);
      }
      for (const z of lvl.reverseZones) {
        this.drawReverseZone(z, state.elapsed);
      }

      for (const mp of lvl.movingPlatforms) {
        this.drawMovingTrack(mp);
      }

      this.drawSpawnMarker(lvl.spawn);

      for (const d of lvl.doors) {
        this.drawDoor(d);
      }

      for (const s of lvl.spikes) {
        this.drawSpike(s);
      }

      for (const p of lvl.platforms) {
        this.drawPlatform(p, state.elapsed);
      }

      for (const mp of lvl.movingPlatforms) {
        this.drawMovingPlatform(mp);
      }

      for (const fb of lvl.fallingBlocks) {
        this.drawFallingBlock(fb);
      }

      for (const cw of lvl.closingWalls) {
        this.drawClosingWall(cw);
      }

      for (const b of lvl.buttons) {
        this.drawFloorButton(b);
      }

      this.drawFxParticles(state.fxParticles);

      if (state.player.dead) {
        this.drawDeathParticles(state.deathParticles);
      } else if (!state.player.hidden) {
        this.drawPlayer(state.player, state.elapsed);
      }

      this.drawBorders(lvl.hasCeiling);
      this.drawHUD(state);
    }

    drawSpawnMarker(spawn) {
      const ctx = this.ctx;
      const x = R(spawn.x);
      const y = R(spawn.y);
      const s = 24;

      ctx.strokeStyle = COLORS.grey;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x, y, 5, 2);
      ctx.fillRect(x, y, 2, 5);
      ctx.fillRect(x + s - 5, y, 5, 2);
      ctx.fillRect(x + s - 2, y, 2, 5);
      ctx.fillRect(x, y + s - 2, 5, 2);
      ctx.fillRect(x, y + s - 5, 2, 5);
      ctx.fillRect(x + s - 5, y + s - 2, 5, 2);
      ctx.fillRect(x + s - 2, y + s - 5, 2, 5);
    }

    drawGravityZone(z, elapsed) {
      const ctx = this.ctx;
      const x = R(z.x);
      const y = R(z.y);
      const w = R(z.w);
      const h = R(z.h);

      ctx.save();
      ctx.strokeStyle = COLORS.grey;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.restore();

      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x, y, 6, 2);
      ctx.fillRect(x, y, 2, 6);
      ctx.fillRect(x + w - 6, y, 6, 2);
      ctx.fillRect(x + w - 2, y, 2, 6);
      ctx.fillRect(x, y + h - 2, 6, 2);
      ctx.fillRect(x, y + h - 6, 2, 6);
      ctx.fillRect(x + w - 6, y + h - 2, 6, 2);
      ctx.fillRect(x + w - 2, y + h - 6, 2, 6);

      const cx = R(x + w / 2);
      const cy = R(y + h / 2);
      const drift = R(((elapsed * 18) % 12) * z.dir);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;

      for (let i = -1; i <= 1; i++) {
        const oy = cy + i * 12 + drift;
        ctx.beginPath();
        if (z.dir < 0) {
          ctx.moveTo(cx - 6, oy + 3);
          ctx.lineTo(cx, oy - 3);
          ctx.lineTo(cx + 6, oy + 3);
        } else {
          ctx.moveTo(cx - 6, oy - 3);
          ctx.lineTo(cx, oy + 3);
          ctx.lineTo(cx + 6, oy - 3);
        }
        ctx.stroke();
      }
    }

    drawReverseZone(z, elapsed) {
      const ctx = this.ctx;
      const x = R(z.x);
      const y = R(z.y);
      const w = R(z.w);
      const h = R(z.h);

      ctx.save();
      ctx.strokeStyle = COLORS.grey;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.restore();

      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x, y, 6, 2);
      ctx.fillRect(x, y, 2, 6);
      ctx.fillRect(x + w - 6, y, 6, 2);
      ctx.fillRect(x + w - 2, y, 2, 6);

      const cx = R(x + w / 2 + Math.sin(elapsed * 4) * 2);
      const cy = R(y + 28);
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(cx - 10, cy - 1, 20, 2);

      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx - 8, cy - 5);
      ctx.lineTo(cx - 8, cy + 5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + 14, cy);
      ctx.lineTo(cx + 8, cy - 5);
      ctx.lineTo(cx + 8, cy + 5);
      ctx.closePath();
      ctx.fill();
    }

    drawPlatform(p, elapsed = 0) {
      const ctx = this.ctx;

      if (p.kind === 'appear') {
        if (!p.appeared) return;
        if (p.flashFrames > 0) {
          const x = R(p.x);
          const y = R(p.y);
          const w = R(p.w);
          const h = R(p.h);
          ctx.strokeStyle = COLORS.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
          return;
        }
      }

      if (p.kind === 'vanish') {
        if (p.alpha <= 0) {
          if (p.vanishState === 'gone' && p.respawnTimer < 0.35) {
            ctx.save();
            ctx.strokeStyle = COLORS.grey;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(R(p.x) + 0.5, R(p.y) + 0.5, R(p.w) - 1, R(p.h) - 1);
            ctx.restore();
          }
          return;
        }
        const vx = R(p.x);
        const vy = R(p.y);
        const vw = R(p.w);
        const vh = R(p.h);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(vx, vy, vw, vh);
        // Segmented grate interior for fragile vanishing tile
        ctx.fillStyle = COLORS.paper;
        for (let sx = vx + 6; sx < vx + vw - 6; sx += 10) {
          ctx.fillRect(sx, vy + 5, 4, vh - 10);
        }
        ctx.restore();
        return;
      }

      const jitterX =
        p.kind === 'trap_collapse' && p.collapsing && p.collapseDelay > 0
          ? (Math.sin(elapsed * 90) > 0 ? 1 : -1)
          : 0;

      const x = R(p.x + jitterX);
      const y = R(p.y);
      const w = R(p.w);
      const h = R(p.h);
      const isCeiling = y === 0 && h <= 32;

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);

      // Machined platform detailing (shared identically by solid + trap platforms!)
      if (w >= TILE && h >= 16) {
        if (isCeiling) {
          // Ceiling girder trim along bottom crust
          ctx.fillStyle = COLORS.grey;
          ctx.fillRect(x + 4, y + h - 6, w - 8, 1);
          ctx.fillStyle = COLORS.paper;
          for (let sx = x + TILE; sx < x + w; sx += TILE) {
            ctx.fillRect(sx, y + 4, 1, h - 11);
          }
        } else if (h <= 32) {
          // Floating girder / ledge: bottom-corner 2px chamfers + sub-surface trim + tile rivets
          ctx.fillStyle = COLORS.paper;
          ctx.fillRect(x, y + h - 2, 2, 2);
          ctx.fillRect(x + w - 2, y + h - 2, 2, 2);

          // 1px soft grey sub-crust groove broken per 32px tile
          ctx.fillStyle = COLORS.grey;
          for (let tx = x; tx < x + w; tx += TILE) {
            const segW = Math.min(TILE, x + w - tx);
            if (segW >= 12) {
              ctx.fillRect(tx + 4, y + 5, segW - 8, 1);
              ctx.fillRect(tx + 4, y + h - 5, 2, 2);
              ctx.fillRect(tx + segW - 6, y + h - 5, 2, 2);
            }
          }

          // Vertical tile seam notches on underside
          ctx.fillStyle = COLORS.paper;
          for (let sx = x + TILE; sx < x + w; sx += TILE) {
            ctx.fillRect(sx, y + h - 4, 1, 4);
          }
        } else {
          // Deep floor slab: clean 5px top walking crust + tiled masonry panels
          ctx.fillStyle = COLORS.grey;
          for (let tx = x; tx < x + w; tx += TILE) {
            const segW = Math.min(TILE, x + w - tx);
            if (segW >= 12) {
              // Sub-surface horizontal plate groove
              ctx.fillRect(tx + 3, y + 5, segW - 6, 1);
              // Corner bolts inside each 32px block
              ctx.fillRect(tx + 4, y + 9, 2, 2);
              ctx.fillRect(tx + segW - 6, y + 9, 2, 2);
              if (h >= 50) {
                ctx.fillRect(tx + 4, y + 26, 2, 2);
                ctx.fillRect(tx + segW - 6, y + 26, 2, 2);
              }
            }
          }

          // Subtle 1px paper vertical block seams below the 5px walking crust
          ctx.fillStyle = COLORS.paper;
          for (let sx = x + TILE; sx < x + w; sx += TILE) {
            ctx.fillRect(sx, y + 8, 1, Math.min(20, h - 18));
          }
        }
      }

      // Tiny 1px soft grey hairline crack on top edge for half of trap platforms
      if ((p.kind === 'trap_passthrough' || p.kind === 'trap_collapse') && p.tell) {
        ctx.fillStyle = COLORS.grey;
        const crackX = R(x + w * 0.35);
        ctx.fillRect(crackX, y, 10, 1);
        ctx.fillRect(crackX + 4, y + 1, 2, 1);
      }
    }

    drawMovingTrack(mp) {
      const ctx = this.ctx;
      const x1 = R(mp.x1 + mp.w / 2);
      const y1 = R(mp.y1 + mp.h / 2);
      const x2 = R(mp.x2 + mp.w / 2);
      const y2 = R(mp.y2 + mp.h / 2);

      ctx.save();
      ctx.strokeStyle = COLORS.grey;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x1 + 0.5, y1 + 0.5);
      ctx.lineTo(x2 + 0.5, y2 + 0.5);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = COLORS.grey;
      if (Math.abs(x2 - x1) >= Math.abs(y2 - y1)) {
        ctx.fillRect(x1, y1 - 3, 1, 7);
        ctx.fillRect(x2, y2 - 3, 1, 7);
      } else {
        ctx.fillRect(x1 - 3, y1, 7, 1);
        ctx.fillRect(x2 - 3, y2, 7, 1);
      }
    }

    drawMovingPlatform(mp) {
      const ctx = this.ctx;
      const x = R(mp.x);
      const y = R(mp.y);
      const w = R(mp.w);
      const h = R(mp.h);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);

      // Sleek inner track slot & rivets
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x + 8, R(y + h / 2), w - 16, 1);
      ctx.fillRect(x + 8, R(y + h / 2) - 1, 2, 3);
      ctx.fillRect(x + w - 10, R(y + h / 2) - 1, 2, 3);

      // Two small paper-coloured notches on the front edge
      ctx.fillStyle = COLORS.paper;
      if (Math.abs(mp.vx) >= Math.abs(mp.vy)) {
        const notchX = mp.vx >= 0 ? x + w - 4 : x;
        ctx.fillRect(notchX, y + 5, 4, 4);
        ctx.fillRect(notchX, y + h - 9, 4, 4);
      } else {
        const notchY = mp.vy >= 0 ? y + h - 4 : y;
        ctx.fillRect(x + 10, notchY, 4, 4);
        ctx.fillRect(x + w - 14, notchY, 4, 4);
      }
    }

    drawFallingBlock(fb) {
      const ctx = this.ctx;
      const x = R(fb.x);
      const y = R(fb.y);
      const w = R(fb.w);
      const h = R(fb.h);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);

      // Soft grey hairline at the bottom edge hinting it's loose
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(x + 2, y + h - 1, w - 4, 1);

      const cx = R(x + w / 2);
      const cy = R(y + h / 2);
      ctx.fillStyle = COLORS.grey;
      ctx.fillRect(cx - 3, cy - 2, 6, 1);
      ctx.fillRect(cx - 2, cy - 1, 4, 1);
      ctx.fillRect(cx - 1, cy, 2, 1);
    }

    drawClosingWall(cw) {
      const ctx = this.ctx;
      const x = R(cw.x);
      const y = R(cw.y);
      const w = R(cw.w);
      const h = R(cw.h);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = COLORS.paper;
      if (cw.motionSide === 'left') {
        for (let ny = y + 8; ny < y + h - 8; ny += 12) {
          ctx.fillRect(x, ny, 3, 4);
        }
      } else if (cw.motionSide === 'bottom') {
        for (let nx = x + 6; nx < x + w - 6; nx += 10) {
          ctx.fillRect(nx, y + h - 3, 4, 3);
        }
      }

      if (cw.moving) {
        ctx.fillStyle = COLORS.grey;
        if (cw.motionSide === 'left') {
          ctx.fillRect(x + w + 4, y + 8, 1, h - 16);
          ctx.fillRect(x + w + 9, y + 16, 1, h - 32);
        } else if (cw.motionSide === 'bottom') {
          ctx.fillRect(x + 4, y - 5, w - 8, 1);
          ctx.fillRect(x + 8, y - 10, w - 16, 1);
        } else if (cw.motionSide === 'right') {
          ctx.fillRect(x - 5, y + 8, 1, h - 16);
          ctx.fillRect(x - 10, y + 16, 1, h - 32);
        }
      }
    }

    drawFloorButton(b) {
      const ctx = this.ctx;
      const h = b.pressed ? 4 : 8;
      const x = R(b.x);
      const y = R(b.floorY - h);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x - 2, R(b.floorY - 2), 28, 2);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x - 1, y - 1, 26, h + 1);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(x, y, 24, h);
    }

    drawSpike(s) {
      const ctx = this.ctx;
      const progress = s.popOut ? s.progress : 1;
      if (progress <= 0.02) return;

      const x = R(s.x);
      const baseY = R(s.baseY);
      const offset = R(16 * (1 - progress));

      ctx.save();
      ctx.beginPath();
      if (s.dir === 'up') {
        ctx.rect(x, baseY - 16, 16, 16);
      } else {
        ctx.rect(x, baseY, 16, 16);
      }
      ctx.clip();

      ctx.fillStyle = COLORS.ink;
      ctx.beginPath();
      if (s.dir === 'up') {
        const y = baseY + offset;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 8, y - 16);
        ctx.lineTo(x + 16, y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COLORS.paper;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, y - 1);
        ctx.lineTo(x + 7, y - 12);
        ctx.stroke();

        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(x, y - 2, 16, 2);
      } else {
        const y = baseY - offset;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 8, y + 16);
        ctx.lineTo(x + 16, y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COLORS.paper;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 1);
        ctx.lineTo(x + 7, y + 12);
        ctx.stroke();

        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(x, y, 16, 2);
      }

      ctx.restore();
    }

    drawDoor(d) {
      const ctx = this.ctx;
      const x = R(d.x);
      const y = R(d.y);
      const fullW = R(d.w);
      const h = R(d.h);

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x - 2, y + h - 2, fullW + 4, 2);

      if (!d.isReal && d.flipped) {
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(x, y, fullW, h);
        ctx.fillStyle = COLORS.paper;
        ctx.fillRect(x + 3, y + 3, fullW - 6, h - 5);

        const cx = R(x + fullW / 2);
        const baseY = y + h - 2;
        ctx.fillStyle = COLORS.ink;
        ctx.beginPath();
        ctx.moveTo(cx - 10, baseY);
        ctx.lineTo(cx, baseY - 34);
        ctx.lineTo(cx + 10, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = COLORS.paper;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 8, baseY - 2);
        ctx.lineTo(cx - 1, baseY - 28);
        ctx.stroke();
        return;
      }

      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y, fullW, h);
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(x + 3, y + 3, fullW - 6, h - 5);

      let innerW = fullW - 6;
      if (d.opening) {
        const progress = Math.min(1, d.openTimer / TIMINGS.doorOpenDuration);
        innerW = Math.max(0, (fullW - 6) * (1 - progress));
      } else if (!d.isReal && d.flipping) {
        const p = Math.min(1, d.flipTimer / TIMINGS.fakeDoorFlipDuration);
        innerW = Math.max(0, (fullW - 6) * (1 - p));
      }

      const dw = R(innerW);
      if (dw <= 1) return;

      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(x + 3, y + 3, dw, h - 6);

      if (dw >= 14) {
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 6.5, y + 7.5, dw - 7, h - 15);
      }

      if (dw >= 12) {
        ctx.fillStyle = COLORS.paper;
        let knobX = x + 3 + dw - 6;
        let knobY = y + R(h * 0.52);
        if (d.knobSide === 'left') {
          knobX = x + 6;
        } else if (d.knobSide === 'high') {
          knobY = y + R(h * 0.32);
        }
        ctx.fillRect(knobX, knobY, 4, 4);
      }
    }

    /**
     * 2D fusion of Among Us crewmate (backpack, wide glass visor, stubby two-leg walk)
     * and Level Devil sprite (blocky square silhouette, mini devil horns, crisp 2px ink outline).
     */
    drawHeroSprite(
      x,
      y,
      drawW,
      drawH,
      gravityDir,
      moveDir,
      facing,
      onGround,
      eyeClosed,
      inReverse,
      elapsed,
      vy
    ) {
      const ctx = this.ctx;
      const cx = R(x + 12);
      const footY = gravityDir > 0 ? R(y + 24) : R(y);

      let bobOffset = 0;
      if (moveDir === 0 && onGround && Math.abs(vy) < 5) {
        const phase = (elapsed % TIMINGS.idleBreathPeriod) / TIMINGS.idleBreathPeriod;
        bobOffset = Math.sin(phase * Math.PI * 2) > 0 ? -1 : 0;
      }

      const w = R(drawW);
      const h = R(drawH + (bobOffset < 0 ? -1 : 0));
      const scaleX = w / 24;
      const scaleY = h / 24;

      ctx.save();
      ctx.translate(cx, footY);
      if (gravityDir < 0) {
        ctx.rotate(Math.PI);
      }
      ctx.scale(facing * gravityDir * scaleX, scaleY);

      // Walk cycle offsets for the two stubby legs
      let backLegLift = 0;
      let frontLegLift = 0;
      let legSpread = 0;
      if (!onGround) {
        backLegLift = -1;
        frontLegLift = -1;
        legSpread = 1;
      } else if (moveDir !== 0) {
        const stride = Math.sin(elapsed * 24);
        backLegLift = stride > 0.2 ? -2 : 0;
        frontLegLift = stride < -0.2 ? -2 : 0;
        legSpread = Math.abs(stride) > 0.4 ? 1 : 0;
      }

      // 1. Among Us Backpack (on trailing -X side)
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(-12, -17, 5, 11);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(-10, -15, 3, 7);

      // 2. Stubby Two Legs (animated walk/jump)
      // Back leg
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(-7 - legSpread, -6 + backLegLift, 6, 6);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(-5 - legSpread, -5 + backLegLift, 2, 3);
      // Front leg
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(2 + legSpread, -6 + frontLegLift, 6, 6);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(4 + legSpread, -5 + frontLegLift, 2, 3);

      // 3. Level Devil Mini Horns (top corners)
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(-7, -24, 3, 3);
      ctx.fillRect(3, -24, 3, 3);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(-6, -23, 1, 2);
      ctx.fillRect(4, -23, 1, 2);

      // 4. Blocky Crewmate-Devil Torso + Rounded-Top Dome
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(-8, -22, 18, 17);
      // Chamfer top corners cleanly (1px paper cutout outside outline)
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(-8, -22, 1, 1);
      ctx.fillRect(9, -22, 1, 1);
      // Inner accent body fill
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(-6, -20, 14, 13);

      // 5. Wide Among Us Visor + Expressive Devil Gaze
      const lookY = vy * gravityDir > 120 ? 1 : vy * gravityDir < -120 ? -1 : 0;
      const visorX = -1;
      const visorY = -19 + lookY;

      // Visor ink frame
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(visorX, visorY, 12, 8);

      if (eyeClosed) {
        ctx.fillStyle = COLORS.white;
        ctx.fillRect(visorX + 2, visorY + 3, 8, 1);
      } else {
        // Visor glass + lower grey shading
        ctx.fillStyle = COLORS.white;
        ctx.fillRect(visorX + 2, visorY + 2, 8, 4);
        ctx.fillStyle = COLORS.grey;
        ctx.fillRect(visorX + 2, visorY + 5, 8, 1);
        // Specular glint + mischievous tiny dark pupil dot toward front
        ctx.fillStyle = COLORS.paper;
        ctx.fillRect(visorX + 2, visorY + 2, 3, 1);
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(visorX + 7, visorY + 3, 2, 2);
      }

      // 6. Reverse-zone confusion ticks above head
      if (inReverse) {
        ctx.fillStyle = COLORS.ink;
        const tickBounce = Math.sin(elapsed * 12) > 0 ? 0 : -1;
        ctx.fillRect(-5, -27 + tickBounce, 3, 2);
        ctx.fillRect(2, -27 - tickBounce, 3, 2);
      }

      ctx.restore();
    }

    drawPlayer(player, elapsed) {
      if (player.respawnBlinkTimer > 0) {
        const step = Math.floor(player.respawnBlinkTimer / 0.038);
        if (step % 2 === 1) return;
      }

      let scaleX = 1;
      let scaleY = 1;

      if (player.squashTimer > 0) {
        scaleX = 1.2;
        scaleY = 1 / 1.2;
      } else if (player.stretchTimer > 0) {
        const t = player.stretchTimer / TIMINGS.stretchDuration;
        scaleY = 1 + 0.15 * t;
        scaleX = 1 / scaleY;
      }

      const drawW = 24 * scaleX;
      const drawH = 24 * scaleY;

      this.drawHeroSprite(
        player.x,
        player.y,
        drawW,
        drawH,
        player.gravityDir,
        player.moveDir,
        player.facing,
        player.onGround,
        player.eyeClosedTimer > 0,
        player.inReverse,
        elapsed,
        player.vy
      );
    }

    drawFxParticles(particles) {
      const ctx = this.ctx;
      for (const pt of particles) {
        ctx.fillStyle = COLORS[pt.color] || COLORS.grey;
        ctx.fillRect(R(pt.x), R(pt.y), R(pt.size), R(pt.size));
      }
    }

    drawDeathParticles(particles) {
      const ctx = this.ctx;
      for (const p of particles) {
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(R(p.x) - 1, R(p.y) - 1, R(p.size) + 2, R(p.size) + 2);
        ctx.fillStyle = COLORS.accent;
        ctx.fillRect(R(p.x), R(p.y), R(p.size), R(p.size));
      }
    }

    drawHUD(state) {
      const ctx = this.ctx;

      // 1. Top-Left Plaque: LEVEL X/5 + 5 geometric stage pips
      const lvlBox = { x: 24, y: 4, w: 168, h: 24 };
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(lvlBox.x, lvlBox.y, lvlBox.w, lvlBox.h);
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(lvlBox.x + 2, lvlBox.y + 2, lvlBox.w - 4, lvlBox.h - 4);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 13px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `LEVEL ${state.levelIndex + 1}/${state.totalLevels}`,
        lvlBox.x + 10,
        lvlBox.y + lvlBox.h / 2 + 1
      );

      // 5 tiny square level progress pips
      const pipStartX = lvlBox.x + 112;
      const pipY = lvlBox.y + 9;
      for (let i = 0; i < state.totalLevels; i++) {
        if (i < state.levelIndex) {
          ctx.fillStyle = COLORS.ink;
        } else if (i === state.levelIndex) {
          ctx.fillStyle = COLORS.accent;
        } else {
          ctx.fillStyle = COLORS.grey;
        }
        ctx.fillRect(pipStartX + i * 9, pipY, 6, 6);
      }

      // 2. Top-Center Plaque: Large tabular countdown timer (turns accent in last 5s)
      const isUrgent = state.timeLeft <= 5.0;
      const timerBox = { x: 328, y: 2, w: 144, h: 28 };
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(timerBox.x, timerBox.y, timerBox.w, timerBox.h);
      ctx.fillStyle = isUrgent ? COLORS.accent : COLORS.paper;
      ctx.fillRect(timerBox.x + 2, timerBox.y + 2, timerBox.w - 4, timerBox.h - 4);

      const timeDisplay = Math.max(0, state.timeLeft).toFixed(1);
      ctx.fillStyle = isUrgent ? COLORS.paper : COLORS.ink;
      ctx.font = `700 22px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.04em');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(timeDisplay, LOGICAL_WIDTH / 2, timerBox.y + timerBox.h / 2 + 1);

      // 3. Top-Right Plaque: DEATHS N
      const deathBox = { x: 646, y: 4, w: 130, h: 24 };
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(deathBox.x, deathBox.y, deathBox.w, deathBox.h);
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(deathBox.x + 2, deathBox.y + 2, deathBox.w - 4, deathBox.h - 4);

      // Tiny accent status pip when deaths > 0, soft grey when 0
      ctx.fillStyle = state.deaths > 0 ? COLORS.accent : COLORS.grey;
      ctx.fillRect(deathBox.x + 10, deathBox.y + 9, 6, 6);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 13px ${FONT_STACK}`;
      setLetterSpacing(ctx, '0.08em');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `DEATHS ${state.deaths}`,
        deathBox.x + deathBox.w - 10,
        deathBox.y + deathBox.h / 2 + 1
      );
      setLetterSpacing(ctx, '0px');
    }

    drawWipe(wipe) {
      const ctx = this.ctx;
      ctx.fillStyle = COLORS.ink;
      if (wipe.phase === 'in') {
        const w = R(LOGICAL_WIDTH * Math.min(1, wipe.timer / TIMINGS.wipeDuration));
        ctx.fillRect(0, 0, w, LOGICAL_HEIGHT);
      } else {
        const x = R(LOGICAL_WIDTH * Math.min(1, wipe.timer / TIMINGS.wipeDuration));
        ctx.fillRect(x, 0, LOGICAL_WIDTH - x, LOGICAL_HEIGHT);
      }
    }
  }

  ns.Renderer = Renderer;
})(window.LevelRush = window.LevelRush || {});
