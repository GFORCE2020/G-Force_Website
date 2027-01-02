// app.js — runs one season page: builds the field, robot and UI, and drives the main loop.
import * as THREE from 'three';
import { createRenderer, FieldKit, COLORS } from './scene.js';
import { Robot } from './robot.js';
import { fractionInside, boxPoly } from './physics.js';
import { CameraRig, CAMERA_MODES } from './camera.js';
import { Keyboard, keyName, fieldToRobot } from './keyboard.js';
import { GamepadManager } from './gamepad.js';
import { TouchControls, isTouchDevice } from './touch.js';
import { PathEditor, newPath, samplePath } from './path-planner.js';
import { PathFollower } from './path-simulator.js';
import { parsePedro, visualizerFile, chainRunSteps, toSim, headingToSim } from './pedro-import.js';
import { PieceSet, Match, fmtTime, takeHeld, dropPiece } from './scoring.js';
import { takeScreenshot, loadLogo } from './screenshot.js';
import { Recorder, recordingSupport, warmRecorder } from './recording.js';
import { sfx, setSound, clip, loadMatchSounds, stopClips } from './sound.js';
import { loadSettings, saveSettings, loadPaths, savePaths, addBoardEntry, markProgress, loadBoard, loadProgress } from './storage.js';
import { $, el, esc, toast, modal, openSettings, openPadTest, toggleFullscreen } from './ui.js';
import { CHALLENGES, challengeById } from './challenges.js';
import { dailyTask, dayKey, dailyBest, keepBest, countsToday, showResult } from './daily.js';
import { nice } from './text.js';
import { level, autoDown, gpu, report as tellQuality, LEVEL_NAMES, SOFT_HELP } from './quality.js';
import { Bots } from './bots.js';
import { createRanked } from './ranked.js';
import { createVersus } from './versus.js';
import { bump, record } from './awards.js';
import { SEASONS } from './season-list.js';
import { store } from './storage.js';
import { openRobotSelect } from './robot-select.js';
import { PartnerRun, readPartnerCode, holdCmd } from './partner.js';
import { setRobotSeason, loadRobots, activeRobot, openRobotEditor, downloadJSON, pickJSON, setRobotSize, useVizRobot } from './robot-config.js';
import { CustomLayer } from './custom/layer.js';
import { FieldBuilder } from './custom/builder.js';
import { footprint } from './custom/objects.js';
import { newField, getField, putField, deleteField, loadFields, loadDraft, saveDraft, clearDraft, parseImport, normalizeScenario, normalizeField, fieldId, SCENARIO_TYPES } from './custom/fields.js';

const LOGO = '../assets/gforce-logo.png';

