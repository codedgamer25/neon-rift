import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AttackTokenPool,
  COMBAT_GODS_SWORD_COMBO,
  COMBAT_GODS_SWORD_SPECIALS,
  DODGE_COST,
  MAX_SWORD_WAVES,
  OPERATIVE_SKINS,
  OVERDRIVE_COST,
  computeArcHit,
  computeBarrelBlast,
  computeScoreRank,
  consumeQte,
  consumeSwordWave,
  createInitialComboState,
  createInitialPgrState,
  findOrbCluster,
  getOperativeCombo,
  getOperativeSpecial,
  grantOrbOnBasicHit,
  pingSignalOrb,
  resolveDefensiveHit,
  stepComboState,
  stepPgrState,
  triggerAttack,
  tryConsumeDodge,
  tryTriggerMatrix,
} from './combatLogic';
import type { OperativeSkinId } from './types';

test('Combat Gods 6-hit grounded swordplay combo chains cleanly and resets after guard-breaker finisher', () => {
  const state = createInitialComboState();
  const opts = { isAirborne: false, isDashing: false, energy: 0 };

  const names: string[] = [];
  for (let i = 0; i < 6; i++) {
    const res = triggerAttack(state, 'light', opts);
    assert.ok(res.started, `Hit ${i + 1} should start`);
    names.push(res.started.name);
    // Advance past full attack duration
    stepComboState(state, res.started.duration + 0.01, opts);
  }

  assert.deepEqual(
    names,
    COMBAT_GODS_SWORD_COMBO.map((c) => c.name),
  );
  // After 6th hit finisher, cooldown prevents instant spam until elapsed
  assert.equal(state.step, 0);
  assert.ok(state.cooldownTimer > 0);
});

test('Input buffering during late swing chains seamlessly on recovery', () => {
  const state = createInitialComboState();
  const opts = { isAirborne: false, isDashing: false, energy: 0 };

  const first = triggerAttack(state, 'light', opts);
  assert.equal(first.started?.id, 'combo_1');

  // Press light again mid-swing (before 72% mark)
  const dur1 = first.started!.duration;
  stepComboState(state, dur1 * 0.35, opts);
  const mid = triggerAttack(state, 'light', opts);
  assert.equal(mid.started, null);
  assert.equal(state.bufferedKind, 'light');

  // Step past 72% recovery cancel threshold
  const chained = stepComboState(state, dur1 * 0.42, opts);
  assert.equal(chained.started?.id, 'combo_2');
});

test('Overdrive requires 50 energy and spends exact cost', () => {
  const state = createInitialComboState();
  const low = triggerAttack(state, 'overdrive', {
    isAirborne: false,
    isDashing: false,
    energy: OVERDRIVE_COST - 1,
  });
  assert.equal(low.started, null);
  assert.equal(low.energySpent, 0);

  const ready = triggerAttack(state, 'overdrive', {
    isAirborne: false,
    isDashing: false,
    energy: OVERDRIVE_COST,
  });
  assert.equal(ready.started?.id, 'overdrive');
  assert.equal(ready.energySpent, OVERDRIVE_COST);
});

test('Heavy attack selects Helm Breaker while airborne and Dash Strike on ground', () => {
  const airState = createInitialComboState();
  const air = triggerAttack(airState, 'heavy', {
    isAirborne: true,
    isDashing: false,
    energy: 0,
  });
  assert.equal(air.started?.id, 'helm_breaker');

  const groundState = createInitialComboState();
  const ground = triggerAttack(groundState, 'heavy', {
    isAirborne: false,
    isDashing: true,
    energy: 0,
  });
  assert.equal(ground.started?.id, 'dash_strike');
});

test('resolveDefensiveHit distinguishes Perfect Parry, Block, and Unblocked Hit', () => {
  const parry = resolveDefensiveHit(30, true, 0.12);
  assert.equal(parry.outcome, 'parry');
  assert.equal(parry.damageTaken, 0);
  assert.equal(parry.reflectProjectile, true);
  assert.ok(parry.energyGained >= 20);

  const block = resolveDefensiveHit(30, true, 0.45);
  assert.equal(block.outcome, 'block');
  assert.ok(block.damageTaken > 0 && block.damageTaken < 30);
  assert.equal(block.reflectProjectile, false);

  const hit = resolveDefensiveHit(30, false, 0);
  assert.equal(hit.outcome, 'hit');
  assert.equal(hit.damageTaken, 30);
});

test('computeArcHit checks directional cone and radial 360 swings', () => {
  // Attacker facing +Z (yaw = 0)
  const inFront = computeArcHit({ x: 0, z: 0 }, 0, { x: 0, z: 3.2 }, 4.0, Math.PI * 0.4);
  assert.equal(inFront.hit, true);

  const behind = computeArcHit({ x: 0, z: 0 }, 0, { x: 0, z: -3.2 }, 4.0, Math.PI * 0.4);
  assert.equal(behind.hit, false);

  const radialBehind = computeArcHit({ x: 0, z: 0 }, 0, { x: 0, z: -3.2 }, 4.0, Math.PI);
  assert.equal(radialBehind.hit, true);

  const outOfRange = computeArcHit({ x: 0, z: 0 }, 0, { x: 0, z: 8.5 }, 4.0, Math.PI);
  assert.equal(outOfRange.hit, false);
});

test('computeBarrelBlast applies falloff damage and excludes distant actors', () => {
  const results = computeBarrelBlast(
    { x: 0, z: 0 },
    [
      { id: 'close', pos: { x: 1, z: 0 } },
      { id: 'edge', pos: { x: 6, z: 0 } },
      { id: 'safe', pos: { x: 12, z: 0 } },
    ],
    7.0,
    100,
  );
  assert.equal(results.length, 2);
  assert.equal(results[0].id, 'close');
  assert.equal(results[1].id, 'edge');
  assert.ok(results[0].damage > results[1].damage);
});

test('AttackTokenPool limits simultaneous crowd attackers cleanly', () => {
  const pool = new AttackTokenPool(2);
  assert.equal(pool.acquire('e1'), true);
  assert.equal(pool.acquire('e2'), true);
  assert.equal(pool.acquire('e3'), false);
  pool.release('e1');
  assert.equal(pool.acquire('e3'), true);
  assert.equal(pool.activeCount(), 2);
});

test('computeScoreRank grades victory performance accurately', () => {
  assert.equal(
    computeScoreRank({ victory: true, score: 4200, maxCombo: 15, parryCount: 3, elapsedSec: 70 }),
    'S',
  );
  assert.equal(
    computeScoreRank({ victory: false, score: 5000, maxCombo: 20, parryCount: 5, elapsedSec: 30 }),
    'C',
  );
});

test('Combat Gods swordplay specs define draw cuts, horiz-to-diag scissor, sakate spin, lunge thrust, and grounded guard-breaker', () => {
  const drawCut = COMBAT_GODS_SWORD_COMBO[0];
  const horizDiag = COMBAT_GODS_SWORD_COMBO[1];
  const sakateSpin = COMBAT_GODS_SWORD_COMBO[2];
  const lungeThrust = COMBAT_GODS_SWORD_COMBO[3];
  const iaidoFlurry = COMBAT_GODS_SWORD_COMBO[4];
  const guardBreaker = COMBAT_GODS_SWORD_COMBO[5];

  assert.equal(drawCut.poseStyle, 'cg_sword_draw_cut');
  assert.equal(horizDiag.multiHits, 2);
  assert.equal(sakateSpin.poseStyle, 'cg_sword_sakate_spin');
  assert.equal(sakateSpin.multiHits, 2);
  assert.equal(sakateSpin.isRadial ?? false, false);
  assert.ok(sakateSpin.halfArcRad < Math.PI);
  assert.equal(lungeThrust.poseStyle, 'cg_sword_lunge_thrust');
  assert.equal(iaidoFlurry.multiHits, 2);
  assert.equal(guardBreaker.poseStyle, 'cg_sword_guard_breaker');
  assert.equal(guardBreaker.guardDamage, 100);
  assert.equal(guardBreaker.wallSend, true);
  assert.equal(guardBreaker.launchUp ?? 0, 0);
  assert.ok((COMBAT_GODS_SWORD_SPECIALS.dash_strike.blinkDistance ?? 0) >= 2.5);
});

test('PGR Signal Orb clustering caps at 3 adjacent orbs and collapses queue for chain matches', () => {
  const pgr = createInitialPgrState(['red', 'blue', 'blue', 'blue', 'red', 'red']);
  // Ping the middle blue cluster (indices 1..3) -> 3-Ping!
  const blueCluster = findOrbCluster(pgr.orbs, 2);
  assert.deepEqual(blueCluster, { start: 1, end: 3, count: 3 });

  const ping1 = pingSignalOrb(pgr, 2, () => 0.1);
  assert.equal(ping1?.effectivePing, 3);
  assert.equal(ping1?.consumedCount, 3);
  assert.equal(pgr.coreStep, 1);

  // Remaining orbs collapsed to ['red', 'red', 'red'] — forming a brand-new 3-Ping!
  assert.deepEqual(
    pgr.orbs.map((o) => o.color),
    ['red', 'red', 'red'],
  );

  // Pinging that collapsed red 3-cluster ignites Core Passive Sword Wave Mode & activates VANGUARD-7 QTE!
  const ping2 = pingSignalOrb(pgr, 0, () => 0.5);
  assert.equal(ping2?.effectivePing, 3);
  assert.equal(ping2?.triggeredCorePassive, true);
  assert.equal(ping2?.activatedQte, 'vanguard');
  assert.equal(pgr.swordWaves, MAX_SWORD_WAVES);
  assert.equal(pgr.qteRedTimer > 0, true);
  assert.equal(pgr.orbs.length, 2); // +2 refunded bonus orbs on Core Passive ignition!
});

test('PGR Matrix EX-Dodge turns any single Signal Orb into a guaranteed 3-Ping', () => {
  const pgr = createInitialPgrState(['red', 'yellow', 'blue']);
  assert.equal(tryConsumeDodge(pgr), true);
  assert.equal(pgr.dodgeGauge, 100 - DODGE_COST);

  // EX-Dodge triggers Matrix & refunds dodge cost
  assert.equal(tryTriggerMatrix(pgr), true);
  assert.equal(pgr.matrixTimer > 0, true);
  assert.equal(pgr.matrixPingAvailable, true);
  assert.equal(pgr.dodgeGauge, 100);

  // Tapping lone Yellow orb at index 1 spends only 1 orb but fires a full 3-Ping + activates KENSEI-BOT QTE!
  const res = pingSignalOrb(pgr, 1);
  assert.equal(res?.wasMatrixPing, true);
  assert.equal(res?.consumedCount, 1);
  assert.equal(res?.effectivePing, 3);
  assert.equal(res?.activatedQte, 'automaton');
  assert.equal(pgr.matrixPingAvailable, false);
  assert.equal(pgr.orbs.length, 2);
});

test('PGR Core Passive Sword Waves, Basic Hit Orb Generation, QTE consumption, and Regen work cleanly', () => {
  const pgr = createInitialPgrState(['red']);
  // 2 basic hits grant 1 Signal Orb
  assert.equal(grantOrbOnBasicHit(pgr, () => 0.8), null);
  const gained = grantOrbOnBasicHit(pgr, () => 0.8);
  assert.ok(gained);
  assert.equal(pgr.orbs.length, 2);

  // Sword wave consumption
  pgr.swordWaves = 2;
  assert.equal(consumeSwordWave(pgr), true);
  assert.equal(pgr.swordWaves, 1);
  assert.equal(consumeSwordWave(pgr), true);
  assert.equal(consumeSwordWave(pgr), false);

  // QTE consumption & Dodge regen
  pgr.qteRedTimer = 4;
  assert.equal(consumeQte(pgr, 'vanguard'), true);
  assert.equal(consumeQte(pgr, 'vanguard'), false);

  pgr.dodgeGauge = 50;
  stepPgrState(pgr, 1.0);
  assert.ok(pgr.dodgeGauge > 70);
});

test('All 6 operatives have unique weapons, stances, target heights, and share the unified 6-hit Combat Gods swordplay chain', () => {
  const ids = Object.keys(OPERATIVE_SKINS) as OperativeSkinId[];
  assert.equal(ids.length, 6);

  const weapons = new Set(ids.map((id) => OPERATIVE_SKINS[id].weaponType));
  const stances = new Set(ids.map((id) => OPERATIVE_SKINS[id].stanceProfile));
  const heights = new Set(ids.map((id) => OPERATIVE_SKINS[id].targetHeight));

  assert.equal(weapons.size, 6);
  assert.equal(stances.size, 6);
  assert.equal(heights.size, 6);

  for (const id of ids) {
    const chain = getOperativeCombo(id);
    assert.equal(chain.length, 6);
    assert.deepEqual(
      chain.map((m) => m.poseStyle),
      COMBAT_GODS_SWORD_COMBO.map((m) => m.poseStyle),
    );

    const state = createInitialComboState();
    const opts = { isAirborne: false, isDashing: false, energy: 0, skinId: id };
    const triggeredNames: string[] = [];
    for (let i = 0; i < 6; i++) {
      const res = triggerAttack(state, 'light', opts);
      assert.ok(res.started, `${id} hit ${i + 1} should trigger`);
      triggeredNames.push(res.started.name);
      stepComboState(state, res.started.duration + 0.02, opts);
    }
    assert.deepEqual(
      triggeredNames,
      chain.map((m) => m.name),
    );
  }

  assert.ok(getOperativeCombo('vanguard')[0].reach > getOperativeCombo('raikiri')[0].reach);
  assert.ok((getOperativeCombo('automaton')[5].armorDamage ?? 0) > (getOperativeCombo('raikiri')[5].armorDamage ?? 0));
});

