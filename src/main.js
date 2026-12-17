(function (ns) {
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT, Game, Renderer, sound } = ns;

  const canvas = document.getElementById('game');
  const game = new Game();
  const renderer = new Renderer(canvas);

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = getCanvasCoords(e);
    const overButton = game.handlePointerMove(x, y);
    canvas.style.cursor = overButton ? 'pointer' : 'default';
  });

  canvas.addEventListener('mousedown', (e) => {
    canvas.focus();
    const { x, y } = getCanvasCoords(e);
    game.handlePointerClick(x, y);
  });

  window.addEventListener('keydown', (e) => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    if (e.code === 'KeyM') {
      sound.toggleMute();
      return;
    }
    game.handleKeyDown(e.code);
  });

  window.addEventListener('keyup', (e) => {
    game.handleKeyUp(e.code);
  });

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  const FIXED_DT = 1 / 120;
  let lastTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    const frameDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += frameDt;

    game.pollGamepad();

    while (accumulator >= FIXED_DT) {
      game.update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    renderer.render(game);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})(window.LevelRush);