export function boot(season) {
  setRobotSeason(season.id);
  let settings = loadSettings();
  setSound(settings.sound, settings.volume);
  const params = new URLSearchParams(location.search);
  document.title = `${season.name} · G-Force 19013 FTC Sim`;

  /* ---------- field mode: OFFICIAL (read-only), CUSTOM (copy of official) or BLANK ---------- */
  let doc = null;
  const fp = params.get('field');
  if (fp === 'new-official' || fp === 'new-blank') {
    const base = fp === 'new-blank' ? 'blank' : 'official';
    const n = loadFields(season.id).filter(f => f.base === base).length + 1;
    doc = putField(season.id, newField(season.id, base, base === 'blank' ? `Blank field ${n}` : `${season.name} copy ${n}`));
    if (!doc) setTimeout(() => toast('Could not save a new field (LocalStorage is full or blocked).', 'bad', 5000));
  } else if (fp && fp !== 'official') {
    doc = getField(season.id, fp);
    if (!doc) setTimeout(() => toast('That saved field was not found in this browser. Showing the official field.', 'warn', 5000));
  }

  // Quick match, online, career, tournament and replays need rules for both alliances: BIOBUZZ, official field
  const VS = season.id === 'biobuzz' && !doc;

  /* ---------- DOM ---------- */
  const app = $('#app');
  app.innerHTML = `
    <header class="topbar">
      <a class="brand" href="../index.html" title="Back to the simulator menu"><img src="${LOGO}" alt="G-Force logo" width="34" height="34"><span><b>G-FORCE 19013</b><small>FTC Sim</small></span></a>
      <div class="season-name"><b>${esc(season.name)}</b><small>${esc(season.year)}</small></div>
      <nav class="modes" aria-label="Mode">
        <button data-mode="drive">Drive</button><button data-mode="match">Match</button>
        <button data-mode="code" title="Run Pedro Pathing or Road Runner code">Run code</button>
        <details class="more"><summary>More</summary><div class="more-pop">
          ${VS ? '<button data-mode="versus">Quick match vs AI</button><button data-mode="online">Play online</button><button data-mode="replay">Replays</button>' : ''}
          <button data-mode="path">Draw a path</button><button data-mode="challenge">Challenges</button><button data-mode="build">Build field</button>
        </div></details>
      </nav>
      <div class="top-actions">
        <select data-field aria-label="Field" title="Official field (read-only), your custom copies, or blank fields" hidden></select>
        <button data-act="save" class="primary" title="Save this custom field (Ctrl+S)" hidden>Save</button>
        <button data-act="pause" title="Menu: settings, robot, controls, season (Esc)" aria-label="Menu">☰<span class="wide-only"> Menu</span></button>
      </div>
    </header>
    <main class="stage">
      <div class="view"></div>
      <div class="hud">
        <div class="hud-top"><div class="score"></div><div class="hud-mid"><div class="clock"></div><div class="period"></div><i class="hud-prog" hidden><b></b></i></div><div class="hud-team"></div></div>
        <div class="hud-count" hidden aria-live="assertive"></div>
        <div class="hud-left"></div>
        <div class="pops"></div>
        <div class="hud-banner" hidden></div>
        <div class="aim" hidden><button data-act="shoot"></button><span role="status"></span></div>
      </div>
      <aside class="panel"></aside>
      <div class="toolbar">
        <button data-act="panel" class="panel-btn primary" aria-expanded="false">Options</button>
        <select data-cam aria-label="Camera" title="Camera (C)">${CAMERA_MODES.map(c => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
        <button data-act="reset" title="Reset the robot (R)">Reset</button>
        <details class="more up"><summary>More</summary><div class="more-pop">
          <button data-act="labels" title="Show or hide field labels">Labels on / off</button>
          <button data-act="shot-top" title="Save a high-resolution PNG of the top-down view">Picture from above</button>
          <button data-act="shot-3d" title="Save a high-resolution PNG of the current 3D view">Picture in 3D</button>
          <button data-act="record" title="Record a WebM video of the simulation">● Record video</button>
        </div></details>
      </div>
    </main>`;
  const stage = $('.stage', app), view = $('.view', app), panel = $('.panel', app), hudLeft = $('.hud-left', app);

  /* ---------- 3D ---------- */
  const gfx = createRenderer(view, settings), { renderer, scene, applySettings, resize } = gfx; gfx.game = true; tellQuality({}, true);
  const kit = new FieldKit(scene);
  const blank = !!(doc && doc.base === 'blank');
  const L = season.layout || {};
  // a BLANK field has only the tiles, walls and alliance areas; season structures and rules are not loaded
  const fieldInfo = blank ? (kit.base(season.layout), {
    startPoses: [
      { alliance: L.left || 'red', label: `${(L.left || 'red').toUpperCase()} · left wall`, x: -63, z: 0, h: -Math.PI / 2 },
      { alliance: L.right || 'blue', label: `${(L.right || 'blue').toUpperCase()} · right wall`, x: 63, z: 0, h: Math.PI / 2 },
    ],
    checkpoints: [[-40, 40], [0, 0], [40, 40], [40, -40], [-40, -40]],
    parkZone: null,
  }) : season.build(kit);
  const world = kit.world;
  const rig = new CameraRig(renderer.domElement);
  const robot = new Robot(scene, { logoUrl: LOGO, shooter: !!season.shooter && !blank, config: activeRobot() });
  robot.speedScale = settings.speed;
  if (season.thirdView && !blank) Object.assign(rig.third, season.thirdView);
  const pieces = new PieceSet(scene, world);
  const match = new Match(season.timing);
  loadLogo(LOGO);
  const ranked = createRanked({ season: season.id, robot, match, isCustom: () => !!doc });

  const state = {
    mode: 'drive', alliance: params.get('alliance') === 'blue' ? 'blue' : params.get('alliance') === 'red' ? 'red' : (fieldInfo.startPoses[0].alliance),
    startIdx: 0, paused: false, follower: null, timeScale: 1, recorder: null, labels: true, challenge: null, padLost: false,
  };

  const bots = new Bots({ scene, world, robot, pieces, startPoses: fieldInfo.startPoses, shooter: !!season.shooter && !blank });
  const ctx = {
    THREE, kit, world, pieces, match, robot,
    get alliance() { return state.alliance; },
    toast, sfx,
    pop: (text, kind) => popText(text, kind),
    fractionIn: (r, poly) => fractionInside(r.poly(), poly),
    updateObelisk: null,
  };
  const genericRules = {
    setup() {}, periodEnd() {},
    intake() { return 'Nothing to pick up in front of the robot.'; },
    score() { return 'Nothing to score.'; },
    hud() { return ['Blank field: only custom objects and zones score.']; },
  };
  const rules = blank ? genericRules : season.createRules(ctx);
  const layer = new CustomLayer({
    scene, world, robot, match, getAlliance: () => state.alliance, toast, sfx, pop: t => popText(t),
    onEvent: (type) => onLayerEvent(type),
  });
  layer.load(doc ? doc.objects : []);
  ctx.layer = layer;

  function startPoses() {
    const list = [];
    if (doc && doc.scenario.start) list.push({ alliance: state.alliance, label: 'Scenario start (set in the builder)', ...doc.scenario.start });
    for (const p of layer.startPoses()) if (p.alliance === 'any' || p.alliance === state.alliance) list.push({ ...p, alliance: state.alliance });
    list.push(...fieldInfo.startPoses.filter(p => p.alliance === state.alliance));
    return list;
  }
  function startPose() { const s = startPoses(); return s[Math.min(state.startIdx, s.length - 1)]; }

  function resetField({ preload = true } = {}) {
    for (const p of robot.held.splice(0)) p.mesh.removeFromParent();
    pieces.clear();
    layer.reset();
    rules.setup();
    const s = startPose();
    robot.setPose(s.x, s.z, s.h);
    robot.setAlliance(COLORS[state.alliance]);
    robot.frozen = false;
    robot.estop = false;
    robot.attachmentOut = false; robot.liftExt = 0; robot.armAngle = 0; robot.clawClosed = false;
    state.mechAuto = null;
    if (preload && rules.preload) rules.preload(robot);
  }

  function resetRobotOnly() {
    if (match.kind === 'match' && match.period !== 'END') { toast('Reset is off during a match. Use Restart in the pause menu.', 'warn'); return; }
    const s = startPose();
    for (const p of robot.held.splice(0)) { p.mesh.removeFromParent(); p.removed = true; }
    for (const r of [...layer.held, layer.clawHeld].filter(Boolean)) layer.release(r);
    robot.setPose(s.x, s.z, s.h);
    if (rules.preload) rules.preload(robot);
    toast('Robot reset to the start position.');
  }

  const versus = VS ? createVersus({ ranked, playerName: name => { settings.playerName = name; saveSettings(settings); },
    scene, robot, pieces, match, world, rules, season, state, bots, panel, params, startPoses: fieldInfo.startPoses,
    setMode: (...a) => setMode(...a), start: p => startMatch(p || ''), newField: () => resetField({ preload: false }), camera: m => setCamera(m), panelOpen: o => setPanel(o),
    turret: () => hasTurret(), autoPicker: () => autoPicker(), bindAuto: () => bindAutoPicker(),
    periodSound(was, now) { if (now === 'AUTO') clip('start', sfx.start); else if (now === 'TRANSITION') clip('autoend', sfx.periodEnd); else if (now === 'TELEOP') clip('telestart', sfx.teleop); else if (now === 'END') clip('matchend', sfx.end); },
  }) : null;

  /* ---------- input ---------- */
  const keyboard = new Keyboard(() => settings.keys);
  const gamepads = new GamepadManager(() => settings.pad);
  gamepads.loopOwned = true;
  const touch = new TouchControls(stage, act => action(act), blank ? {} : season.touch);
  // the sticks are hidden where you draw, build or paste code
  const applyTouch = () => {
    const on = settings.touch === 'on' || (settings.touch === 'auto' && isTouchDevice());
    stage.classList.toggle('has-touch', on);
    touch.setVisible(on && state.mode !== 'path' && state.mode !== 'build');
  };
  applyTouch();

  const report = (m, okSound) => { if (m) toast(m, /^Released/.test(m) || /opened|closed/.test(m) ? 'info' : 'warn', 2000); else if (okSound) okSound(); };
  const menuOpen = () => !!document.querySelector('.modal-back');

  function doIntake() {
    if (!robot.has('intake')) {
      if (robot.has('claw')) return doClaw();
      return toast('This robot has no intake. Turn one on in Robot setup.', 'warn');
    }
    let m = layer.intake();
    if (m === undefined) m = rules.intake(robot);
    report(m, () => sfx.pick());
    robot.intakeOn = true; setTimeout(() => { robot.intakeOn = false; }, 400);
  }
  // Auto intake: while you drive, picks up whatever the Intake button would. After a piece is put
  // down it waits until the robot has moved 10 in, so it does not grab the same piece again.
  const AUTO_CAP = { biobuzz: 4, decode: 3, 'into-the-deep': 1, centerstage: 2 };
  let autoT = 0, autoFrom = null, autoSpin = false, intakeRun = false;
  // The Intake button: press for on, press again for off (or one grab per press, in Controls).
  // With a one-piece robot that is already holding, it does the season's hand-over action instead.
  function pressIntake() {
    if (settings.intakeMode !== 'toggle' || settings.autoIntake || !robot.has('intake')) return doIntake();
    if (!intakeRun && (AUTO_CAP[season.id] ?? 1) === 1 && robot.held.length) return doIntake();
    intakeRun = !intakeRun; autoT = 0; if (intakeRun) autoFrom = null;
    toast(`Intake ${intakeRun ? 'on' : 'off'}.`, 'info', 1000);
  }
  function toggleAutoIntake() {
    if (!settings.autoIntake && !robot.has('intake')) return toast('This robot has no intake. Turn one on in Robot setup.', 'warn');
    settings.autoIntake = !settings.autoIntake; saveSettings(settings);
    toast(`Auto intake ${settings.autoIntake ? 'on' : 'off'}.`, 'info', 1200);
  }
  function runAutoIntake(dt, driving) {
    if (autoFrom && Math.hypot(robot.x - autoFrom.x, robot.z - autoFrom.z) > 10) autoFrom = null;
    const on = driving && (settings.autoIntake || intakeRun) && robot.has('intake') && !robot.estop && !autoFrom;
    if (on || autoSpin) robot.intakeOn = on;
    autoSpin = on;
    if (!on || (autoT -= dt) > 0) return;
    autoT = 0.15;
    const n = robot.held.length + layer.held.length;
    let m = layer.intake();
    if (m === undefined && robot.held.length < (robot.perk ? robot.perk.cap : AUTO_CAP[season.id] ?? 1)) m = rules.intake(robot);
    if (robot.held.length + layer.held.length > n) { sfx.pick(); if (m) toast(m, 'info', 1500); }
  }
  function doScore(alt) {
    if (alt || !season.shooter || layer.held.length) autoFrom = { x: robot.x, z: robot.z };
    let m = layer.score();
    if (m === undefined) {
      if (!robot.has('outtake') && !robot.has('claw')) return toast('This robot has no outtake. Turn it on in Robot setup.', 'warn');
      m = alt ? rules.score(robot, alt) : turretDo(() => rules.score(robot, false));
    }
    report(m, () => sfx.score());
  }
  function doClaw() {
    if (!robot.has('claw')) return toast('This robot has no claw. Turn one on in Robot setup.', 'warn');
    let m = layer.claw();
    if (m === undefined) {
      // no custom object: the claw works on the season's game pieces too
      robot.clawClosed = !robot.held.length;
      m = robot.held.length ? rules.score(robot, false) : rules.intake(robot);
      if (!robot.held.length) setTimeout(() => { robot.clawClosed = false; }, 300);
    }
    report(m, () => sfx.pick());
  }
  function doAttachment() {
    if (!robot.has('attachment')) return toast('This robot has no custom attachment. Add one in Robot setup.', 'warn');
    robot.attachmentOut = !robot.attachmentOut;
    toast(robot.attachmentOut ? 'Attachment deployed.' : 'Attachment retracted.', 'info', 1000);
  }
  // A / X key: does the most useful thing for where the robot is
  function doGate() {
    if (!rules.openGate) return toast('This season has no GATE to open.', 'info', 1500);
    const g = rules.openGate(robot);
    report(g !== undefined ? g : rules.gateHint(robot));
  }
  function doInteract() {
    const g = layer.interact();
    if (g !== undefined) return report(g);
    // DECODE: at your GATE with balls on the RAMP, Interact opens the GATE
    const gate = rules.openGate ? rules.openGate(robot, true) : undefined;
    if (gate !== undefined) return report(gate);
    const holdingCustom = layer.held.length || layer.clawHeld;
    if (holdingCustom && layer.goalInFront()) return doScore(false);
    if (layer.hasCustomTarget()) return robot.has('intake') ? doIntake() : doClaw();
    if (holdingCustom) return doScore(false);
    if (robot.has('intake') || robot.has('claw')) {
      const before = robot.held.length;
      const m = robot.has('intake') ? rules.intake(robot) : null;
      if (robot.held.length > before) { sfx.pick(); return; }
      if (robot.held.length) return doScore(false);
      return report(m);
    }
    toast('Nothing to interact with here.', 'info', 1200);
  }
  function mechName(m) { return { outtake: 'Outtake', intake: 'Intake', arm: 'Arm', lift: 'Lift', claw: 'Claw', attachment: 'Attachment' }[m] || m; }
  function selectedMech() { const l = robot.mechanisms(); return l.length ? l[(((state.mechIdx || 0) % l.length) + l.length) % l.length] : null; }
  function cycleMech(d) {
    const l = robot.mechanisms(); if (!l.length) return toast('This robot has no mechanisms. Add them in Robot setup.', 'warn');
    state.mechIdx = (state.mechIdx || 0) + d;
    toast(`Mechanism: ${mechName(selectedMech())}`, 'info', 900);
  }
  function activateMech() {
    const m = selectedMech();
    if (!m) return toast('This robot has no mechanisms. Add them in Robot setup.', 'warn');
    if (m === 'outtake') return doScore(false);
    if (m === 'intake') return pressIntake();
    if (m === 'claw') return doClaw();
    if (m === 'attachment') return doAttachment();
    if (m === 'lift') { const max = robot.config.lift.maxHeight; state.mechAuto = { lift: robot.liftExt > max / 2 ? 0 : max }; return; }
    if (m === 'arm') { state.mechAuto = { arm: robot.armAngle > 0.6 ? 0 : 1.2 }; }
  }
  function toggleEstop(force) {
    robot.estop = force ?? !robot.estop; intakeRun = false;
    robot.cmd = { fwd: 0, strafe: 0, turn: 0, brake: true };
    if (robot.estop) { robot.vx = robot.vz = robot.w = 0; robot.mech = { lift: 0, arm: 0 }; state.mechAuto = null; stopFollower(); sfx.warn(); }
    else gamepads.disarm(); // nothing moves until the sticks are released
    const b = $('.hud-banner', app);
    b.textContent = 'Emergency stop — press it again (B key / View button) to release'; b.hidden = !robot.estop; b.classList.toggle('estop', robot.estop);
  }

  function action(a) {
    if (a === 'pause') return togglePause();
    if (a === 'back') { const x = [...document.querySelectorAll('.modal-back')].pop()?.querySelector('.x'); if (x) x.click(); return; }
    if (menuOpen()) return; // no accidental robot actions while a menu or dialog is open
    if (a === 'estop') return toggleEstop();
    if (state.paused) return;
    if (a === 'camera') { const i = CAMERA_MODES.findIndex(c => c.id === rig.mode); setCamera(CAMERA_MODES[(i + 1) % CAMERA_MODES.length].id); return; }
    if (state.mode === 'build') return;
    if (a === 'reset') return resetRobotOnly();
    if (a === 'prevMech' || a === 'nextMech') return cycleMech(a === 'prevMech' ? -1 : 1);
    if (state.mode === 'path' && !state.follower) return;
    if (!match.canDrive && match.kind !== 'free') return;
    if (match.kind === 'match' && match.period === 'AUTO' && state.autoByPath) return;
    if (robot.estop) { toast('Emergency stop is on. Press it again to release.', 'warn'); return; }
    if (robot.frozen) return;
    if (a === 'intake') pressIntake();
    else if (a === 'autoIntake') toggleAutoIntake();
    else if (a === 'score' || a === 'scoreAlt') doScore(a === 'scoreAlt');
    else if (a === 'interact') doInteract();
    else if (a === 'gate') doGate();
    else if (a === 'mechanism') activateMech();
    else if (a === 'claw') doClaw();
    else if (a === 'attachment') doAttachment();
  }
  ['reset', 'intake', 'score', 'scoreAlt', 'camera', 'pause', 'interact', 'mechanism', 'nextMech', 'prevMech', 'gate', 'claw', 'attachment', 'estop'].forEach(a => keyboard.on(a, () => action(a)));
  gamepads.on('button', a => action(a));
  gamepads.on('connect', p => toast(`Controller connected: ${p.id.slice(0, 60)} — release the sticks to arm it.`, 'ok', 3500));
  gamepads.on('disconnect', () => {
    // safe stop: zero every command immediately and pause if a match is running
    robot.cmd = { fwd: 0, strafe: 0, turn: 0, brake: true };
    robot.vx = robot.vz = robot.w = 0;
    robot.mech = { lift: 0, arm: 0 }; state.mechAuto = null;
    state.padLost = true;
    toast('Controller disconnected — robot stopped safely.', 'bad', 4000);
    sfx.warn();
    if (match.kind !== 'free' && !state.paused) togglePause();
  });
  gamepads.on('armed', () => { state.padLost = false; });

  /* ---------- camera + view ---------- */
  function setCamera(m) {
    if (state.mode === 'path' && state.view !== 'code' && !state.follower && m !== 'top') { toast('Path drawing uses the top-down view. Press Play to watch in 3D.', 'warn'); m = 'top'; }
    rig.setMode(m);
    $('[data-cam]', app).value = m;
  }
  $('[data-cam]', app).onchange = e => { setCamera(e.target.value); e.target.blur(); };

  /* ---------- "More" lists and, on small screens, the options drawer ---------- */
  app.addEventListener('click', e => {
    const b = e.target.closest('.more-pop button');
    if (b && b.dataset.act !== 'record') b.closest('details').open = false;
  });
  document.addEventListener('pointerdown', e => app.querySelectorAll('details.more[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  const panelBtn = $('[data-act="panel"]', app);
  function setPanel(open) {
    stage.classList.toggle('panel-open', open);
    panelBtn.textContent = open ? '✕ Close' : 'Options';
    panelBtn.setAttribute('aria-expanded', String(open));
    if (!open && panel.contains(document.activeElement)) document.activeElement.blur(); // so the keys drive the robot
  }
  panelBtn.onclick = () => setPanel(!stage.classList.contains('panel-open'));
  $('[data-act="shoot"]', app).onclick = e => { e.currentTarget.blur(); action('score'); };
  const onResize = () => { const [w, h] = resize(); rig.resize(w, h); };
  window.addEventListener('resize', onResize);
  new ResizeObserver(onResize).observe(view);

  // a different robot configuration was chosen (here or in another tab)
  window.addEventListener('sim-robot', e => applyRobot(e.detail));
  function applyRobot(cfg) {
    if (state.daily && cfg.id !== state.daily.robot.id) { toast(`Everyone drives ${state.daily.robot.name} in today's challenge. Your robot is back after it.`, 'info', 4000); return; }
    robot.applyConfig(cfg);
    robot.speedScale = state.daily ? 1 : settings.speed;
    layer.layoutHeld();
    layer.rebuildColliders();
    editor.robotSize = Math.max(robot.width, robot.length);
    if (state.mode === 'build') builder.updateSelection();
  }

  window.addEventListener('sim-settings', e => {
    settings = e.detail;
    applySettings(settings);
    robot.speedScale = state.daily ? 1 : settings.speed;
    setSound(settings.sound, settings.volume);
    applyTouch(); onResize();
  });

  /* ---------- toolbar ---------- */
  const fileBase = `gforce19013-${season.id}`;
  app.querySelector('[data-act="shot-top"]').onclick = () => shot('top');
  app.querySelector('[data-act="shot-3d"]').onclick = () => shot('3d');
  async function shot(v) {
    if (v === '3d' && rig.mode === 'top') { toast('Switch to a 3D camera first (Third-person, Follow, Free or Cinematic).', 'warn'); return; }
    try {
      const r = await takeScreenshot({ renderer, scene, camera: rig.camera, rig, seasonTitle: season.title, fileBase, view: v });
      toast(`Saved PNG (${r.width} × ${r.height}).`, 'ok');
    } catch (e) { toast('Screenshot failed: ' + e.message, 'bad'); }
  }
  const recBtn = app.querySelector('[data-act="record"]');
  const showRec = () => { const on = !!state.recorder?.active; for (const b of [recBtn, ...panel.querySelectorAll('[data-rec]')]) { b.textContent = on ? '■ Stop and save video' : '● Record video'; b.classList.toggle('rec', on); } };
  async function saveVideo() {
    const r = state.recorder; if (!r || !r.active) return;
    const keep = r.seconds > 2, end = r.stop(keep); showRec();
    try { const blob = await end; if (keep) toast(`Video saved to your downloads (${(blob.size / 1e6).toFixed(1)} MB).`, 'ok', 4500); } catch (e) { toast('Could not save the video: ' + e.message, 'bad'); }
  }

  /* ---------- "Save a video of every run": starts and stops by itself ---------- */
  let warmDone = false; // a run that starts sooner than this is filmed from the moment the encoder is ready
  let autoVideo = store.get('autoVideo', false) === true, vidRun = '', vidIdle = 0;
  // what is running now ('' for nothing); also the name of the file
  function runName() {
    if (state.mode === 'build' || state.versus === 'replay') return '';
    if (state.view === 'code') return state.codeRun || (state.partnerRun && !state.partnerRun.done) ? 'auto-code' : '';
    if (state.view === 'path') return state.follower && ['running', 'paused'].includes(state.follower.state) ? 'path' : '';
    if (state.challenge) return state.challenge.done ? '' : state.challenge.task ? 'daily-challenge' : 'challenge';
    if (match.kind !== 'match' || !['COUNTDOWN', 'AUTO', 'TRANSITION', 'TELEOP'].includes(match.period)) return '';
    return state.versus === 'online' ? 'online-match' : state.versus ? 'ai-match' : state.practice ? 'practice-match' : 'match';
  }
  function watchVideo(dt) {
    const r = state.recorder, on = !!r?.active; if (on) r.pause(state.paused);
    const now = runName();
    if (now && now !== vidRun && (!autoVideo || warmDone)) { // a new run: a video that is still open belongs to the last one
      if (on && r.auto) saveVideo();
      vidRun = now; vidIdle = 0;
      if (autoVideo && !(on && !r.auto)) try {
        const x = state.recorder = new Recorder({ source: renderer.domElement, shrunk: gfx.shrunk, seasonTitle: season.title, fileBase: `${fileBase}-${now}`, maxWidth: 1280, bits: 4_000_000 });
        x.auto = true; x.start(); showRec();
      } catch (e) { setAutoVideo(false); toast('Could not record: ' + e.message, 'bad', 4500); }
    } else if (now) vidIdle = 0;
    else if (vidRun && (vidIdle += dt) > 1.5) { vidRun = ''; if (on && r.auto) saveVideo(); } // a moment more, to see how it ended
  }
  const warmVideo = () => warmRecorder({ source: renderer.domElement, shrunk: gfx.shrunk, maxWidth: 1280, bits: 4_000_000 }).then(() => { warmDone = true; });
  if (autoVideo) warmVideo();
  function setAutoVideo(on) { autoVideo = on; if (on) warmVideo(); store.set('autoVideo', on); panel.querySelectorAll('[data-vid]').forEach(x => { x.checked = on; }); }
  // the choice in every panel that starts a run, and a Record button where a run has no end
  function addVideoRow() {
    if (panel.querySelector('.vid-row') || state.mode === 'build' || !panel.firstElementChild) return;
    const go = panel.querySelector(':scope > button.big'), free = !go && !['path', 'challenge'].includes(state.view);
    const row = el(free ? '<div class="vid-row"><button type="button" data-rec></button><p class="small">Saved as a WebM file in your downloads, without sound.</p></div>'
      : `<div class="vid-row"><label class="chk"><input type="checkbox" data-vid ${autoVideo ? 'checked' : ''}> <span>Save a video of every run<small>To your downloads when it ends, without sound</small></span></label></div>`);
    if (go) go.before(row); else if (free) panel.append(row); else panel.querySelector('h2').after(row);
    const b = row.querySelector('[data-rec]'), c = row.querySelector('[data-vid]');
    if (b) { b.onclick = () => recBtn.click(); showRec(); }
    if (c) c.onchange = () => { const s = recordingSupport(); if (c.checked && !s.ok) { c.checked = false; return toast(s.why, 'warn', 5000); } setAutoVideo(c.checked); };
  }
  new MutationObserver(addVideoRow).observe(panel, { childList: true });
  window.addEventListener('beforeunload', e => { if (state.recorder?.active && state.recorder.seconds > 2) e.preventDefault(); });

  recBtn.onclick = async () => {
    if (state.recorder && state.recorder.active) return saveVideo();
    const sup = recordingSupport();
    if (!sup.ok) { modal('Video recording not available', el(`<p>${esc(sup.why)}</p>`)); return; }
    if (recBtn.disabled) return;
    try {
      const all = () => [recBtn, ...panel.querySelectorAll('[data-rec]')];
      for (const b of all()) { b.disabled = true; b.textContent = 'Getting ready…'; }
      await warmRecorder({ source: renderer.domElement, shrunk: gfx.shrunk }); // the first time about 3 s, then at once
      for (const b of all()) b.disabled = false;
      if (state.recorder?.active) return showRec(); // a run with its own video started meanwhile
      state.recorder = new Recorder({ source: renderer.domElement, shrunk: gfx.shrunk, seasonTitle: season.title, fileBase });
      state.recorder.start(); showRec();
      toast('Recording… press Stop and save video when you are done.', 'ok');
    } catch (e) { toast('Could not start recording: ' + e.message, 'bad'); }
  };
  app.querySelector('[data-act="labels"]').onclick = () => { state.labels = !state.labels; kit.setLabelsVisible(state.labels); };
  app.querySelector('[data-act="reset"]').onclick = () => resetRobotOnly();
  app.querySelector('[data-act="pause"]').onclick = () => togglePause();

  function openSettingsModal(opts = {}) {
    keyboard.enabled = false;
    const m = openSettings({ keyboard, gamepads, onControls: () => openControls(), ...opts });
    const old = m.root.querySelector('.x').onclick;
    m.root.querySelector('.x').onclick = () => { keyboard.enabled = true; old(); };
    const obs = new MutationObserver(() => { if (!document.body.contains(m.root)) { if (!document.querySelector('.modal-back .settings')) keyboard.enabled = true; obs.disconnect(); } });
    obs.observe(document.body, { childList: true });
  }

  function openInfo() {
    const b = el(`<div class="info">
      <p>Built from the <a href="${season.manual.url}" target="_blank" rel="noopener">${esc(season.manual.label)}</a>. The manual always wins over this simulator.</p>
      <h3>Taken from the official manual</h3><ul>${season.facts.map(f => `<li>${esc(nice(f))}</li>`).join('')}</ul>
      <h3>Approximated in this simulator</h3><ul>${season.approximations.map(f => `<li>${esc(nice(f))}</li>`).join('')}</ul>
      <h3>Not simulated</h3><ul>${season.notSimulated.map(f => `<li>${esc(nice(f))}</li>`).join('')}</ul>
      <h3>Robot</h3><ul><li>${esc(robot.config.name)}: ${robot.width} × ${robot.length} × ${robot.height} in, ${robot.drivetrain}, top speed ${robot.baseSpeed} in/s${robot.mechanisms().length ? ', ' + robot.mechanisms().map(mechName).join(', ') : ''}. A virtual practice robot, not a model of any real G-Force robot. Robot height limits under official structures are not enforced.</li></ul>
      <h3>Field</h3><ul><li>${doc ? `Custom field "${esc(doc.name)}" (${doc.base === 'blank' ? 'blank field — no official structures, pieces or scoring' : 'official field plus your custom objects'}), ${doc.objects.length} custom object${doc.objects.length === 1 ? '' : 's'}.` : 'Official field (read-only). Use Build field to make an editable copy.'}</li>
      <li>Custom objects use the simulator's 2D floor physics: they slide, get pushed and block, but do not tip, stack physically or bounce. Heights are used for reach checks, ramps and driving under raised objects.</li></ul>
      <h3>Season controls</h3><ul>${season.controls.map(f => `<li>${esc(nice(f))}</li>`).join('')}</ul></div>`);
    modal(`${season.name} · field info & sources`, b, { wide: true });
  }

  /* ---------- pause ---------- */
  function togglePause(force) {
    const want = force ?? !state.paused;
    if (want === state.paused) return;
    state.paused = want;
    if (want) {
      robot.cmd = { fwd: 0, strafe: 0, turn: 0, brake: true };
      const status = match.kind === 'match' && match.running ? `${match.period === 'COUNTDOWN' ? 'Starting' : nice(match.period)} · ${match.total} pts` : state.challenge ? state.challenge.def.name : { drive: 'Free drive', path: 'Paths', code: 'Run my code', build: 'Build field', challenges: 'Challenges', match: 'Match' }[state.view] || '';
      const b = el(`<div class="pause-menu">
        <p class="pause-status">${esc(season.name)} · ${esc(status)} · ${esc(robot.config.name.replace(' (default)', ''))}</p>
        <button data-p="resume" class="primary pause-resume">Resume</button>
        <div class="pause-tiles">
          <button data-p="restart"><b>Restart</b><small>${match.kind === 'match' ? 'Start the match again' : state.challenge ? 'Try the challenge again' : 'Reset the field'}</small></button>
          <button data-p="robot"><b>Robot</b><small>Choose or change your robot</small></button>
          <button data-p="controls"><b>Controls</b><small>Keys and controller</small></button>
          <button data-p="settings"><b>Settings</b><small>Graphics, sound, keys</small></button>
        </div>
        <div class="pause-season"><label for="pause-season-sel">Season</label> <select id="pause-season-sel" data-p="season">${SEASONS.map(x => `<option value="${x.id}" ${x.id === season.id ? 'selected' : ''}>${esc(x.name)} · ${esc(x.year)}</option>`).join('')}</select>
          <button data-p="go-season" disabled>Switch</button></div>
        <details class="tuck"><summary>More</summary><div class="pause-more">
          <button data-p="info">Field info &amp; sources</button>
          <button data-p="pad">Controller test</button>
          <button data-p="full">Fullscreen</button>
          <a href="../privacy.html" class="btn">Privacy, terms &amp; credits</a></div></details>
        <a href="../index.html" class="btn">Exit to main menu</a></div>`);
      const m = modal('Paused', b, { onClose: () => { if (state.paused) togglePause(false); } });
      state.pauseModal = m;
      b.querySelector('[data-p="resume"]').onclick = () => m.close();
      b.querySelector('[data-p="restart"]').onclick = () => { m.close(); restart(); };
      b.querySelector('[data-p="settings"]').onclick = () => openSettingsModal();
      b.querySelector('[data-p="info"]').onclick = () => openInfo();
      b.querySelector('[data-p="pad"]').onclick = () => openPadTest(gamepads);
      b.querySelector('[data-p="controls"]').onclick = () => openControls();
      b.querySelector('[data-p="robot"]').onclick = () => openRobotSelect({ shooter: !!season.shooter && !blank });
      b.querySelector('[data-p="full"]').onclick = () => toggleFullscreen();
      // choosing a season and switching are separate steps, so arrow keys / D-pad can browse the list
      const seasonSel = b.querySelector('[data-p="season"]'), goSeason = b.querySelector('[data-p="go-season"]');
      seasonSel.onchange = () => { goSeason.disabled = seasonSel.value === season.id; };
      goSeason.onclick = () => switchSeason(seasonSel.value);
      if (state.follower) state.follower.pause();
    } else {
      gamepads.disarm(); // after a menu, the pad only drives again once every control is released
      if (state.pauseModal) { const m = state.pauseModal; state.pauseModal = null; if (document.body.contains(m.root)) m.close(); }
      if (state.follower && state.follower.state === 'paused' && !state.userPausedPath) state.follower.resume();
    }
  }

  // Open another season in the same mode. Custom fields belong to one season, so the new
  // season opens its official field; the current field is saved first.
  function switchSeason(id) {
    if (id === season.id || !SEASONS.some(x => x.id === id)) return;
    if (doc && state.dirty) saveField();
    store.set('season', id); // the main menu shows the same season
    // take pasted code along, unless the other season already has some
    if (state.view === 'code' && codeText() && !store.get('pathcode:' + id, '')) store.set('pathcode:' + id, codeText());
    location.href = `${id}.html?mode=${encodeURIComponent(state.view)}&alliance=${encodeURIComponent(state.alliance)}`;
  }

  // Controls: change keys, controller buttons and turning here; the Help tab is the cheat sheet
  function openControls() {
    const help = () => {
      const k = settings.keys;
      const caps = a => (k[a] || []).map(c => `<kbd>${esc(keyName(c))}</kbd>`).join('') || '<span class="small">not set</span>';
      const row = (label, ...acts) => `<div class="ctl-row"><span>${label}</span><span>${acts.map(caps).join('<i>/</i>')}</span></div>`;
      const group = (title, rows) => `<section class="ctl-card"><h3>${title}</h3>${rows.join('')}</section>`;
      return el(`<div class="ctl">
      <div class="ctl-grid">
        ${group('Drive', [row('Forward / back', 'forward', 'back'), row('Strafe', 'left', 'right'), row('Turn', 'rotL', 'rotR'), row('Boost (hold)', 'boost'), row('Stop', 'stop')])}
        ${group('Play', [row('Intake', 'intake'), row('Auto intake on / off', 'autoIntake'), row('Score / shoot', 'score'), row('Second score', 'scoreAlt'), row('Interact', 'interact'), ...(rules.openGate ? [row('Open gate', 'gate')] : [])])}
        ${group('Mechanisms', [row('Use / next / previous', 'mechanism', 'nextMech', 'prevMech'), row('Lift up / down', 'liftUp', 'liftDown'), row('Arm up / down', 'armUp', 'armDown'), row('Claw', 'claw'), row('Attachment', 'attachment')])}
        ${group('Simulator', [row('Camera', 'camera'), row('Reset robot', 'reset'), row('Pause menu', 'pause'), row('Emergency stop', 'estop')])}
      </div>
      <div class="ctl-grid two">
        <section class="ctl-card"><h3>Controller (default)</h3><p class="small">Left stick move · right stick turn · RT faster · LT slow / reverse · A interact · B back · X use mechanism · Y camera · LB previous mechanism · RB boost · D-pad moves the selected mechanism · View emergency stop.</p></section>
        <section class="ctl-card"><h3>Touch screen</h3><p class="small">On a laptop or tablet with a touch screen: left joystick moves, right joystick turns. The buttons on the screen intake, score and shoot.</p></section>
      </div>
      <section class="ctl-card"><h3>${esc(season.name)}</h3><ul class="small">${season.controls.map(c => `<li>${esc(nice(c))}</li>`).join('')}</ul></section></div>`);
    };
    openSettingsModal({ section: 'controls', help });
  }

  /* ---------- modes ---------- */
  app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));

  const mate = () => bots.list.find(b => b.coded)?.r; // the partner that runs its own code
  function stopFollower() { state.codeScore = null; if (state.follower) { state.follower.stop(); state.follower = null; } if (state.codeRun) robot.intakeOn = false; state.autoByPath = false; state.codeRun = null; state.pathTime = null; }

  // the Daily challenge gives everyone the same robot; this puts your own back
  function leaveDaily() { if (!state.daily) return; state.daily = null; applyRobot(activeRobot()); }

  // "code" is path mode with the code panel in place of the path editor
  function setMode(name, opts = {}) {
    // a practice match is a match with state.practice on
    if (name === 'practice') { state.practice = true; name = 'match'; } else if (name !== 'match') state.practice = false;
    if (['versus', 'online', 'replay'].includes(name) && !versus) name = 'drive';
    // Quick match, career, tournament, online and replays are matches with other robots that score (versus.js)
    const vs = ['versus', 'online', 'replay'].includes(name) ? name : '';
    if (versus) { if (vs) versus.set(vs, vs === 'versus' ? state.savedMatch : null); else if (state.versus) versus.leave(); }
    state.versus = vs;
    const mode = name === 'code' ? 'path' : vs ? 'match' : name;
    bots.clear(); intakeRun = false; state.partnerRun = null;
    state.view = name;
    stopFollower();
    state.challenge = null;
    if (state.mode === 'build' && mode !== 'build') builder.setActive(false);
    state.mode = mode;
    app.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === name));
    $('.modes .more summary', app).classList.toggle('on', ['path', 'challenge', 'build', 'versus', 'online', 'replay'].includes(name));
    editor.setActive(name === 'path');
    applyTouch();
    fieldSel.hidden = !doc && mode !== 'build';
    challengeGroup.visible = false;
    match.reset('free');
    $('.hud-banner', app).hidden = true;
    if (!(versus && versus.net)) history.replaceState(null, '', `?mode=${state.practice ? 'practice' : name}&alliance=${state.alliance}${doc ? '&field=' + encodeURIComponent(doc.id) : ''}`);
    leaveDaily();
    if (mode === 'drive') { resetField(); renderDrivePanel(); setCamera(settings.camera === 'top' ? 'top' : settings.camera); }
    if (name === 'code' && partnerOn()) { bots.spawn(1, state.alliance, partnerConfig()); placePartner(); }
    if (mode === 'path') { resetField({ preload: false }); setCamera('top'); if (name === 'code') renderCodePanel(); else renderPathPanel(); }
    if (vs) { resetField({ preload: false }); match.reset('ready'); match.period = 'READY'; match.running = false; versus.stage(); versus.render(); setCamera(settings.camera); }
    else if (mode === 'match') { resetField(); match.reset('ready'); match.period = 'READY'; match.running = false; spawnBots(); renderMatchPanel(); setCamera(settings.camera); }
    if (mode === 'challenge') { resetField(); renderChallengePanel(opts.challenge); setCamera(settings.camera); }
    if (mode === 'build') { resetField({ preload: false }); robot.frozen = true; renderBuildPanel(); setCamera('top'); }
    setPanel(!['drive', 'path'].includes(name));
    panel.scrollTop = 0;
  }

  function restart() {
    if (state.versus) { if (versus.net) toast('Restart is off in an online match.', 'warn'); else setMode(state.versus); }
    else if (state.mode === 'match') { setMode('match'); }
    else if (state.challenge && state.challenge.def.id === 'custom') { setMode('challenge'); startScenario(); }
    else if (state.challenge) { const id = state.challenge.def.id; setMode('challenge', { challenge: id }); startChallenge(id); }
    else setMode(state.view);
  }

  function allianceSelect() {
    return `<div class="seg" role="group" aria-label="Alliance">
      <button data-all="red" class="${state.alliance === 'red' ? 'on red' : ''}">Red</button>
      <button data-all="blue" class="${state.alliance === 'blue' ? 'on blue' : ''}">Blue</button></div>
      <label>Start position <select data-start>${startPoses().map((p, i) => `<option value="${i}" ${i === state.startIdx ? 'selected' : ''}>${esc(nice(p.label))}</option>`).join('')}</select></label>`;
  }
  function bindAlliance(root, after) {
    root.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { state.alliance = b.dataset.all; state.startIdx = 0; after(); });
    const sel = root.querySelector('[data-start]'); if (sel) sel.onchange = () => { state.startIdx = +sel.value; after(); };
  }

  function renderDrivePanel() {
    panel.innerHTML = `<h2>Free drive</h2>
      <p class="hint">No clock. Points are for practice only.</p>
      ${season.tip && !blank ? `<p class="tip">${esc(nice(season.tip))}</p>` : ''}
      ${allianceSelect()}
      <div class="row"><button data-x="refield">Reset field</button></div>
      <div class="row"><button data-x="ctl">Keyboard and controller</button></div>
      ${doc ? `<p class="small">Custom field: <b>${esc(doc.name)}</b> · ${doc.objects.length} object${doc.objects.length === 1 ? '' : 's'}. Edit it in <b>Build field</b>.</p>` : ''}`;
    bindAlliance(panel, () => { resetField(); renderDrivePanel(); });
    panel.querySelector('[data-x="ctl"]').onclick = () => openControls();
    panel.querySelector('[data-x="refield"]').onclick = () => { resetField(); match.reset('free'); toast('Field reset.'); setPanel(false); };
  }

  /* ---------- path mode ---------- */
  const editor = new PathEditor({ scene, rig, dom: renderer.domElement, world, robotSize: robot.size, onChange: () => { persistPath(); renderPathDetails(); } });
  let paths = loadPaths(season.id);
  let current = null;

  function persistPath() {
    if (!current) return;
    const i = paths.findIndex(p => p.id === current.id);
    if (i >= 0) paths[i] = current; else paths.push(current);
    if (!savePaths(season.id, paths)) toast('Could not save to LocalStorage (it may be full or blocked).', 'bad');
  }

  function renderPathPanel() {
    if (!current) {
      current = paths[0] ? JSON.parse(JSON.stringify(paths[0])) : null;
      if (!current) { const s = startPose(); current = newPath(season.id, 'Path 1', s); persistPath(); }
    }
    editor.setPath(current);
    panel.innerHTML = `<h2>Draw a path</h2>
      <p class="hint"><b>Click</b> or tap the field to add a point. <b>Drag</b> to move it.</p>
      <select data-pp="list" aria-label="Saved paths"></select>
      <div class="row wrap"><button data-pp="play" class="primary">▶ Play</button><button data-pp="pause">❚❚ Pause</button><button data-pp="stop">■ Stop</button><button data-pp="restart">↻ Restart</button></div>
      <div class="progress"><div></div></div><div class="play-status small"></div>
      <div class="row wrap">
        <button data-pp="undo">↶ Undo</button><button data-pp="redo">↷ Redo</button>
        <button data-pp="rotl">⟲ 15°</button><button data-pp="rotr">⟳ 15°</button>
        <button data-pp="delwp">Delete point</button>
      </div>
      <div class="path-details"></div>
      <details class="tuck"><summary>Saved paths</summary><div class="row wrap">
        <button data-pp="new">New</button><button data-pp="rename">Rename</button><button data-pp="dup">Duplicate</button><button data-pp="del" class="ghost">Delete</button></div></details>
      <details class="tuck"><summary>Start, shape and speed</summary>
        ${allianceSelect()}
        <button data-pp="snap">Move the start to this position</button>
        <label class="chk"><input type="checkbox" data-pp="curved"> Curved path</label>
        <button data-pp="clearh">Free heading</button>
        ${speedControls()}</details>
      <details class="tuck"><summary>Mouse and keyboard help</summary><p class="small">Alt+click adds a point after the selected one. Right-click or Delete removes it. Drag the lime knob (or [ ]) to set the heading. Ctrl+Z / Ctrl+Y undo and redo.</p></details>
      <p class="small">Have Pedro Pathing or Road Runner code? <button class="sm" data-x="code">Run code</button></p>`;
    panel.querySelector('[data-x="code"]').onclick = () => setMode('code');
    const list = panel.querySelector('[data-pp="list"]');
    const fillList = () => { list.innerHTML = paths.map(p => `<option value="${p.id}" ${current && p.id === current.id ? 'selected' : ''}>${esc(p.name)}</option>`).join(''); };
    fillList();
    list.onchange = () => { stopFollower(); current = JSON.parse(JSON.stringify(paths.find(p => p.id === list.value))); editor.setPath(current); renderPathDetails(); setCamera('top'); };
    const q = s => panel.querySelector(`[data-pp="${s}"]`);
    q('new').onclick = () => { const name = prompt('Name for the new path:', `Path ${paths.length + 1}`); if (!name) return; current = newPath(season.id, name.slice(0, 40), startPose()); persistPath(); fillList(); editor.setPath(current); renderPathDetails(); };
    q('rename').onclick = () => { const name = prompt('Rename path:', current.name); if (!name) return; current.name = name.slice(0, 40); persistPath(); fillList(); };
    q('dup').onclick = () => { const c = JSON.parse(JSON.stringify(current)); c.id = newPath(season.id, '').id; c.name = (current.name + ' copy').slice(0, 40); current = c; persistPath(); fillList(); editor.setPath(current); toast('Path duplicated.'); };
    q('del').onclick = () => {
      if (!confirm(`Delete the path "${current.name}"? This cannot be undone.`)) return;
      paths = paths.filter(p => p.id !== current.id); savePaths(season.id, paths);
      current = paths[0] ? JSON.parse(JSON.stringify(paths[0])) : newPath(season.id, 'Path 1', startPose());
      if (!paths.length) persistPath();
      fillList(); editor.setPath(current); renderPathDetails();
    };
    q('undo').onclick = () => editor.undo(); q('redo').onclick = () => editor.redo();
    q('rotl').onclick = () => editor.rotateSelected(15); q('rotr').onclick = () => editor.rotateSelected(-15);
    q('delwp').onclick = () => editor.deleteSelected(); q('clearh').onclick = () => editor.clearHeading();
    q('curved').checked = current.curved;
    q('curved').onchange = () => { editor.snapshot(); current.curved = q('curved').checked; editor.changed(); };
    q('snap').onclick = () => {
      const s = startPose(); editor.snapshot();
      if (!current.waypoints.length) current.waypoints.push({ x: s.x, z: s.z, h: s.h });
      else Object.assign(current.waypoints[0], { x: s.x, z: s.z, h: s.h });
      editor.changed();
    };
    bindAlliance(panel, () => { resetField({ preload: false }); renderPathPanel(); });
    bindPlay();
    q('play').onclick = q('restart').onclick = () => playPath(+q('speed').value);
    renderPathDetails();
  }

  // speed and play buttons, shared by Draw a path and Run code
  function speedControls() {
    return `<label>Robot speed <input type="range" min="0.2" max="1" step="0.05" value="0.7" data-pp="speed"><output>70%</output></label>
      <label>Playback rate <select data-pp="rate"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>`;
  }
  function bindPlay() {
    const q = s => panel.querySelector(`[data-pp="${s}"]`);
    const speed = q('speed');
    speed.oninput = () => { speed.nextElementSibling.textContent = Math.round(speed.value * 100) + '%'; state.codeSpeed = +speed.value; if (state.follower) state.follower.speed = +speed.value; if (state.codeRun) state.codeRun.speed = +speed.value; };
    speed.value = state.codeSpeed || 0.7; speed.nextElementSibling.textContent = Math.round(speed.value * 100) + '%';
    q('rate').value = String(state.timeScale);
    q('rate').onchange = () => { state.timeScale = +q('rate').value; };
    q('pause').onclick = () => {
      const f = state.follower, run = state.codeRun;
      if (!f && run) { run.paused = !run.paused; q('pause').textContent = run.paused ? '▶ Resume' : '❚❚ Pause'; return; } // paused during a wait
      if (!f) return;
      if (f.state === 'running') { f.pause(); state.userPausedPath = true; q('pause').textContent = '▶ Resume'; }
      else if (f.state === 'paused') { f.resume(); state.userPausedPath = false; q('pause').textContent = '❚❚ Pause'; }
    };
    q('stop').onclick = () => { state.codeScore = null; if (state.partnerRun) { state.partnerRun.stop(); state.partnerRun = null; } if (state.follower || state.codeRun) { if (state.follower) state.follower.stop(); state.codeRun = null; toast('Path stopped.'); } };
  }

  function renderPathDetails() {
    const box = panel.querySelector('.path-details');
    if (!box || !current) return;
    const W = current.waypoints;
    const issues = editor.issues || [];
    box.innerHTML = `<p class="small">${W.length} waypoint${W.length === 1 ? '' : 's'} · length ${editor.length().toFixed(0)} in (${(editor.length() * 0.0254).toFixed(2)} m)</p>
      ${issues.length ? `<div class="warnbox">⚠ The robot footprint would hit: ${[...new Set(issues.map(i => esc(i.what)))].join(', ')} (red parts of the path).</div>` : W.length > 1 ? '<div class="okbox">✓ No collisions predicted along this path.</div>' : ''}
      <ol class="wps">${W.map((w, i) => `<li class="${i === editor.sel ? 'sel' : ''}" data-i="${i}">${i === 0 ? 'Start' : i === W.length - 1 ? 'End' : 'Point ' + i}: x ${w.x.toFixed(1)}, z ${w.z.toFixed(1)}${w.h != null ? `, ${Math.round(w.h * 180 / Math.PI)}°` : ''}</li>`).join('')}</ol>`;
    box.querySelectorAll('.wps li').forEach(li => li.onclick = () => { editor.sel = +li.dataset.i; editor.redraw(); renderPathDetails(); });
  }

  /* ---------- path code (Pedro Pathing / Road Runner) ---------- */
  const codeGroup = new THREE.Group(); scene.add(codeGroup);
  let codeParsed = null, codeKey = null;
  const codeText = () => store.get('pathcode:' + season.id, '') || '';
  function loadCode(text = codeText(), rot = +(store.get('rrrot:' + season.id, 0) || 0)) {
    const key = rot + '|' + text;
    if (codeParsed && codeKey === key) return codeParsed; // keep the ticked chains
    codeKey = key;
    if (!text.trim()) return codeParsed = null;
    const r = codeParsed = parsePedro(text, { rrRot: rot });
    r.chains.forEach(c => {
      if (c.error) return;
      c.run = chainRunSteps(c);
      // one continuous line for drawing; length counts movement only
      c.samples = c.run.filter(st => st.samples).flatMap(st => st.samples);
      c.len = c.run.reduce((a, st) => a + (st.samples ? st.samples[st.samples.length - 1].d : 0), 0);
      c.waits = c.run.filter(st => st.wait).reduce((a, st) => a + st.wait, 0);
    });
    r.first = r.chains.find(c => c.used && c.run);
    return r;
  }
  const runnable = () => { const r = loadCode(); return r ? r.chains.filter(c => c.used && c.run && c.run.length) : []; };
  // the AUTO choice in Match and the 30-second challenge: drive, a saved path, or path code
  const autoChoice = () => state.autoChoice ?? (runnable().length ? 'code' : '');
  function autoPicker() {
    const v = autoChoice();
    return `<select data-auto aria-label="What runs in auto">
        <option value="">Drive it myself (practice)</option>
        <option value="code" ${v === 'code' ? 'selected' : ''}>Run my code</option>
        ${paths.map(p => `<option value="${p.id}" ${v === p.id ? 'selected' : ''}>Run saved path: ${esc(p.name)}</option>`).join('')}
      </select>
      <div class="auto-code" ${v === 'code' ? '' : 'hidden'}><p class="small" data-ac="msg"></p><button data-ac="edit"></button></div>`;
  }
  function bindAutoPicker() {
    const sel = panel.querySelector('[data-auto]'), box = panel.querySelector('.auto-code'); if (!sel) return;
    const n = runnable().length;
    box.querySelector('[data-ac="msg"]').textContent = n ? `✓ ${n} path${n === 1 ? '' : 's'} ready. It follows paths only, not intake or shooter commands.` : 'Pedro Pathing or Road Runner. No code added yet.';
    const edit = box.querySelector('[data-ac="edit"]');
    edit.textContent = n ? 'Change my code' : '+ Add my code';
    edit.onclick = () => setMode('code');
    sel.onchange = () => { state.autoChoice = sel.value; box.hidden = sel.value !== 'code'; };
  }
  function autoReady(choice) {
    if (choice !== 'code' || runnable().length) return true;
    toast('Add your auto code first.', 'warn'); setMode('code'); return false;
  }
  function renderCodePanel() {
    panel.innerHTML = `<h2>Run my code</h2>
      <p class="hint">Works with Pedro Pathing, Road Runner and Pedro Visualizer .pp files.</p>
      <label class="line">Season <select data-x="season">${SEASONS.map(x => `<option value="${x.id}" ${x.id === season.id ? 'selected' : ''}>${esc(x.name)} · ${esc(x.year)}</option>`).join('')}</select></label>
      <section class="pcard rc"><h3>Your robot</h3>
      <label>Your auto code <textarea data-pc="code" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" class="code-in" placeholder="Paste your auto .java code here.\nIf your paths or poses are in another file, add that too."></textarea></label>
      <div class="row wrap"><button data-pc="files">+ Add files (.java, .pp)</button><button data-pc="clear" class="ghost">Clear</button></div>
      <input type="file" data-pc="file" accept=".java,.kt,.txt,.pp,.json" multiple hidden>
      <div class="pc-result"></div></section>
      ${partnerCard()}
      <button data-pc="run" class="primary big" hidden>▶ Run code</button>
      <div class="pc-run" hidden>
        <div class="row wrap"><button data-pp="pause">❚❚ Pause</button><button data-pp="stop">■ Stop</button><button data-x="auto">Run in a 30 s auto</button></div>
        <div class="progress"><div></div></div><div class="play-status small"></div>
        <details class="tuck"><summary>Speed</summary>${speedControls()}</details>
      </div>
      <p class="small">The robot drives your paths and waits, shoots where a path says <b>Shoot</b> and runs the intake where it says <b>Intake</b>. Other commands (lifts, servos, sensors) are not run.</p>
      <details class="tuck"><summary>Easy commands</summary>
        <p class="small">Write a comment <b>after</b> the path it belongs to (after its <code>follow(...)</code> line, or after the path in your paths file):</p>
        <pre class="code-help">// intake on
// intake off
// shoot
// shooting on      (shoot after every path)
// shooting off
// wait 1.5         (seconds, or: wait 500 ms)
// intake on, shoot (two at once)</pre>
        <p class="small">You can also type a command on a line by itself, without <code>//</code>. A command before the first path runs at the start. When you use these, they replace the commands the simulator would guess.</p></details>
      <details class="tuck"><summary>What can it read?</summary>
        <p class="small"><b>Pedro Pathing:</b> <code>Pose</code>s, <code>pathBuilder()</code> chains, <code>new Path(...)</code>, heading interpolation, and the order of your <code>followPath</code> / <code>FollowPathAction</code> calls.</p>
        <p class="small"><b>Pedro Pathing 3:</b> <code>PoseFactory</code>, <code>Paths.line / curve / path</code>, <code>constant</code>, <code>linear</code>, <code>tangent</code>, <code>Interpolator.piecewise()</code>, and the order of your <code>follow(...)</code> calls.</p>
        <p class="small"><b>Pedro Visualizer:</b> saved <code>.pp</code> files, with their waits.</p>
        <p class="small"><b>Road Runner:</b> <code>actionBuilder(...)</code> (1.0) and <code>trajectorySequenceBuilder(...)</code> (0.5) with <code>strafeTo</code>, <code>lineToX/Y</code>, <code>splineTo…</code>, <code>turn</code>, <code>waitSeconds</code> and similar.</p>
        <p class="small">Your code is read as text in this browser. It is not uploaded.</p></details>`;
    panel.querySelector('[data-x="season"]').onchange = e => switchSeason(e.target.value);
    panel.querySelector('[data-x="auto"]').onclick = () => { if (!runnable().length) return toast('Tick at least one path.', 'warn'); state.autoChoice = 'code'; setMode('match'); };
    bindPlay();
    bindPathCode();
    bindPartner();
  }
  function bindPathCode() {
    const q = s => panel.querySelector(`[data-pc="${s}"]`);
    const ta = q('code'), out = panel.querySelector('.pc-result'), file = q('file');
    ta.value = store.get('pathcode:' + season.id, '') || '';
    let saveT = 0;
    ta.oninput = () => { clearTimeout(saveT); store.set('pathcode:' + season.id, ta.value); saveT = setTimeout(read, 500); };
    q('files').onclick = () => file.click();
    file.onchange = async () => {
      const texts = await Promise.all([...file.files].map(f => f.text().then(t => `// ===== ${f.name} =====\n${t}`)));
      // a .pp file is a whole auto by itself: it replaces what was there
      const pp = texts.find(t => visualizerFile(t));
      if (pp) { ta.value = pp; if (texts.length > 1) toast('A .pp file runs on its own, so only that file was loaded.', 'info', 3500); }
      else ta.value = (ta.value.trim() && !visualizerFile(ta.value) ? ta.value + '\n\n' : '') + texts.join('\n\n');
      file.value = ''; ta.oninput(); clearTimeout(saveT); read();
    };
    q('clear').onclick = () => { ta.value = ''; store.set('pathcode:' + season.id, ''); codeParsed = null; codeKey = null; clearTimeout(saveT); stopFollower(); read(); };
    q('run').onclick = () => runCode(+panel.querySelector('[data-pp="speed"]').value);
    const rot = () => +(store.get('rrrot:' + season.id, 0) || 0);
    const deg = r => Math.round(r * 180 / Math.PI);
    function read() {
      if (!panel.contains(ta)) return; // another mode was opened meanwhile
      const r = loadCode(ta.value, rot()), runBox = panel.querySelector('.pc-run');
      const ok = r ? r.chains.filter(c => !c.error && c.run && c.run.length) : [], bad = r ? r.chains.filter(c => c.error) : [];
      runBox.hidden = q('run').hidden = !ok.length;
      drawCode();
      if (!r) { out.innerHTML = ''; return; }
      const lib = { pedro: 'Pedro Pathing', rr: 'Road Runner', mixed: 'Pedro Pathing + Road Runner', viz: 'Pedro Visualizer file' }[r.kind];
      const pl = n => `${n} path${n === 1 ? '' : 's'}`;
      out.innerHTML = `
        ${ok.length ? `<div class="okbox"><b>✓ ${lib} found</b><br>${pl(ok.length)} ready.${(() => { const m = ok.map(chainCmd), s = m.filter(x => x.shoot).length + (codeOpt('pre', !!r.preShoot) ? 1 : 0), n = m.filter(x => x.intake).length; return s || n ? ` ${[s && `${s} shot${s === 1 ? '' : 's'}`, n && `intake on ${pl(n)}`].filter(Boolean).join(', ')}.` : ''; })()}</div>` : ''}
        ${r.vizRobot ? (() => { const v = r.vizRobot, c = robot.config, f = x => Math.round(x * 100) / 100;
          const same = (!v.length || f(c.length) === f(v.length)) && (!v.width || f(c.width) === f(v.width)) && (!v.forward || f(c.maxSpeed) === f(v.forward)) && (!v.turn || Math.round(c.turnSpeed) === Math.round(v.turn * 180 / Math.PI));
          return `<div class="${same ? 'okbox' : 'warnbox'}"><b>Robot in this .pp file</b><br>${[v.length && v.width ? `${v.length} × ${v.width} in` : '', v.forward ? `forward ${v.forward} in/s` : '', v.strafe ? `strafe ${v.strafe} in/s` : '', v.turn ? `turn ${Math.round(v.turn * 180 / Math.PI)}°/s` : ''].filter(Boolean).join(' · ')}
            ${same ? '<br>✓ The simulator robot uses these.' : '<br><button type="button" class="primary" data-pc="vizbot">Use this robot and speed</button>'}</div>`; })() : ''}
        ${!r.chains.length && r.needs && r.needs.length ? `<div class="warnbox"><b>One more file needed.</b><br>The paths are in ${r.needs.map(n => `<code>${esc(n)}.java</code>`).join(', ')}. Add that file too.</div>` : !r.chains.length ? '<div class="warnbox"><b>Can’t find any paths in this code.</b><br>Paste the whole auto file. Pedro Pathing needs <code>Paths.line(...)</code>, <code>pathBuilder()</code> or <code>new Path(...)</code>. Road Runner needs <code>actionBuilder(...)</code> or <code>trajectorySequenceBuilder(...)</code>.</div>' : ''}
        ${bad.length ? `<div class="warnbox"><b>${lib}: can’t read ${pl(bad.length)}.</b><br>If it names a pose, add the file that pose is in.<ul>${bad.map(c => `<li><b>${esc(c.name)}</b> (line ${c.line}): ${esc(c.error)}</li>`).join('')}</ul></div>` : ''}
        ${ok.length ? `<details class="tuck" open><summary>Paths and commands</summary>
          <p class="small">Order: ${r.orderFrom === 'followPath' ? 'as your code follows them' : r.orderFrom === 'viz' ? 'as in the Visualizer file' : 'as they are written in the code'}. ${r.cmdFrom === 'comments' ? 'Shoot and intake are read from your <code>//</code> command comments.' : r.cmdFrom === 'code' ? 'Shoot and intake are read from the commands in your code.' : 'Shoot and intake are guessed from each path’s name.'} You can change them here.</p>
          <label class="chk"><input type="checkbox" data-pc="pre" ${codeOpt('pre', !!r.preShoot) ? 'checked' : ''}> Shoot the preload at the start</label>
          ${rules.aimPoint ? `<label class="chk"><input type="checkbox" data-pc="turret" ${codeOpt('turret', !!r.turret || !!robot.config.turret || settings.autoAim) ? 'checked' : ''}> Turret aims for me${r.turret ? ' <span class="small">(your code has a turret)</span>' : ''}</label>` : ''}
          <ol class="pc-chains">${r.chains.map((c, i) => c.error ? '' : pathRow(c, i, cmdValue(chainCmd(c)))).join('')}</ol>
          ${r.start ? `<p class="small">Start: x ${r.start.x.toFixed(1)}, y ${r.start.y.toFixed(1)}, ${deg(r.start.h)}° (Pedro 0–144 coordinates${/rr|mixed/.test(r.kind) ? '; Road Runner (0, 0) is the field centre' : ''}).</p>` : ''}</details>` : ''}
        ${ok.length ? `<details class="tuck"><summary>Robot size and outline</summary><div class="grid3 pc-size"><label>Robot length <small>(in)</small><input type="number" data-pc="len" min="8" max="30" step="0.5" value="${robot.config.length}"></label><label>Robot width <small>(in)</small><input type="number" data-pc="wid" min="8" max="30" step="0.5" value="${robot.config.width}"></label><label class="chk"><input type="checkbox" data-pc="outline" ${codeOpt('outline', true) ? 'checked' : ''}> Outline</label></div>
          <p class="small">Same as the robot size in the Pedro Visualizer: front to back and side to side, in inches (1 Pedro unit = 1 in). It is saved to your robot in Robot setup.</p></details>` : ''}
        ${ok.length && /rr|mixed/.test(r.kind) ? `<details class="tuck"><summary>Path facing the wrong way?</summary><label>Road Runner axes <select data-pc="rrrot">
          <option value="0">x → red side, y → goal wall (assumed)</option><option value="90">turned 90° left</option><option value="180">turned 180°</option><option value="270">turned 90° right</option></select></label></details>` : ''}
        ${r.warnings.length || r.skipped.length ? `<details class="tuck"><summary>Notes (${r.warnings.length + (r.skipped.length ? 1 : 0)})</summary>${r.warnings.map(w => `<p class="small">⚠ ${esc(w)}</p>`).join('')}
          ${r.skipped.length ? `<p class="small">Skipped: ${r.skipped.map(x => `<code>${esc(x)}</code>`).join(', ')}</p>` : ''}</details>` : ''}`;
      out.querySelectorAll('[data-ci]').forEach(cb => cb.onchange = () => { r.chains[+cb.dataset.ci].used = cb.checked; drawCode(); });
      out.querySelectorAll('[data-cmd]').forEach(s => s.onchange = () => {
        const c = r.chains[+s.dataset.cmd], picks = cmdPicks(), k = cmdKey(c);
        if (s.value === cmdValue(c.cmd || {})) delete picks[k]; else picks[k] = s.value;
        store.set('pccmd:' + season.id, picks);
      });
      const vb = q('vizbot');
      if (vb) vb.onclick = () => {
        useVizRobot(r.vizRobot);
        state.codeSpeed = 1; const sp = panel.querySelector('[data-pp="speed"]'); if (sp) { sp.value = 1; sp.dispatchEvent(new Event('input')); }
        read(); toast('Using the Visualizer robot: its size and top speed, Robot speed 100%.', 'ok', 2500);
      };
      const len = q('len'), wid = q('wid');
      if (len && wid) len.onchange = wid.onchange = () => {
        const L = +len.value, W = +wid.value;
        if (!(L >= 8 && L <= 30 && W >= 8 && W <= 30)) { toast('Use 8 to 30 inches for the length and the width.', 'warn'); len.value = robot.config.length; wid.value = robot.config.width; return; }
        setRobotSize(L, W); drawCode(); toast(`Robot is now ${L} × ${W} in.`, 'ok', 1500);
      };
      for (const k of ['pre', 'turret', 'outline']) { const cb = q(k); if (cb) cb.onchange = () => { setCodeOpt(k, cb.checked); if (k === 'outline') drawCode(); }; }
      const rr = q('rrrot');
      if (rr) { rr.value = String(rot()); rr.onchange = () => { store.set('rrrot:' + season.id, +rr.value); read(); }; }
      if (ok.length && !state.codeRun) {
        if (r.start) { const p = toSim(r.start.x, r.start.y); robot.setPose(p.x, p.z, headingToSim(r.start.h)); }
        setCamera('top');
      }
    }
    if (ta.value.trim()) read();
  }
  // draw the code paths on the field (lime = will run, grey = unticked)
  function drawCode() {
    codeGroup.clear();
    if (!codeParsed) return;
    for (const c of codeParsed.chains) {
      if (!c.samples) continue;
      const g = new THREE.BufferGeometry().setFromPoints(c.samples.map(p => new THREE.Vector3(p.x, 0.7, p.z)));
      codeGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: c.used ? 0xc8ff00 : 0x666666 })));
      const e = c.samples[c.samples.length - 1];
      const dot = new THREE.Mesh(new THREE.CircleGeometry(1.2, 16), new THREE.MeshBasicMaterial({ color: c.used ? 0xc8ff00 : 0x666666 }));
      dot.rotation.x = -Math.PI / 2; dot.position.set(e.x, 0.75, e.z); codeGroup.add(dot);
      if (c.used && codeOpt('outline', true)) drawOutlines(c.samples);
    }
    if (codeParsed.chains[0] && codeParsed.chains[0].samples && codeOpt('outline', true)) { const s = codeParsed.chains[0].samples[0]; codeGroup.add(outline(s, 0xffffff, 0.9)); }
  }
  // the robot's real footprint (length x width from Robot setup) along the path, like the Pedro Visualizer
  const outlineMat = {};
  function outline(p, color, opacity) {
    const W = robot.config.width / 2, L = robot.config.length / 2, s = Math.sin(p.h || 0), c = Math.cos(p.h || 0);
    // forward is (-sin h, -cos h), right is (cos h, -sin h)
    const pt = (f, rt) => new THREE.Vector3(p.x - s * f + c * rt, 0.8, p.z - c * f - s * rt);
    const g = new THREE.BufferGeometry().setFromPoints([pt(L, -W), pt(L, W), pt(-L, W), pt(-L, -W), pt(L, -W), pt(L + 3, 0), pt(L, W)]);
    const k = color + ':' + opacity;
    outlineMat[k] = outlineMat[k] || new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    return new THREE.Line(g, outlineMat[k]);
  }
  function drawOutlines(S) {
    const step = Math.max(robot.config.length, 10);
    let next = 0;
    for (const p of S) if (p.d >= next) { codeGroup.add(outline(p, 0xc8ff00, 0.35)); next = p.d + step; }
    codeGroup.add(outline(S[S.length - 1], 0xc8ff00, 0.95));
  }
  // shoot / intake per path: what you picked, else what the code or the path's name says
  const CMDS = [['none', 'Just drive'], ['intake', 'Intake on'], ['shoot', 'Shoot at end'], ['both', 'Intake + shoot']];
  // one path in the list: on or off, its name and length, and what it does. who: '' for your robot, 'p' for the partner
  const pathRow = (c, i, val, who = '') => `<li><label class="chk"><input type="checkbox" data-${who}ci="${i}" ${c.used ? 'checked' : ''}> <b>${esc(c.name)}</b> <span class="small">${c.len.toFixed(0)} in${c.waits ? ` · waits ${+c.waits.toFixed(2)} s` : ''}${c.cmd && c.cmd.wait ? ` · then waits ${+c.cmd.wait.toFixed(2)} s` : ''}</span></label>
            <select data-${who}cmd="${i}" class="cmd-sel" aria-label="What ${who ? 'the partner does in ' + esc(c.name) : esc(c.name) + ' does'}">${CMDS.map(([v, t]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${t}</option>`).join('')}</select></li>`;
  const cmdKey = c => c.name + '#' + codeParsed.chains.filter(x => x.name === c.name).indexOf(c);
  const cmdPicks = () => store.get('pccmd:' + season.id, {}) || {};
  function chainCmd(c) {
    const v = cmdPicks()[cmdKey(c)];
    if (v) return { ...(c.cmd || {}), intake: v === 'intake' || v === 'both', shoot: v === 'shoot' || v === 'both', from: 'you' };
    return c.cmd || { intake: false, shoot: false };
  }
  const cmdValue = m => m.intake && m.shoot ? 'both' : m.intake ? 'intake' : m.shoot ? 'shoot' : 'none';
  const codeOpt = (k, d) => { const v = store.get('pcopt:' + season.id, {}) || {}; return v[k] ?? d; };
  const setCodeOpt = (k, x) => store.set('pcopt:' + season.id, { ...(store.get('pcopt:' + season.id, {}) || {}), [k]: x });
  // put the robot at the code's start and begin; used by Draw a path and by AUTO
  function startCode(list, speed) {
    const steps = [];
    if (list[0] === codeParsed.first && codeOpt('pre', !!codeParsed.preShoot)) steps.push({ shoot: true, chain: list[0], pre: true });
    if (list[0] === codeParsed.first && codeParsed.preWait) steps.push({ wait: codeParsed.preWait, chain: list[0] });
    for (const c of list) {
      const cmd = chainCmd(c), lastMove = c.run.map(s => !!s.samples).lastIndexOf(true);
      c.run.forEach((st, k) => {
        steps.push({ ...st, chain: c, first: k === 0, intake: cmd.intake });
        if (k === lastMove && cmd.shoot) steps.push({ shoot: true, chain: c, intake: cmd.intake });
        if (k === lastMove && cmd.wait) steps.push({ wait: cmd.wait, chain: c, intake: cmd.intake });
      });
    }
    const f = list[0].samples[0], held = robot.held.slice();
    if (f && list[0] !== codeParsed.first) robot.setPose(f.x, f.z, f.h);
    else { const st = codeParsed.start, p = toSim(st.x, st.y); robot.setPose(p.x, p.z, headingToSim(st.h)); }
    robot.held = held; robot.startAt = { x: robot.x, z: robot.z };
    state.codeRun = { list, steps, i: -1, speed, clock: 0, collisions: 0, wait: 0, paused: false, turret: codeOpt('turret', !!codeParsed.turret || !!robot.config.turret || settings.autoAim), shotsFired: 0 };
    nextCodeChain();
  }
  function runCode(speed) {
    const list = runnable();
    if (!list.length) return toast('Tick at least one path.', 'warn');
    stopFollower(); state.partnerRun = null; syncPartner(); // code pasted a moment ago counts too
    resetField({ preload: false });
    match.reset('free'); // every run starts at 0 points
    startCode(list, speed); bump('codeRuns');
    state.codeScore = match.code = { t: 0, late: false, rest: 0 };
    if (rules.preload) rules.preload(robot);
    startPartner(speed);
    state.userPausedPath = false;
    setPanel(false);
    editor.active = false;
    if (rig.mode === 'top') setCamera(settings.camera === 'top' ? 'third' : settings.camera);
    const pb = panel.querySelector('[data-pp="pause"]'); if (pb) pb.textContent = '❚❚ Pause';
  }
  // Run my code is scored like a real auto: leave and park when both robots are done, or at 30 s; nothing after that counts
  const codeDone = (text, ...x) => { if (state.codeScore) state.codeScore.note = text; else toast(text, ...x); }; // shown with the score
  const atRest = () => !pieces.flying.length && !(rules.moving && rules.moving());
  function scoreCodeRun(dt) {
    const c = state.codeScore; if (!c || (state.codeRun && state.codeRun.paused) || state.follower?.state === 'paused') return;
    const over = !state.codeRun && !(state.partnerRun && !state.partnerRun.done);
    if (!over) c.t += dt; else c.rest += dt;
    if (!c.late && (c.t >= season.timing.auto || (over && (atRest() || c.rest > 3)))) { rules.periodEnd('AUTO', robot, mate()); c.late = true; }
    if (!over || !c.late || (!atRest() && c.rest < 3)) return;
    state.codeScore = null;
    const long = c.t > season.timing.auto + 0.05, rp = rules.rankingPoints ? rules.rankingPoints() : [];
    modal('Auto finished', el(`<div class="results"><div class="big-score">${match.total}<small>auto points · ${state.alliance} alliance (${mate() ? 'your robot and your partner' : 'one robot'}) · ${c.t.toFixed(1)} s</small></div>
      ${long ? `<p class="hint">Your code took ${c.t.toFixed(1)} s. An auto is ${season.timing.auto} s, so nothing after that is counted.</p>` : ''}
      ${breakdownHTML()}${rpHTML(rp)}<p class="small">${esc(c.note || '')} This is a practice estimate, with no fouls.</p></div>`), { wide: true });
  }
  // start the next step of a code run: a path to follow, or a wait (Road Runner waitSeconds)
  function nextCodeChain() {
    const run = state.codeRun;
    if (state.follower) { run.collisions += state.follower.collisions; const e = state.follower.samples[state.follower.samples.length - 1]; run.hold = { x: e.x, z: e.z, h: e.h }; }
    else if (!run.hold) run.hold = { x: robot.x, z: robot.z, h: robot.h };
    run.i++;
    const st = run.steps[run.i];
    if (st.first) toast(`Following ${st.chain.name} (${run.list.indexOf(st.chain) + 1}/${run.list.length})`, 'info', 1200);
    run.intake = !!st.intake && robot.has('intake');
    robot.intakeOn = run.intake;
    if (st.intake && !robot.has('intake') && !run.warnedIntake) { run.warnedIntake = true; toast('This robot has no intake, so the intake commands are skipped. Turn one on in Robot setup.', 'warn', 3000); }
    if (st.shoot) {
      // shoots everything it holds, one every 0.4 s (counted when the first shot goes, after any preload)
      state.follower = null;
      run.shots = 8; run.shotT = 0.15; run.shotChain = st.chain; run.shotPre = !!st.pre; run.shotFirst = true;
      run.wait = 8;
      return;
    }
    if (st.wait != null) { state.follower = null; run.wait = st.wait; return; }
    state.follower = new PathFollower(robot, st.samples, { speed: run.speed });
    state.follower.onCollision = what => { toast(`Collision warning: robot hit ${what}.`, 'bad', 1800); sfx.bump(); };
  }

  // shoot / intake while code runs (called every frame)
  function runCodeCommands(dt) {
    const run = state.codeRun;
    if (!run || run.paused || (state.follower && state.follower.state === 'paused')) return;
    if (run.intake && rules.intake && robot.held.length < 6) {
      robot.intakeOn = true;
      run.intakeT = (run.intakeT || 0) - dt;
      if (run.intakeT <= 0) { run.intakeT = 0.15; const n = robot.held.length; rules.intake(robot); if (robot.held.length > n) sfx.pick(); }
    }
    if (run.shots > 0 && !state.follower) {
      run.shotT -= dt;
      if (run.shotT <= 0) { run.shotT = 0.4; codeShot(run); }
    }
  }
  // With a turret the launcher turns to the goal: aim and shoot as if the robot faced it.
  const hasTurret = () => (!!robot.config.turret || settings.autoAim || !!state.daily) && !!rules.aimPoint && robot.has('outtake');
  function turretDo(fn, force) {
    if (!(force ?? hasTurret())) return fn();
    const h = robot.h; robot.bodyH = h; robot.h = headingTo(rules.aimPoint(robot));
    try { return fn(); } finally { robot.h = h; robot.bodyH = undefined; }
  }
  function turnTurret(dt) {
    let want = 0;
    if (hasTurret() && !robot.frozen) { want = headingTo(rules.aimPoint(robot)) - robot.h; want = Math.atan2(Math.sin(want), Math.cos(want)); }
    const d = Math.atan2(Math.sin(want - robot.turretYaw), Math.cos(want - robot.turretYaw));
    robot.turretYaw += Math.sign(d) * Math.min(Math.abs(d), dt * 6);
  }
  // the heading that points the robot's front at a field point (for a turret)
  function headingTo([x, z]) {
    const h0 = robot.h; let best = h0, bd = -2;
    for (let k = 0; k < 360; k++) {
      robot.h = k * Math.PI / 180;
      const [fx, fz] = robot.forward(), l = Math.hypot(x - robot.x, z - robot.z) || 1, d = (fx * (x - robot.x) + fz * (z - robot.z)) / l;
      if (d > bd) { bd = d; best = robot.h; }
    }
    robot.h = h0; return best;
  }
  function codeShot(run) {
    if (run.shotFirst) {
      run.shotFirst = false;
      const n = robot.held.length;
      toast(n ? `${run.shotPre ? 'Shooting the preload' : `${run.shotChain.name}: shooting`} (${n})` : `${run.shotChain.name}: nothing to shoot, the robot is empty.`, n ? 'info' : 'warn', 1300);
    }
    if (!robot.held.length) { run.shots = 0; run.wait = 0.3; return; }
    const m = turretDo(() => rules.score(robot, false), run.turret && !!rules.aimPoint);
    if (m) { toast(`${run.shotChain.name}: ${m}${run.turret || !rules.aimPoint || !/face|aim|turn/i.test(m) ? '' : ' (tick “Turret aims for me” if your robot has one)'}`, 'warn', 3500); run.shots = 0; run.wait = Math.min(run.wait, 0.3); return; }
    run.shots--; run.shotsFired++;
    if (!robot.held.length || !run.shots) { run.shots = 0; run.wait = 0.5; }
  }

  function playPath(speed) {
    if (!editor.samples || current.waypoints.length < 2) { toast('Add at least two waypoints first.', 'warn'); return; }
    stopFollower();
    resetField({ preload: false });
    const w0 = current.waypoints[0];
    robot.setPose(w0.x, w0.z, w0.h ?? 0);
    if (rules.preload) rules.preload(robot);
    state.codeRun = null;
    state.follower = new PathFollower(robot, editor.samples, { speed });
    state.follower.onCollision = what => { toast(`Collision warning: robot hit ${what}.`, 'bad', 1800); sfx.bump(); };
    state.userPausedPath = false;
    setPanel(false);
    editor.active = false; // keep drawing visible but stop editing while playing
    editor.group.visible = true;
    if (rig.mode === 'top') setCamera(settings.camera === 'top' ? 'third' : settings.camera);
    const pb = panel.querySelector('[data-pp="pause"]'); if (pb) pb.textContent = '❚❚ Pause';
  }

  /* ---------- match mode ---------- */
  // Practice match: any part of a match, with other robots on the field. Never saved or ranked.
  // Alliance partner with its own auto code (any kind of match)
  const partner = { on: false, robot: 'p-twin', code: '', rot: 0, ...(store.get('partner:' + season.id, {}) || {}) };
  const savePartner = () => store.set('partner:' + season.id, partner);
  const partnerConfig = () => { const list = loadRobots(); return list.find(r => r.id === partner.robot) || list[0]; };
  const partnerCode = () => readPartnerCode(partner.code, partner.rot, partner.opts);
  const partnerOn = () => !blank && partner.on && !!partnerCode();
  const partnerMsg = p => !partner.code.trim() ? 'No code yet. Both robots run their code together in auto.' : !p ? 'Could not read a path in this code.'
    : !p.list.length ? 'Every path is off, so the partner stands still.' : `✓ ${p.list.length} path${p.list.length === 1 ? '' : 's'} ready. Both robots run their code at the same time; their points add up.`;
  // the partner's own list of paths and commands, like the one for your robot
  const partnerList = p => !p ? '' : `<details class="tuck" ${state.partnerListShut ? '' : 'open'}><summary>Partner's paths and commands</summary>
      <label class="chk"><input type="checkbox" data-pt="pre" ${p.pre ? 'checked' : ''}> Shoot the preload at the start</label>
      ${rules.aimPoint ? `<label class="chk"><input type="checkbox" data-pt="turret" ${p.turret ?? (!!p.r.turret || !!partnerConfig().turret || settings.autoAim) ? 'checked' : ''}> Turret aims for the partner</label>` : ''}
      <ol class="pc-chains">${p.all.map((c, i) => pathRow(c, i, cmdValue(c.cmd || {}), 'p')).join('')}</ol></details>`;
  function drawPartner() {
    const p = partnerCode(), box = panel.querySelector('[data-pt="list"]'); if (!box) return;
    panel.querySelector('[data-pt="msg"]').textContent = partnerMsg(p);
    box.innerHTML = partnerList(p);
    if (!p) return;
    const pick = (k, v) => { partner.opts = { ...partner.opts, [k]: v }; savePartner(); };
    const moved = () => { panel.querySelector('[data-pt="msg"]').textContent = partnerMsg(partnerCode()); syncPartner(); };
    box.querySelector('details').ontoggle = e => { state.partnerListShut = !e.target.open; };
    for (const k of ['pre', 'turret']) { const cb = box.querySelector(`[data-pt="${k}"]`); if (cb) cb.onchange = () => pick(k, cb.checked); }
    box.querySelectorAll('[data-pci]').forEach(cb => cb.onchange = () => { pick('use', { ...partner.opts?.use, [p.all[+cb.dataset.pci].key]: cb.checked }); moved(); });
    box.querySelectorAll('[data-pcmd]').forEach(s => s.onchange = () => {
      const c = p.all[+s.dataset.pcmd], cmd = { ...partner.opts?.cmd };
      if (s.value === cmdValue(c.own)) delete cmd[c.key]; else cmd[c.key] = s.value;
      pick('cmd', cmd);
    });
  }
  // new code: every path is back as the code has it (as for your robot)
  const newPartnerCode = text => { partner.code = text; if (partner.opts) delete partner.opts.use; savePartner(); };
  function partnerCard() {
    if (blank) return '';
    const p = partnerCode(), robots = loadRobots();
    return `<section class="pcard"><h3>Alliance partner</h3>
      <label class="chk"><input type="checkbox" data-pt="on" ${partner.on ? 'checked' : ''}> A second robot on your alliance runs its own auto code</label>
      <div ${partner.on ? '' : 'hidden'}>
        <label>Partner robot <select data-pt="robot">${robots.map(r => `<option value="${esc(r.id)}" ${r.id === partnerConfig().id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
        <label>Partner's auto code <textarea class="code-in" data-pt="code" rows="5" spellcheck="false" placeholder="Paste Pedro Pathing or Road Runner code, or a .pp file">${esc(partner.code)}</textarea></label>
        <div class="row wrap"><button type="button" data-pt="files">Add files (.java, .pp)</button><input type="file" data-pt="file" accept=".java,.kt,.txt,.pp,.json" multiple hidden></div>
        <p class="small" data-pt="msg">${partnerMsg(p)}</p>
        <div data-pt="list"></div>
        <p class="small">Leave and park points count for both robots. In teleop the partner stays where its code ended. Two-robot matches are not put on a leaderboard.</p>
      </div></section>`;
  }
  function bindPartner() {
    const q = s => panel.querySelector(`[data-pt="${s}"]`); if (!q('on')) return;
    const again = () => { savePartner(); setMode(state.view === 'code' ? 'code' : 'match'); };
    q('on').onchange = () => { partner.on = q('on').checked; again(); };
    q('robot').onchange = () => { partner.robot = q('robot').value; again(); };
    let t = 0;
    q('code').oninput = () => { newPartnerCode(q('code').value); clearTimeout(t); t = setTimeout(() => { drawPartner(); syncPartner(); }, 400); };
    drawPartner();
    q('files').onclick = () => q('file').click();
    q('file').onchange = async () => {
      const texts = await Promise.all([...q('file').files].map(f => f.text()));
      const pp = texts.find(x => readPartnerCode(x) && /"startPoint"|"lines"/.test(x));
      newPartnerCode(pp || texts.join('\n\n')); q('file').value = ''; again();
    };
  }
  // the partner robot comes when its code can be read, moves to a new start, and goes when the code is gone.
  // Only the field changes, not the panel, so typing in the code box goes on. Never during a run or a match.
  function syncPartner() {
    if (state.codeRun || (state.partnerRun && !state.partnerRun.done) || (match.kind === 'match' && match.running)) return;
    if (partnerOn() !== !!mate()) { bots.clear(); if (state.view === 'code') { if (partnerOn()) bots.spawn(1, state.alliance, partnerConfig()); } else spawnBots(); }
    state.partnerRun = null; placePartner();
  }
  // the partner robot waits at its code's start
  function placePartner() {
    const b = bots.list.find(x => x.coded), p = b && partnerCode();
    if (!b || !p) return;
    const run = new PartnerRun(b.r, p, { rules, aim: settings.autoAim });
    run.place(); b.r.syncMesh(0);
  }
  // the partner starts its own code at the same time as yours (auto, or Run code)
  function startPartner(speed) {
    const pb = bots.list.find(x => x.coded), pc = pb && partnerCode();
    if (!pc) return;
    const run = state.partnerRun = new PartnerRun(pb.r, pc, { rules, speed, aim: settings.autoAim });
    for (const p of pb.r.held.splice(0)) p.mesh.removeFromParent();
    run.place(); if (rules.preload) rules.preload(pb.r, true);
  }
  function spawnBots() {
    if (state.practice) bots.spawn(practice.bots, state.alliance, partnerOn() ? partnerConfig() : null);
    else if (partnerOn()) bots.spawn(1, state.alliance, partnerConfig());
    placePartner();
  }
  const practice = { from: 'full', bots: level(settings) === 'low' ? 1 : 3, ...(store.get('practice', {}) || {}) };
  function renderMatchPanel() {
    const P = !!state.practice, opt = (k, v, t) => `<option value="${v}" ${String(practice[k]) === String(v) ? 'selected' : ''}>${t}</option>`;
    panel.innerHTML = `<h2>${P ? 'Practice match' : 'Match'}</h2>
      <div class="seg kind" role="group" aria-label="Kind of match"><button data-kind="match" class="${P ? '' : 'on'}" aria-pressed="${!P}">Scored</button><button data-kind="practice" class="${P ? 'on' : ''}" aria-pressed="${P}">Practice</button></div>
      ${P ? '<p class="hint">Other robots drive around and bump you. They do not pick up or shoot, but a piece they push into a zone still counts. Practice is not saved or ranked.</p>'
    : `<div class="times"><div><b>${fmtTime(season.timing.auto)}</b><span>Auto</span></div><div><b>${fmtTime(season.timing.teleop)}</b><span>Teleop</span></div></div>`}
      ${P ? `<section class="pcard"><h3>Practice</h3><label>Start at <select data-pr="from">${opt('from', 'full', 'The beginning (auto)')}${opt('from', 'teleop', `Teleop (${fmtTime(season.timing.teleop)})`)}${opt('from', 'end', 'The last 30 seconds')}</select></label>
      <label>Other robots <select data-pr="bots">${opt('bots', 3, 'Partner and 2 opponents')}${opt('bots', 1, 'Partner only')}${opt('bots', 0, 'None')}</select></label></section>` : ''}
      <section class="pcard"><h3>Alliance and start</h3>${allianceSelect()}</section>
      <section class="pcard" ${P && practice.from !== 'full' ? 'hidden' : ''}><h3>Auto period</h3>${autoPicker()}</section>
      ${P && practice.from !== 'full' ? '' : partnerCard()}
      ${season.tip && !blank ? `<details class="tuck how"><summary>How to score</summary><p class="small">${esc(nice(season.tip))}</p></details>` : ''}
      <button class="primary big" data-go>${P ? 'Start practice' : 'Start match'}</button>
      <div class="breakdown"></div>`;
    bindAutoPicker(); bindPartner();
    window.addEventListener('pointerdown', loadMatchSounds, { once: true }); // so the first 3-2-1 is already the real sound
    panel.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { state.practice = false; setMode(b.dataset.kind); });
    panel.querySelectorAll('[data-pr]').forEach(x => x.onchange = () => { const k = x.dataset.pr; practice[k] = k === 'bots' ? +x.value : x.value; store.set('practice', practice); setMode('match'); });
    bindAlliance(panel, () => setMode('match')); // a new alliance starts over, so no old clock keeps running
    panel.querySelector('[data-go]').onclick = () => startMatch(panel.querySelector('[data-auto]').value);
  }

  function startMatch(pathId) {
    if (state.practice && practice.from !== 'full') pathId = '';
    if (!autoReady(pathId)) return;
    stopFollower();
    resetField({ preload: !state.versus });
    if (state.versus) versus.stage(); else spawnBots();
    state.partnerRun = null;
    match.reset('match'); intakeRun = false; state.firedCues = null;
    state.matchPath = pathId === 'code' ? 'code' : pathId ? paths.find(p => p.id === pathId) : null;
    match.period = 'COUNTDOWN'; match.countdown = 3; match.running = true;
    stopClips();
    // the first "3" waits (at most 0.4 s) for the sounds to be ready
    Promise.race([loadMatchSounds(), new Promise(ok => setTimeout(ok, 400))]).then(() => { if (match.period === 'COUNTDOWN') clip('cd3', sfx.countdown); });
    if (state.versus) versus.begin();
    if (state.versus && versus.board) ranked.start(versus.board, state.alliance); else if (state.versus || state.practice || partnerOn()) ranked.stop(); else ranked.start('match', state.alliance);
    const goBtn = panel.querySelector('[data-go]'); if (goBtn) goBtn.disabled = true;
    robot.frozen = true; setPanel(false);
  }

  function beginAuto() {
    if (state.practice && match.kind === 'match' && practice.from !== 'full') { // start later in the match
      match.period = 'TELEOP'; match.t = practice.from === 'end' ? season.timing.teleop - 30 : 0;
      state.autoByPath = false; robot.frozen = false; clip('telestart', sfx.teleop);
      state.firedCues = new Set(cues.filter(c => c.at > season.timing.teleop - match.t).map(c => c.at));
      return;
    }
    match.period = 'AUTO'; match.t = 0; robot.frozen = false; clip('start', sfx.start);
    state.autoByPath = false;
    if (!state.versus) startPartner(state.codeSpeed || 0.7);
    if (state.matchPath === 'code') {
      const list = runnable();
      if (list.length) { drawCode(); startCode(list, state.codeSpeed || 0.7); state.autoByPath = true; }
    } else if (state.matchPath) {
      const samples = state.matchPath.waypoints.length >= 2 ? samplePath(state.matchPath) : null;
      if (samples) {
        const w0 = state.matchPath.waypoints[0];
        const held = robot.held.slice();
        robot.setPose(w0.x, w0.z, w0.h ?? 0);
        robot.held = held; robot.startAt = { x: robot.x, z: robot.z };
        state.follower = new PathFollower(robot, samples, { speed: 0.8 });
        state.follower.onCollision = what => toast(`Collision: robot hit ${what}.`, 'bad', 1500);
        state.autoByPath = true;
      }
    }
  }

  function endMatch() {
    ranked.finish();
    match.period = 'END'; match.running = false; robot.frozen = true; clip('matchend', sfx.end);
    const go = panel.querySelector('[data-go]'); if (go) go.disabled = false;
    showResults();
  }

  function breakdownHTML() {
    // the same thing scored more than once is one row: how many, points for each, points together
    const sum = new Map();
    for (const e of match.log) {
      const k = e.label.match(/ \((\d+)[^)]*\)|, (\d+) elements/), n = k ? +(k[1] || k[2]) : 1, label = k ? e.label.replace(k[0], '') : e.label, id = e.period + label, r = sum.get(id) || { per: e.period, label, n: 0, pts: 0 };
      r.n += n; r.pts += e.pts; sum.set(id, r);
    }
    const rows = [...sum.values()].map(r => `<tr><td>${esc(nice(r.per))}</td><td>${esc(nice(r.label))}</td><td class="n">${r.n}</td><td class="n">${+(r.pts / r.n).toFixed(1)}</td><td class="n">${r.pts}</td></tr>`).join('');
    const tot = (name, v) => `<tr class="tot"><td></td><td colspan="3">${name}</td><td class="n">${v}</td></tr>`;
    return `<table class="bd"><tr><th>Period</th><th>Scored</th><th class="n">Count</th><th class="n">Each</th><th class="n">Pts</th></tr>${rows || '<tr><td colspan="5">No points yet.</td></tr>'}
      ${match.code ? '' : tot('Auto', match.byPeriod('AUTO')) + tot('Teleop', match.byPeriod('TELEOP'))}${tot('<b>Total</b>', `<b>${match.total}</b>`)}</table>`;
  }
  const rpHTML = rp => rp.length ? `<h3>Ranking points (${mate() ? 'your robot and your partner' : 'one robot only, for practice'})</h3><ul>${rp.map(r => `<li>${r.got ? '✓' : '✗'} ${esc(nice(r.name))} — ${esc(nice(r.detail))}</li>`).join('')}</ul>` : '';

  function showResults() {
    if (state.versus) { state.savedMatch = null; return versus.finish(); }
    const rp = rules.rankingPoints ? rules.rankingPoints() : [];
    const body = el(`<div class="results">
      <div class="big-score">${match.total}<small>points · ${state.alliance} alliance (${bots.list.some(b => b.coded) ? 'your robot and your partner' : 'one robot'})</small></div>
      ${breakdownHTML()}
      ${rpHTML(rp)}
      <p class="small">This is a practice estimate for ${mate() ? 'two robots, with no fouls' : state.practice ? 'your robot only, with no fouls' : 'a single robot with no opponents or fouls'}. Official scores come from the referees and the official scoring system.</p>
      <div class="row"><button data-again>Play again</button></div></div>`);
    // ask straight away, under the score: global leaderboard first, this device as well
    if (state.practice) body.querySelector('.big-score').after(el('<p class="hint">Practice match: not saved, not on a leaderboard.</p>'));
    else if (bots.list.some(b => b.coded)) body.querySelector('.big-score').after(el('<p class="hint">Two-robot match: not saved, not on a leaderboard.</p>'));
    else body.querySelector('.big-score').after(ranked.panel(() => match.total, name => {
      settings.playerName = name; saveSettings(settings);
      addBoardEntry({ season: season.id, kind: 'match', label: 'Full match', name, score: match.total, alliance: state.alliance });
      markProgress(`${season.id}:match`, { done: true, best: match.total });
    }));
    const m = modal(state.practice ? 'Practice complete' : 'Match complete', body, { wide: true });
    body.querySelector('[data-again]').onclick = () => { m.close(); setMode('match'); };
    const bd = panel.querySelector('.breakdown'); if (bd) bd.innerHTML = breakdownHTML();
  }

  /* ---------- challenges ---------- */
  const challengeGroup = new THREE.Group(); scene.add(challengeGroup);

  function renderChallengePanel(selected) {
    const prog = JSON.parse(localStorage.getItem('gforce-sim:progress') || '{}');
    const today = VS ? state.daily || dailyTask() : null, mine = today && dailyBest(today.key);
    panel.innerHTML = `<h2>Challenges</h2>${allianceSelect()}
      <div class="chal-list">${today ? `<div class="chal ${selected === 'daily' ? 'sel' : ''}"><h3>Daily challenge: ${esc(today.name)}</h3><p class="small">${esc(today.text)} ${esc(today.rule)}</p>
          <p class="small">${today.alliance === 'red' ? 'Red' : 'Blue'}, ${esc(today.place)}, with ${esc(today.robot.name)}. The same for everyone today.</p>
          <div class="row"><button class="primary" data-ch="daily">Start</button><span class="small">${mine == null ? 'not completed yet' : 'best today ' + showResult(today, mine)}</span></div></div>` : ''}${CHALLENGES.map(c => {
        const p = prog[`${season.id}:${c.id}`];
        const best = p && p.best != null ? (c.metric === 'time' ? `best ${(-p.best).toFixed(2)} s` : `best ${p.best} pts`) : 'not completed yet';
        return `<div class="chal ${selected === c.id ? 'sel' : ''}"><h3>${esc(c.name)}</h3><p class="small">${esc(c.desc)}</p>
          ${c.id === 'auto' ? autoPicker() : ''}
          <div class="row"><button class="primary" data-ch="${c.id}">Start</button><span class="small">${p && p.done ? '✓ ' : ''}${best}</span></div></div>`;
      }).join('')}
      ${doc ? (() => { const p = prog[`${season.id}:custom:${doc.id}`]; return `<div class="chal"><h3>Your scenario: ${esc(doc.name)}</h3><p class="small">${esc(SCENARIO_TYPES[doc.scenario.type])}${doc.scenario.type !== 'free' ? ` · limit ${doc.scenario.timeLimit} s` : ''}${doc.scenario.type === 'target' ? ` · target ${doc.scenario.target} pts` : ''}${doc.scenario.notes ? ' · ' + esc(doc.scenario.notes) : ''}</p>
        <div class="row"><button class="primary" data-scn>Start</button><span class="small">${p && p.best != null ? (p.metric === 'time' ? `best ${(-p.best).toFixed(2)} s` : `best ${p.best} pts`) : 'not completed yet'}</span></div></div>`; })() : ''}</div>`;
    bindAutoPicker();
    bindAlliance(panel, () => setMode('challenge', { challenge: selected }));
    panel.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => startChallenge(b.dataset.ch, panel.querySelector('[data-auto]')?.value));
    const scn = panel.querySelector('[data-scn]'); if (scn) scn.onclick = () => startScenario();
  }

  function startChallenge(id, pathId) {
    if (id === 'auto' && !autoReady(pathId)) return;
    const task = id === 'daily' ? dailyTask() : null;
    if (task && !VS) return toast('The Daily challenge is on the official BIOBUZZ field.', 'warn', 4000);
    if (task) { state.daily = task; state.alliance = task.alliance; state.startIdx = task.start; applyRobot(loadRobots().find(r => r.id === task.robot.id)); renderChallengePanel('daily'); } else leaveDaily();
    state.firedCues = null; setPanel(false);
    stopFollower();
    resetField();
    const def = task ? { id, name: task.name, metric: task.timed ? 'time' : 'points' } : challengeById(id);
    const c = state.challenge = { def, task, kind: !task ? id : task.points ? 'sprint' : task.kind, pathId, t: 0, done: false, penalties: 0, idx: 0, lastHit: -9 };
    while (challengeGroup.children.length) challengeGroup.remove(challengeGroup.children[0]);
    challengeGroup.visible = true;
    match.reset('free');
    if (c.kind === 'sprint') {
      c.points = task ? task.points : fieldInfo.checkpoints;
      c.rings = c.points.map(([x, z], i) => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(10, 0.9, 10, 40), new THREE.MeshBasicMaterial({ color: i === 0 ? 0xd4ff1a : 0x666666 }));
        r.rotation.x = Math.PI / 2; r.position.set(x, 0.8, z); challengeGroup.add(r); return r;
      });
    }
    if (id === 'blitz') { match.reset('match'); match.period = 'TELEOP'; match.t = season.timing.teleop - 60; match.running = true; match.blitz = true; }
    if (task && task.secs) { match.reset('match'); match.period = 'TELEOP'; match.t = season.timing.teleop - task.secs; match.running = true; match.blitz = !task.timed; }
    if (id === 'auto') {
      match.reset('match'); intakeRun = false; match.period = 'AUTO'; match.t = 0; match.running = true; match.autoOnly = true;
      state.matchPath = pathId === 'code' ? 'code' : pathId ? paths.find(p => p.id === pathId) : null;
      beginAuto();
    }
    if (id === 'park' || (task && task.kind === 'home')) {
      // a custom parking zone on this field wins; otherwise the season's own zone
      const pz = [...layer.rt.values()].find(r => r.o.shape === 'zone' && r.o.zone.role === 'park' && r.visible && (r.o.zone.alliance === 'any' || r.o.zone.alliance === state.alliance));
      c.zone = pz ? footprint(pz.o) : fieldInfo.parkZone ? kit.zones[fieldInfo.parkZone[state.alliance]] : null;
      if (!c.zone) { state.challenge = null; toast('This blank field has no parking zone. Add a Parking zone in Build field first.', 'warn', 4000); return; }
      const shape = new THREE.Shape(c.zone.map(([x, z]) => new THREE.Vector2(x, -z)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xd4ff1a, transparent: true, opacity: 0.45, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.1; challengeGroup.add(m); if (task) { c.zoneMesh = m; m.visible = false; }
      // Some park zones are narrower than the robot (e.g. 11 in, 13.1 in): there, at least half the robot must be inside.
      const xs = c.zone.map(p => p[0]), zs = c.zone.map(p => p[1]);
      c.need = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) < robot.size ? 0.5 : 0.98;
    }
    ranked.start(id, state.alliance, task);
    sfx.start();
    toast(def.id === 'park' && c.need < 0.9 ? `${def.name}: this zone is narrower than the robot, so get at least half of it inside and stop.` : `${def.name}: go!`, 'ok', 3500);
  }

  const dailyPoints = task => match.log.reduce((a, e) => a + (countsToday(task, e.label) ? e.pts : 0), 0);
  function finishChallenge(result) {
    const c = state.challenge; if (!c || c.done) return;
    if (c.def.id !== 'custom' && result.success !== false) ranked.finish(c.def.metric === 'time' ? { time: +result.time.toFixed(c.task ? 2 : 3), penalties: c.penalties } : {}); else ranked.stop();
    c.done = true; robot.frozen = true; match.running = false;
    const def = c.def;
    const success = result.success !== false;
    const scoreVal = def.metric === 'time' ? -result.time : result.points;
    const progKey = def.id === 'custom' ? `${season.id}:custom:${doc.id}` : `${season.id}:${def.id}`;
    if (success) bump('challenges');
    if (success && c.task) result.better = keepBest(c.task, c.task.timed ? +result.time.toFixed(2) : result.points);
    else if (success) markProgress(progKey, { done: true, best: scoreVal, metric: def.metric });
    if (c.task) renderChallengePanel('daily');
    else if (success) {
      const p = loadProgress()[progKey];
      const tag = document.querySelector(`.chal [data-ch="${def.id}"]`)?.nextElementSibling;
      if (tag && p && p.best != null) tag.textContent = def.metric === 'time' ? `best ${(-p.best).toFixed(2)} s` : `best ${p.best} pts`;
    }
    const body = el(`<div class="results">
      <div class="big-score">${success ? (def.metric === 'time' ? result.time.toFixed(2) + ' s' : result.points + ' pts') : 'Not completed'}<small>${esc(def.name)}</small></div>
      ${result.note ? `<p>${esc(result.note)}</p>` : ''}
      ${c.task ? `<p>${c.task.key === dayKey() ? 'Your best today' : 'Your best on this challenge'}: <b>${dailyBest(c.task.key) == null ? 'none yet' : showResult(c.task, dailyBest(c.task.key))}</b>${result.better ? '. A new best!' : ''}</p>` : ''}
      ${match.log.length ? breakdownHTML() : ''}
      <div class="row"><button data-again>Try again</button>${c.task ? '<a class="btn" href="../index.html?pane=daily">Today’s challenge and leaderboard</a>' : ''}</div></div>`);
    if (success) body.querySelector('.big-score').after(ranked.panel(() => 0, c.task ? null : name => {
      settings.playerName = name; saveSettings(settings);
      addBoardEntry({ season: season.id, kind: def.id === 'custom' ? 'custom:' + doc.id : def.id, label: def.name, name, score: def.metric === 'time' ? Math.max(0, Math.round(1000 - result.time * 10)) : result.points, time: result.time, metric: def.metric, alliance: state.alliance });
    }));
    const m = modal(c.task ? 'Daily challenge' : 'Challenge finished', body, { wide: true });
    body.querySelector('[data-again]').onclick = () => { m.close(); if (def.id === 'custom') startScenario(); else startChallenge(def.id, c.pathId); };
  }

  function stepChallenge(dt) {
    const c = state.challenge; if (!c || c.done) return;
    c.t += dt;
    if (c.def.id === 'custom') {
      const sc = c.scenario;
      if (sc.type === 'timed' && c.t >= sc.timeLimit) { layer.periodEnd('PRACTICE'); return finishChallenge({ points: match.total, time: c.t }); }
      if (sc.type === 'target') {
        const now = match.total + layer.zoneTotals().reduce((a, z) => a + z.pts, 0);
        if (now >= sc.target) { layer.periodEnd('PRACTICE'); return finishChallenge({ time: c.t, note: `Reached ${sc.target} points.` }); }
      }
      if ((sc.type === 'target' || sc.type === 'course') && c.t >= sc.timeLimit) return finishChallenge({ success: false, time: c.t, note: `Time ran out (${sc.timeLimit} s).` });
      return;
    }
    const hits = (robot.contacts || []).length;
    if (c.kind === 'tips' && match.log.filter(e => e.label === 'HIVE TIP').length >= c.task.n) return finishChallenge({ time: c.t });
    if (c.kind === 'sprint') {
      if (hits && c.t - c.lastHit > 1) { c.penalties++; c.lastHit = c.t; sfx.bump(); }
      const note = `${c.penalties} structure touch penalt${c.penalties === 1 ? 'y' : 'ies'} (+1 s each).`;
      if (c.idx >= c.points.length) { // all rings done: now home
        if (fractionInside(robot.poly(), c.zone) >= c.need && Math.hypot(robot.vx, robot.vz) < 1 && Math.abs(robot.w) < 0.05) finishChallenge({ time: c.t + c.penalties, note });
        return;
      }
      const [x, z] = c.points[c.idx];
      if (Math.hypot(robot.x - x, robot.z - z) < 10) {
        c.rings[c.idx].material.color.setHex(0x34d17a); sfx.score(); c.idx++;
        if (c.idx >= c.points.length) { if (!c.zoneMesh) return finishChallenge({ time: c.t + c.penalties, note }); c.zoneMesh.visible = true; toast('Now home: stop in your Loading zone.', 'ok', 3000); return; }
        c.rings[c.idx].material.color.setHex(0xd4ff1a);
      }
    }
    if (c.def.id === 'park') {
      const inside = fractionInside(robot.poly(), c.zone) >= c.need;
      if (inside && Math.hypot(robot.vx, robot.vz) < 1 && Math.abs(robot.w) < 0.05) return finishChallenge({ time: c.t });
      if (c.t > 20) return finishChallenge({ success: false, time: c.t, note: 'Time ran out (20 s).' });
    }
  }

  /* ---------- HUD ---------- */
  const popBox = $('.pops', app);
  function popText(text, kind = '') {
    const p = el(`<div class="pop ${kind}">${esc(nice(text))}</div>`);
    popBox.appendChild(p); setTimeout(() => p.remove(), 1300);
  }

  function updateHUD() {
    const per = $('.period', app), clock = $('.clock', app), sc = $('.score', app);
    const c = state.challenge;
    // scoreboard extras: alliance and robot, the period's progress bar, and the big 3-2-1-GO
    const team = $('.hud-team', app), prog = $('.hud-prog', app), big = $('.hud-count', app);
    const teamTxt = state.mode === 'build' ? '' : `${state.alliance === 'blue' ? 'Blue' : 'Red'} · ${robot.config.name.replace(' (default)', '')}`;
    if (team.textContent !== teamTxt) team.textContent = teamTxt;
    team.dataset.a = state.alliance; sc.dataset.a = state.alliance;
    const inMatch = match.kind === 'match' && !state.challenge, T = season.timing;
    const frac = !inMatch ? null : match.period === 'AUTO' ? match.t / T.auto : match.period === 'TRANSITION' ? match.t / T.transition : match.period === 'TELEOP' ? match.t / T.teleop : null;
    prog.hidden = frac == null; if (frac != null) prog.firstChild.style.width = (Math.min(1, frac) * 100).toFixed(1) + '%';
    const bigTxt = match.period === 'COUNTDOWN' ? String(Math.max(1, Math.ceil(match.countdown))) : match.period === 'AUTO' && match.running && match.t < 0.9 ? 'GO!' : '';
    if (big.textContent !== bigTxt) { big.textContent = bigTxt; big.hidden = !bigTxt; big.classList.remove('pulse'); void big.offsetWidth; big.classList.add('pulse'); }
    if (c && c.def.id === 'custom') {
      per.textContent = 'Scenario';
      clock.textContent = c.scenario.type === 'free' ? c.t.toFixed(1) + ' s' : c.scenario.type === 'timed' ? fmtTime(c.scenario.timeLimit - c.t) : `${c.t.toFixed(1)} s / ${c.scenario.timeLimit}`;
      sc.textContent = c.scenario.type === 'target' ? `${match.total}/${c.scenario.target} pts` : `${match.total} pts`;
    } else if (state.mode === 'build') {
      per.textContent = 'Field builder'; clock.textContent = doc ? `${doc.objects.length} obj` : 'Official'; sc.textContent = state.dirty ? 'unsaved' : doc ? 'saved' : '';
    } else if (c && (match.kind === 'free' || !match.running)) {
      per.textContent = c.def.name;
      clock.textContent = c.kind === 'park' ? fmtTime(20 - c.t) : c.t.toFixed(1) + ' s';
      sc.textContent = c.kind === 'sprint' ? `${c.idx}/${c.points.length}` : '';
    } else if (match.kind === 'free') {
      per.textContent = state.mode === 'path' ? (state.follower ? `Path ${state.follower.state}` : state.codeRun ? 'Path waiting' : state.view === 'code' ? 'Run code' : 'Path editor') : 'Free drive';
      const run = state.codeRun, f = state.follower;
      const pt = state.mode !== 'path' ? null : run ? run.clock : state.pathTime ?? (f ? f.elapsed : null);
      clock.textContent = pt == null ? '—' : pt.toFixed(1) + ' s';
      sc.textContent = state.mode === 'path' ? '' : `${match.total} practice pts`;
    } else {
      per.textContent = match.period === 'COUNTDOWN' ? 'Get ready' : match.blitz ? 'Blitz' : nice(match.period);
      clock.textContent = match.period === 'COUNTDOWN' ? String(Math.ceil(match.countdown)) : match.period === 'READY' ? fmtTime(season.timing.auto) : match.blitz ? fmtTime(match.timing.teleop - match.t) : fmtTime(match.remaining);
      sc.textContent = state.versus ? `${match.total} : ${match.oppTotal}` : `${match.total} pts`;
      if (c && c.task) { per.textContent = 'Daily'; if (c.kind === 'tips') { clock.textContent = c.t.toFixed(1) + ' s'; sc.textContent = `${match.log.filter(e => e.label === 'HIVE TIP').length}/${c.task.n} tips`; } else sc.textContent = `${dailyPoints(c.task)} pts`; }
      per.dataset.p = match.period;
    }
    const lines = [];
    if (rules.hud && state.mode !== 'build' && state.mode !== 'path') lines.push(...rules.hud());
    if (state.mode !== 'build') lines.push(...layer.hud());
    if (state.follower) {
      const f = state.follower;
      lines.push(`Path ${Math.round(f.progress * 100)}% · ${f.state}${f.stuck ? ' (stuck)' : ''} · collisions ${f.collisions}`);
      const pr = panel.querySelector('.progress div'); if (pr) pr.style.width = (f.progress * 100) + '%';
      const ps = panel.querySelector('.play-status'); if (ps) ps.textContent = `${f.state} · ${Math.round(f.progress * 100)}% · ${f.elapsed.toFixed(1)} s · collision warnings: ${f.collisions}${f.stuck ? ' · stopped: robot is stuck' : ''}`;
    }
    const pad = gamepads.lastState;
    lines.push(pad ? `🎮 ${pad.kind}${pad.menu ? ' · menu' : pad.armed ? '' : ' · release the sticks to arm'}` : state.padLost ? '🎮 disconnected — robot stopped' : '');
    if (state.practice && state.mode === 'match') lines.push('Practice match');
    if (settings.driveMode === 'field' && state.mode !== 'path' && state.mode !== 'build') lines.push(fieldCentric() ? 'Field centric' : 'Robot centric (tank drive)');
    if (settings.autoIntake && robot.has('intake') && state.mode !== 'path' && state.mode !== 'build') lines.push('Auto intake on');
    else if (intakeRun && robot.has('intake')) lines.push('Intake on');
    touch.setOn('autoIntake', !!settings.autoIntake); touch.setOn('intake', intakeRun && !settings.autoIntake);
    if (robot.estop) lines.push('⛔ Emergency stop');
    const mech = selectedMech();
    // only robots with something to choose or raise need the mechanism line
    if (mech && ['lift', 'arm', 'claw', 'attachment'].some(m => robot.has(m))) lines.push(`Mechanism: ${mechName(mech)}${robot.has('lift') ? ` · lift ${robot.liftExt.toFixed(0)} in` : ''}${robot.has('arm') ? ` · arm ${Math.round(robot.armAngle * 180 / Math.PI)}°` : ''} · reach ${robot.reachHeight().toFixed(0)} in`);
    if (state.recorder?.active) lines.push(`● Recording ${fmtTime(state.recorder.seconds)}`);
    updateAim();
    hudLeft.innerHTML = lines.filter(Boolean).map(l => `<div>${esc(nice(l))}</div>`).join('');
    hudLeft.hidden = !hudLeft.firstChild;
  }

  /* ---------- shooting help (seasons with rules.aim): button, status and flight line ---------- */
  const aimBox = $('.aim', app), aimBtn = $('button', aimBox), aimText = $('span', aimBox);
  const aimDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6 }), 18);
  aimDots.frustumCulled = false; aimDots.visible = false; scene.add(aimDots);
  const dotM = new THREE.Matrix4();
  function updateAim() {
    const can = !!rules.aim && (robot.has('outtake') || robot.has('claw')) && !['path', 'build'].includes(state.mode) && !robot.frozen && !robot.estop
      && match.canDrive && match.period !== 'COUNTDOWN' && !state.autoByPath && !(state.challenge && state.challenge.done);
    const a = can ? turretDo(() => rules.aim(robot)) : null;
    touch.setReady(!!a && a.state === 'ready');
    touch.show('gate', !!rules.gateHint && rules.gateHint(robot) === undefined);
    aimBox.hidden = !a; aimDots.visible = false;
    if (!a) return;
    aimBox.dataset.s = a.state;
    const label = `Shoot (${keyName((settings.keys.score || [])[0])})`;
    if (aimBtn.textContent !== label) aimBtn.textContent = label;
    const say = nice(a.text); if (aimText.textContent !== say) aimText.textContent = say;
    if (!a.arc) return;
    const n = aimDots.count;
    for (let i = 0; i < n; i++) { const p = a.arc((i + 1) / n); aimDots.setMatrixAt(i, dotM.makeTranslation(p[0], p[1], p[2])); }
    aimDots.instanceMatrix.needsUpdate = true;
    aimDots.material.color.setHex(a.state === 'ready' ? 0xd4ff1a : 0xffa31a);
    aimDots.visible = true;
  }

  /* ---------- simulation step ---------- */
  // Poll the controller. While a dialog is open the pad navigates it instead of driving
  // (the controller test screen reads the pad live but still never drives).
  function pollPad() {
    const top = [...document.querySelectorAll('.modal-back')].pop();
    return gamepads.poll({ menu: !!top && !top.classList.contains('padtest-back') });
  }

  // Turning settings (Controls > Turning): a curve for fine aiming, then a top turn speed
  function shapeTurn(v) {
    if (settings.turnCurve === 'smooth') v = Math.sign(v) * v * v;
    return v * Math.max(0.3, Math.min(1, settings.turnSpeed ?? 1));
  }

  // a tank robot cannot slide sideways, so it always drives robot centric
  const fieldCentric = () => settings.driveMode === 'field' && robot.drivetrain === 'mecanum';
  function mergeInput() {
    const blocked = menuOpen();
    const k = blocked ? { fwd: 0, strafe: 0, turn: 0, boost: false, brake: false } : keyboard.axes(settings.sensitivity);
    const g0 = pollPad();
    const g = blocked || !g0 ? null : g0;
    const t = blocked ? { fwd: 0, strafe: 0, turn: 0, brake: false } : touch.state;
    const sum = (a, b, c) => Math.max(-1, Math.min(1, a + b + c));
    // mechanisms: keyboard keys + controller D-pad (moves the selected mechanism) + "activate" presets
    const km = blocked ? { lift: 0, arm: 0 } : keyboard.mech();
    const sel = selectedMech(), gm = g ? g.mech || 0 : 0;
    const mech = { lift: sum(km.lift, sel === 'lift' ? gm : 0, 0), arm: sum(km.arm, sel === 'arm' ? gm : 0, 0) };
    const auto = state.mechAuto;
    if (auto && !mech.lift && !mech.arm) {
      if (auto.lift != null) { const d = auto.lift - robot.liftExt; const s = robot.config.lift.speed; mech.lift = Math.abs(d) < 0.3 ? 0 : Math.sign(d) * Math.min(1, Math.sqrt(7 * Math.abs(d) / s)); if (!mech.lift) state.mechAuto = null; }
      if (auto.arm != null) { const d = auto.arm - robot.armAngle; mech.arm = Math.abs(d) < 0.03 ? 0 : Math.sign(d) * Math.min(1, Math.sqrt(4 * Math.abs(d))); if (!mech.arm) state.mechAuto = null; }
    } else if (mech.lift || mech.arm) state.mechAuto = null;
    robot.mech = robot.estop || robot.frozen ? { lift: 0, arm: 0 } : mech;
    let fwd = sum(k.fwd, g ? g.fwd : 0, t.fwd * settings.sensitivity), strafe = sum(k.strafe, g ? g.strafe : 0, t.strafe * settings.sensitivity);
    if (fieldCentric()) ({ fwd, strafe } = fieldToRobot(fwd, strafe, robot.h, state.alliance === (L.left || 'red') ? 'left' : 'right', robot.config.strafe || 0.85));
    return {
      fwd, strafe,
      turn: shapeTurn(sum(k.turn, g ? g.turn : 0, t.turn * settings.sensitivity)),
      boost: k.boost || !!(g && g.boost),
      brake: k.brake || !!(g && g.brake) || t.brake,
    };
  }

  const cues = season.cues || [];
  function stepMatch(dt) {
    if (match.kind !== 'match' || !match.running || (state.versus && versus.still)) return;
    if (match.period === 'COUNTDOWN') {
      const before = Math.ceil(match.countdown);
      match.countdown -= dt;
      if (Math.ceil(match.countdown) !== before && match.countdown > 0) clip('cd' + Math.ceil(match.countdown), sfx.countdown);
      if (match.countdown <= 0) beginAuto();
      return;
    }
    match.t += dt;
    const T = season.timing;
    if (match.period === 'AUTO' && match.t >= T.auto) {
      stopFollower();
      if (state.partnerRun) { state.partnerRun.stop(); state.partnerRun = null; }
      if (state.versus) rules.versusEnd('AUTO', versus.robots()); else rules.periodEnd('AUTO', robot, mate());
      layer.periodEnd('AUTO');
      clip('autoend', sfx.periodEnd);
      if (match.autoOnly) { robot.frozen = true; match.running = false; finishChallenge({ points: match.total }); return; }
      match.period = 'TRANSITION'; match.t -= T.auto; robot.frozen = true; state.transCue = 0;
    } else if (match.period === 'TRANSITION' && match.t < T.transition) {
      // like the scorer: "pick up", then 3-2-1 before TeleOp. The auto end sound says "drivers" until 2.84 s, so "pick up" waits for it
      const marks = [[2.88, 'pickup'], [T.transition - 3.05, 'cd3'], [T.transition - 2.05, 'cd2'], [T.transition - 1.05, 'cd1']];
      while (state.transCue < marks.length && match.t >= marks[state.transCue][0]) { const [at, k] = marks[state.transCue++]; if (match.t < at + 1) clip(k, k === 'pickup' ? null : sfx.countdown); }
    } else if (match.period === 'TRANSITION' && match.t >= T.transition) {
      match.period = 'TELEOP'; match.t -= T.transition; robot.frozen = false; clip('telestart', sfx.teleop);
      state.firedCues = new Set();
    } else if (match.period === 'TELEOP') {
      const left = T.teleop - match.t;
      state.firedCues ||= new Set();
      for (const cue of cues) if (left <= cue.at && !state.firedCues.has(cue.at)) {
        state.firedCues.add(cue.at); toast(cue.label, 'ok', 3000);
        if (cue.at === 20) clip('endgame', sfx.unlock); else if (cue.at === 60 && season.id === 'biobuzz') clip('flowers', sfx.unlock); else sfx.unlock();
        const b = $('.hud-banner', app); b.textContent = nice(cue.label); b.hidden = false; setTimeout(() => { b.hidden = true; }, 3000);
      }
      if (match.t >= T.teleop) {
        const daily = state.challenge && state.challenge.task;
        if (daily) {
          match.running = false; robot.frozen = true; sfx.end();
          if (daily.timed) return finishChallenge({ success: false, time: state.challenge.t, note: 'Time ran out (2 minutes).' });
          rules.periodEnd('TELEOP', robot); return finishChallenge({ points: dailyPoints(daily) });
        }
        if (match.blitz) { match.running = false; robot.frozen = true; sfx.end(); finishChallenge({ points: match.total }); return; }
        robot.frozen = true;
        if (!atRest() && match.t < T.teleop + 0.9) return; // balls that are still flying count when they land
        if (state.versus) rules.versusEnd('TELEOP', versus.robots()); else rules.periodEnd('TELEOP', robot, mate());
        layer.periodEnd('TELEOP');
        endMatch();
      }
    }
  }

  // dev mode debug overlay (switched on from the dev panel on privacy.html, for this tab only)
  const dbg = sessionStorage.getItem('gforce-sim:debug') === '1' ? document.body.appendChild(el('<div class="dbg-overlay" aria-hidden="true"></div>')) : null;
  const dbgT = { frames: 0, t0: performance.now(), fps: 0, next: 0 };
  function drawDebug() {
    const now = performance.now();
    dbgT.frames++;
    if (now - dbgT.t0 >= 1000) { dbgT.fps = dbgT.frames * 1000 / (now - dbgT.t0); dbgT.frames = 0; dbgT.t0 = now; }
    if (now < dbgT.next) return;
    dbgT.next = now + 250;
    const r = robot, deg = a => ((a * 180 / Math.PI) % 360 + 540) % 360 - 180, f = state.follower;
    dbg.textContent = [
      `DEV · ${season.id} · ${state.mode} · ${dbgT.fps.toFixed(0)} fps · x${state.timeScale || 1}`,
      `sim   x ${r.x.toFixed(1).padStart(6)}  z ${r.z.toFixed(1).padStart(6)}  h ${deg(r.h).toFixed(0).padStart(4)}°`,
      `pedro x ${(r.x + 72).toFixed(1).padStart(6)}  y ${(72 - r.z).toFixed(1).padStart(6)}  θ ${deg(r.h + Math.PI / 2).toFixed(0).padStart(4)}°`,
      `speed ${Math.hypot(r.vx, r.vz).toFixed(1)} in/s · turn ${(r.w * 180 / Math.PI).toFixed(0)}°/s · ${r.drivetrain}`,
      f ? `path ${f.state} ${Math.round(f.progress * 100)}% · step ${state.codeRun ? state.codeRun.i + 1 + '/' + state.codeRun.steps.length : '-'}` : 'path -',
      `contacts ${(r.contacts || []).join(', ') || '-'} · pieces ${pieces.list ? pieces.list.length : '-'}`,
    ].join('\n');
  }

  let bumpAt = 0;
  function step(dt) {
    if (dbg) drawDebug();
    editor.group.visible = state.mode === 'path' || !!(state.autoByPath && !state.codeRun);
    codeGroup.visible = state.view === 'code' || !!(state.autoByPath && state.codeRun);
    // a path that is blocked (e.g. pushing into the GATE or a wall) moves on after the stuck
    // time-out, like Pedro's path end timeout does on the real robot
    if (state.codeRun && !state.codeRun.paused && !(state.follower && state.follower.state === 'paused')) state.codeRun.clock += dt;
    runCodeCommands(dt); turnTurret(dt); scoreCodeRun(dt);
    if (state.codeRun && !state.follower && !state.codeRun.paused) {
      state.codeRun.wait -= dt;
      if (state.codeRun.wait <= 0) {
        if (state.codeRun.i < state.codeRun.steps.length - 1) nextCodeChain();
        else { state.pathTime = state.codeRun.clock; codeDone(`Code paths finished: ${state.codeRun.list.length} chain${state.codeRun.list.length === 1 ? '' : 's'} in ${state.codeRun.clock.toFixed(1)} s${state.codeRun.clock > season.timing.auto ? `, longer than the ${season.timing.auto} s auto` : ''}.`, 'ok', 4000); state.codeRun = null; }
      }
    }
    if (state.codeRun && state.follower && state.follower.state === 'stopped' && state.follower.stuck) {
      const c = state.codeRun.steps[state.codeRun.i].chain;
      toast(`${c.name}: blocked before its end point, moving on (like Pedro's end timeout).`, 'warn', 2500);
      state.codeRun.blocked = (state.codeRun.blocked || 0) + 1;
      state.follower.state = 'done';
    }
    if (state.codeRun && state.follower && state.follower.state === 'done') {
      const run = state.codeRun;
      if (run.i < run.steps.length - 1) nextCodeChain();
      else {
        run.collisions += state.follower.collisions; state.pathTime = run.clock;
        codeDone(`Code paths finished: ${run.list.length} chain${run.list.length === 1 ? '' : 's'} in ${run.clock.toFixed(1)} s${run.clock > season.timing.auto ? ` (longer than the ${season.timing.auto} s auto)` : ''} with ${run.collisions} collision warning${run.collisions === 1 ? '' : 's'}${run.blocked ? ` and ${run.blocked} blocked path${run.blocked === 1 ? '' : 's'}` : ''}.`, 'ok', 4000);
        state.follower.state = 'finished'; state.codeRun = null;
      }
    }
    let driving = false;
    if (state.follower && state.follower.state === 'running') state.follower.update(dt);
    else if (!state.follower || state.follower.state !== 'running') {
      const inp = mergeInput();
      const drivingAllowed = !robot.frozen && !(match.kind === 'match' && match.period === 'AUTO' && state.autoByPath) && !(state.mode === 'path' && !state.follower) && !(state.challenge && state.challenge.done) && !(state.follower && state.follower.state === 'paused');
      driving = drivingAllowed && !state.codeRun;
      robot.cmd = drivingAllowed ? inp : { fwd: 0, strafe: 0, turn: 0, brake: true };
      // waiting or shooting in a code run: hold the spot where the last path ended
      if (state.codeRun && !state.follower && !state.codeRun.paused && !robot.frozen && !robot.estop) robot.cmd = holdCmd(robot, state.codeRun.hold);
      if (state.follower && state.follower.state === 'done' && match.kind === 'free') {
        toast(`Path finished in ${state.follower.elapsed.toFixed(1)} s with ${state.follower.collisions} collision warning${state.follower.collisions === 1 ? '' : 's'}.`, 'ok', 4000);
        state.follower.state = 'finished';
      }
    }
    runAutoIntake(dt, driving);
    if (robot.frozen) robot.cmd = { fwd: 0, strafe: 0, turn: 0, brake: true };
    const n = 2;
    if (robot.estop) robot.cmd = { fwd: 0, strafe: 0, turn: 0, brake: true };
    const partnerLive = !!state.partnerRun && (state.view === 'code' ? !(state.codeRun && state.codeRun.paused) : match.period === 'AUTO' && match.running);
    if (partnerLive) state.partnerRun.update(dt);
    if (bots.list.length) bots.think(dt, match.running && (match.period === 'AUTO' || (match.period === 'TELEOP' && match.t < season.timing.teleop)), match.period === 'AUTO');
    if (partnerLive) state.partnerRun.robot.frozen = false; // in Run code there is no match clock
    if (state.versus && versus.still) { // the host's computer (or the replay) moves everything but our own robot
      if (versus.kind !== 'replay') for (let i = 0; i < n; i++) { robot.update(dt / n, world); if (bots.list.length) bots.collide(); }
      versus.tick(dt); return;
    }
    const bodies = [robot, ...bots.list.map(b => b.r)];
    for (let i = 0; i < n; i++) {
      robot.update(dt / n, world);
      if (bots.list.length) { bots.move(dt / n); if (bots.collide() && performance.now() - bumpAt > 400) { bumpAt = performance.now(); sfx.bump(); } }
      layer.step(dt / n);
      world.stepPieces(dt / n, bodies);
    }
    if (layer.clawHeld && robot.armTip) layer.layoutHeld();
    pieces.update(dt);
    if (rules.tick) rules.tick(dt);
    ranked.tick(dt);
    stepMatch(dt);
    if (state.versus) versus.tick(dt);
    stepChallenge(dt);
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  let told = false, hold = false, blocksAt = 0, labelBlocks = null;
  // the parts of the view the field labels must stay clear of: scoreboard, status, buttons
  function hudBlocks() {
    const v = view.getBoundingClientRect(), list = [];
    for (const q of app.querySelectorAll('.hud-top, .hud-left, .aim, .hud-banner, .touch-ui .stick, .touch-ui button')) {
      const r = q.getBoundingClientRect(); if (r.width) list.push([r.left - v.left, r.top - v.top, r.right - v.left, r.bottom - v.top]);
    }
    return { w: v.width, h: v.height, list };
  }
  const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
  // what the big screen in the hall shows during a match: the real score and clock
  const hallBoard = () => match.kind !== 'match' || match.period === 'READY' ? null
    : { side: state.alliance, score: String(match.total), clock: match.period === 'END' ? 'End' : match.period === 'COUNTDOWN' ? String(Math.max(1, Math.ceil(match.countdown))) : fmtTime(match.remaining), period: match.period === 'COUNTDOWN' ? 'Get ready' : match.period === 'END' ? 'Final' : nice(match.period) };
  function frame(now) {
    requestAnimationFrame(frame);
    const real = Math.max(0, (now - last) / 1000);
    if (settings.performance && real < 1 / 31) return;
    last = now;
    const dt = Math.min(0.05, real);
    // the match clock follows real time: a slow frame is simulated in several small steps
    if (!state.paused) for (let left = Math.min(1.5, real) * (state.mode === 'path' ? state.timeScale : 1); left > 1e-4 && !state.paused; left -= 0.05) step(Math.min(0.05, left));
    else { pollPad(); robot.mech = { lift: 0, arm: 0 }; } // keep detecting the pause/start button
    if (!state.paused) rig.kick(gfx.show(dt, { match, pieces, robot, alliance: state.alliance, board: hallBoard() }));
    rig.lively = settings.effects && !settings.performance && gfx.fancy && !calmQuery.matches;
    rig.update(dt, robot);
    kit.fadeWalls(rig.camera, rig.mode === 'third' || rig.mode === 'follow');
    if (now > blocksAt) { blocksAt = now + 300; labelBlocks = hudBlocks(); }
    kit.layoutLabels(rig.camera, labelBlocks, robot, dt);
    // too slow: the picture is drawn a little smaller, step by step, and larger again later (quality.js)
    if (!settings.performance) gfx.pace(real * 1000);
    if (!hold) gfx.draw(rig.camera);
    // the smallest size is still too slow: Automatic goes one level down, never during a match, a replay or a video
    if (gfx.pacer.tired && !hold && !match.running && state.versus !== 'replay' && !state.recorder?.active && !told) {
      const was = level(settings), to = settings.graphics === 'auto' ? autoDown() : null;
      if (to) { applySettings(settings); onResize(); hold = true; gfx.warm(rig.camera).then(() => { hold = false; }); /* the last picture stays until the new level is ready */ toast(`Graphics went from ${LEVEL_NAMES[was]} to ${LEVEL_NAMES[to]}, to stay smooth on this computer. You can pick a level yourself in Settings.`, 'warn', 6000); }
      else { told = true; if (was !== 'low') toast(`${LEVEL_NAMES[was]} graphics are slow on this computer. Automatic in Settings picks a level that fits.`, 'warn', 6000); }
    }
    watchVideo(real);
    if (state.recorder?.active) state.recorder.drawFrame(state.codeRun ? `Auto code ${state.codeRun.clock.toFixed(1)} s · ${match.total} pts` : match.kind === 'match' ? `${match.period} ${fmtTime(match.remaining)} · ${state.versus ? `${match.total} : ${match.oppTotal}` : match.total + ' pts'}` : '');
    updateHUD();
  }

  /* ---------- custom field: builder, save, drafts, scenarios ---------- */
  state.dirty = false;
  let draftTimer = 0;
  const saveBtn = app.querySelector('[data-act="save"]');
  function markDirty() {
    state.dirty = true;
    saveBtn.textContent = 'Save •'; saveBtn.title = 'Unsaved changes — save this field (Ctrl+S). A local draft is kept automatically.';
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { if (doc && state.dirty) saveDraft(season.id, doc); }, 400);
    const st = panel.querySelector('.save-state'); if (st) st.textContent = 'Unsaved changes (draft kept in this browser)';
  }
  function saveField() {
    if (!doc) return false;
    const d = putField(season.id, doc);
    if (!d) { toast('Could not save — LocalStorage is full or blocked. Export the field as JSON to keep it.', 'bad', 5000); return false; }
    doc.updated = d.updated;
    clearTimeout(draftTimer); clearDraft(season.id, doc.id);
    state.dirty = false; saveBtn.textContent = 'Save'; saveBtn.title = 'Saved';
    const st = panel.querySelector('.save-state'); if (st) st.textContent = `Saved ${new Date().toLocaleTimeString()}`;
    fillFieldSelect();
    toast(`Saved "${doc.name}".`, 'ok', 1500);
    return true;
  }
  saveBtn.hidden = !doc;
  saveBtn.onclick = () => saveField();
  window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS' && doc) { e.preventDefault(); saveField(); } });
  window.addEventListener('beforeunload', e => { if (doc && state.dirty) { saveDraft(season.id, doc); e.preventDefault(); e.returnValue = ''; } });

  function gotoField(id, mode = state.view) {
    if (doc && state.dirty) saveField();
    const u = new URL(location.href);
    u.search = `?mode=${mode === 'challenge' ? 'drive' : mode}&alliance=${state.alliance}&field=${encodeURIComponent(id)}`;
    location.href = u.toString();
  }
  const fieldSel = app.querySelector('[data-field]');
  function fillFieldSelect() {
    const list = loadFields(season.id);
    fieldSel.innerHTML = `<option value="official">Official field (read-only)</option>
      ${list.length ? `<optgroup label="Your fields">${list.map(f => `<option value="${esc(f.id)}">${f.base === 'blank' ? 'Blank' : 'Custom'} · ${esc(f.name)}</option>`).join('')}</optgroup>` : ''}
      <optgroup label="New"><option value="new-official">+ Editable copy of the official field</option><option value="new-blank">+ Blank field</option></optgroup>`;
    fieldSel.value = doc ? doc.id : 'official';
  }
  fillFieldSelect();
  fieldSel.onchange = () => gotoField(fieldSel.value, state.mode === 'build' || fieldSel.value.startsWith('new-') ? 'build' : state.view);

  const builder = new FieldBuilder({
    scene, rig, dom: renderer.domElement, view, layer, world, robot, panel, toast,
    doc: () => doc,
    changed: () => markDirty(),
    setCamera: m => setCamera(m),
    playScenario: () => playScenario(),
    normalizeScenario,
    fieldTools: () => `<div class="fieldbar"><div><b>${esc(doc.name)}</b> <small>${doc.base === 'blank' ? 'Blank field' : `Copy of the official ${esc(season.name)} field`} · the official field itself is never changed</small></div>
      <div class="small save-state">${state.dirty ? 'Unsaved changes (draft kept in this browser)' : 'Saved'}</div>
      <div class="row wrap"><button class="primary" data-ft="save">Save</button><button data-ft="rename">Rename</button><button data-ft="dup">Duplicate</button><button data-ft="export">Export JSON</button><button data-ft="import">Import JSON</button><button data-ft="del" class="danger">Delete</button></div></div>`,
    bindFieldTools: root => {
      const q = s => root.querySelector(`[data-ft="${s}"]`);
      q('save').onclick = () => saveField();
      q('rename').onclick = () => { const n = prompt('Name for this field:', doc.name); if (!n) return; doc.name = n.trim().slice(0, 48) || doc.name; saveField(); builder.renderPanel(); };
      q('dup').onclick = () => {
        saveField();
        const c = normalizeField({ ...JSON.parse(JSON.stringify(doc)), id: fieldId(), name: (doc.name + ' copy').slice(0, 48), created: new Date().toISOString() }, season.id);
        if (putField(season.id, c)) gotoField(c.id, 'build');
      };
      q('export').onclick = () => downloadJSON(normalizeField(doc, season.id), `gforce19013-${season.id}-field-${doc.name}.json`);
      q('import').onclick = () => pickJSON(data => importField(data));
      q('del').onclick = () => {
        if (!confirm(`Delete the field "${doc.name}" from this browser? This cannot be undone (export it first to keep a copy).`)) return;
        deleteField(season.id, doc.id); state.dirty = false; doc = null;
        gotoField('official', 'build');
      };
    },
  });

  function importField(data) {
    try {
      const { doc: d, warnings } = parseImport(data, season.id);
      if (!putField(season.id, d)) { toast('Could not save the imported field (storage full or blocked).', 'bad'); return; }
      warnings.forEach(w => toast(w, 'warn', 6000));
      setTimeout(() => gotoField(d.id, 'build'), warnings.length ? 1500 : 0);
    } catch (e) { toast('Import failed: ' + e.message, 'bad', 5000); }
  }

  function renderBuildPanel() {
    if (doc) { builder.setActive(true); builder.renderPanel(); return; }
    const list = loadFields(season.id);
    panel.innerHTML = `<h2>Field builder</h2>
      <div class="warnbox">This is the <b>official ${esc(season.name)} field</b>. It is read-only so it always matches the manual.</div>
      <p class="hint">To build, make an editable copy (official field + your objects) or start from a blank field. Your fields are saved in this browser.</p>
      <div class="row wrap"><button class="primary" data-nb="new-official">Make an editable copy</button><button data-nb="new-blank">Start a blank field</button></div>
      ${list.length ? `<h3>Your ${esc(season.name)} fields</h3><ol class="objlist">${list.map(f => `<li data-open="${esc(f.id)}">${esc(f.name)} <small>${f.base === 'blank' ? 'Blank' : 'Official copy'} · ${f.objects.length} objects</small></li>`).join('')}</ol>` : ''}
      <button data-nb="import">Import a field (JSON)</button>`;
    panel.querySelectorAll('[data-nb^="new"]').forEach(b => b.onclick = () => gotoField(b.dataset.nb, 'build'));
    panel.querySelectorAll('[data-open]').forEach(li => li.onclick = () => gotoField(li.dataset.open, 'build'));
    panel.querySelector('[data-nb="import"]').onclick = () => pickJSON(data => importField(data));
  }

  function playScenario() {
    if (!doc) return;
    if (state.dirty) saveField();
    startScenario();
  }

  function startScenario() {
    if (!doc) return;
    stopFollower();
    if (state.mode !== 'challenge') setMode('challenge');
    resetField();
    while (challengeGroup.children.length) challengeGroup.remove(challengeGroup.children[0]);
    const sc = doc.scenario;
    const metric = sc.type === 'target' || sc.type === 'course' ? 'time' : 'points';
    state.challenge = { def: { id: 'custom', name: `Scenario: ${doc.name}`, metric }, t: 0, done: false, penalties: 0, idx: 0, lastHit: -9, scenario: sc };
    match.reset('free');
    if (sc.type === 'course' && !layer.course.list.length) toast('This course has no checkpoints yet. Add Course checkpoints in Build field.', 'warn', 4000);
    setPanel(sc.type === 'free'); // a free scenario is ended from the panel
    sfx.start();
    toast(`${SCENARIO_TYPES[sc.type]}${sc.type === 'free' ? '' : ` (${sc.timeLimit} s)`}. Go!`, 'ok', 3000);
    const box = panel.querySelector('.chal-list');
    if (box && sc.type === 'free' && !panel.querySelector('[data-endscn]')) {
      box.insertAdjacentHTML('afterbegin', '<button class="primary" data-endscn>End scenario and score it</button>');
      panel.querySelector('[data-endscn]').onclick = () => { if (state.challenge && state.challenge.def.id === 'custom' && !state.challenge.done) { layer.periodEnd('PRACTICE'); finishChallenge({ points: match.total, time: state.challenge.t }); } };
    }
  }

  function onLayerEvent(type) {
    const c = state.challenge;
    if (!c || c.def.id !== 'custom' || c.done) return;
    const hasFinish = [...layer.rt.values()].some(r => r.o.trigger && r.o.triggerAction === 'finish' && r.visible);
    if (c.scenario.type === 'course' && ((type === 'course' && !hasFinish) || type === 'finish')) finishChallenge({ time: c.t, note: `All ${layer.course.list.length} checkpoints.` });
    else if (type === 'finish' && c.scenario.type !== 'course') { layer.periodEnd('PRACTICE'); finishChallenge(c.def.metric === 'time' ? { time: c.t } : { points: match.total, time: c.t }); }
  }

  // automatic draft recovery
  if (doc) {
    const dr = loadDraft(season.id, doc.id);
    if (dr && dr.t > Date.parse(doc.updated) + 500) {
      const body = el(`<div><p>This field has unsaved changes from ${esc(new Date(dr.t).toLocaleString())} (${dr.doc.objects.length} objects; the saved version has ${doc.objects.length}).</p>
        <div class="row"><button class="primary" data-r>Recover changes</button><button data-d>Discard draft</button></div></div>`);
      setTimeout(() => {
        const m = modal('Recover unsaved changes?', body);
        body.querySelector('[data-r]').onclick = () => {
          doc.objects.splice(0, doc.objects.length, ...dr.doc.objects); doc.scenario = dr.doc.scenario; doc.name = dr.doc.name;
          layer.load(doc.objects); resetField({ preload: state.mode !== 'build' && state.mode !== 'path' }); markDirty(); m.close();
          if (state.mode === 'build') { robot.frozen = true; builder.setActive(true); builder.renderPanel(); }
          toast('Draft recovered. Press Save to keep it.', 'ok');
        };
        body.querySelector('[data-d]').onclick = () => { clearDraft(season.id, doc.id); m.close(); toast('Draft discarded.'); };
      }, 300);
    }
  }

  /* ---------- start ---------- */
  onResize();
  const startMode = ['drive', 'path', 'code', 'match', 'practice', 'challenge', 'build', 'versus', 'online', 'replay'].includes(params.get('mode')) ? params.get('mode') : 'drive';

  // a career or tournament match that the menu set up
  if (startMode === 'versus' && params.get('play') === '1') { state.savedMatch = store.get('seasonMatch', null); if (state.savedMatch) state.alliance = state.savedMatch.side === 'blue' ? 'blue' : 'red'; }
  const link = new URLSearchParams(location.search); // setMode rewrites the address
  setMode(startMode, { challenge: params.get('challenge') });
  if (state.versus) versus.link(link);
  record(s => { s.fields = { ...s.fields, [season.id]: 1 }; s.seasons = Object.keys(s.fields).length; });
  // distance driven, for the achievements: added up here and saved every 20 seconds
  { let feet = 0, x = robot.x, z = robot.z; setInterval(() => { const d = Math.hypot(robot.x - x, robot.z - z); x = robot.x; z = robot.z; if (d < 40 && !robot.frozen) feet += d / 12; }, 250); setInterval(() => { if (feet > 1) { const f = feet; feet = 0; record(s => { s.feet = (s.feet || 0) + f; s.miles = s.feet / 5280; }); } }, 20000); }
  // ?run=1 (from the scout): start the saved code at once
  if (startMode === 'code' && params.get('run') === '1') { if (runnable().length) runCode(state.codeSpeed || 0.7); else toast('Could not read a path in this code.', 'warn'); }
  if (startMode === 'challenge' && (params.get('challenge') === 'daily' || challengeById(params.get('challenge') || ''))) startChallenge(params.get('challenge'));
  gfx.warm(rig.camera).then(() => requestAnimationFrame(frame));
  if (gpu().soft && !sessionStorage.getItem('gforce-sim:soft')) { sessionStorage.setItem('gforce-sim:soft', '1'); toast(SOFT_HELP, 'warn', 15000); }
  // expose for debugging in the console
  // step(dt) advances the simulation without rendering (used for automated testing).
  window.sim = { versus, bots, gfx, season, robot, match, pieces, world, kit, rig, state, rules, settings: () => settings, step, layer, builder, gamepads, keyboard, action, doc: () => doc, saveField, startScenario, setMode };
}