test('Operative sword specials map cleanly to Combat Gods swordplay choreography', () => {
  for (const id of ['shibu', 'vita', 'raikiri'] as const) {
    assert.equal(getOperativeSpecial(id, 'dash_strike').poseStyle, 'cg_sword_draw_cut');
    assert.equal(getOperativeSpecial(id, 'rising_slash').poseStyle, 'cg_sword_horiz_diag');
    assert.equal(getOperativeSpecial(id, 'spin_slash').poseStyle, 'cg_sword_sakate_spin');
    assert.equal(getOperativeSpecial(id, 'helm_breaker').poseStyle, 'cg_sword_guard_breaker');
    assert.equal(getOperativeSpecial(id, 'counter_strike').poseStyle, 'cg_sword_lunge_thrust');
    assert.equal(getOperativeSpecial(id, 'overdrive').poseStyle, 'cg_sword_iaido_flurry');
  }
});

test('ZZZ attack kinematics exhibit compressed anticipation coil, hip-led kinetic whip, smear overshoot, and zanshin hold', async () => {
  const { sampleZzzAttackKinematics } = await import('./combatLogic');
  const iaiCoil = sampleZzzAttackKinematics(0.14, 'iai');
  assert.ok(iaiCoil.phase < -0.25, 'Anticipation must coil back into negative phase');
  assert.ok(iaiCoil.coilWeight > 0.7, 'Anticipation must compress hips/knees deeply');

  const agileStrikeMid = sampleZzzAttackKinematics(0.22, 'agile');
  assert.ok(
    agileStrikeMid.uTorso > agileStrikeMid.uWeapon,
    'Torso/hips must lead slightly ahead of blade during strike burst',
  );

  const strikePeak = sampleZzzAttackKinematics(0.42, 'iai');
  assert.ok(strikePeak.phase > 1.0, 'Strike peak must hit smear overshoot past 1.0');

  const heavySettle = sampleZzzAttackKinematics(1.0, 'heavy');
  assert.ok(
    heavySettle.phase >= 0.9 && heavySettle.phase < 1.0,
    'Heavy attack must recoil cleanly into Zanshin settle',
  );
  assert.ok(heavySettle.recoilHold > 0.9);
});

test('computeZzzPocketStep magnetically closes gap to locked target and prevents overshooting past melee pocket', async () => {
  const { computeZzzPocketStep, ZZZ_POCKET_STANDOFF } = await import('./combatLogic');

  // Target 4.8m ahead along -Z
  const stepFar = computeZzzPocketStep(
    { x: 0, z: 0 },
    Math.PI,
    { x: 0, z: -4.8, radius: 0.9 },
    14.0,
    0.28,
  );
  assert.ok(stepFar.snapZ < -1.5, 'Should snap forward along -Z toward distant locked target');
  assert.ok(stepFar.velZ < 0, 'Should continue stepping forward into pocket');
  assert.ok(Math.abs(stepFar.facingYaw - Math.PI) < 0.01);

  // Target already inside enclosed melee pocket (1.42m away)
  const stepInPocket = computeZzzPocketStep(
    { x: 0, z: 0 },
    Math.PI,
    { x: 0, z: -ZZZ_POCKET_STANDOFF, radius: 0.7 },
    16.0,
    0.28,
  );
  assert.equal(stepInPocket.inPocket, true);
  assert.equal(stepInPocket.velX, 0, 'Must zero forward velocity inside pocket so player never slides past enemy');
  assert.equal(stepInPocket.velZ, 0);
});

test('computeZzzComboContainment keeps enemies enclosed inside strike pocket on hits 1-5 and launches on hit 6', async () => {
  const { computeZzzComboContainment } = await import('./combatLogic');

  // Attacker at origin facing -Z (Math.PI), enemy drifting off to the side/back at (1.4, -2.9)
  const midCombo = computeZzzComboContainment(
    { x: 0, z: 0 },
    Math.PI,
    { x: 1.4, z: -2.9, radius: 0.85 },
    'combo_2',
    8.5,
  );
  assert.equal(midCombo.isFinisherLaunch, false);
  assert.ok(midCombo.pullX < 0, 'Should corral laterally drifting enemy back toward blade center X=0');
  assert.ok(midCombo.pullZ > 0, 'Should pull enemy inward toward ~1.6m strike pocket instead of pushing away');

  // 6th hit finisher breaks containment and launches outward
  const finisher = computeZzzComboContainment(
    { x: 0, z: 0 },
    Math.PI,
    { x: 0, z: -1.7, radius: 0.85 },
    'combo_6',
    16.0,
  );
  assert.equal(finisher.isFinisherLaunch, true);
  assert.ok(finisher.vz < -8.0, 'Finisher should launch enemy outward along -Z');
});

test('applyZzzDazeHit builds Daze to 100%, triggers Staggered state, and grants 1.5x Stagger damage multiplier', async () => {
  const { applyZzzDazeHit, ZZZ_STAGGER_DAMAGE_MULTIPLIER } = await import('./combatLogic');
  const dazeState = { daze: 0, maxDaze: 100, staggerTimer: 0 };

  const hit1 = applyZzzDazeHit(dazeState, 45);
  assert.equal(hit1.triggeredStagger, false);
  assert.equal(hit1.isStaggered, false);
  assert.equal(hit1.damageMultiplier, 1.0);
  assert.equal(dazeState.daze, 45);

  const hit2 = applyZzzDazeHit(dazeState, 65);
  assert.equal(hit2.triggeredStagger, true);
  assert.equal(hit2.isStaggered, true);
  assert.equal(hit2.damageMultiplier, ZZZ_STAGGER_DAMAGE_MULTIPLIER);
  assert.equal(dazeState.daze, 100);
  assert.ok(dazeState.staggerTimer > 3.5);
});

test('Combat Gods 6-hit hand-to-hand combo chains cleanly with multi-hit flurries, air launcher, and wall-send finisher', async () => {
  const { COMBAT_GODS_HAND_COMBO } = await import('./combatLogic');
  assert.equal(COMBAT_GODS_HAND_COMBO.length, 6);

  const state = createInitialComboState();
  const opts = {
    isAirborne: false,
    isDashing: false,
    energy: 0,
    skinId: 'raikiri' as OperativeSkinId,
    combatStyle: 'hand_to_hand' as const,
  };

  const triggeredIds: string[] = [];
  for (let i = 0; i < 6; i++) {
    const res = triggerAttack(state, 'light', opts);
    assert.ok(res.started, `Hand-to-hand hit ${i + 1} should start`);
    assert.equal(res.started.isHandToHand, true);
    triggeredIds.push(res.started.id);
    stepComboState(state, res.started.duration + 0.01, opts);
  }

  assert.deepEqual(triggeredIds, ['combo_1', 'combo_2', 'combo_3', 'combo_4', 'combo_5', 'combo_6']);
  assert.equal(COMBAT_GODS_HAND_COMBO[2].multiHits, 4); // Mach Fist Flurry
  assert.equal(COMBAT_GODS_HAND_COMBO[3].launchUp ?? 0, 0); // Standard combo steps remain strictly grounded
  assert.equal(COMBAT_GODS_HAND_COMBO[5].wallSend, true); // Gods Palm Cannon grounded wall-sender
});

test('computeCombatGodsHitstop quantizes freeze durations to exact 60 FPS frame steps', async () => {
  const { computeCombatGodsHitstop } = await import('./combatLogic');
  assert.equal(computeCombatGodsHitstop('flurry'), Number((2 / 60).toFixed(4)));
  assert.equal(computeCombatGodsHitstop('light'), Number((3 / 60).toFixed(4)));
  assert.equal(computeCombatGodsHitstop('heavy'), Number((5 / 60).toFixed(4)));
  assert.equal(computeCombatGodsHitstop('wall_bounce'), Number((6 / 60).toFixed(4)));
  assert.equal(computeCombatGodsHitstop('finisher'), Number((7 / 60).toFixed(4)));
  assert.equal(computeCombatGodsHitstop('parry'), Number((7 / 60).toFixed(4)));
});

test('executeDashCancel snaps out of active attack/recovery while preserving combo chain step', async () => {
  const { executeDashCancel } = await import('./combatLogic');
  const state = createInitialComboState();
  const opts = { isAirborne: false, isDashing: false, energy: 0, combatStyle: 'hand_to_hand' as const };

  triggerAttack(state, 'light', opts); // combo_1 -> step 1
  stepComboState(state, 0.08, opts); // mid-swing!
  assert.ok(state.activeAttack);

  const dc = executeDashCancel(state);
  assert.equal(dc.wasCancel, true);
  assert.equal(dc.preservedStep, 1);
  assert.equal(state.activeAttack, null);
  assert.equal(state.cooldownTimer, 0);
  assert.ok(state.comboWindowTimer >= 0.75);

  // Next light strike immediately continues into combo_2 (no reset!)
  const next = triggerAttack(state, 'light', opts);
  assert.equal(next.started?.id, 'combo_2');
});

test('computeDirectionalKnockback blends facing vector, lateral hook angle, input steer, and vertical launch', async () => {
  const { computeDirectionalKnockback } = await import('./combatLogic');
  // Facing +Z (yaw = 0) with strong right hook lateralBias & air launch
  const kb = computeDirectionalKnockback(0, 20, {
    lateralBias: 0.6,
    launchUp: 9.5,
    inputDir: { x: 1, z: 0 },
  });
  assert.ok(kb.vx > 8, 'Lateral hook + right input steer must push target strongly along +X');
  assert.ok(kb.vz > 10, 'Forward strike must still carry +Z momentum');
  assert.equal(kb.vy, 9.5);
});

test('resolveArenaWallBounce reflects high-speed launched targets off circular boundary with bonus damage, daze, and bounce cap', async () => {
  const { resolveArenaWallBounce, WALL_BOUNCE_MAX_PER_LAUNCH } = await import('./combatLogic');

  // Target blasted outward along +X past radius 18 at 22 m/s
  const bounce = resolveArenaWallBounce({ x: 18.6, z: 0 }, { vx: 22, vy: 0, vz: 2 }, 18, 0);
  assert.equal(bounce.bounced, true);
  assert.ok(Math.abs(bounce.clampedX - 18) < 0.01);
  assert.ok(bounce.vx < -10, 'Must violently rebound back toward center along -X');
  assert.equal(bounce.vy, 0, 'Grounded wall-bounce must rebound horizontally without popping target into the air');
  assert.ok(bounce.bonusDamage >= 30);
  assert.ok(bounce.bonusDaze >= 30);
  assert.equal(bounce.hitstopSec, Number((6 / 60).toFixed(4)));

  // Slow drift against wall does NOT trigger a wall-bounce
  const slow = resolveArenaWallBounce({ x: 18.4, z: 0 }, { vx: 4, vy: 0, vz: 0 }, 18, 0);
  assert.equal(slow.bounced, false);

  // Exceeding WALL_BOUNCE_MAX_PER_LAUNCH prevents infinite ping-pong
  const capped = resolveArenaWallBounce(
    { x: 18.6, z: 0 },
    { vx: 22, vy: 0, vz: 0 },
    18,
    WALL_BOUNCE_MAX_PER_LAUNCH,
  );
  assert.equal(capped.bounced, false);
});

test('Tight Combat Gods parry window enforces crisp 0.18s timing (parry inside, block outside)', async () => {
  const { PERFECT_PARRY_WINDOW_SEC } = await import('./combatLogic');
  assert.equal(PERFECT_PARRY_WINDOW_SEC, 0.18);

  const tightParry = resolveDefensiveHit(30, true, 0.15);
  assert.equal(tightParry.outcome, 'parry');

  const lateBlock = resolveDefensiveHit(30, true, 0.22);
  assert.equal(lateBlock.outcome, 'block');
});

test('1v1 Duel sector spawns a single Combat Gods Martial Rival in a tight arena', async () => {
  const { SECTORS } = await import('./combatLogic');
  const duel = SECTORS.duel_1v1;
  assert.ok(duel, 'duel_1v1 sector must exist');
  assert.equal(duel.isDuel, true);
  assert.equal(duel.bossArchetype, 'martial_rival');
  assert.equal(duel.waves.length, 1);
  assert.deepEqual(duel.waves[0].enemies, [{ archetype: 'martial_rival', count: 1 }]);
  assert.ok(duel.arenaRadius <= 14, '1v1 arena should stay compact for frequent wall-bounces');
});

