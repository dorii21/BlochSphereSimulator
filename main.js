(() => {
  'use strict';

  const view = document.getElementById('view'); // gomb helye
  const stateList = document.getElementById('state-list'); 
  const sequenceList = document.getElementById('sequence-list');
  const stateCount = document.getElementById('state-count'); 
  const rotationAngle = document.getElementById('rotation-angle'); 
  const states = []; 
  let activeStateId = null; 
  let nextStateId = 1; // uj allapotnak ez lesz az id-ja
  const colors = [0xff6fa3, 0xffa77c, 0x79c9b0, 0xb98bea, 0xf2c66d, 0x61c5d3, 0xee7bbd, 0xa2c879]; // allapotvektorok megjelenitesehez hasznalt szinek

  const scene = new THREE.Scene();  // Three.js jelenet (ami a view-ba fog kerulni)
  scene.background = new THREE.Color(0x21131d);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.up.set(0, 0, 1); // Z tengely nez felfele
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // WebGL renderelo, elsimitas be, rajzvaszon hattere nem attetszo
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // keppontsuruseg igazitasa a kijelzoehez, legfeljebb 2-re korlatozza a teljesitmeny miatt
  renderer.setClearColor(0x21131d, 1); // ua. mint a scene.background
  view.appendChild(renderer.domElement); // renderer elemet a view HTML elembe tesszuk

  const controls = new THREE.OrbitControls(camera, renderer.domElement); // OrbitControls vezerlo
  controls.enableDamping = true; // kamera mozgasanak csillapitasa
  controls.dampingFactor = 0.075;
  controls.minDistance = 2.8; // kamera megengedett legkisebb tavolsaga
  controls.maxDistance = 8; // kamera megengedett legnagyobb tavolsaga
  controls.target.set(0, 0, 0); // kameraforgatas celpontja a koordinatarendszer kozepe

  scene.add(new THREE.AmbientLight(0xffffff, 0.8)); // feher alapfeny (ambiens feny)
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.7); // iranyitott fenyforras (szin, intenzitas)
  keyLight.position.set(-2, 4, 5); // fenyforras helye
  scene.add(keyLight); // iranyitott feny hozzaadasa a jelenethez

  const sphere = new THREE.Mesh( 
    new THREE.SphereGeometry(1, 48, 32), // gomb alak
    new THREE.MeshPhongMaterial({ // anyagtipus
      color: 0xa84f79,
      transparent: true,
      opacity: 0.105,
      shininess: 45,
      side: THREE.DoubleSide, // kulso es belso oldal is latszik
      depthWrite: false
    })
  );
  scene.add(sphere);

  const gridMaterial = new THREE.LineBasicMaterial({ color: 0x9c6c83, transparent: true, opacity: 0.55 }); // racsvonalak a gombon
  function addLatitude(latitude) { // szelessegi kor
    const points = [];
    const radius = Math.cos(latitude); // szelessegi kor sugara
    const z = Math.sin(latitude); // kor z magassaga
    for (let i = 0; i <= 128; i += 1) { // kor = 129-szog
      const angle = (i / 128) * Math.PI * 2;
      points.push(new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), z));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial)); // szelessegi kor hozzaadasa a jelenethez, alkalmazva ra a racs anyagat (gridMaterial)
  }
  function addLongitude(longitude) { // hosszusagi korok
    const points = [];
    for (let i = 0; i <= 96; i += 1) {
      const latitude = -Math.PI / 2 + (i / 96) * Math.PI; // -pi/2 es pi/2 koze alakitja a lepest
      points.push(new THREE.Vector3(
        Math.cos(latitude) * Math.cos(longitude), // x coord
        Math.cos(latitude) * Math.sin(longitude), // y coord
        Math.sin(latitude) // z coord
      ));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial));
  }
  [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3].forEach(addLatitude); // 5 szelessegi szogre hivja meg 
  for (let i = 0; i < 12; i += 1) addLongitude((i / 12) * Math.PI * 2); // 12 hosszusagi felkor

  const axisMaterial = new THREE.LineBasicMaterial({ color: 0xd29ab2, transparent: true, opacity: 0.72 }); // tengelyvonalak szine es attetszosege
  function addAxis(end) {
    scene.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([end.clone().multiplyScalar(-1.22), end.clone().multiplyScalar(1.22)]),
      axisMaterial
    ));
  }
  addAxis(new THREE.Vector3(1, 0, 0));
  addAxis(new THREE.Vector3(0, 1, 0));
  addAxis(new THREE.Vector3(0, 0, 1));

  function createLabel(text, color) { // tengelyfeliratok
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = '600 30px Inter, Arial, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    context.fillText(text, 64, 32);
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(0.35, 0.18, 1);
    return sprite;
  }
  const axisLabels = [
    [createLabel('|0⟩', '#e9efff'), new THREE.Vector3(0, 0, 1.34)],
    [createLabel('|1⟩', '#e0bdcb'), new THREE.Vector3(0, 0, -1.34)],
    [createLabel('X', '#e0bdcb'), new THREE.Vector3(1.33, 0, 0)],
    [createLabel('Y', '#e0bdcb'), new THREE.Vector3(0, 1.33, 0)]
  ];
  axisLabels.forEach(([sprite, position]) => {
    sprite.position.copy(position); // beallitja a cimke poziciojat
    scene.add(sprite);
  });

  function resize() {
    const width = Math.max(view.clientWidth, 1);
    const height = Math.max(view.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix(); // aspect beallitasa utan frissites
    renderer.setSize(width, height); // renderer vaszonja is akkora legyen mint a view
  }
  function resetCamera() { // kamera alapnezete
    camera.position.set(3.2, -4.1, 2.7);
    camera.up.set(0, 0, 1);
    camera.lookAt(0, 0, 0);
    controls.target.set(0, 0, 0);
    controls.update();
  }
  resetCamera();
  resize();
  window.addEventListener('resize', resize);

  function animate() {
    requestAnimationFrame(animate); // folyamatos frissules (forgatas kozben fontos)
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  const zero = () => ({ re: 0, im: 0 });
  const complex = (re, im = 0) => ({ re, im });
  const addComplex = (a, b) => complex(a.re + b.re, a.im + b.im);
  const multiplyComplex = (a, b) => complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const magnitudeSquared = (a) => a.re * a.re + a.im * a.im;

  function makeState(thetaDegrees, phiDegrees, name) { // allapot letrehozasa
    const theta = (thetaDegrees * Math.PI) / 180; // radianba
    const phi = (phiDegrees * Math.PI) / 180;
    const alpha = complex(Math.cos(theta / 2));
    const beta = complex(Math.cos(phi) * Math.sin(theta / 2), Math.sin(phi) * Math.sin(theta / 2)); // euler formula
    return {
      id: nextStateId++,
      name,
      alpha,
      beta,
      initialAlpha: { ...alpha }, // legyen visszaallithato
      initialBeta: { ...beta },
      history: [],
      gates: [],
      color: colors[(nextStateId - 2) % colors.length], // szinlista ciklikus ismetlese
      arrow: null,
      dot: null
    };
  }

  function toBloch(state) { // kvantumallapot vektorra alakitasa
    const alphaMagnitude = Math.hypot(state.alpha.re, state.alpha.im); // alpha hossza
    const betaMagnitude = Math.hypot(state.beta.re, state.beta.im); // beta hossza
    const theta = 2 * Math.atan2(betaMagnitude, alphaMagnitude);
    const phi = Math.atan2(state.beta.im, state.beta.re) - Math.atan2(state.alpha.im, state.alpha.re);
    return new THREE.Vector3(
      Math.sin(theta) * Math.cos(phi),
      Math.sin(theta) * Math.sin(phi),
      Math.cos(theta)
    ).normalize();
  }

  function unitary(name, angleDegrees) {
    const i = complex(0, 1);
    const one = complex(1);
    const minusI = complex(0, -1);
    const half = complex(Math.SQRT1_2); // hadamard kapuhoz
    const phase = (angle) => complex(Math.cos(angle), Math.sin(angle));
    if (name === 'I') return [[one, zero()], [zero(), one]];
    if (name === 'H') return [[half, half], [half, complex(-half.re)]];
    if (name === 'X') return [[zero(), one], [one, zero()]];
    if (name === 'Y') return [[zero(), minusI], [i, zero()]];
    if (name === 'Z') return [[one, zero()], [zero(), complex(-1)]];
    if (name === 'S') return [[one, zero()], [zero(), i]];
    if (name === 'T') return [[one, zero()], [zero(), phase(Math.PI / 4)]];
    const angle = (angleDegrees * Math.PI) / 180;
    if (name === 'P') return [[one, zero()], [zero(), phase(angle)]];
    const cosine = Math.cos(angle / 2);
    const sine = Math.sin(angle / 2);
    if (name === 'Rx') return [[complex(cosine), complex(0, -sine)], [complex(0, -sine), complex(cosine)]];
    if (name === 'Ry') return [[complex(cosine), complex(-sine)], [complex(sine), complex(cosine)]];
    if (name === 'Rz') return [[phase(-angle / 2), zero()], [zero(), phase(angle / 2)]];
    return null;
  }

  function applyGate(state, name, angle) {
    const matrix = unitary(name, angle);
    if (!matrix) return;
    state.history.push({ alpha: { ...state.alpha }, beta: { ...state.beta } }); // muvelet legyen visszavonhato
    const alpha = addComplex(multiplyComplex(matrix[0][0], state.alpha), multiplyComplex(matrix[0][1], state.beta));
    const beta = addComplex(multiplyComplex(matrix[1][0], state.alpha), multiplyComplex(matrix[1][1], state.beta));
    const norm = Math.sqrt(magnitudeSquared(alpha) + magnitudeSquared(beta)); // allapotvektor hossza
    if (!(norm > 0) || !Number.isFinite(norm)) {
      state.history.pop();
      throw new Error('A kapu érvénytelen állapotot eredményezett.');
    }
    state.alpha = complex(alpha.re / norm, alpha.im / norm); // uj alpha (normaljuk)
    state.beta = complex(beta.re / norm, beta.im / norm); // uj beta
    state.gates.push(name === 'Rx' || name === 'Ry' || name === 'Rz' || name === 'P'
      ? `${name}(${formatNumber(angle)}°)` // ha forgatasi akkor a szoggel egyutt mentjuk el
      : name);
  }

  function formatNumber(value) {
    return Number(value).toLocaleString('hu-HU', { maximumFractionDigits: 2 });
  }

  function activeState() {
    return states.find((state) => state.id === activeStateId) || null;
  }

  function removeStateVisuals(state) { // allapotvektor torlese
    if (state.arrow) {
      scene.remove(state.arrow);
      state.arrow.line.geometry.dispose();
      state.arrow.line.material.dispose();
      state.arrow.cone.geometry.dispose();
      state.arrow.cone.material.dispose();
    }
    if (state.dot) {
      scene.remove(state.dot);
      state.dot.geometry.dispose();
      state.dot.material.dispose();
    }
  }

  function stateName(state) {
    return state.name || `Állapot ${state.id}`;
  }

  function renderStates() { // allapotlista kirajzolasa 
    stateList.replaceChildren();
    if (states.length === 0) {
      const empty = document.createElement('p'); 
      empty.className = 'empty-states'; // ures allapothoz tartozo CSS-osztaly
      empty.textContent = 'Nincs állapot. Hozz létre egyet a fenti mezőkkel.';
      stateList.append(empty);
    }

    states.forEach((state) => { // minden allapothoz HTML elemek
      const selected = state.id === activeStateId;
      const bloch = toBloch(state); // vektor kiszamitasa
      const row = document.createElement('div');
      row.className = 'state-row';
      const select = document.createElement('button'); // allapot kivalasztasahoz gomb
      select.type = 'button'; // ne submit legyen (nem kuld be urlapot)
      select.className = `state-select${selected ? ' is-active' : ''}`; // kivalasztott allapotot jeloljuk
      select.style.setProperty('--state-color', `#${state.color.toString(16).padStart(6, '0')}`); // szin beallitasa
      const text = document.createElement('span');
      text.className = 'state-card-text';
      const title = document.createElement('strong');
      title.textContent = stateName(state);
      const detail = document.createElement('span');
      detail.textContent = `(${bloch.x.toFixed(2)}, ${bloch.y.toFixed(2)}, ${bloch.z.toFixed(2)})`; // koordinatak formazasa
      text.append(title, detail);
      const indicator = document.createElement('span'); // potty a state mellett, ilyen szinu a vektor a Bloch gombon
      indicator.className = 'state-color-indicator';
      select.append(indicator, text);
      select.addEventListener('click', () => {
        activeStateId = state.id;
        renderAll();
      });
      row.append(select);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-state';
      remove.textContent = '×';
      remove.addEventListener('click', () => {
        removeStateVisuals(state);
        states.splice(states.indexOf(state), 1); // torles a states tombbol
        if (activeStateId === state.id) activeStateId = states[0]?.id ?? null; // ha epp aktiv volt, az elso allapotot allitja aktivra (ha maradt meg allapot)
        renderAll();
      });
      row.append(remove);
      
      stateList.append(row);
    });
    stateCount.textContent = `${states.length} állapot`;
  }

  function renderSequence() { // kapusorozat megjelenitese
    const state = activeState();
    sequenceList.replaceChildren();
    if (!state || state.gates.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'empty-sequence';
      empty.textContent = 'Válassz egy kaput a sorozat elkezdéséhez';
      sequenceList.append(empty);
    } else {
      state.gates.forEach((gate, index) => {
        const chip = document.createElement('span');
        chip.className = 'sequence-chip';
        chip.textContent = gate;
        const number = document.createElement('small');
        number.textContent = String(index + 1).padStart(2, '0'); // sorszam formazasa
        chip.prepend(number);
        sequenceList.append(chip);
        if (index < state.gates.length - 1) { // ha nem utolso: kapuk kozott nyil
          const arrow = document.createElement('span');
          arrow.className = 'sequence-arrow';
          arrow.textContent = '→';
          sequenceList.append(arrow);
        }
      });
    }
    document.getElementById('undo-button').disabled = !state || state.gates.length === 0;
    document.getElementById('reset-button').disabled = !state;
    document.getElementById('clear-button').disabled = states.length === 0;
  }

  function renderReadout() {
    const state = activeState();
    const indicator = document.querySelector('.readout-indicator');
    if (!state) {
      document.getElementById('active-state-name').textContent = 'Nincs kiválasztott állapot';
      document.getElementById('value-theta').textContent = '—';
      document.getElementById('value-phi').textContent = '—';
      document.getElementById('value-probability').textContent = '—';
      indicator.style.backgroundColor = '#69758b';
      return;
    }
    const bloch = toBloch(state);
    const theta = Math.acos(Math.max(-1, Math.min(1, bloch.z))); // min. -1, max. 1
    let phi = Math.atan2(bloch.y, bloch.x);
    if (phi < 0) phi += Math.PI * 2;
    const probabilityZero = magnitudeSquared(state.alpha);
    const probabilityOne = magnitudeSquared(state.beta);
    document.getElementById('active-state-name').textContent = `${stateName(state)} · ${state.gates.length} kapu`;
    document.getElementById('value-theta').textContent = `${formatNumber((theta * 180) / Math.PI)}°`;
    document.getElementById('value-phi').textContent = `${formatNumber((phi * 180) / Math.PI)}°`;
    document.getElementById('value-probability').textContent =
      `P(|0⟩)=${formatNumber(probabilityZero * 100)}% · P(|1⟩)=${formatNumber(probabilityOne * 100)}%`;
    indicator.style.backgroundColor = `#${state.color.toString(16).padStart(6, '0')}`;
  }

  function renderVectors() { // vektorok megjelenitese
    states.forEach((state) => {
      const direction = toBloch(state);
      if (!state.arrow) {
        state.arrow = new THREE.ArrowHelper(direction, new THREE.Vector3(0, 0, 0), 1.0, state.color, 0.15, 0.1);
        scene.add(state.arrow);
        state.dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 15, 15),
          new THREE.MeshBasicMaterial({ color: state.color, depthTest: false })
        );
        scene.add(state.dot);
      }
      state.arrow.setDirection(direction);
      state.arrow.setLength(1.0, 0.15, 0.1);
      state.arrow.setColor(state.color);
      state.dot.position.copy(direction);
      const isActive = state.id === activeStateId;
      state.arrow.line.material.transparent = !isActive;
      state.arrow.line.material.opacity = isActive ? 1 : 0.55;
      state.arrow.cone.material.transparent = !isActive;
      state.arrow.cone.material.opacity = isActive ? 1 : 0.55;
    });
  }

  function renderAll() {
    renderStates();
    renderSequence();
    renderReadout();
    renderVectors();
  }

  document.querySelectorAll('.gate-button').forEach((button) => {
    button.addEventListener('click', () => {
      const gate = button.dataset.gate;
      const targets = document.getElementById('apply-all').checked ? states : [activeState()].filter(Boolean);
      if (targets.length === 0) {
        window.alert('Először hozz létre vagy válassz ki egy állapotot.');
        return;
      }
      const angle = Number(rotationAngle.value);
      if ((gate === 'Rx' || gate === 'Ry' || gate === 'Rz' || gate === 'P') && !Number.isFinite(angle)) {
        window.alert('Adj meg egy érvényes szöget.');
        rotationAngle.focus();
        return;
      }
      targets.forEach((state) => applyGate(state, gate, angle));
      renderAll();
    });
  });

  document.getElementById('new-state-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const theta = Number(document.getElementById('state-theta').value);
    const phi = Number(document.getElementById('state-phi').value);
    if (!Number.isFinite(theta) || theta < 0 || theta > 180 || !Number.isFinite(phi)) {
      window.alert('A θ szög 0–180° közötti, a φ szög pedig érvényes szám legyen.');
      return;
    }
    const providedName = document.getElementById('state-name').value.trim();
    const name = providedName || `Állapot ${nextStateId}`;
    const state = makeState(theta, phi, name);
    states.push(state);
    activeStateId = state.id;
    event.currentTarget.reset();
    document.getElementById('state-theta').value = '90';
    document.getElementById('state-phi').value = '0';
    renderAll();
  });

  document.getElementById('undo-button').addEventListener('click', () => {
    const state = activeState();
    if (!state || state.history.length === 0) return;
    const previous = state.history.pop();
    state.alpha = previous.alpha;
    state.beta = previous.beta;
    state.gates.pop();
    renderAll();
  });

  document.getElementById('reset-button').addEventListener('click', () => {
    const state = activeState();
    if (!state) return;
    state.alpha = { ...state.initialAlpha };
    state.beta = { ...state.initialBeta };
    state.history = [];
    state.gates = [];
    renderAll();
  });

  document.getElementById('clear-button').addEventListener('click', () => {
    states.forEach(removeStateVisuals);
    states.splice(0, states.length); // osszes state torlese a states-bol
    activeStateId = null;
    renderAll();
  });

  document.getElementById('camera-reset').addEventListener('click', resetCamera);
  states.push(makeState(0, 0, '|0⟩ Alapállapot'));
  activeStateId = states[0].id;
  renderAll();
})();
