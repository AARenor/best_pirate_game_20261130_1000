// Keyboard helm and mouse aim. The rudder takes the key the frame it is pressed.

import { unproject } from './geom.js';

export function createInput(canvas, getCamera) {
  const keys = new Set();
  const pointer = { x: 760, y: 390, on: false };
  const edge = { fire: false, dock: false, crew: null, restart: false };

  function onKey(event, down) {
    const key = event.key.toLowerCase();
    if (down) keys.add(key);
    else keys.delete(key);
    if (!down) return;
    if (key === ' ' || key === 'enter') edge.fire = true;
    if (key === 'f') edge.dock = true;
    if (key === 'q') edge.crew = 'sails';
    if (key === 'e') edge.crew = 'guns';
    if (key === 'r') edge.restart = true;
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', ' '].includes(key)) {
      event.preventDefault();
    }
  }

  window.addEventListener('keydown', (event) => onKey(event, true));
  window.addEventListener('keyup', (event) => onKey(event, false));
  canvas.addEventListener('pointerdown', (event) => {
    pointer.on = true;
    readPointer(event);
    edge.fire = true;
  });
  canvas.addEventListener('pointermove', (event) => {
    pointer.on = true;
    readPointer(event);
  });

  function readPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    pointer.x = (event.clientX - rect.left) * scaleX;
    pointer.y = (event.clientY - rect.top) * scaleY;
  }

  function read() {
    let helm = 0;
    if (keys.has('a') || keys.has('arrowleft')) helm -= 1;
    if (keys.has('d') || keys.has('arrowright')) helm += 1;
    let trim = 0;
    if (keys.has('w') || keys.has('arrowup')) trim += 1;
    if (keys.has('s') || keys.has('arrowdown')) trim -= 1;
    const cam = getCamera();
    const aim = unproject(pointer.x, pointer.y, cam.x, cam.y);
    const packet = {
      helm,
      trim,
      fire: edge.fire,
      dock: edge.dock,
      crew: edge.crew,
      restart: edge.restart,
      aim,
      pointer,
    };
    edge.fire = false;
    edge.dock = false;
    edge.crew = null;
    edge.restart = false;
    return packet;
  }

  return { read, pointer };
}