test('Martial Rival defense uses the exact same tight 0.18s parry window as the player', async () => {
  const { createInitialRivalCombatState, resolveRivalDefense } = await import('./combatLogic');
  const rival = createInitialRivalCombatState();

  // Guard active within 0.18s -> Perfect Parry!
  rival.guardTimer = 0.24;
  rival.guardElapsed = 0.12;
  const parry = resolveRivalDefense(rival, 32);
  assert.equal(parry.outcome, 'parry');
  assert.equal(parry.damageTaken, 0);

  // Guard active past 0.18s -> Block
  rival.guardElapsed = 0.21;
  const block = resolveRivalDefense(rival, 32);
  assert.equal(block.outcome, 'block');
  assert.ok(block.damageTaken > 0 && block.damageTaken < 32);

  // Guard down -> clean hit
  rival.guardTimer = 0;
  const hit = resolveRivalDefense(rival, 32);
  assert.equal(hit.outcome, 'hit');
  assert.equal(hit.damageTaken, 32);
});

test('Martial Rival AI executes 6-hit hand-to-hand combo, mid-combo dash-cancel, reactive parry, counter palm, and gap-closing dash strike', async () => {
  const {
    COMBAT_GODS_HAND_COMBO,
    createInitialRivalCombatState,
    decideRivalCombatAction,
  } = await import('./combatLogic');

  // 1. Reactive tight parry guard when player swings nearby
  const rParry = createInitialRivalCombatState();
  rParry.parryCooldown = 0;
  rParry.decisionCooldown = 0;
  const guardDecision = decideRivalCombatAction(rParry, {
    dist: 3.1,
    playerAttacking: true,
    playerStunned: false,
    phase: 1,
    rng: () => 0.1,
  });
  assert.equal(guardDecision.action, 'parry_guard');

  // 2. Immediate Tiger Counter Palm after landing a Rival Perfect Parry
  const rCounter = createInitialRivalCombatState();
  rCounter.counterWindow = 0.6;
  const counterDecision = decideRivalCombatAction(rCounter, {
    dist: 3.2,
    playerAttacking: false,
    playerStunned: true,
    phase: 1,
    rng: () => 0.5,
  });
  assert.equal(counterDecision.action, 'counter_palm');
  assert.equal(counterDecision.spec?.id, 'counter_strike');
  assert.equal(counterDecision.spec?.wallSend, true);

  // 3. Mid-combo Dash-Cancel during step 2 recovery preserves comboStep!
  const rCancel = createInitialRivalCombatState();
  rCancel.comboStep = 2;
  rCancel.activeSpec = COMBAT_GODS_HAND_COMBO[1];
  rCancel.attackTimer = COMBAT_GODS_HAND_COMBO[1].duration * 0.72;
  rCancel.dashCooldown = 0;
  const cancelDecision = decideRivalCombatAction(rCancel, {
    dist: 3.0,
    playerAttacking: false,
    playerStunned: false,
    phase: 1,
    rng: () => 0.1,
  });
  assert.equal(cancelDecision.action, 'dash_cancel');
  assert.equal(cancelDecision.nextComboStep, 2);

  // 4. Gap-closing snap dash -> queued Vanish Snap Knee
  const rGap = createInitialRivalCombatState();
  rGap.decisionCooldown = 0;
  rGap.dashCooldown = 0;
  const closeDecision = decideRivalCombatAction(rGap, {
    dist: 7.5,
    playerAttacking: false,
    playerStunned: false,
    phase: 1,
    rng: () => 0.9,
  });
  assert.equal(closeDecision.action, 'dash_close');

  rGap.dashFollowupQueued = true;
  const kneeDecision = decideRivalCombatAction(rGap, {
    dist: 3.4,
    playerAttacking: false,
    playerStunned: false,
    phase: 1,
    rng: () => 0.9,
  });
  assert.equal(kneeDecision.action, 'dash_strike');
  assert.equal(kneeDecision.spec?.id, 'dash_strike');

  // 5. Full 6-hit hand-to-hand combo progression ending on Gods Palm Cannon
  const rChain = createInitialRivalCombatState();
  rChain.decisionCooldown = 0;
  const seenIds: string[] = [];
  for (let i = 0; i < 6; i++) {
    const stepDec = decideRivalCombatAction(rChain, {
      dist: 2.8,
      playerAttacking: false,
      playerStunned: false,
      phase: 1,
      rng: () => 0.95, // avoid roundhouse branch so full 6-hit chain is verified
    });
    assert.equal(stepDec.action, 'combo_hit');
    assert.ok(stepDec.spec);
    seenIds.push(stepDec.spec.id);
    rChain.comboStep = stepDec.nextComboStep ?? 0;
  }
  assert.deepEqual(seenIds, ['combo_1', 'combo_2', 'combo_3', 'combo_4', 'combo_5', 'combo_6']);
});

test('getActiveStrikeLimbs activates tight hand/foot/knee hitboxes ONLY during strike frames', async () => {
  const { COMBAT_GODS_HAND_COMBO, getActiveStrikeLimbs } = await import('./combatLogic');
  const jab = COMBAT_GODS_HAND_COMBO[0]; // cg_jab
  const knee = COMBAT_GODS_HAND_COMBO[3]; // cg_knee
  const kick = COMBAT_GODS_HAND_COMBO[4]; // cg_spinkick

  // Startup & recovery frames MUST have zero active hitboxes
  assert.deepEqual(getActiveStrikeLimbs(jab, 0.01), []);
  assert.deepEqual(getActiveStrikeLimbs(jab, jab.activeEnd + 0.02), []);

  // Jab beat 1 uses lead leftHand; beat 2 uses rear rightHand
  const jabBeat1 = getActiveStrikeLimbs(jab, jab.activeStart + 0.02);
  assert.equal(jabBeat1[0].limb, 'leftHand');
  assert.ok(jabBeat1[0].radius <= 0.25);

  const jabBeat2 = getActiveStrikeLimbs(jab, jab.activeEnd - 0.01);
  assert.equal(jabBeat2[0].limb, 'rightHand');

  // Knee uses rightKnee; spin kick uses rightFoot
  assert.equal(getActiveStrikeLimbs(knee, knee.activeStart + 0.03)[0].limb, 'rightKnee');
  assert.equal(getActiveStrikeLimbs(kick, kick.activeStart + 0.04)[0].limb, 'rightFoot');
});

test('testLimbCapsuleHit eliminates phantom range and registers hits only on physical bone-to-body contact', async () => {
  const { testLimbCapsuleHit } = await import('./combatLogic');

  const opponentBody = {
    base: { x: 0, y: 0.25, z: 2.6 },
    top: { x: 0, y: 1.75, z: 2.6 },
    radius: 0.42,
  };

  // Phantom range test: fist extended to z = 0.85m while opponent is at z = 2.6m -> MUST MISS
  const distantPunch = testLimbCapsuleHit(
    {
      limb: 'rightHand',
      start: { x: 0, y: 1.3, z: 0.45 },
      end: { x: 0, y: 1.3, z: 0.85 },
      radius: 0.22,
    },
    opponentBody,
  );
  assert.equal(distantPunch.hit, false, 'Punch 1.75m short of opponent must NOT hit');

  // Physical contact test: fist reaches z = 2.02m against body surface at 2.18m (2.6 - 0.42) with 0.22m radius -> HIT
  const contactPunch = testLimbCapsuleHit(
    {
      limb: 'rightHand',
      start: { x: 0, y: 1.3, z: 1.62 },
      end: { x: 0, y: 1.3, z: 2.02 },
      radius: 0.22,
    },
    opponentBody,
  );
  assert.equal(contactPunch.hit, true, 'Fist physically contacting opponent chest must hit');

  // Sub-frame swept test: fast fist travels from z = 1.6m to z = 3.2m across opponent at z = 2.6m -> HIT
  const sweptPunch = testLimbCapsuleHit(
    {
      limb: 'rightHand',
      start: { x: 0, y: 1.3, z: 2.95 },
      end: { x: 0, y: 1.3, z: 3.35 },
      radius: 0.22,
    },
    opponentBody,
    { x: 0, y: 1.3, z: 1.6 },
  );
  assert.equal(sweptPunch.hit, true, 'Fast swept fist crossing opponent body must not tunnel');
});

test('computeHandToHandMotionWarp glides smoothly into physical contact range without warping from far away', async () => {
  const { COMBAT_GODS_HAND_COMBO, computeHandToHandMotionWarp } = await import('./combatLogic');
  const jab = COMBAT_GODS_HAND_COMBO[0];
  const kick = COMBAT_GODS_HAND_COMBO[4];

  // Opponent at 2.1m: smoothly lunges forward toward ~1.0m fist-contact range
  const closeWarp = computeHandToHandMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 2.1, bodyRadius: 0.42 },
    jab,
    0.02,
  );
  assert.equal(closeWarp.warping, true);
  assert.ok(closeWarp.vz > 4, 'Must glide forward smoothly toward opponent');
  assert.ok(closeWarp.idealDist <= 1.05, 'Punch contact range must bring fist to chest');

  // Already in contact range (~0.98m): stops forward slide so bodies never clip
  const inContact = computeHandToHandMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 0.98, bodyRadius: 0.42 },
    jab,
    0.02,
  );
  assert.equal(inContact.inContactRange, true);
  assert.equal(inContact.vz, 0);

  // Distant opponent at 6.5m: MUST NOT warp across arena (only subtle grounded step)
  const farStep = computeHandToHandMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 6.5, bodyRadius: 0.42 },
    jab,
    0.02,
  );
  assert.equal(farStep.warping, false);
  assert.ok(farStep.vz < 7, 'Must not teleport or rocket across arena toward distant opponent');

  // Kicks hold slightly longer leg-contact distance than punches
  const kickWarp = computeHandToHandMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 2.1, bodyRadius: 0.42 },
    kick,
    0.02,
  );
  assert.ok(kickWarp.idealDist > closeWarp.idealDist);
});

test('computeSfxPitchScale prevents repetitive rapid-combo audio with alternating polarity, combo lift, and clamping', async () => {
  const { computeSfxPitchScale } = await import('./combatLogic');
  let sign: 1 | -1 = 1;
  const pitches: number[] = [];

  for (let i = 0; i < 8; i++) {
    const res = computeSfxPitchScale(i, 0.08, sign, () => 0.5 + (i % 3) * 0.15);
    assert.notEqual(res.nextSign, sign, 'Polarity must alternate every consecutive strike');
    assert.ok(res.pitch >= 0.76 && res.pitch <= 1.42, 'Pitch must remain clamped in musical range');
    if (pitches.length > 0) {
      assert.notEqual(res.pitch, pitches[pitches.length - 1], 'Adjacent hits must never share identical pitch');
    }
    pitches.push(res.pitch);
    sign = res.nextSign;
  }

  // Later combo hits rise gently in pitch relative to opening strike
  const firstStep = computeSfxPitchScale(0, 0.06, 1, () => 0.5).pitch;
  const sixthStep = computeSfxPitchScale(5, 0.06, 1, () => 0.5).pitch;
  assert.ok(sixthStep > firstStep, 'Combo progression should gently escalate pitch tension');
});

test('stepSprintLocomotion delivers explosive burst-off, peak-speed trails, dynamic corner banking, and snappy skid-stops', async () => {
  const { createInitialSprintLocomotion, stepSprintLocomotion } = await import('./combatLogic');
  const loc = createInitialSprintLocomotion(0);
  const baseSpeed = 10.6;

  // 1. Explosive burst-off from standstill
  const burst = stepSprintLocomotion(loc, {
    inputX: 0,
    inputZ: 1,
    inputLen: 1,
    baseSpeed,
    grounded: true,
    isGuarding: false,
    dt: 0.016,
  });
  assert.equal(burst.triggeredBurstOff, true, 'Starting from rest must fire explosive burst-off');
  assert.ok(burst.burstOffRatio > 0.85);
  assert.ok(burst.horizSpeed > baseSpeed * 0.9, 'Burst-off must launch immediately at high speed');

  // 2. Sustained sprint reaches peak speed & activates subtle motion trails + footfall dust
  let sawPeakTrail = false;
  let sawFootDust = false;
  for (let i = 0; i < 32; i++) {
    const step = stepSprintLocomotion(loc, {
      inputX: 0,
      inputZ: 1,
      inputLen: 1,
      baseSpeed,
      grounded: true,
      isGuarding: false,
      dt: 0.016,
    });
    if (step.isPeakSpeed && step.trailIntensity > 0.35) sawPeakTrail = true;
    if (step.emitFootDust) sawFootDust = true;
  }
  assert.equal(sawPeakTrail, true, 'Sustained sprint must hit peak speed and enable motion trails');
  assert.equal(sawFootDust, true, 'Peak sprinting must emit stride-synced ground dust puffs');

  // 3. Sharp 90° turn produces strong dynamic body banking
  let maxBank = 0;
  for (let i = 0; i < 8; i++) {
    const turn = stepSprintLocomotion(loc, {
      inputX: 1,
      inputZ: 0,
      inputLen: 1,
      baseSpeed,
      grounded: true,
      isGuarding: false,
      dt: 0.016,
    });
    maxBank = Math.max(maxBank, Math.abs(turn.bankAngle));
  }
  assert.ok(maxBank > 0.35, `Sharp turn at speed must dynamically bank the body (got ${maxBank})`);

  // 4. Releasing input at speed triggers snappy skidding stop with controlled friction decay
  const skidStart = stepSprintLocomotion(loc, {
    inputX: 0,
    inputZ: 0,
    inputLen: 0,
    baseSpeed,
    grounded: true,
    isGuarding: false,
    dt: 0.016,
  });
  assert.equal(skidStart.triggeredSkid, true);
  assert.equal(skidStart.isSkidding, true);
  assert.ok(skidStart.horizSpeed > 4.0, 'Skid must preserve brief sliding momentum before braking');

  let finalSpeed = skidStart.horizSpeed;
  for (let i = 0; i < 20; i++) {
    const s = stepSprintLocomotion(loc, {
      inputX: 0,
      inputZ: 0,
      inputLen: 0,
      baseSpeed,
      grounded: true,
      isGuarding: false,
      dt: 0.016,
    });
    finalSpeed = s.horizSpeed;
  }
  assert.ok(finalSpeed < 1.0, 'Skid brake must settle cleanly within ~0.3s');
});

