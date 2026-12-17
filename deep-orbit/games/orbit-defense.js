/* Orbit Defense: a Deep Orbit incremental shooter. Protect the Ember Reach from the Reach swarm and the Ilvani.
   Kestrite is gathered in battle, spent on upgrades in the Hangar, and saved in this browser. */
(function () {
  'use strict';

  var W = 960, H = 640;
  var SAVE_KEY = 'deep-orbit-defense-save';
  var CAMPAIGN_WAVES = 20;
  var SPRITE = {
    drone: 'games/sprites/enemy-drone.png',
    spitter: 'games/sprites/enemy-spitter.png',
    raider: 'games/sprites/enemy-crystal-raider.png',
    bomber: 'games/sprites/enemy-bomber.png',
    boss: 'games/sprites/enemy-boss.png'
  };
  var IMG = {};
  var SHIP_IMG = [0, 1, 2, 3].map(function (i) { var im = new Image(); im.src = 'games/sprites/ship-stage' + i + '.png'; return im; });
  Object.keys(SPRITE).forEach(function (k) { var i = new Image(); i.src = SPRITE[k]; IMG[k] = i; });

  // Enemy types: hp, drawn height, collision radius, kestrite value, score, planet damage on contact
  var ENEMY = {
    drone:   { hp: 3,   h: 54,  r: 18, value: 1, score: 10,  planetDmg: 8,  speed: 95 },
    spitter: { hp: 6,   h: 62,  r: 22, value: 2, score: 25,  planetDmg: 10, speed: 55 },
    raider:  { hp: 10,  h: 66,  r: 24, value: 3, score: 45,  planetDmg: 14, speed: 120 },
    bomber:  { hp: 22,  h: 92,  r: 36, value: 5, score: 90,  planetDmg: 25, speed: 38 },
    boss:    { hp: 200, h: 170, r: 62, value: 25, score: 500, planetDmg: 60, speed: 60 },
    turret:  { hp: 14,  h: 60,  r: 26, value: 3, score: 40,  planetDmg: 0,  speed: 0 }
  };

  // Rocks and derelicts live in S.rocks. Sizes: rock L splits into two rock S when shot.
  var ROCK = { L: { r: 34, hp: 6, value: 2, score: 15, planetDmg: 6, contact: 10 },
    S: { r: 16, hp: 2, value: 1, score: 5, planetDmg: 3, contact: 4 },
    derelict: { r: 44, hp: 28, value: 8, score: 80, planetDmg: 10, contact: 16 } };

  var HANGAR = [
    { id: 'plating', name: 'Hull Plating', max: 3, base: 60,
      desc: 'Adds hull strength and armor plates. Gold trim at level 2, crystal armor at level 3.' },
    { id: 'core', name: 'Cannon Core', max: 3, base: 50,
      desc: 'Stronger shots for every cannon. Glowing core in the cockpit.' },
    { id: 'shieldGen', name: 'Shield Generator', max: 3, base: 60,
      desc: 'Adds shield capacity that absorbs damage before your hull.' },
    { id: 'magnet', name: 'Kestrite Magnet', max: 3, base: 40,
      desc: 'Pulls falling kestrite toward your ship from farther away.' },
    { id: 'planetDef', name: 'Planet Defense', max: 3, base: 70,
      desc: 'Adds hull to the planet, so more enemies can get through.' },
    { id: 'startWeapon', name: 'Starting Battery', max: 2, base: 90,
      desc: 'Begin each run with an extra cannon barrel.' }
  ];

  var RUN_CARDS = [
    { id: 'weapon', name: 'Pulse Array', max: 4, desc: '+1 cannon barrel and faster fire.' },
    { id: 'spread', name: 'Spread Shot', max: 2, desc: 'Diagonal side bullets.' },
    { id: 'shield', name: 'Shield Relay', max: 3, desc: '+30 shield and faster regeneration.' },
    { id: 'engines', name: 'Afterburners', max: 2, desc: 'Faster ship and longer flames.' },
    { id: 'missiles', name: 'Homing Pods', max: 2, desc: 'Missiles that seek out enemies.' },
    { id: 'drones', name: 'Escort Drones', max: 3, desc: 'Drones orbit your ship and shoot.' },
    { id: 'overcharge', name: 'Overcharge', max: 3, desc: '+20% damage per level.' },
    { id: 'repair', name: 'Emergency Repair', max: 99, desc: 'Restore your hull and the planet.' }
  ];
  var CARD_NAME = {};
  RUN_CARDS.forEach(function (c) { CARD_NAME[c.id] = c; });

  // ---------- Save ----------
  function defaultSave() {
    return { bank: 0, hangar: { plating: 0, core: 0, shieldGen: 0, magnet: 0, planetDef: 0, startWeapon: 0 },
      best: { campaign: 0, endless: 0 }, campaignClear: false };
  }
  function loadSave() {
    var s = defaultSave();
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      if (typeof raw.bank === 'number') s.bank = raw.bank;
      if (raw.hangar) Object.keys(s.hangar).forEach(function (k) { if (typeof raw.hangar[k] === 'number') s.hangar[k] = raw.hangar[k]; });
      if (raw.best) { s.best.campaign = raw.best.campaign || 0; s.best.endless = raw.best.endless || 0; }
      s.campaignClear = !!raw.campaignClear;
    } catch (e) {}
    return s;
  }
  var save = loadSave();
  function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  // ---------- Canvas + DOM ----------
  var wrap = document.getElementById('og-wrap');
  if (!wrap) return;
  var canvas = document.getElementById('og-canvas');
  var ctx = canvas.getContext('2d');
  var overlay = document.getElementById('og-overlay');
  var toolbar = document.getElementById('og-tools');

  // ---------- State ----------
  var S = null;             // run state
  var mode = 'title';       // title | play | pick | over | victory | hangar | help
  var paused = false;
  var visible = false;
  var keys = {};
  var pointer = { down: false, x: W / 2, y: H - 110 };
  var stars = [];
  var lastT = 0, time = 0;
  for (var i = 0; i < 160; i++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 0.9, p: Math.random() * 6.28, s: 1 + Math.random() * 2.5 });
  }

  function hangarLevel(id) { return save.hangar[id] || 0; }
  function maxHull() { return 100 + 25 * hangarLevel('plating'); }
  function planetMax() { return 300 + 100 * hangarLevel('planetDef'); }
  function maxShield() { return 40 * hangarLevel('shieldGen') + 30 * S.run.shield; }
  function shieldRegen() { return 4 + 4 * S.run.shield; }
  function dmgMult() { return (1 + 0.2 * hangarLevel('core')) * (1 + 0.2 * S.run.overcharge); }
  function barrels() { return Math.min(5, 1 + S.run.weapon); }
  // Gentle auto-aim: pulse shots lean toward the nearest target in range, up to 30 degrees either side
  function autoAim(x, y) {
    var best = null, bd = 430;
    S.enemies.forEach(function (e) { if (e.y > 0) { var d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } } });
    S.rocks.forEach(function (r) { var d = Math.hypot(r.x - x, r.y - y); if (d < bd) { bd = d; best = r; } });
    if (!best) return 0;
    var a = Math.atan2(best.x - x, y - best.y);
    return Math.max(-0.52, Math.min(0.52, a));
  }

  function fireCd() { return 0.2 / (1 + 0.1 * S.run.weapon); }
  function shipSpeed() { return 340 * (1 + 0.2 * S.run.engines); }
  function magnetR() { return 70 + 30 * hangarLevel('magnet'); }

  function newRun() {
    S = { banked: false,
      run: { weapon: hangarLevel('startWeapon'), spread: 0, shield: 0, engines: 0, missiles: 0, drones: 0, overcharge: 0, kestrite: 0, kills: 0, score: 0, wave: 0 },
      endless: false, wave: 0, waveT: 0, queue: [], enemies: [], rocks: [], bullets: [], ebullets: [], crystals: [], parts: [],
      ship: { x: W / 2, y: H - 110, hull: maxHull(), shield: 0, fire: 0, mis: 0, inv: 0, hit: 0, regenDelay: 0, tilt: 0 },
      planet: planetMax(), planetMax: planetMax(), flashRed: 0, bossAlive: false, endTime: 0, clock: 0
    };
    S.ship.shield = maxShield();
    S.ship.hull = maxHull();
  }

  // ---------- Rocks, derelicts ----------
  function spawnRock(kind, x, y) {
    var d = ROCK[kind];
    var hp = d.hp * hpMult();
    var r = { kind: kind, x: x, y: y, hp: hp, maxHp: hp, r: d.r, rot: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 1.6, seed: Math.random() * 1000, flash: 0 };
    if (kind === 'derelict') { r.vx = (Math.random() - 0.5) * 30; r.vy = 26 + Math.random() * 10; }
    else { r.vx = (Math.random() - 0.5) * 70; r.vy = (kind === 'L' ? 55 : 95) + Math.random() * 35; }
    S.rocks.push(r);
  }

  function dropKestrite(x, y, n) {
    for (var i = 0; i < n; i++) {
      S.crystals.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 20, t: Math.random() * 6, v: 1 });
    }
  }

  function destroyRock(r, byPlayer) {
    var d = ROCK[r.kind];
    sfx.boom(r.kind === 'derelict');
    burst(r.x, r.y, r.kind === 'derelict' ? '#ffb347' : '#c9b79a', r.kind === 'derelict' ? 50 : 14, r.kind === 'derelict' ? 220 : 120);
    dropKestrite(r.x, r.y, d.value);
    if (byPlayer) { S.run.score += d.score; S.run.kills += 1; }
    if (r.kind === 'L') {
      // Large rocks break into two pieces that keep drifting
      for (var k = 0; k < 2; k++) {
        var piece = { kind: 'S', x: r.x, y: r.y, hp: ROCK.S.hp * hpMult(), maxHp: ROCK.S.hp * hpMult(), r: ROCK.S.r,
          rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 3, seed: Math.random() * 1000, flash: 0,
          vx: (k ? 1 : -1) * (40 + Math.random() * 40), vy: 60 + Math.random() * 40 };
        S.rocks.push(piece);
      }
    }
  }

  function updateRocks(dt) {
    var s = S.ship;
    for (var i = S.rocks.length - 1; i >= 0; i--) {
      var r = S.rocks[i];
      r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt; r.flash = Math.max(0, r.flash - dt);
      if (r.kind === 'derelict') r.x += Math.sin(S.clock * 0.5 + r.seed) * 12 * dt;
      if (r.x < -80 || r.x > W + 80) { S.rocks.splice(i, 1); continue; }
      if (r.y > H - 20) {
        hurtPlanet(ROCK[r.kind].planetDmg);
        burst(r.x, H - 30, '#9fe7ff', 8, 100);
        S.rocks.splice(i, 1); continue;
      }
      if (r.y > H + 120) { S.rocks.splice(i, 1); continue; }
      // Ship contact: rocks shatter, derelicts push back and hurt
      if (Math.hypot(r.x - s.x, r.y - s.y) < r.r + 20) {
        hurtShip(ROCK[r.kind].contact);
        if (r.kind === 'derelict') { r.vy = Math.max(-60, r.vy - 40); burst(r.x, r.y, '#ffd27a', 10, 140); }
        else { destroyRock(r, false); S.rocks.splice(i, 1); }
      }
    }
  }

  // ---------- Waves ----------
  function hpMult() { return S.endless && S.wave > CAMPAIGN_WAVES ? 1 + (S.wave - CAMPAIGN_WAVES) * 0.15 : 1; }
  function countMult() { return S.endless && S.wave > CAMPAIGN_WAVES ? 1 + (S.wave - CAMPAIGN_WAVES) * 0.08 : 1; }

  // Wave length grows with the wave number. A campaign of 20 waves lands near 30 minutes
  // including the clear-out and the upgrade pick between waves.
  function waveSpan(w) { return 42 + w * 2.6; }

  function buildWave(w) {
    var q = [];
    var c = countMult();
    var span = waveSpan(w);
    var drones = Math.round((5 + w * 1.6) * c);
    var spitters = w >= 3 ? Math.floor((w - 1) / 2 * c) : 0;
    var raiders = w >= 6 ? Math.round((1 + Math.floor((w - 4) / 3)) * c) : 0;
    var bombers = w >= 9 ? Math.round((1 + Math.floor((w - 7) / 3)) * c) : 0;
    var turrets = w >= 7 ? 1 + Math.floor((w - 7) / 6) : 0;
    var rocks = Math.round(2 + w * 0.7 * c);
    var derelicts = w >= 4 ? 1 + Math.floor((w - 4) / 5) : 0;
    var i;
    // Drones arrive in flights of three, spread across the first part of the wave
    for (i = 0; i < drones; i++) {
      var grp = Math.floor(i / 3);
      var groups = Math.ceil(drones / 3);
      q.push({ t: 0.5 + (grp / Math.max(1, groups)) * span * 0.55 + (i % 3) * 0.4, type: 'drone' });
    }
    for (i = 0; i < spitters; i++) q.push({ t: span * (0.1 + Math.random() * 0.7), type: 'spitter' });
    for (i = 0; i < raiders; i++) q.push({ t: span * (0.2 + Math.random() * 0.6), type: 'raider' });
    for (i = 0; i < bombers; i++) q.push({ t: span * (0.25 + Math.random() * 0.6), type: 'bomber' });
    for (i = 0; i < turrets; i++) q.push({ t: span * (0.05 + i * 0.2), type: 'turret' });
    for (i = 0; i < rocks; i++) q.push({ t: span * Math.random() * 0.95, type: 'rock' });
    for (i = 0; i < derelicts; i++) q.push({ t: span * (0.15 + Math.random() * 0.5), type: 'derelict' });
    if (w % 5 === 0) q.push({ t: 2, type: 'boss' });
    q.sort(function (a, b) { return a.t - b.t; });
    return q;
  }

  function startWave() {
    S.wave += 1;
    S.run.wave = S.wave;
    S.waveT = 0;
    S.queue = buildWave(S.wave);
    S.bossAlive = S.queue.some(function (e) { return e.type === 'boss'; });
    mode = 'play';
    hideOverlay();
    updateHud();
  }

  function createEnemy(type, x, y) {
    var d = ENEMY[type];
    var hp = d.hp * hpMult() * (type === 'boss' ? 1 + S.wave * 0.12 : 1);
    return { type: type, x: x, y: y, hp: hp, maxHp: hp, t: 0, ph: Math.random() * 6.28,
      fire: 1 + Math.random() * 1.5, summon: 6, flash: 0, dashed: false, dx: 0, dy: 0, hold: 120 + Math.random() * 110 };
  }

  function spawnEntry(e) {
    var x = 80 + Math.random() * (W - 160);
    if (e.type === 'rock') { spawnRock(Math.random() < 0.6 ? 'L' : 'S', 50 + Math.random() * (W - 100), -40); return; }
    if (e.type === 'derelict') { spawnRock('derelict', 90 + Math.random() * (W - 180), -60); return; }
    if (e.type === 'turret') { S.enemies.push(createEnemy('turret', 160 + Math.random() * (W - 320), 96)); return; }
    if (e.type === 'boss') { sfx.warn(); S.enemies.push(createEnemy('boss', W / 2, -120)); return; }
    if (e.type === 'drone') x = 120 + (Math.random() * (W - 240));
    S.enemies.push(createEnemy(e.type, x, -40));
  }

  // ---------- Sounds-free feedback helpers ----------
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, sp = (Math.random() * 0.8 + 0.2) * speed;
      S.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, max: 1, c: color, r: 1 + Math.random() * 2.5 });
    }
  }

  // ---------- Damage ----------
  function hurtShip(d) {
    var s = S.ship;
    if (s.inv > 0) return;
    S.flashRed = 0.25;
    sfx.hurt();
    s.regenDelay = 3;
    var absorbed = Math.min(s.shield, d);
    s.shield -= absorbed;
    s.hull -= (d - absorbed);
    s.inv = 0.25;
    if (s.hull <= 0) { s.hull = 0; gameOver('Your warship was destroyed.'); }
  }
  function hurtPlanet(d) {
    S.planet -= d;
    sfx.planet();
    if (S.planet <= 0) { S.planet = 0; gameOver('The planet was overrun.'); }
  }

  function killEnemy(e, byPlayer) {
    var d = ENEMY[e.type];
    sfx.boom(e.type === 'boss');
    burst(e.x, e.y, e.type === 'boss' ? '#ffb347' : '#ff6b6b', e.type === 'boss' ? 60 : 16, e.type === 'boss' ? 260 : 150);
    for (var i = 0; i < d.value; i++) {
      S.crystals.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 20, t: Math.random() * 6, v: 1 });
    }
    if (byPlayer) { S.run.score += d.score; S.run.kills += 1; }
    if (e.type === 'boss') S.bossAlive = false;
  }

  // ---------- Update ----------
  function update(dt) {
    var s = S.ship;
    S.clock += dt;
    S.waveT += dt;

    // Ship movement
    var tx = s.x, ty = s.y;
    var spd = shipSpeed();
    if (pointer.down) { tx = pointer.x; ty = pointer.y; }
    else {
      var vx = 0, vy = 0;
      if (keys.ArrowLeft || keys.KeyA) vx -= 1;
      if (keys.ArrowRight || keys.KeyD) vx += 1;
      if (keys.ArrowUp || keys.KeyW) vy -= 1;
      if (keys.ArrowDown || keys.KeyS) vy += 1;
      if (vx || vy) { var m = Math.hypot(vx, vy); tx = s.x + vx / m * 200; ty = s.y + vy / m * 200; }
    }
    var dx = tx - s.x, dy = ty - s.y;
    var dist = Math.hypot(dx, dy);
    var step = Math.min(dist, spd * dt);
    if (dist > 0.01) { s.x += dx / dist * step; s.y += dy / dist * step; }
    s.x = Math.max(40, Math.min(W - 40, s.x));
    s.y = Math.max(300, Math.min(H - 70, s.y));
    s.tilt += ((dx / 200) * 0.25 - s.tilt) * Math.min(1, dt * 8);
    s.inv = Math.max(0, s.inv - dt);
    s.hit = Math.max(0, s.hit - dt);
    S.flashRed = Math.max(0, S.flashRed - dt);

    // Shield regen
    s.regenDelay = Math.max(0, s.regenDelay - dt);
    if (s.regenDelay <= 0) s.shield = Math.min(maxShield(), s.shield + shieldRegen() * dt);

    // Auto fire: pulse cannons
    s.fire -= dt;
    if (s.fire <= 0) {
      s.fire = fireCd();
      sfx.shot();
      var n = barrels(), dmg = 1 * dmgMult();
      for (var b = 0; b < n; b++) {
        var ox = (b - (n - 1) / 2) * 11;
        var ang = autoAim(s.x + ox, s.y - 46);
        S.bullets.push({ x: s.x + ox, y: s.y - 46, vx: Math.sin(ang) * 640, vy: -Math.cos(ang) * 640, dmg: dmg, kind: 'pulse', life: 1.6 });
      }
      if (S.run.spread > 0) {
        var sp = [[-120, -520], [120, -520]];
        if (S.run.spread > 1) sp = sp.concat([[-60, -600], [60, -600]]);
        sp.forEach(function (v) { S.bullets.push({ x: s.x, y: s.y - 30, vx: v[0], vy: v[1], dmg: dmg * 0.7, kind: 'pulse', life: 1.2 }); });
      }
    }
    // Missiles
    if (S.run.missiles > 0) {
      s.mis -= dt;
      if (s.mis <= 0) {
        s.mis = 1.3;
        for (var p = 0; p < S.run.missiles; p++) {
          var px = s.x + (p === 0 ? -34 : 34);
          S.bullets.push({ x: px, y: s.y - 10, vx: (p === 0 ? -60 : 60), vy: -260, dmg: 4 * dmgMult(), kind: 'missile', life: 3.2 });
        }
      }
    }

    // Spawn
    while (S.queue.length && S.queue[0].t <= S.waveT) spawnEntry(S.queue.shift());

    // Enemies
    var hp = hpMult();
    for (var k = S.enemies.length - 1; k >= 0; k--) {
      var e = S.enemies[k];
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      var sp2 = ENEMY[e.type].speed * (S.endless && S.wave > CAMPAIGN_WAVES ? 1 + (S.wave - CAMPAIGN_WAVES) * 0.04 : 1);
      if (e.type === 'drone') {
        e.y += sp2 * dt; e.x += Math.sin(e.t * 2.2 + e.ph) * 60 * dt;
      } else if (e.type === 'spitter') {
        if (e.y < 150 + (e.ph * 10 % 60)) e.y += sp2 * dt;
        else e.x += Math.sin(e.t * 0.9 + e.ph) * 50 * dt;
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 0) { e.fire = 2.4; S.ebullets.push({ x: e.x, y: e.y + 20, vx: 0, vy: 170, r: 7, dmg: 10, kind: 'acid' }); }
      } else if (e.type === 'raider') {
        if (!e.dashed) {
          e.y += 120 * dt; e.x += Math.sin(e.t * 3 + e.ph) * 90 * dt;
          if (e.y > 240) {
            e.dashed = true;
            var ang = Math.atan2(s.y - e.y, s.x - e.x);
            var spd3 = 330 + S.wave * 6;
            e.dx = Math.cos(ang) * spd3; e.dy = Math.sin(ang) * spd3;
          }
        } else { e.x += e.dx * dt; e.y += e.dy * dt; }
      } else if (e.type === 'bomber') {
        e.y += sp2 * dt; e.x += Math.sin(e.t * 0.8 + e.ph) * 70 * dt;
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 0) {
          e.fire = 1.9;
          var a2 = Math.atan2(s.y - e.y, s.x - e.x);
          S.ebullets.push({ x: e.x, y: e.y + 40, vx: Math.cos(a2) * 160, vy: Math.sin(a2) * 160, r: 9, dmg: 14, kind: 'shot' });
        }
      } else if (e.type === 'turret') {
        e.fire -= dt;
        if (e.fire <= 0) {
          e.fire = 1.8 + Math.random() * 0.6;
          var at = Math.atan2(s.y - e.y, s.x - e.x);
          e.aim = at;
          S.ebullets.push({ x: e.x, y: e.y + 22, vx: Math.cos(at) * 210, vy: Math.sin(at) * 210, r: 7, dmg: 10, kind: 'shot' });
        }
      } else if (e.type === 'boss') {
        if (e.y < 130) e.y += 60 * dt;
        else e.x = W / 2 + Math.sin(e.t * 0.6) * (W * 0.32);
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 0) {
          e.fire = 2.0;
          for (var q = -1; q <= 1; q++) {
            var aa = Math.PI / 2 + q * 0.26;
            S.ebullets.push({ x: e.x, y: e.y + 60, vx: Math.cos(aa) * 170, vy: Math.sin(aa) * 170, r: 9, dmg: 12, kind: 'shot' });
          }
        }
        if (e.hp < e.maxHp * 0.6) {
          e.summon -= dt;
          if (e.summon <= 0) { e.summon = 7; for (var z = 0; z < 3; z++) S.enemies.push(createEnemy('drone', e.x + (z - 1) * 60, e.y + 60)); }
        }
      }

      // Reached the planet
      if (e.y > H - 30 && e.type !== 'boss') {
        hurtPlanet(ENEMY[e.type].planetDmg * hp * 0.5);
        burst(e.x, H - 40, '#9fe7ff', 10, 120);
        S.enemies.splice(k, 1);
        continue;
      }
      if (e.type === 'boss' && e.y > H - 150) { hurtPlanet(60 * dt * 3); }

      // Bullet hits handled below; contact with ship
      var rr = ENEMY[e.type].r;
      if (e.type !== 'turret' && Math.hypot(e.x - s.x, e.y - s.y) < rr + 22) {
        hurtShip(e.type === 'raider' ? 12 : 6);
        if (e.type !== 'boss') { killEnemy(e, false); S.enemies.splice(k, 1); }
        else { e.hp -= 30; e.flash = 0.1; }
        continue;
      }
      if (e.y > H + 80 || e.x < -200 || e.x > W + 200) { S.enemies.splice(k, 1); }
    }

    updateRocks(dt);

    // Escort drones
    var nd = S.run.drones;
    if (nd > 0) {
      S.droneCd = (S.droneCd || 0) - dt;
      if (S.droneCd <= 0) {
        S.droneCd = 0.6;
        for (var d2 = 0; d2 < nd; d2++) {
          var ang2 = S.clock * 1.5 + d2 * (6.28 / nd);
          var dxp = s.x + Math.cos(ang2) * 64, dyp = s.y + Math.sin(ang2) * 22;
          S.bullets.push({ x: dxp, y: dyp, vx: 0, vy: -520, dmg: 0.8 * dmgMult(), kind: 'pulse', life: 1.2 });
        }
      }
    }

    // Player bullets
    for (var bi = S.bullets.length - 1; bi >= 0; bi--) {
      var bl = S.bullets[bi];
      bl.life -= dt;
      if (bl.kind === 'missile') {
        var best = null, bd = 1e9;
        S.enemies.forEach(function (en) { var dd = Math.hypot(en.x - bl.x, en.y - bl.y); if (dd < bd) { bd = dd; best = en; } });
        if (best) {
          var want = Math.atan2(best.y - bl.y, best.x - bl.x);
          var cur = Math.atan2(bl.vy, bl.vx);
          var diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          var nxt = cur + Math.max(-4 * dt, Math.min(4 * dt, diff));
          var spm = 360;
          bl.vx = Math.cos(nxt) * spm; bl.vy = Math.sin(nxt) * spm;
        }
        if (Math.random() < 0.5) S.parts.push({ x: bl.x, y: bl.y, vx: 0, vy: 0, life: 0.3, max: 0.3, c: '#ffd9a0', r: 1.8 });
      }
      bl.x += bl.vx * dt; bl.y += bl.vy * dt;
      var hit = false;
      if (bl.life <= 0 || bl.y < -20 || bl.x < -20 || bl.x > W + 20) { S.bullets.splice(bi, 1); continue; }
      for (var ei = 0; ei < S.enemies.length; ei++) {
        var en2 = S.enemies[ei];
        if (en2.y < 0) continue;
        if (Math.hypot(en2.x - bl.x, en2.y - bl.y) < ENEMY[en2.type].r + 4) {
          en2.hp -= bl.dmg; en2.flash = 0.1;
          hit = true; sfx.hit();
          burst(bl.x, bl.y, bl.kind === 'missile' ? '#ffd9a0' : '#9fe7ff', 3, 80);
          if (en2.hp <= 0) { killEnemy(en2, true); S.enemies.splice(ei, 1); }
          break;
        }
      }
      if (!hit) {
        for (var ri = 0; ri < S.rocks.length; ri++) {
          var rk = S.rocks[ri];
          if (Math.hypot(rk.x - bl.x, rk.y - bl.y) < rk.r) {
            rk.hp -= bl.dmg; rk.flash = 0.08; hit = true; sfx.hit();
            burst(bl.x, bl.y, '#dbe6f2', 3, 70);
            if (rk.hp <= 0) { destroyRock(rk, true); S.rocks.splice(ri, 1); }
            break;
          }
        }
      }
      if (hit) S.bullets.splice(bi, 1);
    }

    // Enemy bullets
    for (var eb = S.ebullets.length - 1; eb >= 0; eb--) {
      var b2 = S.ebullets[eb];
      b2.x += b2.vx * dt; b2.y += b2.vy * dt;
      if (Math.hypot(b2.x - s.x, b2.y - s.y) < b2.r + 18) { hurtShip(b2.dmg); burst(b2.x, b2.y, '#9bff6a', 8, 110); S.ebullets.splice(eb, 1); continue; }
      if (b2.y > H + 20 || b2.x < -40 || b2.x > W + 40 || b2.y < -40) S.ebullets.splice(eb, 1);
    }

    // Kestrite pickups
    var mr = magnetR();
    for (var c = S.crystals.length - 1; c >= 0; c--) {
      var cr = S.crystals[c];
      cr.t += dt;
      var dd2 = Math.hypot(s.x - cr.x, s.y - cr.y);
      if (dd2 < mr) {
        var pull = 420 * dt + 0;
        cr.x += (s.x - cr.x) / dd2 * pull; cr.y += (s.y - cr.y) / dd2 * pull;
      } else cr.y += cr.vy * dt;
      if (dd2 < 26) { S.run.kestrite += cr.v; S.crystals.splice(c, 1); sfx.pickup(); burst(cr.x, cr.y, '#ff8a7a', 4, 60); continue; }
      if (cr.y > H + 10) S.crystals.splice(c, 1);
    }

    // Particles
    for (var pi = S.parts.length - 1; pi >= 0; pi--) {
      var pt = S.parts[pi];
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96;
      if (pt.life <= 0) S.parts.splice(pi, 1);
    }

    // Wave progress
    if (mode === 'play' && S.queue.length === 0 && S.enemies.length === 0 && S.rocks.length === 0) {
      waveCleared();
    }
    updateHud();
  }

  // ---------- Wave clear and upgrade picks ----------
  function waveCleared() {
    sfx.wave();
    var bonus = 10 + S.wave * 2;
    S.bonus = bonus;
    // Field repairs between waves: the hull recovers a fifth of its maximum
    S.ship.hull = Math.min(maxHull(), S.ship.hull + maxHull() * 0.2);
    S.run.kestrite += bonus;
    if (!S.endless && S.wave >= CAMPAIGN_WAVES && S.bossAlive === false) {
      save.campaignClear = true; writeSave();
      mode = 'victory';
      sfx.victory();
      showVictory(bonus);
      return;
    }
    mode = 'pick';
    showPick(bonus);
  }

  function pickOptions() {
    var pool = RUN_CARDS.filter(function (c) {
      var lvl = S.run[c.id] || 0;
      return lvl < c.max;
    });
    // Always keep the emergency repair available
    var picks = [];
    var rep = pool.filter(function (c) { return c.id === 'repair'; })[0];
    var rest = pool.filter(function (c) { return c.id !== 'repair'; });
    while (picks.length < 3 && rest.length) {
      var idx = Math.floor(Math.random() * rest.length);
      picks.push(rest.splice(idx, 1)[0]);
    }
    if (rep && picks.length < 3) picks.push(rep);
    return picks;
  }

  function applyCard(id) {
    sfx.pick();
    if (id === 'repair') {
      S.ship.hull = maxHull();
      S.planet = Math.min(S.planetMax, S.planet + 120);
    } else {
      S.run[id] = (S.run[id] || 0) + 1;
      if (id === 'shield') S.ship.shield = Math.min(maxShield(), S.ship.shield + 30);
    }
    if (mode === 'pick') { startWave(); }
  }

  // ---------- Game over ----------
  function bankRun() {
    if (!S || S.banked) return;
    S.banked = true;
    save.bank += S.run.kestrite;
    writeSave();
  }

  function gameOver(reason) {
    if (mode === 'over') return;
    mode = 'over';
    sfx.over();
    bankRun();
    if (S.endless) save.best.endless = Math.max(save.best.endless, S.wave);
    else save.best.campaign = Math.max(save.best.campaign, S.wave);
    writeSave();
    S.reason = reason;
    showOver(reason);
  }

  // ---------- Sound (synthesised with Web Audio; no audio files) ----------
  var SFX_KEY = 'deep-orbit-defense-sfx';
  var sfxOn = true;
  try { sfxOn = localStorage.getItem(SFX_KEY) !== 'off'; } catch (e) {}
  var AC = null, master = null, lastAt = {};
  function audioCtx() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); master.gain.value = 0.35; master.connect(AC.destination);
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') { AC.resume().catch(function () {}); }
    return AC;
  }
  // Limit how often one sound may play, so rapid fire does not become noise
  function canPlay(name, gap) {
    var now = AC ? AC.currentTime : 0;
    if (lastAt[name] !== undefined && now - lastAt[name] < gap) return false;
    lastAt[name] = now; return true;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!sfxOn || !audioCtx() || AC.state !== 'running') return;
    var t0 = AC.currentTime + (delay || 0);
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, cutoff, delay) {
    if (!sfxOn || !audioCtx() || AC.state !== 'running') return;
    var t0 = AC.currentTime + (delay || 0);
    var len = Math.floor(AC.sampleRate * dur);
    var buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    var src = AC.createBufferSource(); src.buffer = buf;
    var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff || 1200;
    var g = AC.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }
  var sfx = {
    shot: function () { if (canPlay('shot', 0.11)) tone(880, 0.07, 'square', 0.05, 330); },
    hit: function () { if (canPlay('hit', 0.06)) noise(0.05, 0.12, 2400); },
    boom: function (big) {
      if (big) { noise(1.1, 0.5, 700); tone(90, 0.8, 'sine', 0.35, 30); }
      else if (canPlay('boom', 0.08)) { noise(0.35, 0.3, 1400); tone(180, 0.2, 'triangle', 0.12, 60); }
    },
    hurt: function () { if (canPlay('hurt', 0.2)) { tone(160, 0.22, 'sawtooth', 0.22, 60); noise(0.2, 0.2, 500); } },
    planet: function () { if (canPlay('planet', 0.5)) { tone(420, 0.3, 'sine', 0.2, 220); tone(420, 0.3, 'sine', 0.15, 220, 0.35); } },
    pickup: function () { if (canPlay('pickup', 0.05)) tone(1180 + Math.random() * 200, 0.09, 'triangle', 0.09, 1600); },
    wave: function () { tone(523, 0.18, 'triangle', 0.2); tone(659, 0.18, 'triangle', 0.2, null, 0.12); tone(784, 0.3, 'triangle', 0.2, null, 0.24); },
    pick: function () { tone(660, 0.12, 'sine', 0.2, 990); },
    warn: function () { tone(220, 0.35, 'sawtooth', 0.14, 330); tone(220, 0.35, 'sawtooth', 0.14, 330, 0.45); tone(220, 0.5, 'sawtooth', 0.14, 330, 0.9); },
    over: function () { tone(330, 0.5, 'sawtooth', 0.2, 110); tone(220, 0.8, 'sawtooth', 0.2, 55, 0.4); },
    victory: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.22, null, i * 0.16); }); },
    click: function () { if (canPlay('click', 0.03)) tone(700, 0.05, 'triangle', 0.12, 500); }
  };

  // ---------- Leaderboard (per browser, top 10 per board) ----------
  var LB_NAME = 'deep-orbit-defense-name';
  function lbKey(endless) { return 'deep-orbit-defense-lb-' + (endless ? 'endless' : 'campaign'); }
  function lbLoad(endless) {
    try { var a = JSON.parse(localStorage.getItem(lbKey(endless)) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function lbSave(endless, entry) {
    var list = lbLoad(endless);
    list.push(entry);
    list.sort(function (a, b) { return b.score - a.score || b.wave - a.wave; });
    list = list.slice(0, 10);
    try { localStorage.setItem(lbKey(endless), JSON.stringify(list)); } catch (e) {}
    return list;
  }
  function lbName() { try { return (localStorage.getItem(LB_NAME) || 'Pilot').slice(0, 16); } catch (e) { return 'Pilot'; } }
  function lbBoardHtml(endless) {
    var list = lbLoad(endless);
    if (!list.length) return '<p class="og-small">No scores yet.</p>';
    var rows = list.map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + r.wave + '</td><td>' + r.score + '</td><td>' + r.kills + '</td></tr>';
    }).join('');
    return '<table class="og-lb"><thead><tr><th>#</th><th>Pilot</th><th>Wave</th><th>Score</th><th>Kills</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  // ---------- Overlay panels ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function setOverlay(html) { overlay.innerHTML = html; overlay.hidden = false; }
  function hideOverlay() { overlay.hidden = true; overlay.innerHTML = ''; }
  function pips(lvl, max) { var s = ''; for (var i = 0; i < max; i++) s += '<span class="og-pip' + (i < lvl ? ' on' : '') + '"></span>'; return '<span class="og-pips">' + s + '</span>'; }

  function showTitle(msg) {
    mode = 'title';
    var canEndless = save.campaignClear;
    setOverlay(
      '<div class="og-panel">' +
      '<div class="og-kicker">DEEP ORBIT</div>' +
      '<h2 class="og-title">Orbit Defense</h2>' +
      '<p class="og-lead">' + (msg || 'The Reach swarm is climbing toward the planet. Hold the orbit. Gather the kestrite that falls from the wreckage and spend it in the Hangar on your warship.') + '</p>' +
      '<div class="og-row">' +
      '<button class="og-btn" data-act="start">Start Campaign</button>' +
      (canEndless ? '<button class="og-btn" data-act="endless">Endless Mode</button>' : '') +
      '<button class="og-btn ghost" data-act="hangar">Hangar</button>' +
      '<button class="og-btn ghost" data-act="help">How to play</button>' +
      '</div>' +
      '<p class="og-small">Kestrite banked: <b>' + save.bank + '</b> &middot; Best wave: campaign ' + save.best.campaign + ', endless ' + save.best.endless + '</p>' +
      '<h3 class="og-lb-h">Top pilots</h3>' + lbBoardHtml(false) +
      '</div>');
  }

  function showHelp() {
    mode = 'help';
    setOverlay(
      '<div class="og-panel">' +
      '<h2 class="og-title small">How to play</h2>' +
      '<ul class="og-list">' +
      '<li><b>Move</b>: arrow keys or WASD. On touch screens, drag your finger anywhere.</li>' +
      '<li><b>Fire</b>: your cannons fire automatically. Stay alive and keep the planet safe.</li>' +
      '<li><b>Kestrite</b>: enemies drop red kestrite crystals. Fly over them, or let the magnet pull them in.</li>' +
      '<li><b>Between waves</b>: pick one upgrade for your ship. Each one changes how your warship looks.</li>' +
      '<li><b>Hangar</b>: when your ship falls, the kestrite you carried is banked. Spend it on permanent upgrades.</li>' +
      '<li><b>Waves</b>: 20 waves with a boss every 5. Endless mode continues after you win, and enemies get harder.</li>' +
      '<li><b>Keys</b>: P or Esc to pause.</li>' +
      '</ul>' +
      '<div class="og-row"><button class="og-btn" data-act="helpback">Back</button></div>' +
      '</div>');
  }

  function showHangar() {
    mode = 'hangar';
    var list = HANGAR.map(function (h) {
      var lvl = hangarLevel(h.id);
      var cost = h.base * (lvl + 1);
      var maxed = lvl >= h.max;
      var can = !maxed && save.bank >= cost;
      return '<div class="og-up">' +
        '<div class="og-up-main"><div class="og-up-name">' + esc(h.name) + ' ' + pips(lvl, h.max) + '</div>' +
        '<div class="og-up-desc">' + esc(h.desc) + '</div></div>' +
        '<button class="og-btn small" data-act="buy" data-id="' + h.id + '"' + (can ? '' : ' disabled') + '>' +
        (maxed ? 'Max' : 'Upgrade &middot; ' + cost) + '</button></div>';
    }).join('');
    setOverlay(
      '<div class="og-panel wide">' +
      '<h2 class="og-title small">Hangar</h2>' +
      '<p class="og-small">Kestrite banked: <b>' + save.bank + '</b></p>' +
      '<div class="og-hangar"><canvas id="og-preview" width="220" height="260"></canvas><div class="og-ups">' + list + '</div></div>' +
      '<div class="og-row"><button class="og-btn ghost" data-act="title">Back</button></div>' +
      '</div>');
    drawPreview();
  }

  function showPick(bonus) {
    var picks = pickOptions();
    var cards = picks.map(function (c) {
      var lvl = S.run[c.id] || 0;
      return '<button class="og-card" data-act="card" data-id="' + c.id + '">' +
        '<div class="og-card-name">' + esc(c.name) + '</div>' +
        '<div class="og-card-desc">' + esc(c.desc) + '</div>' +
        (c.id === 'repair' ? '' : '<div class="og-card-lvl">Level ' + (lvl + 1) + ' of ' + c.max + '</div>') + '</button>';
    }).join('');
    setOverlay(
      '<div class="og-panel wide">' +
      '<div class="og-kicker">WAVE ' + S.wave + ' CLEARED</div>' +
      '<p class="og-lead">+' + bonus + ' kestrite bonus. Choose one upgrade for your warship.</p>' +
      '<div class="og-cards">' + cards + '</div>' +
      '</div>');
  }

  function showVictory(bonus) {
    setOverlay(
      '<div class="og-panel">' +
      '<div class="og-kicker">CAMPAIGN COMPLETE</div>' +
      '<h2 class="og-title">The Reach is quiet</h2>' +
      '<p class="og-lead">The swarm is broken and the planet holds. The Ilvani are still out there, and the Reach still breathes.</p>' +
      '<p class="og-small">Score ' + S.run.score + ' &middot; Kills ' + S.run.kills + ' &middot; Kestrite this run ' + S.run.kestrite + ' (+' + bonus + ' bonus)</p>' +
      scoreForm() +
      '<div class="og-row">' +
      '<button class="og-btn" data-act="endlessgo">Enter Endless Mode</button>' +
      '<button class="og-btn ghost" data-act="hangarEnd">Bank kestrite &amp; visit Hangar</button>' +
      '</div></div>');
  }

  function scoreForm() {
    if (S.scoreSaved) return '<p class="og-small">Score saved to the leaderboard.</p>';
    return '<div class="og-row"><input id="og-name" class="og-input" maxlength="16" value="' + esc(lbName()) + '" aria-label="Pilot name">' +
      '<button class="og-btn small" data-act="lbsave">Save score</button></div>';
  }

  function showOver(reason) {
    setOverlay(
      '<div class="og-panel wide">' +
      '<div class="og-kicker">' + (S.endless ? 'ENDLESS' : 'CAMPAIGN') + '</div>' +
      '<h2 class="og-title">Wave ' + S.wave + '</h2>' +
      '<p class="og-lead">' + esc(reason) + '</p>' +
      '<p class="og-small">Score ' + S.run.score + ' &middot; Kills ' + S.run.kills + ' &middot; Kestrite banked from this run: <b>' + S.run.kestrite + '</b></p>' +
      scoreForm() +
      '<h3 class="og-lb-h">' + (S.endless ? 'Endless' : 'Campaign') + ' leaderboard</h3>' + lbBoardHtml(S.endless) +
      '<div class="og-row">' +
      '<button class="og-btn" data-act="hangarEnd">Visit Hangar</button>' +
      '<button class="og-btn ghost" data-act="retry">Try again</button>' +
      '</div></div>');
  }

  function showPause() {
    setOverlay('<div class="og-panel"><h2 class="og-title small">Paused</h2><div class="og-row"><button class="og-btn" data-act="resume">Resume</button></div></div>');
  }

  // ---------- Ship drawing ----------
  var TIER = [
    { hull: ['#8d9bb3', '#4e5a72'], edge: '#d6e2f2', trim: '#5f6f8f', glow: '#7fd6ff' },
    { hull: ['#a7865a', '#5b4530'], edge: '#e9d2a0', trim: '#d9a441', glow: '#ffd27a' },
    { hull: ['#e1b75c', '#8a5f1f'], edge: '#fff1c2', trim: '#ffd76a', glow: '#fff0a0' },
    { hull: ['#c9f4ff', '#3a86b8'], edge: '#ffffff', trim: '#8fe4ff', glow: '#7ff2ff' }
  ];

  function drawShip(c, x, y, t, L) {
    var stage = SHIP_IMG[Math.max(0, Math.min(3, L.tier))];
    if (stage && stage.complete && stage.naturalWidth) {
      drawShipSprite(c, x, y, t, L, stage);
      return;
    }
    drawShipShapes(c, x, y, t, L);
  }

  function drawShipSprite(c, x, y, t, L, img) {
    var h = 124, w = h * img.naturalWidth / img.naturalHeight;
    c.save();
    c.translate(x, y);
    c.rotate((L.tilt || 0) * 0.5);
    // Engine flames: the sprite's nozzles sit near the bottom of the hull
    var eng = Math.min(4, L.engines);
    for (var e = 0; e < eng; e++) {
      var ex = (e - (eng - 1) / 2) * 16;
      var flick = 0.85 + 0.15 * Math.sin(t * 40 + e * 2);
      var len = (16 + eng * 4) * flick;
      var g = c.createLinearGradient(0, 56, 0, 56 + len);
      g.addColorStop(0, 'rgba(180,240,255,0.9)'); g.addColorStop(1, 'rgba(60,160,255,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(ex - 4, 56); c.lineTo(ex + 4, 56); c.lineTo(ex, 56 + len); c.closePath(); c.fill();
    }
    c.drawImage(img, -w / 2, -h / 2, w, h);
    // Cannon muzzle glow for each barrel
    var nb = Math.min(5, L.barrels);
    for (var b = 0; b < nb; b++) {
      var bx = (b - (nb - 1) / 2) * 9;
      c.fillStyle = 'rgba(180,250,255,' + (0.6 + 0.3 * Math.sin(t * 9 + b)) + ')';
      c.shadowColor = '#7fe6ff'; c.shadowBlur = 8;
      c.beginPath(); c.arc(bx, -h / 2 + 22, 2.4, 0, 6.28); c.fill();
    }
    c.shadowBlur = 0;
    c.restore();
    shipOverlays(c, x, y, t, L);
  }

  function shipOverlays(c, x, y, t, L) {
    if (L.shieldMax > 0 && L.shield > 0) {
      var pct = Math.max(0, Math.min(1, L.shield / L.shieldMax));
      c.save(); c.translate(x, y);
      c.strokeStyle = 'rgba(120,220,255,' + (0.25 + 0.15 * Math.sin(t * 3) + 0.25 * pct) + ')';
      c.lineWidth = 3; c.shadowColor = '#7fd6ff'; c.shadowBlur = 16;
      c.beginPath(); c.arc(0, -4, 72, 0, 6.28 * pct); c.stroke();
      c.restore();
    }
    for (var d = 0; d < L.drones; d++) {
      var da = t * 1.5 + d * (6.28 / L.drones);
      var dx = x + Math.cos(da) * 80, dy = y + Math.sin(da) * 26;
      c.fillStyle = '#c9d6e6'; c.shadowColor = '#7fd6ff'; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(dx, dy - 6); c.lineTo(dx + 5, dy + 4); c.lineTo(dx - 5, dy + 4); c.closePath(); c.fill();
      c.shadowBlur = 0;
    }
  }

  function drawShipShapes(c, x, y, t, L) {
    var tier = TIER[Math.min(3, L.tier)];
    var wingExt = 6 * L.tier;
    c.save();
    c.translate(x, y);
    c.rotate((L.tilt || 0) * 0.5);
    c.scale(1.45, 1.45);

    // Engine flames (behind)
    var eng = L.engines;
    for (var e = 0; e < eng; e++) {
      var ex = (e - (eng - 1) / 2) * 13;
      var flick = 0.85 + 0.15 * Math.sin(t * 40 + e * 2);
      var len = (20 + L.engines * 6) * flick;
      var g = c.createLinearGradient(0, 40, 0, 40 + len);
      g.addColorStop(0, 'rgba(180,240,255,0.95)'); g.addColorStop(0.4, 'rgba(60,160,255,0.6)'); g.addColorStop(1, 'rgba(60,160,255,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(ex - 5, 40); c.lineTo(ex + 5, 40); c.lineTo(ex, 40 + len); c.closePath(); c.fill();
    }

    // Wings
    [-1, 1].forEach(function (sd) {
      c.save(); c.scale(sd, 1);
      var grad = c.createLinearGradient(0, -20, 50 + wingExt, 30);
      grad.addColorStop(0, tier.hull[0]); grad.addColorStop(1, tier.hull[1]);
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(12, -12); c.lineTo(46 + wingExt, 14); c.lineTo(42 + wingExt, 30); c.lineTo(12, 26); c.closePath();
      c.fill();
      c.strokeStyle = tier.edge; c.lineWidth = 1.2; c.stroke();
      // wing panel lines
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(20, 2); c.lineTo(38 + wingExt, 18); c.moveTo(18, 14); c.lineTo(34 + wingExt, 28); c.stroke();
      // armor plate at level 2+
      if (L.tier >= 1) {
        c.fillStyle = tier.trim;
        c.beginPath(); c.moveTo(30 + wingExt, 14); c.lineTo(46 + wingExt, 14); c.lineTo(42 + wingExt, 22); c.lineTo(32 + wingExt, 22); c.closePath(); c.fill();
      }
      // wingtip light
      c.fillStyle = tier.glow; c.shadowColor = tier.glow; c.shadowBlur = 10;
      c.beginPath(); c.arc(44 + wingExt, 22, 2.6, 0, 6.28); c.fill();
      c.shadowBlur = 0;
      // Missile pods
      if (L.missiles > 0) {
        c.fillStyle = '#5a6578'; c.strokeStyle = tier.edge; c.lineWidth = 1;
        c.fillRect(22, -4, 9, 24); c.strokeRect(22, -4, 9, 24);
        c.fillStyle = '#ffb27a'; c.fillRect(22, -8, 9, 4);
      }
      c.restore();
    });

    // Main hull
    var hg = c.createLinearGradient(-22, -50, 22, 42);
    hg.addColorStop(0, tier.hull[0]); hg.addColorStop(0.55, tier.hull[1]); hg.addColorStop(1, '#1a2233');
    c.fillStyle = hg;
    c.beginPath();
    c.moveTo(0, -50); c.lineTo(14, -22); c.lineTo(20, 16); c.lineTo(12, 42); c.lineTo(-12, 42); c.lineTo(-20, 16); c.lineTo(-14, -22); c.closePath();
    c.fill();
    c.strokeStyle = tier.edge; c.lineWidth = 1.6; c.stroke();
    // Panel lines and rivets
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-10, -18); c.lineTo(-14, 30); c.moveTo(10, -18); c.lineTo(14, 30); c.moveTo(-6, 6); c.lineTo(6, 6); c.stroke();
    c.fillStyle = tier.edge;
    for (var r = -1; r <= 1; r += 2) { c.beginPath(); c.arc(r * 9, 26, 1.2, 0, 6.28); c.fill(); }
    // Trim stripe for upgraded tiers
    if (L.tier >= 1) {
      c.strokeStyle = tier.trim; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-14, -22); c.lineTo(0, -50); c.lineTo(14, -22); c.stroke();
    }
    // Cockpit canopy
    var cg = c.createRadialGradient(0, -12, 1, 0, -12, 12);
    cg.addColorStop(0, L.core > 0 ? '#ffffff' : '#bff3ff'); cg.addColorStop(0.5, tier.glow); cg.addColorStop(1, '#1a3550');
    c.fillStyle = cg;
    c.beginPath(); c.ellipse(0, -10, 6 + L.core, 11 + L.core * 0.5, 0, 0, 6.28); c.fill();
    if (L.core > 0) { c.shadowColor = tier.glow; c.shadowBlur = 12 + 4 * L.core; c.fill(); c.shadowBlur = 0; }

    // Barrels
    var n = L.barrels;
    for (var b = 0; b < n; b++) {
      var bx = (b - (n - 1) / 2) * 11;
      c.fillStyle = '#2d3850';
      c.fillRect(bx - 2.2, -68, 4.4, 22);
      c.strokeStyle = tier.edge; c.lineWidth = 0.8; c.strokeRect(bx - 2.2, -68, 4.4, 22);
      c.fillStyle = tier.glow; c.shadowColor = tier.glow; c.shadowBlur = 8;
      c.beginPath(); c.arc(bx, -68, 2.4, 0, 6.28); c.fill(); c.shadowBlur = 0;
    }
    // Spread side barrels
    if (L.spread > 0) {
      [-1, 1].forEach(function (sd) {
        c.save(); c.translate(sd * 16, -22); c.rotate(sd * -0.35);
        c.fillStyle = '#2d3850'; c.fillRect(-2, -14, 4, 16); c.restore();
      });
    }

    c.restore();

    // Shield bubble (outside the rotation)
    if (L.shieldMax > 0 && L.shield > 0) {
      var pct = Math.max(0, Math.min(1, L.shield / L.shieldMax));
      c.save(); c.translate(x, y);
      c.strokeStyle = 'rgba(120,220,255,' + (0.25 + 0.15 * Math.sin(t * 3) + 0.25 * pct) + ')';
      c.lineWidth = 3; c.shadowColor = '#7fd6ff'; c.shadowBlur = 16;
      c.beginPath(); c.arc(0, -4, 62, 0, 6.28 * pct); c.stroke();
      c.restore();
    }

    // Escort drones
    for (var d = 0; d < L.drones; d++) {
      var da = t * 1.5 + d * (6.28 / L.drones);
      var dx = x + Math.cos(da) * 64, dy = y + Math.sin(da) * 22;
      c.fillStyle = '#c9d6e6'; c.shadowColor = '#7fd6ff'; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(dx, dy - 6); c.lineTo(dx + 5, dy + 4); c.lineTo(dx - 5, dy + 4); c.closePath(); c.fill();
      c.shadowBlur = 0;
    }
  }

  function currentShipLook() {
    return { tier: hangarLevel('plating'), core: hangarLevel('core'), barrels: 1 + (S ? S.run.weapon : hangarLevel('startWeapon')),
      spread: S ? S.run.spread : 0, engines: S ? 1 + S.run.engines : 1, missiles: S ? S.run.missiles : 0, drones: S ? S.run.drones : 0,
      shield: S ? S.ship.shield : 0, shieldMax: S ? maxShield() : 40 * hangarLevel('shieldGen'), tilt: 0 };
  }

  function drawPreview() {
    var pc = document.getElementById('og-preview');
    if (!pc) return;
    var pctx = pc.getContext('2d');
    pctx.clearRect(0, 0, pc.width, pc.height);
    var grd = pctx.createRadialGradient(110, 130, 10, 110, 130, 130);
    grd.addColorStop(0, 'rgba(60,110,170,0.35)'); grd.addColorStop(1, 'rgba(3,6,15,0)');
    pctx.fillStyle = grd; pctx.fillRect(0, 0, 220, 260);
    var L = {
      tier: hangarLevel('plating'), core: hangarLevel('core'), barrels: 1 + hangarLevel('startWeapon'),
      spread: 0, engines: 1, missiles: 0, drones: 0, shield: 40 * hangarLevel('shieldGen'), shieldMax: 40 * hangarLevel('shieldGen'), tilt: 0
    };
    drawShip(pctx, 110, 130, time, L);
  }

  // ---------- Background ----------
  function drawBackground(t) {
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#040814'); bg.addColorStop(0.6, '#0a1430'); bg.addColorStop(1, '#070d1f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var neb = ctx.createRadialGradient(W * 0.3, H * 0.2, 10, W * 0.3, H * 0.2, 420);
    neb.addColorStop(0, 'rgba(120,60,180,0.20)'); neb.addColorStop(1, 'rgba(120,60,180,0)');
    ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
    stars.forEach(function (s) {
      s.y += s.z * 14 * (mode === 'play' ? 1 : 0.2) * 0.016;
      if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
      var a = 0.45 + 0.55 * Math.sin(t * s.s + s.p);
      ctx.fillStyle = 'rgba(220,240,255,' + (0.25 + 0.6 * a * s.z) + ')';
      ctx.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6);
    });
  }

  function drawPlanet(t, back) {
    var cx = W / 2, cy = H + 340, R = 380;
    if (back) {
      // Back half of the ring (behind the planet)
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, 580, 96, -0.12, Math.PI, Math.PI * 2); ctx.strokeStyle = 'rgba(90,200,255,0.45)'; ctx.lineWidth = 9; ctx.stroke();
      ctx.restore();
      return;
    }
    var glow = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R + 90);
    glow.addColorStop(0, 'rgba(140,255,80,0.42)'); glow.addColorStop(1, 'rgba(140,255,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R + 90, 0, 6.28); ctx.fill();
    var pg = ctx.createRadialGradient(cx - 150, cy - 220, 40, cx, cy, R);
    pg.addColorStop(0, '#f2fff0'); pg.addColorStop(0.35, '#9be36b'); pg.addColorStop(0.75, '#3f7d2b'); pg.addColorStop(1, '#1d3a18');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.28); ctx.fill();
    // Craters
    [[-120, -210, 26], [60, -240, 18], [150, -170, 30], [-40, -300, 14], [200, -280, 12]].forEach(function (c) {
      ctx.fillStyle = 'rgba(30,60,20,0.35)'; ctx.beginPath(); ctx.arc(cx + c[0], cy + c[1], c[2], 0, 6.28); ctx.fill();
      ctx.strokeStyle = 'rgba(230,255,220,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + c[0], cy + c[1], c[2], 0.8 * Math.PI, 1.8 * Math.PI); ctx.stroke();
    });
    // Front half of the ring
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, 580, 96, -0.12, 0, Math.PI); ctx.strokeStyle = 'rgba(120,220,255,0.8)'; ctx.lineWidth = 10; ctx.shadowColor = '#5ccfff'; ctx.shadowBlur = 16; ctx.stroke();
    ctx.restore();
  }

  function drawTurret(e) {
    var a = e.aim !== undefined ? e.aim : Math.PI / 2;
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.fillStyle = '#3a4456'; ctx.strokeStyle = '#9fb3c8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 6, 26, 14, 0, 0, 6.28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#56627a';
    ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(a - Math.PI / 2);
    ctx.fillStyle = '#2a3142'; ctx.fillRect(-4, -4, 8, 26);
    ctx.fillStyle = '#ff7a6a'; ctx.shadowColor = '#ff5a4a'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(0, 22, 3, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
    ctx.restore();
    ctx.fillStyle = 'rgba(255,90,74,0.85)'; ctx.beginPath(); ctx.arc(-10, 10, 2, 0, 6.28); ctx.arc(10, 10, 2, 0, 6.28); ctx.fill();
    ctx.restore();
    var pct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - 26, e.y - 40, 52, 4);
    ctx.fillStyle = pct > 0.5 ? '#9bff6a' : pct > 0.25 ? '#ffd27a' : '#ff6b6b';
    ctx.fillRect(e.x - 26, e.y - 40, 52 * pct, 4);
  }

  function drawRock(r) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
    var n = r.kind === 'derelict' ? 9 : 10, R = r.r;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.28;
      var rr = R * (0.8 + 0.2 * Math.sin(a * 3 + r.seed) * Math.cos(a * 2 + r.seed * 0.7));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    if (r.flash > 0) ctx.filter = 'brightness(2)';
    if (r.kind === 'derelict') {
      var g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, '#6a7a92'); g.addColorStop(1, '#2a3446');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#9fb3c8'; ctx.lineWidth = 2; ctx.stroke();
      // Hull plates and dead running lights
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-R * 0.6, -R * 0.1); ctx.lineTo(R * 0.6, -R * 0.1); ctx.moveTo(-R * 0.2, R * 0.4); ctx.lineTo(R * 0.4, R * 0.35); ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,120,0.8)';
      ctx.beginPath(); ctx.arc(-R * 0.45, R * 0.15, 2.4, 0, 6.28); ctx.arc(R * 0.5, -R * 0.45, 2.4, 0, 6.28); ctx.fill();
    } else {
      var g2 = ctx.createRadialGradient(-R * 0.3, -R * 0.3, 2, 0, 0, R);
      g2.addColorStop(0, '#8e8170'); g2.addColorStop(1, '#3b342c');
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,20,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      // Kestrite veins
      ctx.strokeStyle = 'rgba(255,90,74,0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-R * 0.3, -R * 0.1); ctx.lineTo(R * 0.1, R * 0.2); ctx.lineTo(R * 0.3, -R * 0.2); ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.restore();
    if (r.kind === 'derelict') {
      var pct = Math.max(0, r.hp / r.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(r.x - 30, r.y - R - 10, 60, 4);
      ctx.fillStyle = pct > 0.5 ? '#9bff6a' : pct > 0.25 ? '#ffd27a' : '#ff6b6b';
      ctx.fillRect(r.x - 30, r.y - R - 10, 60 * pct, 4);
    }
  }

  function drawEnemy(e) {
    if (e.type === 'turret') { drawTurret(e); return; }
    var img = IMG[e.type];
    var d = ENEMY[e.type];
    if (!img || !img.complete || !img.naturalWidth) {
      ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(e.x, e.y, d.r, 0, 6.28); ctx.fill(); return;
    }
    var h = d.h, w = h * img.naturalWidth / img.naturalHeight;
    if (e.flash > 0) ctx.filter = 'brightness(2.4)';
    ctx.drawImage(img, e.x - w / 2, e.y - h / 2, w, h);
    ctx.filter = 'none';
    // Health bar for bigger enemies
    if (e.type === 'boss' || e.type === 'bomber' || e.type === 'raider') {
      var pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - 30, e.y - h / 2 - 8, 60, 4);
      ctx.fillStyle = pct > 0.5 ? '#9bff6a' : pct > 0.25 ? '#ffd27a' : '#ff6b6b';
      ctx.fillRect(e.x - 30, e.y - h / 2 - 8, 60 * pct, 4);
    }
  }

  function drawKestrite(cr, t) {
    var pulse = 0.8 + 0.2 * Math.sin(t * 6 + cr.t * 3);
    ctx.save();
    ctx.translate(cr.x, cr.y); ctx.rotate(cr.t * 2);
    ctx.fillStyle = '#ff5a4a'; ctx.shadowColor = '#ff3b2e'; ctx.shadowBlur = 10 * pulse;
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 0); ctx.lineTo(0, 7); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd1c4'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(2, 0); ctx.lineTo(0, 2); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawHud() {
    var s = S.ship;
    function bar(x, y, w, h, pct, c1, c2) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, w, h);
      var g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), h);
      ctx.strokeStyle = 'rgba(190,230,255,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
    }
    ctx.font = '600 13px Audiowide, Orbitron, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    // Planet (left)
    ctx.fillStyle = '#c9ffb0'; ctx.fillText('PLANET HEALTH', 16, 24);
    bar(16, 30, 220, 12, S.planet / S.planetMax, '#7bd64a', '#d8ff9b');
    // Ship (right)
    var mx = maxHull();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#bff0ff'; ctx.fillText('WARSHIP HULL', W - 16, 24);
    bar(W - 236, 30, 220, 12, s.hull / mx, '#ff8a7a', '#ffd27a');
    var ms = maxShield();
    if (ms > 0) {
      ctx.fillStyle = '#9fe7ff'; ctx.fillText('SHIELD', W - 16, 60);
      bar(W - 236, 66, 220, 8, s.shield / ms, '#3a86b8', '#8fe4ff');
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf9ff';
    ctx.fillText((S.endless ? 'ENDLESS' : 'CAMPAIGN') + ' · WAVE ' + S.wave, W / 2, 26);
    ctx.fillStyle = '#9fe7ff'; ctx.fillText('SCORE ' + S.run.score, W / 2, 46);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb3a6'; ctx.fillText('KESTRITE ' + S.run.kestrite, 16, H - 16);
    if (S.bossAlive) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffd27a'; ctx.fillText('HIVE MOTHERSHIP INBOUND', W / 2, 70); }
    if (S.flashRed > 0) { ctx.fillStyle = 'rgba(255,40,40,' + (S.flashRed * 0.6) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function render(t) {
    drawBackground(t);
    drawPlanet(t, true);
    drawPlanet(t, false);
    if (S) {
      S.crystals.forEach(function (cr) { drawKestrite(cr, t); });
      S.rocks.forEach(drawRock);
      S.enemies.forEach(drawEnemy);
      // Enemy bullets
      S.ebullets.forEach(function (b) {
        var col = b.kind === 'acid' ? '#9bff6a' : '#ff5a5a';
        var g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r * 2.2);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.2, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, 6.28); ctx.fill();
      });
      // Player bullets
      S.bullets.forEach(function (b) {
        if (b.kind === 'missile') {
          ctx.fillStyle = '#ffe2b5'; ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(b.x, b.y, 3.6, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
        } else {
          var grad = ctx.createLinearGradient(b.x, b.y, b.x - b.vx * 0.04, b.y - b.vy * 0.04);
          grad.addColorStop(0, '#eaffff'); grad.addColorStop(1, 'rgba(90,200,255,0)');
          ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.04, b.y - b.vy * 0.04); ctx.stroke();
        }
      });
      // Particles
      S.parts.forEach(function (p) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 2, 0, 6.28); ctx.fill();
      });
      ctx.globalAlpha = 1;
      // Ship
      var look = currentShipLook();
      look.shield = S.ship.shield; look.shieldMax = maxShield(); look.tilt = S.ship.tilt;
      if (S.ship.inv > 0 && Math.floor(t * 20) % 2 === 0) { ctx.globalAlpha = 0.45; }
      drawShip(ctx, S.ship.x, S.ship.y, t, look);
      ctx.globalAlpha = 1;
      drawHud();
    }
    if (paused) {
      ctx.fillStyle = 'rgba(3,6,15,0.45)'; ctx.fillRect(0, 0, W, H);
    }
  }

  // ---------- Loop ----------
  function frame(ts) {
    var t = ts / 1000;
    var dt = Math.min(0.033, t - (lastT || t));
    lastT = t;
    time = t;
    if (visible && mode === 'play' && !paused) update(dt);
    if (visible) render(t);
    requestAnimationFrame(frame);
  }

  // ---------- HUD refresh (DOM-free, canvas draws it) ----------
  function updateHud() {}

  // ---------- Input ----------
  function toLogical(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  canvas.addEventListener('pointerdown', function (e) {
    audioCtx();
    if (mode !== 'play') return;
    e.preventDefault();
    pointer.down = true;
    var p = toLogical(e); pointer.x = p.x; pointer.y = p.y;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointer.down) return;
    var p = toLogical(e); pointer.x = p.x; pointer.y = p.y - 50;
  });
  function pointerUp() { pointer.down = false; }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);

  var MOVE_KEYS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1, Space: 1 };
  window.addEventListener('keydown', function (e) {
    if (!visible) return;
    if (MOVE_KEYS[e.code] && mode === 'play') e.preventDefault();
    keys[e.code] = true;
    if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'play') togglePause();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; pointer.down = false; });

  function togglePause() {
    if (mode !== 'play') return;
    paused = !paused;
    if (paused) showPause(); else hideOverlay();
  }

  // ---------- Buttons ----------
  overlay.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    audioCtx();
    if (!t || t.disabled) return;
    sfx.click();
    var act = t.getAttribute('data-act');
    if (act === 'start') { paused = false; newRun(); startWave(); }
    else if (act === 'endless') { paused = false; newRun(); S.endless = true; startWave(); }
    else if (act === 'endlessgo') { paused = false; S.endless = true; S.scoreSaved = false; mode = 'pick'; startWave(); }
    else if (act === 'retry') { paused = false; newRun(); startWave(); }
    else if (act === 'hangar') { showHangar(); }
    else if (act === 'hangarEnd') { bankRun(); showHangar(); }
    else if (act === 'help') { showHelp(); }
    else if (act === 'title') { showTitle(); }
    else if (act === 'helpback') { if (S && paused) showPause(); else showTitle(); }
    else if (act === 'resume') { paused = false; hideOverlay(); }
    else if (act === 'buy') {
      var id = t.getAttribute('data-id');
      var h = HANGAR.filter(function (x) { return x.id === id; })[0];
      var lvl = hangarLevel(id), cost = h.base * (lvl + 1);
      if (lvl < h.max && save.bank >= cost) { save.bank -= cost; save.hangar[id] = lvl + 1; writeSave(); showHangar(); }
    }
    else if (act === 'card') { applyCard(t.getAttribute('data-id')); }
    else if (act === 'lbsave') {
      var inp = document.getElementById('og-name');
      var nm = ((inp && inp.value) || 'Pilot').trim().slice(0, 16) || 'Pilot';
      try { localStorage.setItem(LB_NAME, nm); } catch (err) {}
      var entry = { name: nm, score: S.run.score, wave: S.wave, kills: S.run.kills, date: new Date().toISOString().slice(0, 10) };
      lbSave(S.endless, entry);
      S.scoreSaved = true;
      if (mode === 'over') showOver(S.reason);
      else if (mode === 'victory') showVictory(S.bonus || 0);
    }
  });

  // Toolbar
  function buildToolbar() {
    if (!toolbar) return;
    toolbar.innerHTML =
      '<button type="button" class="og-tool" data-tool="pause">Pause</button>' +
      '<button type="button" class="og-tool" data-tool="sound">' + (sfxOn ? 'Sound: on' : 'Sound: off') + '</button>' +
      '<button type="button" class="og-tool" data-tool="full">Full screen</button>' +
      '<button type="button" class="og-tool" data-tool="help">How to play</button>';
    toolbar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tool]');
      if (!b) return;
      var tool = b.getAttribute('data-tool');
      audioCtx();
      if (tool === 'sound') {
        sfxOn = !sfxOn;
        try { localStorage.setItem(SFX_KEY, sfxOn ? 'on' : 'off'); } catch (err) {}
        b.textContent = sfxOn ? 'Sound: on' : 'Sound: off';
        if (sfxOn) sfx.click();
      }
      else if (tool === 'pause') togglePause();
      else if (tool === 'help') { if (mode === 'play') { paused = true; } showHelp(); }
      else if (tool === 'full') {
        if (document.fullscreenElement) document.exitFullscreen && document.exitFullscreen();
        else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(function () {});
      }
    });
  }

  // ---------- Public API ----------
  window.orbitDefense = {
    show: function () { visible = true; if (mode === 'title' && !S) showTitle(); },
    hide: function () { visible = false; },
    start: function () { paused = false; newRun(); startWave(); },
    _state: function () { return { mode: mode, S: S, save: save }; }
  };

  buildToolbar();
  showTitle();
  requestAnimationFrame(frame);
})();
