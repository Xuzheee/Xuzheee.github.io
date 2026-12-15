import * as THREE from 'three';
import type { SandboxHoloController } from './plinth-and-holo';
import {
  type TownMaterialsBundle,
  addChineseEaveCrown,
  bx,
  canvasTex,
} from './shared';

export interface MoriMechaBayController {
  click: () => void;
  tip: () => string;
  update: (t: number, dt: number, nightK: number, hoveredKey: string | null) => void;
}

export function buildMoriMechaBay(
  scene: THREE.Scene,
  camera: THREE.Camera,
  wrap: HTMLElement,
  bubble: HTMLElement,
  tb: TownMaterialsBundle,
  holo: SandboxHoloController,
  pickables: THREE.Object3D[]
): MoriMechaBayController {
  const { M } = tb;

  const CX = 10.92;
  const CY = 2.0;
  const CZ = -5.38;

  const bayRoot = new THREE.Group();
  bayRoot.userData.key = 'mori01';
  bayRoot.position.set(CX, CY, CZ);
  scene.add(bayRoot);

  // =========================================================================
  // 1. Heavy-Industry Hangar Berth Deck + Hazard Apron (BAY-01 整备地台)
  // =========================================================================
  bx(-1.12, 1.12, 0, 0.14, -1.02, 1.04, M.mechaFrame, bayRoot);
  // Front & side diagonal hazard warning strips
  bx(-1.14, 1.14, 0.02, 0.145, 0.88, 1.06, M.hazard, bayRoot);
  bx(-1.14, -0.98, 0.02, 0.145, -0.95, 0.88, M.hazard, bayRoot);
  bx(0.98, 1.14, 0.02, 0.145, -0.95, 0.88, M.hazard, bayRoot);

  // Recessed octagonal reactor induction ring under MORI-01's feet
  const deckRingMat = new THREE.MeshBasicMaterial({
    color: 0xffbe55,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const deckRing = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.66, 8), deckRingMat);
  deckRing.rotation.x = -Math.PI / 2;
  deckRing.position.set(0, 0.15, 0.04);
  bayRoot.add(deckRing);

  // Deck Stencil Plate ("BAY-01 // MORI-01")
  const deckTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#1b1e24';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffbe55';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f5efe4';
    g.font = '800 24px Switzer, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BAY-01 // MORI-01', w / 2, h / 2 + 1);
  });
  const deckLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.28),
    new THREE.MeshBasicMaterial({ map: deckTex })
  );
  deckLabel.rotation.x = -Math.PI / 2;
  deckLabel.position.set(0, 0.148, 0.72);
  bayRoot.add(deckLabel);

  // =========================================================================
  // 2. Open-Front Neo-Chinese Flying-Eave Gantry Frame (飞檐龙门整备格纳架)
  // =========================================================================
  for (const s of [-1, 1]) {
    const gx = s * 0.96;
    // Main vertical steel lattice tower + diagonal rear brace
    bx(gx - 0.09, gx + 0.09, 0.14, 3.05, -0.35, -0.15, M.mechaFrame, bayRoot);
    bx(gx - 0.06, gx + 0.06, 0.14, 2.85, -0.82, -0.68, M.mechaFrame, bayRoot);
    // Horizontal catwalk tie-bars
    for (const ty of [1.15, 2.05, 2.82]) {
      bx(gx - 0.07, gx + 0.07, ty, ty + 0.06, -0.82, -0.15, M.bronzeDark, bayRoot);
    }
    // Vermilion hydraulic base cylinders
    const baseCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.68, 8), M.mechaRed);
    baseCyl.position.set(gx, 0.48, -0.02);
    baseCyl.rotation.x = -0.22;
    bayRoot.add(baseCyl);
  }

  // Overhead rear gantry bridge beam + Neo-Chinese Flying-Eave Crown!
  bx(-1.08, 1.08, 2.86, 3.06, -0.86, -0.1, M.mechaFrame, bayRoot);
  addChineseEaveCrown(bayRoot, -1.08, 1.08, 3.06, -0.88, -0.08, tb, M.amberCore);

  // Articulated Maintenance Manipulator Arms (左右机械整备检修臂)
  const gantryArms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(s * 0.92, 1.92, -0.22);
    bayRoot.add(armPivot);

    bx(s > 0 ? -0.36 : 0, s > 0 ? 0 : 0.36, -0.04, 0.04, -0.04, 0.04, M.bronze, armPivot);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.16), M.mechaFrame);
    claw.position.set(-s * 0.36, 0, 0.1);
    armPivot.add(claw);
    const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), M.jade);
    tipLight.position.set(-s * 0.38, 0, 0.19);
    armPivot.add(tipLight);
    gantryArms.push(armPivot);
  }

  // Vertical Reciprocating Holographic Laser Scanner Ring (升降全息激光巡检环)
  const scanRingGroup = new THREE.Group();
  scanRingGroup.position.set(0, 1.4, 0.02);
  bayRoot.add(scanRingGroup);

  const scanRingMat = new THREE.MeshBasicMaterial({
    color: 0x3be3ff,
    transparent: true,
    opacity: 0.78,
    toneMapped: false,
  });
  const scanTorus = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.018, 6, 8), scanRingMat);
  scanTorus.rotation.x = Math.PI / 2;
  scanRingGroup.add(scanTorus);

  const scanVeilMat = new THREE.MeshBasicMaterial({
    color: 0x3be3ff,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const scanVeil = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.22, 8, 1, true), scanVeilMat);
  scanRingGroup.add(scanVeil);

  // =========================================================================
  // 3. Sculpted 3D MORI-01 Mecha (还原顶栏 M-Crest 头标与首屏十字琥珀炉心机体)
  // =========================================================================
  const mech = new THREE.Group();
  mech.position.set(0, 0.14, 0.04);
  mech.rotation.y = -0.14;
  bayRoot.add(mech);

  // --- A) Bipedal Armored Legs & Sabaton Boots ---
  for (const s of [-1, 1]) {
    const lx = s * 0.26;
    // Sabaton foot: charcoal sole + vermilion armored toe + ivory ankle guard
    bx(lx - 0.13, lx + 0.13, 0, 0.09, -0.16, 0.24, M.mechaFrame, mech);
    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.22), M.mechaRed);
    toe.position.set(lx, 0.1, 0.13);
    toe.rotation.x = 0.18;
    toe.castShadow = true;
    mech.add(toe);

    // Shin greave armor (ivory outer shell + vermilion knee spike + bronze hydraulic piston)
    bx(lx - 0.12, lx + 0.12, 0.12, 0.66, -0.11, 0.12, M.mechaIvory, mech);
    bx(lx - 0.08, lx + 0.08, 0.2, 0.58, 0.12, 0.155, M.mechaRed, mech);
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), M.mechaRed);
    knee.position.set(lx, 0.68, 0.13);
    knee.rotation.x = -0.2;
    knee.castShadow = true;
    mech.add(knee);

    // Charcoal knee joint & upper thigh frame
    bx(lx - 0.09, lx + 0.09, 0.64, 1.04, -0.09, 0.09, M.mechaFrame, mech);
    bx(lx - 0.11, lx + 0.11, 0.78, 1.0, -0.06, 0.11, M.mechaIvory, mech);
  }

  // --- B) Pelvis & Skirt Armor ---
  bx(-0.36, 0.36, 1.0, 1.18, -0.14, 0.14, M.mechaFrame, mech);
  bx(-0.11, 0.11, 0.94, 1.2, 0.12, 0.2, M.mechaRed, mech); // Central V-codpiece
  for (const s of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), M.mechaIvory);
    skirt.position.set(s * 0.23, 1.06, 0.16);
    skirt.rotation.z = -s * 0.16;
    mech.add(skirt);
  }
  // Waist hydraulic core
  bx(-0.24, 0.24, 1.18, 1.34, -0.12, 0.12, M.mechaFrame, mech);

  // --- C) Torso Shell, High Winged Shoulder Pauldrons & Cross Reactor Core ---
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.34, 0);
  mech.add(upperBody);

  // Broad vermilion chest armor + ivory collar deck (matches c6/torso.webp!)
  bx(-0.42, 0.42, 0, 0.48, -0.2, 0.22, M.mechaRed, upperBody);
  bx(-0.26, 0.26, 0.42, 0.52, -0.14, 0.2, M.mechaIvory, upperBody);

  // Iconic High Swept Wing-Fins behind shoulders (c6/torso.webp dorsal wings!)
  for (const s of [-1, 1]) {
    const dorsalWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.26), M.mechaRed);
    dorsalWing.position.set(s * 0.32, 0.56, -0.1);
    dorsalWing.rotation.z = -s * 0.24;
    dorsalWing.rotation.x = -0.2;
    dorsalWing.castShadow = true;
    upperBody.add(dorsalWing);

    const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.06), M.amberCore);
    wingTrim.position.set(s * 0.36, 0.58, 0.03);
    wingTrim.rotation.z = -s * 0.24;
    wingTrim.rotation.x = -0.2;
    upperBody.add(wingTrim);
  }

  // Dark octagonal chest reactor aperture + Glowing Amber Cross Core ('+' 十字琥珀炉心)!
  const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), M.mechaFrame);
  aperture.rotation.x = Math.PI / 2;
  aperture.position.set(0, 0.23, 0.215);
  upperBody.add(aperture);

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffbe55, toneMapped: false });
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.02), coreMat);
  crossH.position.set(0, 0.23, 0.252);
  upperBody.add(crossH);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.02), coreMat);
  crossV.position.set(0, 0.23, 0.252);
  upperBody.add(crossV);

  const coreHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff9d3b,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const coreHalo = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.28, 16), coreHaloMat);
  coreHalo.position.set(0, 0.23, 0.256);
  upperBody.add(coreHalo);

  // --- D) Articulated Gauntlet Arms ---
  const armPivots: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.54, 0.38, 0);
    upperBody.add(sh);

    // Sloped Pauldron Shoulder Armor
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), M.mechaRed);
    pauldron.position.set(s * 0.04, 0.05, 0);
    pauldron.rotation.z = -s * 0.22;
    pauldron.castShadow = true;
    sh.add(pauldron);
    bx(s > 0 ? -0.08 : -0.16, s > 0 ? 0.16 : 0.08, 0.16, 0.2, -0.15, 0.15, M.mechaIvory, sh);

    // Charcoal upper arm + Heavy Vermilion/Ivory Forearm Gauntlet
    bx(-0.07, 0.07, -0.28, -0.02, -0.07, 0.07, M.mechaFrame, sh);
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.28, 0.04);
    forearm.rotation.x = -0.32;
    sh.add(forearm);

    bx(-0.11, 0.11, -0.34, 0.02, -0.11, 0.12, M.mechaRed, forearm);
    bx(-0.09, 0.09, -0.38, -0.32, -0.09, 0.1, M.mechaFrame, forearm);
    // Glowing jade energy blade strip on outer gauntlet
    bx(s > 0 ? 0.11 : -0.13, s > 0 ? 0.13 : -0.11, -0.28, -0.04, 0.02, 0.06, M.jade, forearm, false);

    armPivots.push(sh);
  }

  // --- E) Signature M-Crest Helmet Head (mori-mark-b.webp + c6/head.webp) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.03);
  upperBody.add(headGroup);

  // Neck piston + Ivory face mask
  bx(-0.08, 0.08, -0.18, -0.06, -0.08, 0.08, M.mechaFrame, headGroup);
  bx(-0.18, 0.18, -0.1, 0.16, -0.16, 0.16, M.mechaIvory, headGroup);

  // Visor eye cavity + Glowing Angular Visor Eyes
  bx(-0.19, 0.19, 0.01, 0.09, 0.12, 0.175, M.mechaFrame, headGroup);
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xffbe55, toneMapped: false });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.02), visorMat);
    eye.position.set(s * 0.09, 0.052, 0.178);
    eye.rotation.z = -s * 0.2;
    headGroup.add(eye);

    // Vermilion M-helmet cheek guards & deep central V-crown
    bx(s > 0 ? 0.16 : -0.24, s > 0 ? 0.24 : -0.16, -0.12, 0.22, -0.17, 0.17, M.mechaRed, headGroup);
    const mSlope = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.28), M.mechaRed);
    mSlope.position.set(s * 0.09, 0.18, 0);
    mSlope.rotation.z = -s * 0.48;
    headGroup.add(mSlope);

    // Golden V-Fin Brow Crest (c6/head.webp)
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.04), coreMat);
    vFin.position.set(s * 0.13, 0.15, 0.185);
    vFin.rotation.z = s * 0.36;
    headGroup.add(vFin);

    // Tall vertical M-Crest side antennae with charcoal tips!
    bx(s > 0 ? 0.19 : -0.245, s > 0 ? 0.245 : -0.19, 0.22, 0.42, -0.05, 0.05, M.mechaRed, headGroup);
    const antTip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, 0.065), M.mechaFrame);
    antTip.position.set(s * 0.22, 0.48, 0);
    headGroup.add(antTip);
  }

  // Generous invisible raycast collider covering MORI-01 & Gantry
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 3.1, 1.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 1.55, 0);
  bayRoot.add(hitBox);
  bayRoot.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) pickables.push(m);
  });

  // =========================================================================
  // 4. Reactor Ignition Overdrive Sequence & Audio Feedback
  // =========================================================================
  let overdriveTimer = 0;
  let bubbleUntil = 0;
  let actx: AudioContext | null = null;

  function playIgnitionChord() {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx = actx || new Ctx();
      const t0 = actx.currentTime;
      [220, 330, 440, 660].forEach((freq, i) => {
        const osc = actx!.createOscillator();
        const gain = actx!.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        const ts = t0 + i * 0.055;
        osc.frequency.setValueAtTime(freq * 0.75, ts);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, ts + 0.24);
        gain.gain.setValueAtTime(0.0001, ts);
        gain.gain.exponentialRampToValueAtTime(0.038, ts + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ts + 0.34);
        osc.connect(gain).connect(actx!.destination);
        osc.start(ts);
        osc.stop(ts + 0.36);
      });
    } catch {
      // Ignore autoplay blocks
    }
  }

  function click() {
    overdriveTimer = 3.2;
    playIgnitionChord();
    holo.triggerPulse(CX, CZ, 'overdrive');
    bubble.dataset.owner = 'mori01';
    bubble.textContent = 'BAY-01 // MORI-01 炉心输出 100% · 全域扫描过载！';
    bubble.classList.add('show');
    bubbleUntil = performance.now() + 2900;
  }

  function tip() {
    return overdriveTimer > 0
      ? 'MORI-01 · 炉心过载扫描中 (OUTPUT 100%)'
      : 'BAY-01 // MORI-01 机甲格纳库 · 点击触发炉心点火';
  }

  const idleCoreCol = new THREE.Color(0xffb84d);
  const overdriveCoreCol = new THREE.Color(0xfff4d4);
  const jadeScanCol = new THREE.Color(0x3be3ff);
  const overdriveScanCol = new THREE.Color(0xff6242);

  function update(t: number, dt: number, nightK: number, hoveredKey: string | null) {
    if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);
    const od = Math.min(1, overdriveTimer / 0.6);
    const isHot = hoveredKey === 'mori01' || od > 0.01;

    // Breathing upper torso + active ignition stance
    const lift = od * 0.06 + Math.sin(t * 2.1) * 0.012;
    upperBody.position.y = 1.34 + lift;
    headGroup.rotation.x = -0.06 + od * 0.1;
    headGroup.rotation.y = Math.sin(t * 0.85) * 0.12 * (1 - od);

    // Gauntlet arms swing into launch readiness during overdrive
    armPivots.forEach((sh, idx) => {
      const s = idx === 0 ? -1 : 1;
      sh.rotation.z = s * (0.06 + od * 0.22);
      sh.rotation.x = -od * 0.38;
    });

    // Maintenance manipulator arms swing clear during ignition
    gantryArms.forEach((ga, idx) => {
      const s = idx === 0 ? -1 : 1;
      ga.rotation.y = s * (od * 0.65 + Math.sin(t * 1.6 + idx) * 0.06);
    });

    // Laser scanner ring glides up & down MORI-01
    const scanSpeed = od > 0.05 ? 5.2 : 1.25;
    const scanPhase = 0.5 + 0.5 * Math.sin(t * scanSpeed);
    scanRingGroup.position.y = 0.32 + scanPhase * 2.35;
    scanRingGroup.rotation.y = t * (0.8 + od * 3.0);

    scanRingMat.color.copy(jadeScanCol).lerp(overdriveScanCol, od);
    scanVeilMat.color.copy(jadeScanCol).lerp(overdriveScanCol, od);
    scanVeilMat.opacity = (isHot ? 0.24 : 0.1) + 0.1 * nightK + od * 0.18;

    // Cross Reactor Core & Visor Eyes intensity
    coreMat.color.copy(idleCoreCol).lerp(overdriveCoreCol, od);
    visorMat.color.copy(idleCoreCol).lerp(overdriveCoreCol, od);
    coreHaloMat.opacity = 0.22 + 0.25 * nightK + od * 0.45 + Math.sin(t * 6) * 0.05;
    coreHalo.scale.setScalar(1 + od * 0.38);
    deckRingMat.opacity = 0.42 + 0.32 * nightK + od * 0.25;
    deckRing.rotation.z = t * (0.4 + od * 1.8);

    // Update speech/telemetry bubble screen projection when owned by MORI-01
    if (bubble.dataset.owner === 'mori01' && bubble.classList.contains('show')) {
      if (performance.now() > bubbleUntil) {
        bubble.classList.remove('show');
      } else {
        const v = new THREE.Vector3(CX, CY + 3.45, CZ);
        v.project(camera);
        const r = wrap.getBoundingClientRect();
        bubble.style.transform = `translate(${(v.x * 0.5 + 0.5) * r.width}px,${(-v.y * 0.5 + 0.5) * r.height}px) translate(-50%,-100%)`;
      }
    }
  }

  return { click, tip, update };
}