test('resolveGuardDefenseHit enforces physical pushback, guard-break limits, stagger recovery, and tight parry guard restore', async () => {
  const {
    createInitialGuardDefenseState,
    resolveGuardDefenseHit,
    stepGuardDefenseState,
    MAX_GUARD_METER,
    GUARD_BREAK_STUN_SEC,
  } = await import('./combatLogic');

  const guard = createInitialGuardDefenseState();
  assert.equal(guard.guardMeter, MAX_GUARD_METER);

  const blk1 = resolveGuardDefenseHit(guard, 24, true, 0.35, { isHeavy: true });
  assert.equal(blk1.outcome, 'block');
  assert.ok((blk1.pushbackSpeed ?? 0) >= 8.0, 'Heavy block must push defender backward');
  assert.ok(guard.guardMeter < MAX_GUARD_METER, 'Blocking must drain guard integrity');
  assert.ok(guard.guardRecoilTimer > 0, 'Blocking must trigger reactive guard recoil timer');

  const meterBeforeParry = guard.guardMeter;
  const parry = resolveGuardDefenseHit(guard, 28, true, 0.11, { isHeavy: true });
  assert.equal(parry.outcome, 'parry');
  assert.equal(parry.damageTaken, 0);
  assert.ok(parry.stunAttackerSec >= 1.2);
  assert.ok(guard.guardMeter > meterBeforeParry, 'Perfect Parry must restore guard meter');

  resolveGuardDefenseHit(guard, 32, true, 0.4, { isHeavy: true, guardDamage: 55 });
  const gb = resolveGuardDefenseHit(guard, 32, true, 0.4, { isHeavy: true, guardDamage: 55 });
  assert.equal(gb.outcome, 'guard_break', 'Draining guardMeter to 0 must trigger guard_break');
  assert.equal(guard.guardMeter, 0);
  assert.equal(guard.guardBrokenTimer, GUARD_BREAK_STUN_SEC);
  assert.ok((gb.pushbackSpeed ?? 0) >= 11.0, 'Guard break must violently push defender back');

  const whileBroken = resolveGuardDefenseHit(guard, 20, true, 0.05);
  assert.equal(whileBroken.outcome, 'hit', 'Hits during guard-break stagger must bypass guard');

  let recovered = false;
  for (let i = 0; i < 30; i++) {
    if (stepGuardDefenseState(guard, false, 0.05).recoveredFromBreak) {
      recovered = true;
    }
  }
  assert.equal(recovered, true);
  assert.equal(guard.guardMeter, MAX_GUARD_METER);
});

test('CounterChainState unleashes an instant 3-hit counter-attack punish chain after parry or slip', async () => {
  const {
    createInitialCounterChainState,
    openCounterChainWindow,
    advanceCounterChain,
    stepCounterChainWindow,
  } = await import('./combatLogic');

  const chain = createInitialCounterChainState();
  assert.equal(advanceCounterChain(chain), null, 'Counter chain must be closed initially');

  openCounterChainWindow(chain, 'parry');
  const c1 = advanceCounterChain(chain);
  assert.ok(c1 && c1.spec.id === 'counter_1' && c1.step === 1 && !c1.isFinal);
  assert.ok(c1.spec.activeStart <= 0.03, 'Counter step 1 must have near-zero startup lag');

  const c2 = advanceCounterChain(chain);
  assert.ok(c2 && c2.spec.id === 'counter_2' && c2.step === 2 && !c2.isFinal);

  const c3 = advanceCounterChain(chain);
  assert.ok(c3 && c3.spec.id === 'counter_3' && c3.step === 3 && c3.isFinal);
  assert.equal(c3.spec.wallSend, true, 'Counter finisher must launch for wall-bounce punish');

  assert.equal(advanceCounterChain(chain), null);

  openCounterChainWindow(chain, 'slip');
  for (let i = 0; i < 35; i++) stepCounterChainWindow(chain, 0.05);
  assert.equal(advanceCounterChain(chain), null);
});

test('MicroWeaveState provides snappy lateral/duck slips with tight i-frames and single-trigger Perfect Slip', async () => {
  const {
    createInitialMicroWeaveState,
    triggerMicroWeave,
    stepMicroWeave,
    tryResolvePerfectSlip,
  } = await import('./combatLogic');

  const weave = createInitialMicroWeaveState();
  assert.equal(triggerMicroWeave(weave, -1), true);
  assert.equal(weave.dir, -1);
  assert.equal(triggerMicroWeave(weave, 1), false, 'Cannot re-trigger weave while active');

  const s1 = stepMicroWeave(weave, 0.04);
  assert.equal(s1.active, true);
  assert.equal(s1.isInvulnerable, true);
  assert.equal(tryResolvePerfectSlip(weave), true, 'Evading incoming strike inside weave i-frames triggers Perfect Slip');
  assert.equal(tryResolvePerfectSlip(weave), false, 'Perfect Slip must trigger at most once per weave');
  assert.equal(weave.perfectSlipCount, 1);

  for (let i = 0; i < 10; i++) stepMicroWeave(weave, 0.04);
  assert.equal(weave.activeTimer, 0);
  assert.equal(triggerMicroWeave(weave, 0), true, 'Head-duck slip must trigger cleanly after brief cooldown');
});

test('Airborne combat chains 3-hit mid-air juggle, synchronizes suspension altitude, caps air-dashes at 2, and dives on Ground-Slam', async () => {
  const {
    COMBAT_GODS_AIR_COMBO,
    COMBAT_GODS_GROUND_SLAM,
    COMBAT_GODS_SPECIALS,
    MAX_AIR_DASHES,
    GROUND_SLAM_DIVE_VY,
    createInitialAirborneState,
    tryTriggerAirDash,
    resetAirborneStateOnLanding,
    computeAirJuggleSuspension,
  } = await import('./combatLogic');

  assert.equal(COMBAT_GODS_SPECIALS.rising_slash.isLauncher, true);
  assert.ok((COMBAT_GODS_SPECIALS.rising_slash.launchUp ?? 0) >= 10.5);

  // Airborne light combo chains air_combo_1 -> air_combo_2 -> air_combo_3 in hand_to_hand mode
  const combo = createInitialComboState();
  const airOpts = { isAirborne: true, isDashing: false, energy: 0, combatStyle: 'hand_to_hand' as const };
  const airIds: string[] = [];
  for (let i = 0; i < 3; i++) {
    const r = triggerAttack(combo, 'light', airOpts);
    assert.ok(r.started, `Air combo step ${i + 1} should start`);
    airIds.push(r.started.id);
    stepComboState(combo, r.started.duration + 0.01, airOpts);
  }
  assert.deepEqual(airIds, ['air_combo_1', 'air_combo_2', 'air_combo_3']);

  // Mid-air suspension keeps attacker & juggled target airborne at matched elevation
  const susp = computeAirJuggleSuspension(3.2, -1.5, 2.6, -4.0, COMBAT_GODS_AIR_COMBO[0]);
  assert.ok(susp.attackerVy >= 2.2, 'Attacker should stay suspended during mid-air juggle hit');
  assert.ok(susp.targetVy >= 2.8, 'Juggled target should receive upward hang impulse');
  assert.ok(susp.targetY > 2.6, 'Juggled target should pull toward attacker strike altitude');

  // Heavy attack in mid-air executes Meteor Ground-Slam Finisher
  const slamCombo = createInitialComboState();
  const slamRes = triggerAttack(slamCombo, 'heavy', airOpts);
  assert.equal(slamRes.started?.id, 'ground_slam');
  assert.equal(slamRes.started?.isGroundSlam, true);
  const slamSusp = computeAirJuggleSuspension(4.0, 0, 3.8, 0, COMBAT_GODS_GROUND_SLAM);
  assert.equal(slamSusp.attackerVy, GROUND_SLAM_DIVE_VY);
  assert.ok(slamSusp.targetVy <= -15, 'Ground slam should drive airborne target downward');

  // Air-dash cap and landing refresh
  const airState = createInitialAirborneState();
  assert.equal(airState.airDashesLeft, MAX_AIR_DASHES);
  assert.equal(tryTriggerAirDash(airState), true);
  assert.equal(tryTriggerAirDash(airState), true);
  assert.equal(tryTriggerAirDash(airState), false, 'Should cap at 2 air-dashes before landing');
  resetAirborneStateOnLanding(airState);
  assert.equal(airState.airDashesLeft, MAX_AIR_DASHES);
});

test('Real-time Combat Meter Specials trigger flurry, guard-shattering shockwave, and 180-turn dash-through pierce with zero cutscenes', async () => {
  const {
    SPECIAL_METER_COST,
    tryTriggerMeterSpecial,
    computeDashThroughTrajectory,
    createInitialGuardDefenseState,
    resolveGuardDefenseHit,
  } = await import('./combatLogic');

  const combo = createInitialComboState();
  const low = tryTriggerMeterSpecial(combo, 'flurry', SPECIAL_METER_COST - 1);
  assert.equal(low.triggered, false);

  // 1. Mach Fist Barrage (6-hit rapid flurry)
  const flurry = tryTriggerMeterSpecial(combo, 'flurry', 70);
  assert.equal(flurry.triggered, true);
  assert.equal(flurry.spec?.id, 'special_flurry');
  assert.equal(flurry.spec?.multiHits, 6);
  assert.equal(flurry.energyRemaining, 70 - SPECIAL_METER_COST);

  // 2. Titan Ki Shockwave (radial blast with guardDamage: 100 that immediately shatters guard)
  const shock = tryTriggerMeterSpecial(flurry.nextState, 'shockwave', flurry.energyRemaining);
  assert.equal(shock.triggered, true);
  assert.equal(shock.spec?.id, 'special_shockwave');
  assert.equal(shock.spec?.isRadial, true);
  const enemyGuard = createInitialGuardDefenseState();
  const guardHit = resolveGuardDefenseHit(enemyGuard, shock.spec!.damage, true, 0.4, {
    isHeavy: true,
    guardDamage: shock.spec!.guardDamage,
  });
  assert.equal(guardHit.outcome, 'guard_break', 'Titan Ki Shockwave must shatter a guarding opponent in one blast');

  // 3. Phantom Blink Pierce (dash-through strike slicing past target & flipping yaw 180°)
  const pierce = tryTriggerMeterSpecial(shock.nextState, 'dash_through', 50);
  assert.equal(pierce.triggered, true);
  assert.equal(pierce.spec?.isDashThrough, true);
  const traj = computeDashThroughTrajectory({ x: 0, z: 0 }, 0, { x: 0, z: 2.0 }, 18);
  assert.ok(traj.endZ > 3.2, 'Dash-through trajectory must slice past target at z=2.0 to behind their back');
  assert.ok(Math.abs(Math.abs(traj.postYaw) - Math.PI) < 0.05, 'Fighter yaw must flip 180° to face back toward pierced target');
});

