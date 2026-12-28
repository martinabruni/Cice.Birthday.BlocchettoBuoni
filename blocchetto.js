const stage = document.querySelector('.stage');
const bench = document.querySelector('.bench');
const block = document.querySelector('.block');
const cover = document.querySelector('.cover-front');
const returnGrip = document.querySelector('.close-grip');
const ticket = document.querySelector('.ticket');
const stub = document.querySelector('.stub');
const fallingStub = document.querySelector('.falling-stub');
const under = document.querySelector('.under');
const archiveGrip = document.querySelector('.archive-grip');
const drawer = document.querySelector('.drawer');
const drawerGrip = document.querySelector('.drawer-grip');
const archiveList = document.querySelector('.archive-list');
const celebration = document.querySelector('.celebration');
const detached = celebration.querySelector('.detached');
const announcement = document.querySelector('.announcement');
const artwork = document.querySelector('#artwork');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const defaultSeam = parseFloat(getComputedStyle(stage).getPropertyValue('--seam'));

let gift;
let used;
let current;
let opened = false;
let archiveOpen = false;
let replay;
let partyTimer;
let hintTimer;
let tutorial = 'cover';
let activeGesture;

function art(sheet, data) {
  let image = sheet.querySelector('img');
  if (!image) {
    sheet.prepend(artwork.content.cloneNode(true));
    image = sheet.querySelector('img');
  }
  image.hidden = !data?.image;
  if (data?.image) image.src = data.image;
  else image.removeAttribute('src');
  image.alt = data?.alt || '';
}

function availableVouchers() {
  return gift.vouchers.filter((voucher) => !used.has(voucher.id));
}

function spentVouchers() {
  return [...used].reverse().map((id) => gift.vouchers.find((voucher) => voucher.id === id));
}

function renderPaper() {
  const [first, next] = availableVouchers();
  current = first;
  setCut(stage, current, 0);
  art(under, next || gift.end);
  ticket.hidden = !current;
  stub.hidden = !current;
  document.querySelector('.perforation').hidden = !current || hasPrintedPerforation(current);
  if (current) {
    art(ticket, current);
    art(stub, current);
    ticket.setAttribute('aria-label', voucherName(current));
  }
}

function voucherName(voucher) {
  return voucher.title?.trim() || `Buono ${voucher.id}`;
}

function screenIsRotated() {
  return getComputedStyle(stage).getPropertyValue('--screen-rotation') === '90deg';
}

function bindArchiveItem(button, voucher) {
  const activate = () => {
    if (archiveOpen && !replay) showParty(voucher, button);
  };
  let touch;
  const moved = (event) => Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10;

  button.addEventListener('click', activate);
  // Il tocco seleziona la voce solo se non fa parte di uno scorrimento.
  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  button.addEventListener('pointermove', (event) => {
    if (touch?.id === event.pointerId && moved(event)) touch = undefined;
  });
  button.addEventListener('pointercancel', (event) => {
    if (touch?.id === event.pointerId) touch = undefined;
  });
  button.addEventListener('pointerup', (event) => {
    if (touch?.id !== event.pointerId) return;
    const tapped = !moved(event);
    touch = undefined;
    if (tapped) activate();
  });
}

function renderArchive() {
  const items = spentVouchers();
  document.querySelector('.archive-empty').hidden = Boolean(items.length);
  archiveList.replaceChildren(...items.map((voucher) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const thumbnail = document.createElement('span');
    const paper = document.createElement('span');
    thumbnail.className = 'thumbnail';
    thumbnail.setAttribute('aria-hidden', 'true');
    paper.className = 'paper';
    art(paper, voucher);
    setCut(paper, voucher, 1);
    thumbnail.append(paper);
    const label = document.createElement('span');
    label.className = 'archive-label';
    const number = document.createElement('small');
    number.textContent = `N° ${voucher.id}`;
    label.append(number, voucherName(voucher));
    const symbol = document.createElement('span');
    symbol.textContent = '↗';
    symbol.setAttribute('aria-hidden', 'true');
    button.append(thumbnail, label, symbol);
    bindArchiveItem(button, voucher);
    li.append(button);
    return li;
  }));
}

