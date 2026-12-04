    'use strict';

    // -------------------------------------------------------------------------
    // 10A-5. TELEGRAPHED GROUND HAZARDS & 4 WORLD EVENTS (EVERY 90 SECONDS)
    // -------------------------------------------------------------------------
    function spawnGroundHazard({ kind, x, z, radius, duration, colorHex, dmgDragon = 24, coinFlat = 8, coinPct = 0.04, applyStunSec = 0, summonType = null, _fromNetwork = false }) {
      const y = getTerrainHeight(x, z) + 0.18;
      const g = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.88, radius, 28),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      g.add(outer);

      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.88, 28),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.scale.setScalar(0.08);
      fill.name = 'hazardFill';
      g.add(fill);

      if (kind === 'curse_portal') {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, radius * 0.55, 16, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
        );
        beam.position.y = 8;
        g.add(beam);
      }

      g.position.set(x, y, z);
      scene.add(g);
      hazardsList.push({
        kind,
        mesh: g,
        x,
        y,
        z,
        radius,
        age: 0,
        duration,
        colorHex,
        dmgDragon,
        coinFlat,
        coinPct,
        applyStunSec,
        summonType,
        fromNetwork: Boolean(_fromNetwork)
      });
    }

    function forceSpawnGachaSpecialEnemy(enemyType, x, z) {
      if (typeof spawnEnemy !== 'function') return null;
      const sType = enemyType === 'crimson' ? 'crimson' : 'salamander';
      const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 6;
      const sx = Math.max(-bound, Math.min(bound, Number(x) || 0));
      const sz = Math.max(-bound, Math.min(bound, Number(z) || 0));

      // Free a non-special, non-boss-summon slot if at map cap (prioritize farthest basic, then farthest non-special)
      if (typeof enemiesList !== 'undefined' && typeof MAX_ENEMIES !== 'undefined' && enemiesList.length >= MAX_ENEMIES) {
        const pickFarthestIdx = (pred) => {
          let bestIdx = -1;
          let bestDist = -1;
          for (let ei = 0; ei < enemiesList.length; ei++) {
            const en = enemiesList[ei];
            if (!en || !pred(en)) continue;
            const d = typeof player !== 'undefined' ? Math.hypot(en.x - player.x, en.z - player.z) : ei;
            if (d > bestDist) { bestDist = d; bestIdx = ei; }
          }
          return bestIdx;
        };
        let rmIdx = pickFarthestIdx((e) => e.tier === 'basic' && !e.isBossSummon);
        if (rmIdx < 0) rmIdx = pickFarthestIdx((e) => e.tier !== 'special' && !e.isBossSummon && (typeof isSpiritEnemyType !== 'function' || !isSpiritEnemyType(e.type)));
        if (rmIdx >= 0) {
          if (typeof removeAndDispose === 'function') removeAndDispose(enemiesList[rmIdx].mesh);
          enemiesList.splice(rmIdx, 1);
        }
      }

      // Temporarily raise MAX_ENEMIES around spawnEnemy so uncapped Gacha summons (10+) NEVER drop
      // while keeping isBossSummon=false (so they never falsely trigger Godzilla's Kaiju Backlash!)
      const prevMax = typeof MAX_ENEMIES !== 'undefined' ? MAX_ENEMIES : 22;
      let spawned = null;
      try {
        if (typeof MAX_ENEMIES !== 'undefined' && typeof enemiesList !== 'undefined' && enemiesList.length >= MAX_ENEMIES) {
          MAX_ENEMIES = enemiesList.length + 2;
        }
        const lvl = typeof rollEnemySpawnLevel === 'function' ? rollEnemySpawnLevel(true) : 3;
        spawned = spawnEnemy(sType, { x: sx, z: sz }, lvl, true, false, false);
      } finally {
        if (typeof MAX_ENEMIES !== 'undefined') MAX_ENEMIES = prevMax;
      }
      if (spawned) {
        // Fair 1.6s grace before first special skill fires after portal emergence!
        spawned.skillCooldown = Math.max(spawned.skillCooldown || 1.6, 1.6);
      }
      return spawned;
    }

    function updateGroundHazards(dt) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopActive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopActive && gameState.modalOpen);
      for (let i = hazardsList.length - 1; i >= 0; i--) {
        const hz = hazardsList[i];
        if (!pause) hz.age += dt;
        const p = Math.min(1, hz.age / hz.duration);
        const fill = hz.mesh.getObjectByName('hazardFill');
        if (fill) {
          fill.scale.setScalar(0.08 + p * 0.92);
          fill.material.opacity = 0.20 + p * 0.36;
        }
        if (hz.kind === 'curse_portal' && !pause && Math.random() < 0.45) {
          createParticleBurst(hz.x, hz.y + 1.0, hz.z, hz.colorHex, 2, 1.0);
        }
        if (!pause && hz.age >= hz.duration) {
          if (hz.kind === 'curse_portal') {
            createShockwaveRing(hz.x, hz.y + 0.3, hz.z, hz.colorHex, 7.5);
            createParticleBurst(hz.x, hz.y + 1.5, hz.z, hz.colorHex, 24, 1.6);
            const sType = hz.summonType === 'crimson' ? 'crimson' : 'salamander';
            if (sType === 'crimson') sound.playWarriorSummon();
            else sound.playJokerLaugh();

            const coopHz = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
              ? window.CoopMultiplayer : null;
            if (hz.fromNetwork) {
              // Visual-only synced portal from Host — Host spawns the authoritative enemy!
            } else if (coopHz && !coopHz.isHost) {
              coopHz.sendToHost({
                type: 'coop_gacha_summon',
                enemyType: sType,
                x: Number(hz.x.toFixed(2)),
                z: Number(hz.z.toFixed(2)),
                exactPos: true
              });
            } else {
              forceSpawnGachaSpecialEnemy(sType, hz.x, hz.z);
              if (coopHz && coopHz.isHost && typeof coopHz.broadcastWorldSnapshot === 'function') {
                coopHz.broadcastWorldSnapshot();
              }
            }
            removeAndDispose(hz.mesh);
            hazardsList.splice(i, 1);
            continue;
          }

          const distP = Math.hypot(player.x - hz.x, player.z - hz.z);
          createShockwaveRing(hz.x, hz.y + 0.2, hz.z, hz.colorHex, hz.radius * 1.15);
          createParticleBurst(hz.x, hz.y + 1.0, hz.z, hz.colorHex, 22, 1.5);
          if (hz.kind === 'lightning') sound.playLightning();
          else sound.playBossRoar();

          const isDownedHz = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
          if (hz.kind === 'witch_hex_nova') {
            if (typeof sound.playWitchHexNova === 'function') sound.playWitchHexNova();
            for (let k = 0; k < 8; k++) {
              const ha = (k / 8) * Math.PI * 2;
              spawnEnemyProjectile('witch_poison', hz.x + Math.sin(ha) * 1.8, hz.y + 1.8, hz.z + Math.cos(ha) * 1.8, Math.sin(ha), Math.cos(ha), 26.0);
            }
          }
          if (!gameState.gameOver && !gameState.victory && !isDownedHz && distP < hz.radius + (gameState.isDragon ? 1.8 : 0.7)) {
            const dx = player.x - hz.x;
            const dz = player.z - hz.z;
            const d = distP || 1;
            if (gameState.isDragon) {
              const reason = hz.kind === 'meteor'
                ? "Obliterated by Godzilla's Atomic Meteor Barrage!"
                : (hz.kind === 'valdris_meteor'
                  ? "Crushed by Sovereign Valdris's Gilded Meteor!"
                  : (hz.kind === 'witch_hex_nova'
                    ? "Shattered by the Crimson Witch's Blood Moon Hex Nova!"
                    : 'Struck by a catastrophic World Hazard!'));
              hurtDragonByBoss(hz.dmgDragon, dx / d, dz / d, reason);
              if (hz.kind === 'witch_hex_nova' && !gameState.gameOver) {
                applyPlayerSlow(2.5);
                applyPoison(5.5);
              }
            } else if (player.invulnTimer <= 0) {
              player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
              const dmg = calculateCoinDamage(hz.coinFlat, hz.coinPct);
              const hzLoss = tryTriggerIronAegis(dmg.total).amount;
              recordClassProgress('damage_taken', hzLoss);
              if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
                window.CoopMultiplayer.recordMyStat('damageTaken', hzLoss);
              }
              modifyCoins(-hzLoss);
              player.vx += (dx / d) * 14;
              player.vz += (dz / d) * 14;
              triggerScreenShake(0.85, true);
              sound.playPlayerHurt();
              const icon = hz.kind === 'lightning' ? '⚡' : (hz.kind === 'volatile' ? '💥' : '☄️');
              spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.2, player.z), `${icon} -${hzLoss} 🪙 BLAST!`, '#fca5a5');
              if (hz.applyStunSec > 0) applyStun(hz.applyStunSec);
            }
          }

          removeAndDispose(hz.mesh);
          hazardsList.splice(i, 1);
        }
      }
    }

    function applyWorldEventAtmosphere(ev) {
      if (!scene) return;
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.isSunsetActive === 'function' && window.SecretBossSystem.isSunsetActive()) {
        window.SecretBossSystem.applyTenseSunsetAtmosphere();
        return;
      }
      // Phase 3 Apocalyptic Blood-Red Sky overrides everything for pure Final Boss Chaos!
      if (boss.active && boss.phase === 3) {
        scene.background.setHex(0x450a0a);
        if (scene.fog) scene.fog.color.setHex(0x991b1b);
        return;
      }
      if (ev) {
        scene.background.setHex(ev.skyHex);
        if (scene.fog) scene.fog.color.setHex(ev.fogHex);
      } else if (boss.active && boss.phase === 2) {
        scene.background.setHex(0x7c2d12);
        if (scene.fog) scene.fog.color.setHex(0x9a3412);
      } else {
        scene.background.setHex(0x7dd3fc);
        if (scene.fog) scene.fog.color.setHex(0x93c5fd);
      }
    }

    function formatShortClock(sec) {
      const s = Math.max(0, Math.ceil(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    let _lastWorldEvUiKey = '';
    function updateWorldEventUI() {
      const ev = worldEventState.activeEvent;
      const clockStr = ev ? `${worldEventState.remaining.toFixed(1)}s` : formatShortClock(worldEventState.timeUntilNext);
      const nextKey = `${ev ? ev.id : 'idle'}|${clockStr}`;
      if (nextKey === _lastWorldEvUiKey) return;
      _lastWorldEvUiKey = nextKey;

      const iconEl = document.getElementById('hud-event-icon');
      const labelEl = document.getElementById('hud-event-label');
      const timerEl = document.getElementById('hud-event-timer');
      const bannerEl = document.getElementById('world-event-banner');
      if (!iconEl || !labelEl || !timerEl || !bannerEl) return;

      if (ev) {
        iconEl.textContent = ev.icon;
        labelEl.textContent = 'LIVE';
        timerEl.textContent = clockStr;
        const nextCls = `w-full max-w-2xl hud-pill objective-callout-glow rounded-2xl px-4 py-2.5 border-[3px] ${ev.bgCls} ${ev.borderCls} text-white shadow-2xl pointer-events-none`;
        if (bannerEl.className !== nextCls) bannerEl.className = nextCls;
        document.getElementById('world-event-title').textContent = `${ev.icon} ${ev.name.toUpperCase()}`;
        document.getElementById('world-event-countdown').textContent = clockStr;
        document.getElementById('world-event-danger').textContent = ev.dangerText;
        document.getElementById('world-event-blessing').textContent = ev.blessingText;
      } else {
        iconEl.textContent = '🌍';
        labelEl.textContent = 'Event';
        timerEl.textContent = clockStr;
        bannerEl.classList.add('hidden');
      }
    }

    function triggerRandomWorldEvent() {
      const candidates = WORLD_EVENTS.filter((e) => e.id !== worldEventState.lastEventId);
      const ev = candidates[Math.floor(Math.random() * candidates.length)];
      worldEventState.activeEvent = ev;
      worldEventState.lastEventId = ev.id;
      worldEventState.remaining = WORLD_EVENT_DURATION;
      worldEventState.strikeAccum = 1.6;

      applyWorldEventAtmosphere(ev);
      sound.playAscension();
      cameraState.shake = Math.max(cameraState.shake, 0.75);
      if (typeof showBossCenterWarning === 'function') {
        showBossCenterWarning(ev.icon, `WORLD EVENT: ${ev.name.toUpperCase()}!`, `${ev.dangerText}  •  ${ev.blessingText}`, 'text-amber-300', 3.8);
      } else {
        showToast(`${ev.icon} WORLD EVENT: ${ev.name.toUpperCase()} (${WORLD_EVENT_DURATION}s) — ${ev.blessingText}`, 'warn', true);
      }

      const evCoop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      const evTargets = (evCoop && typeof evCoop.getAllLivingPlayers === 'function')
        ? evCoop.getAllLivingPlayers()
        : [player];
      const pickEvAnchor = (idx) => evTargets[idx % evTargets.length] || player;

      if (ev.id === 'blood_moon') {
        const bmCount = evCoop ? Math.max(2, evTargets.length * 2) : 2;
        for (let k = 0; k < bmCount; k++) {
          const anc = pickEvAnchor(k);
          const ang = (k / bmCount) * Math.PI * 2 + Math.random();
          spawnEnemy(null, { x: anc.x + Math.cos(ang) * 26, z: anc.z + Math.sin(ang) * 26 }, null, true);
        }
      } else if (ev.id === 'midas_frenzy') {
        const mfEnCount = evCoop ? Math.max(2, evTargets.length) : 2;
        for (let k = 0; k < mfEnCount; k++) {
          const anc = pickEvAnchor(k);
          const ang = (k / mfEnCount) * Math.PI * 2 + Math.random() * 0.6;
          spawnEnemy(null, { x: anc.x + Math.cos(ang) * 28, z: anc.z + Math.sin(ang) * 28 }, { level: gameState.level + 10 + Math.floor(Math.random() * 3), isOverleveled: true }, true);
        }
        for (let b = 0; b < 4 * evTargets.length; b++) {
          const anc = pickEvAnchor(b);
          const ang = (b / 4) * Math.PI * 2;
          spawnCoin(true, { x: anc.x + Math.cos(ang) * 14, z: anc.z + Math.sin(ang) * 14 });
        }
        for (let c = 0; c < 8 * evTargets.length; c++) {
          const anc = pickEvAnchor(c);
          const ang = (c / 8) * Math.PI * 2;
          spawnCoin(false, { x: anc.x + Math.cos(ang) * 10, z: anc.z + Math.sin(ang) * 10 });
        }
      } else if (ev.id === 'void_rift') {
        const vrSpecial = Math.random() < 0.5 ? 'salamander' : 'crimson';
        const vrAnchor = pickEvAnchor(0);
        const vrBound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 8;
        let bestVrPos = { x: 0, z: 0 };
        let bestVrClear = -1;
        for (let t = 0; t < 10; t++) {
          const ang = (t / 10) * Math.PI * 2 + Math.random() * 0.4;
          const cx = Math.max(-vrBound, Math.min(vrBound, vrAnchor.x + Math.cos(ang) * 30));
          const cz = Math.max(-vrBound, Math.min(vrBound, vrAnchor.z + Math.sin(ang) * 30));
          let minD = Infinity;
          for (const pl of evTargets) {
            const d = Math.hypot(cx - pl.x, cz - pl.z);
            if (d < minD) minD = d;
          }
          if (minD > bestVrClear) { bestVrClear = minD; bestVrPos = { x: cx, z: cz }; }
        }
        spawnGroundHazard({
          kind: 'curse_portal',
          x: bestVrPos.x,
          z: bestVrPos.z,
          radius: 3.6,
          duration: 2.5,
          colorHex: vrSpecial === 'crimson' ? 0xdc2626 : 0xa3e635,
          summonType: vrSpecial
        });
        const vrCount = evCoop ? Math.max(2, evTargets.length) : 2;
        for (let k = 0; k < vrCount; k++) {
          const anc = pickEvAnchor(k);
          const ang = Math.random() * Math.PI * 2;
          const sType = ['phantom', 'orange', 'black'][Math.floor(Math.random() * 3)];
          spawnEnemy(sType, { x: anc.x + Math.cos(ang) * 28, z: anc.z + Math.sin(ang) * 28 }, null, true);
        }
        for (let k = 0; k < 2 * evTargets.length; k++) spawnPowerup();
      } else if (ev.id === 'thunder_storm') {
        triggerLightningFlash('classic');
      }

      updateWorldEventUI();
      updateHUD();
    }

    function updateWorldEvents(dt) {
      const coop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (coop && coop.matchEnded) return;
      const isCoopClient = Boolean(coop && !coop.isHost);
      if (!gameState.started || gameState.gameOver || gameState.victory || (!coop && gameState.modalOpen)) return;
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.isDuelOrAltarActive === 'function' && window.SecretBossSystem.isDuelOrAltarActive()) return;

      // In Co-op Client mode, Host authoritatively syncs worldEventState in every snapshot!
      if (isCoopClient) {
        updateWorldEventUI();
        return;
      }

      if (worldEventState.activeEvent) {
        worldEventState.remaining = Math.max(0, worldEventState.remaining - dt);

        if (worldEventState.activeEvent.id === 'thunder_storm') {
          worldEventState.strikeAccum -= dt;
          if (worldEventState.strikeAccum <= 0) {
            worldEventState.strikeAccum = coop ? 2.1 : 3.0;
            const strikeTargets = (coop && typeof coop.getAllLivingPlayers === 'function')
              ? coop.getAllLivingPlayers()
              : [player];
            const pick = strikeTargets[Math.floor(Math.random() * strikeTargets.length)] || player;
            const ang = Math.random() * Math.PI * 2;
            const r = 2.2 + Math.random() * 9.0;
            const sx = THREE.MathUtils.clamp(pick.x + Math.cos(ang) * r, -(WORLD_HALF - 5), WORLD_HALF - 5);
            const sz = THREE.MathUtils.clamp(pick.z + Math.sin(ang) * r, -(WORLD_HALF - 5), WORLD_HALF - 5);
            spawnGroundHazard({
              kind: 'lightning',
              x: sx,
              z: sz,
              radius: 5.0,
              duration: 1.35,
              colorHex: 0x38bdf8,
              dmgDragon: 16,
              coinFlat: 5,
              coinPct: 0.02,
              applyStunSec: 0.55
            });
          }
        }

        if (worldEventState.remaining <= 0) {
          const endedName = worldEventState.activeEvent.name;
          const nextInt = typeof getEffectiveWorldEventInterval === 'function' ? getEffectiveWorldEventInterval() : WORLD_EVENT_INTERVAL;
          worldEventState.activeEvent = null;
          worldEventState.timeUntilNext = nextInt;
          applyWorldEventAtmosphere(null);
          showToast(`🌤️ ${endedName} ended! Next World Event in ${Math.round(nextInt)}s.`, 'info');
          updateHUD();
        }
      } else {
        worldEventState.timeUntilNext = Math.max(0, worldEventState.timeUntilNext - dt);
        if (worldEventState.timeUntilNext <= 0) {
          triggerRandomWorldEvent();
        }
      }
      updateWorldEventUI();
    }

    function getEquipmentItem(itemId) {
      return EQUIPMENT_CATALOG.find((x) => x.id === itemId) || null;
    }

    function getScaledItemStats(item, level = 1) {
      const mult = 1 + (Math.max(1, level) - 1) * 0.20;
      const out = {};
      for (const [k, v] of Object.entries(item.stats)) {
        out[k] = (k === 'invulnBonus' || k === 'hopCdReduce' || k === 'dragonSkillCdReduce' || k === 'critChance' || k === 'restHealPct')
          ? Number((v * mult).toFixed(2))
          : Math.round(v * mult);
      }
      return out;
    }

    function formatItemStatsShort(item, level = 1) {
      const s = getScaledItemStats(item, level);
      const parts = [];
      if (s.wormDmg) parts.push(`+${s.wormDmg} Worm DMG`);
      if (s.dragonFirePct) parts.push(`+${s.dragonFirePct}% 🔥 DMG`);
      if (s.expPct) parts.push(`+${s.expPct}% XP`);
      if (s.magnetBonus) parts.push(`+${s.magnetBonus} 🧲`);
      if (s.dragonHpBonus) parts.push(`+${s.dragonHpBonus} 🐉 HP`);
      if (s.invulnBonus) parts.push(`+${s.invulnBonus}s Shield`);
      if (s.speedPct) parts.push(`+${s.speedPct}% Speed`);
      if (s.hopCdReduce) parts.push(`-${s.hopCdReduce}s Hop`);
      if (s.attackSpeedPct) parts.push(`+${s.attackSpeedPct}% Atk Spd`);
      if (s.coinPct) parts.push(`+${s.coinPct}% 🪙`);
      if (s.restHealFlat) parts.push(`+${s.restHealFlat} [Z] Rest HP`);
      if (s.restHealPct) parts.push(`+${Math.round(s.restHealPct * 100)}% [Z] Rest HP`);
      if (s.dragonSkillCdReduce) parts.push(`-${s.dragonSkillCdReduce}s 🐉 Ult CD`);
      return parts.join(' • ');
    }


    function renderStatPillsHtml(item, level = 1) {
      const s = getScaledItemStats(item, level);
      const pills = [];
      if (s.wormDmg)        pills.push({ txt: `⚔️ +${s.wormDmg} Worm DMG`,      cls: 'bg-rose-100 text-rose-800 border-rose-300' });
      if (s.dragonFirePct)  pills.push({ txt: `🔥 +${s.dragonFirePct}% Fire`,    cls: 'bg-orange-100 text-orange-800 border-orange-300' });
      if (s.attackSpeedPct) pills.push({ txt: `⚡ +${s.attackSpeedPct}% Atk Spd`, cls: 'bg-sky-100 text-sky-800 border-sky-300' });
      if (s.speedPct)       pills.push({ txt: `💨 +${s.speedPct}% Speed`,        cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' });
      if (s.hopCdReduce)    pills.push({ txt: `🌀 -${s.hopCdReduce}s Hop`,       cls: 'bg-teal-100 text-teal-800 border-teal-300' });
      if (s.coinPct)        pills.push({ txt: `🪙 +${s.coinPct}% Coins`,         cls: 'bg-amber-100 text-amber-900 border-amber-300' });
      if (s.expPct)         pills.push({ txt: `⭐ +${s.expPct}% XP`,             cls: 'bg-indigo-100 text-indigo-800 border-indigo-300' });
      if (s.magnetBonus)    pills.push({ txt: `🧲 +${s.magnetBonus} Magnet`,     cls: 'bg-cyan-100 text-cyan-800 border-cyan-300' });
      if (s.dragonHpBonus)  pills.push({ txt: `🐉 +${s.dragonHpBonus} HP`,       cls: 'bg-lime-100 text-lime-800 border-lime-300' });
      if (s.invulnBonus)    pills.push({ txt: `🛡️ +${s.invulnBonus}s Shield`,    cls: 'bg-violet-100 text-violet-800 border-violet-300' });
      if (s.critChance)     pills.push({ txt: `💥 +${Math.round(s.critChance * 100)}% Crit`,   cls: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300' });
      if (s.restHealFlat)   pills.push({ txt: `🌿 +${s.restHealFlat} [Z] Rest`,                 cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' });
      if (s.restHealPct)    pills.push({ txt: `🌿 +${Math.round(s.restHealPct * 100)}% [Z] Rest`,cls: 'bg-teal-100 text-teal-900 border-teal-300' });
      if (s.dragonSkillCdReduce) pills.push({ txt: `⏱️ -${s.dragonSkillCdReduce}s 🐉 Ult CD`, cls: 'bg-cyan-100 text-cyan-900 border-cyan-300' });
      return pills.map((p) => `<span class="px-2 py-0.5 rounded-lg border text-xs font-extrabold ${p.cls}">${p.txt}</span>`).join('');
    }

    function renderPetPassivePillsHtml(pet, level = 1) {
      const s = getScaledPetPassive(pet, level);
      const pills = [];
      if (s.coinPct)         pills.push({ txt: `🪙 ${(1 + s.coinPct / 100).toFixed(2).replace(/0$/, '')}x Coins`, cls: 'bg-amber-100 text-amber-900 border-amber-300' });
      if (s.dmgReductionPct) pills.push({ txt: `🛡️ -${s.dmgReductionPct}% DMG Taken`, cls: 'bg-violet-100 text-violet-800 border-violet-300' });
      if (s.attackSpeedPct)  pills.push({ txt: `⚡ +${s.attackSpeedPct}% Atk Spd`, cls: 'bg-sky-100 text-sky-800 border-sky-300' });
      if (s.expPct)          pills.push({ txt: `⭐ +${s.expPct}% XP`, cls: 'bg-indigo-100 text-indigo-800 border-indigo-300' });
      if (s.magnetBonus)     pills.push({ txt: `🧲 +${s.magnetBonus} Magnet`, cls: 'bg-cyan-100 text-cyan-800 border-cyan-300' });
      if (s.speedPct)        pills.push({ txt: `💨 +${s.speedPct}% Speed`, cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' });
      if (s.debuffResistPct) pills.push({ txt: `❄️ -${s.debuffResistPct}% Debuff`, cls: 'bg-blue-100 text-blue-800 border-blue-300' });
      if (s.dragonHpBonus)   pills.push({ txt: `🐉 +${s.dragonHpBonus} HP`, cls: 'bg-lime-100 text-lime-800 border-lime-300' });
      if (s.invulnBonus)     pills.push({ txt: `✨ +${s.invulnBonus}s Shield`, cls: 'bg-purple-100 text-purple-800 border-purple-300' });
      if (s.allDmgPct)       pills.push({ txt: `💥 +${s.allDmgPct}% All DMG`, cls: 'bg-rose-100 text-rose-800 border-rose-300' });
      if (s.dragonFirePct)   pills.push({ txt: `🔥 +${s.dragonFirePct}% 🐉 Fire`, cls: 'bg-orange-100 text-orange-800 border-orange-300' });
      if (s.critChancePct)   pills.push({ txt: `💥 +${s.critChancePct}% Crit`, cls: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300' });
      if (s.doubleMatPct)    pills.push({ txt: `🧪 +${s.doubleMatPct}% 2x Mats`, cls: 'bg-amber-100 text-amber-800 border-amber-300' });
      if (s.gachaDiscountPct)pills.push({ txt: `🎰 -${s.gachaDiscountPct}% Gacha`, cls: 'bg-purple-100 text-purple-800 border-purple-300' });
      if (s.restHealFlat)    pills.push({ txt: `🌿 +${s.restHealFlat} [Z] Rest`, cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' });
      if (s.restHealPct)     pills.push({ txt: `🌿 +${s.restHealPct}% [Z] Rest`, cls: 'bg-teal-100 text-teal-900 border-teal-300' });
      if (s.dragonSkillCdReduce) pills.push({ txt: `⏱️ -${s.dragonSkillCdReduce}s 🐉 Ult CD`, cls: 'bg-cyan-100 text-cyan-900 border-cyan-300' });
      return pills.map((p) => `<span class="px-2 py-0.5 rounded-lg border text-xs font-extrabold ${p.cls}">${p.txt}</span>`).join('');
    }

    function getItemPowerScore(item, level = 1) {
      const rarityBase = RARITY_META[item.rarity].rank * 100;
      return rarityBase + (level - 1) * 28;
    }

    let _eqBonusCache = null;
    let _eqBonusCacheKey = '';

    function invalidateEquipmentBonusCache() {
      _eqBonusCache = null;
      _eqBonusCacheKey = '';
    }

    function getActiveSetBonuses() {
      const active = { equip: [], pet: [], artifact: [] };
      // 1. Equipment 4-Piece Sets (2-pc & 4-pc tiers)
      const eqCounts = {};
      for (const slot of EQUIPMENT_SLOTS) {
        const id = equipmentState.equipped[slot.key];
        if (!id || !equipmentState.owned[id]) continue;
        const item = getEquipmentItem(id);
        if (item && item.setId) eqCounts[item.setId] = (eqCounts[item.setId] || 0) + 1;
      }
      for (const [sid, cnt] of Object.entries(eqCounts)) {
        const meta = typeof getEquipmentSetMeta === 'function' ? getEquipmentSetMeta(sid) : null;
        if (!meta) continue;
        if (cnt >= 2) {
          active.equip.push({ setId: sid, meta, count: cnt, max: 4, has2: true, has4: cnt >= 4 });
        }
      }
      // 2. Companion Pet 2-Piece Synergy Sets
      const petCounts = {};
      for (const pid of (petState.equipped || [])) {
        if (!petState.owned[pid]) continue;
        const pet = getPetItem(pid);
        if (pet && pet.setId) petCounts[pet.setId] = (petCounts[pet.setId] || 0) + 1;
      }
      for (const [sid, cnt] of Object.entries(petCounts)) {
        const meta = typeof getPetSetMeta === 'function' ? getPetSetMeta(sid) : null;
        if (meta && cnt >= 2) active.pet.push({ setId: sid, meta, count: cnt, max: 2 });
      }
      // 3. Crafted Artifact 2-Piece Duo Sets
      const artCounts = {};
      for (const aid of (artifactState.equipped || [])) {
        if (!artifactState.owned[aid]) continue;
        const art = getArtifactItem(aid);
        if (art && art.setId) artCounts[art.setId] = (artCounts[art.setId] || 0) + 1;
      }
      for (const [sid, cnt] of Object.entries(artCounts)) {
        const meta = typeof getArtifactSetMeta === 'function' ? getArtifactSetMeta(sid) : null;
        if (meta && cnt >= 2) active.artifact.push({ setId: sid, meta, count: cnt, max: 2 });
      }
      return active;
    }

    function applyExtendedBundleToRes(res, eff) {
      if (!eff) return;
      if (typeof applyEffectBundleToRes === 'function') applyEffectBundleToRes(res, eff);
      if (eff.burnDpsPct) res.burnDpsPct += eff.burnDpsPct;
      if (eff.auraBurnPct) res.auraBurnPct += eff.auraBurnPct;
      if (eff.thornsMult) res.thornsMult += eff.thornsMult;
      if (eff.bossDmgRed) res.bossDmgRed = Math.min(0.55, res.bossDmgRed + eff.bossDmgRed);
      if (eff.killBonusGem) res.killBonusGem += eff.killBonusGem;
      if (eff.restHealFlat) res.restHealFlat += eff.restHealFlat;
      if (eff.restHealPct) res.restHealPct += eff.restHealPct;
      if (eff.restHealMult) res.restHealMult += eff.restHealMult;
      if (eff.restCdReduce) res.restCdReduce += eff.restCdReduce;
      if (eff.restDamageRed) res.restDamageRed = Math.min(0.70, Math.max(res.restDamageRed, eff.restDamageRed));
      if (eff.gachaCostDiscount) res.gachaCostDiscount = Math.min(0.50, res.gachaCostDiscount + eff.gachaCostDiscount);
      if (eff.gamblerLuckBoost) res.gamblerLuckBoost = Math.min(0.75, res.gamblerLuckBoost + eff.gamblerLuckBoost);
      if (eff.alchemistAntiHealPct) res.alchemistAntiHealPct = Math.max(res.alchemistAntiHealPct, eff.alchemistAntiHealPct);
      if (eff.alchemistDetonateEveryN) res.alchemistDetonateEveryN = res.alchemistDetonateEveryN > 0 ? Math.min(res.alchemistDetonateEveryN, eff.alchemistDetonateEveryN) : eff.alchemistDetonateEveryN;
      if (eff.alchemistDetonateMult) res.alchemistDetonateMult = Math.max(res.alchemistDetonateMult, eff.alchemistDetonateMult);
      if (eff.alchemistFlaskHeal) res.alchemistFlaskHeal = Math.max(res.alchemistFlaskHeal, eff.alchemistFlaskHeal);
      if (eff.alchemistMatDmgPct) res.alchemistMatDmgPct = Math.max(res.alchemistMatDmgPct, eff.alchemistMatDmgPct);
      if (eff.alchemistMatRestFlat) res.alchemistMatRestFlat = Math.max(res.alchemistMatRestFlat, eff.alchemistMatRestFlat);
      if (eff.knightThornsStunSec) res.knightThornsStunSec = Math.max(res.knightThornsStunSec, eff.knightThornsStunSec);
      if (eff.knightResolvePerStack) res.knightResolvePerStack = Math.max(res.knightResolvePerStack, eff.knightResolvePerStack);
      if (eff.aegisShieldAmt) res.aegisShieldAmt = Math.max(res.aegisShieldAmt, eff.aegisShieldAmt);
      if (eff.aegisStunSec) res.aegisStunSec = Math.max(res.aegisStunSec, eff.aegisStunSec);
      if (eff.rangerAttackMissileEveryN) res.rangerAttackMissileEveryN = res.rangerAttackMissileEveryN > 0 ? Math.min(res.rangerAttackMissileEveryN, eff.rangerAttackMissileEveryN) : eff.rangerAttackMissileEveryN;
      if (eff.rangerMomentumPerStack) res.rangerMomentumPerStack = Math.max(res.rangerMomentumPerStack, eff.rangerMomentumPerStack);
      if (eff.assassinCritCdr) res.assassinCritCdr = Math.max(res.assassinCritCdr, eff.assassinCritCdr);
      if (eff.assassinKillResetHop) res.assassinKillResetHop = true;
      if (eff.thiefBombEveryN) res.thiefBombEveryN = res.thiefBombEveryN > 0 ? Math.min(res.thiefBombEveryN, eff.thiefBombEveryN) : eff.thiefBombEveryN;
      if (eff.thiefBombMult) res.thiefBombMult = Math.max(res.thiefBombMult, eff.thiefBombMult);
      if (eff.mageLevelScalePct) res.mageLevelScalePct = Math.max(res.mageLevelScalePct, eff.mageLevelScalePct);
      if (eff.mageSpiritBombMult) res.mageSpiritBombMult = Math.max(res.mageSpiritBombMult, eff.mageSpiritBombMult);
      if (eff.mageSpiritBombRadius) res.mageSpiritBombRadius = Math.max(res.mageSpiritBombRadius, eff.mageSpiritBombRadius);
      if (eff.berserkMissingHpDmg) res.berserkMissingHpDmg = Math.max(res.berserkMissingHpDmg, eff.berserkMissingHpDmg);
      if (eff.berserkMissingHpAtkSpd) res.berserkMissingHpAtkSpd = Math.max(res.berserkMissingHpAtkSpd, eff.berserkMissingHpAtkSpd);
      if (eff.gamblerSpinDmgPct) res.gamblerSpinDmgPct = Math.max(res.gamblerSpinDmgPct, eff.gamblerSpinDmgPct);
      if (eff.gamblerSpinCritPct) res.gamblerSpinCritPct = Math.max(res.gamblerSpinCritPct, eff.gamblerSpinCritPct);
    }

    function getEquipmentBonuses() {
      const evId = worldEventState.activeEvent ? worldEventState.activeEvent.id : '';
      const orbId = (typeof elementalOrbState !== 'undefined' && elementalOrbState.equipped) ? elementalOrbState.equipped : '';
      const orbLv = (orbId && elementalOrbState.owned[orbId]) ? (elementalOrbState.owned[orbId].level || 1) : 0;
      const wStacks = (player && player.windMomentumTimer > 0) ? (player.windMomentumStacks || 0) : 0;
      const eqSig = EQUIPMENT_SLOTS.map((s) => {
        const id = equipmentState.equipped[s.key] || '';
        return id ? `${id}:${(equipmentState.owned[id] && equipmentState.owned[id].level) || 1}` : '';
      }).join(',');
      const petSig = (petState.equipped || []).map((id) => `${id}:${(petState.owned[id] && petState.owned[id].level) || 1}`).join(',');
      const artSig = (artifactState.equipped || []).map((id) => `${id}:${(artifactState.owned[id] && artifactState.owned[id].level) || 1}`).join(',');
      const matSumKey = typeof materialState !== 'undefined' ? Object.values(materialState).reduce((a, b) => a + (Number(b) || 0), 0) : 0;
      const cacheKey = `${typeof perfFrameId !== 'undefined' ? perfFrameId : 0}|${gameState.isDragon ? 1 : 0}|${gameState.level}|${gameState.attempts}|${gameState.gemPulls}|${Math.floor(player ? player.dragonHp : 0)}|${player ? (player.knightResolveStacks || 0) : 0}|${player ? (player.rangerMomentumStacks || 0) : 0}|${matSumKey}|${gameState.coins}|${gameState.totalCoinsEarned || 0}|${evId}|${orbId}:${orbLv}|${wStacks}|${runBuildState.classId}|${runBuildState.pantheonId}|${runBuildState.blessingUnlocked ? 1 : 0}|${eqSig}|${petSig}|${artSig}`;
      if (_eqBonusCache && _eqBonusCacheKey === cacheKey) {
        return _eqBonusCache;
      }
      const res = {
        wormDmg: 0,
        dragonFireMult: 1.0,
        expMult: 1.0,
        magnetBonus: 0,
        dragonHpBonus: 0,
        invulnBonus: 0,
        speedMult: 1.0,
        hopCdReduce: 0,
        attackSpeedMult: 1.0,
        coinMult: 1.0,
        dmgReduction: 0,
        debuffResist: 0,
        allDmgMult: 1.0,
        // Artifact Special Passive Aggregators
        poisonResist: 0,
        stunResist: 0,
        paralyzeResist: 0,
        attackPoisonDpsPct: 0,
        burnDpsPct: 0,
        enemyStunChance: 0,
        attackSlowSec: 0,
        doubleHitChance: 0,
        doubleHitMult: 0,
        armorPierce: 0,
        vsArmorMult: 0,
        vsPoisonedBonus: 0,
        critChance: 0,
        critMult: 1.75,
        mirrorSplit: 0,
        shadowVolleyChance: 0,
        hopShockwaveDmg: 0,
        hopInvuln: 0,
        postHopCrit: 1.0,
        thornsMult: 0,
        basicDmgRed: 0,
        strongDmgRed: 0,
        bossDmgRed: 0,
        bossBonusDmg: 0,
        auraBurnPct: 0,
        dragonRegenPer5s: 0,
        bigCoinHealMult: 0,
        basicKillBonusCoins: 0,
        strongKillBonusBigCoin: 0,
        killBonusGem: 0,
        doubleMatChance: 0,
        executePct: 0,
        buffDurationMult: 0,
        killSpeedBurst: 0,
        // Class, Artifact & Sovereign Pantheon Armor/Collision Aggregators
        aegisBlockCd: 0,
        aegisBlockPct: 0,
        collisionDmgFlat: 0,
        collisionDmgBonusPct: 0,
        collisionShockwavePct: 0,
        collisionShockwaveRadius: 0,
        dragonSkillCdReduce: 0,
        dragonSkillCdPct: 0,
        dragonUltDmgPct: 0,
        dragonUltRangePct: 0,
        dragonBreathTrailBonus: 0,
        gamblerUltResetChance: 0,
        classPassiveCd: 0,
        rangerHomingCount: 0,
        rangerHomingMult: 0,
        assassinAmbushMult: 0,
        assassinAmbushHits: 0,
        assassinAmbushPierce: 0,
        thiefSnatchCoins: 0,
        thiefBladeMult: 0,
        goldScaleTier: 0,
        gildedDmgBonus: 0,
        gildedAtkSpdBonus: 0,
        gildedSpdBonus: 0,
        mageMeteorMult: 0,
        berserkSurgeMult: 0,
        berserkSurgeRadius: 0,
        berserkSurgeStun: 0,
        berserkSurgeHeal: 0,
        berserkSurgeCoins: 0,
        berserkSurgeBurn: false,
        gamblerDicePower: 0,
        alchemistFlaskMult: 0,
        projSpeedMult: 1.0,
        pierceEveryN: 0,
        twinArrowEveryN: 0,
        twinArrowDmg: 0,
        pickpocketChance: 0,
        pickpocketCoins: 0,
        arcaneNovaEveryN: 0,
        arcaneNovaDmg: 0,
        arcaneNovaSlow: 0,
        lowCoinBerserkBonus: 0,
        frenzyOnKillSec: 0,
        gamblerExtraGemChance: 0,
        gamblerMatEveryNSpins: 0,
        hadesKillCoins: 0,
        killBonusGemChance: 0,
        strongAndBossBonusDmg: 0,
        // Nature Rest [Z], Gacha VIP & Unique Class Identity Aggregators
        restHealFlat: 0,
        restHealPct: 0,
        restHealMult: 0,
        restCdReduce: 0,
        restDamageRed: 0,
        gachaCostDiscount: 0,
        gamblerLuckBoost: 0,
        alchemistAntiHealPct: 0.35,
        alchemistDetonateEveryN: 0,
        alchemistDetonateMult: 0,
        alchemistFlaskHeal: 0,
        alchemistMatDmgPct: 0,
        alchemistMatRestFlat: 0,
        knightThornsStunSec: 0,
        knightResolvePerStack: 0,
        aegisShieldAmt: 0,
        aegisStunSec: 0,
        rangerAttackMissileEveryN: 0,
        rangerMomentumPerStack: 0,
        assassinCritCdr: 0,
        assassinKillResetHop: false,
        thiefBombEveryN: 0,
        thiefBombMult: 0,
        mageLevelScalePct: 0,
        mageSpiritBombMult: 0,
        mageSpiritBombRadius: 0,
        berserkMissingHpDmg: 0,
        berserkMissingHpAtkSpd: 0,
        gamblerSpinDmgPct: 0,
        gamblerSpinCritPct: 0,
        berserkLiveRageDmg: 0,
        gamblerLiveSpinDmg: 0,
        alchemistLiveMatDmg: 0
      };
      for (const slot of EQUIPMENT_SLOTS) {
        const itemId = equipmentState.equipped[slot.key];
        if (!itemId || !equipmentState.owned[itemId]) continue;
        const item = getEquipmentItem(itemId);
        if (!item) continue;
        const s = getScaledItemStats(item, equipmentState.owned[itemId].level);
        if (s.wormDmg) res.wormDmg += s.wormDmg;
        if (s.dragonFirePct) res.dragonFireMult += s.dragonFirePct / 100;
        if (s.expPct) res.expMult += s.expPct / 100;
        if (s.magnetBonus) res.magnetBonus += s.magnetBonus;
        if (s.dragonHpBonus) res.dragonHpBonus += s.dragonHpBonus;
        if (s.invulnBonus) res.invulnBonus += s.invulnBonus;
        if (s.speedPct) res.speedMult += s.speedPct / 100;
        if (s.hopCdReduce) res.hopCdReduce += s.hopCdReduce;
        if (s.attackSpeedPct) res.attackSpeedMult += s.attackSpeedPct / 100;
        if (s.coinPct) res.coinMult += s.coinPct / 100;
        if (s.restHealFlat) res.restHealFlat += s.restHealFlat;
        if (s.restHealPct) res.restHealPct += s.restHealPct;
        if (s.dragonSkillCdReduce) res.dragonSkillCdReduce += s.dragonSkillCdReduce;
      }
      // Apply Passive Skills from up to 2 Equipped Companion Pet Worms!
      for (const petId of petState.equipped) {
        const ownedPet = petState.owned[petId];
        if (!ownedPet) continue;
        const pet = getPetItem(petId);
        if (!pet) continue;
        const ps = getScaledPetPassive(pet, ownedPet.level);
        if (ps.coinPct) res.coinMult += ps.coinPct / 100;
        if (ps.dmgReductionPct) res.dmgReduction = Math.min(0.50, res.dmgReduction + ps.dmgReductionPct / 100);
        if (ps.attackSpeedPct) res.attackSpeedMult += ps.attackSpeedPct / 100;
        if (ps.expPct) res.expMult += ps.expPct / 100;
        if (ps.magnetBonus) res.magnetBonus += ps.magnetBonus;
        if (ps.speedPct) res.speedMult += ps.speedPct / 100;
        if (ps.debuffResistPct) res.debuffResist = Math.min(0.65, res.debuffResist + ps.debuffResistPct / 100);
        if (ps.dragonHpBonus) res.dragonHpBonus += ps.dragonHpBonus;
        if (ps.invulnBonus) res.invulnBonus += ps.invulnBonus;
        if (ps.allDmgPct) res.allDmgMult += ps.allDmgPct / 100;
        if (ps.dragonFirePct) res.dragonFireMult += ps.dragonFirePct / 100;
        if (ps.critChancePct) res.critChance = Math.min(0.85, res.critChance + ps.critChancePct / 100);
        if (ps.doubleMatPct) res.doubleMatChance = Math.min(1.0, res.doubleMatChance + ps.doubleMatPct / 100);
        if (ps.gachaDiscountPct) res.gachaCostDiscount = Math.min(0.50, res.gachaCostDiscount + ps.gachaDiscountPct / 100);
        if (ps.restHealFlat) res.restHealFlat += ps.restHealFlat;
        if (ps.restHealPct) res.restHealPct += ps.restHealPct / 100;
        if (ps.dragonSkillCdReduce) res.dragonSkillCdReduce += ps.dragonSkillCdReduce;
      }
      // Apply Small Stats + Special Passive Skills from up to 2 Equipped Crafted Artifacts!
      for (const artId of artifactState.equipped) {
        const ownedArt = artifactState.owned[artId];
        if (!ownedArt) continue;
        const art = getArtifactItem(artId);
        if (!art) continue;
        const s = getScaledItemStats(art, ownedArt.level);
        if (s.wormDmg) res.wormDmg += s.wormDmg;
        if (s.dragonFirePct) res.dragonFireMult += s.dragonFirePct / 100;
        if (s.expPct) res.expMult += s.expPct / 100;
        if (s.magnetBonus) res.magnetBonus += s.magnetBonus;
        if (s.dragonHpBonus) res.dragonHpBonus += s.dragonHpBonus;
        if (s.invulnBonus) res.invulnBonus += s.invulnBonus;
        if (s.speedPct) res.speedMult += s.speedPct / 100;
        if (s.hopCdReduce) res.hopCdReduce += s.hopCdReduce;
        if (s.attackSpeedPct) res.attackSpeedMult += s.attackSpeedPct / 100;
        if (s.coinPct) res.coinMult += s.coinPct / 100;

        const p = art.passive || {};
        if (p.poisonResist) res.poisonResist = Math.max(res.poisonResist, p.poisonResist);
        if (p.stunResist) res.stunResist = Math.max(res.stunResist, p.stunResist);
        if (p.paralyzeResist) res.paralyzeResist = Math.max(res.paralyzeResist, p.paralyzeResist);
        if (p.attackPoisonDpsPct) res.attackPoisonDpsPct += p.attackPoisonDpsPct;
        if (p.burnDpsPct) res.burnDpsPct += p.burnDpsPct;
        if (p.enemyStunChance) res.enemyStunChance = Math.min(0.6, res.enemyStunChance + p.enemyStunChance);
        if (p.attackSlowSec) res.attackSlowSec = Math.max(res.attackSlowSec, p.attackSlowSec);
        if (p.doubleHitChance) {
          res.doubleHitChance = Math.min(0.85, res.doubleHitChance + p.doubleHitChance);
          res.doubleHitMult = Math.max(res.doubleHitMult, p.doubleHitMult || 0.60);
        }
        if (p.armorPierce) res.armorPierce = Math.min(1.0, res.armorPierce + p.armorPierce);
        if (p.vsArmorMult) res.vsArmorMult += p.vsArmorMult;
        if (p.vsPoisonedBonus) res.vsPoisonedBonus += p.vsPoisonedBonus;
        if (p.critChance) {
          res.critChance = Math.min(0.75, res.critChance + p.critChance);
          res.critMult = Math.max(res.critMult, p.critMult || 1.75);
        }
        if (p.mirrorSplit) res.mirrorSplit = Math.max(res.mirrorSplit, p.mirrorSplit);
        if (p.shadowVolleyChance) res.shadowVolleyChance = Math.min(0.75, res.shadowVolleyChance + p.shadowVolleyChance);
        if (p.hopShockwaveDmg) res.hopShockwaveDmg = Math.max(res.hopShockwaveDmg, p.hopShockwaveDmg);
        if (p.hopInvuln) res.hopInvuln = Math.max(res.hopInvuln, p.hopInvuln);
        if (p.postHopCrit) res.postHopCrit = Math.max(res.postHopCrit, p.postHopCrit);
        if (p.thornsMult) res.thornsMult += p.thornsMult;
        if (p.collisionDmgFlat) res.collisionDmgFlat += p.collisionDmgFlat;
        if (p.collisionDmgBonusPct) res.collisionDmgBonusPct += p.collisionDmgBonusPct;
        if (p.collisionShockwavePct) res.collisionShockwavePct = Math.max(res.collisionShockwavePct, p.collisionShockwavePct);
        if (p.collisionShockwaveRadius) res.collisionShockwaveRadius = Math.max(res.collisionShockwaveRadius, p.collisionShockwaveRadius);
        if (p.basicDmgRed) res.basicDmgRed = Math.min(0.65, res.basicDmgRed + p.basicDmgRed);
        if (p.strongDmgRed) res.strongDmgRed = Math.min(0.65, res.strongDmgRed + p.strongDmgRed);
        if (p.bossDmgRed) res.bossDmgRed = Math.min(0.55, res.bossDmgRed + p.bossDmgRed);
        if (p.bossBonusDmg) res.bossBonusDmg += p.bossBonusDmg;
        if (p.dmgReduction) res.dmgReduction = Math.min(0.55, res.dmgReduction + p.dmgReduction);
        if (p.auraBurnPct) res.auraBurnPct += p.auraBurnPct;
        if (p.dragonRegenPer5s) res.dragonRegenPer5s += p.dragonRegenPer5s;
        if (p.bigCoinHealMult) res.bigCoinHealMult += p.bigCoinHealMult;
        if (p.basicKillBonusCoins) res.basicKillBonusCoins += p.basicKillBonusCoins;
        if (p.strongKillBonusBigCoin) res.strongKillBonusBigCoin += p.strongKillBonusBigCoin;
        if (p.killBonusGem) res.killBonusGem += p.killBonusGem;
        if (p.doubleMatChance) res.doubleMatChance = Math.min(1.0, res.doubleMatChance + p.doubleMatChance);
        if (p.executePct) res.executePct = Math.max(res.executePct, p.executePct);
        if (p.buffDurationMult) res.buffDurationMult += p.buffDurationMult;
        if (p.killSpeedBurst) res.killSpeedBurst = Math.max(res.killSpeedBurst, p.killSpeedBurst);
        if (p.dragonSkillCdReduce) res.dragonSkillCdReduce += p.dragonSkillCdReduce;
        if (p.hopCdReduce) res.hopCdReduce += p.hopCdReduce;
        if (p.allDmgPct) res.allDmgMult += p.allDmgPct / 100;
        if (p.dragonUltDmgPct) res.dragonUltDmgPct += p.dragonUltDmgPct;
        if (p.restHealFlat) res.restHealFlat += p.restHealFlat;
        if (p.restHealPct) res.restHealPct += p.restHealPct;
        if (p.restHealMult) res.restHealMult += p.restHealMult;
        if (p.restCdReduce) res.restCdReduce += p.restCdReduce;
        if (p.restDamageRed) res.restDamageRed = Math.min(0.70, Math.max(res.restDamageRed, p.restDamageRed));
        if (p.gachaCostDiscount) res.gachaCostDiscount = Math.min(0.50, res.gachaCostDiscount + p.gachaCostDiscount);
        if (p.gamblerLuckBoost) res.gamblerLuckBoost = Math.min(0.75, res.gamblerLuckBoost + p.gamblerLuckBoost);
        if (p.gamblerExtraGemChance) res.gamblerExtraGemChance = Math.min(1.0, res.gamblerExtraGemChance + p.gamblerExtraGemChance);
        if (p.gamblerUltResetChance) res.gamblerUltResetChance = Math.min(0.80, res.gamblerUltResetChance + p.gamblerUltResetChance);
        if (p.alchemistAntiHealPct) res.alchemistAntiHealPct = Math.max(res.alchemistAntiHealPct, p.alchemistAntiHealPct);
      }

      // Apply Active Equipment Sets (2-pc & 4-pc), Pet Sets (2/2) & Artifact Sets (2/2)!
      const activeSets = getActiveSetBonuses();
      activeSets.equip.forEach((s) => {
        if (s.has2 && s.meta.b2) applyExtendedBundleToRes(res, s.meta.b2);
        if (s.has4 && s.meta.b4) applyExtendedBundleToRes(res, s.meta.b4);
      });
      activeSets.pet.forEach((s) => {
        if (s.meta.b2) applyExtendedBundleToRes(res, s.meta.b2);
      });
      activeSets.artifact.forEach((s) => {
        if (s.meta.b2) applyExtendedBundleToRes(res, s.meta.b2);
      });

      // Apply Equipped Elemental Orb Stats (including Lightning Orb Crit & Wind Momentum stacks!)
      const activeOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      if (activeOrb && elementalOrbState.owned[activeOrb.id]) {
        const os = getScaledItemStats(activeOrb, elementalOrbState.owned[activeOrb.id].level);
        if (os.wormDmg) res.wormDmg += os.wormDmg;
        if (os.dragonFirePct) res.dragonFireMult += os.dragonFirePct / 100;
        if (os.dragonHpBonus) res.dragonHpBonus += os.dragonHpBonus;
        if (os.speedPct) res.speedMult += os.speedPct / 100;
        if (os.attackSpeedPct) res.attackSpeedMult += os.attackSpeedPct / 100;
        if (os.critChance) res.critChance = Math.min(0.85, res.critChance + os.critChance);
        if (os.dragonSkillCdReduce) res.dragonSkillCdReduce += os.dragonSkillCdReduce;
        if (activeOrb.element === 'wind' && player.windMomentumTimer > 0 && player.windMomentumStacks > 0) {
          const wBoost = player.windMomentumStacks * 0.03;
          res.speedMult += wBoost;
          res.attackSpeedMult += wBoost;
        }
      }

      // Apply Active Hero Class (Base Effects or Ascended Class Blessing!)
      const activeCls = getActiveClass();
      if (activeCls) {
        applyExtendedBundleToRes(res, runBuildState.blessingUnlocked ? activeCls.blessingEffects : activeCls.baseEffects);
      }

      // 1. Shadow Thief — GILDED HOARD (Scales DMG, Atk Spd, Move Spd & [Z] Rest Heal from Gold!)
      if (res.goldScaleTier > 0) {
        const held = Math.max(Math.max(0, gameState.coins), Math.floor((gameState.totalCoinsEarned || 0) * 0.45));
        if (held > 0) {
          if (res.goldScaleTier >= 2) {
            res.gildedDmgBonus    = Math.min(1.20, held * 0.00035);
            res.gildedAtkSpdBonus = Math.min(0.80, held * 0.00025);
            res.gildedSpdBonus    = Math.min(0.50, held * 0.00015);
          } else {
            res.gildedDmgBonus    = Math.min(0.75, held * 0.00020);
            res.gildedAtkSpdBonus = Math.min(0.50, held * 0.00015);
            res.gildedSpdBonus    = Math.min(0.35, held * 0.00010);
          }
          res.allDmgMult      += res.gildedDmgBonus;
          res.attackSpeedMult += res.gildedAtkSpdBonus;
          res.speedMult       += res.gildedSpdBonus;
          res.restHealMult    += Math.min(0.40, Math.floor((gameState.totalCoinsEarned || 0) / 60) * 0.01);
        }
      }

      // 2. Vanguard Knight — BASTION RESOLVE (Blocks/Hits stack +3%/+4.5% Dragon Fire, Collision & [Z] Rest, max 15!)
      if (res.knightResolvePerStack > 0 && player && player.knightResolveStacks > 0) {
        const rBonus = Math.min(15, player.knightResolveStacks) * res.knightResolvePerStack;
        res.dragonFireMult += rBonus;
        res.collisionDmgBonusPct += rBonus;
        res.restHealMult += rBonus;
      }

      // 3. Gale Ranger — WINDLOCK MOMENTUM (Homing Missile hits stack +4%/+5% Move & Atk Spd, max 10!)
      if (res.rangerMomentumPerStack > 0 && player && player.rangerMomentumTimer > 0 && player.rangerMomentumStacks > 0) {
        const mBonus = Math.min(10, player.rangerMomentumStacks) * res.rangerMomentumPerStack;
        res.speedMult += mBonus;
        res.attackSpeedMult += mBonus;
      }

      // 4. Arcane Mage — ARCANE MASTERY (+2%/+3.2% All DMG per Player Level!)
      if (res.mageLevelScalePct > 0) {
        const lvBoost = Math.min(1.10, Math.max(0, (gameState.level || 1) - 1) * res.mageLevelScalePct);
        res.allDmgMult += lvBoost;
      }

      // 5. Crimson Berserker — TRUE MISSING-HP / LOW-COIN BLOODLUST!
      if (res.berserkMissingHpDmg > 0) {
        let missingFrac = 0;
        if (gameState.isDragon && player && player.dragonMaxHp > 0) {
          missingFrac = Math.max(0, Math.min(0.90, 1 - (player.dragonHp / player.dragonMaxHp)));
        } else {
          missingFrac = Math.max(0, Math.min(0.75, (100 - Math.max(0, gameState.coins)) / 120));
        }
        res.berserkLiveRageDmg = missingFrac * res.berserkMissingHpDmg;
        res.allDmgMult += res.berserkLiveRageDmg;
        res.attackSpeedMult += missingFrac * (res.berserkMissingHpAtkSpd || 0.5);
      }

      // 6. Fortune Gambler — HIGH-ROLLER STREAK (Every Gacha Spin/Pull scales DMG & Crit permanently!)
      if (res.gamblerSpinDmgPct > 0) {
        const totalRolls = (gameState.attempts || 0) + (gameState.gemPulls || 0);
        const capDmg = runBuildState.blessingUnlocked ? 1.00 : 0.65;
        res.gamblerLiveSpinDmg = Math.min(capDmg, totalRolls * res.gamblerSpinDmgPct);
        res.allDmgMult += res.gamblerLiveSpinDmg;
        res.critChance = Math.min(0.88, res.critChance + Math.min(0.32, totalRolls * (res.gamblerSpinCritPct || 0.003)));
      }

      // 7. Verdant Alchemist — ALCHEMICAL TRANSMUTATION (Materials gathered scale DMG & [Z] Rest Flat HP!)
      if (res.alchemistMatDmgPct > 0) {
        const pouchTotal = typeof materialState !== 'undefined' ? Object.values(materialState).reduce((a, b) => a + (Number(b) || 0), 0) : 0;
        const matTotal = Math.max(pouchTotal, runBuildState.classId === 'alchemist' ? Math.floor(runBuildState.progress || 0) : 0);
        const capAlch = runBuildState.blessingUnlocked ? 0.80 : 0.50;
        res.alchemistLiveMatDmg = Math.min(capAlch, matTotal * res.alchemistMatDmgPct);
        res.allDmgMult += res.alchemistLiveMatDmg;
        res.restHealFlat += Math.min(200, Math.round(matTotal * (res.alchemistMatRestFlat || 1.5)));
      }

      // Apply Active Sovereign Pantheon Blessing!
      const activeGod = getActivePantheon();
      if (activeGod) {
        applyExtendedBundleToRes(res, activeGod.effects);
      }

      // Apply Active World Event Worm Blessing!
      const liveEv = worldEventState.activeEvent;
      if (liveEv) {
        if (liveEv.id === 'blood_moon') {
          res.allDmgMult += 0.40;
          res.critChance = Math.min(0.90, res.critChance + 0.15);
          res.doubleMatChance = 1.0;
          res.killBonusGem += 1;
        } else if (liveEv.id === 'thunder_storm') {
          res.attackSpeedMult += 0.35;
          res.speedMult += 0.25;
          res.hopCdReduce += 0.25;
          res.enemyStunChance = Math.min(0.65, res.enemyStunChance + 0.20);
        } else if (liveEv.id === 'midas_frenzy') {
          res.coinMult *= 2.0;
          res.magnetBonus += 10;
        } else if (liveEv.id === 'void_rift') {
          res.expMult *= 2.0;
          res.allDmgMult += 0.30;
          res.dragonFireMult += 0.30;
          res.buffDurationMult += 0.35;
        }
      }

      _eqBonusCache = res;
      _eqBonusCacheKey = cacheKey;
      return res;
    }

    // -------------------------------------------------------------------------
    // 10A-6. SIMPLE 3D ORBITING OBJECTS AROUND THE WORM (GEAR, ARTIFACTS & BLESSING)
    // -------------------------------------------------------------------------
    const GEAR_RARITY_HEX = {
      common:    { main: 0x34d399, emissive: 0x059669, halo: 0x6ee7b7 },
      rare:      { main: 0x38bdf8, emissive: 0x0284c7, halo: 0x7dd3fc },
      epic:      { main: 0xe879f9, emissive: 0xa21caf, halo: 0xf0abfc },
      legendary: { main: 0xfacc15, emissive: 0xd97706, halo: 0xfef08a },
      divine:    { main: 0xfde047, emissive: 0xf59e0b, halo: 0x38bdf8 }
    };

    function buildFloatingGearMesh(entry) {
      const pal = GEAR_RARITY_HEX[entry.rarity] || GEAR_RARITY_HEX.common;
      const g = new THREE.Group();

      const mainMat = new THREE.MeshStandardMaterial({
        color: pal.main,
        emissive: pal.emissive,
        emissiveIntensity: 0.78,
        roughness: 0.20,
        metalness: 0.65
      });
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: pal.emissive,
        emissiveIntensity: 0.30,
        roughness: 0.18,
        metalness: 0.85
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.20,
        metalness: 0.78
      });
      const haloMat = new THREE.MeshBasicMaterial({ color: pal.halo, transparent: true, opacity: 0.82 });

      const modelGroup = new THREE.Group();
      modelGroup.name = 'gearVisualModel';

      if (entry.kind === 'weapon') {
        // Simple Bold 3D Floating Sword
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.08), metalMat);
        blade.position.y = 0.20;
        modelGroup.add(blade);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.30, 4), mainMat);
        tip.position.y = 0.80;
        modelGroup.add(tip);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.14), mainMat);
        guard.position.y = -0.26;
        modelGroup.add(guard);
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.30, 6), goldMat);
        hilt.position.y = -0.45;
        modelGroup.add(hilt);
        modelGroup.rotation.z = -0.42;
      } else if (entry.kind === 'head') {
        // Simple Bold 3D Floating Crown
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 0.24, 10), mainMat);
        modelGroup.add(band);
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2;
          const prong = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.30, 4), goldMat);
          prong.position.set(Math.cos(ang) * 0.29, 0.24, Math.sin(ang) * 0.29);
          modelGroup.add(prong);
        }
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), metalMat);
        gem.position.set(0, 0.05, 0.34);
        modelGroup.add(gem);
      } else if (entry.kind === 'armor') {
        // Simple Bold 3D Floating Kite Shield
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.13), mainMat);
        modelGroup.add(shield);
        const shieldPoint = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.32, 4), mainMat);
        shieldPoint.rotation.x = Math.PI;
        shieldPoint.rotation.y = Math.PI / 4;
        shieldPoint.position.y = -0.48;
        modelGroup.add(shieldPoint);
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.16), goldMat);
        modelGroup.add(crossV);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.16), goldMat);
        crossH.position.y = 0.08;
        modelGroup.add(crossH);
      } else if (entry.kind === 'boots') {
        // Simple Bold 3D Floating Winged Boot
        const bootBody = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.46, 8), mainMat);
        bootBody.position.set(0, 0.05, -0.06);
        modelGroup.add(bootBody);
        const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.20, 0.44), mainMat);
        bootToe.position.set(0, -0.17, 0.10);
        modelGroup.add(bootToe);
        for (const side of [-1, 1]) {
          const wing = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.54, 3), metalMat);
          wing.scale.set(0.22, 1.0, 1.1);
          wing.rotation.z = -side * 1.05;
          wing.rotation.x = -0.25;
          wing.position.set(side * 0.32, 0.18, -0.08);
          wing.name = side < 0 ? 'bootWingL' : 'bootWingR';
          modelGroup.add(wing);
        }
      } else if (entry.kind === 'pantheon') {
        // Simple Bold 3D Golden Divine Star for Sovereign Pantheon Blessing
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
        modelGroup.add(core);
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 6, 18), haloMat);
        ring1.rotation.x = Math.PI / 3;
        modelGroup.add(ring1);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 18), goldMat);
        ring2.rotation.y = Math.PI / 3;
        modelGroup.add(ring2);
      } else {
        // Simple Bold 3D Floating Crafted Artifact Relic Crystal
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mainMat);
        crystal.scale.set(0.88, 1.40, 0.88);
        modelGroup.add(crystal);
        const orbitBand = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 6, 18), goldMat);
        orbitBand.rotation.x = Math.PI / 3;
        orbitBand.name = 'artifactBand';
        modelGroup.add(orbitBand);
      }

      // Scale slightly bigger for upgraded items (Lv.2+)
      const lvScale = 1.0 + Math.min(0.28, (Math.max(1, entry.level || 1) - 1) * 0.06);
      modelGroup.scale.setScalar(lvScale);
      g.add(modelGroup);

      // Clean Glowing Rarity Aura Halo beneath each orbiting 3D object
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 18), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = -0.44;
      halo.name = 'gearHalo';
      g.add(halo);

      return g;
    }

    function syncPlayerEquipmentVisuals() {
      if (!scene || !player.wormGroup) return;

      if (!player.wormGearRig) {
        const rig = new THREE.Group();
        rig.name = 'wormGearRig';
        player.wormGroup.add(rig);
        player.wormGearRig = rig;
      }

      // Clear previous meshes cleanly
      while (player.wormGearRig.children.length > 0) {
        player.wormGearRig.remove(player.wormGearRig.children[0]);
      }
      player.wormGearItems = [];

      // Collect all currently equipped Gear (4 slots) + Equipped Artifacts (up to 2) + Active Pantheon Blessing
      const activeEntries = [];
      for (const slot of EQUIPMENT_SLOTS) {
        const itemId = equipmentState.equipped[slot.key];
        if (!itemId || !equipmentState.owned[itemId]) continue;
        const item = getEquipmentItem(itemId);
        if (!item) continue;
        activeEntries.push({
          kind: slot.key,
          id: item.id,
          rarity: item.rarity,
          level: equipmentState.owned[itemId].level || 1
        });
      }
      for (const artId of artifactState.equipped) {
        const ownedArt = artifactState.owned[artId];
        if (!ownedArt) continue;
        const art = getArtifactItem(artId);
        if (!art) continue;
        activeEntries.push({
          kind: 'artifact',
          id: art.id,
          rarity: art.rarity,
          level: ownedArt.level || 1
        });
      }
      if (typeof getActivePantheon === 'function' && getActivePantheon()) {
        activeEntries.push({
          kind: 'pantheon',
          id: 'active_pantheon',
          rarity: 'divine',
          level: (typeof runBuildState !== 'undefined' && runBuildState.blessingUnlocked) ? 3 : 1
        });
      }

      const count = activeEntries.length;
      if (count === 0) {
        player.wormGearRig.visible = false;
        return;
      }

      player.wormGearRig.visible = true;
      activeEntries.forEach((entry, idx) => {
        const holder = buildFloatingGearMesh(entry);
        player.wormGearRig.add(holder);
        player.wormGearItems.push({
          group: holder,
          kind: entry.kind,
          idx,
          total: count
        });
      });
    }

    function syncDragonMaxHpFromGear() {
      invalidateEquipmentBonusCache();
      const prevMax = player.dragonMaxHp;
      const baseDragonHp = typeof getEffectiveDragonBaseMaxHp === 'function' ? getEffectiveDragonBaseMaxHp() : DRAGON_BASE_MAX_HP;
      const newMax = baseDragonHp + Math.round(getEquipmentBonuses().dragonHpBonus * 1.5);
      player.dragonMaxHp = newMax;
      if (newMax > prevMax) {
        player.dragonHp = Math.min(newMax, player.dragonHp + (newMax - prevMax));
      } else {
        player.dragonHp = Math.min(newMax, player.dragonHp);
      }
      syncPlayerEquipmentVisuals();
      if (gameState.isDragon) updateBossHUD();
    }

    function grantEquipmentItem(item) {
      const existing = equipmentState.owned[item.id];
      if (existing) {
        existing.level += 1;
        syncDragonMaxHpFromGear();
        return { isNew: false, level: existing.level };
      }
      equipmentState.owned[item.id] = { level: 1 };
      // Auto-equip into empty slot for instant satisfaction
      if (!equipmentState.equipped[item.slot]) {
        equipmentState.equipped[item.slot] = item.id;
        syncDragonMaxHpFromGear();
      }
      return { isNew: true, level: 1 };
    }

    function toggleEquipItem(itemId) {
      const item = getEquipmentItem(itemId);
      if (!item || !equipmentState.owned[itemId]) return;
      const beforeSets = getActiveSetBonuses().equip.reduce((acc, s) => acc + (s.has2 ? 1 : 0) + (s.has4 ? 1 : 0), 0);
      if (equipmentState.equipped[item.slot] === itemId) {
        equipmentState.equipped[item.slot] = null;
      } else {
        equipmentState.equipped[item.slot] = itemId;
      }
      syncDragonMaxHpFromGear();
      const afterSets = getActiveSetBonuses().equip.reduce((acc, s) => acc + (s.has2 ? 1 : 0) + (s.has4 ? 1 : 0), 0);
      if (afterSets > beforeSets && typeof sound !== 'undefined' && typeof sound.playSetBonus === 'function') {
        sound.playSetBonus();
        if (typeof showToast === 'function' && item.setId && typeof getEquipmentSetMeta === 'function') {
          const sm = getEquipmentSetMeta(item.setId);
          if (sm) showToast(`✨ SET BONUS ACTIVATED: ${sm.icon} ${sm.name}!`, 'success');
        }
      }
      sound.playPowerup();
      renderGearModal();
      updateHUD();
    }

    function autoEquipBestGear() {
      let changed = false;
      EQUIPMENT_SLOTS.forEach((slot) => {
        let bestId = null;
        let bestScore = -1;
        for (const [itemId, data] of Object.entries(equipmentState.owned)) {
          const item = getEquipmentItem(itemId);
          if (!item || item.slot !== slot.key) continue;
          const score = getItemPowerScore(item, data.level);
          if (score > bestScore) {
            bestScore = score;
            bestId = itemId;
          }
        }
        if (bestId && equipmentState.equipped[slot.key] !== bestId) {
          equipmentState.equipped[slot.key] = bestId;
          changed = true;
        }
      });
      // Also auto-equip top 2 owned Companion Pet Worms!
      const sortedPets = Object.entries(petState.owned)
        .map(([id, data]) => ({ pet: getPetItem(id), level: data.level }))
        .filter((x) => x.pet)
        .sort((a, b) => getPetPowerScore(b.pet, b.level) - getPetPowerScore(a.pet, a.level))
        .slice(0, MAX_EQUIPPED_PETS)
        .map((x) => x.pet.id);
      if (sortedPets.join(',') !== petState.equipped.join(',')) {
        petState.equipped = sortedPets;
        changed = true;
      }
      // Also auto-equip top 2 owned Crafted Artifacts!
      const sortedArts = Object.entries(artifactState.owned)
        .map(([id, data]) => ({ art: getArtifactItem(id), level: data.level }))
        .filter((x) => x.art)
        .sort((a, b) => getArtifactPowerScore(b.art, b.level) - getArtifactPowerScore(a.art, a.level))
        .slice(0, MAX_EQUIPPED_ARTIFACTS)
        .map((x) => x.art.id);
      if (sortedArts.join(',') !== artifactState.equipped.join(',')) {
        artifactState.equipped = sortedArts;
        changed = true;
      }

      if (typeof elementalOrbState !== 'undefined') {
        const orbRank = (o) => o ? (o.isCosmic ? 3 : (o.dragonOnly ? 2 : 1)) : 0;
        const ownedOrbs = Object.entries(elementalOrbState.owned)
          .map(([id, data]) => ({ orb: getElementalOrb(id), level: data.level }))
          .filter((x) => x.orb && (!x.orb.dragonOnly || gameState.isDragon))
          .sort((a, b) => (orbRank(b.orb) - orbRank(a.orb)) || (b.level - a.level));
        if (ownedOrbs.length > 0) {
          const curOrb = getActiveElementalOrb();
          if (!curOrb || orbRank(ownedOrbs[0].orb) > orbRank(curOrb)) {
            elementalOrbState.equipped = ownedOrbs[0].orb.id;
            applyPlayerElementVisuals();
            changed = true;
          }
        }
      }

      syncDragonMaxHpFromGear();
      syncActivePetEntities();
      renderGearModal();
      updateHUD();
      sound.playPowerup();
      showToast(changed ? '⚡ Best Gear, Pets & Artifacts auto-equipped!' : '✓ Best Gear, Pets & Artifacts already equipped!', 'success');
    }

    function resetEquipmentState() {
      equipmentState.owned = {};
      equipmentState.equipped = { weapon: null, head: null, armor: null, boots: null };
      petState.owned = {};
      petState.equipped = [];
      for (const k of Object.keys(materialState)) delete materialState[k];
      artifactState.owned = {};
      artifactState.equipped = [];
      if (typeof elementalOrbState !== 'undefined') {
        elementalOrbState.owned = {};
        elementalOrbState.equipped = null;
        if (typeof applyPlayerElementVisuals === 'function') applyPlayerElementVisuals();
      }
      invalidateEquipmentBonusCache();
      syncActivePetEntities();
      syncPlayerEquipmentVisuals();
      const baseResetHp = typeof getEffectiveDragonBaseMaxHp === 'function' ? getEffectiveDragonBaseMaxHp() : DRAGON_BASE_MAX_HP;
      player.dragonMaxHp = baseResetHp;
      player.dragonHp = baseResetHp;
      renderGearModal();
    }

    let activeGearTab = 'all';

    function setGearTab(tab) {
      activeGearTab = tab;
      document.querySelectorAll('[data-gear-tab]').forEach((btn) => {
        const active = btn.dataset.gearTab === tab;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-amber-300', active);
        btn.classList.toggle('brightness-110', active);
        btn.classList.toggle('scale-[1.03]', active);
      });
      const secGear = document.getElementById('gear-section-gear');
      const secPets = document.getElementById('gear-section-pets');
      const secArts = document.getElementById('gear-section-artifacts');
      const secOrbs = document.getElementById('gear-section-orbs');
      if (secGear) secGear.classList.toggle('hidden', tab !== 'all' && tab !== 'gear');
      if (secPets) secPets.classList.toggle('hidden', tab !== 'all' && tab !== 'pets');
      if (secArts) secArts.classList.toggle('hidden', tab !== 'all' && tab !== 'artifacts');
      if (secOrbs) secOrbs.classList.toggle('hidden', tab !== 'all' && tab !== 'orbs');
    }

    function renderGearModal() {
      const slotsEl = document.getElementById('gear-equipped-slots');
      const statsEl = document.getElementById('gear-total-stats');
      const invEl = document.getElementById('gear-inventory-grid');
      if (!slotsEl || !statsEl || !invEl) return;

      const darkRarityBorder = {
        legendary: 'border-amber-400/85',
        epic:      'border-fuchsia-400/80',
        rare:      'border-sky-400/75',
        common:    'border-emerald-400/65'
      };

      // LEFT STICKY PANEL: 4 Compact Equipped Gear Slots (2x2) — Click any equipped slot to quickly unequip!
      slotsEl.innerHTML = '';
      EQUIPMENT_SLOTS.forEach((slot) => {
        const eqId = equipmentState.equipped[slot.key];
        const item = eqId ? getEquipmentItem(eqId) : null;
        const lv = eqId && equipmentState.owned[eqId] ? equipmentState.owned[eqId].level : 1;
        const card = document.createElement('div');
        if (item) {
          const bdr = darkRarityBorder[item.rarity] || 'border-indigo-400';
          card.className = `rounded-xl border-2 ${bdr} bg-slate-900/90 p-2 flex flex-col justify-between gap-1 shadow text-left cursor-pointer hover:brightness-110 transition`;
          card.title = 'Click to unequip ' + item.name;
          card.innerHTML = `
            <div class="flex items-center justify-between gap-1 text-[10px] font-black uppercase text-slate-300">
              <span>${slot.icon} ${slot.label}</span>
              <span class="px-1.5 py-0.2 rounded-full bg-indigo-500 text-white text-[9px]">Lv.${lv}</span>
            </div>
            <div class="flex items-center gap-2 min-w-0">
              <div class="w-9 h-9 rounded-lg bg-white/10 border ${bdr} flex items-center justify-center text-2xl shrink-0">${item.icon}</div>
              <div class="min-w-0">
                <div class="font-display font-bold text-xs text-white leading-tight truncate">${item.name}</div>
                <div class="text-[10px] font-bold text-amber-200 truncate">${formatItemStatsShort(item, lv)}</div>
              </div>
            </div>
          `;
          card.addEventListener('click', () => toggleEquipItem(item.id));
        } else {
          card.className = 'rounded-xl border border-dashed border-white/20 bg-slate-950/50 p-2 flex items-center gap-2 min-h-[66px] text-left';
          card.innerHTML = `
            <div class="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center text-xl opacity-45 shrink-0">${slot.icon}</div>
            <div>
              <div class="text-[10px] font-black uppercase text-slate-300">${slot.label}</div>
              <div class="text-[10px] font-bold text-slate-500">Empty Slot</div>
            </div>
          `;
        }
        slotsEl.appendChild(card);
      });

      // Combined Active Loadout Stats (Scannable High-Contrast Chips)
      const b = getEquipmentBonuses();
      const summary = [];
      if (b.wormDmg > 0) summary.push(`⚔️ +${b.wormDmg} Worm DMG`);
      if (b.dragonFireMult > 1) summary.push(`🔥 +${Math.round((b.dragonFireMult - 1) * 100)}% Fire`);
      if (b.attackSpeedMult > 1) summary.push(`⚡ +${Math.round((b.attackSpeedMult - 1) * 100)}% AtkSpd`);
      if (b.speedMult > 1) summary.push(`💨 +${Math.round((b.speedMult - 1) * 100)}% Spd`);
      if (b.coinMult > 1) summary.push(`🪙 ${b.coinMult.toFixed(2).replace(/0$/, '')}× Coins`);
      if (b.expMult > 1) summary.push(`⭐ +${Math.round((b.expMult - 1) * 100)}% XP`);
      if (b.magnetBonus > 0) summary.push(`🧲 +${b.magnetBonus} Mag`);
      if (b.dragonHpBonus > 0) summary.push(`🐉 +${b.dragonHpBonus} HP`);
      if (b.invulnBonus > 0) summary.push(`🛡️ +${b.invulnBonus.toFixed(2)}s Shd`);
      if (b.hopCdReduce > 0) summary.push(`🌀 -${b.hopCdReduce.toFixed(2)}s Hop`);
      if (b.dmgReduction > 0) summary.push(`🧱 -${Math.round(b.dmgReduction * 100)}% Taken`);
      if (b.debuffResist > 0) summary.push(`❄️ -${Math.round(b.debuffResist * 100)}% Debuff`);
      if (b.allDmgMult > 1) summary.push(`💥 +${Math.round((b.allDmgMult - 1) * 100)}% All DMG`);
      if (b.dragonSkillCdReduce > 0) summary.push(`⏱️ -${b.dragonSkillCdReduce.toFixed(1)}s Ult CD`);
      if (b.gachaCostDiscount > 0) summary.push(`🎰 -${Math.round(b.gachaCostDiscount * 100)}% Gacha`);
      if (b.restHealFlat > 0 || b.restHealPct > 0 || b.restHealMult > 0) summary.push(`🌿 [Z] +${Math.round(b.restHealFlat)} / +${Math.round((b.restHealPct + b.restHealMult) * 100)}%`);
      statsEl.innerHTML = summary.length > 0
        ? summary.map((txt) => `<span class="px-2 py-0.5 rounded-lg bg-white/10 border border-violet-300/35 text-[11px] font-extrabold text-amber-100">${txt}</span>`).join('')
        : '<span class="text-[11px] font-bold text-slate-400">Equip Gear, Pets, Artifacts or Orbs to build your loadout!</span>';

      // Active Set Bonuses
      const setsPanel = document.getElementById('gear-active-sets-panel');
      if (setsPanel) {
        const aSets = getActiveSetBonuses();
        const setCards = [];
        aSets.equip.forEach((s) => {
          setCards.push(`
            <div class="rounded-xl border ${s.has4 ? 'border-amber-400 bg-amber-950/65' : 'border-cyan-400/60 bg-slate-900/80'} px-2.5 py-1.5 text-left">
              <div class="flex items-center justify-between gap-1 text-[11px] font-display font-bold ${s.has4 ? 'text-amber-300' : 'text-cyan-200'}">
                <span class="truncate">${s.meta.icon} ${s.meta.name}</span>
                <span class="px-1.5 py-0.2 rounded-full ${s.has4 ? 'bg-amber-400 text-slate-950' : 'bg-cyan-500/30 text-cyan-200'} text-[9px] font-black shrink-0">${s.count}/4</span>
              </div>
              <div class="text-[10px] font-bold text-emerald-300 leading-snug">✓ (2pc): ${s.meta.b2Desc}</div>
              <div class="text-[10px] font-bold ${s.has4 ? 'text-yellow-200' : 'text-slate-400'} leading-snug">${s.has4 ? '✓' : '🔒'} (4pc): ${s.meta.b4Desc}</div>
            </div>
          `);
        });
        aSets.pet.forEach((s) => {
          setCards.push(`
            <div class="rounded-xl border border-pink-400 bg-pink-950/60 px-2.5 py-1.5 text-left">
              <div class="flex items-center justify-between text-[11px] font-display font-bold text-pink-200">
                <span>${s.meta.icon} ${s.meta.name}</span>
                <span class="px-1.5 rounded-full bg-pink-400 text-slate-950 text-[9px] font-black">2/2 PET</span>
              </div>
              <div class="text-[10px] font-bold text-pink-100 leading-snug">✓ ${s.meta.b2Desc}</div>
            </div>
          `);
        });
        aSets.artifact.forEach((s) => {
          setCards.push(`
            <div class="rounded-xl border border-orange-400 bg-orange-950/60 px-2.5 py-1.5 text-left">
              <div class="flex items-center justify-between text-[11px] font-display font-bold text-amber-200">
                <span>${s.meta.icon} ${s.meta.name}</span>
                <span class="px-1.5 rounded-full bg-orange-400 text-slate-950 text-[9px] font-black">2/2 ART</span>
              </div>
              <div class="text-[10px] font-bold text-amber-100 leading-snug">✓ ${s.meta.b2Desc}</div>
            </div>
          `);
        });
        setsPanel.innerHTML = setCards.length > 0
          ? setCards.join('')
          : '<div class="col-span-full text-[11px] font-bold text-slate-400">Match 2/4 Gear, 2 Pets, or 2 Artifacts from the same Set for extra bonuses!</div>';
      }

      const totalCatalog = EQUIPMENT_CATALOG.length + PET_CATALOG.length + ARTIFACT_CATALOG.length + ELEMENTAL_ORB_CATALOG.length;
      const totalOwned = Object.keys(equipmentState.owned).length + Object.keys(petState.owned).length + Object.keys(artifactState.owned).length + Object.keys(elementalOrbState.owned).length;
      const idxLabel = document.getElementById('gear-index-btn-label');
      if (idxLabel) idxLabel.textContent = `Index (${totalOwned}/${totalCatalog})`;

      // Compact Equipped Artifact Slots (Left Panel)
      const artSlotsEl = document.getElementById('gear-artifact-slots');
      const artCountEl = document.getElementById('gear-artifact-slot-count');
      if (artCountEl) artCountEl.textContent = `${artifactState.equipped.length}/${MAX_EQUIPPED_ARTIFACTS}`;
      if (artSlotsEl) {
        artSlotsEl.innerHTML = '';
        for (let slotIdx = 0; slotIdx < MAX_EQUIPPED_ARTIFACTS; slotIdx++) {
          const artId = artifactState.equipped[slotIdx];
          const art = artId ? getArtifactItem(artId) : null;
          const lv = artId && artifactState.owned[artId] ? artifactState.owned[artId].level : 1;
          const slotCard = document.createElement('div');
          if (art) {
            const bdr = darkRarityBorder[art.rarity] || 'border-orange-400';
            slotCard.className = `rounded-xl border ${bdr} bg-slate-900/90 px-2.5 py-1.5 flex items-center justify-between gap-2 text-left`;
            slotCard.innerHTML = `
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xl shrink-0">${art.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-xs text-white truncate">${art.name} <span class="text-amber-300">Lv.${lv}</span></div>
                  <div class="text-[10px] font-bold text-orange-200 truncate">✨ ${art.passiveName}</div>
                </div>
              </div>
              <button type="button" class="px-2 py-0.5 rounded-lg bg-slate-700 hover:bg-rose-600 text-white font-display font-bold text-[10px] shrink-0">✕</button>
            `;
            slotCard.querySelector('button').addEventListener('click', () => toggleEquipArtifact(art.id));
          } else {
            slotCard.className = 'rounded-xl border border-dashed border-orange-400/35 bg-slate-950/45 px-2.5 py-1.5 flex items-center gap-2 text-left';
            slotCard.innerHTML = `<span class="text-lg opacity-45">🏺</span><div class="text-[11px] font-bold text-slate-400">Artifact #${slotIdx + 1} — Empty</div>`;
          }
          artSlotsEl.appendChild(slotCard);
        }
      }

      // Compact Equipped Pet Slots (Left Panel)
      const petSlotsEl = document.getElementById('gear-pet-slots');
      const petCountEl = document.getElementById('gear-pet-slot-count');
      if (petCountEl) petCountEl.textContent = `${petState.equipped.length}/${MAX_EQUIPPED_PETS}`;
      if (petSlotsEl) {
        petSlotsEl.innerHTML = '';
        for (let slotIdx = 0; slotIdx < MAX_EQUIPPED_PETS; slotIdx++) {
          const petId = petState.equipped[slotIdx];
          const pet = petId ? getPetItem(petId) : null;
          const lv = petId && petState.owned[petId] ? petState.owned[petId].level : 1;
          const slotCard = document.createElement('div');
          if (pet) {
            slotCard.className = 'rounded-xl border border-pink-400/75 bg-slate-900/90 px-2.5 py-1.5 flex items-center justify-between gap-2 text-left';
            slotCard.innerHTML = `
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xl shrink-0">${pet.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-xs text-white truncate">${pet.name} <span class="text-pink-300">Lv.${lv}</span></div>
                  <div class="text-[10px] font-bold text-pink-200 truncate">✨ ${formatPetPassiveShort(pet, lv)}</div>
                </div>
              </div>
              <button type="button" class="px-2 py-0.5 rounded-lg bg-slate-700 hover:bg-rose-600 text-white font-display font-bold text-[10px] shrink-0">✕</button>
            `;
            slotCard.querySelector('button').addEventListener('click', () => toggleEquipPet(pet.id));
          } else {
            slotCard.className = 'rounded-xl border border-dashed border-pink-400/35 bg-slate-950/45 px-2.5 py-1.5 flex items-center gap-2 text-left';
            slotCard.innerHTML = `<span class="text-lg opacity-45">🐾</span><div class="text-[11px] font-bold text-slate-400">Pet #${slotIdx + 1} — Empty</div>`;
          }
          petSlotsEl.appendChild(slotCard);
        }
      }

      // Compact Active Elemental Orb Slot (Left Panel)
      const orbSlotEl = document.getElementById('gear-orb-slot');
      const orbCountEl = document.getElementById('gear-orb-slot-count');
      const orbForgeBtn = document.getElementById('btn-gear-open-orb-forge');
      if (orbForgeBtn) {
        orbForgeBtn.onclick = () => {
          craftFilter.tier = 'elemental';
          craftFilter.onlyReady = false;
          openCraftModal();
        };
      }
      const eqOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      if (orbCountEl) orbCountEl.textContent = eqOrb ? '1/1' : '0/1';
      if (orbSlotEl) {
        if (eqOrb) {
          const olv = (elementalOrbState.owned[eqOrb.id] && elementalOrbState.owned[eqOrb.id].level) || 1;
          orbSlotEl.innerHTML = `
            <div class="rounded-xl border ${eqOrb.isCosmic ? 'border-cyan-300 bg-gradient-to-r from-indigo-950/90 via-fuchsia-950/85 to-slate-900' : 'border-cyan-400/75 bg-slate-900/90'} px-2.5 py-2 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-2xl shrink-0">${eqOrb.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-xs text-yellow-200 truncate">${eqOrb.name} <span class="text-cyan-300">Lv.${olv}</span></div>
                  <div class="text-[10px] font-bold text-cyan-100 truncate">✨ ${eqOrb.passiveName} • 🐉 ${eqOrb.dragonSkillName}</div>
                </div>
              </div>
              <button type="button" id="btn-unequip-active-orb" class="px-2 py-0.5 rounded-lg bg-slate-700 hover:bg-rose-600 text-white font-display font-bold text-[10px] shrink-0">✕</button>
            </div>
          `;
          orbSlotEl.querySelector('#btn-unequip-active-orb').addEventListener('click', () => toggleEquipElementalOrb(eqOrb.id));
        } else {
          orbSlotEl.innerHTML = `
            <div class="rounded-xl border border-dashed border-cyan-400/40 bg-slate-950/45 px-2.5 py-2 flex items-center gap-2">
              <span class="text-xl opacity-55">🔮</span>
              <div class="text-[11px] font-bold text-slate-400">No Elemental Orb active — forge one in 🔨 Craft [C]!</div>
            </div>
          `;
        }
      }

      // RIGHT SCROLLABLE INVENTORY: Owned Equipment (Compact 2-Col Dark Cards)
      const ownedList = Object.entries(equipmentState.owned)
        .map(([id, data]) => ({ item: getEquipmentItem(id), level: data.level }))
        .filter((x) => x.item)
        .sort((a, b2) => getItemPowerScore(b2.item, b2.level) - getItemPowerScore(a.item, a.level));

      invEl.innerHTML = '';
      if (ownedList.length === 0) {
        invEl.innerHTML = `
          <div class="col-span-full py-4 text-center text-xs font-bold text-slate-400 bg-slate-900/50 rounded-2xl border border-dashed border-white/15">
            No equipment yet! Farm Blue Gems 💎 in Coin Gacha [G], then dig chests in Gem Gacha [H]!
          </div>
        `;
      } else {
        ownedList.forEach(({ item, level }) => {
          const meta = RARITY_META[item.rarity];
          const bdr = darkRarityBorder[item.rarity] || 'border-slate-600';
          const isEquipped = equipmentState.equipped[item.slot] === item.id;
          const slotMeta = EQUIPMENT_SLOTS.find((s) => s.key === item.slot);
          const row = document.createElement('div');
          row.className = `rpg-card-lift rounded-2xl border-2 ${isEquipped ? 'border-emerald-400 bg-emerald-950/35' : `${bdr} bg-slate-900/88`} p-2.5 flex flex-col justify-between gap-2 text-white shadow`;
          row.innerHTML = `
            <div>
              <div class="flex items-start justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-10 h-10 rounded-xl bg-white/10 border ${bdr} flex items-center justify-center text-2xl shrink-0">${item.icon}</span>
                  <div class="min-w-0">
                    <div class="font-display font-bold text-sm text-white leading-tight truncate">${item.name}</div>
                    <div class="flex flex-wrap items-center gap-1 mt-0.5">
                      <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase ${meta.badge}">${meta.label}</span>
                      <span class="px-1.5 py-0.2 rounded-full bg-indigo-500/35 text-indigo-100 text-[10px] font-black">Lv.${level}</span>
                      <span class="text-[10px] font-bold text-slate-300">${slotMeta.icon} ${slotMeta.label}</span>
                      ${item.setId && typeof getEquipmentSetMeta === 'function' && getEquipmentSetMeta(item.setId) ? `<span class="px-1.5 py-0.2 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 text-[9px] font-black">${getEquipmentSetMeta(item.setId).icon} ${getEquipmentSetMeta(item.setId).name}</span>` : ''}
                    </div>
                  </div>
                </div>
                ${isEquipped ? '<span class="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black shrink-0">★ ON</span>' : ''}
              </div>
              <div class="flex flex-wrap gap-1">${renderStatPillsHtml(item, level)}</div>
            </div>
            <button type="button" data-equip-id="${item.id}" class="btn-cartoon w-full rounded-xl py-1.5 font-display font-bold text-xs ${isEquipped ? 'bg-slate-700 text-white' : 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950'}">
              ${isEquipped ? '✓ Equipped (Unequip)' : 'EQUIP'}
            </button>
          `;
          row.querySelector('button').addEventListener('click', () => toggleEquipItem(item.id));
          invEl.appendChild(row);
        });
      }

      // RIGHT SCROLLABLE INVENTORY: Owned Pets
      const petsGridEl = document.getElementById('gear-pets-grid');
      if (petsGridEl) {
        const ownedPets = Object.entries(petState.owned)
          .map(([id, data]) => ({ pet: getPetItem(id), level: data.level }))
          .filter((x) => x.pet)
          .sort((a, b2) => b2.level - a.level || a.pet.name.localeCompare(b2.pet.name));

        petsGridEl.innerHTML = '';
        if (ownedPets.length === 0) {
          petsGridEl.innerHTML = `
            <div class="col-span-full py-4 text-center text-xs font-bold text-pink-200/75 bg-pink-950/25 rounded-2xl border border-dashed border-pink-400/35">
              No Pet Worms yet! Dig buried chests in 💎 Gem Gacha (5.0% chance)!
            </div>
          `;
        } else {
          ownedPets.forEach(({ pet, level }) => {
            const eqIdx = petState.equipped.indexOf(pet.id);
            const isEq = eqIdx >= 0;
            const pCard = document.createElement('div');
            pCard.className = `rpg-card-lift rounded-2xl border-2 ${isEq ? 'border-pink-400 bg-pink-950/40' : 'border-pink-400/45 bg-slate-900/88'} p-2.5 flex flex-col justify-between gap-2 text-white shadow`;
            pCard.innerHTML = `
              <div>
                <div class="flex items-start justify-between gap-2 mb-1.5">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-10 h-10 rounded-xl bg-pink-500/20 border border-pink-400/60 flex items-center justify-center text-2xl shrink-0">${pet.icon}</span>
                    <div class="min-w-0">
                      <div class="font-display font-bold text-sm text-white truncate">${pet.name}</div>
                      <div class="flex flex-wrap items-center gap-1 mt-0.5">
                        <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase bg-pink-500 text-white">🐾 Pet</span>
                        <span class="px-1.5 py-0.2 rounded-full bg-pink-500/30 text-pink-100 text-[10px] font-black">Lv.${level}</span>
                        ${pet.setId && typeof getPetSetMeta === 'function' && getPetSetMeta(pet.setId) ? `<span class="px-1.5 py-0.2 rounded-full bg-cyan-400/20 border border-cyan-300/45 text-cyan-200 text-[9px] font-black">${getPetSetMeta(pet.setId).icon} ${getPetSetMeta(pet.setId).name}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  ${isEq ? `<span class="px-2 py-0.5 rounded-full bg-pink-400 text-slate-950 text-[10px] font-black shrink-0">★ #${eqIdx + 1}</span>` : ''}
                </div>
                <div class="flex flex-wrap gap-1 mb-1.5">${renderPetPassivePillsHtml(pet, level)}</div>
                <div class="rounded-xl bg-black/35 border border-pink-400/25 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 leading-snug">
                  <span class="text-pink-300 font-black">🤖 Active:</span> ${pet.activeDesc}
                </div>
              </div>
              <button type="button" class="btn-cartoon w-full rounded-xl py-1.5 font-display font-bold text-xs ${isEq ? 'bg-slate-700 text-white' : 'bg-gradient-to-r from-pink-400 to-rose-500 text-white'}">
                ${isEq ? '✓ Equipped (Unequip)' : `EQUIP PET (${petState.equipped.length}/${MAX_EQUIPPED_PETS})`}
              </button>
            `;
            pCard.querySelector('button').addEventListener('click', () => toggleEquipPet(pet.id));
            petsGridEl.appendChild(pCard);
          });
        }
      }

      // RIGHT SCROLLABLE INVENTORY: Owned Artifacts
      const artsGridEl = document.getElementById('gear-artifacts-grid');
      if (artsGridEl) {
        const ownedArts = Object.entries(artifactState.owned)
          .map(([id, data]) => ({ art: getArtifactItem(id), level: data.level }))
          .filter((x) => x.art)
          .sort((a, b2) => getArtifactPowerScore(b2.art, b2.level) - getArtifactPowerScore(a.art, a.level));

        artsGridEl.innerHTML = '';
        if (ownedArts.length === 0) {
          artsGridEl.innerHTML = `
            <div class="col-span-full py-4 text-center text-xs font-bold text-orange-200/75 bg-orange-950/25 rounded-2xl border border-dashed border-orange-400/35">
              No Artifacts crafted yet! Defeat enemies for drops &amp; orbs, then click <b>🔨 Forge [C]</b>!
            </div>
          `;
        } else {
          ownedArts.forEach(({ art, level }) => {
            const eqIdx = artifactState.equipped.indexOf(art.id);
            const isEq = eqIdx >= 0;
            const meta = RARITY_META[art.rarity];
            const bdr = darkRarityBorder[art.rarity] || 'border-orange-400';
            const aCard = document.createElement('div');
            aCard.className = `rpg-card-lift rounded-2xl border-2 ${isEq ? 'border-orange-400 bg-orange-950/40' : `${bdr} bg-slate-900/88`} p-2.5 flex flex-col justify-between gap-2 text-white shadow`;
            aCard.innerHTML = `
              <div>
                <div class="flex items-start justify-between gap-2 mb-1.5">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-10 h-10 rounded-xl bg-white/10 border ${bdr} flex items-center justify-center text-2xl shrink-0">${art.icon}</span>
                    <div class="min-w-0">
                      <div class="font-display font-bold text-sm text-white truncate">${art.name}</div>
                      <div class="flex flex-wrap items-center gap-1 mt-0.5">
                        <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase ${meta.badge}">${meta.label}</span>
                        <span class="px-1.5 py-0.2 rounded-full bg-orange-500/30 text-orange-100 text-[10px] font-black">Lv.${level}</span>
                        ${art.setId && typeof getArtifactSetMeta === 'function' && getArtifactSetMeta(art.setId) ? `<span class="px-1.5 py-0.2 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 text-[9px] font-black">${getArtifactSetMeta(art.setId).icon} ${getArtifactSetMeta(art.setId).name}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  ${isEq ? `<span class="px-2 py-0.5 rounded-full bg-orange-400 text-slate-950 text-[10px] font-black shrink-0">★ #${eqIdx + 1}</span>` : ''}
                </div>
                <div class="flex flex-wrap gap-1 mb-1.5">${renderStatPillsHtml(art, level)}</div>
                <div class="rounded-xl bg-black/35 border-l-4 border-l-orange-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-100 leading-snug">
                  <span class="text-amber-300 font-black">✨ ${art.passiveName}:</span> ${art.passiveDesc}
                </div>
              </div>
              <button type="button" class="btn-cartoon w-full rounded-xl py-1.5 font-display font-bold text-xs ${isEq ? 'bg-slate-700 text-white' : 'bg-gradient-to-r from-orange-400 to-rose-500 text-white'}">
                ${isEq ? '✓ Equipped (Unequip)' : `EQUIP ARTIFACT (${artifactState.equipped.length}/${MAX_EQUIPPED_ARTIFACTS})`}
              </button>
            `;
            aCard.querySelector('button').addEventListener('click', () => toggleEquipArtifact(art.id));
            artsGridEl.appendChild(aCard);
          });
        }
      }

      // RIGHT SCROLLABLE INVENTORY: Owned Elemental Orbs
      const orbsGridEl = document.getElementById('gear-orbs-grid');
      if (orbsGridEl) {
        const ownedOrbs = Object.entries(elementalOrbState.owned)
          .map(([id, data]) => ({ orb: getElementalOrb(id), level: data.level }))
          .filter((x) => x.orb);
        orbsGridEl.innerHTML = '';
        if (ownedOrbs.length === 0) {
          orbsGridEl.innerHTML = `
            <div class="col-span-full py-4 text-center text-xs font-bold text-cyan-200/75 bg-cyan-950/25 rounded-2xl border border-dashed border-cyan-400/35">
              No Elemental Orbs forged yet! Hunt the 5 Elemental Spirits, then click <b>🔨 Forge Orbs</b>!
            </div>
          `;
        } else {
          ownedOrbs.forEach(({ orb, level }) => {
            const isEq = elementalOrbState.equipped === orb.id && (!orb.dragonOnly || gameState.isDragon);
            const isCosmic = Boolean(orb.isCosmic);
            const isApex = Boolean(orb.dragonOnly);
            const lockedForWorm = isApex && !gameState.isDragon;
            const oCard = document.createElement('div');
            oCard.className = `rpg-card-lift rounded-2xl border-2 ${isCosmic ? 'border-cyan-300 bg-gradient-to-br from-indigo-950/90 via-fuchsia-950/85 to-slate-900' : (isEq ? 'border-cyan-400 bg-cyan-950/45' : 'border-cyan-400/45 bg-slate-900/88')} p-2.5 flex flex-col justify-between gap-2 text-white shadow`;
            oCard.innerHTML = `
              <div>
                <div class="flex items-start justify-between gap-2 mb-1.5">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-10 h-10 rounded-xl bg-white/10 border ${isCosmic ? 'border-cyan-300' : 'border-cyan-400/60'} flex items-center justify-center text-2xl shrink-0">${orb.icon}</span>
                    <div class="min-w-0">
                      <div class="font-display font-bold text-sm text-white truncate">${orb.name}</div>
                      <div class="flex items-center gap-1 mt-0.5">
                        <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase ${isCosmic ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 text-slate-950' : (isApex ? 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950' : 'bg-cyan-500/30 text-cyan-200')}">${isCosmic ? '🌌 Galaxy' : (isApex ? '🐉 Mythic' : '🔮 Orb')}</span>
                        <span class="px-1.5 py-0.2 rounded-full bg-indigo-500/35 text-indigo-100 text-[10px] font-black">Lv.${level}</span>
                      </div>
                    </div>
                  </div>
                  ${isEq ? '<span class="px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-black shrink-0">★ ACTIVE</span>' : ''}
                </div>
                <div class="flex flex-wrap gap-1 mb-1.5">${renderStatPillsHtml(orb, level)}</div>
                <div class="rounded-xl bg-black/35 border-l-4 ${isApex ? 'border-l-fuchsia-400' : 'border-l-cyan-400'} px-2.5 py-1.5 text-[11px] font-bold text-slate-100 leading-snug mb-1">
                  <span class="${isApex ? 'text-fuchsia-300' : 'text-cyan-300'} font-black">✨ ${orb.passiveName}:</span> ${orb.passiveDesc}
                </div>
                <div class="text-[10px] font-bold text-amber-200 bg-amber-950/45 rounded-lg px-2 py-1 border border-amber-400/25">
                  🐉 <b>${orb.dragonTitle}:</b> ${orb.dragonSkillName}
                </div>
              </div>
              <button type="button" class="btn-cartoon w-full rounded-xl py-1.5 font-display font-bold text-xs ${isEq ? 'bg-slate-700 text-white' : (lockedForWorm ? 'bg-slate-700/70 text-slate-300' : (isCosmic ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 text-slate-950' : (isApex ? 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950' : 'bg-gradient-to-r from-cyan-400 to-indigo-500 text-white')))}">
                ${isEq ? '✓ Equipped (Unequip)' : (lockedForWorm ? '🐉 Transform First' : (isCosmic ? '🌌 AWAKEN GALAXY DRAGON' : (isApex ? '🐉 AWAKEN APEX DRAGON' : 'EQUIP ORB')))}
              </button>
            `;
            oCard.querySelector('button').addEventListener('click', () => toggleEquipElementalOrb(orb.id));
            orbsGridEl.appendChild(oCard);
          });
        }
      }

      setGearTab(activeGearTab);
    }

    function openGearModal() {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (isAnyGachaSpinning() || chestCutscene.active) return;
      ['gacha-modal', 'gem-gacha-modal', 'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      gameState.modalOpen = true;
      input.attackHeld = false;
      renderGearModal();
      document.getElementById('gear-modal').classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeGearModal() {
      gameState.modalOpen = false;
      document.getElementById('gear-modal').classList.add('hidden');
      document.getElementById('gear-index-modal').classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }
    const gearIndexFilter = {
      rarity: 'all',
      slot: 'all',
      owned: 'all',
      set: 'all'
    };

    function populateGearIndexSetFilter() {
      const sel = document.getElementById('gear-index-set-filter');
      if (!sel || sel.dataset.populated === '1') return;
      sel.dataset.populated = '1';
      let html = '<option value="all">✨ All Sets (Gear • Artifacts • Pets)</option>';
      if (typeof EQUIPMENT_SETS_CATALOG !== 'undefined') {
        const eqSets = Object.values(EQUIPMENT_SETS_CATALOG).sort((a, b) => a.name.localeCompare(b.name));
        html += '<optgroup label="⚔️ Equipment Sets (2-pc & 4-pc)">' +
          eqSets.map((s) => `<option value="${s.id}">${s.icon} ${s.name} (Gear Set)</option>`).join('') +
          '</optgroup>';
      }
      if (typeof ARTIFACT_SETS_CATALOG !== 'undefined') {
        const artSets = Object.values(ARTIFACT_SETS_CATALOG).sort((a, b) => a.name.localeCompare(b.name));
        html += '<optgroup label="🏺 Artifact Sets (2-pc Pair)">' +
          artSets.map((s) => `<option value="${s.id}">${s.icon} ${s.name} (Artifact Set)</option>`).join('') +
          '</optgroup>';
      }
      if (typeof PET_SETS_CATALOG !== 'undefined') {
        const petSets = Object.values(PET_SETS_CATALOG).sort((a, b) => a.name.localeCompare(b.name));
        html += '<optgroup label="🐾 Companion Pet Sets (2-pc Pair)">' +
          petSets.map((s) => `<option value="${s.id}">${s.icon} ${s.name} (Pet Set)</option>`).join('') +
          '</optgroup>';
      }
      sel.innerHTML = html;
      sel.value = gearIndexFilter.set || 'all';
    }

    function syncGearIndexFilterButtons() {
      document.querySelectorAll('[data-index-rarity]').forEach((btn) => {
        const active = btn.dataset.indexRarity === gearIndexFilter.rarity;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-amber-300', active);
        btn.classList.toggle('scale-105', active);
        btn.classList.toggle('opacity-100', active);
        btn.classList.toggle('opacity-75', !active);
      });
      document.querySelectorAll('[data-index-slot]').forEach((btn) => {
        const active = btn.dataset.indexSlot === gearIndexFilter.slot;
        btn.classList.toggle('bg-indigo-500', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('border-indigo-300', active);
        btn.classList.toggle('bg-slate-800/90', !active);
        btn.classList.toggle('text-slate-300', !active);
        btn.classList.toggle('border-slate-700', !active);
      });
      document.querySelectorAll('[data-index-owned]').forEach((btn) => {
        const active = btn.dataset.indexOwned === gearIndexFilter.owned;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-amber-300', active);
        btn.classList.toggle('scale-105', active);
      });
      const sel = document.getElementById('gear-index-set-filter');
      if (sel && sel.value !== gearIndexFilter.set) sel.value = gearIndexFilter.set;
    }

    function getIndexEntrySetMeta(entry) {
      if (!entry || !entry.data || !entry.data.setId) return null;
      if (entry.kind === 'gear' && typeof getEquipmentSetMeta === 'function') return getEquipmentSetMeta(entry.data.setId);
      if (entry.kind === 'artifact' && typeof getArtifactSetMeta === 'function') return getArtifactSetMeta(entry.data.setId);
      if (entry.kind === 'pet' && typeof getPetSetMeta === 'function') return getPetSetMeta(entry.data.setId);
      return null;
    }

    function countEquippedPiecesInSet(kind, setId) {
      if (!setId) return 0;
      let cnt = 0;
      if (kind === 'gear') {
        for (const s of EQUIPMENT_SLOTS) {
          const id = equipmentState.equipped[s.key];
          if (!id) continue;
          const it = getEquipmentItem(id);
          if (it && it.setId === setId) cnt++;
        }
      } else if (kind === 'artifact') {
        for (const id of (artifactState.equipped || [])) {
          const a = getArtifactItem(id);
          if (a && a.setId === setId) cnt++;
        }
      } else if (kind === 'pet') {
        for (const id of (petState.equipped || [])) {
          const p = getPetItem(id);
          if (p && p.setId === setId) cnt++;
        }
      }
      return cnt;
    }

    function buildIndexSetBoxHtml(entry, isOwned) {
      const sm = getIndexEntrySetMeta(entry);
      if (!sm) return '';
      const eqCnt = countEquippedPiecesInSet(entry.kind, sm.id);
      const maxPcs = entry.kind === 'gear' ? 4 : 2;
      const is2Active = eqCnt >= 2;
      const is4Active = entry.kind === 'gear' && eqCnt >= 4;
      const boxBorder = is2Active
        ? 'border-amber-400/90 bg-amber-950/55'
        : (isOwned ? 'border-indigo-400/45 bg-slate-900/80' : 'border-slate-700/70 bg-slate-900/60');
      const countCls = is2Active ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 border border-slate-600';

      const b2Row = sm.b2Desc
        ? `<div class="text-[10px] leading-snug ${is2Active ? 'text-amber-200 font-black' : 'text-slate-300 font-bold'}"><span class="text-amber-400">2-pc:</span> ${sm.b2Desc}</div>`
        : '';
      const b4Row = sm.b4Desc
        ? `<div class="text-[10px] leading-snug mt-0.5 ${is4Active ? 'text-emerald-300 font-black' : 'text-slate-400 font-bold'}"><span class="text-emerald-400">4-pc:</span> ${sm.b4Desc}</div>`
        : '';

      return `
        <div class="rounded-xl border ${boxBorder} px-2.5 py-2 space-y-0.5">
          <div class="flex items-center justify-between gap-1.5">
            <span class="text-[11px] font-black text-amber-300 truncate">${sm.icon || '✨'} SET: ${sm.name}</span>
            <span class="px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${countCls}">${eqCnt}/${maxPcs} EQ</span>
          </div>
          ${b2Row}
          ${b4Row}
        </div>
      `;
    }

    function renderGearIndexModal() {
      const grid = document.getElementById('gear-index-grid');
      const progText = document.getElementById('gear-index-progress-text');
      const progBar = document.getElementById('gear-index-progress-bar');
      const tierCountsEl = document.getElementById('gear-index-tier-counts');
      if (!grid) return;

      populateGearIndexSetFilter();

      const allEntries = [
        ...ELEMENTAL_ORB_CATALOG.map((o) => ({ kind: 'orb', data: o, id: o.id, name: o.name, rarity: 'elemental', slot: 'orb', icon: o.icon, setId: null })),
        ...ARTIFACT_CATALOG.map((a) => ({ kind: 'artifact', data: a, id: a.id, name: a.name, rarity: a.rarity, slot: 'artifact', icon: a.icon, setId: a.setId || null })),
        ...PET_CATALOG.map((p) => ({ kind: 'pet', data: p, id: p.id, name: p.name, rarity: 'pet', slot: 'pet', icon: p.icon, setId: p.setId || null })),
        ...EQUIPMENT_CATALOG.map((it) => ({ kind: 'gear', data: it, id: it.id, name: it.name, rarity: it.rarity, slot: it.slot, icon: it.icon, setId: it.setId || null }))
      ];

      const isEntryOwned = (e) => {
        if (e.kind === 'orb') return Boolean(elementalOrbState.owned[e.id]);
        if (e.kind === 'artifact') return Boolean(artifactState.owned[e.id]);
        if (e.kind === 'pet') return Boolean(petState.owned[e.id]);
        return Boolean(equipmentState.owned[e.id]);
      };

      const totalCount = allEntries.length;
      const ownedCount = allEntries.filter(isEntryOwned).length;
      const pct = totalCount > 0 ? Math.round((ownedCount / totalCount) * 100) : 0;

      if (progText) progText.textContent = `Collected: ${ownedCount} / ${totalCount} (${pct}%)`;
      if (progBar) progBar.style.width = `${pct}%`;

      if (tierCountsEl) {
        const orbOwn = ELEMENTAL_ORB_CATALOG.filter((o) => Boolean(elementalOrbState.owned[o.id])).length;
        const artOwn = ARTIFACT_CATALOG.filter((a) => Boolean(artifactState.owned[a.id])).length;
        const petOwn = PET_CATALOG.filter((p) => Boolean(petState.owned[p.id])).length;
        const tiers = [
          { key: 'legendary', icon: '🌟', cls: 'text-amber-200 bg-amber-950/90 border border-amber-500/50' },
          { key: 'epic',      icon: '💜', cls: 'text-fuchsia-200 bg-fuchsia-950/90 border border-fuchsia-500/50' },
          { key: 'rare',      icon: '💙', cls: 'text-sky-200 bg-sky-950/90 border border-sky-500/50' },
          { key: 'common',    icon: '💚', cls: 'text-emerald-200 bg-emerald-950/90 border border-emerald-500/50' }
        ];
        const orbPill = `<span class="px-2 py-0.5 rounded-full font-black text-cyan-200 bg-cyan-950/90 border border-cyan-500/50">🔮 ${orbOwn}/${ELEMENTAL_ORB_CATALOG.length}</span>`;
        const artPill = `<span class="px-2 py-0.5 rounded-full font-black text-orange-200 bg-orange-950/90 border border-orange-500/50">🏺 ${artOwn}/${ARTIFACT_CATALOG.length}</span>`;
        const petPill = `<span class="px-2 py-0.5 rounded-full font-black text-pink-200 bg-pink-950/90 border border-pink-500/50">🐾 ${petOwn}/${PET_CATALOG.length}</span>`;
        tierCountsEl.innerHTML = orbPill + artPill + petPill + tiers.map((t) => {
          const allT = allEntries.filter((it) => it.rarity === t.key);
          const ownT = allT.filter(isEntryOwned).length;
          return `<span class="px-2 py-0.5 rounded-full font-black ${t.cls}">${t.icon} ${ownT}/${allT.length}</span>`;
        }).join('');
      }

      syncGearIndexFilterButtons();

      const kindOrder = { orb: -1, artifact: 0, pet: 1, gear: 2 };
      const slotOrder = { orb: -3, artifact: -2, pet: -1, weapon: 0, head: 1, armor: 2, boots: 3 };
      const filtered = allEntries.filter((entry) => {
        const isOwned = isEntryOwned(entry);
        if (gearIndexFilter.rarity !== 'all' && entry.rarity !== gearIndexFilter.rarity) return false;
        if (gearIndexFilter.slot !== 'all' && entry.slot !== gearIndexFilter.slot) return false;
        if (gearIndexFilter.owned === 'owned' && !isOwned) return false;
        if (gearIndexFilter.owned === 'missing' && isOwned) return false;
        if (gearIndexFilter.set && gearIndexFilter.set !== 'all' && entry.setId !== gearIndexFilter.set) return false;
        return true;
      }).sort((a, b) => {
        if (a.kind !== b.kind) return kindOrder[a.kind] - kindOrder[b.kind];
        const rDiff = RARITY_META[b.rarity].rank - RARITY_META[a.rarity].rank;
        if (rDiff !== 0) return rDiff;
        const setA = a.setId || 'zzz';
        const setB = b.setId || 'zzz';
        if (setA !== setB) return setA.localeCompare(setB);
        const sDiff = slotOrder[a.slot] - slotOrder[b.slot];
        if (sDiff !== 0) return sDiff;
        return a.name.localeCompare(b.name);
      });

      const darkTierCardCls = (rarity, isOwned) => {
        if (!isOwned) return 'border-slate-700/80 bg-slate-900/75';
        if (rarity === 'legendary') return 'border-amber-400/90 bg-gradient-to-br from-amber-950/75 via-slate-900 to-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.14)]';
        if (rarity === 'epic') return 'border-fuchsia-400/85 bg-gradient-to-br from-fuchsia-950/70 via-slate-900 to-slate-950';
        if (rarity === 'rare') return 'border-sky-400/85 bg-gradient-to-br from-sky-950/70 via-slate-900 to-slate-950';
        if (rarity === 'pet') return 'border-pink-400/85 bg-gradient-to-br from-pink-950/65 via-slate-900 to-slate-950';
        if (rarity === 'elemental') return 'border-cyan-400/90 bg-gradient-to-br from-cyan-950/75 via-indigo-950/70 to-slate-950';
        return 'border-emerald-400/80 bg-gradient-to-br from-emerald-950/65 via-slate-900 to-slate-950';
      };

      grid.innerHTML = '';
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full py-10 text-center text-sm font-bold text-slate-400 bg-slate-900/70 rounded-2xl border-2 border-dashed border-slate-700">
            No gear, artifact, pet, or orb matches this filter yet!
          </div>
        `;
        return;
      }

      filtered.forEach((entry) => {
        const card = document.createElement('div');
        const setBoxHtml = buildIndexSetBoxHtml(entry, isEntryOwned(entry));

        if (entry.kind === 'orb') {
          const orb = entry.data;
          const ownedData = elementalOrbState.owned[orb.id];
          const isOwned = Boolean(ownedData);
          const level = isOwned ? ownedData.level : 1;
          const isEquipped = elementalOrbState.equipped === orb.id;

          card.className = `rpg-card-lift rounded-2xl border-2 ${darkTierCardCls('elemental', isOwned)} p-3.5 flex flex-col justify-between gap-2.5 ${isOwned ? '' : 'opacity-90 border-dashed'}`;
          card.innerHTML = `
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-11 h-11 rounded-xl bg-slate-950/90 border-2 ${isOwned ? 'border-cyan-400' : 'border-slate-700 grayscale opacity-60'} flex items-center justify-center text-2xl shrink-0">${orb.icon}</span>
                  <div class="min-w-0">
                    <div class="font-display font-bold text-sm text-white truncate">${orb.name}</div>
                    <span class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${orb.isCosmic ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 text-slate-950' : (orb.dragonOnly ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white' : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white')}">${orb.isCosmic ? '🌌 Transcendent Orb' : (orb.dragonOnly ? '🐉 Mythic Dragon Orb' : '🔮 Elemental Orb')}</span>
                  </div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${isOwned ? (isEquipped ? 'bg-cyan-400 text-slate-950' : 'bg-emerald-500 text-slate-950') : 'bg-slate-800 text-slate-300 border border-slate-600'}">
                  ${isOwned ? (isEquipped ? `★ ACTIVE Lv.${level}` : `✓ Lv.${level}`) : '🔒 LOCKED'}
                </span>
              </div>
              <div class="flex flex-wrap gap-1">${renderStatPillsHtml(orb, level)}</div>
              <div class="rounded-xl bg-slate-950/80 border border-cyan-500/35 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 leading-snug">
                <span class="text-cyan-300 font-black">✨ ${orb.passiveName}:</span> ${orb.passiveDesc}
              </div>
              <div class="text-[10px] font-bold text-indigo-200 bg-indigo-950/75 rounded-lg px-2.5 py-1 border border-indigo-400/35">
                🐉 <b>${orb.dragonTitle}:</b> ${orb.dragonSkillName}
              </div>
              ${!isOwned ? `<div class="text-[10px] font-black text-cyan-200 bg-cyan-950/60 rounded-lg px-2.5 py-1 border border-cyan-500/30">🔨 ${formatArtifactRecipeSummary(orb)}</div>` : ''}
            </div>
            <button type="button" class="btn-cartoon w-full rounded-xl py-2 font-display font-bold text-xs ${isOwned ? (isEquipped ? 'bg-slate-700 text-white' : 'bg-gradient-to-b from-cyan-400 to-indigo-600 text-white') : 'bg-gradient-to-b from-cyan-500 to-indigo-600 text-white'}">
              ${isOwned ? (isEquipped ? '✓ EQUIPPED (Unequip)' : 'EQUIP ELEMENTAL ORB') : '🔮 Go to Orb Forge'}
            </button>
          `;
          card.querySelector('button').addEventListener('click', () => {
            if (isOwned) {
              toggleEquipElementalOrb(orb.id);
              renderGearIndexModal();
            } else {
              craftFilter.tier = 'elemental';
              craftFilter.onlyReady = false;
              openCraftModal();
            }
          });
          grid.appendChild(card);
          return;
        }

        if (entry.kind === 'artifact') {
          const art = entry.data;
          const ownedData = artifactState.owned[art.id];
          const isOwned = Boolean(ownedData);
          const level = isOwned ? ownedData.level : 1;
          const eqIdx = artifactState.equipped.indexOf(art.id);
          const isEquipped = eqIdx >= 0;
          const meta = RARITY_META[art.rarity];

          card.className = `rpg-card-lift rounded-2xl border-2 ${darkTierCardCls(art.rarity, isOwned)} p-3.5 flex flex-col justify-between gap-2.5 ${isOwned ? '' : 'opacity-90 border-dashed'}`;
          card.innerHTML = `
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-11 h-11 rounded-xl bg-slate-950/90 border-2 ${isOwned ? meta.border : 'border-slate-700 grayscale opacity-60'} flex items-center justify-center text-2xl shrink-0">${art.icon}</span>
                  <div class="min-w-0">
                    <div class="font-display font-bold text-sm text-white truncate">${art.name}</div>
                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${meta.badge}">${meta.label}</span>
                      <span class="text-[11px] font-bold text-orange-300">🏺 Artifact</span>
                    </div>
                  </div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${isOwned ? (isEquipped ? 'bg-orange-400 text-slate-950' : 'bg-emerald-500 text-slate-950') : 'bg-slate-800 text-slate-300 border border-slate-600'}">
                  ${isOwned ? (isEquipped ? `★ EQ #${eqIdx + 1} Lv.${level}` : `✓ Lv.${level}`) : '🔒 LOCKED'}
                </span>
              </div>
              ${setBoxHtml}
              <div class="flex flex-wrap gap-1">${renderStatPillsHtml(art, level)}</div>
              <div class="rounded-xl bg-slate-950/80 border border-orange-400/35 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 leading-snug">
                <span class="text-orange-300 font-black">✨ ${art.passiveName}:</span> ${art.passiveDesc}
              </div>
              ${!isOwned ? `<div class="text-[10px] font-black text-amber-200 bg-orange-950/60 rounded-lg px-2.5 py-1 border border-orange-500/35">🔨 ${formatArtifactRecipeSummary(art)}</div>` : ''}
            </div>
            <button type="button" class="btn-cartoon w-full rounded-xl py-2 font-display font-bold text-xs ${isOwned ? (isEquipped ? 'bg-slate-700 text-white' : 'bg-gradient-to-b from-orange-400 to-rose-600 text-white') : 'bg-gradient-to-b from-orange-500 to-rose-600 text-white'}">
              ${isOwned ? (isEquipped ? '✓ EQUIPPED (Unequip)' : `EQUIP ARTIFACT (${artifactState.equipped.length}/${MAX_EQUIPPED_ARTIFACTS})`) : '🔨 Go to Forge'}
            </button>
          `;
          card.querySelector('button').addEventListener('click', () => {
            if (isOwned) {
              toggleEquipArtifact(art.id);
              renderGearIndexModal();
            } else {
              craftFilter.tier = art.rarity;
              craftFilter.onlyReady = false;
              openCraftModal();
            }
          });
          grid.appendChild(card);
          return;
        }

        if (entry.kind === 'pet') {
          const pet = entry.data;
          const ownedData = petState.owned[pet.id];
          const isOwned = Boolean(ownedData);
          const level = isOwned ? ownedData.level : 1;
          const eqIdx = petState.equipped.indexOf(pet.id);
          const isEquipped = eqIdx >= 0;
          const meta = RARITY_META.pet;

          card.className = `rpg-card-lift rounded-2xl border-2 ${darkTierCardCls('pet', isOwned)} p-3.5 flex flex-col justify-between gap-2.5 ${isOwned ? '' : 'opacity-90 border-dashed'}`;
          card.innerHTML = `
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-11 h-11 rounded-xl bg-slate-950/90 border-2 ${isOwned ? 'border-pink-400' : 'border-slate-700 grayscale opacity-60'} flex items-center justify-center text-2xl shrink-0">${pet.icon}</span>
                  <div class="min-w-0">
                    <div class="font-display font-bold text-sm text-white truncate">${pet.name}</div>
                    <span class="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${meta.badge}">🐾 Companion Pet</span>
                  </div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${isOwned ? (isEquipped ? 'bg-pink-400 text-slate-950' : 'bg-emerald-500 text-slate-950') : 'bg-slate-800 text-slate-300 border border-slate-600'}">
                  ${isOwned ? (isEquipped ? `★ EQ #${eqIdx + 1} Lv.${level}` : `✓ Lv.${level}`) : '🔒 LOCKED'}
                </span>
              </div>
              ${setBoxHtml}
              <div class="flex flex-wrap gap-1">${renderPetPassivePillsHtml(pet, level)}</div>
              <div class="rounded-xl bg-slate-950/80 border border-pink-400/35 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 leading-snug">
                <span class="text-pink-300 font-black">🤖 Active:</span> ${pet.activeDesc}
              </div>
            </div>
            ${isOwned
              ? `<button type="button" class="btn-cartoon w-full rounded-xl py-2 font-display font-bold text-xs ${isEquipped ? 'bg-slate-700 text-white' : 'bg-gradient-to-b from-pink-400 to-rose-600 text-white'}">${isEquipped ? '✓ EQUIPPED (Unequip)' : `EQUIP PET (${petState.equipped.length}/${MAX_EQUIPPED_PETS})`}</button>`
              : `<div class="text-[11px] font-black text-pink-200 text-center bg-pink-950/60 rounded-xl py-1.5 border border-pink-400/35">Obtainable in 💎 Gem Gacha (5.0%)</div>`
            }
          `;
          if (isOwned) {
            card.querySelector('button').addEventListener('click', () => {
              toggleEquipPet(pet.id);
              renderGearIndexModal();
            });
          }
          grid.appendChild(card);
          return;
        }

        const item = entry.data;
        const ownedData = equipmentState.owned[item.id];
        const isOwned = Boolean(ownedData);
        const level = isOwned ? ownedData.level : 1;
        const isEquipped = equipmentState.equipped[item.slot] === item.id;
        const meta = RARITY_META[item.rarity];
        const slotMeta = EQUIPMENT_SLOTS.find((s) => s.key === item.slot);

        card.className = `rpg-card-lift rounded-2xl border-2 ${darkTierCardCls(item.rarity, isOwned)} p-3.5 flex flex-col justify-between gap-2.5 ${isOwned ? '' : 'opacity-90 border-dashed'}`;
        card.innerHTML = `
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-11 h-11 rounded-xl bg-slate-950/90 border-2 ${isOwned ? meta.border : 'border-slate-700 grayscale opacity-60'} flex items-center justify-center text-2xl shrink-0">${item.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-sm text-white truncate">${item.name}</div>
                  <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${meta.badge}">${meta.label}</span>
                    <span class="text-[11px] font-bold text-slate-300">${slotMeta.icon} ${slotMeta.label}</span>
                  </div>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${isOwned ? (isEquipped ? 'bg-indigo-400 text-slate-950' : 'bg-emerald-500 text-slate-950') : 'bg-slate-800 text-slate-300 border border-slate-600'}">
                ${isOwned ? (isEquipped ? `★ EQ Lv.${level}` : `✓ Lv.${level}`) : '🔒 LOCKED'}
              </span>
            </div>
            ${setBoxHtml}
            <div class="flex flex-wrap gap-1">${renderStatPillsHtml(item, level)}</div>
          </div>
          ${isOwned
            ? `<button type="button" class="btn-cartoon w-full rounded-xl py-2 font-display font-bold text-xs ${isEquipped ? 'bg-slate-700 text-white' : 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white'}">${isEquipped ? '✓ EQUIPPED (Unequip)' : 'EQUIP'}</button>`
            : `<div class="text-[11px] font-black text-sky-200 text-center bg-sky-950/60 rounded-xl py-1.5 border border-sky-400/35">Obtainable in 💎 Gem Gacha</div>`
          }
        `;
        if (isOwned) {
          card.querySelector('button').addEventListener('click', () => {
            toggleEquipItem(item.id);
            renderGearIndexModal();
          });
        }
        grid.appendChild(card);
      });
    }

    function openGearIndexModal() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      renderGearIndexModal();
      document.getElementById('gear-index-modal').classList.remove('hidden');
    }

    function closeGearIndexModal() {
      document.getElementById('gear-index-modal').classList.add('hidden');
    }

    function openCoinGachaHelpModal() {
      document.getElementById('coin-gacha-help-modal').classList.remove('hidden');
    }

    function closeCoinGachaHelpModal() {
      document.getElementById('coin-gacha-help-modal').classList.add('hidden');
    }

    function openGemGachaHelpModal() {
      const chancePct = (getDragonChance() * 100).toFixed(2);
      const pityCount = Math.min(GEM_PITY_PULLS, gameState.gemPulls);
      const rateEl = document.getElementById('gem-help-live-dragon-rate');
      const lvEl = document.getElementById('gem-help-live-level');
      const pityEl = document.getElementById('gem-help-live-pity');
      const tblEl = document.getElementById('gem-help-table-dragon');
      if (rateEl) rateEl.textContent = gameState.isDragon ? 'AWAKENED 🐉' : `${chancePct}%`;
      if (lvEl) lvEl.textContent = `Base 1.0% + 0.08%/Lv (Lv.${gameState.level})`;
      if (pityEl) pityEl.textContent = gameState.isDragon ? '✓ Awakened' : `${pityCount} / ${GEM_PITY_PULLS}`;
      if (tblEl) tblEl.textContent = `${chancePct}%`;
      document.getElementById('gem-gacha-help-modal').classList.remove('hidden');
    }

    function closeGemGachaHelpModal() {
      document.getElementById('gem-gacha-help-modal').classList.add('hidden');
    }