test('Scalable AI difficulty profiles actively read repeated player combos and punish reckless whiffs', async () => {
  const {
    AI_DIFFICULTY_PROFILES,
    createInitialRivalCombatState,
    recordPlayerAttackForAiRead,
    decideRivalCombatAction,
  } = await import('./combatLogic');

  assert.ok(
    AI_DIFFICULTY_PROFILES.combat_god.parryChance > AI_DIFFICULTY_PROFILES.rookie.parryChance,
    'Combat God difficulty must have significantly higher parry mastery than Rookie',
  );

  const rookieRival = createInitialRivalCombatState();
  const godRival = createInitialRivalCombatState();
  for (let i = 0; i < 2; i++) {
    recordPlayerAttackForAiRead(rookieRival, COMBAT_GODS_SWORD_COMBO[0], 'rookie');
    recordPlayerAttackForAiRead(godRival, COMBAT_GODS_SWORD_COMBO[0], 'combat_god');
  }
  assert.ok(
    godRival.readConfidence > rookieRival.readConfidence * 1.5,
    'Combat God AI must build combo-read confidence much faster when player repeats strings',
  );

  // When player swings in range after being read, Combat God AI triggers an active combo-read parry or micro-weave
  godRival.decisionCooldown = 0;
  godRival.parryCooldown = 0;
  godRival.weaveCooldown = 0;
  const readDecision = decideRivalCombatAction(godRival, {
    dist: 1.8,
    playerAttacking: true,
    playerStunned: false,
    phase: 1,
    difficulty: 'combat_god',
    rng: () => 0.1,
  });
  assert.equal(readDecision.wasComboRead, true, 'High readConfidence must trigger an active combo read');
  assert.ok(
    readDecision.action === 'parry_guard' || readDecision.action === 'micro_weave',
    `Expected parry_guard or micro_weave on combo read, got ${readDecision.action}`,
  );

  // When player whiffs a heavy recovery in front of Combat God AI, AI immediately punishes the reckless attack
  const punishRival = createInitialRivalCombatState();
  punishRival.decisionCooldown = 0;
  const punishDecision = decideRivalCombatAction(punishRival, {
    dist: 2.1,
    playerAttacking: false,
    playerStunned: false,
    phase: 1,
    difficulty: 'combat_god',
    playerRecoveryVulnerable: true,
    rng: () => 0.1,
  });
  assert.equal(punishDecision.wasPunish, true, 'Reckless recovery opening must trigger immediate AI punish');
});

test('Ground-up kinetic chain biomechanics sequence Foot Pivot -> Hip Whip -> Torso -> Distal Snap with CoM weight transfer and natural joint ROM constraints', async () => {
  const {
    ANATOMICAL_ROM_LIMITS,
    computeGroundUpKineticChain,
    enforceAnatomicalJointConstraints,
  } = await import('./combatLogic');

  // 1. Anticipation Phase (p = 0.12 < activeStart 0.22): CoM shifts onto rear leg (< 0), counter-coil builds
  const ant = computeGroundUpKineticChain(0.12, 0.22, 0.58, 'hook_whip');
  assert.equal(ant.phase, 'anticipation');
  assert.ok(ant.anticipationCoil > 0.7, 'Anticipation frames must build clear elastic counter-coil');
  assert.ok(ant.weightTransferCoM < -0.2, 'Anticipation must shift Center-of-Mass onto the loaded rear leg');
  assert.ok(ant.comForwardShiftM < -0.02, 'Physical root position must shift backward during anticipation load');

  // 2. Early Drive Phase (p = 0.30): Proximal-to-distal sequential firing (Foot Pivot -> Hips -> Torso -> Distal Fist/Foot)
  const drive = computeGroundUpKineticChain(0.30, 0.22, 0.58, 'hook_whip');
  assert.equal(drive.phase, 'drive');
  assert.ok(
    drive.footPivotDrive >= drive.hipRotationDrive &&
      drive.hipRotationDrive >= drive.torsoRotationDrive &&
      drive.torsoRotationDrive >= drive.distalExtensionSnap,
    'Power must drive sequentially from ground up: Foot Pivot -> Hip Whip -> Torso -> Distal Limb',
  );
  assert.ok(drive.pelvisWhipLeadRad > 0.02, 'Hips must lead torso rotation (positive X-factor pelvis whip lead) during early drive');
  assert.ok(drive.rearHeelLiftRad > 0.15, 'Rear heel must lift onto ball of foot during ground-up pivot');
  assert.ok(drive.rearFootPivotYawRad > 0.15, 'Rear foot must pivot internally to drive hip torque');

  // 3. Follow-Through Phase (p = 0.66 > activeEnd 0.58): Full-body commitment onto braced lead leg
  const ft = computeGroundUpKineticChain(0.66, 0.22, 0.58, 'hook_whip');
  assert.equal(ft.phase, 'follow_through');
  assert.ok(ft.followThroughMomentum > 0.65, 'Post-impact frames must exhibit full-body follow-through momentum');
  assert.ok(ft.weightTransferCoM > 0.6, 'Center of mass must transfer forward over the braced lead leg');
  assert.ok(ft.comForwardShiftM > 0.08, 'Physical CoM root shift must advance forward during follow-through');

  // 4. Anatomical Joint ROM Constraints: prevent hyperextended elbows/knees and excessive lumbar shear
  const constrained = enforceAnatomicalJointConstraints({
    rightElbowFlexionRad: -0.15, // Hyperextended backward elbow
    leftElbowFlexionRad: 3.1,    // Over-folded elbow
    rightKneeFlexionRad: -0.08,  // Hyperextended backward knee
    leftKneeFlexionRad: 0.45,
    rightAnklePitchRad: -1.2,    // Excessive dorsiflexion
    leftAnklePitchRad: 0.2,
    pelvisYawRad: 0.4,
    thoraxTwistRad: -0.65,       // 1.05 rad X-factor separation (> 0.65 limit)
    spineForwardLeanRad: 0.95,
    spineLateralRollRad: -0.7,
    neckYawRad: 1.2,
    neckPitchRad: -0.8,
    rightClavicleProtractionRad: 0.7,
    rightClavicleLiftRad: 0.5,
    leftClavicleProtractionRad: -0.5,
    leftClavicleLiftRad: -0.3,
  });

  assert.equal(constrained.isAnatomicallyValid, true);
  assert.ok(constrained.clampedJointCount >= 10, 'Out-of-bounds hyperextended joints must be clamped');
  assert.equal(constrained.rightElbowFlexionRad, ANATOMICAL_ROM_LIMITS.ELBOW_MIN_FLEX_RAD);
  assert.equal(constrained.rightKneeFlexionRad, ANATOMICAL_ROM_LIMITS.KNEE_MIN_FLEX_RAD);
  assert.ok(
    Math.abs(constrained.thoraxTwistRad - constrained.pelvisYawRad) <=
      ANATOMICAL_ROM_LIMITS.MAX_PELVIS_THORAX_SEP_RAD + 1e-6,
    'Pelvis-to-thorax X-factor separation must never exceed lumbar anatomical ceiling',
  );
});

test('Swordplay biomechanics enforce razor edge alignment, tenouchi wrist/forearm snap, hip-to-shoulder torque, grounded lunges, and sparking blade clashes', async () => {
  const {
    computeSwordSlashBiomechanics,
    resolveSwordSlashDirection,
    resolveSwordBladeClash,
  } = await import('./combatLogic');

  assert.equal(resolveSwordSlashDirection('combo_1', 1), 'horizontal_suihei_whip');
  assert.equal(resolveSwordSlashDirection('combo_2', 2), 'rising_gyaku_up_right');
  assert.equal(resolveSwordSlashDirection('combo_3', 3), 'spinning_vortex_cleave');
  assert.equal(resolveSwordSlashDirection('combo_4', 4), 'iaido_draw_thrust');
  assert.equal(resolveSwordSlashDirection('combo_5', 5), 'cross_scissoring_cleave');
  assert.equal(resolveSwordSlashDirection('combo_6', 6), 'vertical_shomen_split');

  // 1. Anticipation cocks the wrist back negatively while chambering the blade
  const ant = computeSwordSlashBiomechanics(0.08, 0.16, 0.56, 'diagonal_kesa_down_left');
  assert.equal(ant.phase, 'anticipation');
  assert.ok(ant.wristSnapAngleRad < -0.15, 'Anticipation must cock wrist into radial flexion before release');

  // 2. Active slash frames lock edge alignment (< 0.08 rad deviation), snap the wrist ulnarly (+rad), and drive grounded lunge + hip-to-shoulder torque + foot pivot
  const active = computeSwordSlashBiomechanics(0.42, 0.16, 0.56, 'diagonal_kesa_down_left');
  assert.equal(active.phase, 'drive');
  assert.equal(active.isEdgeAligned, true, 'Active slash frames must maintain true cutting edge alignment');
  assert.ok(active.edgeAlignmentDeviationRad < 0.06);
  assert.ok(active.wristSnapAngleRad > 0.35, 'Tenouchi wrist snap must whip positive across active cutting frames');
  assert.ok(active.hipToShoulderTorqueRad > 0.65, 'Sword slash must be driven by strong hip-to-shoulder torque');
  assert.ok(active.lungeStrideDepthM > 0.12, 'Sword slash must drive a grounded front-knee lunge');
  assert.ok(active.pivotTorqueYawRad > 0.18, 'Grounded sword cut must transfer power from a snappy rear-foot pivot');
  assert.ok(active.tipVelocityMultiplier > 2.0, 'Tenouchi push-pull leverage must amplify tip velocity > 2x');

  // 2b. Grounded two-handed cross cleave maintains true forward grip without spin roll; vertical heavy cleave uses two-handed grip & recovery recoil
  const crossCleave = computeSwordSlashBiomechanics(0.32, 0.16, 0.72, 'spinning_vortex_cleave');
  assert.equal(crossCleave.isReverseGrip, false, 'Grounded sword cross cleave must keep true forward grip');
  assert.ok(crossCleave.twoHandedGripBlend >= 0.85, 'Two-handed Twin Fang Cross must clasp lower hilt firmly');
  assert.equal(crossCleave.spinCounterBalanceRollRad, 0, 'Grounded cross cleave should not spin');

  const breakerRecoil = computeSwordSlashBiomechanics(0.82, 0.25, 0.7, 'vertical_shomen_split');
  assert.ok(breakerRecoil.twoHandedGripBlend > 0.9, 'Guard-breaking vertical cleave must clasp the tsuka two-handed');
  assert.ok(breakerRecoil.heavyRecoveryRecoil > 0.35, 'Heavy cleave follow-through must exhibit grounded recovery recoil');

  // 3. Mutual Sparking Blade Clash when two armed fighters swing overlapping active slashes
  const clash = resolveSwordBladeClash({
    playerArmed: true,
    playerAttacking: true,
    playerAttackProgress: 0.35,
    playerSpec: COMBAT_GODS_SWORD_COMBO[0],
    playerGuardElapsed: 0,
    playerGuarding: false,
    rivalArmed: true,
    rivalAttacking: true,
    rivalAttackProgress: 0.38,
    rivalSpec: COMBAT_GODS_SWORD_COMBO[1],
    rivalGuardElapsed: 0,
    rivalGuarding: false,
    distance: 2.1,
    bladeSegmentDist: 0.42,
  });
  assert.equal(clash.clashed, true);
  assert.equal(clash.outcome, 'mutual_blade_clash');
  assert.ok(clash.sparkCount >= 30, 'Blade clash must emit a shower of white-hot metallic sparks');
  assert.ok(clash.recoilSpeedPlayer >= 7.5 && clash.recoilSpeedRival >= 7.5);

  // 4. Overpower Clash Disarm when a high-torque heavy slash collides with a light slash
  const overpower = resolveSwordBladeClash({
    playerArmed: true,
    playerAttacking: true,
    playerAttackProgress: 0.4,
    playerSpec: COMBAT_GODS_SWORD_COMBO[5], // combo_6 guard-breaker finisher with 1.45x blade torque multiplier
    playerGuardElapsed: 0,
    playerGuarding: false,
    rivalArmed: true,
    rivalAttacking: true,
    rivalAttackProgress: 0.35,
    rivalSpec: COMBAT_GODS_SWORD_COMBO[0],
    rivalGuardElapsed: 0,
    rivalGuarding: false,
    distance: 2.0,
    bladeSegmentDist: 0.35,
  });
  assert.equal(overpower.clashed, true);
  assert.equal(overpower.outcome, 'overpower_clash_disarm');
  assert.equal(overpower.disarmRival, true, 'Heavier high-torque slash must overpower and disarm rival');

  // 5. Tight Blade Deflection within 0.18s window
  const deflect = resolveSwordBladeClash({
    playerArmed: true,
    playerAttacking: false,
    playerAttackProgress: 0,
    playerSpec: null,
    playerGuardElapsed: 0.09,
    playerGuarding: true,
    rivalArmed: true,
    rivalAttacking: true,
    rivalAttackProgress: 0.36,
    rivalSpec: COMBAT_GODS_SWORD_COMBO[2],
    rivalGuardElapsed: 0,
    rivalGuarding: false,
    distance: 2.0,
  });
  assert.equal(deflect.clashed, true);
  assert.equal(deflect.outcome, 'tight_blade_deflection');
  assert.equal(deflect.winner, 'player');

  // 6. Armed Rival AI must deploy Combat Gods sword specs & break turtling guards with combo_6
  const { createInitialRivalCombatState, decideRivalCombatAction } = await import('./combatLogic');
  const armedRival = createInitialRivalCombatState();
  armedRival.isArmed = true;
  armedRival.decisionCooldown = 0;
  const breakDecision = decideRivalCombatAction(armedRival, {
    dist: 2.3,
    playerAttacking: false,
    playerStunned: false,
    playerGuarding: true,
    phase: 2,
    difficulty: 'combat_god',
    rng: () => 0.15,
  });
  assert.equal(breakDecision.action, 'combo_hit');
  assert.equal(breakDecision.spec?.poseStyle, 'cg_sword_guard_breaker');
  assert.equal(breakDecision.spec?.guardDamage, 100);
});

