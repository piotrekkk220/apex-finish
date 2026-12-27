const services = {
  paint: {
    point: [0.25, 0.77, -1.61],
    shot: { tilt: 58, azimuth: Math.PI + 0.28, target: [0, 0.75, 0], zoom: 1.82 },
    comparison: {
      name: 'Porównanie lakieru przed i po korekcie',
      labels: ['Przed', 'Po'],
      finishes: ['worn', 'polished'],
    },
  },
  protect: {
    point: [-0.87, 0.78, -1.05],
    shot: { tilt: 62, azimuth: -2.35, target: [0, 0.75, 0], zoom: 1.83 },
    comparison: {
      name: 'Porównanie lakieru bez powłoki i z powłoką',
      labels: ['Bez powłoki', 'Z powłoką'],
      finishes: ['polished', 'coated'],
    },
  },
  interior: {
    point: [0.23, 1.28, 0.26],
    comparison: {
      name: 'Porównanie wnętrza przed i po detailingu',
      labels: ['Przed czyszczeniem', 'Po czyszczeniu'],
      finishes: ['interior-before', 'interior-after'],
    },
  },
};
const buttons = [...document.querySelectorAll('.hotspot')];
const cards = [...document.querySelectorAll('.catalog-card')];
const selectors = [...buttons, ...cards];
const cardsByService = new Map(cards.map((card) => [card.dataset.service, card]));
const details = document.querySelector('#service-detail');
const photo = document.querySelector('#service-photo');
const copy = document.querySelector('#service-copy');
const link = document.querySelector('#service-link');
let chosenService;
let serviceTrigger;

for (const selector of selectors) {
  selector.addEventListener('click', () => {
    const { service } = selector.dataset;
    const card = cardsByService.get(service);
    const collapse = selector === card && service === chosenService;
    chosenService = collapse ? undefined : service;
    serviceTrigger = collapse ? undefined : selector;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.service === chosenService));
    }
    for (const item of cards) {
      item.setAttribute('aria-expanded', String(item.dataset.service === chosenService));
    }
    details.hidden = collapse;
    if (collapse) return;
    const { description, url, photo: photoLabel } = card.dataset;
    photo.hidden = !photoLabel;
    photo.dataset.photo = service;
    photo.setAttribute('aria-label', photoLabel);
    copy.textContent = description;
    link.href = url;
    card.after(details);
  });
}

const dialog = document.querySelector('#studio-dialog');
for (const trigger of document.querySelectorAll('[data-dialog]')) {
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    const quote = trigger.dataset.dialog === 'quote';
    document.querySelector('#dialog-title').textContent = quote ? 'Wycena detailingu' : 'Kontakt ze studiem';
    document.querySelector('#dialog-copy').textContent = quote
      ? 'Wstępny koszt poznasz telefonicznie. Szczegółowa wycena zależy od stanu auta i zakresu prac.'
      : 'Zadzwoń lub napisz, żeby omówić usługę i zarezerwować termin.';
    dialog.showModal();
  });
}

const mount = document.querySelector('#car-scene');
const stage = mount.parentElement;
const hotspots = stage.querySelector('.hotspots');
const returnButton = document.querySelector('#cabin-return');
const cabinCredits = document.querySelector('#cabin-credits');
const loading = document.querySelector('#scene-loading');
const angle = document.querySelector('#camera');
const comparison = document.querySelector('#paint-compare');
const finish = document.querySelector('#finish');
const comparisonLabels = [...comparison.querySelectorAll('.compare-tag')];
const angleValue = document.querySelector('#angle-value');
const viewButtons = [...document.querySelectorAll('[data-view]')];

function markInitialized() {
  mount.toggleAttribute('data-initialized', true);
  mount.dispatchEvent(new Event('studio:initialized'));
}

function unavailable() {
  markInitialized();
  stage.classList.add('unavailable');
  stage.classList.remove('inside');
  hotspots.hidden = false;
  returnButton.hidden = true;
  document.querySelector('#scene-loading').hidden = true;
  document.querySelector('#scene-message').hidden = false;
  comparison.hidden = true;
  angle.disabled = finish.disabled = true;
  for (const button of viewButtons) button.disabled = true;
}

