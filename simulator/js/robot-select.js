// robot-select.js — the "Choose your robot" screen: a 3D preview you can turn, and a card per robot
// with its stats. The built-in robots are made up for this simulator (see PRESETS in robot-config.js).
import { level } from './quality.js';
import * as THREE from 'three';
import { Robot } from './robot.js';
import { loadRobots, activeRobotId, setActiveRobot, presetInfo, openRobotEditor, isBuiltIn } from './robot-config.js';
import { el, esc, modal, toast } from './ui.js';
import { loadSettings } from './storage.js';
import { CHALLENGES } from './challenges.js';

const LOGO = new URL('../assets/gforce-logo.png', import.meta.url).href;
const bar = (label, v, max, unit) => `<div class="rs-stat"><span>${label}</span><i><b style="width:${Math.max(6, Math.min(100, v / max * 100)).toFixed(0)}%"></b></i><em>${Math.round(v)} ${unit}</em></div>`;
const mechs = r => [r.drivetrain === 'tank' ? 'Tank drive' : 'Mecanum', r.intake.on && (r.intake.back ? 'Front and back intakes' : 'Intake'), r.outtake && 'Outtake', r.turret && 'Turret', r.lift.on && 'Slides', r.arm.on && 'Arm', r.claw.on && 'Claw', r.attachment.on && 'Plow / attachment'].filter(Boolean);

const DRILLS = [['drive', 'Free drive, no clock'], ['practice', 'Practice match with other robots'], ...CHALLENGES.map(c => ['challenge:' + c.id, c.name])];

