(function (ns) {
  const { TILE } = ns;

  function plat(col, row, wCols, hPx = TILE, opts = {}) {
    return {
      x: col * TILE,
      y: row * TILE,
      w: wCols * TILE,
      h: hPx,
      kind: opts.kind || 'solid',
      tell: Boolean(opts.tell),
      triggerX: opts.triggerX ?? null,
      triggerId: opts.triggerId ?? null,
      ...opts,
    };
  }

  function spikeRow(col, baseY, count, dir = 'up') {
    const spikes = [];
    for (let i = 0; i < count; i++) {
      spikes.push({
        x: col * TILE + i * 16,
        baseY,
        dir,
        popOut: false,
      });
    }
    return spikes;
  }

  function popSpikeRow(col, baseY, count, triggerX, dir = 'up') {
    const spikes = [];
    for (let i = 0; i < count; i++) {
      spikes.push({
        x: col * TILE + i * 16,
        baseY,
        dir,
        popOut: true,
        triggerX,
      });
    }
    return spikes;
  }

  function door(col, floorY, isReal, opts = {}) {
    return {
      x: col * TILE + 1,
      y: floorY - 46,
      w: 30,
      h: 46,
      isReal,
      knobSide: opts.knobSide || 'right',
    };
  }

  function getCategory(id) {
    if (id <= 6) return 'ambush';
    if (id <= 12) return 'vanish';
    if (id <= 18) return 'collapse';
    if (id <= 24) return 'moving';
    if (id <= 30) return 'gravity';
    if (id <= 36) return 'reverse';
    if (id <= 42) return 'button';
    if (id <= 48) return 'doors';
    if (id <= 52) return 'crusher';
    return 'gauntlet';
  }

  function makeLevel({
    id,
    title,
    hasCeiling = false,
    spawnCol = 1,
    spawnFloorRow = 12,
    platforms = [],
    movingPlatforms = [],
    spikes = [],
    fallingBlocks = [],
    closingWalls = [],
    gravityZones = [],
    reverseZones = [],
    buttons = [],
    doors = [],
  }) {
    return {
      id,
      title,
      category: getCategory(id),
      numLabel: String(id).padStart(2, '0'),
      hasCeiling,
      spawn: { x: spawnCol * TILE + 4, y: spawnFloorRow * TILE - 24 },
      platforms,
      movingPlatforms,
      spikes,
      fallingBlocks,
      closingWalls,
      gravityZones,
      reverseZones,
      buttons,
      doors,
    };
  }

  const LEVELS = [];

  // =========================================================================
  // 01 - 06: POP-OUT AMBUSH & FAKE BRIDGES
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 1,
      title: 'TRUST ISSUES',
      platforms: [
        plat(0, 12, 7, 66),
        plat(7, 13, 3, 34),
        plat(7, 11, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(10, 12, 3, 66),
        plat(13, 13, 2, 34),
        plat(13, 12, 2, 16, { kind: 'vanish' }),
        plat(15, 12, 10, 66),
        plat(17, 10, 2, 24, { kind: 'appear', triggerX: 15.5 * TILE }),
        plat(20, 8, 4, 24),
      ],
      spikes: [
        ...popSpikeRow(4, 12 * TILE, 4, 2.7 * TILE, 'up'),
        ...spikeRow(7, 13 * TILE, 6, 'up'),
        ...spikeRow(13, 13 * TILE, 4, 'up'),
      ],
      doors: [
        door(22, 12 * TILE, false, { knobSide: 'left' }),
        door(22, 8 * TILE, true, { knobSide: 'right' }),
      ],
    }),

    makeLevel({
      id: 2,
      title: 'BROKEN BRIDGE',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 3, 34),
        plat(6, 12, 3, 16, { kind: 'trap_passthrough', tell: false }),
        plat(9, 12, 5, 66),
        plat(14, 13, 3, 34),
        plat(14, 11, 2, 24, { kind: 'trap_collapse', tell: true }),
        plat(17, 12, 8, 66),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 6, 'up'),
        ...spikeRow(14, 13 * TILE, 6, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 3,
      title: 'DOUBLE TAP',
      platforms: [
        plat(0, 12, 11, 66),
        plat(11, 13, 2, 34),
        plat(13, 12, 12, 66),
        plat(15, 10, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(18, 10, 3, 24),
        plat(21, 8, 4, 24),
      ],
      spikes: [
        ...popSpikeRow(4, 12 * TILE, 2, 3 * TILE, 'up'),
        ...popSpikeRow(8, 12 * TILE, 2, 7 * TILE, 'up'),
        ...spikeRow(11, 13 * TILE, 4, 'up'),
        ...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'high' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 4,
      title: 'STEPPING STONE',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 11, 34),
        plat(6, 11, 2, 24),
        plat(9, 10, 2, 24, { kind: 'trap_passthrough', tell: false }),
        plat(9, 12, 2, 16),
        plat(12, 11, 2, 24),
        plat(16, 12, 9, 66),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 22, 'up'),
        ...popSpikeRow(19, 12 * TILE, 4, 18 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 5,
      title: 'WATCH THE FLOOR',
      platforms: [
        plat(0, 12, 25, 66),
        plat(8, 10, 2, 24),
        plat(11, 8, 3, 24, { kind: 'trap_collapse', tell: true }),
        plat(11, 10, 3, 24),
        plat(16, 9, 2, 24),
      ],
      spikes: [
        ...popSpikeRow(4, 12 * TILE, 2, 3 * TILE, 'up'),
        ...popSpikeRow(10, 12 * TILE, 4, 9 * TILE, 'up'),
        ...popSpikeRow(16, 12 * TILE, 2, 15 * TILE, 'up'),
        ...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 6,
      title: 'BAITED LEAP',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 6, 34),
        plat(7, 10, 2, 24),
        plat(10, 9, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(12, 12, 13, 66),
        plat(15, 10, 2, 24, { kind: 'appear', triggerX: 13.5 * TILE }),
        plat(18, 8, 2, 24),
        plat(21, 8, 4, 24),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 12, 'up'),
        ...popSpikeRow(14, 12 * TILE, 4, 13 * TILE, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    })
  );

  // =========================================================================
  // 07 - 12: VANISHING CROSSINGS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 7,
      title: 'FADE OUT',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 11, 34),
        plat(6, 12, 2, 16, { kind: 'vanish' }),
        plat(9, 11, 2, 16, { kind: 'vanish' }),
        plat(12, 10, 2, 16, { kind: 'vanish' }),
        plat(16, 12, 9, 66),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 22, 'up'),
        ...popSpikeRow(19, 12 * TILE, 2, 18 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 8,
      title: 'GHOST STAIRS',
      platforms: [
        plat(0, 12, 7, 66),
        plat(7, 13, 11, 34),
        plat(7, 10, 2, 16, { kind: 'vanish' }),
        plat(10, 8, 2, 16, { kind: 'vanish' }),
        plat(13, 8, 2, 24),
        plat(16, 10, 2, 16, { kind: 'vanish' }),
        plat(18, 12, 7, 66),
      ],
      spikes: [
        ...spikeRow(7, 13 * TILE, 22, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 9,
      title: 'NO HESITATION',
      platforms: [
        plat(0, 12, 4, 66),
        plat(4, 13, 16, 34),
        plat(5, 12, 2, 16, { kind: 'vanish' }),
        plat(8, 12, 2, 16, { kind: 'vanish' }),
        plat(11, 12, 2, 24),
        plat(14, 11, 2, 16, { kind: 'vanish' }),
        plat(17, 11, 2, 16, { kind: 'vanish' }),
        plat(20, 12, 5, 66),
      ],
      spikes: [...spikeRow(4, 13 * TILE, 32, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 10,
      title: 'THIN ICE',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 8, 34),
        plat(7, 11, 2, 16, { kind: 'vanish' }),
        plat(10, 11, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(10, 9, 2, 16, { kind: 'vanish' }),
        plat(14, 12, 11, 66),
        plat(19, 10, 2, 16, { kind: 'vanish' }),
        plat(22, 8, 3, 24),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 16, 'up'),
        ...popSpikeRow(17, 12 * TILE, 2, 16 * TILE, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 11,
      title: 'HALF LIFE',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 9, 34),
        plat(6, 12, 2, 16, { kind: 'vanish' }),
        plat(9, 12, 2, 24),
        plat(12, 11, 2, 16, { kind: 'vanish' }),
        plat(14, 12, 11, 66),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 18, 'up'),
        ...popSpikeRow(16, 12 * TILE, 2, 15 * TILE, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 12,
      title: 'PHANTOM DECK',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 13, 34),
        plat(7, 10, 2, 24),
        plat(10, 10, 2, 16, { kind: 'vanish' }),
        plat(13, 10, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(13, 8, 2, 24),
        plat(16, 9, 2, 16, { kind: 'vanish' }),
        plat(19, 12, 6, 66),
      ],
      spikes: [...spikeRow(6, 13 * TILE, 26, 'up')],
      doors: [door(23, 12 * TILE, true)],
    })
  );

  // =========================================================================
  // 13 - 18: COLLAPSING DECOYS & FALLING BLOCKS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 13,
      title: 'SKY FALL',
      platforms: [
        plat(0, 12, 8, 66),
        plat(8, 13, 3, 34),
        plat(11, 12, 14, 66),
      ],
      fallingBlocks: [
        { x: 5 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 4.5 * TILE },
        { x: 14 * TILE, y: 2 * TILE, w: 64, h: 32, triggerX: 13 * TILE },
        { x: 20 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 19 * TILE },
      ],
      spikes: [...spikeRow(8, 13 * TILE, 6, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 14,
      title: 'CRUMBLE',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 12, 34),
        plat(6, 11, 2, 24, { kind: 'trap_collapse', tell: true }),
        plat(9, 10, 2, 24),
        plat(12, 11, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(15, 11, 2, 24),
        plat(17, 12, 8, 66),
      ],
      fallingBlocks: [
        { x: 19 * TILE, y: 2 * TILE, w: 64, h: 32, triggerX: 18 * TILE },
      ],
      spikes: [...spikeRow(5, 13 * TILE, 24, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 15,
      title: 'FALSE ROOF',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 10, 66),
        plat(10, 13, 3, 34),
        plat(13, 12, 12, 66),
        plat(16, 10, 2, 24, { kind: 'trap_collapse', tell: true }),
        plat(19, 9, 2, 24),
        plat(22, 8, 3, 24),
      ],
      fallingBlocks: [
        { x: 6 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 5 * TILE },
        { x: 14 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 13 * TILE },
      ],
      spikes: [...spikeRow(10, 13 * TILE, 6, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 16,
      title: 'LOOSE CEILING',
      platforms: [
        plat(0, 12, 25, 66),
        plat(9, 10, 2, 24, { kind: 'trap_passthrough', tell: false }),
        plat(15, 10, 2, 24),
      ],
      fallingBlocks: [
        { x: 4 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 3.2 * TILE },
        { x: 8 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 7.2 * TILE },
        { x: 12 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 11.2 * TILE },
        { x: 18 * TILE, y: 2 * TILE, w: 64, h: 32, triggerX: 17 * TILE },
      ],
      spikes: [...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 17,
      title: 'TRAP LADDER',
      platforms: [
        plat(0, 12, 7, 66),
        plat(7, 13, 10, 34),
        plat(8, 10, 2, 24),
        plat(11, 8, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(11, 11, 2, 24),
        plat(14, 9, 2, 24),
        plat(17, 12, 8, 66),
      ],
      fallingBlocks: [
        { x: 20 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 19 * TILE },
      ],
      spikes: [...spikeRow(7, 13 * TILE, 20, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 18,
      title: 'HEAVY METAL',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 4, 34),
        plat(10, 12, 5, 66),
        plat(15, 13, 3, 34),
        plat(18, 12, 7, 66),
        plat(20, 10, 2, 24, { kind: 'appear', triggerX: 18.5 * TILE }),
        plat(22, 8, 3, 24),
      ],
      fallingBlocks: [
        { x: 12 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 11 * TILE },
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 8, 'up'),
        ...spikeRow(15, 13 * TILE, 6, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 8 * TILE, true),
      ],
    })
  );

  // =========================================================================
  // 19 - 24: MOVING FERRIES & ELEVATORS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 19,
      title: 'FERRY CROSSING',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 10, 34),
        plat(15, 12, 10, 66),
      ],
      movingPlatforms: [
        { x1: 5 * TILE, y1: 12 * TILE, x2: 12 * TILE, y2: 12 * TILE, w: 96, h: 24, speed: 120 },
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 20, 'up'),
        ...popSpikeRow(18, 12 * TILE, 2, 17 * TILE, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 20,
      title: 'TWIN SHUTTLES',
      platforms: [
        plat(0, 12, 4, 66),
        plat(4, 13, 15, 34),
        plat(10, 11, 2, 24),
        plat(19, 12, 6, 66),
      ],
      movingPlatforms: [
        { x1: 4 * TILE, y1: 12 * TILE, x2: 8 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 105 },
        { x1: 12 * TILE, y1: 11 * TILE, x2: 17 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 115 },
      ],
      spikes: [...spikeRow(4, 13 * TILE, 30, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 21,
      title: 'THE ELEVATOR',
      platforms: [
        plat(0, 12, 12, 66),
        plat(12, 13, 4, 34),
        plat(16, 8, 9, 24),
        plat(16, 12, 9, 66),
      ],
      movingPlatforms: [
        { x1: 13 * TILE, y1: 12 * TILE, x2: 13 * TILE, y2: 8 * TILE, w: 64, h: 24, speed: 85 },
      ],
      spikes: [
        ...popSpikeRow(6, 12 * TILE, 2, 5 * TILE, 'up'),
        ...spikeRow(12, 13 * TILE, 8, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 22,
      title: 'AIR RAID',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 11, 34),
        plat(16, 12, 9, 66),
      ],
      movingPlatforms: [
        { x1: 5 * TILE, y1: 12 * TILE, x2: 13 * TILE, y2: 12 * TILE, w: 96, h: 24, speed: 110 },
      ],
      fallingBlocks: [
        { x: 9 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 8 * TILE },
        { x: 19 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 18 * TILE },
      ],
      spikes: [...spikeRow(5, 13 * TILE, 22, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 23,
      title: 'EXPRESS LIFT',
      platforms: [
        plat(0, 12, 8, 66),
        plat(8, 13, 5, 34),
        plat(13, 12, 12, 66),
        plat(18, 9, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(20, 7, 5, 24),
      ],
      movingPlatforms: [
        { x1: 9 * TILE, y1: 12 * TILE, x2: 11 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 100 },
        { x1: 15 * TILE, y1: 11 * TILE, x2: 15 * TILE, y2: 7 * TILE, w: 64, h: 24, speed: 80 },
      ],
      spikes: [...spikeRow(8, 13 * TILE, 10, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 7 * TILE, true),
      ],
    }),

    makeLevel({
      id: 24,
      title: 'NOTCHED TRACK',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 8, 34),
        plat(13, 12, 3, 66),
        plat(16, 13, 4, 34),
        plat(20, 12, 5, 66),
      ],
      movingPlatforms: [
        { x1: 5 * TILE, y1: 12 * TILE, x2: 11 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 125 },
        { x1: 16 * TILE, y1: 11 * TILE, x2: 18 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 95 },
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 16, 'up'),
        ...spikeRow(16, 13 * TILE, 8, 'up'),
      ],
      doors: [door(23, 12 * TILE, true)],
    })
  );

  // =========================================================================
  // 25 - 30: GRAVITY FLIP CHAMBERS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 25,
      title: 'UPSIDE DOWN',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 6, 66),
        plat(6, 13, 11, 34),
        plat(12, 11, 2, 98),
        plat(17, 12, 8, 66),
        plat(18, 10, 2, 24),
        plat(21, 10, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(21, 8, 4, 24),
      ],
      movingPlatforms: [
        { x1: 14 * TILE, y1: 11 * TILE, x2: 15 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 95 },
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 22, 'up'),
        ...spikeRow(8, 1 * TILE, 4, 'down'),
      ],
      fallingBlocks: [{ x: 19 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 18 * TILE }],
      gravityZones: [
        { x: 5 * TILE, y: 1 * TILE, w: 7 * TILE, h: 11 * TILE, dir: -1 },
        { x: 12 * TILE, y: 1 * TILE, w: 4 * TILE, h: 10 * TILE, dir: 1 },
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 26,
      title: 'CEILING WALK',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 5, 66),
        plat(5, 13, 12, 34),
        plat(17, 12, 8, 66),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 24, 'up'),
        ...spikeRow(7, 1 * TILE, 2, 'down'),
        ...spikeRow(12, 1 * TILE, 2, 'down'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      gravityZones: [
        { x: 4 * TILE, y: 1 * TILE, w: 12 * TILE, h: 11 * TILE, dir: -1 },
        { x: 16 * TILE, y: 1 * TILE, w: 3 * TILE, h: 11 * TILE, dir: 1 },
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 27,
      title: 'FLIP FLOP',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 5, 66),
        plat(5, 13, 4, 34),
        plat(9, 12, 4, 66),
        plat(13, 13, 4, 34),
        plat(17, 12, 8, 66),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 8, 'up'),
        ...spikeRow(13, 13 * TILE, 8, 'up'),
        ...spikeRow(6, 1 * TILE, 2, 'down'),
        ...spikeRow(15, 1 * TILE, 2, 'down'),
      ],
      gravityZones: [
        { x: 4 * TILE, y: 1 * TILE, w: 5 * TILE, h: 11 * TILE, dir: -1 },
        { x: 13 * TILE, y: 1 * TILE, w: 4 * TILE, h: 11 * TILE, dir: -1 },
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 28,
      title: 'ZERO G TRAP',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 6, 66),
        plat(6, 13, 10, 34),
        plat(16, 12, 9, 66),
        plat(19, 10, 2, 24, { kind: 'appear', triggerX: 17 * TILE }),
        plat(22, 8, 3, 24),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 20, 'up'),
        ...spikeRow(9, 1 * TILE, 4, 'down'),
      ],
      gravityZones: [
        { x: 5 * TILE, y: 1 * TILE, w: 10 * TILE, h: 11 * TILE, dir: -1 },
        { x: 15 * TILE, y: 1 * TILE, w: 3 * TILE, h: 11 * TILE, dir: 1 },
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 29,
      title: 'INVERTED FERRY',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 5, 66),
        plat(5, 13, 13, 34),
        plat(18, 12, 7, 66),
      ],
      movingPlatforms: [
        { x1: 11 * TILE, y1: 11 * TILE, x2: 15 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 100 },
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 26, 'up'),
        ...spikeRow(7, 1 * TILE, 2, 'down'),
      ],
      gravityZones: [
        { x: 4 * TILE, y: 1 * TILE, w: 6 * TILE, h: 11 * TILE, dir: -1 },
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 30,
      title: 'ANTIGRAVITY',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 6, 66),
        plat(6, 13, 10, 34),
        plat(9, 4, 2, 24),
        plat(16, 12, 9, 66),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 20, 'up'),
        ...spikeRow(7, 1 * TILE, 2, 'down'),
        ...spikeRow(13, 1 * TILE, 2, 'down'),
      ],
      fallingBlocks: [{ x: 19 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 18 * TILE }],
      gravityZones: [
        { x: 5 * TILE, y: 1 * TILE, w: 10 * TILE, h: 11 * TILE, dir: -1 },
      ],
      doors: [door(23, 12 * TILE, true)],
    })
  );

  // =========================================================================
  // 31 - 36: REVERSE CONTROL MAZES
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 31,
      title: 'MIND GAMES',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 10, 34),
        plat(6, 11, 2, 24),
        plat(9, 10, 2, 24, { kind: 'vanish' }),
        plat(12, 11, 2, 24, { kind: 'vanish' }),
        plat(15, 12, 10, 66),
        plat(19, 10, 2, 24, { kind: 'appear', triggerId: 'r31_btn' }),
        plat(22, 8, 3, 24),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 20, 'up'),
        ...popSpikeRow(16, 12 * TILE, 2, 14.8 * TILE, 'up'),
      ],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 64,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 18.5 * TILE,
          vx: -175,
          vy: 0,
          stopX: 21 * TILE,
          motionSide: 'left',
        },
      ],
      reverseZones: [{ x: 5 * TILE, y: 5 * TILE, w: 10 * TILE, h: 7 * TILE }],
      buttons: [{ x: 17 * TILE + 4, floorY: 12 * TILE, triggerId: 'r31_btn' }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 32,
      title: 'MIRROR WALK',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 8, 34),
        plat(7, 11, 2, 24),
        plat(10, 10, 2, 24),
        plat(14, 12, 11, 66),
      ],
      spikes: [
        ...spikeRow(6, 13 * TILE, 16, 'up'),
        ...popSpikeRow(17, 12 * TILE, 2, 16 * TILE, 'up'),
      ],
      reverseZones: [{ x: 6 * TILE, y: 5 * TILE, w: 12 * TILE, h: 7 * TILE }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 33,
      title: 'BACKWARDS DAY',
      platforms: [
        plat(0, 12, 8, 66),
        plat(8, 13, 6, 34),
        plat(14, 12, 11, 66),
        plat(17, 10, 2, 24),
        plat(20, 8, 5, 24),
      ],
      movingPlatforms: [
        { x1: 8 * TILE, y1: 12 * TILE, x2: 12 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 100 },
      ],
      spikes: [...spikeRow(8, 13 * TILE, 12, 'up')],
      reverseZones: [{ x: 7 * TILE, y: 5 * TILE, w: 8 * TILE, h: 7 * TILE }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'high' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 34,
      title: 'DOUBLE CROSS',
      platforms: [
        plat(0, 12, 4, 66),
        plat(4, 13, 4, 34),
        plat(5, 11, 2, 24),
        plat(8, 12, 4, 66),
        plat(12, 13, 5, 34),
        plat(13, 11, 2, 24),
        plat(17, 12, 8, 66),
      ],
      spikes: [
        ...spikeRow(4, 13 * TILE, 8, 'up'),
        ...spikeRow(12, 13 * TILE, 10, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      reverseZones: [
        { x: 4 * TILE, y: 6 * TILE, w: 4 * TILE, h: 6 * TILE },
        { x: 12 * TILE, y: 6 * TILE, w: 5 * TILE, h: 6 * TILE },
      ],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 35,
      title: 'BRAIN TWIST',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 10, 34),
        plat(7, 10, 2, 24),
        plat(10, 9, 2, 16, { kind: 'vanish' }),
        plat(13, 10, 2, 24),
        plat(16, 12, 9, 66),
      ],
      fallingBlocks: [{ x: 19 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 18 * TILE }],
      spikes: [...spikeRow(6, 13 * TILE, 20, 'up')],
      reverseZones: [{ x: 6 * TILE, y: 5 * TILE, w: 10 * TILE, h: 7 * TILE }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 36,
      title: 'WRONG WAY',
      platforms: [
        plat(0, 12, 25, 66),
        plat(8, 10, 2, 24, { kind: 'trap_collapse', tell: true }),
        plat(14, 10, 2, 24),
        plat(18, 8, 2, 24),
        plat(21, 8, 4, 24),
      ],
      spikes: [
        ...popSpikeRow(6, 12 * TILE, 2, 5 * TILE, 'up'),
        ...popSpikeRow(11, 12 * TILE, 2, 10 * TILE, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      reverseZones: [{ x: 7 * TILE, y: 5 * TILE, w: 11 * TILE, h: 7 * TILE }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 8 * TILE, true),
      ],
    })
  );

  // =========================================================================
  // 37 - 42: BUTTON & GATE PUZZLE TRAPS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 37,
      title: 'THE SQUEEZE',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 8, 34),
        plat(13, 12, 12, 66),
        plat(16, 9, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(19, 5, 6, 64),
      ],
      movingPlatforms: [
        { x1: 5 * TILE, y1: 12 * TILE, x2: 10 * TILE, y2: 12 * TILE, w: 96, h: 24, speed: 115 },
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 16, 'up'),
        ...popSpikeRow(21.5, 12 * TILE, 2, 20.5 * TILE, 'up'),
      ],
      fallingBlocks: [{ x: 14 * TILE, y: 2 * TILE, w: 64, h: 32, triggerX: 13 * TILE }],
      closingWalls: [
        {
          x: 20 * TILE,
          y: 7 * TILE,
          w: 32,
          h: 160,
          closedY: 7 * TILE,
          openY: 2 * TILE,
          mode: 'gate_retract',
          triggerId: 'b37_gate',
          motionSide: 'bottom',
        },
      ],
      buttons: [{ x: 18 * TILE + 4, floorY: 12 * TILE, triggerId: 'b37_gate' }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 38,
      title: 'KEY PRESS',
      platforms: [
        plat(0, 12, 10, 66),
        plat(10, 13, 8, 34),
        plat(11, 11, 2, 24, { kind: 'appear', triggerId: 'b38_bridge' }),
        plat(14, 10, 2, 24, { kind: 'appear', triggerId: 'b38_bridge' }),
        plat(18, 12, 7, 66),
      ],
      spikes: [
        ...spikeRow(10, 13 * TILE, 16, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      buttons: [{ x: 8 * TILE + 4, floorY: 12 * TILE, triggerId: 'b38_bridge' }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 39,
      title: 'LOCKSMITH',
      platforms: [
        plat(0, 12, 8, 66),
        plat(8, 13, 4, 34),
        plat(12, 12, 13, 66),
        plat(18, 5, 7, 64),
      ],
      spikes: [
        ...spikeRow(8, 13 * TILE, 8, 'up'),
        ...popSpikeRow(14, 12 * TILE, 2, 13 * TILE, 'up'),
      ],
      closingWalls: [
        {
          x: 20 * TILE,
          y: 7 * TILE,
          w: 32,
          h: 160,
          closedY: 7 * TILE,
          openY: 2 * TILE,
          mode: 'gate_retract',
          triggerId: 'b39_gate',
          motionSide: 'bottom',
        },
      ],
      buttons: [{ x: 17 * TILE + 4, floorY: 12 * TILE, triggerId: 'b39_gate' }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 40,
      title: 'SKY BRIDGE',
      platforms: [
        plat(0, 12, 7, 66),
        plat(7, 13, 10, 34),
        plat(8, 10, 2, 24),
        plat(11, 8, 2, 24, { kind: 'appear', triggerId: 'b40_sky' }),
        plat(14, 8, 2, 24, { kind: 'appear', triggerId: 'b40_sky' }),
        plat(17, 12, 8, 66),
      ],
      spikes: [...spikeRow(7, 13 * TILE, 20, 'up')],
      buttons: [{ x: 9 * TILE - 12, floorY: 10 * TILE, triggerId: 'b40_sky' }],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 41,
      title: 'TRAP SWITCH',
      platforms: [
        plat(0, 12, 25, 66),
        plat(15, 10, 2, 24, { kind: 'appear', triggerId: 'b41_up' }),
        plat(18, 8, 2, 24, { kind: 'appear', triggerId: 'b41_up' }),
        plat(21, 8, 4, 24),
      ],
      fallingBlocks: [{ x: 10 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 9 * TILE }],
      spikes: [
        ...popSpikeRow(6, 12 * TILE, 2, 5 * TILE, 'up'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      buttons: [{ x: 13 * TILE + 4, floorY: 12 * TILE, triggerId: 'b41_up' }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 42,
      title: 'PRESS TO PASS',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 6, 34),
        plat(7, 11, 2, 24, { kind: 'vanish' }),
        plat(11, 12, 14, 66),
        plat(19, 5, 6, 64),
      ],
      spikes: [...spikeRow(5, 13 * TILE, 12, 'up')],
      closingWalls: [
        {
          x: 20 * TILE,
          y: 7 * TILE,
          w: 32,
          h: 160,
          closedY: 7 * TILE,
          openY: 2 * TILE,
          mode: 'gate_retract',
          triggerId: 'b42_gate',
          motionSide: 'bottom',
        },
      ],
      buttons: [{ x: 16 * TILE + 4, floorY: 12 * TILE, triggerId: 'b42_gate' }],
      doors: [door(23, 12 * TILE, true)],
    })
  );

  // =========================================================================
  // 43 - 48: DOOR BAIT & SWITCH
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 43,
      title: 'THREE DOORS',
      platforms: [
        plat(0, 12, 25, 66),
        plat(11, 10, 2, 24),
        plat(14, 8, 4, 24),
        plat(20, 10, 2, 24, { kind: 'trap_passthrough', tell: true }),
      ],
      spikes: [...popSpikeRow(7, 12 * TILE, 2, 6 * TILE, 'up')],
      doors: [
        door(19, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(16, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 44,
      title: 'DECOY EXIT',
      platforms: [
        plat(0, 12, 11, 66),
        plat(11, 13, 3, 34),
        plat(14, 12, 11, 66),
        plat(5, 10, 2, 24, { kind: 'appear', triggerX: 16 * TILE }),
        plat(2, 8, 3, 24),
      ],
      spikes: [
        ...spikeRow(11, 13 * TILE, 6, 'up'),
        ...popSpikeRow(19, 12 * TILE, 2, 18 * TILE, 'up'),
      ],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'high' }),
        door(3, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 45,
      title: 'KNOB TELL',
      platforms: [
        plat(0, 12, 25, 66),
        plat(15, 10, 2, 24),
        plat(18, 8, 7, 24),
      ],
      fallingBlocks: [{ x: 11 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 10 * TILE }],
      doors: [
        door(22, 12 * TILE, false, { knobSide: 'left' }),
        door(20, 8 * TILE, false, { knobSide: 'high' }),
        door(23, 8 * TILE, true, { knobSide: 'right' }),
      ],
    }),

    makeLevel({
      id: 46,
      title: 'HIDDEN PATH',
      platforms: [
        plat(0, 12, 8, 66),
        plat(8, 13, 4, 34),
        plat(12, 12, 13, 66),
        plat(14, 10, 2, 24, { kind: 'appear', triggerX: 13 * TILE }),
        plat(17, 8, 2, 24, { kind: 'appear', triggerX: 15 * TILE }),
        plat(20, 7, 5, 24),
      ],
      spikes: [...spikeRow(8, 13 * TILE, 8, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 7 * TILE, true),
      ],
    }),

    makeLevel({
      id: 47,
      title: 'MIRAGE',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 6, 34),
        plat(7, 11, 2, 24),
        plat(10, 11, 2, 24, { kind: 'vanish' }),
        plat(12, 12, 13, 66),
        plat(16, 10, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(19, 9, 2, 24),
        plat(22, 8, 3, 24),
      ],
      spikes: [...spikeRow(6, 13 * TILE, 12, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 48,
      title: 'BLUFF',
      platforms: [
        plat(0, 12, 25, 66),
        plat(9, 10, 2, 24),
        plat(12, 8, 2, 24),
        plat(15, 7, 3, 24),
      ],
      spikes: [
        ...popSpikeRow(5, 12 * TILE, 2, 4 * TILE, 'up'),
        ...popSpikeRow(19, 12 * TILE, 2, 18 * TILE, 'up'),
      ],
      doors: [
        door(22, 12 * TILE, false, { knobSide: 'right' }),
        door(16, 7 * TILE, true),
      ],
    })
  );

  // =========================================================================
  // 49 - 52: CLOSING WALL CRUSHERS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 49,
      title: 'CRUSHER ALLEY',
      platforms: [
        plat(0, 12, 25, 66),
        plat(15, 10, 2, 24),
        plat(18, 8, 7, 24),
      ],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 48,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 16 * TILE,
          vx: -185,
          vy: 0,
          stopX: 18 * TILE,
          motionSide: 'left',
        },
      ],
      spikes: [...popSpikeRow(7, 12 * TILE, 2, 6 * TILE, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 50,
      title: 'PISTON RUN',
      platforms: [
        plat(0, 12, 25, 66),
        plat(10, 5, 15, 64),
      ],
      closingWalls: [
        {
          x: 19 * TILE,
          y: 7 * TILE,
          w: 32,
          h: 160,
          closedY: 7 * TILE,
          openY: 2 * TILE,
          mode: 'gate_retract',
          triggerId: 'c50_gate',
          motionSide: 'bottom',
        },
      ],
      buttons: [{ x: 13 * TILE + 4, floorY: 12 * TILE, triggerId: 'c50_gate' }],
      spikes: [...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up')],
      doors: [door(23, 12 * TILE, true)],
    }),

    makeLevel({
      id: 51,
      title: 'SLIDING DOOM',
      platforms: [
        plat(0, 12, 6, 66),
        plat(6, 13, 5, 34),
        plat(11, 12, 14, 66),
        plat(16, 10, 2, 24, { kind: 'appear', triggerX: 14.5 * TILE }),
        plat(19, 8, 6, 24),
      ],
      movingPlatforms: [
        { x1: 6 * TILE, y1: 12 * TILE, x2: 9 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 110 },
      ],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 64,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 17 * TILE,
          vx: -165,
          vy: 0,
          stopX: 20 * TILE,
          motionSide: 'left',
        },
      ],
      spikes: [...spikeRow(6, 13 * TILE, 10, 'up')],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'high' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 52,
      title: 'PANIC CORRIDOR',
      platforms: [
        plat(0, 12, 25, 66),
        plat(16, 9, 2, 24),
        plat(19, 7, 6, 24),
      ],
      fallingBlocks: [{ x: 8 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 7 * TILE }],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 64,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 15 * TILE,
          vx: -195,
          vy: 0,
          stopX: 19 * TILE,
          motionSide: 'left',
        },
      ],
      spikes: [...popSpikeRow(13, 12 * TILE, 2, 12 * TILE, 'up')],
      doors: [door(23, 7 * TILE, true)],
    })
  );

  // =========================================================================
  // 53 - 56: MASTER MIX GAUNTLETS
  // =========================================================================
  LEVELS.push(
    makeLevel({
      id: 53,
      title: 'FINAL GAUNTLET',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 4, 66),
        plat(4, 13, 6, 34),
        plat(10, 12, 2, 66),
        plat(12, 13, 3, 34),
        plat(15, 12, 10, 66),
        plat(16, 9, 2, 24, { kind: 'trap_collapse', tell: false }),
        plat(19, 10, 2, 24, { kind: 'appear', triggerId: 'm53_btn' }),
        plat(23, 7, 2, 24),
      ],
      movingPlatforms: [
        { x1: 4 * TILE, y1: 12 * TILE, x2: 8 * TILE, y2: 12 * TILE, w: 64, h: 24, speed: 125 },
        { x1: 21 * TILE, y1: 9 * TILE, x2: 21 * TILE, y2: 7 * TILE, w: 64, h: 24, speed: 72 },
      ],
      spikes: [
        ...spikeRow(4, 13 * TILE, 12, 'up'),
        ...spikeRow(12, 13 * TILE, 6, 'up'),
        ...spikeRow(12, 1 * TILE, 2, 'down'),
        ...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up'),
      ],
      fallingBlocks: [{ x: 7 * TILE, y: 1 * TILE, w: 32, h: 32, triggerX: 5.5 * TILE }],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 32,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 19.5 * TILE,
          vx: -145,
          vy: 0,
          stopX: 22 * TILE,
          motionSide: 'left',
        },
      ],
      gravityZones: [{ x: 11 * TILE, y: 1 * TILE, w: 4 * TILE, h: 11 * TILE, dir: -1 }],
      reverseZones: [{ x: 15 * TILE, y: 5 * TILE, w: 4 * TILE, h: 7 * TILE }],
      buttons: [{ x: 18 * TILE + 4, floorY: 12 * TILE, triggerId: 'm53_btn' }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'high' }),
        door(23, 7 * TILE, true),
      ],
    }),

    makeLevel({
      id: 54,
      title: 'DEVIL CIRCUIT',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 5, 66),
        plat(5, 13, 10, 34),
        plat(10, 11, 2, 16, { kind: 'vanish' }),
        plat(15, 12, 10, 66),
        plat(18, 10, 2, 24, { kind: 'appear', triggerId: 'm54_btn' }),
        plat(21, 8, 4, 24),
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 20, 'up'),
        ...spikeRow(6, 1 * TILE, 2, 'down'),
        ...popSpikeRow(19, 12 * TILE, 2, 18 * TILE, 'up'),
      ],
      gravityZones: [{ x: 4 * TILE, y: 1 * TILE, w: 5 * TILE, h: 11 * TILE, dir: -1 }],
      reverseZones: [{ x: 10 * TILE, y: 5 * TILE, w: 5 * TILE, h: 7 * TILE }],
      buttons: [{ x: 17 * TILE + 4, floorY: 12 * TILE, triggerId: 'm54_btn' }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 55,
      title: 'CRUEL INTENT',
      platforms: [
        plat(0, 12, 5, 66),
        plat(5, 13, 9, 34),
        plat(6, 11, 2, 24, { kind: 'trap_passthrough', tell: true }),
        plat(14, 12, 11, 66),
        plat(17, 10, 2, 16, { kind: 'vanish' }),
        plat(20, 8, 5, 24),
      ],
      movingPlatforms: [
        { x1: 9 * TILE, y1: 11 * TILE, x2: 12 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 120 },
      ],
      fallingBlocks: [{ x: 15 * TILE, y: 2 * TILE, w: 32, h: 32, triggerX: 14 * TILE }],
      spikes: [
        ...spikeRow(5, 13 * TILE, 18, 'up'),
        ...popSpikeRow(21, 12 * TILE, 2, 20 * TILE, 'up'),
      ],
      reverseZones: [{ x: 14 * TILE, y: 6 * TILE, w: 4 * TILE, h: 6 * TILE }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'right' }),
        door(23, 8 * TILE, true),
      ],
    }),

    makeLevel({
      id: 56,
      title: 'LAST LAUGH',
      hasCeiling: true,
      platforms: [
        plat(0, 0, 25, 32),
        plat(0, 12, 5, 66),
        plat(5, 13, 10, 34),
        plat(11, 11, 2, 24),
        plat(15, 12, 10, 66),
        plat(19, 10, 2, 24, { kind: 'appear', triggerId: 'm56_btn' }),
        plat(22, 8, 3, 24),
      ],
      movingPlatforms: [
        { x1: 12 * TILE, y1: 11 * TILE, x2: 13 * TILE, y2: 11 * TILE, w: 64, h: 24, speed: 105 },
      ],
      spikes: [
        ...spikeRow(5, 13 * TILE, 20, 'up'),
        ...spikeRow(7, 1 * TILE, 2, 'down'),
        ...popSpikeRow(20, 12 * TILE, 2, 19 * TILE, 'up'),
      ],
      closingWalls: [
        {
          x: 24 * TILE,
          y: 10 * TILE,
          w: 64,
          h: 64,
          mode: 'slide_trigger',
          triggerX: 18 * TILE,
          vx: -175,
          vy: 0,
          stopX: 21 * TILE,
          motionSide: 'left',
        },
      ],
      gravityZones: [{ x: 4 * TILE, y: 1 * TILE, w: 6 * TILE, h: 11 * TILE, dir: -1 }],
      buttons: [{ x: 17 * TILE + 4, floorY: 12 * TILE, triggerId: 'm56_btn' }],
      doors: [
        door(23, 12 * TILE, false, { knobSide: 'left' }),
        door(23, 8 * TILE, true),
      ],
    })
  );

  /**
   * Anti-repetition deck shuffler (5 levels per run from 56-level pool).
   * Persists the remaining deck + last served batch in localStorage so reloads
   * and Play Again always yield a fresh non-repeating 5-level sequence.
   */
  const STORAGE_KEY = 'level_rush_deck_v1';

  function cryptoRandomInt(maxExclusive) {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = cryptoRandomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  let memoryDeckState = { deck: [], lastBatch: [] };

  function readDeckState() {
    const parseRaw = (raw) => {
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.deck)) {
        return {
          deck: parsed.deck.filter((i) => Number.isInteger(i) && i >= 0 && i < LEVELS.length),
          lastBatch: Array.isArray(parsed.lastBatch) ? parsed.lastBatch : [],
        };
      }
      return null;
    };

    try {
      if (typeof localStorage !== 'undefined') {
        const res = parseRaw(localStorage.getItem(STORAGE_KEY));
        if (res) return res;
      }
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        const res = parseRaw(sessionStorage.getItem(STORAGE_KEY));
        if (res) return res;
      }
    } catch (_) {}
    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.startsWith('LR_DECK:')) {
        const res = parseRaw(window.name.slice('LR_DECK:'.length));
        if (res) return res;
      }
    } catch (_) {}
    return memoryDeckState;
  }

  function writeDeckState(state) {
    memoryDeckState = state;
    const serialized = JSON.stringify(state);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_) {}
    try {
      if (typeof window !== 'undefined') {
        window.name = 'LR_DECK:' + serialized;
      }
    } catch (_) {}
  }

  function drawRunBatch(count = 5) {
    const state = readDeckState();
    let deck = state.deck.slice();
    const lastBatch = state.lastBatch || [];
    const lastSet = new Set(lastBatch);
    const lastFirstCat =
      lastBatch.length > 0 && LEVELS[lastBatch[0]]
        ? LEVELS[lastBatch[0]].category
        : null;

    if (deck.length < count) {
      const allIndices = LEVELS.map((_, idx) => idx);
      const remainingSet = new Set(deck);
      const freshPool = shuffleArray(
        allIndices.filter((idx) => !remainingSet.has(idx))
      );

      // Avoid immediately repeating any level from the previous batch if pool is being refilled
      const freshNotLast = freshPool.filter((idx) => !lastSet.has(idx));
      const freshFromLast = freshPool.filter((idx) => lastSet.has(idx));
      deck = deck.concat(freshNotLast, freshFromLast);
    }

    // Pick 5 levels with distinct categories when available, and never repeat the previous opening category/level
    const batch = [];
    const usedCats = new Set();
    for (let slot = 0; slot < count; slot++) {
      let pickPos = -1;
      for (let i = 0; i < deck.length; i++) {
        const lvl = LEVELS[deck[i]];
        if (slot === 0 && (lvl.category === lastFirstCat || lastSet.has(deck[i]))) {
          continue;
        }
        if (!usedCats.has(lvl.category)) {
          pickPos = i;
          break;
        }
      }
      if (pickPos === -1 && slot === 0) {
        pickPos = deck.findIndex((idx) => !lastSet.has(idx));
      }
      if (pickPos === -1) pickPos = 0;

      const chosenIdx = deck.splice(pickPos, 1)[0];
      batch.push(chosenIdx);
      usedCats.add(LEVELS[chosenIdx].category);
    }

    writeDeckState({ deck, lastBatch: batch });
    return batch.map((idx) => LEVELS[idx]);
  }

  ns.LEVELS = LEVELS;
  ns.drawRunBatch = drawRunBatch;
})(window.LevelRush = window.LevelRush || {});