test('Timing-based disarmament physically knocks weapons loose with 3D tumbling rigid-body bounce physics', async () => {
  const {
    checkTimingBasedDisarm,
    createDisarmedWeaponBody,
    stepDisarmedWeaponPhysics,
  } = await import('./combatLogic');

  // 1. Unarmed fighter cannot be disarmed
  const unarmedRes = checkTimingBasedDisarm({
    defenderArmed: false,
    isParryCounter: true,
    isGuardBreak: false,
    isBladeClashOverpower: false,
    isRecoveryPunish: false,
    isHeavyOrCounterStrike: true,
  });
  assert.equal(unarmedRes.disarmed, false);

  // 2. Parry counter on an armed fighter triggers parry_counter_disarm
  const disarmRes = checkTimingBasedDisarm({
    defenderArmed: true,
    isParryCounter: true,
    isGuardBreak: false,
    isBladeClashOverpower: false,
    isRecoveryPunish: false,
    isHeavyOrCounterStrike: true,
  });
  assert.equal(disarmRes.disarmed, true);
  assert.equal(disarmRes.reason, 'parry_counter_disarm');
  assert.ok(disarmRes.launchVerticalSpeed >= 7.5);

  // 3. Dynamic 3D physics body launches upward, spins in 3 axes, bounces off the arena floor with restitution, and settles
  const body = createDisarmedWeaponBody(1, { x: 0, y: 1.25, z: 0 }, 0, 1, 'rival', 0xff2f6d, {
    horizontalSpeed: disarmRes.launchHorizontalSpeed,
    verticalSpeed: disarmRes.launchVerticalSpeed,
    spinSpeed: disarmRes.spinSpeedRadPerSec,
  });
  assert.equal(body.grounded, false);

  let peakY = body.y;
  let sawBounce = false;
  for (let i = 0; i < 120; i++) {
    stepDisarmedWeaponPhysics(body, 0.025, 18);
    peakY = Math.max(peakY, body.y);
    if (body.bouncedThisStep) {
      sawBounce = true;
    }
  }
  assert.ok(peakY > 2.2, `Disarmed blade must launch cleanly into the air (peakY=${peakY})`);
  assert.equal(sawBounce, true, 'Disarmed blade must physically bounce off the arena floor');
  assert.equal(body.grounded, true, 'Disarmed blade must eventually come to rest on the arena floor');
  assert.equal(body.canPickup, true, 'Resting disarmed blade must become eligible for re-arm pickup');
});

test('computeBladeMotionWarp delivers grounded forward sword lunges and tight blade capsules eliminate phantom range', async () => {
  const { computeBladeMotionWarp, testLimbCapsuleHit } = await import('./combatLogic');
  const slashRes = triggerAttack(createInitialComboState(), 'light', {
    isAirborne: false,
    isDashing: false,
    energy: 0,
    combatStyle: 'weapon',
  });
  const slash1 = slashRes.started!;

  // 1. Within close sword lunge range (2.6m), warps cleanly toward cutting-edge contact distance
  const closeWarp = computeBladeMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 2.6, bodyRadius: 0.42 },
    slash1,
    0.01,
  );
  assert.equal(closeWarp.warping, true);
  assert.ok(closeWarp.vz > 6.0 && closeWarp.vz <= 16.0);
  assert.ok(closeWarp.idealDist > 1.35 && closeWarp.idealDist < 1.55);

  // 2. Beyond maxWarpDist (6.5m), never teleports across arena
  const farWarp = computeBladeMotionWarp(
    { x: 0, z: 0 },
    0,
    { x: 0, z: 6.5, bodyRadius: 0.42 },
    slash1,
    0.01,
  );
  assert.equal(farWarp.warping, false);
  assert.ok(farWarp.vz <= 6.8, 'Far swing must only perform subtle grounded step, never teleport');

  // 3. Tight bone-attached blade capsule (radius 0.16m) hits at 1.4m and whiffs cleanly at 3.2m (zero phantom range)
  const bladeCapsule = {
    limb: 'rightHand' as const,
    start: { x: 0, y: 1.2, z: 0.35 },
    end: { x: 0, y: 1.22, z: 1.45 },
    radius: 0.16,
  };
  const nearTarget = {
    base: { x: 0, y: 0.25, z: 1.45 },
    top: { x: 0, y: 1.8, z: 1.45 },
    radius: 0.42,
  };
  const farTarget = {
    base: { x: 0, y: 0.25, z: 3.2 },
    top: { x: 0, y: 1.8, z: 3.2 },
    radius: 0.42,
  };
  assert.equal(testLimbCapsuleHit(bladeCapsule, nearTarget, null).hit, true);
  assert.equal(testLimbCapsuleHit(bladeCapsule, farTarget, null).hit, false, 'Blade must never phantom-hit at 3.2m');
});

test('Rhythmic ZZZ pacing provides generous input buffering windows and ActionInputBuffer queue/step/consume lifecycle', async () => {
  const {
    ACTION_INPUT_BUFFER_SEC,
    COMBO_CHAIN_WINDOW_SEC,
    INPUT_BUFFER_WINDOW_SEC,
    consumeBufferedAction,
    createActionInputBuffer,
    queueBufferedAction,
    stepActionInputBuffer,
  } = await import('./combatLogic');

  assert.ok(INPUT_BUFFER_WINDOW_SEC >= 0.3, `Attack buffer window must be generous (>= 0.3s, got ${INPUT_BUFFER_WINDOW_SEC})`);
  assert.ok(COMBO_CHAIN_WINDOW_SEC >= 1.0, `Combo chain window must allow deliberate rhythm (>= 1.0s, got ${COMBO_CHAIN_WINDOW_SEC})`);
  assert.ok(ACTION_INPUT_BUFFER_SEC >= 0.25);

  const buf = createActionInputBuffer();
  assert.equal(consumeBufferedAction(buf), null);

  queueBufferedAction(buf, 'launcher');
  stepActionInputBuffer(buf, 0.14);
  assert.equal(buf.kind, 'launcher');
  assert.ok(buf.timer > 0.1);
  assert.equal(consumeBufferedAction(buf), 'launcher');
  assert.equal(consumeBufferedAction(buf), null, 'Consumed action must clear immediately');

  queueBufferedAction(buf, 'dash', 0.2);
  stepActionInputBuffer(buf, 0.25);
  assert.equal(consumeBufferedAction(buf), null, 'Expired action must clear cleanly');
});

test('computeRhythmicHitstop and computeHitstopReleaseTimeScale produce weighty freeze and monotonic elastic slow-mo recovery', async () => {
  const { computeRhythmicHitstop, computeHitstopReleaseTimeScale } = await import('./combatLogic');

  const light = computeRhythmicHitstop('light');
  const heavy = computeRhythmicHitstop('heavy');
  const finisher = computeRhythmicHitstop('finisher');

  assert.ok(light.freezeSec < heavy.freezeSec && heavy.freezeSec < finisher.freezeSec);
  assert.ok(light.releaseSlowMoSec < heavy.releaseSlowMoSec && heavy.releaseSlowMoSec < finisher.releaseSlowMoSec);
  assert.ok(finisher.releaseStartScale < light.releaseStartScale, 'Heavier hits should release from deeper slow-mo scale');

  const sStart = computeHitstopReleaseTimeScale(heavy.releaseSlowMoSec, heavy.releaseSlowMoSec, heavy.releaseStartScale);
  const sMid = computeHitstopReleaseTimeScale(heavy.releaseSlowMoSec * 0.5, heavy.releaseSlowMoSec, heavy.releaseStartScale);
  const sEnd = computeHitstopReleaseTimeScale(0, heavy.releaseSlowMoSec, heavy.releaseStartScale);

  assert.ok(Math.abs(sStart - heavy.releaseStartScale) < 1e-6);
  assert.ok(sMid > sStart && sMid < 1.0, 'Mid-release timeScale must ease smoothly upward');
  assert.equal(sEnd, 1.0);
});

test('computePoseBlendRates enforces smooth crossfades across combo steps and graceful zanshin follow-throughs', async () => {
  const { computePoseBlendRates } = await import('./combatLogic');

  const earlyCrossfade = computePoseBlendRates({
    mode: 'attack',
    modeAge: 0.2,
    transitionAge: 0.01,
    transitionDuration: 0.11,
    kineticPhase: 'anticipation',
  });
  const activeDrive = computePoseBlendRates({
    mode: 'attack',
    modeAge: 0.25,
    transitionAge: 0.12,
    transitionDuration: 0.11,
    kineticPhase: 'drive',
  });
  const zanshinSettle = computePoseBlendRates({
    mode: 'zanshin',
    modeAge: 0.05,
    transitionAge: 0.04,
    transitionDuration: 0.16,
  });

  assert.equal(earlyCrossfade.isCrossfading, true);
  assert.ok(earlyCrossfade.upperRate < 16, 'Crossfade entry rate must stay smooth to prevent limb popping');
  assert.equal(activeDrive.isCrossfading, false);
  assert.ok(activeDrive.upperRate > earlyCrossfade.upperRate, 'Active drive phase must snap crisply');
  assert.ok(zanshinSettle.upperRate <= 16, 'Zanshin follow-through must settle gracefully');
});

test('computeAttackTelegraphProfile assigns readable parry-gold and evade-red windups across enemy archetypes', async () => {
  const { computeAttackTelegraphProfile } = await import('./combatLogic');

  const enforcer = computeAttackTelegraphProfile({ archetype: 'enforcer' });
  const trooper = computeAttackTelegraphProfile({ archetype: 'trooper' });
  const boss = computeAttackTelegraphProfile({ archetype: 'boss_titan', isBoss: true });
  const rivalHeavy = computeAttackTelegraphProfile({ archetype: 'martial_rival', isHeavyOrSpecial: true });
  const rivalLight = computeAttackTelegraphProfile({ archetype: 'martial_rival', isHeavyOrSpecial: false });

  assert.equal(enforcer.kind, 'parry_gold');
  assert.ok(enforcer.windupSec >= 0.6);
  assert.equal(trooper.kind, 'evade_red');
  assert.ok(trooper.windupSec >= 0.6);
  assert.equal(boss.kind, 'parry_gold');
  assert.ok(boss.windupSec >= 0.7);
  assert.equal(rivalHeavy.kind, 'parry_gold');
  assert.equal(rivalHeavy.playAudioCue, true);
  assert.equal(rivalLight.playAudioCue, false);
  assert.ok(rivalHeavy.glintScale > rivalLight.glintScale);
});

test('classifyStrikeAnatomyZone maps jaw strikes, gut shots, hooks, and low sweeps accurately from contact anatomy and strike style', async () => {
  const { classifyStrikeAnatomyZone } = await import('./combatLogic');

  const jawJab = classifyStrikeAnatomyZone({
    specId: 'combo_1',
    poseStyle: 'cg_jab',
    contactPoint: { x: 0, y: 1.52, z: 0 },
    targetPos: { x: 0, y: 0, z: 0 },
    targetYaw: Math.PI,
    attackerPos: { x: 0, y: 0, z: -1.4 },
    damage: 20,
  });
  assert.equal(jawJab.zone, 'jaw_head');

  const gutPalm = classifyStrikeAnatomyZone({
    specId: 'combo_6',
    poseStyle: 'cg_palm_cannon',
    contactPoint: { x: 0, y: 1.04, z: 0 },
    targetPos: { x: 0, y: 0, z: 0 },
    targetYaw: Math.PI,
    attackerPos: { x: 0, y: 0, z: -1.4 },
    damage: 86,
    isWallSend: true,
  });
  assert.equal(gutPalm.zone, 'gut_solar');
  assert.ok(gutPalm.impactForce >= 1.2, 'Wall-send palm cannon should yield heavy normalized impact force');

  const hookStrike = classifyStrikeAnatomyZone({
    specId: 'combo_2',
    poseStyle: 'cg_hook',
    contactPoint: { x: 0.28, y: 1.32, z: 0 },
    targetPos: { x: 0, y: 0, z: 0 },
    targetYaw: Math.PI,
    attackerPos: { x: 0, y: 0, z: -1.4 },
    knockLateral: -0.45,
    damage: 28,
  });
  assert.equal(hookStrike.zone, 'shoulder_hook');
  assert.equal(hookStrike.sideSign, -1);

  const lowSweep = classifyStrikeAnatomyZone({
    specId: 'generic_low',
    contactPoint: { x: 0, y: 0.45, z: 0 },
    targetPos: { x: 0, y: 0, z: 0 },
    targetYaw: Math.PI,
    attackerPos: { x: 0, y: 0, z: -1.4 },
    damage: 24,
  });
  assert.equal(lowSweep.zone, 'legs_sweep');
});