function scheduleHint() {
  clearTimeout(hintTimer);
  delete stage.dataset.hint;
  if (!tutorial || archiveOpen || replay || activeGesture) return;
  if (tutorial === 'tear' && (!opened || !current)) return;
  hintTimer = setTimeout(() => {
    stage.dataset.hint = tutorial;
  }, 3000);
}

function sync() {
  const busy = archiveOpen || Boolean(replay);
  bench.inert = busy;
  cover.inert = opened;
  returnGrip.inert = !opened;
  ticket.inert = !opened || !current;
  drawer.inert = !archiveOpen || Boolean(replay);
  under.setAttribute('aria-hidden', String(!opened || Boolean(current)));
  stage.toggleAttribute('data-open', opened);
  stage.toggleAttribute('data-empty', !current);
  stage.toggleAttribute('data-archive', archiveOpen);
  stage.toggleAttribute('data-party', Boolean(replay));
  scheduleHint();
}

function turn(position) {
  const tuck = Math.max(0, (position - .62) / .38);
  const folded = Math.max(0, (position - .46) / .54);
  stage.style.setProperty('--cover-angle', `${-126 * position}deg`);
  stage.style.setProperty('--cover-tuck', String(1 - tuck * .93));
  stage.style.setProperty('--cover-opacity', String(1 - tuck ** 2));
  stage.style.setProperty('--cover-visibility', position === 1 ? 'hidden' : 'visible');
  stage.style.setProperty('--cover-light', String(Math.sin(position * Math.PI) * .63));
  stage.style.setProperty('--folded', String(folded));
  stage.style.setProperty('--perforation', String(Math.min(1, position * 1.65)));
}

function hasPrintedPerforation(voucher) {
  return Number.isFinite(voucher?.perforation) && voucher.perforation > 0 && voucher.perforation < 100;
}

function setCut(layer, voucher, fraction) {
  const seam = hasPrintedPerforation(voucher) ? voucher.perforation : defaultSeam;
  const teeth = [0, .6, -.15, 1, .32, .78, -.21, .68, .21, .94, .36, .86, -.15, .63, .18, .8, .03];
  const edge = teeth.map((tooth, index) => {
    const position = index / (teeth.length - 1);
    const travel = 1 - position;
    const depth = Math.max(0, Math.min(1, (fraction - travel) * 9)) * tooth;
    return `${seam - depth * .95}% ${position * 100}%`;
  });
  layer.style.setProperty('--seam', `${seam}%`);
  layer.style.setProperty('--ticket-shape', `polygon(${[...edge, '100% 100%', '100% 0'].join(', ')})`);
  layer.style.setProperty('--stub-shape', `polygon(${['0 0', ...edge, '0 100%'].join(', ')})`);
}

function pull(fraction) {
  setCut(stage, current, fraction);
  stage.style.setProperty('--tear-x', `${fraction * Math.min(block.clientWidth * .32, 247)}px`);
  stage.style.setProperty('--tear-y', `${fraction * Math.min(block.clientHeight * .42, 205)}px`);
  stage.style.setProperty('--tear-angle', `${fraction * 10}deg`);
  stage.style.setProperty('--ticket-opacity', String(Math.min(1, (1 - fraction) * 5)));
  stage.style.setProperty('--perforation', String(1 - fraction));
}

function slideDrawer(position) {
  stage.style.setProperty('--drawer-position', String(position));
  stage.style.setProperty('--drawer-visibility', position > 0 ? 'visible' : 'hidden');
}

