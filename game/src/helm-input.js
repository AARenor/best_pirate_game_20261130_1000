// Keyboard helm and mouse aim. Both are live; neither waits on the other.

export function createHelmInput(canvas) {
  const input = {
    left: false,
    right: false,
    trimIn: false,
    trimOut: false,
    aimX: 640,
    aimY: 280,
    pointer: false,
    fireEdge: false,
    tradeEdge: false,
    confirmEdge: false,
    pauseEdge: false,
    restartEdge: false,
    crewEdge: 0,
    muteEdge: false,
  };

  function local(event) {
    const rect = canvas.getBoundingClientRect();
    input.aimX = ((event.clientX - rect.left) * canvas.width) / rect.width;
    input.aimY = ((event.clientY - rect.top) * canvas.height) / rect.height;
    input.pointer = true;
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') input.left = true;
    if (key === 'arrowright' || key === 'd') input.right = true;
    if (key === 'arrowup' || key === 'w') input.trimIn = true;
    if (key === 'arrowdown' || key === 's') input.trimOut = true;
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
    }
    if (key === ' ' || key === 'f') input.fireEdge = true;
    if (key === 'e') input.tradeEdge = true;
    if (key === 'enter') input.confirmEdge = true;
    if (key === 'p' || key === 'escape') input.pauseEdge = true;
    if (key === 'r') input.restartEdge = true;
    if (key === 'm') input.muteEdge = true;
    if (key === '1') input.crewEdge = 1;
    if (key === '2') input.crewEdge = 2;
    if (key === '3') input.crewEdge = 3;
    if (key === 'j') input.slew = (input.slew || 0) - 1;
    if (key === 'l') input.slew = (input.slew || 0) + 1;
    if (key === 'i') input.rangeNudge = (input.rangeNudge || 0) + 1;
    if (key === 'k') input.rangeNudge = (input.rangeNudge || 0) - 1;
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') input.left = false;
    if (key === 'arrowright' || key === 'd') input.right = false;
    if (key === 'arrowup' || key === 'w') input.trimIn = false;
    if (key === 'arrowdown' || key === 's') input.trimOut = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    local(event);
    input.fireEdge = true;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons || event.pointerType === 'mouse') local(event);
  });
  window.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right) return;
    if (event.clientY < rect.top || event.clientY > rect.bottom) return;
    local(event);
  });
  return input;
}

export function takeEdges(input) {
  const edges = {
    fire: input.fireEdge,
    trade: input.tradeEdge,
    confirm: input.confirmEdge,
    pause: input.pauseEdge,
    restart: input.restartEdge,
    crew: input.crewEdge,
    mute: input.muteEdge,
    slew: input.slew || 0,
    rangeNudge: input.rangeNudge || 0,
  };
  input.fireEdge = false;
  input.tradeEdge = false;
  input.confirmEdge = false;
  input.pauseEdge = false;
  input.restartEdge = false;
  input.crewEdge = 0;
  input.muteEdge = false;
  input.slew = 0;
  input.rangeNudge = 0;
  return edges;
}