async function start() {
  const THREE = await import('./scene.js?v=b65f73ecad57');
  const { coupe, lighting, buildCabin } = THREE;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  mount.setAttribute('aria-busy', 'true');
  const scene = new THREE.Scene();
  let model;
  try {
    [model] = await Promise.all([coupe(), lighting(scene)]);
  } catch (error) {
    renderer.dispose();
    throw error;
  } finally {
    mount.removeAttribute('aria-busy');
  }
  const { car, setPaint } = model;
  scene.add(car);
  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;
  mount.append(renderer.domElement);
  document.querySelector('#scene-loading').hidden = true;
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 60);
  const overview = {
    top: { tilt: 0, azimuth: 0, target: [0, 0.66, 0], zoom: 1 },
    angle: { tilt: 49, azimuth: -1.03, target: [0, 0.66, 0], zoom: 1 },
  };
  const orbit = { ...overview.top, target: new THREE.Vector3(...overview.top.target) };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const projector = new THREE.Vector3();
  let comparisonMode;
  let cabin;
  let cabinLoad;
  let inside = false;
  const approachCamera = new THREE.PerspectiveCamera(35, 1, 0.035, 45);
  const approachOffset = new THREE.Vector3();
  const approachFocus = new THREE.Vector3();
  const passengerFocus = new THREE.Vector3(0.55, 1.08, 0.03);
  let cabinProgress = 0;
  let cabinFlight;
  let cabinShadowsReady = false;
  let queuedShot;
  const screenRight = new THREE.Vector3();
  const screenUp = new THREE.Vector3();
  const silhouette = [];
  for (const [z, halfWidth] of [
    [-2.31, 0.27],
    [-2.08, 0.82],
    [-1.49, 1.0],
    [-0.53, 1.16],
    [0.6, 0.91],
    [1.46, 1.03],
    [2.12, 0.86],
    [2.31, 0.28],
  ]) {
    silhouette.push(new THREE.Vector3(-halfWidth, 0.75, z), new THREE.Vector3(halfWidth, 0.75, z));
  }
  // Low points on both bumpers keep the divider over the nose and tail in oblique views.
  silhouette.push(
    new THREE.Vector3(0, 0.24, -2.29),
    new THREE.Vector3(0, 0.25, 2.26),
    new THREE.Vector3(0, 1.31, 0.12),
  );
  for (const x of [-0.87, 0.87]) {
    for (const z of [-1.46, 1.44]) silhouette.push(new THREE.Vector3(x, 0.12, z));
  }
  const anchors = buttons.map((button) => ({
    button,
    label: button.querySelector('span'),
    point: services[button.dataset.service].point,
    left: button.classList.contains('left'),
  }));
  let transition;
  let pending = false;
  let width = 0,
    height = 0;
  let visible = true;
  let firstFrame = true;
  let motionTimeout;
  let drag;
  const labelBounds = new Map();

  function afterInteraction() {
    clearTimeout(motionTimeout);
    motionTimeout = setTimeout(() => {
      motionTimeout = undefined;
      requestRender();
    }, 130);
  }

  function advanceCamera(now) {
    if (!transition) return;
    const { from, to, destination, start } = transition;
    const progress = THREE.MathUtils.clamp((now - start) / 850, 0, 1);
    const eased = progress * progress * (3 - 2 * progress);
    orbit.tilt = THREE.MathUtils.lerp(from.tilt, to.tilt, eased);
    orbit.azimuth = THREE.MathUtils.lerp(from.azimuth, to.azimuth, eased);
    orbit.zoom = THREE.MathUtils.lerp(from.zoom, to.zoom, eased);
    orbit.target.lerpVectors(from.target, to.target, eased);
    if (progress === 1) {
      orbit.azimuth = destination.azimuth;
      transition = undefined;
    }
    syncAngle();
    requestRender();
  }

  function render(now) {
    pending = false;
    if ((!visible && !firstFrame) || document.hidden || !width || !height) return;
    const fullRatio = THREE.MathUtils.clamp(window.devicePixelRatio || 1, 1.28, 1.8);
    const ratio =
      transition || cabinFlight || drag || motionTimeout ? Math.max(1, fullRatio * 0.78) : fullRatio;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    advanceCamera(now);
    const { azimuth, target } = orbit;
    const tilt = THREE.MathUtils.degToRad(Math.max(0.015, orbit.tilt));
    const distance = 10;
    camera.position.set(
      target.x + Math.sin(azimuth) * Math.sin(tilt) * distance,
      target.y + Math.cos(tilt) * distance,
      target.z + Math.cos(azimuth) * Math.sin(tilt) * distance,
    );
    camera.zoom = 1;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const frame = centerCar();
    if (renderCabinFlight(now)) return;
    renderComparison(frame, scene, camera, setPaint, 'satin');
    if (firstFrame) {
      firstFrame = false;
      markInitialized();
    }

    if (hotspots.hidden) return;
    if (!labelBounds.size) {
      for (const { button, label } of anchors) {
        labelBounds.set(button, {
          buttonWidth: button.offsetWidth,
          labelOffset: label.offsetLeft,
          labelWidth: label.offsetWidth,
          labelHeight: label.offsetHeight,
        });
      }
    }
    const labels = [];
    for (const { button, point, left } of anchors) {
      const { buttonWidth, labelOffset, labelWidth, labelHeight } = labelBounds.get(button);
      projector.set(...point).project(camera);
      const x = ((projector.x + 1) * width) / 2;
      const y = ((1 - projector.y) * height) / 2;
      const padding = 3;
      const minimum = left ? buttonWidth - 9 + padding : 9 + padding;
      const maximum = left ? width - 9 - padding : width - buttonWidth + 9 - padding;
      const anchorX = Math.round(THREE.MathUtils.clamp(x, minimum, maximum));
      const anchorY = Math.round(THREE.MathUtils.clamp(y, 22, height - 22));
      const labelX = left ? anchorX + 9 - buttonWidth : anchorX - 9 + labelOffset;
      let labelY = anchorY;
      for (const prior of labels) {
        if (labelX >= prior.right + 4 || labelX + labelWidth <= prior.left - 4) continue;
        const spacing = (labelHeight + prior.height) / 2 + 5;
        if (Math.abs(labelY - prior.y) >= spacing) continue;
        labelY = prior.y + (labelY < prior.y ? -spacing : spacing);
        if (labelY < 22 || labelY > height - 22) {
          labelY = prior.y + (labelY < 22 ? spacing : -spacing);
        }
      }
      labels.push({ left: labelX, right: labelX + labelWidth, height: labelHeight, y: labelY });
      const shift = labelY - anchorY;
      const gap = Math.max(1, buttonWidth - labelWidth - 18);
      button.style.left = anchorX + 'px';
      button.style.top = anchorY + 'px';
      button.style.setProperty('--label-shift', shift + 'px');
      button.style.setProperty('--line-length', Math.hypot(gap, shift) + 'px');
      button.style.setProperty('--line-angle', Math.atan2(left ? -shift : shift, gap) + 'rad');
    }
  }

  function renderCabinFlight(now) {
    const handoff = 0.66;
    if (cabinFlight) {
      const { from, to, start } = cabinFlight;
      const elapsed = (now - start) / (1560 * Math.abs(to - from));
      const position = THREE.MathUtils.lerp(from, to, THREE.MathUtils.clamp(elapsed, 0, 1));
      const next = cabinProgress + THREE.MathUtils.clamp(position - cabinProgress, -0.23, 0.23);
      const crossesWindow =
        (cabinProgress < handoff && next > handoff) || (cabinProgress > handoff && next < handoff);
      cabinProgress = crossesWindow ? handoff : Math.abs(next - to) < 0.001 ? to : next;
      if (cabinProgress !== to) {
        requestRender();
      } else {
        cabinFlight = undefined;
        syncCabinControls();
        requestRender();
        if (to === 0 && queuedShot) {
          const shot = queuedShot;
          queuedShot = undefined;
          moveCamera(shot);
        }
      }
    }

    const shade = reducedMotion.matches ? 0 : Math.max(0, 1 - Math.abs(cabinProgress - handoff) / 0.145);
    stage.style.setProperty('--cabin-shade', shade ** 1.4);
    stage.style.setProperty('--cabin-wipe', (cabinProgress - handoff) * 400 + '%');
    if (cabinProgress <= 0) return false;

    if (cabinProgress >= handoff) {
      if (!cabinShadowsReady) {
        renderer.shadowMap.needsUpdate = true;
        cabinShadowsReady = true;
      }
      const step = (cabinProgress - handoff) / (1 - handoff);
      cabin.updateCamera(width / height, step * (2 - step));
      if (cabinFlight) {
        cabin.setFinish('interior-after');
        renderer.render(cabin.scene, cabin.camera);
      } else {
        renderComparison({ left: 12, top: 12 }, cabin.scene, cabin.camera, cabin.setFinish, 'interior-after');
      }
      return true;
    }

    const step = cabinProgress / handoff;
    if (step < 0.015) return false;
    const ease = step * step * (3 - 2 * step);
    const turn = 1 - (1 - step) ** 2;
    const side =
      THREE.MathUtils.euclideanModulo(Math.PI / 2 - orbit.azimuth + Math.PI, 2 * Math.PI) - Math.PI;
    const yaw = orbit.azimuth + side * turn;
    const startTilt = THREE.MathUtils.degToRad(Math.max(0.015, orbit.tilt));
    const tilt = THREE.MathUtils.lerp(startTilt, 1.51, turn);
    const distance = THREE.MathUtils.lerp(14, 0.56, ease);
    camera.getWorldDirection(approachOffset);
    approachFocus.copy(camera.position).addScaledVector(approachOffset, 10).lerp(passengerFocus, ease);
    approachCamera.position.set(
      approachFocus.x + Math.sin(yaw) * Math.sin(tilt) * distance,
      approachFocus.y + Math.cos(tilt) * distance,
      approachFocus.z + Math.cos(yaw) * Math.sin(tilt) * distance,
    );
    approachCamera.aspect = width / height;
    const startFov = THREE.MathUtils.radToDeg(2 * Math.atan(camera.top / (14 * camera.zoom)));
    approachCamera.fov = THREE.MathUtils.lerp(startFov, 64, ease);
    approachCamera.lookAt(approachFocus);
    approachCamera.updateProjectionMatrix();
    setPaint('satin');
    renderer.render(scene, approachCamera);
    return true;
  }

  function centerCar() {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const point of silhouette) {
      projector.copy(point).project(camera);
      minX = Math.min(minX, projector.x);
      maxX = Math.max(maxX, projector.x);
      minY = Math.min(minY, projector.y);
      maxY = Math.max(maxY, projector.y);
    }
    const halfWidth = (maxX - minX) / 2;
    const halfHeight = (maxY - minY) / 2;
    screenRight.setFromMatrixColumn(camera.matrixWorld, 0);
    screenUp.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(screenRight, ((minX + maxX) * camera.right) / 2);
    camera.position.addScaledVector(screenUp, ((minY + maxY) * camera.top) / 2);
    camera.zoom = Math.min(orbit.zoom, 0.91 / halfWidth, 0.94 / halfHeight);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return {
      left: ((1 - halfWidth * camera.zoom) * width) / 2,
      top: ((1 - halfHeight * camera.zoom) * height) / 2,
    };
  }

  function renderComparison(frame, viewScene, viewCamera, setFinish, defaultFinish) {
    if (comparison.hidden) {
      setFinish(defaultFinish);
      renderer.render(viewScene, viewCamera);
      return;
    }

    const left = Math.max(22, frame.left - 18);
    const right = width - left;
    const top = Math.max(4, frame.top - 18);
    const bottom = height - top;
    const value = Number(finish.value);
    const split = Math.round(THREE.MathUtils.lerp(left, right, value / 100));
    const cut = value === 0 ? 0 : value === 100 ? width : split;

    comparison.style.setProperty('--compare-left', left + 'px');
    comparison.style.setProperty('--compare-width', right - left + 'px');
    comparison.style.setProperty('--compare-x', split + 'px');
    const handlePosition = width < 450 ? 0.4 : 0.5;
    comparison.style.setProperty('--compare-y', THREE.MathUtils.lerp(top, bottom, handlePosition) + 'px');
    comparison.style.setProperty('--compare-handle-position', handlePosition * 100 + '%');
    comparison.style.setProperty('--compare-top', top + 'px');
    comparison.style.setProperty('--compare-bottom', height - bottom + 'px');

    renderer.setScissorTest(true);
    if (cut > 0) {
      setFinish(comparisonMode.finishes[0]);
      renderer.setScissor(0, 0, cut, height);
      renderer.render(viewScene, viewCamera);
    }
    if (cut < width) {
      setFinish(comparisonMode.finishes[1]);
      renderer.setScissor(cut, 0, width - cut, height);
      renderer.render(viewScene, viewCamera);
    }
    renderer.setScissorTest(false);
  }

  function requestRender() {
    if (pending || (!visible && !firstFrame) || document.hidden) return;
    pending = true;
    requestAnimationFrame(render);
  }

  function resize() {
    labelBounds.clear();
    width = mount.clientWidth;
    height = mount.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    const framing = Math.max(2.48, 1.64 / aspect);
    camera.top = framing;
    camera.bottom = -framing;
    camera.left = -framing * aspect;
    camera.right = framing * aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function syncAngle() {
    angle.value = Math.round(orbit.tilt);
    angleValue.value = angle.value + '°';
    angle.setAttribute('aria-valuetext', angle.value + ' stopni');
    for (const button of viewButtons) {
      const view = overview[button.dataset.view];
      const active =
        !inside &&
        !transition &&
        orbit.zoom === 1 &&
        orbit.tilt === view.tilt &&
        orbit.azimuth === view.azimuth;
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function moveCamera(shot) {
    if (cabinFlight || cabinProgress > 0) {
      queuedShot = shot;
      return;
    }
    const target = new THREE.Vector3(...shot.target);
    if (reducedMotion.matches) {
      transition = undefined;
      Object.assign(orbit, shot, { target });
      syncAngle();
      requestRender();
      return;
    }
    const turn =
      THREE.MathUtils.euclideanModulo(shot.azimuth - orbit.azimuth + Math.PI, 2 * Math.PI) - Math.PI;
    transition = {
      from: { ...orbit, target: orbit.target.clone() },
      to: { ...shot, target, azimuth: orbit.azimuth + turn },
      destination: shot,
      start: performance.now(),
    };
    requestRender();
  }

  function setFinishState() {
    const before = Number(finish.value);
    if (comparisonMode) {
      const [left, right] = comparisonMode.labels;
      finish.setAttribute('aria-valuetext', before + '% — ' + left + ', ' + (100 - before) + '% — ' + right);
    }
    requestRender();
  }

  function setComparison(mode) {
    if (mode && mode !== comparisonMode) {
      finish.value = 50;
      finish.setAttribute('aria-label', mode.name);
      comparisonLabels.forEach((label, index) => {
        label.textContent = mode.labels[index];
      });
    }
    comparisonMode = mode;
    syncCabinControls();
    setFinishState();
  }

  function syncCabinControls() {
    const cabinActive = inside || cabinProgress > 0 || !!cabinFlight;
    stage.classList.toggle('inside', cabinActive);
    hotspots.hidden = cabinActive;
    returnButton.hidden = !inside;
    cabinCredits.hidden = !inside || cabinProgress < 1;
    angle.disabled = cabinActive;
    comparison.hidden = !comparisonMode || !!cabinFlight || (inside && cabinProgress < 1);
    mount.setAttribute(
      'aria-label',
      cabinProgress >= 1
        ? 'Interaktywny widok kabiny od środka'
        : 'Interaktywny model 3D Porsche 911 Carrera 4S',
    );
    if (!comparison.hidden && inside && document.activeElement === returnButton) {
      finish.focus({ preventScroll: true });
    }
    syncAngle();
  }

  function flyCabin(to) {
    transition = undefined;
    if (reducedMotion.matches || to === cabinProgress) {
      cabinFlight = undefined;
      cabinProgress = to;
    } else {
      cabinFlight = { from: cabinProgress, to, start: performance.now() };
    }

    syncCabinControls();
    requestRender();
  }

  function setCabin(active) {
    if (active === inside) return;
    inside = active;
    if (active) queuedShot = undefined;
    if (active && !cabin) {
      transition = undefined;
      loading.textContent = 'Wczytywanie kabiny 3D…';
      loading.hidden = false;
      syncCabinControls();
      loadCabin();
      return;
    }
    loading.hidden = true;
    flyCabin(active ? 1 : 0);
  }

  function loadCabin() {
    cabinLoad ??= buildCabin(scene.environment)
      .then((model) => {
        cabin = model;
        if (!inside) return;
        loading.hidden = true;
        flyCabin(1);
      })
      .catch((error) => {
        cabinLoad = undefined;
        if (inside) loading.textContent = 'Podgląd kabiny chwilowo niedostępny.';
        console.error('Nie udało się uruchomić podglądu kabiny.', error);
      });
  }

  function showService(service) {
    const { comparison, shot } = services[service] ?? {};
    if (service === 'interior') {
      const { top, bottom } = stage.getBoundingClientRect();
      const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
      if (top > innerHeight * 0.42 || bottom < headerBottom + 160) {
        stage.closest('.showroom').scrollIntoView({
          block: 'start',
          behavior: reducedMotion.matches ? 'instant' : 'smooth',
        });
      }
    }
    setCabin(service === 'interior');
    setComparison(comparison);
    if (inside) (comparison.hidden ? returnButton : finish).focus({ preventScroll: true });
    else if (shot) moveCamera(shot);
  }

  function leaveCabin() {
    setCabin(false);
    setComparison();
    serviceTrigger?.focus({ preventScroll: true });
  }

  for (const selector of selectors) {
    selector.addEventListener('click', () => showService(chosenService));
  }
  returnButton.addEventListener('click', leaveCabin);
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      setCabin(false);
      setComparison();
      moveCamera(overview[button.dataset.view]);
    });
  }
  angle.addEventListener('input', () => {
    afterInteraction();
    transition = undefined;
    orbit.tilt = Number(angle.value);
    syncAngle();
    requestRender();
  });
  finish.addEventListener('input', () => {
    afterInteraction();
    setFinishState();
  });
  finish.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (inside) {
      leaveCabin();
      return;
    }
    setComparison();
    serviceTrigger?.focus({ preventScroll: true });
  });

  mount.addEventListener('pointerdown', (event) => {
    if (inside || cabinFlight || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    mount.setPointerCapture(event.pointerId);
    mount.classList.add('dragging');
  });
  mount.addEventListener('pointermove', (event) => {
    if (inside || cabinFlight || drag?.id !== event.pointerId) return;
    transition = undefined;
    orbit.azimuth -= (event.clientX - drag.x) * 0.009;
    orbit.tilt = THREE.MathUtils.clamp(orbit.tilt + (drag.y - event.clientY) * 0.28, 0, 68);
    drag.x = event.clientX;
    drag.y = event.clientY;
    syncAngle();
    requestRender();
  });
  mount.addEventListener('lostpointercapture', (event) => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    mount.classList.remove('dragging');
    requestRender();
  });
  renderer.domElement.addEventListener('webglcontextlost', unavailable);
  resize();
  new ResizeObserver(resize).observe(mount);
  document.fonts.ready.then(() => {
    labelBounds.clear();
    requestRender();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestRender();
  }).observe(mount);
  document.addEventListener('visibilitychange', requestRender);
  syncAngle();
  if (chosenService) showService(chosenService);
  else setFinishState();
}

// Keep the catalogue and contact dialog usable while WebGL loads.
let started = false;
let proximity;
function loadScene() {
  if (started) return;
  started = true;
  proximity?.disconnect();
  start().catch((error) => {
    console.error('Nie udało się uruchomić podglądu 3D.', error);
    unavailable();
  });
}

if ('IntersectionObserver' in window) {
  proximity = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) loadScene();
  }, { rootMargin: '120px 0px' });
  proximity.observe(mount);
} else {
  loadScene();
}
for (const trigger of document.querySelectorAll('a[href="#uslugi"], [data-service]')) {
  trigger.addEventListener('click', loadScene, { once: true });
}
stage.addEventListener('focusin', loadScene, { once: true });