// practise(what): opened from "Practise your bot"; the main button then goes to the field
export function openRobotSelect({ shooter = false, practise = null } = {}) {
  let drill = 'drive';
  let list = loadRobots(), pick = activeRobotId();
  const body = el(`<div class="rs">
    <div class="rs-view"><canvas aria-label="3D preview of the robot. Drag to turn it."></canvas><p class="small rs-hint">Drag to turn</p></div>
    <div class="rs-side"><div class="rs-info"></div><div class="rs-list" role="listbox" aria-label="Robots"></div></div></div>`);
  const canvas = body.querySelector('canvas'), info = body.querySelector('.rs-info'), listBox = body.querySelector('.rs-list');

  /* ---------- 3D preview (one small renderer, closed with the window) ---------- */
  const low = level(loadSettings()) === 'low';
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: 'high-performance' }); } catch { }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 400);
  let robot = null, yaw = 0.7, pitch = 0.42, dist = 58, raf = 0, last = performance.now(), dragging = false, idle = 0;
  if (renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(low ? 1 : 2, window.devicePixelRatio));
    renderer.shadowMap.enabled = !low;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(30, 60, 40); key.castShadow = !low;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fd0ff, 0.7); rim.position.set(-40, 25, -50); scene.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 1, 48), new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.8 }));
    disc.position.y = -0.5; disc.receiveShadow = true; scene.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(22, 0.35, 8, 64), new THREE.MeshBasicMaterial({ color: 0xd4ff1a })); ring.rotation.x = Math.PI / 2; scene.add(ring);
    robot = new Robot(scene, { logoUrl: LOGO, shooter, config: list.find(r => r.id === pick) || list[0] }); robot.setAlliance(0xe02424);
    robot.setPose(0, 0, 0);
    const size = () => { const w = canvas.clientWidth || 300, h = canvas.clientHeight || 240; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const loop = t => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!document.body.contains(canvas)) return stop();
      size();
      if (!dragging && (idle += dt) > 1.5) yaw += dt * 0.35;
      if (robot.config.turret) robot.turretYaw = Math.sin(t / 900) * 0.9;
      if (robot.armPivot) robot.armAngle = 0.5 + Math.sin(t / 1300) * 0.4;
      if (robot.liftCarriage) robot.liftExt = (Math.sin(t / 1600) * 0.5 + 0.5) * robot.config.lift.maxHeight * 0.6;
      robot.aimLift = robot.rig && Math.sin(t / 1500) > 0 ? 26 : 0; robot.intakeOn = Math.sin(t / 1500) < -0.2; robot.syncMesh(dt);
      const H = Math.max(10, robot.config.height);
      cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + H * 0.3, Math.cos(yaw) * Math.cos(pitch) * dist);
      cam.lookAt(0, H * 0.45, 0);
      renderer.render(scene, cam);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    let px = 0, py = 0;
    canvas.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!dragging) return; yaw -= (e.clientX - px) * 0.01; pitch = Math.max(0.05, Math.min(1.3, pitch + (e.clientY - py) * 0.006)); px = e.clientX; py = e.clientY; idle = 0; });
    canvas.addEventListener('pointerup', () => { dragging = false; idle = 0; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(32, Math.min(110, dist + e.deltaY * 0.05)); }, { passive: false });
  } else body.querySelector('.rs-view').innerHTML = '<p class="small">3D preview needs WebGL.</p>';
  function stop() { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; } }

  /* ---------- cards and the chosen robot ---------- */
  const show = () => {
    const r = list.find(x => x.id === pick) || list[0], p = presetInfo(r.id), inUse = r.id === activeRobotId();
    if (robot) robot.applyConfig(r);
    info.innerHTML = `<h3>${esc(r.name)}</h3><p class="rs-type">${esc(p ? p.type : r.id === 'default' ? 'All-round practice robot' : 'Your robot')}</p>
      <p class="small">${esc(p ? p.about : r.id === 'default' ? 'A balanced 17.5 in robot with an intake and an outtake. A good place to start.' : 'Made by you in Robot setup.')}</p>
      ${bar('Top speed', r.maxSpeed, 80, 'in/s')}${bar('Acceleration', r.accel, 260, 'in/s²')}${bar('Turning', r.turnSpeed, 300, '°/s')}${bar('Weight', r.weight, 45, 'lb')}
      <p class="small">${r.width} × ${r.length} in, ${r.height} in tall · ${mechs(r).join(' · ')}</p>
      ${isBuiltIn(r.id) && r.id !== 'default' ? '<p class="small" style="color:var(--mute)">Made up for this simulator. It is not a CAD model of a real robot, and the numbers are simulator stats, not real measurements.</p>' : ''}
      ${practise ? `<label class="rs-drill">What to practise <select data-rs="drill">${DRILLS.map(([v, t]) => `<option value="${v}" ${v === drill ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}
      <div class="row wrap" style="gap:8px">${practise ? '<button type="button" class="primary" data-rs="use">Practise with this bot</button>' : `<button type="button" class="primary" data-rs="use" ${inUse ? 'disabled' : ''}>${inUse ? '✓ Driving this robot' : 'Drive this robot'}</button>`}<button type="button" data-rs="edit">${isBuiltIn(r.id) ? 'Make my own version…' : 'Edit…'}</button></div>`;
    info.querySelector('[data-rs="use"]').onclick = () => { setActiveRobot(r.id); if (practise) return practise(drill); toast(`Now driving: ${r.name}`, 'ok'); show(); };
    if (practise) info.querySelector('[data-rs="drill"]').onchange = e => { drill = e.target.value; };
    info.querySelector('[data-rs="edit"]').onclick = () => { m.close(); openRobotEditor({ id: r.id }); };
    listBox.innerHTML = list.map(x => { const q = presetInfo(x.id); return `<button type="button" role="option" class="rs-card ${x.id === pick ? 'on' : ''}" aria-selected="${x.id === pick}" data-id="${esc(x.id)}" style="--c:${esc(x.color)}">
      <b>${esc(x.name.replace(' (default)', ''))}</b><small>${esc(q ? q.type : x.id === 'default' ? 'Practice robot' : 'Your robot')}${x.id === activeRobotId() ? ' · in use' : ''}</small></button>`; }).join('');
    listBox.querySelectorAll('.rs-card').forEach(b => b.onclick = () => { pick = b.dataset.id; show(); });
  };
  const m = modal(practise ? 'Practise your bot' : 'Choose your robot', body, { wide: true, onClose: stop });
  m.root.querySelector('.modal').classList.add('rs-modal');
  window.addEventListener('sim-robot', () => { list = loadRobots(); }, { once: true });
  show();
  return m;
}