test('computeHitReactionAnatomy snaps head back on jaw strikes, folds torso inward on gut shots, twists shoulders on hooks, and blends ragdoll knockback', async () => {
  const { computeHitReactionAnatomy } = await import('./combatLogic');

  // 1. Jaw strike at peak whiplash (progress = 0.18): snaps head backward (headPitch < -0.35)
  const jaw = computeHitReactionAnatomy({
    zone: 'jaw_head',
    sideSign: -1,
    impactForce: 0.75,
    progress: 0.18,
    localDirX: 0,
    localDirZ: -1,
  });
  assert.ok(jaw.headPitch < -0.35, `Jaw hit must snap head backward (got ${jaw.headPitch})`);
  assert.ok(jaw.neckPitch < -0.25, 'Jaw hit must extend cervical neck backward');
  assert.ok(jaw.comShiftZ < -0.05, 'Impact from front must shift CoM onto rear stagger foot');
  assert.ok(jaw.staggerStepLunge < -0.2, 'Grounded impact must drive a backward stagger step');

  // 2. Gut / solar-plexus strike: folds torso inward (spineLean > 0.35) and hunches arms in
  const gut = computeHitReactionAnatomy({
    zone: 'gut_solar',
    sideSign: 0,
    impactForce: 0.8,
    progress: 0.18,
    localDirX: 0,
    localDirZ: -1,
  });
  assert.ok(gut.spineLean > 0.35, `Gut shot must fold torso inward (got ${gut.spineLean})`);
  assert.ok(gut.pelvisPitch < -0.1, 'Gut shot must pull pelvis backward');
  assert.ok(gut.armClutchInward > 0.7, 'Gut shot must tuck arms inward toward abdomen');

  // 3. Left vs Right hooks: twist shoulders & thorax in opposite directions with lateral head whip
  const hookFromRight = computeHitReactionAnatomy({
    zone: 'shoulder_hook',
    sideSign: -1,
    impactForce: 0.85,
    progress: 0.18,
    localDirX: 0.65,
    localDirZ: -0.75,
  });
  const hookFromLeft = computeHitReactionAnatomy({
    zone: 'shoulder_hook',
    sideSign: 1,
    impactForce: 0.85,
    progress: 0.18,
    localDirX: -0.65,
    localDirZ: -0.75,
  });
  assert.ok(Math.abs(hookFromRight.spineTwist) > 0.35, 'Hook must sharply twist thorax/shoulders');
  assert.equal(Math.sign(hookFromRight.spineTwist), -Math.sign(hookFromLeft.spineTwist), 'Opposite hook sides must twist in opposite directions');
  assert.ok(Math.abs(hookFromRight.headYaw) > 0.35, 'Hook must snap head laterally');

  // 4. Heavy launch / KO impact: ramps ragdollBlend high and loosens arms into knockback flail
  const koRagdoll = computeHitReactionAnatomy({
    zone: 'jaw_head',
    sideSign: -1,
    impactForce: 1.45,
    progress: 0.45,
    localDirX: 0.3,
    localDirZ: -0.95,
    isAirborne: true,
    isKo: true,
  });
  assert.ok(koRagdoll.ragdollBlend >= 0.55, `Heavy KO knockback must blend ragdoll looseness (got ${koRagdoll.ragdollBlend})`);
  assert.ok(koRagdoll.armFlail >= 0.55, 'Ragdoll knockback must flail arms outward');
  assert.ok(Math.abs(koRagdoll.knockbackTiltX) > 0.25, 'Ragdoll knockback must tilt torso along knockback vector');
});

test('Standard strikes never launch grounded enemies upward and stepGroundedEnemyKnockback enforces weighted gravity, foot skids, stumble strides, and KO floor collapse', async () => {
  const {
    COMBAT_GODS_HAND_COMBO,
    COMBAT_GODS_SPECIALS,
    COMBAT_GODS_COUNTER_CHAIN,
    COMBAT_GODS_GROUND_SLAM,
    COMBAT_GODS_METER_SPECIALS,
    computeDirectionalKnockback,
    stepGroundedEnemyKnockback,
    computeHitReactionAnatomy,
  } = await import('./combatLogic');

  const standardSpecs = [
    ...COMBAT_GODS_HAND_COMBO,
    COMBAT_GODS_SPECIALS.dash_strike,
    COMBAT_GODS_SPECIALS.helm_breaker,
    COMBAT_GODS_SPECIALS.spin_slash,
    COMBAT_GODS_SPECIALS.counter_strike,
    COMBAT_GODS_SPECIALS.overdrive,
    ...COMBAT_GODS_COUNTER_CHAIN,
    COMBAT_GODS_GROUND_SLAM,
    COMBAT_GODS_METER_SPECIALS.flurry,
    COMBAT_GODS_METER_SPECIALS.shockwave,
    COMBAT_GODS_METER_SPECIALS.dash_through,
  ];

  for (const spec of standardSpecs) {
    assert.equal(spec.launchUp ?? 0, 0, `Standard strike ${spec.id} must have zero upward launch`);
    assert.notEqual(spec.isLauncher, true, `Standard strike ${spec.id} must not be flagged as air launcher`);
    const kb = computeDirectionalKnockback(0, spec.knockback, {
      lateralBias: spec.knockLateral,
      launchUp: spec.launchUp,
    });
    assert.equal(kb.vy, 0, `Directional knockback for ${spec.id} must remain strictly horizontal`);
  }

  // Simulate heavy grounded knockback slide: stays pinned at y = 0, skids with dust, decelerates to rest
  let state = { vx: 0, vy: 0, vz: 22.0, y: 0, hoverHeight: 0, isStunnedOrHit: true, dt: 0.016 };
  let sawSkidDust = false;
  for (let i = 0; i < 45; i++) {
    const res = stepGroundedEnemyKnockback(state);
    assert.equal(res.y, 0, 'Grounded knockback must never float off the floor');
    assert.equal(res.vy, 0, 'Grounded knockback must maintain zero vertical lift');
    if (res.shouldEmitSkidDust) sawSkidDust = true;
    state = { ...state, vx: res.vx, vy: res.vy, vz: res.vz, y: res.y };
  }
  assert.equal(sawSkidDust, true, 'Fast grounded knockback must trigger foot-skid dust emission');
  assert.ok(Math.hypot(state.vx, state.vz) < 1.5, 'Skid friction must brake knockback within ~0.7s');

  // Heavy gravity pulls any displaced enemy sharply down to the ground instead of floating
  const falling = stepGroundedEnemyKnockback({
    vx: 4,
    vy: 1.0,
    vz: 0,
    y: 0.4,
    hoverHeight: 0,
    isStunnedOrHit: true,
    dt: 0.05,
  });
  assert.ok(falling.vy < 0, 'Gravity must rapidly pull falling enemies downward');

  // Grounded skid anatomy drives heel-dig intensity and alternating stumble steps
  const skidSamples = [0.14, 0.34, 0.54].map((progress) =>
    computeHitReactionAnatomy({
      zone: 'gut_solar',
      sideSign: 0,
      impactForce: 1.05,
      progress,
      localDirX: 0,
      localDirZ: -1,
      isAirborne: false,
      isKo: false,
      skidSpeed: 14.0,
    }),
  );
  assert.ok(skidSamples[0].skidIntensity > 0.5, 'High slide speed must produce strong heel-dig skid bracing');
  assert.ok(
    Math.max(...skidSamples.map((s) => s.stumbleStridePhase)) > 0.35 &&
      Math.min(...skidSamples.map((s) => s.stumbleStridePhase)) < -0.25,
    'Skidding impact must alternate stumbling backward foot steps across the slide',
  );
  assert.equal(skidSamples[0].floorCollapseDrop, 0);

  // KO collapse drops pelvis toward floor and tilts along impact direction (-Z when struck from front)
  const koFloor = computeHitReactionAnatomy({
    zone: 'jaw_head',
    sideSign: -1,
    impactForce: 1.35,
    progress: 0.85,
    localDirX: 0,
    localDirZ: -1,
    isAirborne: false,
    isKo: true,
    skidSpeed: 3.0,
  });
  assert.ok(koFloor.floorCollapseDrop >= 0.45, 'KO reaction must lower hips smoothly onto the floor');
  assert.ok(koFloor.knockbackTiltX < -0.8, 'Front-facing KO blow must collapse enemy backward along -Z');
});

test('Upgraded 1v1 Rival AI breaks out of sustained stunlocks, shatters passive guards, cancels recovery to parry, and stays grounded on whiff punishes', async () => {
  const {
    AI_DIFFICULTY_PROFILES,
    COMBAT_GODS_HAND_COMBO,
    createInitialRivalCombatState,
    decideRivalCombatAction,
  } = await import('./combatLogic');

  // 1. Difficulty scaling hierarchy across all 4 tiers
  assert.ok(
    AI_DIFFICULTY_PROFILES.rookie.parryChance < AI_DIFFICULTY_PROFILES.challenger.parryChance &&
      AI_DIFFICULTY_PROFILES.challenger.parryChance < AI_DIFFICULTY_PROFILES.master.parryChance &&
      AI_DIFFICULTY_PROFILES.master.parryChance < AI_DIFFICULTY_PROFILES.combat_god.parryChance,
    'AI parry responsiveness must scale strictly from rookie to combat_god',
  );

  // 2. Anti-Stunlock Combo-Breaker escape during hitReactionTimer after eating consecutive hits
  const stunRival = createInitialRivalCombatState();
  stunRival.hitReactionTimer = 0.22;
  stunRival.consecutiveHitsTaken = 3;
  stunRival.comboBreakerCooldown = 0;
  stunRival.specialCooldown = 0;
  stunRival.energy = 60;
  const breakerDecision = decideRivalCombatAction(stunRival, {
    dist: 2.2,
    playerAttacking: true,
    playerStunned: false,
    phase: 1,
    difficulty: 'master',
    rng: () => 0.2,
  });
  assert.equal(breakerDecision.wasComboBreaker, true, 'Rival must trigger a Combo-Breaker escape instead of getting 0-to-death stunlocked');
  assert.ok(
    breakerDecision.action === 'special_shockwave' ||
      breakerDecision.action === 'parry_guard' ||
      breakerDecision.action === 'micro_weave',
  );

  // 3. Anti-Turtle Guard-Shatter & Cross-Up mixup when player holds block
  const turtleRival = createInitialRivalCombatState();
  turtleRival.decisionCooldown = 0;
  turtleRival.specialCooldown = 0;
  turtleRival.energy = 60;
  const shatterDec = decideRivalCombatAction(turtleRival, {
    dist: 2.5,
    playerAttacking: false,
    playerStunned: false,
    playerGuarding: true,
    playerGuardHoldSec: 0.45,
    phase: 1,
    difficulty: 'master',
    rng: () => 0.2,
  });
  assert.ok(
    shatterDec.action === 'special_shockwave' || shatterDec.action === 'special_dash_through',
    `Passive player guarding must be countered with guard-shatter or cross-up, got ${shatterDec.action}`,
  );

  // 4. Defensive Recovery Cancel when player swings during Rival late attack recovery
  const recRival = createInitialRivalCombatState();
  recRival.activeSpec = COMBAT_GODS_HAND_COMBO[0];
  recRival.attackTimer = COMBAT_GODS_HAND_COMBO[0].duration * 0.72;
  recRival.parryCooldown = 0;
  const recParry = decideRivalCombatAction(recRival, {
    dist: 2.3,
    playerAttacking: true,
    playerStunned: false,
    phase: 1,
    difficulty: 'master',
    rng: () => 0.1,
  });
  assert.equal(recParry.action, 'parry_guard', 'Rival must cancel late attack recovery into tight parry when player counter-swings');

  // 5. Grounded whiff punish (never self-launches when player is grounded!)
  const groundedPunishRival = createInitialRivalCombatState();
  groundedPunishRival.decisionCooldown = 0;
  groundedPunishRival.energy = 0; // force melee punish
  const groundedPunish = decideRivalCombatAction(groundedPunishRival, {
    dist: 2.6,
    playerAttacking: false,
    playerStunned: false,
    playerAirborne: false,
    playerRecoveryVulnerable: true,
    phase: 1,
    difficulty: 'master',
    rng: () => 0.1,
  });
  assert.equal(groundedPunish.wasPunish, true);
  assert.notEqual(groundedPunish.action, 'launcher_uppercut', 'Grounded whiff punish must stay grounded instead of launching skyward');
});