function bindDrag(handle, { name, enabled, vector, distance, move, done }) {
  let pointer;
  let progress = 0;
  let frame;

  function begin() {
    cancelAnimationFrame(frame);
    activeGesture = name;
    stage.dataset.dragging = name;
    scheduleHint();
  }

  function finish() {
    progress = 0;
    activeGesture = undefined;
    delete stage.dataset.dragging;
    scheduleHint();
  }

  function rewind() {
    cancelAnimationFrame(frame);
    if (!progress || reduced.matches) {
      move(0);
      finish();
      return;
    }
    const from = progress;
    const time = performance.now();
    const tick = (now) => {
      const step = Math.min(1, (now - time) / 230);
      progress = from * (1 - step) ** 2;
      move(progress);
      if (step < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
  }

  function update(next, keyboard) {
    progress = Math.max(0, Math.min(1, next));
    move(progress);
    if (progress === 1) {
      pointer = undefined;
      finish();
      done(keyboard);
    }
  }

  function track(event) {
    const screenX = event.clientX - pointer.x;
    const screenY = event.clientY - pointer.y;
    const x = pointer.rotated ? screenY : screenX;
    const y = pointer.rotated ? -screenX : screenY;
    const [dx, dy] = vector;
    const forward = x * dx + y * dy;
    const across = Math.abs(x * dy - y * dx);
    update(pointer.from + (forward - across * .24) / pointer.distance, false);
  }

  handle.addEventListener('pointerdown', (event) => {
    if (!enabled() || (activeGesture && activeGesture !== name) || !event.isPrimary || event.button !== 0) return;
    begin();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: distance(), from: progress, rotated: screenIsRotated() };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (pointer?.id === event.pointerId) track(event);
  });
  handle.addEventListener('pointerup', (event) => {
    if (pointer?.id !== event.pointerId) return;
    track(event);
    if (!pointer) return;
    pointer = undefined;
    rewind();
  });
  const cancel = (event) => {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    rewind();
  };
  handle.addEventListener('pointercancel', cancel);
  handle.addEventListener('lostpointercapture', cancel);
  handle.addEventListener('keydown', (event) => {
    if (!enabled() || pointer || (activeGesture && activeGesture !== name) || !arrows[event.key] || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const [dx, dy] = arrows[event.key];
    if (dx * vector[0] + dy * vector[1] < .45) {
      if (progress) rewind();
      return;
    }
    begin();
    update(progress + .25, true);
  });
  handle.addEventListener('blur', () => {
    if (!pointer && progress && activeGesture === name) rewind();
  });
}

function confetti() {
  const field = celebration.querySelector('.confetti');
  field.replaceChildren();
  if (reduced.matches) return;
  const colors = ['#ffc86a', '#f093a8', '#e7dcff', '#f9f1d4', '#b9dfc6', '#a8cfed'];
  for (const [x, y] of [[19, 47], [81, 46], [48, 64]]) {
    for (let index = 0; index < 19; index++) {
      const particle = document.createElement('i');
      const angle = index * Math.PI * 2 / 19;
      const radius = 8 + Math.random() * 32;
      particle.style.setProperty('--x', `${x}%`);
      particle.style.setProperty('--y', `${y}%`);
      particle.style.setProperty('--dx', `${radius * Math.cos(angle)}vmin`);
      particle.style.setProperty('--dy', `${radius * Math.sin(angle)}vmin`);
      particle.style.setProperty('--turn', `${150 + Math.random() * 460}deg`);
      particle.style.setProperty('--size', `${5 + Math.random() * 11}px`);
      particle.style.setProperty('--delay', `${Math.random() * .28}s`);
      particle.style.setProperty('--color', colors[index % colors.length]);
      field.append(particle);
    }
  }
}

function showParty(voucher, restoreFocus) {
  replay = { restoreFocus };
  art(detached, voucher);
  setCut(detached.parentElement, voucher, 1);
  confetti();
  celebration.hidden = false;
  sync();
  announcement.textContent = `${voucherName(voucher)}: ${archiveOpen ? 'biglietto già strappato.' : 'biglietto staccato!'}`;
  partyTimer = setTimeout(dismissParty, 4000);
}

function dismissParty() {
  clearTimeout(partyTimer);
  const focus = replay.restoreFocus;
  replay = undefined;
  celebration.hidden = true;
  fallingStub.hidden = true;
  sync();
  if (!archiveOpen && !current) announcement.textContent = gift.end?.alt || 'Hai strappato tutti i buoni.';
  focus?.focus({ preventScroll: true });
}

function setArchive(next, keyboard = false) {
  archiveOpen = next;
  if (next && tutorial === 'archive') tutorial = null;
  slideDrawer(next ? 1 : 0);
  sync();
  if (keyboard) (next ? drawerGrip : archiveGrip).focus({ preventScroll: true });
}

function setOpen(next, keyboard) {
  opened = next;
  if (next && tutorial === 'cover') tutorial = 'tear';
  turn(next ? 1 : 0);
  sync();
  if (next) announcement.textContent = current ? `Blocchetto aperto: ${voucherName(current)} disponibile.` : gift.end?.alt || 'Hai strappato tutti i buoni.';
  if (keyboard) (next ? (current ? ticket : returnGrip) : cover).focus({ preventScroll: true });
}

const blockDistance = () => Math.min(190, Math.max(82, Math.min(block.clientWidth, block.clientHeight) * .39));
const archiveDistance = () => Math.min(230, Math.max(100, stage.clientHeight * .27));

bindDrag(cover, {
  name: 'open', enabled: () => !opened && !archiveOpen && !replay,
  vector: [-.72, -.69], distance: blockDistance, move: turn,
  done: (keyboard) => setOpen(true, keyboard),
});
bindDrag(returnGrip, {
  name: 'close', enabled: () => opened && !archiveOpen && !replay,
  vector: [.72, .69], distance: blockDistance, move: (fraction) => turn(1 - fraction),
  done: (keyboard) => setOpen(false, keyboard),
});
bindDrag(ticket, {
  name: 'tear', enabled: () => opened && current && !archiveOpen && !replay,
  vector: [.82, .57], distance: blockDistance, move: pull,
  done: (keyboard) => {
    const voucher = current;
    if (tutorial === 'tear') tutorial = 'archive';
    used.add(voucher.id);
    renderPaper();
    renderArchive();
    pull(0);
    art(fallingStub, voucher);
    setCut(fallingStub, voucher, 1);
    fallingStub.hidden = false;
    showParty(voucher, keyboard ? (current ? ticket : returnGrip) : undefined);
  },
});
bindDrag(archiveGrip, {
  name: 'archive', enabled: () => !archiveOpen && !replay,
  vector: [0, -1], distance: archiveDistance, move: slideDrawer,
  done: (keyboard) => setArchive(true, keyboard),
});
bindDrag(drawerGrip, {
  name: 'hide-archive', enabled: () => archiveOpen && !replay,
  vector: [0, 1], distance: archiveDistance, move: (fraction) => slideDrawer(1 - fraction),
  done: (keyboard) => setArchive(false, keyboard),
});
document.querySelector('.shade').addEventListener('click', () => {
  if (archiveOpen && !replay && !activeGesture) setArchive(false, true);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (replay) dismissParty();
  else if (archiveOpen && !activeGesture) setArchive(false, true);
});

try {
  const response = await fetch('regalo.json');
  if (!response.ok) throw new Error('Dati del regalo non disponibili');
  gift = await response.json();
  used = new Set(gift.vouchers.filter((voucher) => voucher.used).map((voucher) => voucher.id));
  cover.setAttribute('aria-label', gift.recipient ? `Copertina del blocchetto per ${gift.recipient}` : 'Copertina del blocchetto');
  art(cover, gift.cover);
  renderPaper();
  renderArchive();
  turn(0);
  sync();
  bench.hidden = false;
  document.querySelector('.loading').hidden = true;
} catch (error) {
  document.querySelector('.loading').textContent = 'Non riesco ad aprire il blocchetto. Controlla regalo.json e ricarica.';
  console.error(error);
}