test('Fluid animation spring solvers, C2 smootherStep01, and hit recovery fadeout preserve continuity without pops or blowup', async () => {
  const {
    smootherStep01,
    stepDampedSpringScalar,
    stepDampedSpringAngle,
    computeHitReactionAnatomy,
  } = await import('./combatLogic');

  // 1. Quintic C2 easing hits exact endpoints with symmetric midpoint and bounded slope
  assert.equal(smootherStep01(0), 0);
  assert.equal(smootherStep01(0.5), 0.5);
  assert.equal(smootherStep01(1), 1);
  assert.ok(smootherStep01(0.1) < 0.02, 'Quintic ease should start gently with zero initial velocity');

  // 2. Second-order damped spring preserves C1 velocity continuity across a sudden target jump and converges cleanly
  let x = 0;
  let v = 0;
  const s1 = stepDampedSpringScalar(x, v, 1.0, 3.2, 0.92, 0.016);
  assert.ok(s1.value > 0 && s1.value < 0.15, 'First step must accelerate smoothly instead of jumping abruptly');
  assert.ok(s1.velocity > 0);
  x = s1.value;
  v = s1.velocity;
  for (let i = 0; i < 120; i++) {
    const next = stepDampedSpringScalar(x, v, 1.0, 3.2, 0.92, 0.016);
    x = next.value;
    v = next.velocity;
  }
  assert.ok(Math.abs(x - 1.0) < 0.001, `Damped spring must converge cleanly to target, got ${x}`);
  assert.ok(Math.abs(v) < 0.01);

  // 3. Angular spring wraps cleanly across the -PI / +PI boundary (shortest arc)
  const angStep = stepDampedSpringAngle(Math.PI - 0.1, 0, -Math.PI + 0.1, 3.0, 0.94, 0.016);
  assert.ok(angStep.value > Math.PI - 0.1, 'Angular spring should cross +PI rather than spinning 350 degrees backward');

  // 4. Non-KO hit reaction fades stanceDrop & CoM shifts smoothly to zero at progress=1 so recovery never pops vertically
  const endRecover = computeHitReactionAnatomy({
    zone: 'gut_solar',
    sideSign: -1,
    impactForce: 0.9,
    progress: 1.0,
    localDirX: 0,
    localDirZ: -1,
    isKo: false,
  });
  assert.ok(endRecover.stanceDrop < 0.002, `Expected non-KO stanceDrop to fade to ~0 at p=1, got ${endRecover.stanceDrop}`);
  assert.ok(Math.abs(endRecover.comShiftZ) < 0.002);
});

test('Combat God LV.4 AI enforces extreme parry/feint-cancel reactivity, Phase 2 single-hit combo breakers, and immediate stunned okizeme punishes', async () => {
  const {
    AI_DIFFICULTY_PROFILES,
    COMBAT_GODS_HAND_COMBO,
    MAX_ENERGY,
    createInitialRivalCombatState,
    decideRivalCombatAction,
  } = await import('./combatLogic');

  const rookie = AI_DIFFICULTY_PROFILES.rookie;
  const challenger = AI_DIFFICULTY_PROFILES.challenger;
  const master = AI_DIFFICULTY_PROFILES.master;
  const god = AI_DIFFICULTY_PROFILES.combat_god;

  assert.ok(
    rookie.parryChance < challenger.parryChance &&
      challenger.parryChance < master.parryChance &&
      master.parryChance < god.parryChance,
  );
  assert.ok(god.parryChance >= 0.9 && god.weaveChance >= 0.85 && god.decisionCooldownScale <= 0.2);

  // Initial Rival state starts primed with full energy and bolstered guard pool
  const initRival = createInitialRivalCombatState();
  assert.equal(initRival.energy, MAX_ENERGY);
  assert.ok(initRival.maxGuardMeter >= 180);

  // 1. Startup Feint-Cancel during early windup when player tries to interrupt
  const feintRival = createInitialRivalCombatState();
  feintRival.activeSpec = COMBAT_GODS_HAND_COMBO[4];
  feintRival.attackTimer = feintRival.activeSpec.activeStart * 0.72; // before active frames
  feintRival.parryCooldown = 0;
  const feintDecision = decideRivalCombatAction(feintRival, {
    dist: 2.3,
    playerAttacking: true,
    playerStunned: false,
    phase: 1,
    difficulty: 'combat_god',
    rng: () => 0.15,
  });
  assert.ok(
    feintDecision.action === 'parry_guard' || feintDecision.action === 'micro_weave',
    `Combat God AI must feint-cancel early startup into parry/weave, got ${feintDecision.action}`,
  );

  // 2. Phase 2 Combat God breaks out after just 1 hit taken when cooldown is up
  const p2Breaker = createInitialRivalCombatState();
  p2Breaker.hitReactionTimer = 0.18;
  p2Breaker.consecutiveHitsTaken = 1;
  p2Breaker.comboBreakerCooldown = 0;
  p2Breaker.specialCooldown = 0;
  const p2BreakRes = decideRivalCombatAction(p2Breaker, {
    dist: 2.4,
    playerAttacking: true,
    playerStunned: false,
    phase: 2,
    difficulty: 'combat_god',
    rng: () => 0.9,
  });
  assert.equal(p2BreakRes.wasComboBreaker, true);
  assert.equal(p2BreakRes.action, 'special_shockwave');

  // 3. Immediate Okizeme Punish when player is stunned (even if decisionCooldown wasn't 0)
  const okiRival = createInitialRivalCombatState();
  okiRival.decisionCooldown = 0.08;
  okiRival.specialCooldown = 0;
  const okiDecision = decideRivalCombatAction(okiRival, {
    dist: 2.6,
    playerAttacking: false,
    playerStunned: true,
    phase: 1,
    difficulty: 'combat_god',
    rng: () => 0.15,
  });
  assert.equal(okiDecision.wasPunish, true);
  assert.ok(
    okiDecision.action === 'special_dash_through' ||
      okiDecision.action === 'special_flurry' ||
      okiDecision.action === 'dash_strike',
  );
});

test('Symmetric Player Daze stagger builds on enemy combo hits, triggers 2.8s stun with 1.5x damage multiplier, and decays cleanly', async () => {
  const {
    COMBAT_GODS_HAND_COMBO,
    PLAYER_ZZZ_STAGGER_DURATION_SEC,
    ZZZ_STAGGER_DAMAGE_MULTIPLIER,
    applyPlayerZzzDazeHit,
    computePlayerIncomingDaze,
    stepPlayerDazeState,
  } = await import('./combatLogic');

  const daze = { daze: 0, maxDaze: 100, staggerTimer: 0 };
  const blockedDaze = computePlayerIncomingDaze(COMBAT_GODS_HAND_COMBO[0], true, 1.18);
  const lightDaze = computePlayerIncomingDaze(COMBAT_GODS_HAND_COMBO[0], false, 1.18);
  const heavyDaze = computePlayerIncomingDaze(COMBAT_GODS_HAND_COMBO[5], false, 1.18);

  assert.ok(blockedDaze < lightDaze && lightDaze < heavyDaze);

  // Land a combo string on player until 100% Daze Stagger triggers
  let triggered = false;
  for (let i = 0; i < 5 && !triggered; i++) {
    const amt = computePlayerIncomingDaze(COMBAT_GODS_HAND_COMBO[i % COMBAT_GODS_HAND_COMBO.length], false, 1.18);
    const res = applyPlayerZzzDazeHit(daze, amt);
    if (res.triggeredStagger) {
      triggered = true;
      assert.equal(res.isStaggered, true);
      assert.equal(res.damageMultiplier, ZZZ_STAGGER_DAMAGE_MULTIPLIER);
    }
  }
  assert.equal(triggered, true, 'Sustained Rival combo must stagger the player');
  assert.equal(daze.staggerTimer, PLAYER_ZZZ_STAGGER_DURATION_SEC);

  // Subsequent hits while staggered still receive 1.5x damage multiplier
  const follow = applyPlayerZzzDazeHit(daze, 20);
  assert.equal(follow.isStaggered, true);
  assert.equal(follow.damageMultiplier, ZZZ_STAGGER_DAMAGE_MULTIPLIER);

  // Stepping past stagger duration clears staggerTimer and resets daze back to 0
  stepPlayerDazeState(daze, 0, PLAYER_ZZZ_STAGGER_DURATION_SEC + 0.1);
  assert.equal(daze.staggerTimer, 0);
  assert.equal(daze.daze, 0);
});

test('computeMartialHandWristDetail and parseComboStepFromAttackId drive fine-grained fist, palm-splay, spear-hand, and corkscrew pronation details', async () => {
  const { computeMartialHandWristDetail, parseComboStepFromAttackId } = await import('./combatLogic');

  assert.equal(parseComboStepFromAttackId('combo_4'), 4);
  assert.equal(parseComboStepFromAttackId(undefined, 'cg_sword_horiz_diag'), 2);
  assert.equal(parseComboStepFromAttackId(undefined, 'cg_sword_iaido_flurry'), 5);

  // 1. Jab/Cross locks tight fists and drives opposite corkscrew forearm pronation across beats 1 & 2
  const jabBeat1 = computeMartialHandWristDetail({
    mode: 'attack',
    isHandToHand: true,
    poseStyle: 'cg_jab',
    attackProgress: 0.24,
  });
  assert.equal(jabBeat1.leftHandShape, 'fist');
  assert.equal(jabBeat1.rightHandShape, 'fist');
  assert.ok(jabBeat1.leftCurl >= 0.95 && jabBeat1.rightCurl >= 0.95);
  assert.ok(jabBeat1.leftForearmPronationRad < -0.5, 'Lead jab must corkscrew pronate');

  const jabBeat2 = computeMartialHandWristDetail({
    mode: 'attack',
    isHandToHand: true,
    poseStyle: 'cg_jab',
    attackProgress: 0.61,
  });
  assert.ok(jabBeat2.rightForearmPronationRad > 0.7, 'Rear cross must corkscrew pronate');

  // 2. Palm Cannon chambers as a fist then flares into an open splayed dorsiflexed palm at strike
  const palmCoil = computeMartialHandWristDetail({
    mode: 'attack',
    isHandToHand: true,
    poseStyle: 'cg_palm_cannon',
    attackProgress: 0.05,
    activeStartFrac: 0.22,
  });
  assert.equal(palmCoil.rightHandShape, 'fist');

  const palmImpact = computeMartialHandWristDetail({
    mode: 'attack',
    isHandToHand: true,
    poseStyle: 'cg_palm_cannon',
    attackProgress: 0.45,
    activeStartFrac: 0.22,
  });
  assert.equal(palmImpact.rightHandShape, 'open_palm');
  assert.ok(palmImpact.rightCurl < 0.15);
  assert.ok(palmImpact.rightFingerSplay > 0.35);
  assert.ok(palmImpact.rightWristPitchRad < -0.5, 'Palm cannon must dorsiflex wrist cleanly');

  // 3. Phantom Blink Pierce forms a razor-flat spear-hand with minimal finger splay
  const spear = computeMartialHandWristDetail({
    mode: 'attack',
    isHandToHand: true,
    poseStyle: 'cg_dash_through',
    attackProgress: 0.45,
    activeStartFrac: 0.18,
  });
  assert.equal(spear.rightHandShape, 'spear_hand');
  assert.ok(spear.rightCurl < 0.12 && spear.rightFingerSplay < 0.05);
});

test('v2.9.1 Wuthering Waves Impulse-Glide Dodge, Hand Combo pacing, Stop blend rates, and Counter-Parry windows operate coherently', async () => {
  const {
    COMBAT_GODS_HAND_COMBO,
    computeCounterParryDazeShred,
    computeDashGlideSpeed,
    computePoseBlendRates,
    isEnemyInCounterParryWindow,
  } = await import('./combatLogic');

  // 1. Impulse-Glide Dodge burst > 20 m/s decelerating smoothly to 7.6 stride without stalling
  const burst = computeDashGlideSpeed(0.15, 21.5, 7.6);
  const mid = computeDashGlideSpeed(0.55, 21.5, 7.6);
  const end = computeDashGlideSpeed(1.0, 21.5, 7.6);
  assert.ok(burst > 20.5 && mid > end && Math.abs(end - 7.6) < 0.01);

  // 2. Readable Wuthering Waves Hand Combo pacing and pocket knockback containment
  for (let i = 0; i < COMBAT_GODS_HAND_COMBO.length; i++) {
    const spec = COMBAT_GODS_HAND_COMBO[i];
    assert.ok(spec.duration >= 0.40, `${spec.id} must have readable >= 0.40s cadence`);
    if (i < 5) {
      assert.ok(spec.knockback <= 3.8, `${spec.id} knockback must stay inside pocket`);
    } else {
      assert.equal(spec.wallSend, true);
    }
  }

  // 3. Active-Attack Counter-Parry window & Daze shred
  assert.equal(
    isEnemyInCounterParryWindow({ state: 'windup', stateTimer: 0.12, telegraphFlash: 'gold' }),
    true,
  );
  assert.equal(
    isEnemyInCounterParryWindow({ state: 'windup', stateTimer: 0.45, telegraphFlash: 'gold' }),
    false,
  );
  assert.equal(
    isEnemyInCounterParryWindow({ state: 'windup', stateTimer: 0.10, telegraphFlash: 'red' }),
    false,
  );
  assert.equal(
    isEnemyInCounterParryWindow({
      state: 'attack',
      stateTimer: 0,
      telegraphFlash: 'gold',
      rivalSpec: COMBAT_GODS_HAND_COMBO[0],
      rivalAttackTimer: 0.12,
    }),
    true,
  );
  assert.ok(computeCounterParryDazeShred({ isBoss: false, isRival: true, playerDamage: 36 }) >= 40);

  // 4. Stop-plant pose blend rates settle smoothly
  const stopRates = computePoseBlendRates({
    mode: 'stop',
    modeAge: 0.05,
    transitionAge: 0.04,
    transitionDuration: 0.12,
  });
  assert.equal(stopRates.isCrossfading, true);
  assert.ok(stopRates.upperRate >= 9.0 && stopRates.legRate <= 16.0);
});
