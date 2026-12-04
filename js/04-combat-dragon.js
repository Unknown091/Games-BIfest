    'use strict';

    /* =========================================================================
       9. PLAYER LEVELING, DAMAGE, MINUS COIN RULE & COMBAT
       ========================================================================= */
    function getDragonChance() {
      return Math.min(1.0, BASE_DRAGON_CHANCE + Math.max(0, gameState.level - 1) * LEVEL_DRAGON_BONUS);
    }

    function getWormDamage() {
      const bonus = getEquipmentBonuses();
      let rageMult = 1.0;
      if (bonus.lowCoinBerserkBonus > 0 && gameState.coins < 30) {
        rageMult += bonus.lowCoinBerserkBonus;
      }
      const base = (1 + Math.floor((gameState.level - 1) / 2) + bonus.wormDmg) * bonus.allDmgMult * rageMult;
      const raw = player.lightningTimer > 0 ? base * 2 : base;
      return Math.max(1, Math.round(raw * 10) / 10);
    }

    function getDragonBaseRawPower() {
      const lv = Math.max(1, gameState.level);
      // Balanced Dragon scaling so the 3-Boss Gauntlet stays tense, tactical & rewarding!
      return 150 + Math.min(80, (lv - 1) * 10) + Math.max(0, lv - 9) * 5;
    }

    function getPetReferencePlayerDamage() {
      if (gameState.isDragon) {
        const b = getEquipmentBonuses();
        return getDragonBaseRawPower() * b.dragonFireMult * b.allDmgMult;
      }
      return getWormDamage();
    }

    function updateHUD() {
      const coinEl = document.getElementById('hud-coins');
      const coinPill = document.getElementById('hud-coin-pill');
      const debtTimerBadge = document.getElementById('hud-debt-timer');
      const debtBanner = document.getElementById('debt-warning-bar');

      coinEl.textContent = gameState.coins;

      if (gameState.coins < 0) {
        coinPill.classList.add('bg-rose-100', 'border-rose-500');
        coinEl.classList.remove('text-amber-600');
        coinEl.classList.add('text-rose-600');
        debtTimerBadge.classList.remove('hidden');
        debtTimerBadge.textContent = `💸 ${gameState.debtTimer.toFixed(1)}s`;
        debtBanner.classList.remove('hidden');
        document.getElementById('debt-warning-secs').textContent = gameState.debtTimer.toFixed(1);
        const debtLimEl = document.getElementById('debt-warning-limit');
        if (debtLimEl) {
          const bk = typeof getEffectiveBankruptcyCoins === 'function' ? getEffectiveBankruptcyCoins() : INSTANT_BANKRUPTCY_COINS;
          const ext = typeof isExtremeMode === 'function' && isExtremeMode();
          debtLimEl.textContent = ext ? `${bk} 🪙 = Lose • NO BAILOUT` : `${bk} 🪙 = Lose`;
        }
      } else {
        coinPill.classList.remove('bg-rose-100', 'border-rose-500');
        coinEl.classList.remove('text-rose-600');
        coinEl.classList.add('text-amber-600');
        debtTimerBadge.classList.add('hidden');
        debtBanner.classList.add('hidden');
      }

      const gemEl = document.getElementById('hud-gems');
      if (gemEl) gemEl.textContent = gameState.gems;

      const equippedCount = Object.values(equipmentState.equipped).filter(Boolean).length;
      const petEqCount = petState.equipped.length;
      const artEqCount = artifactState.equipped.length;
      const orbEqCount = typeof elementalOrbState !== 'undefined' && elementalOrbState.equipped ? 1 : 0;
      const gearBadge = document.getElementById('hud-gear-count');
      if (gearBadge) gearBadge.textContent = `${equippedCount}/4 • 🐾${petEqCount} • 🏺${artEqCount} • 🔮${orbEqCount}`;

      const readyCraftCount = countCraftableNewArtifacts();
      const craftReadyEl = document.getElementById('hud-craft-ready');
      if (craftReadyEl) {
        if (readyCraftCount > 0) {
          craftReadyEl.classList.remove('hidden');
          craftReadyEl.textContent = readyCraftCount;
        } else {
          craftReadyEl.classList.add('hidden');
        }
      }

      const chancePct = (getDragonChance() * 100).toFixed(2);
      document.getElementById('hud-level-badge').textContent = `Lv.${gameState.level}`;
      document.getElementById('hud-exp-bar').style.width = `${Math.min(100, (gameState.exp / gameState.expToNext) * 100)}%`;
      document.getElementById('hud-exp-text').textContent = `${Math.floor(gameState.exp)}/${gameState.expToNext}`;
      document.getElementById('hud-odds-text').textContent = `${chancePct}%`;
      document.getElementById('hud-pity-text').textContent = `Pity ${Math.min(GEM_PITY_PULLS, gameState.gemPulls)}/${GEM_PITY_PULLS}`;
      const activeOrbHud = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      const formTitle = gameState.isDragon
        ? (activeOrbHud ? `${activeOrbHud.icon} ${activeOrbHud.dragonTitle}` : 'Mighty Dragon')
        : (activeOrbHud ? `${activeOrbHud.icon} ${activeOrbHud.wormTitle}` : 'Worm');
      document.getElementById('hud-form-label').textContent = gameState.isDragon
        ? `${formTitle} • 🔥 x${getEquipmentBonuses().dragonFireMult.toFixed(2)}`
        : `${formTitle} • DMG ${getWormDamage()} • 🐉 ${chancePct}%`;

      updateBuildHUD();
      updateGachaUI();
      updateGemGachaUI();
    }

    function gainPlayerExp(amount) {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      const mult = (player.luckyTimer > 0 ? 2 : 1) * getEquipmentBonuses().expMult;
      gameState.exp += amount * mult;

      let leveled = false;
      while (gameState.exp >= gameState.expToNext) {
        gameState.exp -= gameState.expToNext;
        gameState.level += 1;
        gameState.expToNext = Math.floor(30 * Math.pow(1.35, gameState.level - 1));
        leveled = true;
      }

      if (leveled) {
        recordClassProgress('level', gameState.level);
        syncEnemiesToPlayerLevelRange();
        sound.playLevelUp();
        const chancePct = (getDragonChance() * 100).toFixed(2);
        createParticleBurst(player.x, player.y + 1.6, player.z, 0x38bdf8, 20, 1.3);
        createShockwaveRing(player.x, player.y + 0.3, player.z, 0x818cf8, 5);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.3, player.z), `⭐ LV.${gameState.level}! 🐉 ${chancePct}%`, '#818cf8');
        if (typeof showBelowBossNotice === 'function') {
          showBelowBossNotice('⭐', `Level Up! Lv.${gameState.level} — Dragon Odds ${chancePct}%`, 'indigo', 2.8);
        } else {
          showToast(`⭐ Level Up! Lv.${gameState.level} — Dragon Gacha chance is now ${chancePct}% (+0.08%)!`, 'success');
        }
      }
      updateHUD();
    }

    function modifyCoins(delta) {
      gameState.coins += delta;
      if (delta > 0) {
        gameState.totalCoinsEarned = (gameState.totalCoinsEarned || 0) + delta;
        recordClassProgress('coins_earned', delta);
      }
      if (gameState.coins >= 0) {
        gameState.debtTimer = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : MINUS_COIN_LIMIT;
      }
      updateHUD();
      const isDownedNow = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned);
      const bkLim = typeof getEffectiveBankruptcyCoins === 'function' ? getEffectiveBankruptcyCoins() : INSTANT_BANKRUPTCY_COINS;
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedNow && gameState.coins <= bkLim) {
        const extTag = (typeof isExtremeMode === 'function' && isExtremeMode()) ? ' [EXTREME]' : '';
        triggerGameOver(`Your coins dropped to ${gameState.coins} 🪙 (≤ ${bkLim} 🪙)${extTag} — INSTANT BANKRUPTCY!`, '💀💸');
      }
    }

    function modifyGems(delta) {
      gameState.gems = Math.max(0, gameState.gems + delta);
      updateHUD();
    }

    function applyPoison(duration = 10.0) {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      const b = getEquipmentBonuses();
      const totalResist = Math.min(0.95, 1 - (1 - (b.debuffResist || 0)) * (1 - (b.poisonResist || 0)));
      const finalDur = Math.max(0.8, duration * (1 - totalResist));
      player.poisonTimer = Math.max(player.poisonTimer, finalDur);
      sound.playPoisonTick();
      createParticleBurst(player.x, player.y + 1.2, player.z, 0xa3e635, 16, 1.1);
      const resistTag = b.poisonResist > 0 ? ` (-${Math.round(b.poisonResist * 100)}% Resist!)` : '';
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.1, player.z), `☠️ POISON (${finalDur.toFixed(1)}s)${resistTag}`, '#bef264');
      showToast(`🧪☠️ POISONED by Plague Doctor! (${finalDur.toFixed(1)}s${resistTag})`, 'warn');
    }

    function triggerScreenShake(intensity = 0.65, showRedFlash = true) {
      cameraState.shake = Math.max(cameraState.shake, intensity);
      const canvas = document.getElementById('game-canvas');
      if (canvas) {
        canvas.classList.remove('canvas-screen-shake');
        void canvas.offsetWidth;
        canvas.classList.add('canvas-screen-shake');
      }
      if (showRedFlash) {
        const flash = document.getElementById('hit-flash-overlay');
        if (flash) {
          flash.classList.remove('hidden', 'animate-hit-flash');
          void flash.offsetWidth;
          flash.classList.add('animate-hit-flash');
          clearTimeout(flash._hideT);
          flash._hideT = setTimeout(() => flash.classList.add('hidden'), 290);
        }
      }
    }

    function applyStun(duration = 1.0) {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      const b = getEquipmentBonuses();
      const baseDur = gameState.isDragon ? duration * 0.55 : duration;
      const totalResist = Math.min(0.95, 1 - (1 - (b.debuffResist || 0)) * (1 - (b.stunResist || 0)));
      const finalDur = Math.max(0.15, baseDur * (1 - totalResist));
      player.stunTimer = Math.max(player.stunTimer, finalDur);
      sound.playStun();
      createParticleBurst(player.x, player.y + (gameState.isDragon ? 3.2 : 1.5), player.z, 0xfacc15, 14, 1.0);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), `💫 STUNNED (${finalDur.toFixed(1)}s)!`, '#fde047');
    }

    function applyParalyze(duration = 2.0) {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      const b = getEquipmentBonuses();
      const baseDur = gameState.isDragon ? duration * 0.55 : duration;
      const totalResist = Math.min(0.95, 1 - (1 - (b.debuffResist || 0)) * (1 - (b.paralyzeResist || 0)));
      const finalDur = Math.max(0.2, baseDur * (1 - totalResist));
      player.paralyzeTimer = Math.max(player.paralyzeTimer, finalDur);
      sound.playParalyze();
      createParticleBurst(player.x, player.y + (gameState.isDragon ? 3.2 : 1.4), player.z, 0xf43f5e, 16, 1.1);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.35), player.z), `⚔️ PARALYZED (${finalDur.toFixed(1)}s — No Attack)!`, '#fda4af');
    }

    function applyBurn(duration = 3.5) {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      const b = getEquipmentBonuses();
      const baseDur = gameState.isDragon ? duration * 0.7 : duration;
      const totalResist = Math.min(0.90, b.debuffResist || 0);
      const finalDur = Math.max(0.5, baseDur * (1 - totalResist));
      player.burnTimer = Math.max(player.burnTimer, finalDur);
      sound.playBurnTick();
      createParticleBurst(player.x, player.y + (gameState.isDragon ? 3.0 : 1.3), player.z, 0xf97316, 14, 1.05);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.6 : 2.2), player.z), `🔥 BURN (${finalDur.toFixed(1)}s)!`, '#fb923c');
    }

    function applyPlayerSlow(duration = 3.0) {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      const b = getEquipmentBonuses();
      const baseDur = gameState.isDragon ? duration * 0.65 : duration;
      const totalResist = Math.min(0.90, b.debuffResist || 0);
      const finalDur = Math.max(0.5, baseDur * (1 - totalResist));
      player.slowTimer = Math.max(player.slowTimer, finalDur);
      sound.playSlow();
      createParticleBurst(player.x, player.y + (gameState.isDragon ? 2.8 : 1.1), player.z, 0x86efac, 14, 0.95);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.6 : 2.2), player.z), `🫧 SLOWED -30% (${finalDur.toFixed(1)}s)!`, '#86efac');
    }

    function triggerHopDash() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      if (player.hopCooldown > 0 || player.stunTimer > 0 || player.restChannelTimer > 0) return;
      const b = getEquipmentBonuses();
      player.hopTimer = 0.44;
      player.hopCooldown = Math.max(0.28, 0.72 - b.hopCdReduce);
      if (b.hopInvuln > 0) {
        player.invulnTimer = Math.max(player.invulnTimer, b.hopInvuln);
      }
      if (b.postHopCrit > 1) {
        player.postHopAttackReady = true;
      }
      sound.playHop();
      createParticleBurst(player.x, player.y + 0.5, player.z, 0x86efac, 9, 0.9);

      // Class / Artifact / Pantheon Passive: Hop-Dash Shockwave (Works in BOTH Worm & Dragon Form!)
      if (b.hopShockwaveDmg > 0) {
        const waveRange = gameState.isDragon ? 10.5 : 6.8;
        const baseRef = gameState.isDragon
          ? getDragonBaseRawPower() * b.dragonFireMult * b.allDmgMult
          : getWormDamage();
        const waveDmg = Math.max(1, baseRef * b.hopShockwaveDmg);
        createShockwaveRing(player.x, player.y + 0.35, player.z, gameState.isDragon ? 0xa855f7 : 0xfb7185, waveRange);
        for (let j = enemiesList.length - 1; j >= 0; j--) {
          const e = enemiesList[j];
          const dx = e.x - player.x;
          const dz = e.z - player.z;
          const d = Math.hypot(dx, dz);
          if (d < waveRange) {
            damageEnemy(e, j, waveDmg, (dx / (d || 1)) * 1.4, (dz / (d || 1)) * 1.4, {
              fromPlayer: true,
              isDragonAttack: gameState.isDragon
            });
          }
        }
        for (const fb of getActiveFinalBossTargets()) {
          if (Math.hypot(fb.x - player.x, fb.z - player.z) < waveRange + fb.hitR) {
            applyDamageToFinalBoss(fb.key, waveDmg * 0.85, { label: '💥 SHOCKWAVE', color: '#c084fc', fromPlayer: true });
          }
        }
      }
    }

    function performPlayerAttack() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      if (player.attackCooldown > 0) return;
      if (player.paralyzeTimer > 0 || player.restChannelTimer > 0) return; // Blocked while Paralyzed or absorbing Nature Energy [Z]!

      const isFire = gameState.isDragon;
      const isElectric = !isFire && player.lightningTimer > 0;
      // Fast, hold-to-fire rhythm tuned for the 10,000 HP Godzilla showdown (~45-75s), boosted by Attack Speed gear
      const dragonOverchargeSpd = (isFire && player.lightningTimer > 0) ? 1.35 : 1.0;
      const atkSpdMult = Math.min(3.1, getEquipmentBonuses().attackSpeedMult * (player.frenzyTimer > 0 ? 1.20 : 1.0) * dragonOverchargeSpd);
      const baseCd = isFire ? 0.52 : (isElectric ? 0.16 : 0.26);
      player.attackCooldown = Math.max(0.08, baseCd / atkSpdMult);

      // Mild forward auto-aim toward closest target (Godzilla or enemy)
      let dirX = Math.sin(player.yaw);
      let dirZ = Math.cos(player.yaw);
      let bestScore = Infinity;
      const aimTargets = [];

      if (typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0) {
        for (const tm of bossMechanics.hexTotems) aimTargets.push({ x: tm.x, z: tm.z, bonus: -14 });
      }
      for (const fb of getActiveFinalBossTargets()) aimTargets.push({ x: fb.x, z: fb.z, bonus: -12 });
      if (typeof window !== 'undefined' && window.MimicTraderSystem && typeof window.MimicTraderSystem.getMimicAimTargets === 'function') {
        for (const mt of window.MimicTraderSystem.getMimicAimTargets()) aimTargets.push(mt);
      }
      for (const e of enemiesList) { if (e.invisibleTimer > 0) continue; aimTargets.push({ x: e.x, z: e.z, bonus: 0 }); }

      for (const t of aimTargets) {
        const dx = t.x - player.x;
        const dz = t.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1 || dist > 48) continue;
        const nx = dx / dist;
        const nz = dz / dist;
        const dot = nx * dirX + nz * dirZ;
        if (dot > 0.42 && dist + t.bonus < bestScore) {
          bestScore = dist + t.bonus;
          dirX = nx;
          dirZ = nz;
        }
      }

      if (isFire) {
        sound.playFireBreath();
        // Heavy Dragon Fireball WITH FULL Class, Pantheon & Artifact Skill Preservation!
        const bArt = getEquipmentBonuses();
        player.shotCount += 1;

        const dragonRageMult = (bArt.lowCoinBerserkBonus > 0 && (player.dragonHp < player.dragonMaxHp * 0.60 || gameState.coins < 30))
          ? (1 + bArt.lowCoinBerserkBonus) : 1.0;
        const dragonSurgeMult = (player.counterSurgeTimer > 0) ? 1.40 : 1.0;
        const dragonOverchargeDmg = (player.lightningTimer > 0) ? 1.30 : 1.0;
        const baseDragonDmg = getDragonBaseRawPower() * bArt.dragonFireMult * bArt.allDmgMult * dragonRageMult * dragonSurgeMult * dragonOverchargeDmg;
        let mainFireDmg = Math.round(baseDragonDmg + (Math.random() * 24 - 12));

        // Phantom Assassin / Eclipse Sigil Post-Hop Guaranteed Crit + Standard Crit
        let isCritFire = false;
        if (player.postHopAttackReady && bArt.postHopCrit > 1) {
          mainFireDmg = Math.round(mainFireDmg * bArt.postHopCrit);
          player.postHopAttackReady = false;
          isCritFire = true;
        } else if (bArt.critChance > 0 && Math.random() < bArt.critChance) {
          mainFireDmg = Math.round(mainFireDmg * (bArt.critMult || 1.75));
          isCritFire = true;
        }

        // Gale Ranger Piercing, Arcane Mage Nova, Projectile Speed & Elemental Orb Passives!
        const isPierceShot = bArt.pierceEveryN > 0 && player.shotCount % bArt.pierceEveryN === 0;
        const isNovaShot = bArt.arcaneNovaEveryN > 0 && player.shotCount % bArt.arcaneNovaEveryN === 0;
        const pSpdScale = bArt.projSpeedMult || 1.0;
        const activeOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
        const elId = activeOrb ? activeOrb.element : null;
        const waterPierceBonus = elId === 'water' ? 3 : (elId === 'light' ? 4 : (elId === 'galaxy' ? 6 : 0));

        const spawnDragonFireball = (angOffset, dmgMult, scaleMult = 1.0, coreHex = 0xfef08a, shellHex = 0xf97316, extraOpts = {}) => {
          const baseAng = Math.atan2(dirX, dirZ) + angOffset;
          const sx = Math.sin(baseAng);
          const sz = Math.cos(baseAng);

          const fireGroup = new THREE.Group();
          const coreMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.92 * scaleMult, 12, 12),
            new THREE.MeshBasicMaterial({ color: coreHex })
          );
          const shellMesh = new THREE.Mesh(
            new THREE.SphereGeometry(1.32 * scaleMult, 12, 12),
            new THREE.MeshBasicMaterial({ color: shellHex, transparent: true, opacity: 0.72 })
          );
          fireGroup.add(coreMesh);
          fireGroup.add(shellMesh);

          const ox = player.x + sx * 4.4;
          const oy = player.y + 3.6;
          const oz = player.z + sz * 4.4;
          fireGroup.position.set(ox, oy, oz);
          scene.add(fireGroup);

          playerProjectiles.push({
            mesh: fireGroup,
            x: ox,
            y: oy,
            z: oz,
            vx: sx * 48 * pSpdScale,
            vz: sz * 48 * pSpdScale,
            damage: Math.max(10, Math.round(mainFireDmg * dmgMult)),
            radius: (extraOpts.isArcaneNova ? 2.65 : 2.25) * Math.max(0.75, scaleMult),
            life: 1.38 * (pSpdScale > 1 ? 1.12 : 1.0),
            isFire: true,
            fromPlayer: true,
            isCrit: isCritFire,
            elementId: elId,
            pierceLeft: extraOpts.pierceLeft || 0,
            hitSet: extraOpts.pierceLeft ? new Set() : null,
            isArcaneNova: Boolean(extraOpts.isArcaneNova),
            novaDmg: extraOpts.novaDmg || 0,
            novaSlow: extraOpts.novaSlow || 0
          });
        };

        const mainShell = activeOrb ? activeOrb.projHex : (isNovaShot ? 0xa855f7 : (isPierceShot ? 0x34d399 : (bArt.attackPoisonDpsPct > 0 ? 0x84cc16 : 0xf97316)));
        const mainCore = activeOrb ? activeOrb.projCoreHex : (isCritFire ? 0xfde047 : (isNovaShot ? 0xf0abfc : 0xfef08a));
        createParticleBurst(player.x + dirX * 4.4, player.y + 3.6, player.z + dirZ * 4.4, mainShell, 6, 0.85);

        const totalDragonPierce = (isPierceShot ? 3 : 0) + waterPierceBonus;
        spawnDragonFireball(0, 1.0, isNovaShot ? 1.15 : (elId === 'galaxy' ? 1.38 : (['earth', 'darkness', 'light'].includes(elId) ? 1.22 : 1.0)), mainCore, mainShell, {
          pierceLeft: totalDragonPierce,
          isArcaneNova: isNovaShot,
          novaDmg: isNovaShot ? Math.round(mainFireDmg * bArt.arcaneNovaDmg) : 0,
          novaSlow: isNovaShot ? (bArt.arcaneNovaSlow || 0) : 0
        });

        // Gale Ranger Ascended / Artemis Pantheon: Twin Side Dragon Fireballs!
        if (bArt.twinArrowEveryN > 0 && player.shotCount % bArt.twinArrowEveryN === 0) {
          const twinCore = activeOrb ? activeOrb.projCoreHex : 0xd9f99d;
          const twinShell = activeOrb ? activeOrb.projHex : 0x10b981;
          spawnDragonFireball(-0.17, bArt.twinArrowDmg || 0.65, 0.72, twinCore, twinShell, { pierceLeft: (isPierceShot ? 2 : 0) + waterPierceBonus });
          spawnDragonFireball(0.17, bArt.twinArrowDmg || 0.65, 0.72, twinCore, twinShell, { pierceLeft: (isPierceShot ? 2 : 0) + waterPierceBonus });
        }

        // Phantom Mirror Prism: Every 3rd shot launches a mirror flame!
        if (bArt.mirrorSplit > 0 && player.shotCount % 3 === 0) {
          spawnDragonFireball(0.13, bArt.mirrorSplit, 0.72, 0xe0f2fe, 0x38bdf8, {});
        }

        // Shadow Step Clasp / Loki Pantheon: 20% chance for 2 extra Shadow Firebolts!
        if (bArt.shadowVolleyChance > 0 && Math.random() < bArt.shadowVolleyChance) {
          spawnDragonFireball(-0.24, 0.40, 0.65, 0xfda4af, 0x1e293b, {});
          spawnDragonFireball(0.24, 0.40, 0.65, 0xfda4af, 0x1e293b, {});
        }

        // Gale Ranger Unique: Every 3rd/2nd attack fires an extra curved Homing Wind Missile!
        if (bArt.rangerAttackMissileEveryN > 0 && player.shotCount % bArt.rangerAttackMissileEveryN === 0) {
          const mAng = Math.atan2(dirX, dirZ) + (Math.random() < 0.5 ? -0.32 : 0.32);
          const msx = Math.sin(mAng), msz = Math.cos(mAng);
          const mMesh = new THREE.Mesh(
            new THREE.ConeGeometry(0.58, 1.85, 6).rotateX(Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x34d399 })
          );
          const mox = player.x + msx * 3.8, moy = player.y + 3.6, moz = player.z + msz * 3.8;
          mMesh.position.set(mox, moy, moz);
          scene.add(mMesh);
          playerProjectiles.push({
            mesh: mMesh, x: mox, y: moy, z: moz, vx: msx * 46, vz: msz * 46,
            damage: Math.max(12, Math.round(mainFireDmg * 0.95)), radius: 1.9, life: 2.2,
            isFire: true, isHoming: true, isRangerMissile: true, fromPlayer: true, isCrit: isCritFire, elementId: elId
          });
        }

        // Shadow Thief Unique: Every 6th/5th shot fires a Golden Payday Coin Bomb!
        if (bArt.thiefBombEveryN > 0 && player.shotCount % bArt.thiefBombEveryN === 0) {
          const bMesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.05, 0),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 })
          );
          const box = player.x + dirX * 4.4, boy = player.y + 3.6, boz = player.z + dirZ * 4.4;
          bMesh.position.set(box, boy, boz);
          scene.add(bMesh);
          playerProjectiles.push({
            mesh: bMesh, x: box, y: boy, z: boz, vx: dirX * 42, vz: dirZ * 42,
            damage: Math.max(15, Math.round(mainFireDmg * (bArt.thiefBombMult || 1.85))), radius: 2.3, life: 1.5,
            isFire: true, isThiefBomb: true, fromPlayer: true, isCrit: isCritFire, elementId: elId
          });
        }
      } else {
        sound.playSpit();
        const bArt = getEquipmentBonuses();
        player.shotCount += 1;

        let dmgVal = getWormDamage();
        let isCritShot = false;
        if (player.postHopAttackReady && bArt.postHopCrit > 1) {
          dmgVal *= bArt.postHopCrit;
          player.postHopAttackReady = false;
          isCritShot = true;
        } else if (bArt.critChance > 0 && Math.random() < bArt.critChance) {
          dmgVal *= (bArt.critMult || 1.75);
          isCritShot = true;
        }

        const isPoisonedShot = bArt.attackPoisonDpsPct > 0;
        const color = isCritShot ? 0xfacc15 : (isElectric ? 0x38bdf8 : (isPoisonedShot ? 0x84cc16 : 0xf43f5e));
        const size = isCritShot ? 0.50 : (isElectric ? 0.48 : 0.36);

        const isPierceShot = bArt.pierceEveryN > 0 && player.shotCount % bArt.pierceEveryN === 0;
        const isNovaShot = bArt.arcaneNovaEveryN > 0 && player.shotCount % bArt.arcaneNovaEveryN === 0;
        const pSpdScale = bArt.projSpeedMult || 1.0;
        const activeOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
        const elId = activeOrb ? activeOrb.element : null;
        const waterPierceBonus = elId === 'water' ? 3 : 0;

        const spawnWormShot = (angOffset, dmgMult, customColor, customSize, extraOpts = {}) => {
          const baseAng = Math.atan2(dirX, dirZ) + angOffset;
          const sx = Math.sin(baseAng);
          const sz = Math.cos(baseAng);
          const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(customSize, 10, 10),
            new THREE.MeshStandardMaterial({ color: customColor, emissive: customColor, emissiveIntensity: 0.78, roughness: 0.2 })
          );
          const ox = player.x + sx * 1.4;
          const oy = player.y + 1.0;
          const oz = player.z + sz * 1.4;
          mesh.position.set(ox, oy, oz);
          scene.add(mesh);

          playerProjectiles.push({
            mesh,
            x: ox,
            y: oy,
            z: oz,
            vx: sx * (isElectric ? 38 : 30) * pSpdScale,
            vz: sz * (isElectric ? 38 : 30) * pSpdScale,
            damage: Math.max(1, dmgVal * dmgMult),
            radius: extraOpts.isArcaneNova ? 1.15 : (elId === 'earth' ? 1.15 : 0.95),
            life: 1.45 * (pSpdScale > 1 ? 1.15 : 1.0), // Extended travel distance before disappearing
            isFire: false,
            fromPlayer: true,
            isCrit: isCritShot,
            elementId: elId,
            pierceLeft: extraOpts.pierceLeft || 0,
            hitSet: extraOpts.pierceLeft ? new Set() : null,
            isArcaneNova: Boolean(extraOpts.isArcaneNova),
            novaDmg: extraOpts.novaDmg || 0,
            novaSlow: extraOpts.novaSlow || 0
          });
        };

        const mainColor = activeOrb ? activeOrb.projHex : (isNovaShot ? 0xa855f7 : (isPierceShot ? 0x34d399 : color));
        const mainSize = isNovaShot ? 0.54 : (elId === 'earth' ? Math.max(size, 0.48) : size);
        const totalWormPierce = (isPierceShot ? 2 : 0) + waterPierceBonus;
        spawnWormShot(0, 1.0, mainColor, mainSize, {
          pierceLeft: totalWormPierce,
          isArcaneNova: isNovaShot,
          novaDmg: isNovaShot ? Math.max(1, dmgVal * bArt.arcaneNovaDmg) : 0,
          novaSlow: isNovaShot ? (bArt.arcaneNovaSlow || 0) : 0
        });

        // Ranger Ascended / Artemis Pantheon: Twin Arrows on every Nth shot
        if (bArt.twinArrowEveryN > 0 && player.shotCount % bArt.twinArrowEveryN === 0) {
          const twinColor = activeOrb ? activeOrb.projHex : 0x34d399;
          spawnWormShot(-0.15, bArt.twinArrowDmg || 0.65, twinColor, 0.34, { pierceLeft: (isPierceShot ? 1 : 0) + waterPierceBonus });
          spawnWormShot(0.15, bArt.twinArrowDmg || 0.65, twinColor, 0.34, { pierceLeft: (isPierceShot ? 1 : 0) + waterPierceBonus });
        }

        // Artifact Passive: Phantom Mirror Prism (every 3rd shot fires a twin mirror spitball)
        if (bArt.mirrorSplit > 0 && player.shotCount % 3 === 0) {
          spawnWormShot(0.14, bArt.mirrorSplit, 0x38bdf8, 0.32);
        }

        // Artifact / Loki Pantheon Passive: Shadow Volley (20% chance to launch 2 extra shadow darts)
        if (bArt.shadowVolleyChance > 0 && Math.random() < bArt.shadowVolleyChance) {
          spawnWormShot(-0.22, 0.40, 0x1e293b, 0.30);
          spawnWormShot(0.22, 0.40, 0x1e293b, 0.30);
        }

        // Gale Ranger Unique: Every 3rd/2nd Worm shot also fires a curved Homing Wind Missile!
        if (bArt.rangerAttackMissileEveryN > 0 && player.shotCount % bArt.rangerAttackMissileEveryN === 0) {
          const mAng = Math.atan2(dirX, dirZ) + (Math.random() < 0.5 ? -0.35 : 0.35);
          const msx = Math.sin(mAng), msz = Math.cos(mAng);
          const mMesh = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 1.15, 6).rotateX(Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x34d399 })
          );
          const mox = player.x + msx * 1.6, moy = player.y + 1.15, moz = player.z + msz * 1.6;
          mMesh.position.set(mox, moy, moz);
          scene.add(mMesh);
          playerProjectiles.push({
            mesh: mMesh, x: mox, y: moy, z: moz, vx: msx * 38, vz: msz * 38,
            damage: Math.max(1, dmgVal * 1.05), radius: 1.1, life: 2.0,
            isFire: false, isHoming: true, isRangerMissile: true, fromPlayer: true, isCrit: isCritShot, elementId: elId
          });
        }

        // Shadow Thief Unique: Every 6th/5th Worm shot launches a Golden Payday Coin Bomb!
        if (bArt.thiefBombEveryN > 0 && player.shotCount % bArt.thiefBombEveryN === 0) {
          const bMesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.56, 0),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 })
          );
          const box = player.x + dirX * 1.5, boy = player.y + 1.1, boz = player.z + dirZ * 1.5;
          bMesh.position.set(box, boy, boz);
          scene.add(bMesh);
          playerProjectiles.push({
            mesh: bMesh, x: box, y: boy, z: boz, vx: dirX * 30, vz: dirZ * 30,
            damage: Math.max(2, dmgVal * (bArt.thiefBombMult || 1.85)), radius: 1.25, life: 1.55,
            isFire: false, isThiefBomb: true, fromPlayer: true, isCrit: isCritShot, elementId: elId
          });
        }
      }
    }

    function resolveCoopAttackElement(opts = {}) {
      if (opts.elementId) return opts.elementId;
      if (typeof getActiveElementalOrb === 'function') {
        const eqO = getActiveElementalOrb();
        if (eqO && eqO.element) return eqO.element;
      }
      if (opts.isDragonAttack || (typeof gameState !== 'undefined' && gameState.isDragon)) return 'fire';
      if (typeof player !== 'undefined' && player.lightningTimer > 0) return 'lightning';
      return null;
    }

    function damageEnemy(enemy, index, dmg, knockX, knockZ, opts = {}) {
      const coopEl = resolveCoopAttackElement(opts);
      if (!opts._fromNetwork && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        if (enemy && enemy.netId) {
          const bCli = getEquipmentBonuses();
          let cliDmg = Math.max(1, Number(dmg) || 1);
          if (enemy.poisonTimer > 0 && bCli.vsPoisonedBonus > 0) cliDmg *= (1 + bCli.vsPoisonedBonus);
          if (enemy.hasArmor && bCli.vsArmorMult > 0) cliDmg *= (1 + bCli.vsArmorMult);
          if (enemy.hasArmor && opts.elementId === 'earth') cliDmg *= 1.25;
          if (enemy.tier === 'special' && bCli.bossBonusDmg > 0) cliDmg *= (1 + bCli.bossBonusDmg);
          if ((enemy.tier === 'strong' || enemy.tier === 'special') && bCli.strongAndBossBonusDmg > 0) cliDmg *= (1 + bCli.strongAndBossBonusDmg);
          if (enemy.hasArmor && bCli.armorPierce > 0) {
            const cliArmorMult = ENEMY_ARMOR_MITIGATION + (1 - ENEMY_ARMOR_MITIGATION) * Math.min(1, bCli.armorPierce);
            cliDmg *= (cliArmorMult / ENEMY_ARMOR_MITIGATION);
          }
          if (opts.fromPlayer && !opts.isDot && bCli.doubleHitChance > 0 && Math.random() < bCli.doubleHitChance) {
            cliDmg *= (1 + (bCli.doubleHitMult || 0.60));
          }

          let stunSec = Number(opts.stunSec) || 0;
          let slowSec = Number(opts.slowSec) || 0;
          let poisonDps = Number(opts.poisonDps) || 0;
          let burnDps = Number(opts.burnDps) || 0;
          if (opts.fromPlayer && !opts.isDot) {
            if (bCli.attackPoisonDpsPct > 0) poisonDps = Math.max(poisonDps, Math.max(0.4, getWormDamage() * bCli.attackPoisonDpsPct));
            if (bCli.burnDpsPct > 0) burnDps = Math.max(burnDps, Math.max(0.4, getWormDamage() * bCli.burnDpsPct));
            if (bCli.enemyStunChance > 0 && Math.random() < bCli.enemyStunChance) stunSec = Math.max(stunSec, 0.8);
            if (bCli.attackSlowSec > 0) slowSec = Math.max(slowSec, bCli.attackSlowSec);
            if (opts.isCrit) recordClassProgress('crit', 1);
            if (bCli.pickpocketChance > 0 && Math.random() < bCli.pickpocketChance) {
              const ppCoins = bCli.pickpocketCoins || 1;
              modifyCoins(ppCoins);
              spawnFloatingPopup(new THREE.Vector3(enemy.x, getTerrainHeight(enemy.x, enemy.z) + 2.4, enemy.z), `💰 +${ppCoins} 🪙 STEAL`, '#fde047');
            }
          }

          if (!opts.isDot) {
            enemy.hitFlash = 0.14;
            if (typeof sound !== 'undefined') {
              if (enemy.hasArmor && typeof sound.playArmorClink === 'function') sound.playArmorClink();
              if (typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
            }
            if (typeof createParticleBurst === 'function' && typeof getTerrainHeight === 'function') {
              createParticleBurst(enemy.x, getTerrainHeight(enemy.x, enemy.z) + 1.2, enemy.z, enemy.hasArmor ? 0xcbd5e1 : 0xfef08a, 5, 0.75);
            }
          }
          window.CoopMultiplayer.sendToHost({
            type: 'coop_dmg_enemy',
            netId: enemy.netId,
            dmg: Math.max(1, Number(cliDmg.toFixed(2))),
            knockX: Number(knockX) || 0,
            knockZ: Number(knockZ) || 0,
            isDot: Boolean(opts.isDot),
            isCrit: Boolean(opts.isCrit),
            isDragonAttack: Boolean(opts.isDragonAttack),
            elementId: coopEl,
            preScaled: true,
            stunSec,
            slowSec,
            poisonDps,
            burnDps,
            executePct: bCli.executePct || 0
          });
        }
        return;
      }
      const liveEntryIdx = enemiesList.indexOf(enemy);
      if (liveEntryIdx < 0) return;
      const reactEnemyNetId = enemy.netId || null;
      const reactEnemyX = enemy.x;
      const reactEnemyZ = enemy.z;
      const shouldCheckCoopReaction = Boolean(
        coopEl && opts.fromPlayer && !opts.isDot && !opts._isReaction && reactEnemyNetId &&
        typeof window !== 'undefined' && window.CoopMultiplayer &&
        window.CoopMultiplayer.isCoop && window.CoopMultiplayer.isHost &&
        window.CoopMultiplayer.runLaunched && !window.CoopMultiplayer.matchEnded &&
        typeof window.CoopMultiplayer.registerCoopElementalHit === 'function'
      );
      const b = getEquipmentBonuses();
      const fromRemoteClient = Boolean(opts._fromNetwork);
      let scaledDmg = dmg;

      // Artifact Passives: Host-only scaling (Clients already pre-scale with THEIR OWN build!)
      if (!fromRemoteClient) {
        if (enemy.poisonTimer > 0 && b.vsPoisonedBonus > 0) {
          scaledDmg *= (1 + b.vsPoisonedBonus);
        }
        if (enemy.hasArmor && b.vsArmorMult > 0) {
          scaledDmg *= (1 + b.vsArmorMult);
        }
        if (enemy.hasArmor && opts.elementId === 'earth') {
          scaledDmg *= 1.25;
        }
        if (enemy.tier === 'special' && b.bossBonusDmg > 0) {
          scaledDmg *= (1 + b.bossBonusDmg);
        }
        if ((enemy.tier === 'strong' || enemy.tier === 'special') && b.strongAndBossBonusDmg > 0) {
          scaledDmg *= (1 + b.strongAndBossBonusDmg);
        }
      }

      // Iron Armor reduces incoming damage by 20% (mitigated by Armor Pierce artifacts!)
      let armorMult = ENEMY_ARMOR_MITIGATION;
      if (!fromRemoteClient && enemy.hasArmor && b.armorPierce > 0) {
        armorMult = ENEMY_ARMOR_MITIGATION + (1 - ENEMY_ARMOR_MITIGATION) * Math.min(1, b.armorPierce);
      }
      // Dragon Fire / Shockwave deals reduced % damage to non-boss enemies (easy, not trivial instant-melt!)
      if (opts.isDragonAttack) {
        scaledDmg = Math.max(1, scaledDmg * DRAGON_VS_ENEMY_DMG_MULT);
      }
      let effectiveDmg = enemy.hasArmor ? scaledDmg * armorMult : scaledDmg;
      // Witch Phase 3 Global Map Aura: Grants all enemies on the map 28% Damage Reduction!
      if (typeof witchBoss !== 'undefined' && witchBoss.active && witchBoss.phase >= 3) {
        effectiveDmg *= (1 - WITCH_PHASE3_MAP_DMG_RED);
      }

      // Artifact Passive: Double-Hit (Crimson Duelist Seal / Crimson Warlord Crest)
      let triggeredDoubleHit = false;
      if (!fromRemoteClient && opts.fromPlayer && !opts.isDot && b.doubleHitChance > 0 && Math.random() < b.doubleHitChance) {
        effectiveDmg *= (1 + (b.doubleHitMult || 0.60));
        triggeredDoubleHit = true;
      }

      const ey = getTerrainHeight(enemy.x, enemy.z) + 1.2;

      // Elite Modifier #1: ANTI-BURST (caps any single hit at 24% of Max HP!)
      if (enemy.eliteId === 'antiburst' && !opts.isDot) {
        const cap = Math.max(1, enemy.maxHp * 0.24);
        if (effectiveDmg > cap) {
          effectiveDmg = cap;
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.45, enemy.z), '🧱 ANTI-BURST CAP!', '#fbbf24');
        }
      }

      // Elite Modifier #2: MIRROR (every 4th player hit reflects a mirror bolt right back at the ACTUAL attacker!)
      if (enemy.eliteId === 'mirror' && opts.fromPlayer && !opts.isDot) {
        enemy.mirrorHits = (enemy.mirrorHits || 0) + 1;
        if (enemy.mirrorHits >= 4) {
          enemy.mirrorHits = 0;
          const remoteAv = (opts._coopCreditPeerId && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.remoteAvatars)
            ? window.CoopMultiplayer.remoteAvatars[opts._coopCreditPeerId] : null;
          const mirrorTarget = (remoteAv && remoteAv.initializedPos) ? remoteAv : player;
          const mdx = mirrorTarget.x - enemy.x;
          const mdz = mirrorTarget.z - enemy.z;
          const md = Math.hypot(mdx, mdz) || 1;
          spawnEnemyProjectile('mirror', enemy.x + (mdx / md) * 1.4, ey + 0.15, enemy.z + (mdz / md) * 1.4, mdx / md, mdz / md, 28);
          sound.playArmorClink();
          createShockwaveRing(enemy.x, ey - 0.8, enemy.z, 0xe879f9, 3.8);
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.6, enemy.z), '🪞 MIRROR COUNTER!', '#f0abfc');
        }
      }

      // Elite Modifier #8: BASTION SHIELD (absorbs damage first; regens after 5s out of combat!)
      let dmgToHp = effectiveDmg;
      if (enemy.eliteId === 'bastion') {
        enemy.bastionRegenDelay = 6.0;
        if (enemy.bastionShield > 0) {
          const absorbed = Math.min(enemy.bastionShield, dmgToHp);
          enemy.bastionShield -= absorbed;
          dmgToHp -= absorbed;
          if (!opts.isDot) {
            createParticleBurst(enemy.x, ey, enemy.z, 0x22d3ee, 5, 0.85);
            if (enemy.bastionShield <= 0) {
              spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.4, enemy.z), '💠 SHIELD BROKEN!', '#67e8f9');
            }
          }
        }
      }

      enemy.hp -= dmgToHp;
      enemy.hitFlash = 0.14;
      const baseKnock = enemy.type === 'orange' ? 4.5 : 10;
      const knockMult = opts.isDot ? 0 : (opts.elementId === 'earth' ? baseKnock * 2.6 : baseKnock);
      enemy.vx += knockX * knockMult;
      enemy.vz += knockZ * knockMult;

      // Elite Modifier #4: ENRAGED trigger below 50% HP
      if (enemy.eliteId === 'enraged' && !enemy.enragedNotified && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.enragedNotified = true;
        createShockwaveRing(enemy.x, ey - 0.8, enemy.z, 0xf97316, 4.8);
        spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.7, enemy.z), '🔥 ENRAGED!!', '#fb923c');
      }

      // Apply explicitly forwarded statuses (e.g. from Co-op Client skills/orbs/artifacts)
      if (opts.poisonDps > 0) {
        enemy.poisonTimer = Math.max(enemy.poisonTimer || 0, 5.0);
        enemy.poisonDps = Math.max(enemy.poisonDps || 0, opts.poisonDps);
      }
      if (opts.burnDps > 0) {
        enemy.burnTimer = Math.max(enemy.burnTimer || 0, 4.0);
        enemy.burnDps = Math.max(enemy.burnDps || 0, opts.burnDps);
      }
      if (opts.stunSec > 0) {
        enemy.stunnedTimer = Math.max(enemy.stunnedTimer || 0, opts.stunSec);
      }
      if (opts.slowSec > 0) {
        enemy.slowTimer = Math.max(enemy.slowTimer || 0, opts.slowSec);
      }

      // Artifact On-Hit Status Inflictions (Local Host attacks only — Clients already forwarded theirs!)
      if (!fromRemoteClient && opts.fromPlayer && !opts.isDot) {
        if (b.attackPoisonDpsPct > 0) {
          enemy.poisonTimer = 5.0;
          enemy.poisonDps = Math.max(enemy.poisonDps || 0, Math.max(0.4, getWormDamage() * b.attackPoisonDpsPct));
          createParticleBurst(enemy.x, ey, enemy.z, 0x84cc16, 4, 0.65);
        }
        if (b.burnDpsPct > 0) {
          enemy.burnTimer = 4.0;
          enemy.burnDps = Math.max(enemy.burnDps || 0, Math.max(0.4, getWormDamage() * b.burnDpsPct));
          createParticleBurst(enemy.x, ey, enemy.z, 0xf97316, 4, 0.65);
        }
        if (b.enemyStunChance > 0 && Math.random() < b.enemyStunChance) {
          enemy.stunnedTimer = Math.max(enemy.stunnedTimer || 0, 0.8);
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), '⚡ STUN!', '#fde047');
        }
        if (b.attackSlowSec > 0) {
          enemy.slowTimer = Math.max(enemy.slowTimer || 0, b.attackSlowSec);
        }
        if (opts.isCrit) {
          recordClassProgress('crit', 1);
        }
        if (b.pickpocketChance > 0 && Math.random() < b.pickpocketChance) {
          const ppCoins = b.pickpocketCoins || 1;
          modifyCoins(ppCoins);
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.35, enemy.z), `💰 +${ppCoins} 🪙 STEAL`, '#fde047');
        }
        if (triggeredDoubleHit) {
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.8, enemy.z), '⚔️ DOUBLE HIT!', '#fda4af');
        } else if (opts.isCrit) {
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.8, enemy.z), `💥 CRIT -${Math.round(effectiveDmg)}!`, '#fde047');
        }
      }

      // Artifact Passive: Chimera War Idol Execute below threshold (uses Client's executePct when remote!)
      const effExecPct = fromRemoteClient ? (Number(opts.executePct) || 0) : (b.executePct || 0);
      if (enemy.hp > 0 && effExecPct > 0 && enemy.hp <= enemy.maxHp * effExecPct) {
        enemy.hp = 0;
        spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.1, enemy.z), '💀 EXECUTED!', '#f43f5e');
      }

      if (!opts.isDot) {
        if (enemy.hasArmor) sound.playArmorClink();
        sound.playHitEnemy();
        createParticleBurst(enemy.x, ey, enemy.z, enemy.hasArmor ? 0xcbd5e1 : 0xfef08a, 6, 0.75);
      }

      if (enemy.hp <= 0) {
        if (enemy.isSecretBossGuard && window.SecretBossSystem && typeof window.SecretBossSystem.onRoyalGuardKilled === 'function') {
          window.SecretBossSystem.onRoyalGuardKilled(enemy);
        }
        sound.playEnemyDefeat();
        sound.playGemGain();
        const burstColors = {
          slime: 0xef4444,
          chocolate: 0x86efac,
          beetle: 0xa855f7,
          phantom: 0x38bdf8,
          orange: 0xf97316,
          black: 0xf43f5e,
          spirit_fire: 0xf97316,
          spirit_water: 0x0ea5e9,
          spirit_wind: 0x10b981,
          spirit_earth: 0xd97706,
          spirit_lightning: 0xfacc15,
          salamander: 0xa3e635,
          crimson: 0xdc2626
        };
        createParticleBurst(enemy.x, ey, enemy.z, burstColors[enemy.type] || 0xfde047, 20, 1.35);
        createParticleBurst(enemy.x, ey + 0.5, enemy.z, 0x38bdf8, 10, 1.1);

        // Tiered Gem Drops on Kill: Basic = +1 Gem, Strong = +2 Gems, Special = +5 Gems (+ Artifact bonuses!)
        const enemyTier = getEnemyTier(enemy.type);
        // Elite Modifier #7: VOLATILE (drops a pulsing 1.35s explosion hazard on death!)
        if (enemy.eliteId === 'volatile') {
          spawnGroundHazard({
            kind: 'volatile',
            x: enemy.x,
            z: enemy.z,
            radius: 7.2,
            duration: 1.35,
            colorHex: 0xef4444,
            dmgDragon: 18,
            coinFlat: 6,
            coinPct: 0.03,
            applyStunSec: 0
          });
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.8, enemy.z), '💥 VOLATILE CORE!', '#fca5a5');
        }

        const isRemoteClientKill = Boolean(opts && opts._coopCreditPeerId);
        // Basic & Spirits drop 1 Gem; Strong & Special enemies drop 2 collectible Blue Gems!
        const physicalGemCount = (enemyTier === 'strong' || enemyTier === 'special') ? 2 : 1;

        let bonusDirectGems = 0;
        if (!isRemoteClientKill) {
          if (b.killBonusGem > 0) bonusDirectGems += b.killBonusGem;
          if (b.killBonusGemChance > 0 && Math.random() < b.killBonusGemChance) bonusDirectGems += 1;
          if ((enemyTier === 'strong' || enemyTier === 'special') && b.strongKillBonusBigCoin > 0) bonusDirectGems += 1;
          if (bonusDirectGems > 0) modifyGems(bonusDirectGems);
        }
        const gemDrop = physicalGemCount + bonusDirectGems;

        if (typeof spawnMapDiamond === 'function') {
          for (let gIdx = 0; gIdx < physicalGemCount; gIdx++) {
            const gAng = (gIdx / Math.max(1, physicalGemCount)) * Math.PI * 2 + Math.random() * 0.45;
            const gSpd = 4.6 + Math.random() * 3.8;
            spawnMapDiamond(
              { x: enemy.x, y: ey + 0.5, z: enemy.z },
              { vx: Math.cos(gAng) * gSpd, vy: 9.2 + Math.random() * 2.5, vz: Math.sin(gAng) * gSpd },
              null,
              { fromEnemyDrop: true }
            );
          }
        }
        if (!isRemoteClientKill) {

          // Class & Pantheon Kill Hooks (Berserker Kills + Frenzy, Hades Soul Coin)
          recordClassProgress('kills', 1);
          if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
            window.CoopMultiplayer.recordMyStat('kills', 1);
          }
          if (b.frenzyOnKillSec > 0) {
            player.frenzyTimer = Math.max(player.frenzyTimer, b.frenzyOnKillSec);
          }
          if (b.assassinKillResetHop) {
            player.hopCooldown = 0;
          }
          if (b.hadesKillCoins > 0) {
            modifyCoins(b.hadesKillCoins);
          }

          // Enemy Unique Material + Tier Orb Drop (for Artifact Crafting!)
          const matDrop = grantEnemyKillMaterials(enemy.type, b.doubleMatChance || 0);
          if (matDrop) {
            spawnFloatingPopup(
              new THREE.Vector3(enemy.x, ey + 1.65, enemy.z),
              `+${matDrop.qty} ${matDrop.mat.icon} ${matDrop.mat.shortName} • +${matDrop.qty} ${matDrop.orb.icon}`,
              '#fdba74'
            );
          }

          // Artifact Kill Passives (Scavenger Slime, Gel-Volt Burst, Molten Bounty)
          if (enemyTier === 'basic' && b.basicKillBonusCoins > 0) {
            modifyCoins(b.basicKillBonusCoins);
          }
          if (enemyTier === 'basic' && b.killSpeedBurst > 0) {
            player.killSpeedTimer = Math.max(player.killSpeedTimer, b.killSpeedBurst);
          }
          if ((enemyTier === 'strong' || enemyTier === 'special') && b.strongKillBonusBigCoin > 0) {
            spawnCoin(true, { x: enemy.x + 1.4, z: enemy.z - 1.4 });
          }
        }

        const expTable = {
          slime: 16,
          chocolate: 22,
          beetle: 28,
          phantom: 48,
          orange: 62,
          black: 54,
          spirit_fire: 46,
          spirit_water: 48,
          spirit_wind: 44,
          spirit_earth: 52,
          spirit_lightning: 46,
          salamander: 58,
          crimson: 74
        };
        const expReward = Math.round(((expTable[enemy.type] || 20) + enemy.level * 8) * (enemy.isOverleveled ? 1.65 : 1.0) * (enemy.eliteId ? 1.25 : 1.0));
        if (!isRemoteClientKill) {
          gainPlayerExp(expReward);
        }

        const dropBurstCoins = (bigCount, smallCount, spreadR = 2.0) => {
          for (let b = 0; b < bigCount; b++) {
            const ang = (b / Math.max(1, bigCount)) * Math.PI * 2;
            const bx = bigCount === 1 ? enemy.x : enemy.x + Math.cos(ang) * spreadR;
            const bz = bigCount === 1 ? enemy.z : enemy.z + Math.sin(ang) * spreadR;
            spawnCoin(true, { x: bx, z: bz });
          }
          for (let c = 0; c < smallCount; c++) {
            const ang = (c / Math.max(1, smallCount)) * Math.PI * 2 + 0.35;
            spawnCoin(false, { x: enemy.x, y: ey, z: enemy.z }, { vx: Math.cos(ang) * 6.2, vy: 8.4, vz: Math.sin(ang) * 6.2 });
          }
        };

        // +20% Increased Enemy Coin Drops (with Strong & Special dropping 2 Gems!)
        if (enemy.type === 'crimson') {
          dropBurstCoins(5, 5, 2.2); // 30 coins total (+20%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 1.1, enemy.z), `⚔️ +${gemDrop} 💎 • DREAD-KNIGHT SLAIN! +30 🪙 & +${expReward} XP!`, '#fda4af');
        } else if (enemy.type === 'orange') {
          dropBurstCoins(5, 5, 2.1); // 30 coins total (+20%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🔨 +${gemDrop} 💎 • +30 🪙 & +${expReward} XP!`, '#fdba74');
        } else if (enemy.type === 'black') {
          dropBurstCoins(3, 7, 1.9); // 22 coins total (+22%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🥷 +${gemDrop} 💎 • +22 🪙 & +${expReward} XP!`, '#fda4af');
        } else if (enemy.type === 'phantom') {
          dropBurstCoins(3, 7, 1.9); // 22 coins total (+22%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🤺 +${gemDrop} 💎 • +22 🪙 & +${expReward} XP!`, '#7dd3fc');
        } else if (enemy.type === 'salamander') {
          dropBurstCoins(4, 6, 2.1); // 26 coins total (+18%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🧪 +${gemDrop} 💎 • PLAGUE DOCTOR SLAIN! +26 🪙 & +${expReward} XP!`, '#bef264');
        } else if (enemy.type === 'beetle') {
          dropBurstCoins(2, 3, 1.4); // 13 coins total (+18%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🛡️ +${gemDrop} 💎 • +13 🪙 & +${expReward} XP`, '#e9d5ff');
        } else if (isSpiritEnemyType(enemy.type)) {
          dropBurstCoins(2, 4, 1.7); // 14 coins total (+17%) + Spirit Material + Spirit Orb!
          const spInfo = {
            spirit_fire:      { icon: '🔥', color: '#fb923c' },
            spirit_water:     { icon: '🔱', color: '#38bdf8' },
            spirit_wind:      { icon: '🏹', color: '#34d399' },
            spirit_earth:     { icon: '🪨', color: '#fbbf24' },
            spirit_lightning: { icon: '⚡', color: '#fde047' }
          }[enemy.type];
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `${spInfo.icon} +${gemDrop} 💎 • +14 🪙 & +${expReward} XP!`, spInfo.color);
        } else if (enemy.type === 'chocolate') {
          dropBurstCoins(0, 8, 1.2); // 8 coins total (+14%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🏹 +${gemDrop} 💎 • +8 🪙 & +${expReward} XP`, '#86efac');
        } else {
          dropBurstCoins(0, 6, 1.0); // 6 coins total (+20%)
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.9, enemy.z), `🗡️ +${gemDrop} 💎 • +6 🪙 & +${expReward} XP`, '#fde047');
        }

        // SURPRISE KAIJU BACKLASH: Slaying Boss-summoned Special Escorts shocks Godzilla for 3% Max HP & refunds 1.5s Dragon Ult CDs!
        if (enemy.isBossSummon && !isSpiritEnemyType(enemy.type) && boss.active && !gameState.victory) {
          const backlashDmg = Math.round(boss.maxHp * 0.03);
          player.dragonBreathCd = Math.max(0, player.dragonBreathCd - 1.5);
          player.dragonRoarCd = Math.max(0, player.dragonRoarCd - 1.5);
          createShockwaveRing(boss.x, boss.y + 1.2, boss.z, 0x38bdf8, 15);
          spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 2.4, enemy.z), '⚡ KAIJU BACKLASH! -1.5s ULT CD', '#67e8f9');
          applyDamageToFinalBoss('godzilla', backlashDmg, { isDot: true, isUltimate: true, fromPlayer: true, _coopCreditPeerId: opts && opts._coopCreditPeerId, label: '⚡ BACKLASH', color: '#67e8f9', fxColor: 0x38bdf8 });
        }

        removeAndDispose(enemy.mesh);
        const liveSpliceIdx = enemiesList.indexOf(enemy);
        if (liveSpliceIdx >= 0) enemiesList.splice(liveSpliceIdx, 1);
      } else {
        updateEnemyLabel(enemy);
      }

      if (shouldCheckCoopReaction) {
        window.CoopMultiplayer.registerCoopElementalHit(
          'enemy',
          reactEnemyNetId,
          reactEnemyX,
          reactEnemyZ,
          opts._coopCreditPeerId || window.CoopMultiplayer.myId,
          coopEl,
          dmg,
          enemy
        );
      }
      if (enemy.hp <= 0 && reactEnemyNetId && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.elementMarks) {
        delete window.CoopMultiplayer.elementMarks[`enemy:${reactEnemyNetId}`];
      }
    }

    function spawnEnemyProjectile(kind, x, y, z, dirX, dirZ, speed, extra = {}) {
      let mesh;
      let hitRadius = 1.15;
      if (kind === 'poison') {
        // Plague Doctor: Glowing Neon-Green Glass Alchemical Poison Flask!
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), new THREE.MeshBasicMaterial({ color: 0xa3e635 })));
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.32, 8), new THREE.MeshBasicMaterial({ color: 0xd9f99d }));
        neck.position.y = 0.38;
        g.add(neck);
        const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.14, 6), new THREE.MeshBasicMaterial({ color: 0x92400e }));
        cork.position.y = 0.56;
        g.add(cork);
        mesh = g;
        hitRadius = 1.05;
      } else if (kind === 'stun') {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 })));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 6, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        g.add(ring);
        mesh = g;
        hitRadius = 1.15;
      } else if (kind === 'crimson') {
        // Crimson Dread-Knight: Whirling Crossed Greatsword Energy Slash (Paralyzes 2s)
        const g = new THREE.Group();
        const bladeMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.14, 0.28), bladeMat);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.60), bladeMat);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowMat);
        g.add(b1);
        g.add(b2);
        g.add(core);
        mesh = g;
        hitRadius = 1.35;
      } else if (kind === 'mirror') {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), new THREE.MeshBasicMaterial({ color: 0xf0abfc })));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 6, 16), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        g.add(ring);
        mesh = g;
        hitRadius = 1.25;
      } else if (kind === 'black') {
        // Nightblade Crossbowman: Whirling Obsidian-and-Crimson Assassin Bolt-Star!
        const g = new THREE.Group();
        const starMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        g.add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.10, 0.22), starMat));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 1.05), starMat));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 6, 16), edgeMat);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        mesh = g;
        hitRadius = 1.15;
      } else if (kind === 'chocolate_slow') {
        // Bog Archer: Spinning Pale-Green Mire-Coated Arrow Glaive / Bola!
        const g = new THREE.Group();
        const mireMat = new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x4ade80, emissiveIntensity: 0.55, roughness: 0.18 });
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.40, 10, 10), mireMat));
        const tip1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 4), new THREE.MeshBasicMaterial({ color: 0xbbf7d0 }));
        tip1.rotation.z = Math.PI / 2;
        tip1.position.x = 0.55;
        g.add(tip1);
        const tip2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 4), new THREE.MeshBasicMaterial({ color: 0xbbf7d0 }));
        tip2.rotation.z = -Math.PI / 2;
        tip2.position.x = -0.55;
        g.add(tip2);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 16), new THREE.MeshBasicMaterial({ color: 0x86efac }));
        g.add(ring);
        mesh = g;
        hitRadius = 1.15;
      } else if (kind === 'fire_spirit') {
        // Pyromancer Warlock: Blazing Ember Spell-Bolt
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a })));
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 10), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 })));
        mesh = g;
        hitRadius = 1.18;
      } else if (kind === 'wind_spirit') {
        // Gale Longbowman: Whirling Emerald Wind-Crescent Blade!
        const g = new THREE.Group();
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.10, 0.34), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 1.22), new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshBasicMaterial({ color: 0xd1fae5 }));
        g.add(blade);
        g.add(cross);
        g.add(core);
        mesh = g;
        hitRadius = 1.15;
      } else if (kind === 'earth_spirit') {
        // Siege Geomancer: Iron-Banded Catapult Siege Boulder!
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85, flatShading: true })));
        const band1 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.12, 6, 18), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
        const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.10, 6, 18), new THREE.MeshBasicMaterial({ color: 0x44403c }));
        band2.rotation.y = Math.PI / 2;
        g.add(band1);
        g.add(band2);
        mesh = g;
        hitRadius = 1.85;
      } else if (kind === 'lightning_spirit') {
        // Stormcaller Inquisitor: Crackling Thunder Sigil Cross!
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 })));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.09, 6, 16), new THREE.MeshBasicMaterial({ color: 0x818cf8 }));
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.10, 0.16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        g.add(ring);
        g.add(bar);
        mesh = g;
        hitRadius = 1.18;
      } else if (kind === 'witch_poison') {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 10), new THREE.MeshBasicMaterial({ color: 0xa3e635 })));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 6, 18), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
        g.add(ring);
        mesh = g;
        hitRadius = 1.55;
      } else if (kind === 'witch_fireball') {
        // Witch Phase 3: Giant Coin-Destroying Cataclysm Fireball + Leaves Burning Trail!
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a })));
        g.add(new THREE.Mesh(new THREE.SphereGeometry(2.95, 14, 12), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 })));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.22, 8, 24), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        mesh = g;
        hitRadius = 3.25;
      } else if (kind === 'ghidorah_orb') {
        const elHex = {
          fire: 0xf97316, water: 0x0ea5e9, earth: 0xd97706, wind: 0x10b981, lightning: 0xfacc15, darkness: 0xa855f7, light: 0xfef08a, omni: 0xf43f5e
        }[extra.elementId] || 0xfacc15;
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), new THREE.MeshBasicMaterial({ color: 0xfef08a })));
        g.add(new THREE.Mesh(new THREE.SphereGeometry(1.28, 10, 10), new THREE.MeshBasicMaterial({ color: elHex, transparent: true, opacity: 0.68 })));
        mesh = g;
        hitRadius = 1.85;
      } else if (kind === 'valdris_blade') {
        // Sovereign Valdris: Gilded Crimson Greatsword Crescent Wave!
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.56), new THREE.MeshBasicMaterial({ color: 0xfacc15 })));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.30, 0.34), new THREE.MeshBasicMaterial({ color: 0xf43f5e })));
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        g.add(core);
        mesh = g;
        hitRadius = 2.0;
      } else if (kind === 'mimic_coin') {
        // Mimic Monster: Cursed Spinning Fang-Gold Coin Bolt!
        const g = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        disc.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 14), new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
        g.add(disc, rim);
        mesh = g;
        hitRadius = 1.25;
      } else {
        // Godzilla Atomic Plasma Orb (Bigger & Deadlier!)
        const color = boss.phase === 3 ? 0xfacc15 : (boss.enraged ? 0xf43f5e : 0x38bdf8);
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.38, 12, 12),
          new THREE.MeshBasicMaterial({ color })
        );
        hitRadius = 2.25;
      }

      mesh.position.set(x, y, z);
      scene.add(mesh);

      enemyProjectiles.push({
        kind,
        mesh,
        x,
        y,
        z,
        vx: dirX * speed,
        vz: dirZ * speed,
        radius: hitRadius,
        life: kind === 'witch_fireball' ? 4.4 : 3.4,
        elementId: extra.elementId || null,
        trailAccum: 0
      });
    }

    function getDragonCollisionDamage() {
      const b = getEquipmentBonuses();
      const flat = b.collisionDmgFlat || 0;
      const pct = b.collisionDmgBonusPct || 0;
      return Math.max(1, Math.round((DRAGON_BASE_COLLISION_DMG + flat) * (1 + pct)));
    }

    function triggerCollisionShockwave(centerX, centerZ, baseColDmg, excludeEnemy = null, excludeBoss = false) {
      const b = getEquipmentBonuses();
      if (!(b.collisionShockwavePct > 0)) return;
      const radius = b.collisionShockwaveRadius || 7.5;
      const waveDmg = Math.max(1, Math.round(baseColDmg * b.collisionShockwavePct));
      const y = getTerrainHeight(centerX, centerZ) + 0.45;
      createShockwaveRing(centerX, y, centerZ, 0x38bdf8, radius);
      createParticleBurst(centerX, y + 0.8, centerZ, 0x7dd3fc, 16, 1.35);
      spawnFloatingPopup(new THREE.Vector3(centerX, y + 2.4, centerZ), `💥 SHOCKWAVE ${waveDmg}!`, '#7dd3fc');

      for (let k = enemiesList.length - 1; k >= 0; k--) {
        const ae = enemiesList[k];
        if (ae === excludeEnemy) continue;
        const dx = ae.x - centerX;
        const dz = ae.z - centerZ;
        const d = Math.hypot(dx, dz);
        if (d < radius) {
          damageEnemy(ae, k, waveDmg, (dx / (d || 1)) * 1.35, (dz / (d || 1)) * 1.35, { fromPlayer: true, isDot: true });
        }
      }
      for (const fb of getActiveFinalBossTargets()) {
        if (excludeBoss === true && fb.key === 'godzilla') continue;
        if (excludeBoss === fb.key) continue;
        if (Math.hypot(fb.x - centerX, fb.z - centerZ) < radius + fb.hitR) {
          applyDamageToFinalBoss(fb.key, Math.round(waveDmg * 0.75), { isDot: true, label: '💥 WAVE', color: '#7dd3fc', fxColor: 0x38bdf8 });
        }
      }
    }

    // Vanguard Knight Armor Skill: Iron Aegis Ward blocks a big % of the next hit & unleashes a retaliatory Armor Pulse!
    function tryTriggerIronAegis(rawAmount) {
      const b = getEquipmentBonuses();
      if (b.aegisBlockCd > 0 && player.aegisTimer <= 0) {
        player.aegisTimer = b.aegisBlockCd;
        const blockPct = b.aegisBlockPct || 0.50;
        const reduced = Math.max(1, Math.round(rawAmount * (1 - blockPct)));
        sound.playArmorClink();
        const py = player.y + (gameState.isDragon ? 2.5 : 1.0);
        createShockwaveRing(player.x, player.y + 0.4, player.z, 0x38bdf8, 8.2);
        createParticleBurst(player.x, py, player.z, 0xbae6fd, 16, 1.25);
        spawnFloatingPopup(
          new THREE.Vector3(player.x, py + 1.8, player.z),
          `🛡️ IRON AEGIS (-${Math.round(blockPct * 100)}%)!`,
          '#7dd3fc'
        );

        // Vanguard Knight Unique: Bastion Resolve Stacks + Absorb Shield + AoE Stun Pulse!
        player.knightResolveStacks = Math.min(15, (player.knightResolveStacks || 0) + 1);
        if (b.aegisShieldAmt > 0 && gameState.isDragon) {
          player.terraShieldAmount = Math.min(260, (player.terraShieldAmount || 0) + b.aegisShieldAmt);
          player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 6.5);
        }
        const aegisRadius = (typeof runBuildState !== 'undefined' && runBuildState.blessingUnlocked) ? 13.0 : 11.0;
        const pulseDmg = gameState.isDragon
          ? Math.round(getDragonCollisionDamage() * 1.45)
          : Math.max(2, Math.round(getWormDamage() * 1.95));
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          const dx = ae.x - player.x;
          const dz = ae.z - player.z;
          const d = Math.hypot(dx, dz);
          if (d < aegisRadius) {
            if (b.aegisStunSec > 0) ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, b.aegisStunSec);
            damageEnemy(ae, k, pulseDmg, (dx / (d || 1)) * 2.0, (dz / (d || 1)) * 2.0, { fromPlayer: true, isDot: true, stunSec: b.aegisStunSec || 0 });
          }
        }

        // VANGUARD KNIGHT SURPRISE: Counter-Strike Golden Shield Lance hits nearest Boss/Enemy + shaves Ult CDs!
        const isAscKnight = typeof runBuildState !== 'undefined' && runBuildState.blessingUnlocked;
        const lanceMult = isAscKnight ? 5.8 : 4.2;
        const lanceDmg = Math.max(4, Math.round((gameState.isDragon ? getDragonBaseAttackDamage() : getWormDamage()) * lanceMult));
        if (gameState.isDragon) {
          player.dragonBreathCd = Math.max(0, player.dragonBreathCd - 1.5);
          player.dragonRoarCd = Math.max(0, player.dragonRoarCd - 1.5);
          const activeFB = getActiveFinalBossTargets();
          if (activeFB.length > 0) {
            activeFB.sort((a, b2) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b2.x - player.x, b2.z - player.z));
            const tb = activeFB[0];
            spawnChainLightningArc(player.x, player.y + 3.2, player.z, tb.x, tb.hitY, tb.z, 0x38bdf8);
            spawnChainLightningArc(player.x, player.y + 3.5, player.z, tb.x, tb.hitY, tb.z, 0xfde047);
            applyDamageToFinalBoss(tb.key, lanceDmg, { fromPlayer: true, isUltimate: true, label: '🛡️ AEGIS LANCE', color: '#7dd3fc', fxColor: 0x38bdf8 });
          }
        } else if (enemiesList.length > 0) {
          let bestEn = null, bestIdx = -1, bestD = 30;
          for (let j = 0; j < enemiesList.length; j++) {
            const d = Math.hypot(enemiesList[j].x - player.x, enemiesList[j].z - player.z);
            if (d < bestD) { bestD = d; bestEn = enemiesList[j]; bestIdx = j; }
          }
          if (bestEn && bestIdx >= 0) {
            spawnChainLightningArc(player.x, player.y + 1.2, player.z, bestEn.x, getTerrainHeight(bestEn.x, bestEn.z) + 1.3, bestEn.z, 0x38bdf8);
            damageEnemy(bestEn, bestIdx, lanceDmg, 0, 0, { fromPlayer: true, isCrit: true });
          }
        }
        return { amount: reduced, triggered: true };
      }
      return { amount: rawAmount, triggered: false };
    }

    function healDragonHp(rawAmount, opts = {}) {
      if (!gameState.isDragon || gameState.gameOver || gameState.victory) return 0;
      const wounded = !opts.ignoreGrievous && player.grievousTimer > 0;
      const extMode = typeof isExtremeMode === 'function' && isExtremeMode();
      const woundMult = opts.restEfficiency ? (extMode ? 0.68 : 0.78) : (extMode ? 0.35 : 0.50);
      const effective = wounded ? (rawAmount * woundMult) : rawAmount;
      const before = player.dragonHp;
      player.dragonHp = Math.min(player.dragonMaxHp, player.dragonHp + effective);
      updateBossHUD();
      return Math.max(0, player.dragonHp - before);
    }

    function hurtDragonByBoss(dmg, knockX, knockZ, reasonText, opts = {}) {
      if (gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (player.seraphimInvulnTimer > 0) {
        sound.playArmorClink();
        createParticleBurst(player.x, player.y + 3.4, player.z, 0xfef08a, 10, 1.1);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.4, player.z), '☀️ SERAPHIM IMMUNE!', '#fef08a');
        return;
      }
      if (!opts.ignoreInvuln && player.invulnTimer > 0) return;
      const bBossDef = getEquipmentBonuses();
      const totalBossRed = Math.min(BOSS_DMG_RED_CAP, (bBossDef.dmgReduction || 0) + (bBossDef.bossDmgRed || 0));

      const isExtHit = typeof isExtremeMode === 'function' && isExtremeMode();
      // Anti-Reckless Exposed Stacking: Normal 3 stacks (+60%, 4.0s) | Extreme 4 stacks (+80%, 5.0s)!
      let exposedMult = 1.0;
      const maxExpStacks = isExtHit ? 4 : 3;
      if (player.exposedTimer > 0) {
        player.exposedStacks = Math.min(maxExpStacks, (player.exposedStacks || 0) + 1);
        exposedMult = 1 + player.exposedStacks * 0.20;
      } else {
        player.exposedStacks = 0;
      }
      player.exposedTimer = isExtHit ? 5.0 : 4.0;

      // Grievous Wound: Normal -50% heal (4.5s) | Extreme -65% heal (6.0s)!
      player.grievousTimer = Math.max(player.grievousTimer || 0, isExtHit ? 6.0 : 4.5);

      const modeDiffB = (typeof getModeDifficultyMultipliers === 'function') ? getModeDifficultyMultipliers() : { bossDmgMult: 1.25 };
      const bossMult = ((typeof BOSS_DAMAGE_BUFF_MULT !== 'undefined') ? BOSS_DAMAGE_BUFF_MULT : 1.0) * modeDiffB.bossDmgMult;

      // Co-op Worm vs Boss: if a teammate awakened a Dragon while you are still a Worm, Boss hits deal lethal Coin Damage!
      if (!gameState.isDragon) {
        const flatBossCoins = Math.max(5, Math.round(dmg * 0.28 * modeDiffB.bossDmgMult * exposedMult));
        const pctBossCoins = Math.min(0.10, 0.025 + dmg * 0.0005);
        const coinCalc = calculateCoinDamage(flatBossCoins, pctBossCoins);
        let coinLoss = Math.max(3, Math.round(coinCalc.total * (1 - totalBossRed * 0.5)));
        coinLoss = tryTriggerIronAegis(coinLoss).amount;
        recordClassProgress('damage_taken', coinLoss);
        if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
          window.CoopMultiplayer.recordMyStat('damageTaken', coinLoss);
        }
        player.invulnTimer = 0.65 + (bBossDef.invulnBonus || 0) * 0.55;
        player.vx += knockX * 16;
        player.vz += knockZ * 16;
        triggerScreenShake(0.80, true);
        sound.playPlayerHurt();
        createParticleBurst(player.x, player.y + 1.4, player.z, 0xf43f5e, 14, 1.2);
        const expTagW = player.exposedStacks > 0 ? ` ⚠️+${player.exposedStacks * 20}%` : '';
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.4, player.z), `-${coinLoss} 🪙 BOSS HIT!${expTagW}`, '#fb7185');
        modifyCoins(-coinLoss);
        return;
      }

      let finalDmg = Math.max(1, Math.round(dmg * bossMult * (1 - totalBossRed) * exposedMult));
      if (player.restChannelTimer > 0 && bBossDef.restDamageRed > 0) {
        finalDmg = Math.max(1, Math.round(finalDmg * (1 - bBossDef.restDamageRed)));
      }
      finalDmg = tryTriggerIronAegis(finalDmg).amount;
      if (bBossDef.knightResolvePerStack > 0) {
        player.knightResolveStacks = Math.min(15, (player.knightResolveStacks || 0) + 1);
      }
      if (player.terraShieldTimer > 0 && player.terraShieldAmount > 0) {
        const absorbed = Math.min(player.terraShieldAmount, finalDmg);
        player.terraShieldAmount -= absorbed;
        finalDmg -= absorbed;
        if (typeof sound.playShieldAbsorb === 'function') sound.playShieldAbsorb();
        createParticleBurst(player.x, player.y + 3.0, player.z, 0xf59e0b, 10, 1.0);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.4, player.z), `🪨 BLOCKED ${Math.round(absorbed)}!`, '#fbbf24');
        if (player.terraShieldAmount <= 0) player.terraShieldTimer = 0;
      }
      recordClassProgress('damage_taken', finalDmg);
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
        window.CoopMultiplayer.recordMyStat('damageTaken', finalDmg);
      }
      player.dragonHp = Math.max(0, player.dragonHp - finalDmg);
      player.invulnTimer = BOSS_HIT_INVULN_BASE + (bBossDef.invulnBonus || 0) * 0.55;
      player.vx += knockX * 18;
      player.vz += knockZ * 18;
      triggerScreenShake(0.75, true);
      sound.playPlayerHurt();
      updateBossHUD();
      createParticleBurst(player.x, player.y + 2.5, player.z, 0xf43f5e, 14, 1.2);
      const expTag = player.exposedStacks > 0 ? ` ⚠️+${player.exposedStacks * 20}%` : '';
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 4.8, player.z), `-${finalDmg} HP!${expTag}`, '#fb7185');

      if (player.dragonHp <= 0) {
        triggerGameOver(reasonText || 'Final Boss defeated your Dragon! Dodge attacks & clear Boss Mechanics to survive!', '🦖💥');
      }
    }

    function getEnemyDragonHpDamage(enemyType, isProjectile = false, sourceEnemy = null) {
      let baseHp = 5;
      if (enemyType === 'crimson') baseHp = isProjectile ? 12 : 9;
      else if (enemyType === 'salamander') baseHp = 11;
      else if (enemyType === 'spirit_earth') baseHp = isProjectile ? 11 : 8;
      else if (enemyType === 'spirit_water') baseHp = isProjectile ? 10 : 7;
      else if (enemyType === 'spirit_wind') baseHp = isProjectile ? 6 : 7;
      else if (enemyType === 'spirit_fire' || enemyType === 'spirit_lightning') baseHp = 8;
      else if (enemyType === 'mirror') baseHp = 7;
      else if (getEnemyTier(enemyType) === 'strong') baseHp = 9;
      else baseHp = 5;

      let mult = 1.0;
      if (boss.active && boss.phase === 3) mult *= 1.35; // Phase 3 Apocalyptic Enemy Frenzy (+35% Dragon HP DMG!)
      if (sourceEnemy) {
        if (sourceEnemy.isOverleveled) mult *= 1.25;
        if (sourceEnemy.eliteId === 'enraged' && sourceEnemy.hp <= sourceEnemy.maxHp * 0.5) mult *= 1.20;
      }
      const b = getEquipmentBonuses();
      let tierRed = 0;
      if (enemyType !== 'mirror') {
        const tier = getEnemyTier(enemyType);
        if (tier === 'basic' && b.basicDmgRed > 0) tierRed = b.basicDmgRed;
        else if (tier === 'strong' && b.strongDmgRed > 0) tierRed = b.strongDmgRed;
      }
      const modeDiffE = (typeof getModeDifficultyMultipliers === 'function') ? getModeDifficultyMultipliers() : { enemyDmgMult: 1.25 };
      const totalRed = Math.min(0.48, (b.dmgReduction || 0) + tierRed);
      return Math.max(3, Math.round(baseHp * 1.22 * mult * modeDiffE.enemyDmgMult * (1 - totalRed)));
    }

    function hurtDragonByEnemy(enemyType, isProjectile, sourceEnemy, knockX, knockZ, opts = {}) {
      if (gameState.gameOver || gameState.victory) return { coinLoss: 0, hpLoss: 0 };
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return { coinLoss: 0, hpLoss: 0 };
      if (player.seraphimInvulnTimer > 0) {
        sound.playArmorClink();
        createParticleBurst(player.x, player.y + 3.2, player.z, 0xfef08a, 8, 1.0);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.2, player.z), '☀️ IMMUNE!', '#fef08a');
        return { coinLoss: 0, hpLoss: 0 };
      }
      const b = getEquipmentBonuses();
      const dmgInfo = enemyType === 'mirror'
        ? calculateCoinDamage(4, 0.02)
        : getEnemyCoinDamage(enemyType, isProjectile, sourceEnemy);
      let tierRed = 0;
      if (enemyType !== 'mirror') {
        const tier = getEnemyTier(enemyType);
        if (tier === 'basic' && b.basicDmgRed > 0) tierRed = b.basicDmgRed;
        else if (tier === 'strong' && b.strongDmgRed > 0) tierRed = b.strongDmgRed;
      }
      let coinLoss = tierRed > 0 ? Math.max(1, Math.round(dmgInfo.total * (1 - tierRed))) : dmgInfo.total;
      let hpLoss = getEnemyDragonHpDamage(enemyType, isProjectile, sourceEnemy);
      if (player.restChannelTimer > 0 && b.restDamageRed > 0) {
        hpLoss = Math.max(1, Math.round(hpLoss * (1 - b.restDamageRed)));
      }
      const aegisRes = tryTriggerIronAegis(hpLoss);
      if (aegisRes.triggered) {
        const blk = getEquipmentBonuses().aegisBlockPct || 0.50;
        hpLoss = aegisRes.amount;
        coinLoss = Math.max(1, Math.round(coinLoss * (1 - blk)));
      }
      if (player.terraShieldTimer > 0 && player.terraShieldAmount > 0 && hpLoss > 0) {
        const absorbed = Math.min(player.terraShieldAmount, hpLoss);
        player.terraShieldAmount -= absorbed;
        hpLoss -= absorbed;
        if (typeof sound.playShieldAbsorb === 'function') sound.playShieldAbsorb();
        createParticleBurst(player.x, player.y + 3.0, player.z, 0xf59e0b, 8, 0.9);
        if (player.terraShieldAmount <= 0) player.terraShieldTimer = 0;
      }
      recordClassProgress('damage_taken', coinLoss + hpLoss);
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
        window.CoopMultiplayer.recordMyStat('damageTaken', coinLoss + hpLoss);
      }

      player.grievousTimer = Math.max(player.grievousTimer || 0, 2.0);
      if (opts.invulnSec !== undefined) {
        player.invulnTimer = Math.min(opts.invulnSec, 0.56 + b.invulnBonus * 0.45);
      } else {
        player.invulnTimer = 0.48 + b.invulnBonus * 0.45;
      }
      const knock = opts.knockForce || 10;
      player.vx += knockX * knock;
      player.vz += knockZ * knock;

      player.dragonHp = Math.max(0, player.dragonHp - hpLoss);
      updateBossHUD();
      modifyCoins(-coinLoss);
      if (gameState.gameOver) return { coinLoss, hpLoss };

      triggerScreenShake(opts.shake || 0.65, true);
      sound.playPlayerHurt();
      createParticleBurst(player.x, player.y + 2.8, player.z, opts.fxColor || 0xf43f5e, 12, 1.1);
      const tag = opts.label ? ` ${opts.label}` : '';
      spawnFloatingPopup(
        new THREE.Vector3(player.x, player.y + 4.8, player.z),
        `-${coinLoss} 🪙 & -${hpLoss} HP${tag}`,
        opts.popupColor || '#fb7185'
      );

      if (player.dragonHp <= 0) {
        triggerGameOver(opts.deathReason || 'Overwhelmed by the enemy horde during the Godzilla battle!', '💀🐉');
      }
      return { coinLoss, hpLoss };
    }

    // Unified Final Boss Tankiness & Anti-Melt Suite (Titan Scales, Witch Ward, Tri-Boss Link & Adaptive Carapace)
    function applyFinalBossMitigations(bossRef, bossKey, dmgIn, opts = {}) {
      let dmg = dmgIn;
      const bypassArmor = Boolean(opts.ignoreHexShield);

      // 1. Inherent Boss Damage Resistance (Titan Scales 34% on Godzilla/Ghidorah; 25%/35%/45% Arcane Ward on Witch!)
      if (!bypassArmor) {
        let baseResist = (typeof BOSS_DRAGON_DMG_RESIST !== 'undefined') ? BOSS_DRAGON_DMG_RESIST : 0.34;
        if (bossKey === 'witch') {
          baseResist = bossRef.phase >= 3 ? 0.45 : (bossRef.phase === 2 ? 0.35 : 0.25);
        }
        const pierce = Math.min(0.40, opts.hexPiercePct || 0);
        dmg *= (1 - baseResist * (1 - pierce));
      }

      // 2. Tri-Boss Sovereign Resonance: Multiple active Final Bosses link their power (-18% for 2, -30% for 3!)
      const liveBosses = (witchBoss.active ? 1 : 0) + (boss.active ? 1 : 0) + (ghidorahBoss.active ? 1 : 0);
      if (!bypassArmor && liveBosses >= 2) {
        dmg *= (liveBosses >= 3 ? 0.70 : 0.82);
      }

      // 3. Adaptive Carapace: Normal 6 hits (-35%, 4.5s) | Extreme 5 hits (-40%, 5.0s)!
      const isExtBoss = typeof isExtremeMode === 'function' && isExtremeMode();
      if (opts.fromPlayer && !opts.isDot && !opts.isUltimate && !bypassArmor) {
        if ((bossRef.adaptiveArmorTimer || 0) <= 0) {
          bossRef.rapidHitWindow = isExtBoss ? 2.8 : 2.4;
          bossRef.rapidHitCount = (bossRef.rapidHitCount || 0) + 1;
          if (bossRef.rapidHitCount >= (isExtBoss ? 5 : 6)) {
            bossRef.rapidHitCount = 0;
            bossRef.adaptiveArmorTimer = isExtBoss ? 5.0 : 4.5;
            if (typeof sound.playArmorClink === 'function') sound.playArmorClink();
            createShockwaveRing(bossRef.x, getTerrainHeight(bossRef.x, bossRef.z) + 1.2, bossRef.z, 0x94a3b8, 15);
            spawnFloatingPopup(
              new THREE.Vector3(bossRef.x, (bossRef.y || 0) + 9.5, bossRef.z),
              isExtBoss ? '🔰 APEX CARAPACE (-40% DMG)!' : '🔰 ADAPTIVE CARAPACE (-35% DMG)!',
              '#cbd5e1'
            );
          }
        }
      }
      const adaptiveActive = !bypassArmor && (bossRef.adaptiveArmorTimer || 0) > 0;
      if (adaptiveActive) {
        // Ultimates partially pierce Adaptive Carapace (-18% / -22% vs -35% / -40%)
        dmg *= opts.isUltimate ? (isExtBoss ? 0.78 : 0.82) : (isExtBoss ? 0.60 : 0.65);
      }

      // 4. Hardened Anti-Burst Caps so Boss Battles stay intense even with full Set Bonuses & Ascended Classes!
      const capPct = opts.isUltimate ? 0.060 : (opts.isDot ? 0.015 : 0.028);
      dmg = Math.min(dmg, bossRef.maxHp * capPct);
      return { dmg: Math.max(1, dmg), adaptiveActive };
    }

    function applyDamageToGodzilla(rawDmg, opts = {}) {
      if (!boss.active || gameState.gameOver || gameState.victory) return 0;
      let dmg = rawDmg;
      if (!opts._fromNetwork) {
        const bBoss = getEquipmentBonuses();
        dmg *= (1 + (bBoss.bossBonusDmg || 0) + (bBoss.strongAndBossBonusDmg || 0));
        if (boss.poisonTimer > 0 && bBoss.vsPoisonedBonus > 0) {
          dmg *= (1 + bBoss.vsPoisonedBonus);
        }
        if (opts.fromPlayer && !opts.isDot && bBoss.doubleHitChance > 0 && Math.random() < bBoss.doubleHitChance) {
          dmg *= (1 + (bBoss.doubleHitMult || 0.60));
        }
      }
      // Witch Blood Hex Totem 75% Boss Shield OR Post-Shatter +35% Vulnerability (Light Holy DMG pierces 50%!)
      const hexShielded = !opts.ignoreHexShield && typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0;
      if (hexShielded) dmg *= (0.25 + 0.75 * Math.min(1, opts.hexPiercePct || 0));
      else if (typeof bossMechanics !== 'undefined' && bossMechanics.hexExposedTimer > 0) dmg *= 1.35;
      // Exposed +35% Bonus Damage while Godzilla is Stunned & Paralyzed!
      if (boss.state === 'stunned') {
        dmg *= 1.35;
      }
      // Chip Godzilla's Interrupt Bar if charging Atomic Extinction!
      if (boss.state === 'ult_charge' && opts.fromPlayer) {
        boss.ultInterruptHp = Math.max(0, boss.ultInterruptHp - dmg);
        if (boss.ultInterruptHp <= 0) {
          interruptGodzillaUltimate('💥 BURST INTERRUPT!');
        }
      }
      const mit = applyFinalBossMitigations(boss, 'godzilla', dmg, opts);
      dmg = mit.dmg;
      const totalDealt = dmg;

      let shieldHit = false;
      if (boss.shield > 0) {
        const abs = Math.min(boss.shield, dmg);
        boss.shield -= abs;
        dmg -= abs;
        shieldHit = true;
        if (boss.shield <= 0) {
          if (typeof sound.playBossShieldBreak === 'function') sound.playBossShieldBreak();
          showToast('💥 GODZILLA ATOMIC SHIELD SHATTERED!!', 'success');
          createShockwaveRing(boss.x, boss.y + 2, boss.z, 0x22d3ee, 20);
        }
      }
      boss.hp -= dmg;
      if (!opts.isDot) {
        boss.hitFlash = 0.09;
        sound.playHitEnemy();
      }
      const px = opts.hitX !== undefined ? opts.hitX : boss.x;
      const py = opts.hitY !== undefined ? opts.hitY : (boss.y + 5.5);
      const pz = opts.hitZ !== undefined ? opts.hitZ : boss.z;
      createParticleBurst(px, py, pz, shieldHit ? 0x22d3ee : (opts.fxColor || 0xf97316), opts.isDot ? 5 : 10, 1.15);
      spawnFloatingPopup(
        new THREE.Vector3(px + (Math.random() - 0.5) * 2.2, py + 2.2, pz),
        shieldHit && dmg <= 0
          ? '💠 SHIELD HIT'
          : `${hexShielded ? '🔮 HEXED ' : ''}${opts.label ? opts.label + ' ' : ''}-${Math.round(dmg)}`,
        shieldHit && dmg <= 0 ? '#67e8f9' : (hexShielded ? '#e879f9' : (opts.color || '#fb923c'))
      );
      updateBossHUD();
      if (boss.hp <= 0) {
        boss.hp = 0;
        boss.active = false;
        boss.defeated = true;
        boss.group.visible = false;
        boss.beamMesh.visible = false;
        if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
        if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
        if (boss.leapVisualMesh) { removeAndDispose(boss.leapVisualMesh); boss.leapVisualMesh = null; }
        if (typeof clearSanctuaryDome === 'function') clearSanctuaryDome();
        document.getElementById('boss-ult-wrap').classList.add('hidden');
        if (typeof sound.playBossDefeat === 'function') sound.playBossDefeat();
        sound.playDragonRoar();
        cameraState.shake = 1.4;
        createParticleBurst(boss.x, boss.y + 7, boss.z, 0x38bdf8, 42, 2.4);
        createShockwaveRing(boss.x, boss.y + 1, boss.z, 0x38bdf8, 22);
        if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(worldEventState.activeEvent);
        showToast('🦖 FINAL BOSS GODZILLA DEFEATED!!', 'success');
        updateBossHUD();
        checkAllFinalBossesDefeated();
      }
      return totalDealt;
    }

    function getActiveFinalBossTargets() {
      const list = [];
      if (witchBoss.active) {
        list.push({ key: 'witch', ref: witchBoss, x: witchBoss.x, y: witchBoss.y, z: witchBoss.z, hitR: 4.4, hitY: witchBoss.y + 4.6, label: '🧙‍♀️' });
      }
      if (boss.active) {
        list.push({ key: 'godzilla', ref: boss, x: boss.x, y: boss.y, z: boss.z, hitR: 6.0, hitY: boss.y + 5.8, label: '🦖' });
      }
      if (ghidorahBoss.active) {
        list.push({ key: 'ghidorah', ref: ghidorahBoss, x: ghidorahBoss.x, y: ghidorahBoss.y, z: ghidorahBoss.z, hitR: 6.8, hitY: ghidorahBoss.y + 7.2, label: '🐲' });
      }
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.getActiveTargets === 'function') {
        const sTargets = window.SecretBossSystem.getActiveTargets();
        for (const st of sTargets) list.push(st);
      }
      return list;
    }

    function getMaxFinalBossPhase() {
      const sPhase = (typeof window !== 'undefined' && window.SecretBossSystem && window.SecretBossSystem.isValdrisFightActive())
        ? (window.SecretBossSystem.valdris.phase || 1)
        : 0;
      return Math.max(
        boss.active ? boss.phase : 0,
        witchBoss.active ? witchBoss.phase : 0,
        ghidorahBoss.active ? ghidorahBoss.phase : 0,
        sPhase
      );
    }

    function checkAllFinalBossesDefeated() {
      if (gameState.victory || gameState.gameOver) return;
      // Guarantee all 3 final bosses are faced even if Witch is burst down rapidly!
      if (witchBoss.defeated) {
        if (!boss.awakened) awakenGodzilla();
        if (!ghidorahBoss.awakened) awakenGhidorahBoss();
      }
      if (witchBoss.defeated && boss.defeated && ghidorahBoss.defeated && !witchBoss.active && !boss.active && !ghidorahBoss.active) {
        if (typeof clearBossMechanics === 'function') clearBossMechanics();
        const isCoopNow = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched);
        if (!isCoopNow && !gameState.secretDuelDeclined && !gameState.secretBossDefeated && window.SecretBossSystem && typeof window.SecretBossSystem.offerSecretDuel === 'function') {
          window.SecretBossSystem.offerSecretDuel();
          return;
        }
        triggerVictory();
      }
    }

    function applyDamageToWitch(rawDmg, opts = {}) {
      if (!witchBoss.active || gameState.gameOver || gameState.victory) return 0;
      let dmg = rawDmg;
      if (!opts._fromNetwork) {
        const bBoss = getEquipmentBonuses();
        dmg *= (1 + (bBoss.bossBonusDmg || 0) + (bBoss.strongAndBossBonusDmg || 0));
        if (witchBoss.poisonTimer > 0 && bBoss.vsPoisonedBonus > 0) dmg *= (1 + bBoss.vsPoisonedBonus);
        if (opts.fromPlayer && !opts.isDot && bBoss.doubleHitChance > 0 && Math.random() < bBoss.doubleHitChance) {
          dmg *= (1 + (bBoss.doubleHitMult || 0.60));
        }
      }
      const hexShielded = !opts.ignoreHexShield && typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0;
      if (hexShielded) dmg *= (0.25 + 0.75 * Math.min(1, opts.hexPiercePct || 0));
      else if (typeof bossMechanics !== 'undefined' && bossMechanics.hexExposedTimer > 0) dmg *= 1.35;
      if (witchBoss.stunnedTimer > 0) dmg *= 1.25;

      const mitW = applyFinalBossMitigations(witchBoss, 'witch', dmg, opts);
      dmg = mitW.dmg;

      witchBoss.hp -= dmg;
      if (!opts.isDot) {
        witchBoss.hitFlash = 0.09;
        sound.playHitEnemy();
      }
      const px = opts.hitX !== undefined ? opts.hitX : witchBoss.x;
      const py = opts.hitY !== undefined ? opts.hitY : (witchBoss.y + 4.8);
      const pz = opts.hitZ !== undefined ? opts.hitZ : witchBoss.z;
      createParticleBurst(px, py, pz, opts.fxColor || 0xf472b6, opts.isDot ? 4 : 9, 1.1);
      spawnFloatingPopup(
        new THREE.Vector3(px + (Math.random() - 0.5) * 1.8, py + 2.0, pz),
        `${hexShielded ? '🔮 HEXED ' : ''}${opts.label ? opts.label + ' ' : ''}-${Math.round(dmg)}`,
        hexShielded ? '#e879f9' : (opts.color || '#f472b6')
      );
      updateBossHUD();
      if (witchBoss.hp <= 0) {
        witchBoss.hp = 0;
        witchBoss.active = false;
        witchBoss.defeated = true;
        witchBoss.group.visible = false;
        if (typeof sound.playBossDefeat === 'function') sound.playBossDefeat();
        sound.playAscension();
        cameraState.shake = 1.25;
        createParticleBurst(witchBoss.x, witchBoss.y + 5, witchBoss.z, 0xf472b6, 40, 2.2);
        createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.8, witchBoss.z, 0xf43f5e, 18);
        if (typeof clearWitchHexTotems === 'function') clearWitchHexTotems();
        showToast('🧙‍♀️ FINAL BOSS CRIMSON WITCH DEFEATED!! Map Ward Lifted!', 'success');
        if (typeof updateEnemyLabel === 'function') {
          enemiesList.forEach((en) => updateEnemyLabel(en));
        }
        updateBossHUD();
        checkAllFinalBossesDefeated();
      }
      return dmg;
    }

    function applyDamageToGhidorah(rawDmg, opts = {}) {
      if (!ghidorahBoss.active || gameState.gameOver || gameState.victory) return 0;
      let dmg = rawDmg;
      if (!opts._fromNetwork) {
        const bBoss = getEquipmentBonuses();
        dmg *= (1 + (bBoss.bossBonusDmg || 0) + (bBoss.strongAndBossBonusDmg || 0));
        if (ghidorahBoss.poisonTimer > 0 && bBoss.vsPoisonedBonus > 0) dmg *= (1 + bBoss.vsPoisonedBonus);
        if (opts.fromPlayer && !opts.isDot && bBoss.doubleHitChance > 0 && Math.random() < bBoss.doubleHitChance) {
          dmg *= (1 + (bBoss.doubleHitMult || 0.60));
        }
      }
      const hexShielded = !opts.ignoreHexShield && typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0;
      if (hexShielded) dmg *= (0.25 + 0.75 * Math.min(1, opts.hexPiercePct || 0));
      else if (typeof bossMechanics !== 'undefined' && bossMechanics.hexExposedTimer > 0) dmg *= 1.35;

      const mitGh = applyFinalBossMitigations(ghidorahBoss, 'ghidorah', dmg, opts);
      dmg = mitGh.dmg;
      const totalDealtGh = dmg;

      let shieldHit = false;
      if (ghidorahBoss.shield > 0) {
        const abs = Math.min(ghidorahBoss.shield, dmg);
        ghidorahBoss.shield -= abs;
        dmg -= abs;
        shieldHit = true;
        if (ghidorahBoss.shield <= 0) {
          if (typeof sound.playBossShieldBreak === 'function') sound.playBossShieldBreak();
          showToast('💥 KING GHIDORAH STORM AEGIS SHATTERED!!', 'success');
          createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.5, ghidorahBoss.z, 0xfde047, 24);
        }
      }

      ghidorahBoss.hp -= dmg;
      if (!opts.isDot) {
        ghidorahBoss.hitFlash = 0.09;
        sound.playHitEnemy();
      }
      const px = opts.hitX !== undefined ? opts.hitX : ghidorahBoss.x;
      const py = opts.hitY !== undefined ? opts.hitY : (ghidorahBoss.y + 7.2);
      const pz = opts.hitZ !== undefined ? opts.hitZ : ghidorahBoss.z;
      createParticleBurst(px, py, pz, shieldHit ? 0xfde047 : (opts.fxColor || 0xfacc15), opts.isDot ? 5 : 10, 1.2);
      spawnFloatingPopup(
        new THREE.Vector3(px + (Math.random() - 0.5) * 2.4, py + 2.4, pz),
        shieldHit && dmg <= 0
          ? '⚡ AEGIS HIT'
          : `${hexShielded ? '🔮 HEXED ' : ''}${opts.label ? opts.label + ' ' : ''}-${Math.round(dmg)}`,
        shieldHit && dmg <= 0 ? '#fde047' : (hexShielded ? '#e879f9' : (opts.color || '#fde047'))
      );
      updateBossHUD();
      if (ghidorahBoss.hp <= 0) {
        ghidorahBoss.hp = 0;
        ghidorahBoss.active = false;
        ghidorahBoss.defeated = true;
        ghidorahBoss.group.visible = false;
        ghidorahBoss.beams.forEach((b) => { b.visible = false; });
        if (typeof clearStormConduit === 'function') clearStormConduit();
        if (typeof sound.playBossDefeat === 'function') sound.playBossDefeat();
        sound.playGhidorahRoar();
        cameraState.shake = 1.6;
        createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 8, ghidorahBoss.z, 0xfacc15, 48, 2.6);
        createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 0.8, ghidorahBoss.z, 0xfde047, 26);
        showToast('🐲 FINAL BOSS KING GHIDORAH SLAIN!!', 'success');
        updateBossHUD();
        checkAllFinalBossesDefeated();
      }
      return totalDealtGh;
    }

    function applyDamageToFinalBoss(bossKey, rawDmg, opts = {}) {
      if ((bossKey === 'altar' || bossKey === 'valdris') && typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.applyDamage === 'function') {
        return window.SecretBossSystem.applyDamage(bossKey, rawDmg, opts);
      }
      const coopEl = resolveCoopAttackElement(opts);
      const bKey = bossKey || 'godzilla';
      const bRef = bKey === 'witch' ? witchBoss : (bKey === 'ghidorah' ? ghidorahBoss : boss);
      if (!opts._fromNetwork && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        const bClient = getEquipmentBonuses();
        let clientScaled = (Number(rawDmg) || 1) * (1 + (bClient.bossBonusDmg || 0) + (bClient.strongAndBossBonusDmg || 0));
        if (bRef && bRef.poisonTimer > 0 && bClient.vsPoisonedBonus > 0) clientScaled *= (1 + bClient.vsPoisonedBonus);
        if (opts.fromPlayer && !opts.isDot && bClient.doubleHitChance > 0 && Math.random() < bClient.doubleHitChance) {
          clientScaled *= (1 + (bClient.doubleHitMult || 0.60));
        }
        const sentDmg = Math.max(1, Math.round(clientScaled));
        if (bRef && bRef.active && !opts.isDot) {
          bRef.hitFlash = 0.09;
          if (typeof sound !== 'undefined' && typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
          const px = opts.hitX !== undefined ? opts.hitX : bRef.x;
          const py = opts.hitY !== undefined ? opts.hitY : ((bRef.y || 0) + 5.5);
          const pz = opts.hitZ !== undefined ? opts.hitZ : bRef.z;
          if (typeof createParticleBurst === 'function') createParticleBurst(px, py, pz, opts.fxColor || 0xf97316, 8, 1.1);
          if (typeof spawnFloatingPopup === 'function') {
            spawnFloatingPopup(new THREE.Vector3(px, py + 2.0, pz), `${opts.label ? opts.label + ' ' : ''}-${sentDmg}`, opts.color || '#fde047');
          }
        }
        window.CoopMultiplayer.sendToHost({
          type: 'coop_dmg_boss',
          bossKey: bKey,
          rawDmg: sentDmg,
          isUltimate: Boolean(opts.isUltimate),
          isDot: Boolean(opts.isDot),
          ignoreHexShield: Boolean(opts.ignoreHexShield),
          hexPiercePct: Number(opts.hexPiercePct) || 0,
          label: opts.label ? String(opts.label).slice(0, 24) : '',
          elementId: coopEl
        });
        return sentDmg;
      }
      const dealt = bKey === 'witch'
        ? applyDamageToWitch(rawDmg, opts)
        : (bKey === 'ghidorah' ? applyDamageToGhidorah(rawDmg, opts) : applyDamageToGodzilla(rawDmg, opts));
      if (dealt > 0 && coopEl && opts.fromPlayer && !opts.isDot && !opts._isReaction && bRef && bRef.active && bRef.hp > 0 && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched && !window.CoopMultiplayer.matchEnded && typeof window.CoopMultiplayer.registerCoopElementalHit === 'function') {
        window.CoopMultiplayer.registerCoopElementalHit('boss', bKey, bRef.x, bRef.z, opts._coopCreditPeerId || window.CoopMultiplayer.myId, coopEl, dealt, bRef);
      }
      return dealt;
    }

    function getDragonBaseAttackDamage() {
      const b = getEquipmentBonuses();
      const rageMult = (b.lowCoinBerserkBonus > 0 && (player.dragonHp < player.dragonMaxHp * 0.60 || gameState.coins < 30))
        ? (1 + b.lowCoinBerserkBonus) : 1.0;
      const surgeMult = (player.counterSurgeTimer > 0) ? 1.40 : 1.0;
      const overchargeMult = (player.lightningTimer > 0) ? 1.30 : 1.0;
      return getDragonBaseRawPower() * b.dragonFireMult * b.allDmgMult * rageMult * surgeMult * overchargeMult;
    }

    function getDragonBossPhaseCdrMult() {
      const mp = getMaxFinalBossPhase();
      if (mp >= 3) return 0.62; // -38% Dragon Active Skill Cooldown in Phase 3 Chaos!
      if (mp >= 2) return 0.80; // -20% Dragon Active Skill Cooldown in Phase 2!
      return 1.0;
    }

    function getEffectiveDragonBreathCd() {
      const b = getEquipmentBonuses();
      const phaseMult = getDragonBossPhaseCdrMult();
      const raw = (DRAGON_BREATH_BASE_CD - (b.dragonSkillCdReduce || 0)) * (1 - Math.min(0.45, b.dragonSkillCdPct || 0)) * phaseMult;
      const minCd = (getMaxFinalBossPhase() >= 3) ? 2.5 : 4.0;
      return Math.max(minCd, Number(raw.toFixed(2)));
    }

    function getEffectiveDragonRoarCd() {
      const b = getEquipmentBonuses();
      const phaseMult = getDragonBossPhaseCdrMult();
      const raw = (DRAGON_ROAR_BASE_CD - (b.dragonSkillCdReduce || 0)) * (1 - Math.min(0.45, b.dragonSkillCdPct || 0)) * phaseMult;
      const minCd = (getMaxFinalBossPhase() >= 3) ? 2.0 : 3.0;
      return Math.max(minCd, Number(raw.toFixed(2)));
    }

    function interruptGodzillaUltimate(sourceLabel = '⚡ INTERRUPTED!!', fromNetwork = false) {
      if (!boss.active) return;
      const coopInt = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;

      // Co-op Client: forward interrupt request directly to Host so Godzilla actually stuns for everyone!
      if (!fromNetwork && coopInt && !coopInt.isHost) {
        if (boss.state !== 'ult_charge') return;
        coopInt.sendToHost({ type: 'coop_boss_interrupt', sourceLabel: String(sourceLabel || '⚡ SQUAD INTERRUPT!').slice(0, 40) });
        sound.playLightning();
        createShockwaveRing(boss.x, boss.y + 1.0, boss.z, 0xfde047, 22);
        return;
      }

      if (!fromNetwork && boss.state !== 'ult_charge') return;
      boss.state = 'stunned';
      boss.stateTimer = 3.0;
      boss.ultInterruptHp = 0;
      boss.ultCooldown = boss.phase === 3 ? 10.5 : (boss.phase === 2 ? 15.0 : 18.5);
      if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
      if (boss.stunVisualGroup) boss.stunVisualGroup.visible = true;
      if (typeof clearSanctuaryDome === 'function') clearSanctuaryDome();
      player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 4.5);

      sound.playLightning();
      sound.playStun();
      cameraState.shake = 1.15;
      createShockwaveRing(boss.x, boss.y + 1.0, boss.z, 0xfde047, 26);
      createParticleBurst(boss.x, boss.y + 10, boss.z, 0xfde047, 36, 2.2);
      createParticleBurst(boss.x, boss.y + 10, boss.z, 0x38bdf8, 28, 2.0);
      spawnFloatingPopup(new THREE.Vector3(boss.x, boss.y + 15.5, boss.z), `${sourceLabel} 3.0s STUN + PARALYZE!`, '#fde047');
      showToast('⚡ GODZILLA ULTIMATE INTERRUPTED!! STUNNED & PARALYZED FOR 3s (+35% DMG)!', 'success', true);

      // Host spawns 3 Healing Big Coins & broadcasts the stun immediately to all Clients!
      if (!fromNetwork) {
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2 + Math.random() * 0.5;
          spawnCoin(true, {
            x: THREE.MathUtils.clamp(boss.x + Math.cos(ang) * 14, -(WORLD_HALF - 6), WORLD_HALF - 6),
            z: THREE.MathUtils.clamp(boss.z + Math.sin(ang) * 14, -(WORLD_HALF - 6), WORLD_HALF - 6)
          });
        }
        if (coopInt && coopInt.isHost) {
          coopInt.broadcast({ type: 'coop_boss_interrupted', sourceLabel: String(sourceLabel || '⚡ INTERRUPTED!!') });
          if (typeof coopInt.broadcastWorldSnapshot === 'function') coopInt.broadcastWorldSnapshot();
        }
      }
      updateBossHUD();
    }

    // [Q] DRAGON ULTIMATE #1: SOLARIS CATACLYSM BREATH (500% Fan Burst + 50%/0.5s Burning Fire Trail!)
    function castDragonCataclysmBreath() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || !gameState.isDragon || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      if (player.paralyzeTimer > 0) return;
      if (player.dragonBreathCd > 0) {
        sound.playFail();
        return;
      }

      const b = getEquipmentBonuses();
      let cd = getEffectiveDragonBreathCd();
      // Fortune Gambler Dragon Passive: Chance for 50% Jackpot Cooldown Reset!
      if (b.gamblerUltResetChance > 0 && Math.random() < b.gamblerUltResetChance) {
        cd *= 0.5;
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.6, player.z), '🎰 JACKPOT CD -50%!', '#f0abfc');
      }
      player.dragonBreathCd = cd;

      const rangeScale = 1 + (b.dragonUltRangePct || 0);
      const fanRange = 30.0 * rangeScale;
      const halfAngle = 0.62; // Wide ~71-degree fan cone!
      const dirYaw = player.yaw;
      const baseDmg = getDragonBaseAttackDamage() * (1 + (b.dragonUltDmgPct || 0));
      const burstDmg = Math.round(baseDmg * 5.0);  // 500% Dragon Damage initial fan burst!
      const tickDmg = Math.round(baseDmg * 0.50);  // 50% Dragon Damage every 0.5s in trail!
      const trailDuration = 4.5 + (b.dragonBreathTrailBonus || 0);

      // Trigger Dragon Body Recoil, Mouth Charge Orb & 3D Sweeping Volumetric Flame Stream Animation!
      player.breathAnimTimer = player.breathAnimMax;
      player.breathAnimYaw = dirYaw;
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.onPlayerCastSkill === 'function') window.SecretBossSystem.onPlayerCastSkill('Q');
      if (typeof sound.playDragonCharge === 'function') sound.playDragonCharge();
      sound.playDragonRoar();
      sound.playFireBreath();
      cameraState.shake = Math.max(cameraState.shake, 1.05);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.4, player.z), '🔥 SOLARIS CATACLYSM!!', '#fb923c');

      // 3D Animated Volumetric Sweeping Fire-Jet Rig emerging directly from the Dragon's Mouth!
      const sweepRig = new THREE.Group();
      const jetCoreGeo = new THREE.ConeGeometry(3.1, fanRange * 0.96, 16, 1, true);
      jetCoreGeo.rotateX(-Math.PI / 2);
      jetCoreGeo.translate(0, 0, fanRange * 0.48);
      const jetCore = new THREE.Mesh(
        jetCoreGeo,
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      sweepRig.add(jetCore);

      const jetOuterGeo = new THREE.ConeGeometry(5.2, fanRange * 1.02, 18, 1, true);
      jetOuterGeo.rotateX(-Math.PI / 2);
      jetOuterGeo.translate(0, 0, fanRange * 0.51);
      const jetOuter = new THREE.Mesh(
        jetOuterGeo,
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
      );
      sweepRig.add(jetOuter);

      // 3 Fiery Vortex Rings spiralling down the Dragon Breath stream!
      const vortexRings = [];
      for (let vr = 0; vr < 3; vr++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.5 + vr * 1.35, 0.28, 8, 22),
          new THREE.MeshBasicMaterial({ color: vr % 2 === 0 ? 0xfacc15 : 0xf43f5e, transparent: true, opacity: 0.82 })
        );
        ring.position.z = 5 + vr * (fanRange * 0.28);
        sweepRig.add(ring);
        vortexRings.push(ring);
      }
      sweepRig.position.set(player.x + Math.sin(dirYaw) * 4.6, player.y + 4.4, player.z + Math.cos(dirYaw) * 4.6);
      sweepRig.rotation.y = dirYaw - halfAngle;
      scene.add(sweepRig);

      skillVfxList.push({
        kind: 'breath_sweep',
        mesh: sweepRig,
        vortexRings,
        baseYaw: dirYaw,
        halfAngle,
        fanRange,
        age: 0,
        duration: 0.85
      });

      // Spawn Spectacular 3D Fan-Shaped Scorched Fire Trail Mesh
      const fanGeo = new THREE.CircleGeometry(fanRange, 28, -halfAngle, halfAngle * 2);
      fanGeo.rotateX(-Math.PI / 2);
      const fanGroup = new THREE.Group();
      const groundGlow = new THREE.Mesh(
        fanGeo,
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.44, side: THREE.DoubleSide })
      );
      fanGroup.add(groundGlow);
      const innerFan = new THREE.Mesh(
        new THREE.CircleGeometry(fanRange * 0.72, 24, -halfAngle * 0.88, halfAngle * 1.76).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
      );
      innerFan.position.y = 0.08;
      fanGroup.add(innerFan);

      const ox = player.x + Math.sin(dirYaw) * 2.4;
      const oz = player.z + Math.cos(dirYaw) * 2.4;
      const oy = getTerrainHeight(ox, oz) + 0.32;
      fanGroup.position.set(ox, oy, oz);
      // CircleGeometry angle 0 starts at +X; rotate Y so angle 0 points along (sin(dirYaw), cos(dirYaw))
      fanGroup.rotation.y = dirYaw - Math.PI / 2;
      scene.add(fanGroup);

      // Flame burst particles sweeping across the fan cone
      for (let k = 0; k < 18; k++) {
        const a = dirYaw + (Math.random() - 0.5) * halfAngle * 2;
        const r = 4 + Math.random() * (fanRange - 4);
        const fx = ox + Math.sin(a) * r;
        const fz = oz + Math.cos(a) * r;
        createParticleBurst(fx, getTerrainHeight(fx, fz) + 1.8, fz, k % 2 === 0 ? 0xf97316 : 0xfde047, 3, 1.45);
      }

      const isInsideFan = (tx, tz, extraPad = 0) => {
        const dx = tx - ox;
        const dz = tz - oz;
        const d = Math.hypot(dx, dz);
        if (d > fanRange + extraPad) return false;
        if (d < 3.5 + extraPad) return true;
        const ang = Math.atan2(dx, dz);
        let diff = ang - dirYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return Math.abs(diff) <= halfAngle + (extraPad > 0 ? 0.18 : 0);
      };

      // Hit all active Final Bosses in the fan cone with 500% Solaris Cataclysm (+ Godzilla Interrupt!)
      for (const fb of getActiveFinalBossTargets()) {
        if (isInsideFan(fb.x, fb.z, fb.hitR)) {
          if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
            interruptGodzillaUltimate('🔥 CATACLYSM INTERRUPT!');
          }
          applyDamageToFinalBoss(fb.key, burstDmg, {
            fromPlayer: true,
            isUltimate: true,
            label: '🔥 CATACLYSM',
            color: '#fde047',
            fxColor: 0xf97316
          });
        }
      }

      // Damage Witch Blood Hex Totems caught in the fan cone!
      if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
        for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
          const tm = bossMechanics.hexTotems[t];
          if (isInsideFan(tm.x, tm.z, 3.2)) damageHexTotem(tm, t, burstDmg * 0.55);
        }
      }

      // Hit all enemies in the fan cone!
      for (let j = enemiesList.length - 1; j >= 0; j--) {
        const e = enemiesList[j];
        if (isInsideFan(e.x, e.z, 1.8)) {
          const dx = e.x - ox;
          const dz = e.z - oz;
          const d = Math.hypot(dx, dz) || 1;
          damageEnemy(e, j, burstDmg, (dx / d) * 1.8, (dz / d) * 1.8, {
            fromPlayer: true,
            isDragonAttack: true
          });
        }
      }

      fireTrailsList.push({
        mesh: fanGroup,
        ox,
        oz,
        dirYaw,
        fanRange,
        halfAngle,
        tickDmg,
        life: trailDuration,
        maxLife: trailDuration,
        tickAccum: 0
      });
      updateDragonSkillButtonsUI();
    }

    // [E] DRAGON ULTIMATE #2: SOVEREIGN ROAR (200% AoE + 3.5s Minion Stun; Normal Godzilla Immune; Counter-Roar Interrupts Boss Ult!)
    function castDragonSovereignRoar() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || !gameState.isDragon || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      if (player.paralyzeTimer > 0) return;
      if (player.dragonRoarCd > 0) {
        sound.playFail();
        return;
      }

      const b = getEquipmentBonuses();
      let cd = getEffectiveDragonRoarCd();
      if (b.gamblerUltResetChance > 0 && Math.random() < b.gamblerUltResetChance) {
        cd *= 0.5;
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.6, player.z), '🎰 JACKPOT CD -50%!', '#f0abfc');
      }
      player.dragonRoarCd = cd;

      const rangeScale = 1 + (b.dragonUltRangePct || 0);
      const roarRadius = 21.0 * rangeScale;
      const baseDmg = getDragonBaseAttackDamage() * (1 + (b.dragonUltDmgPct || 0));
      const roarDmg = Math.round(baseDmg * 2.0); // 200% Dragon Damage!

      // Trigger Dragon Sky-Rear Roar Body Animation + 3D Expanding Sonic Dome & Wind Shards!
      player.roarAnimTimer = player.roarAnimMax;
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.onPlayerCastSkill === 'function') window.SecretBossSystem.onPlayerCastSkill('E');
      sound.playDragonRoar();
      cameraState.shake = Math.max(cameraState.shake, 1.05);
      createShockwaveRing(player.x, player.y + 0.6, player.z, 0x34d399, roarRadius);
      createShockwaveRing(player.x, player.y + 1.4, player.z, 0xfde047, roarRadius * 0.82);
      createParticleBurst(player.x, player.y + 3.6, player.z, 0x34d399, 32, 2.2);
      createParticleBurst(player.x, player.y + 3.6, player.z, 0xfde047, 20, 1.9);
      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), '🗣️ SOVEREIGN ROAR!!', '#34d399');

      // 3D Expanding Sonic Dome + Triple Rippling Emerald-Gold Soundwave Toruses + 12 Wind-Slash Shards!
      const roarRig = new THREE.Group();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.42, wireframe: true })
      );
      dome.name = 'roarDome';
      roarRig.add(dome);

      const sonicRings = [];
      for (let r = 0; r < 3; r++) {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.0, 0.14, 8, 32),
          new THREE.MeshBasicMaterial({ color: r === 1 ? 0xfde047 : 0x34d399, transparent: true, opacity: 0.88 })
        );
        torus.rotation.x = Math.PI / 2;
        torus.position.y = 0.6 + r * 1.1;
        roarRig.add(torus);
        sonicRings.push(torus);
      }

      const shards = [];
      for (let s = 0; s < 12; s++) {
        const ang = (s / 12) * Math.PI * 2;
        const shard = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 2.4, 4),
          new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xa7f3d0 : 0xfef08a, transparent: true, opacity: 0.9 })
        );
        shard.rotation.z = -Math.PI / 2;
        shard.rotation.y = -ang;
        roarRig.add(shard);
        shards.push({ mesh: shard, ang });
      }

      roarRig.position.set(player.x, player.y + 1.2, player.z);
      scene.add(roarRig);
      skillVfxList.push({
        kind: 'roar_blast',
        mesh: roarRig,
        dome,
        sonicRings,
        shards,
        maxRadius: roarRadius,
        age: 0,
        duration: 0.80
      });

      if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
        for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
          const tm = bossMechanics.hexTotems[t];
          if (Math.hypot(tm.x - player.x, tm.z - player.z) <= roarRadius + 2.5) damageHexTotem(tm, t, roarDmg * 0.75);
        }
      }

      let stunnedCount = 0;
      for (let j = enemiesList.length - 1; j >= 0; j--) {
        const e = enemiesList[j];
        const dx = e.x - player.x;
        const dz = e.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d <= roarRadius) {
          e.stunnedTimer = Math.max(e.stunnedTimer || 0, 3.5);
          stunnedCount++;
          spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.6, e.z), '💫 STUNNED 3.5s!', '#fde047');
          damageEnemy(e, j, roarDmg, (dx / (d || 1)) * 2.0, (dz / (d || 1)) * 2.0, {
            fromPlayer: true,
            isDragonAttack: true,
            stunSec: 3.5
          });
        }
      }

      // Godzilla Boss is NOT affected by normal Sovereign Roar — EXCEPT Counter-Roar Interrupt during Godzilla's Ultimate Charge!
      if (boss.active) {
        const bDist = Math.hypot(boss.x - player.x, boss.z - player.z);
        if (boss.state === 'ult_charge' && bDist <= Math.max(46.0, roarRadius + 12.0)) {
          interruptGodzillaUltimate('🗣️ COUNTER-ROAR INTERRUPT!');
        } else if (bDist <= roarRadius + 5.0) {
          spawnFloatingPopup(new THREE.Vector3(boss.x, boss.y + 13.5, boss.z), '🦖 BOSS IMMUNE TO ROAR!', '#94a3b8');
        }
      }

      if (stunnedCount > 0) {
        showToast(`🗣️ Sovereign Roar stunned ${stunnedCount} enemies for 3.5s!`, 'success');
      }
      updateDragonSkillButtonsUI();
    }

    function getEffectiveDragonElementCd(elementKey) {
      const baseCd = DRAGON_ELEMENT_BASE_CDS[elementKey] || 17.0;
      const b = getEquipmentBonuses();
      const phaseMult = getDragonBossPhaseCdrMult();
      const raw = (baseCd - (b.dragonSkillCdReduce || 0)) * (1 - Math.min(0.45, b.dragonSkillCdPct || 0)) * phaseMult;
      const minCd = (getMaxFinalBossPhase() >= 3) ? 3.5 : 5.0;
      return Math.max(minCd, Number(raw.toFixed(2)));
    }

    // =========================================================================
    // [R] ANIME ULTIMATE CUTSCENE + TRUE SAKUGA IMPACT FRAME ENGINE (ALL 8 ELEMENTS!)
    // =========================================================================
    const ULT_CUTSCENE_THEMES = {
      fire: {
        icon: '☄️', title: 'METEOR CATACLYSM', subtitle: 'SOLARIS FIRE DRAGON ULTIMATE',
        c1: '#7c2d12', c2: '#ea580c', c3: '#fef08a', accent: '#fb923c', invertCol: '#ffedd5',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltFire) sound.playUltFire(); }
      },
      water: {
        icon: '🌊', title: 'ABYSSAL TSUNAMI', subtitle: 'TIDAL LEVIATHAN ULTIMATE',
        c1: '#0c4a6e', c2: '#0284c7', c3: '#bae6fd', accent: '#38bdf8', invertCol: '#e0f2fe',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltWater) sound.playUltWater(); }
      },
      earth: {
        icon: '🌋', title: 'TECTONIC EARTHQUAKE', subtitle: 'TITAN MONOLITH ULTIMATE',
        c1: '#451a03', c2: '#d97706', c3: '#fde68a', accent: '#fbbf24', invertCol: '#fef3c7',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltEarth) sound.playUltEarth(); }
      },
      wind: {
        icon: '🌪️', title: 'TEMPEST TORNADO', subtitle: 'GALE SOVEREIGN ULTIMATE',
        c1: '#064e3b', c2: '#059669', c3: '#a7f3d0', accent: '#34d399', invertCol: '#d1fae5',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltWind) sound.playUltWind(); }
      },
      lightning: {
        icon: '🌩️', title: 'SKYBREAKER THUNDERSTORM', subtitle: 'STORMCALLER EMPEROR ULTIMATE',
        c1: '#1e1b4b', c2: '#6366f1', c3: '#fef08a', accent: '#facc15', invertCol: '#fef9c3',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltLightning) sound.playUltLightning(); }
      },
      darkness: {
        icon: '🕳️', title: 'SINGULARITY CATACLYSM', subtitle: 'ABYSSAL SHADOW DRAGON ULTIMATE',
        c1: '#09090b', c2: '#7e22ce', c3: '#f43f5e', accent: '#c084fc', invertCol: '#f5d0fe',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltDarkness) sound.playUltDarkness(); }
      },
      light: {
        icon: '☀️', title: 'SERAPHIM JUDGMENT', subtitle: 'CELESTIAL LIGHT DRAGON ULTIMATE',
        c1: '#78350f', c2: '#eab308', c3: '#ffffff', accent: '#fef08a', invertCol: '#ffffff',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltLight) sound.playUltLight(); }
      },
      galaxy: {
        icon: '🌌', title: 'SUPERNOVA BIG BANG', subtitle: 'TRANSCENDENT GALAXY DRAGON ULTIMATE',
        c1: '#09091e', c2: '#a21caf', c3: '#67e8f9', accent: '#fde047', invertCol: '#e0f2fe',
        playSfx: () => { if (typeof sound !== 'undefined' && sound.playUltGalaxy) sound.playUltGalaxy(); }
      }
    };

    let _ultCutsceneRaf = null;
    let _ultCutsceneState = null;

    function stopElementUltCutscene() {
      if (_ultCutsceneRaf) {
        cancelAnimationFrame(_ultCutsceneRaf);
        _ultCutsceneRaf = null;
      }
      _ultCutsceneState = null;
      const overlay = document.getElementById('ult-cutscene-overlay');
      if (overlay) overlay.classList.add('hidden');
      const flashEl = document.getElementById('ult-impact-flash');
      if (flashEl) flashEl.classList.add('hidden');
    }

    function triggerMiniImpactFlash(colorHex = '#67e8f9') {
      const flashEl = document.getElementById('ult-impact-flash');
      if (!flashEl) return;
      if (typeof sound !== 'undefined' && sound.playUltImpactFrame) sound.playUltImpactFrame();
      flashEl.style.background = `radial-gradient(circle, #ffffff 0%, ${colorHex} 52%, #000000 100%)`;
      flashEl.classList.remove('hidden', 'animate-ult-impact-flash');
      void flashEl.offsetWidth;
      flashEl.classList.add('animate-ult-impact-flash');
      clearTimeout(flashEl._t);
      flashEl._t = setTimeout(() => flashEl.classList.add('hidden'), 260);
    }

    function triggerElementUltCutscene(elementKey, orb) {
      const th = ULT_CUTSCENE_THEMES[elementKey] || ULT_CUTSCENE_THEMES.fire;
      if (th.playSfx) th.playSfx();

      // Short cast grace + punchy cinematic camera zoom!
      player.invulnTimer = Math.max(player.invulnTimer || 0, 1.05);
      cameraState.ultZoomTimer = 0.85;

      const overlay = document.getElementById('ult-cutscene-overlay');
      const canvas = document.getElementById('ult-cutscene-canvas');
      const titleEl = document.getElementById('ult-cutscene-title');
      const subEl = document.getElementById('ult-cutscene-sub');
      const iconEl = document.getElementById('ult-cutscene-icon');
      const stripEl = document.getElementById('ult-cutscene-strip');
      if (!overlay || !canvas) return;

      if (_ultCutsceneRaf) cancelAnimationFrame(_ultCutsceneRaf);

      if (titleEl) {
        titleEl.textContent = `${th.title}!!`;
        titleEl.style.color = th.c3;
        titleEl.style.textShadow = `0 0 28px ${th.accent}, 0 4px 0 #020617`;
      }
      if (subEl) {
        subEl.textContent = th.subtitle;
        subEl.style.color = th.accent;
      }
      if (iconEl) iconEl.textContent = th.icon;
      if (stripEl) {
        stripEl.style.background = `linear-gradient(90deg, transparent 0%, ${th.c1}ee 15%, ${th.c2}f2 50%, ${th.c1}ee 85%, transparent 100%)`;
        stripEl.style.borderColor = th.c3;
        stripEl.style.boxShadow = `0 0 42px ${th.accent}`;
      }

      overlay.classList.remove('hidden');
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(240, window.innerHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pre-generate crisp deterministic rays & shatter lines for zero GC jank
      const rays = [];
      for (let r = 0; r < 42; r++) {
        rays.push({
          ang: (r / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.08,
          w: 2 + Math.random() * 11,
          len: 0.45 + Math.random() * 0.65,
          spd: 0.7 + Math.random() * 1.4
        });
      }

      const startMs = performance.now();
      const totalMs = elementKey === 'galaxy' ? 980 : 820;
      let impactSfxPlayed = false;

      _ultCutsceneState = { startMs, totalMs, elementKey };

      const drawFrame = (nowMs) => {
        if (!gameState.started || gameState.gameOver || gameState.victory) {
          stopElementUltCutscene();
          return;
        }
        const elapsed = nowMs - startMs;
        const t = Math.min(1, elapsed / totalMs);
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.hypot(cx, cy);

        // PHASE 1 (0.00 -> 0.19): ANIME SPEEDLINES & ELEMENTAL CHARGE SLASH
        if (t < 0.19) {
          const p = t / 0.19;
          ctx.fillStyle = `rgba(2, 6, 23, ${0.42 * p})`;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-0.18);
          for (let i = 0; i < 28; i++) {
            const yy = ((i / 28) - 0.5) * h * 1.3;
            const xx = (((i * 97 + elapsed * 3.8) % (w * 1.6)) - w * 0.8);
            ctx.fillStyle = i % 3 === 0 ? th.c3 : th.accent;
            ctx.globalAlpha = 0.55 * p;
            ctx.fillRect(xx, yy, 140 + (i % 5) * 45, 2 + (i % 4) * 2.2);
          }
          ctx.restore();
          ctx.globalAlpha = 1;

          ctx.beginPath();
          ctx.arc(cx, cy, maxR * (1.0 - p * 0.78), 0, Math.PI * 2);
          ctx.strokeStyle = th.c3;
          ctx.lineWidth = 5 + p * 8;
          ctx.stroke();

          if (stripEl) {
            stripEl.style.opacity = String(Math.min(1, p * 1.4));
            stripEl.style.transform = `skewX(-8deg) scaleY(${0.15 + p * 0.85})`;
          }
        }
        // PHASE 2 (0.19 -> 0.39): TRUE ANIME SAKUGA IMPACT FRAME!! (High-Contrast Black/White Ink Shatter!)
        else if (t < 0.39) {
          if (!impactSfxPlayed) {
            impactSfxPlayed = true;
            if (typeof sound !== 'undefined' && sound.playUltImpactFrame) sound.playUltImpactFrame();
          }
          const ip = (t - 0.19) / 0.20;
          const invertStep = ip < 0.36 ? 0 : (ip < 0.70 ? 1 : 2);
          const bgCol = invertStep === 0 ? '#000000' : (invertStep === 1 ? th.invertCol : '#030712');
          const fgCol = invertStep === 0 ? '#ffffff' : (invertStep === 1 ? '#000000' : th.c3);

          ctx.fillStyle = bgCol;
          ctx.fillRect(0, 0, w, h);

          // Jagged Sakuga Radial Impact Rays + Ink Shatter!
          ctx.save();
          ctx.translate(cx, cy);
          for (const ray of rays) {
            const innerR = 48 + ip * 90;
            const outerR = maxR * (0.75 + ray.len * 0.55);
            ctx.beginPath();
            ctx.moveTo(Math.cos(ray.ang - 0.015) * innerR, Math.sin(ray.ang - 0.015) * innerR);
            ctx.lineTo(Math.cos(ray.ang) * outerR, Math.sin(ray.ang) * outerR);
            ctx.lineTo(Math.cos(ray.ang + 0.015) * innerR, Math.sin(ray.ang + 0.015) * innerR);
            ctx.closePath();
            ctx.fillStyle = fgCol;
            ctx.fill();
          }

          // Element-Specific Sakuga Silhouette Core!
          ctx.strokeStyle = invertStep === 1 ? '#000000' : th.accent;
          ctx.lineWidth = 10;
          if (elementKey === 'galaxy') {
            for (let arm = 0; arm < 4; arm++) {
              ctx.beginPath();
              for (let s = 0; s < 26; s++) {
                const a = arm * (Math.PI / 2) + s * 0.24 + ip * 3.5;
                const rr = s * 14;
                if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
              }
              ctx.stroke();
            }
          } else if (elementKey === 'lightning') {
            for (let b = 0; b < 6; b++) {
              const ba = (b / 6) * Math.PI * 2 + 0.2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              for (let s = 1; s <= 5; s++) {
                const jitter = (s % 2 === 0 ? 1 : -1) * 32;
                ctx.lineTo(Math.cos(ba) * s * 85 - Math.sin(ba) * jitter, Math.sin(ba) * s * 85 + Math.cos(ba) * jitter);
              }
              ctx.stroke();
            }
          } else if (elementKey === 'darkness') {
            ctx.beginPath();
            ctx.arc(0, 0, 125 + ip * 55, 0, Math.PI * 2);
            ctx.fillStyle = '#000000';
            ctx.fill();
            ctx.lineWidth = 14;
            ctx.strokeStyle = invertStep === 1 ? '#000000' : '#f43f5e';
            ctx.stroke();
          } else if (elementKey === 'fire') {
            for (let m = 0; m < 5; m++) {
              const ma = (m / 5) * Math.PI * 2 + ip * 1.2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(ma) * 40, Math.sin(ma) * 40);
              ctx.lineTo(Math.cos(ma) * (170 + ip * 140), Math.sin(ma) * (170 + ip * 140));
              ctx.stroke();
            }
          } else if (elementKey === 'light') {
            for (let st = 0; st < 8; st++) {
              const sa = (st / 8) * Math.PI * 2;
              const rr = st % 2 === 0 ? (220 + ip * 90) : (120 + ip * 45);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(sa) * rr, Math.sin(sa) * rr);
              ctx.stroke();
            }
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, 110 + ip * 120, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();

          if (stripEl) {
            stripEl.style.opacity = '1';
            stripEl.style.transform = `skewX(-8deg) scale(${1.06 + ip * 0.05}) translate(${(Math.random() - 0.5) * 10}px, ${(Math.random() - 0.5) * 8}px)`;
          }
        }
        // PHASE 3 (0.39 -> 1.00): RADIANT SHOCKWAVE RELEASE DISSOLVE INTO 3D ARENA!
        else {
          const rp = (t - 0.39) / 0.61;
          const fade = Math.max(0, 1 - rp);

          const grad = ctx.createRadialGradient(cx, cy, maxR * rp * 0.25, cx, cy, maxR * (0.55 + rp * 0.7));
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.55, `${th.accent}${Math.floor(fade * 95).toString(16).padStart(2, '0')}`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.globalAlpha = fade * 0.9;
          ctx.beginPath();
          ctx.arc(cx, cy, maxR * (0.18 + rp * 1.15), 0, Math.PI * 2);
          ctx.strokeStyle = th.c3;
          ctx.lineWidth = Math.max(2, 18 * fade);
          ctx.stroke();
          ctx.restore();

          if (stripEl) {
            stripEl.style.opacity = String(Math.max(0, 1 - rp * 1.35));
            stripEl.style.transform = `skewX(-8deg) scale(${1.02 + rp * 0.14})`;
          }
        }

        if (t < 1) {
          _ultCutsceneRaf = requestAnimationFrame(drawFrame);
        } else {
          overlay.classList.add('hidden');
          _ultCutsceneRaf = null;
          _ultCutsceneState = null;
        }
      };

      _ultCutsceneRaf = requestAnimationFrame(drawFrame);
    }

    // [R] DRAGON-ONLY ELEMENTAL ACTIVE SKILLS (Requires Dragon Form + Equipped Elemental Orb!)
    function castDragonElementSkill() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || !gameState.isDragon || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      const orb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      if (!orb) return;
      if (player.paralyzeTimer > 0) return;
      if (player.dragonElementCd > 0) {
        sound.playFail();
        return;
      }

      const b = getEquipmentBonuses();
      const orbLv = (elementalOrbState.owned[orb.id] && elementalOrbState.owned[orb.id].level) || 1;
      const lvScale = 1 + (orbLv - 1) * 0.16;

      let cd = getEffectiveDragonElementCd(orb.element);
      if (b.gamblerUltResetChance > 0 && Math.random() < b.gamblerUltResetChance) {
        cd *= 0.5;
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 6.0, player.z), '🎰 JACKPOT CD -50%!', '#f0abfc');
      }
      player.dragonElementCd = cd;
      player.elementAnimTimer = player.elementAnimMax;

      const rangeScale = 1 + (b.dragonUltRangePct || 0);
      const baseDmg = getDragonBaseAttackDamage() * (1 + (b.dragonUltDmgPct || 0)) * lvScale;
      const dirYaw = player.yaw;

      // Launch the signature Anime Cut-In + True Sakuga Impact Frame + Unique Elemental SFX!
      triggerElementUltCutscene(orb.element, orb);
      if (typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.onPlayerCastSkill === 'function') window.SecretBossSystem.onPlayerCastSkill('R');

      if (orb.element === 'fire') {
        // 🔥 FIRE DRAGON [R]: METEOR CATACLYSM (8 Giant Flaming Meteors + Craters + 0.5s Burn!)
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 0.95);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), '☄️ METEOR CATACLYSM!!', '#fb923c');
        createShockwaveRing(player.x, player.y + 0.6, player.z, 0xf97316, 16);

        elementSkillsList.push({
          kind: 'meteor_rain',
          meteorsLeft: 8,
          spawnAccum: 0,
          activeMeteors: [],
          impactDmg: Math.round(baseDmg * 2.65),
          burnTickDmg: Math.round(baseDmg * 0.45),
          impactRadius: 9.8 * rangeScale,
          centerX: player.x + Math.sin(dirYaw) * 14,
          centerZ: player.z + Math.cos(dirYaw) * 14
        });
      } else if (orb.element === 'water') {
        // 💧 WATER DRAGON [R]: ABYSSAL TSUNAMI (Towering 22m Curling Tidal Wave + Sweeps Foes + Clears Projectiles + Heals Dragon!)
        sound.playWaterWave();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 0.90);

        // Abyssal Tsunami cleanses Poison, Burn, Slow & Grievous Wound BEFORE healing!
        player.poisonTimer = 0;
        player.burnTimer = 0;
        player.slowTimer = 0;
        player.grievousTimer = 0;
        const rawHeal = Math.round(24 + player.dragonMaxHp * 0.11);
        const healed = healDragonHp(rawHeal, { ignoreGrievous: true });
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), `🌊 TSUNAMI CLEANSE! (+${Math.round(healed)} HP)`, '#38bdf8');

        const waveWidth = 22.0 * rangeScale;
        const waveGroup = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.65,
          transparent: true, opacity: 0.82, roughness: 0.15
        });
        const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.92 });

        const wall = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.8, waveWidth * 1.15, 16, 1, false, 0, Math.PI), bodyMat);
        wall.rotation.z = Math.PI / 2;
        wall.position.set(0, 4.8, 0);
        waveGroup.add(wall);

        const crest = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.0, waveWidth * 1.18, 14), foamMat);
        crest.rotation.z = Math.PI / 2;
        crest.position.set(0, 8.9, 2.0);
        waveGroup.add(crest);

        for (let f = -3; f <= 3; f++) {
          const spray = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 8), foamMat);
          spray.position.set(f * (waveWidth * 0.13), 1.4, 2.6);
          waveGroup.add(spray);
        }

        const sx = Math.sin(dirYaw);
        const sz = Math.cos(dirYaw);
        const ox = player.x + sx * 4.5;
        const oz = player.z + sz * 4.5;
        waveGroup.position.set(ox, getTerrainHeight(ox, oz), oz);
        waveGroup.rotation.y = dirYaw;
        scene.add(waveGroup);

        elementSkillsList.push({
          kind: 'tsunami',
          mesh: waveGroup,
          x: ox,
          z: oz,
          dirX: sx,
          dirZ: sz,
          speed: 28.0,
          width: waveWidth,
          dmg: Math.round(baseDmg * 3.85),
          hitSet: new Set(),
          age: 0,
          duration: 1.55
        });
      } else if (orb.element === 'earth') {
        // 🪨 EARTH DRAGON [R]: TECTONIC EARTHQUAKE (Triple Seismic Quake + 16 Jagged Pillars + 3s Stun + Terra Shield!)
        sound.playEarthquake();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 1.45);

        const shieldVal = Math.round(45 + player.dragonMaxHp * 0.14);
        player.terraShieldAmount = Math.max(player.terraShieldAmount, shieldVal);
        player.terraShieldTimer = 7.0;
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), `🌋 TECTONIC EARTHQUAKE! (+${shieldVal} SHIELD)`, '#fbbf24');

        const pillarsGroup = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85, flatShading: true });
        const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8, roughness: 0.25 });
        const pillars = [];
        for (let p = 0; p < 24; p++) {
          const ringIdx = p < 8 ? 0 : (p < 16 ? 1 : 2);
          const ang = ((p % 8) / 8) * Math.PI * 2 + ringIdx * 0.35;
          const distR = (ringIdx === 0 ? 9.5 : (ringIdx === 1 ? 17.5 : 25.0)) * rangeScale;
          const px = player.x + Math.cos(ang) * distR;
          const pz = player.z + Math.sin(ang) * distR;
          const py = getTerrainHeight(px, pz);
          const h = ringIdx === 0 ? 8.8 : (ringIdx === 1 ? 11.2 : 13.0);
          const spike = new THREE.Mesh(new THREE.ConeGeometry(2.05, h, 5), p % 2 === 0 ? amberMat : stoneMat);
          spike.position.set(px, py - h * 0.5, pz);
          spike.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * Math.PI, (Math.random() - 0.5) * 0.22);
          pillarsGroup.add(spike);
          pillars.push({ mesh: spike, baseY: py, targetY: py + h * 0.46, delay: ringIdx * 0.18 });
        }
        scene.add(pillarsGroup);

        elementSkillsList.push({
          kind: 'earthquake',
          mesh: pillarsGroup,
          pillars,
          cx: player.x,
          cz: player.z,
          pulseIdx: 0,
          pulseTimer: 0,
          pulseDmg: Math.round(baseDmg * 1.55),
          maxRadius: 27.0 * rangeScale,
          age: 0,
          duration: 1.85
        });
      } else if (orb.element === 'wind') {
        // 🌪️ WIND DRAGON [R]: TEMPEST TORNADO (Roaming 3D Vortex Pulls Enemies, Shreds Rapidly & Eats Enemy Projectiles!)
        sound.playTornado();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 0.85);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), '🌪️ TEMPEST TORNADO!!', '#34d399');

        const tornadoGroup = new THREE.Group();
        const rings = [];
        for (let r = 0; r < 10; r++) {
          const rad = 2.0 + r * 1.05;
          const torus = new THREE.Mesh(
            new THREE.TorusGeometry(rad, 0.36 + r * 0.04, 7, 24),
            new THREE.MeshBasicMaterial({
              color: r % 2 === 0 ? 0x34d399 : 0xecfdf5,
              transparent: true,
              opacity: 0.90 - r * 0.045
            })
          );
          torus.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.16;
          torus.position.y = 1.0 + r * 2.25;
          tornadoGroup.add(torus);
          rings.push(torus);
        }
        const funnelCore = new THREE.Mesh(
          new THREE.ConeGeometry(9.6, 23.0, 18, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
        );
        funnelCore.rotation.x = Math.PI;
        funnelCore.position.y = 11.6;
        tornadoGroup.add(funnelCore);
        const windGroundHalo = new THREE.Mesh(
          new THREE.RingGeometry(8.5, 10.6, 32),
          new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
        );
        windGroundHalo.rotation.x = -Math.PI / 2;
        windGroundHalo.position.y = 0.35;
        tornadoGroup.add(windGroundHalo);

        const sx = Math.sin(dirYaw);
        const sz = Math.cos(dirYaw);
        const ox = player.x + sx * 7.5;
        const oz = player.z + sz * 7.5;
        tornadoGroup.position.set(ox, getTerrainHeight(ox, oz), oz);
        scene.add(tornadoGroup);

        elementSkillsList.push({
          kind: 'tornado',
          mesh: tornadoGroup,
          rings,
          x: ox,
          z: oz,
          vx: sx * 13.5,
          vz: sz * 13.5,
          pullRadius: 15.5 * rangeScale,
          dmgRadius: 10.5 * rangeScale,
          tickDmg: Math.round(baseDmg * 0.95),
          tickAccum: 0,
          age: 0,
          duration: 4.6
        });
      } else if (orb.element === 'lightning') {
        // ⚡ LIGHTNING DRAGON [R]: SKYBREAKER THUNDERSTORM (Storm Cloud Strikes + Chain Arcs + 1.2s Minion Stun + Boss Ult Interrupt!)
        sound.playLightning();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 1.0);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), '🌩️ SKYBREAKER THUNDERSTORM!!', '#fde047');

        const cloudRig = new THREE.Group();
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x6366f1, emissiveIntensity: 0.95, roughness: 0.7 });
        for (let c = 0; c < 10; c++) {
          const ang = (c / 10) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(4.6 + (c % 2) * 1.6, 10, 8), cloudMat);
          puff.scale.set(1.45, 0.58, 1.35);
          puff.position.set(Math.cos(ang) * 13.5, 22.5 + (c % 2) * 1.6, Math.sin(ang) * 13.5);
          cloudRig.add(puff);
        }
        // Bright Golden-Violet Electric Storm Ring overhead + Ground Danger Zone Halo so it's IMPOSSIBLE to miss!
        const stormRing = new THREE.Mesh(
          new THREE.TorusGeometry(14.5, 0.55, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.90 })
        );
        stormRing.rotation.x = Math.PI / 2;
        stormRing.position.y = 21.5;
        cloudRig.add(stormRing);
        const stormFloorZone = new THREE.Mesh(
          new THREE.RingGeometry(18.0, 20.5, 36),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
        );
        stormFloorZone.rotation.x = -Math.PI / 2;
        stormFloorZone.position.y = 0.55;
        cloudRig.add(stormFloorZone);

        cloudRig.position.set(player.x, player.y, player.z);
        scene.add(cloudRig);
        createShockwaveRing(player.x, player.y + 0.6, player.z, 0xfacc15, 26);

        elementSkillsList.push({
          kind: 'thunderstorm',
          mesh: cloudRig,
          activePillars: [],
          strikesLeft: 12,
          strikeAccum: 0,
          strikeDmg: Math.round(baseDmg * 1.85),
          range: 34.0 * rangeScale,
          age: 0,
          duration: 4.3
        });
      } else if (orb.element === 'darkness') {
        // 🌑 DARKNESS DRAGON [R]: SINGULARITY CATACLYSM (4.5s 3D Black Hole + Gravity Pull + Void Shred + Heal + 520% Supernova Collapse!)
        sound.playVoidSingularity();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 1.35);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 6.0, player.z), '🕳️ SINGULARITY CATACLYSM!!', '#c084fc');

        // Spawn Black Hole directly on nearest Boss within 42m, or 16m ahead of Dragon!
        let bhX = THREE.MathUtils.clamp(player.x + Math.sin(dirYaw) * 16, -(WORLD_HALF - 8), WORLD_HALF - 8);
        let bhZ = THREE.MathUtils.clamp(player.z + Math.cos(dirYaw) * 16, -(WORLD_HALF - 8), WORLD_HALF - 8);
        const activeFB = getActiveFinalBossTargets();
        if (activeFB.length > 0) {
          activeFB.sort((a, b2) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b2.x - player.x, b2.z - player.z));
          if (Math.hypot(activeFB[0].x - player.x, activeFB[0].z - player.z) < 42) {
            bhX = activeFB[0].x;
            bhZ = activeFB[0].z;
          }
        }
        const bhY = getTerrainHeight(bhX, bhZ) + 4.8;

        const bhGroup = new THREE.Group();
        const eventHorizon = new THREE.Mesh(
          new THREE.SphereGeometry(4.65, 22, 18),
          new THREE.MeshBasicMaterial({ color: 0x020617 })
        );
        eventHorizon.name = 'bhCore';
        bhGroup.add(eventHorizon);

        // Blinding Crimson-Violet Photon Corona + Towering 48m Void Gravity Sky-Pillar!
        const photonShell = new THREE.Mesh(
          new THREE.SphereGeometry(5.45, 18, 16),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.56, wireframe: true })
        );
        photonShell.name = 'bhWire';
        bhGroup.add(photonShell);

        const voidPillar = new THREE.Mesh(
          new THREE.CylinderGeometry(2.2, 5.2, 48, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
        );
        voidPillar.position.y = 19.5;
        voidPillar.name = 'bhPillar';
        bhGroup.add(voidPillar);

        const accDisk1 = new THREE.Mesh(
          new THREE.TorusGeometry(8.8, 0.72, 10, 40),
          new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.94 })
        );
        accDisk1.rotation.x = Math.PI / 2 + 0.25;
        accDisk1.name = 'bhDisk1';
        bhGroup.add(accDisk1);

        const accDisk2 = new THREE.Mesh(
          new THREE.TorusGeometry(12.2, 0.45, 8, 40),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.88 })
        );
        accDisk2.rotation.x = Math.PI / 2 - 0.34;
        accDisk2.name = 'bhDisk2';
        bhGroup.add(accDisk2);

        const accDisk3 = new THREE.Mesh(
          new THREE.TorusGeometry(6.8, 0.35, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
        );
        accDisk3.rotation.y = Math.PI / 2;
        accDisk3.name = 'bhDisk3';
        bhGroup.add(accDisk3);

        const gravRing = new THREE.Mesh(
          new THREE.RingGeometry(15.2, 17.5, 40),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
        );
        gravRing.rotation.x = -Math.PI / 2;
        gravRing.position.y = -4.3;
        bhGroup.add(gravRing);

        bhGroup.position.set(bhX, bhY, bhZ);
        scene.add(bhGroup);
        createShockwaveRing(bhX, getTerrainHeight(bhX, bhZ) + 0.5, bhZ, 0x9333ea, 18);

        elementSkillsList.push({
          kind: 'singularity',
          mesh: bhGroup,
          x: bhX,
          y: bhY,
          z: bhZ,
          pullRadius: 23.0 * rangeScale,
          dmgRadius: 15.0 * rangeScale,
          supernovaRadius: 26.0 * rangeScale,
          tickDmg: Math.round(baseDmg * 1.35),
          supernovaDmg: Math.round(baseDmg * 5.20),
          decayDmg: Math.round(baseDmg * 0.45),
          tickAccum: 0,
          age: 0,
          duration: 4.5
        });
      } else if (orb.element === 'light') {
        // ✨ LIGHT DRAGON [R]: SERAPHIM JUDGMENT (3.5s Golden Immunity + Full Cleanse + 30% Max HP Heal + Projectile Erase + 6 Orbital Solar Pillars!)
        sound.playRadiantJudgment();
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 1.25);

        player.seraphimInvulnTimer = 3.5;
        player.poisonTimer = 0;
        player.burnTimer = 0;
        player.slowTimer = 0;
        player.stunTimer = 0;
        player.paralyzeTimer = 0;
        player.grievousTimer = 0;
        player.exposedTimer = 0;
        player.exposedStacks = 0;

        const healAmt = healDragonHp(Math.round(player.dragonMaxHp * 0.30), { ignoreGrievous: true });
        player.terraShieldAmount = Math.min(120, (player.terraShieldAmount || 0) + 45);
        player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 7.0);

        // Immediately vaporize ALL enemy projectiles within 42m into golden sparks!
        for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
          const ep = enemyProjectiles[epI];
          if (Math.hypot(ep.x - player.x, ep.z - player.z) < 42) {
            createParticleBurst(ep.x, ep.y, ep.z, 0xfef08a, 4, 0.9);
            removeAndDispose(ep.mesh);
            enemyProjectiles.splice(epI, 1);
          }
        }

        createShockwaveRing(player.x, player.y + 0.6, player.z, 0xfde047, 26);
        createShockwaveRing(player.x, player.y + 1.4, player.z, 0xffffff, 18);
        createParticleBurst(player.x, player.y + 4.0, player.z, 0xfef08a, 34, 2.2);
        spawnFloatingPopup(
          new THREE.Vector3(player.x, player.y + 6.2, player.z),
          `☀️ SERAPHIM JUDGMENT! (+${Math.round(healAmt)} HP • 3.5s IMMUNE)`,
          '#fef08a'
        );

        elementSkillsList.push({
          kind: 'seraphim_judgment',
          pillarsLeft: 6,
          spawnAccum: 0,
          activePillars: [],
          pillarDmg: Math.round(baseDmg * 4.80),
          pillarRadius: 11.5 * rangeScale,
          age: 0,
          duration: 3.4
        });
      } else if (orb.element === 'galaxy') {
        // 🌌 GALAXY DRAGON [R]: SUPERNOVA BIG BANG!!
        // 4.0s Cosmic Immunity + Full Cleanse + 35% Max HP Heal + Erase all enemy shots in 55m
        // Summons a towering 26m Rotating 3D Spiral Galaxy Nebula raining 12 Star-Fall Beams,
        // then collapses into a white-hot Singularity -> SECOND MINI IMPACT FRAME -> 46m 720% BIG BANG SUPERNOVA!!
        sound.playDragonRoar();
        cameraState.shake = Math.max(cameraState.shake, 1.65);

        player.seraphimInvulnTimer = Math.max(player.seraphimInvulnTimer || 0, 4.0);
        player.poisonTimer = 0;
        player.burnTimer = 0;
        player.slowTimer = 0;
        player.stunTimer = 0;
        player.paralyzeTimer = 0;
        player.grievousTimer = 0;
        player.exposedTimer = 0;
        player.exposedStacks = 0;

        const healAmt = healDragonHp(Math.round(player.dragonMaxHp * 0.35), { ignoreGrievous: true });
        player.terraShieldAmount = Math.min(180, (player.terraShieldAmount || 0) + 55);
        player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 8.5);

        for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
          const ep = enemyProjectiles[epI];
          if (Math.hypot(ep.x - player.x, ep.z - player.z) < 55) {
            createParticleBurst(ep.x, ep.y, ep.z, 0x67e8f9, 5, 1.1);
            removeAndDispose(ep.mesh);
            enemyProjectiles.splice(epI, 1);
          }
        }

        let gx = THREE.MathUtils.clamp(player.x + Math.sin(dirYaw) * 14, -(WORLD_HALF - 10), WORLD_HALF - 10);
        let gz = THREE.MathUtils.clamp(player.z + Math.cos(dirYaw) * 14, -(WORLD_HALF - 10), WORLD_HALF - 10);
        const activeFB = getActiveFinalBossTargets();
        if (activeFB.length > 0) {
          activeFB.sort((a, b2) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b2.x - player.x, b2.z - player.z));
          if (Math.hypot(activeFB[0].x - player.x, activeFB[0].z - player.z) < 48) {
            gx = activeFB[0].x;
            gz = activeFB[0].z;
          }
        }
        const gy = getTerrainHeight(gx, gz);

        // Build Towering 3D Rotating Spiral Galaxy Nebula Dome + 6 Orbiting Planets!
        const galGroup = new THREE.Group();
        const galCore = new THREE.Mesh(
          new THREE.SphereGeometry(3.8, 22, 18),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        galCore.name = 'galCore';
        galGroup.add(galCore);

        const galHalo = new THREE.Mesh(
          new THREE.SphereGeometry(5.2, 18, 16),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, wireframe: true })
        );
        galHalo.name = 'galHalo';
        galGroup.add(galHalo);

        const spiralDisc = new THREE.Group();
        spiralDisc.name = 'galSpiral';
        const armCols = [0x38bdf8, 0xe879f9, 0xfde047, 0x818cf8];
        for (let r = 0; r < 4; r++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(6.8 + r * 3.8, 0.55 - r * 0.06, 8, 44),
            new THREE.MeshBasicMaterial({ color: armCols[r], transparent: true, opacity: 0.88 - r * 0.12 })
          );
          ring.rotation.x = Math.PI / 2 + (r % 2 === 0 ? 0.16 : -0.16);
          spiralDisc.add(ring);
        }
        const planets = [
          { r: 8.5, sz: 0.95, col: 0x38bdf8 },
          { r: 11.2, sz: 1.15, col: 0xfde047 },
          { r: 13.8, sz: 1.05, col: 0xf43f5e },
          { r: 16.0, sz: 1.20, col: 0x34d399 },
          { r: 18.2, sz: 0.90, col: 0xe879f9 },
          { r: 20.0, sz: 1.00, col: 0xffffff }
        ];
        planets.forEach((pl, idx) => {
          const ang = (idx / planets.length) * Math.PI * 2;
          const pm = new THREE.Mesh(new THREE.SphereGeometry(pl.sz, 12, 12), new THREE.MeshBasicMaterial({ color: pl.col }));
          pm.position.set(Math.cos(ang) * pl.r, (idx % 2 === 0 ? 1 : -1) * 1.4, Math.sin(ang) * pl.r);
          spiralDisc.add(pm);
        });
        galGroup.add(spiralDisc);

        const cosmicBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(2.4, 6.2, 42, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
        );
        cosmicBeam.position.y = -4.0;
        galGroup.add(cosmicBeam);

        const groundGalaxy = new THREE.Mesh(
          new THREE.RingGeometry(19.0, 22.5, 44),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
        );
        groundGalaxy.rotation.x = -Math.PI / 2;
        groundGalaxy.position.y = -15.5;
        galGroup.add(groundGalaxy);

        galGroup.position.set(gx, gy + 16.0, gz);
        scene.add(galGroup);

        createShockwaveRing(player.x, player.y + 0.6, player.z, 0x38bdf8, 30);
        createShockwaveRing(gx, gy + 0.6, gz, 0xe879f9, 26);
        spawnFloatingPopup(
          new THREE.Vector3(player.x, player.y + 6.4, player.z),
          `🌌 SUPERNOVA BIG BANG!! (+${Math.round(healAmt)} HP • 4.0s COSMIC IMMUNE)`,
          '#67e8f9'
        );

        elementSkillsList.push({
          kind: 'galaxy_bigbang',
          mesh: galGroup,
          x: gx,
          z: gz,
          beamsLeft: 12,
          beamAccum: 0,
          activePillars: [],
          pullRadius: 34.0 * rangeScale,
          beamDmg: Math.round(baseDmg * 2.60),
          bigBangDmg: Math.round(baseDmg * 7.20),
          bigBangRadius: 46.0 * rangeScale,
          age: 0,
          duration: 3.35
        });
      }

      updateDragonSkillButtonsUI();
    }

    function updateElementSkills(dt, timeSec) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopLive && gameState.modalOpen);
      for (let i = elementSkillsList.length - 1; i >= 0; i--) {
        const sk = elementSkillsList[i];

        if (sk.kind === 'meteor_rain') {
          if (!pause) {
            sk.spawnAccum -= dt;
            if (sk.meteorsLeft > 0 && sk.spawnAccum <= 0) {
              sk.spawnAccum = 0.28;
              sk.meteorsLeft -= 1;

              let tx = sk.centerX + (Math.random() - 0.5) * 26;
              let tz = sk.centerZ + (Math.random() - 0.5) * 26;
              const activeFB = getActiveFinalBossTargets();
              if (activeFB.length > 0 && sk.meteorsLeft % 2 === 0) {
                const chosen = activeFB[sk.meteorsLeft % activeFB.length];
                tx = chosen.x + (Math.random() - 0.5) * 7;
                tz = chosen.z + (Math.random() - 0.5) * 7;
              } else if (enemiesList.length > 0 && Math.random() < 0.75) {
                const pick = enemiesList[Math.floor(Math.random() * enemiesList.length)];
                if (pick && Math.hypot(pick.x - player.x, pick.z - player.z) < 42) {
                  tx = pick.x + (Math.random() - 0.5) * 4;
                  tz = pick.z + (Math.random() - 0.5) * 4;
                }
              }
              tx = THREE.MathUtils.clamp(tx, -(WORLD_HALF - 5), WORLD_HALF - 5);
              tz = THREE.MathUtils.clamp(tz, -(WORLD_HALF - 5), WORLD_HALF - 5);
              const ty = getTerrainHeight(tx, tz);

              const meteorGroup = new THREE.Group();
              const rock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(3.55, 0),
                new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xf97316, emissiveIntensity: 1.15, flatShading: true })
              );
              const aura = new THREE.Mesh(
                new THREE.SphereGeometry(4.5, 12, 12),
                new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.58 })
              );
              const tailCone = new THREE.Mesh(
                new THREE.ConeGeometry(3.2, 11.5, 10, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
              );
              tailCone.position.set(-1.6, 6.2, -1.6);
              tailCone.rotation.set(0.22, 0, -0.22);
              meteorGroup.add(rock);
              meteorGroup.add(aura);
              meteorGroup.add(tailCone);
              meteorGroup.position.set(tx - 6, ty + 36, tz - 6);
              scene.add(meteorGroup);

              const ring = new THREE.Mesh(
                new THREE.RingGeometry(sk.impactRadius * 0.85, sk.impactRadius, 24),
                new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
              );
              ring.rotation.x = -Math.PI / 2;
              ring.position.set(tx, ty + 0.25, tz);
              scene.add(ring);

              sk.activeMeteors.push({ mesh: meteorGroup, ring, tx, ty, tz, age: 0, dur: 0.52 });
            }

            for (let m = sk.activeMeteors.length - 1; m >= 0; m--) {
              const mt = sk.activeMeteors[m];
              mt.age += dt;
              const p = Math.min(1, mt.age / mt.dur);
              mt.mesh.position.set(
                mt.tx - (1 - p) * 7,
                mt.ty + 1.5 + (1 - p * p) * 35,
                mt.tz - (1 - p) * 7
              );
              mt.mesh.rotation.x += dt * 7;
              mt.mesh.rotation.y += dt * 5;
              if (Math.random() < 0.7) createParticleBurst(mt.mesh.position.x, mt.mesh.position.y, mt.mesh.position.z, 0xf97316, 1, 0.9);

              if (p >= 1) {
                sound.playMeteorImpact();
                cameraState.shake = Math.max(cameraState.shake, 0.45);
                createShockwaveRing(mt.tx, mt.ty + 0.35, mt.tz, 0xf97316, sk.impactRadius * 1.15);
                createParticleBurst(mt.tx, mt.ty + 1.4, mt.tz, 0xfef08a, 14, 1.7);
                createParticleBurst(mt.tx, mt.ty + 1.4, mt.tz, 0xef4444, 16, 1.5);

                for (const fb of getActiveFinalBossTargets()) {
                  if (Math.hypot(fb.x - mt.tx, fb.z - mt.tz) < sk.impactRadius + fb.hitR) {
                    fb.ref.burnTimer = Math.max(fb.ref.burnTimer || 0, 3.5);
                    fb.ref.burnInterval = 0.5;
                    fb.ref.burnDps = Math.max(fb.ref.burnDps || 0, Math.round(sk.burnTickDmg * 0.8));
                    applyDamageToFinalBoss(fb.key, sk.impactDmg, { fromPlayer: true, isUltimate: true, label: '☄️ METEOR', color: '#fde047', fxColor: 0xf97316 });
                  }
                }
                for (let k = enemiesList.length - 1; k >= 0; k--) {
                  const ae = enemiesList[k];
                  const dx = ae.x - mt.tx;
                  const dz = ae.z - mt.tz;
                  const d = Math.hypot(dx, dz);
                  if (d < sk.impactRadius) {
                    ae.burnTimer = Math.max(ae.burnTimer || 0, 3.5);
                    ae.burnInterval = 0.5;
                    ae.burnDps = Math.max(ae.burnDps || 0, Math.max(1, sk.burnTickDmg * DRAGON_VS_ENEMY_DMG_MULT));
                    damageEnemy(ae, k, sk.impactDmg, (dx / (d || 1)) * 1.8, (dz / (d || 1)) * 1.8, { fromPlayer: true, isDragonAttack: true });
                  }
                }

                removeAndDispose(mt.mesh);
                removeAndDispose(mt.ring);
                sk.activeMeteors.splice(m, 1);
              }
            }
          }
          if (sk.meteorsLeft <= 0 && sk.activeMeteors.length === 0) {
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'tsunami') {
          if (!pause) {
            sk.age += dt;
            sk.x += sk.dirX * sk.speed * dt;
            sk.z += sk.dirZ * sk.speed * dt;
            const wy = getTerrainHeight(sk.x, sk.z);
            sk.mesh.position.set(sk.x, wy, sk.z);

            const fade = Math.max(0.15, 1 - Math.max(0, (sk.age - sk.duration * 0.7) / (sk.duration * 0.3)));
            sk.mesh.scale.set(1 + sk.age * 0.14, fade, 1);

            if (Math.random() < 0.85) {
              const sideX = -sk.dirZ;
              const sideZ = sk.dirX;
              const off = (Math.random() - 0.5) * sk.width;
              createParticleBurst(sk.x + sideX * off, wy + 2.2, sk.z + sideZ * off, 0x7dd3fc, 2, 1.3);
            }

            for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
              const ep = enemyProjectiles[epI];
              if (Math.hypot(ep.x - sk.x, ep.z - sk.z) < sk.width * 0.55) {
                createParticleBurst(ep.x, ep.y, ep.z, 0xbae6fd, 4, 0.8);
                removeAndDispose(ep.mesh);
                enemyProjectiles.splice(epI, 1);
              }
            }

            const halfW = sk.width * 0.54;
            for (let k = enemiesList.length - 1; k >= 0; k--) {
              const ae = enemiesList[k];
              const dx = ae.x - sk.x;
              const dz = ae.z - sk.z;
              const fwd = dx * sk.dirX + dz * sk.dirZ;
              const lat = Math.abs(dx * (-sk.dirZ) + dz * sk.dirX);
              if (Math.abs(fwd) < 5.5 && lat < halfW) {
                ae.x += sk.dirX * (sk.speed * 0.72) * dt;
                ae.z += sk.dirZ * (sk.speed * 0.72) * dt;
                if (!sk.hitSet.has(ae)) {
                  sk.hitSet.add(ae);
                  ae.slowTimer = Math.max(ae.slowTimer || 0, 3.0);
                  damageEnemy(ae, k, sk.dmg, sk.dirX * 2.4, sk.dirZ * 2.4, { fromPlayer: true, isDragonAttack: true });
                }
              }
            }

            for (const fb of getActiveFinalBossTargets()) {
              if (sk.hitSet.has(fb.key)) continue;
              const dxB = fb.x - sk.x;
              const dzB = fb.z - sk.z;
              const fwdB = dxB * sk.dirX + dzB * sk.dirZ;
              const latB = Math.abs(dxB * (-sk.dirZ) + dzB * sk.dirX);
              if (Math.abs(fwdB) < 8.5 && latB < halfW + fb.hitR) {
                sk.hitSet.add(fb.key);
                applyDamageToFinalBoss(fb.key, sk.dmg, { fromPlayer: true, isUltimate: true, label: '🌊 TSUNAMI', color: '#38bdf8', fxColor: 0x0ea5e9 });
                // Undertow Crushing Second Hit on Bosses!
                if (fb.ref.active) {
                  applyDamageToFinalBoss(fb.key, Math.round(sk.dmg * 0.55), { fromPlayer: true, isDot: true, isUltimate: true, label: '🌊 UNDERTOW', color: '#7dd3fc', fxColor: 0x38bdf8 });
                }
              }
            }
          }
          if (sk.age >= sk.duration || Math.abs(sk.x) > WORLD_HALF + 8 || Math.abs(sk.z) > WORLD_HALF + 8) {
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'earthquake') {
          if (!pause) {
            sk.age += dt;
            sk.pulseTimer -= dt;

            sk.pillars.forEach((pl) => {
              const t = sk.age - pl.delay;
              if (t > 0 && t < 0.25) {
                const rise = t / 0.25;
                pl.mesh.position.y = THREE.MathUtils.lerp(pl.baseY - 3.5, pl.targetY, rise);
              } else if (sk.age > sk.duration - 0.45) {
                const sink = (sk.age - (sk.duration - 0.45)) / 0.45;
                pl.mesh.position.y = THREE.MathUtils.lerp(pl.targetY, pl.baseY - 4.5, sink);
              }
            });

            if (sk.pulseIdx < 3 && sk.pulseTimer <= 0) {
              sk.pulseTimer = 0.40;
              sk.pulseIdx += 1;
              const curR = sk.maxRadius * (0.48 + sk.pulseIdx * 0.18);
              sound.playEarthquake();
              cameraState.shake = Math.max(cameraState.shake, 0.72);
              createShockwaveRing(sk.cx, getTerrainHeight(sk.cx, sk.cz) + 0.5, sk.cz, sk.pulseIdx === 3 ? 0xf59e0b : 0xd97706, curR);
              createParticleBurst(sk.cx, getTerrainHeight(sk.cx, sk.cz) + 1.5, sk.cz, 0xd97706, 18, 1.8);

              for (const fb of getActiveFinalBossTargets()) {
                if (Math.hypot(fb.x - sk.cx, fb.z - sk.cz) < curR + fb.hitR) {
                  const shieldMult = (fb.key === 'godzilla' && boss.shield > 0) ? 1.50 : 1.0;
                  applyDamageToFinalBoss(fb.key, Math.round(sk.pulseDmg * shieldMult), {
                    fromPlayer: true, isUltimate: true, label: '🌋 QUAKE', color: '#fbbf24', fxColor: 0xd97706
                  });
                }
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                const dx = ae.x - sk.cx;
                const dz = ae.z - sk.cz;
                const d = Math.hypot(dx, dz);
                if (d < curR) {
                  ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 3.0);
                  damageEnemy(ae, k, sk.pulseDmg, (dx / (d || 1)) * 2.2, (dz / (d || 1)) * 2.2, {
                    fromPlayer: true, isDragonAttack: true, elementId: 'earth', stunSec: 3.0
                  });
                }
              }
            }
          }
          if (sk.age >= sk.duration) {
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'tornado') {
          if (!pause) {
            sk.age += dt;
            sk.tickAccum += dt;

            let tx = null, tz = null, bestD = 42;
            for (const fb of getActiveFinalBossTargets()) {
              const bd = Math.hypot(fb.x - sk.x, fb.z - sk.z);
              if (bd < bestD) { bestD = bd; tx = fb.x; tz = fb.z; }
            }
            if (tx === null) {
              bestD = 36;
              for (const en of enemiesList) {
                const d = Math.hypot(en.x - sk.x, en.z - sk.z);
                if (d < bestD) { bestD = d; tx = en.x; tz = en.z; }
              }
            }
            if (tx !== null) {
              const dx = tx - sk.x;
              const dz = tz - sk.z;
              const d = Math.hypot(dx, dz) || 1;
              sk.vx = THREE.MathUtils.lerp(sk.vx, (dx / d) * 14.5, Math.min(1, dt * 2.4));
              sk.vz = THREE.MathUtils.lerp(sk.vz, (dz / d) * 14.5, Math.min(1, dt * 2.4));
            }
            sk.x = THREE.MathUtils.clamp(sk.x + sk.vx * dt, -(WORLD_HALF - 4), WORLD_HALF - 4);
            sk.z = THREE.MathUtils.clamp(sk.z + sk.vz * dt, -(WORLD_HALF - 4), WORLD_HALF - 4);
            const ty = getTerrainHeight(sk.x, sk.z);
            sk.mesh.position.set(sk.x, ty, sk.z);
            sk.mesh.rotation.y += dt * 7.5;

            const scaleOut = sk.age > sk.duration - 0.5 ? Math.max(0.05, (sk.duration - sk.age) / 0.5) : 1.0;
            sk.mesh.scale.setScalar(scaleOut);
            sk.rings.forEach((rg, idx) => {
              rg.rotation.z = timeSec * (7 + idx * 1.4) * (idx % 2 === 0 ? 1 : -1);
            });

            if (Math.random() < 0.75) {
              const a = Math.random() * Math.PI * 2;
              createParticleBurst(sk.x + Math.cos(a) * 4.5, ty + 1.5 + Math.random() * 8, sk.z + Math.sin(a) * 4.5, 0x6ee7b7, 1, 1.2);
            }

            for (const ae of enemiesList) {
              const dx = sk.x - ae.x;
              const dz = sk.z - ae.z;
              const d = Math.hypot(dx, dz);
              if (d < sk.pullRadius && d > 1.2) {
                ae.x += (dx / d) * 15.5 * dt;
                ae.z += (dz / d) * 15.5 * dt;
              }
            }
            for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
              const ep = enemyProjectiles[epI];
              if (Math.hypot(ep.x - sk.x, ep.z - sk.z) < sk.dmgRadius) {
                createParticleBurst(ep.x, ep.y, ep.z, 0xa7f3d0, 4, 0.8);
                removeAndDispose(ep.mesh);
                enemyProjectiles.splice(epI, 1);
              }
            }

            if (sk.tickAccum >= 0.32) {
              sk.tickAccum -= 0.32;
              sound.playTornado();
              for (const fb of getActiveFinalBossTargets()) {
                if (Math.hypot(fb.x - sk.x, fb.z - sk.z) < sk.dmgRadius + fb.hitR) {
                  applyDamageToFinalBoss(fb.key, sk.tickDmg, { isDot: true, fromPlayer: true, label: '🌪️ VORTEX', color: '#34d399', fxColor: 0x10b981 });
                }
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                if (Math.hypot(ae.x - sk.x, ae.z - sk.z) < sk.dmgRadius) {
                  damageEnemy(ae, k, sk.tickDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
                }
              }
            }
          }
          if (sk.age >= sk.duration) {
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'thunderstorm') {
          if (!pause) {
            sk.age += dt;
            sk.strikeAccum -= dt;
            sk.mesh.position.set(player.x, player.y, player.z);
            sk.mesh.rotation.y += dt * 0.9;

            if (sk.strikesLeft > 0 && sk.strikeAccum <= 0) {
              sk.strikeAccum = 0.36;
              sk.strikesLeft -= 1;

              let tgt = null;
              const candidates = enemiesList
                .filter((en) => en.invisibleTimer <= 0 && Math.hypot(en.x - player.x, en.z - player.z) < sk.range)
                .map((en) => ({ kind: 'enemy', enemy: en, x: en.x, z: en.z }));
              const bossInRange = getActiveFinalBossTargets().filter((fb) => Math.hypot(fb.x - player.x, fb.z - player.z) < sk.range + 12);
              if (bossInRange.length > 0 && (candidates.length === 0 || sk.strikesLeft % 2 === 0)) {
                const pickB = bossInRange[sk.strikesLeft % bossInRange.length];
                tgt = { kind: 'boss', bossKey: pickB.key, x: pickB.x, z: pickB.z };
              }
              if (!tgt && candidates.length > 0) {
                tgt = candidates[Math.floor(Math.random() * candidates.length)];
              }

              const sx = tgt ? tgt.x : player.x + (Math.random() - 0.5) * 26;
              const sz = tgt ? tgt.z : player.z + (Math.random() - 0.5) * 26;
              const sy = getTerrainHeight(sx, sz);

              spawnChainLightningArc(sx + (Math.random() - 0.5) * 2, sy + 26, sz + (Math.random() - 0.5) * 2, sx, sy + 0.6, sz, 0xfde047);
              spawnChainLightningArc(sx + (Math.random() - 0.5) * 2, sy + 26, sz + (Math.random() - 0.5) * 2, sx, sy + 0.6, sz, 0x38bdf8);

              // Thick Blazing 3D Cylinder Lightning Pillar from Sky to Ground so EVERY strike is unmistakable!
              const boltGrp = new THREE.Group();
              const boltCore = new THREE.Mesh(
                new THREE.CylinderGeometry(1.15, 1.55, 34, 10, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, side: THREE.DoubleSide })
              );
              boltCore.position.y = 17;
              boltGrp.add(boltCore);
              const boltGlow = new THREE.Mesh(
                new THREE.CylinderGeometry(2.6, 3.2, 34, 12, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
              );
              boltGlow.position.y = 17;
              boltGrp.add(boltGlow);
              const boltCrater = new THREE.Mesh(
                new THREE.RingGeometry(4.2, 6.4, 22),
                new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
              );
              boltCrater.rotation.x = -Math.PI / 2;
              boltCrater.position.y = 0.4;
              boltGrp.add(boltCrater);
              boltGrp.position.set(sx, sy, sz);
              scene.add(boltGrp);
              if (sk.activePillars) sk.activePillars.push({ mesh: boltGrp, age: 0, dur: 0.42 });

              sound.playLightning();
              cameraState.shake = Math.max(cameraState.shake, 0.48);
              createShockwaveRing(sx, sy + 0.35, sz, 0xfacc15, 10.5);
              createParticleBurst(sx, sy + 1.4, sz, 0xfde047, 18, 1.8);

              if (tgt && tgt.kind === 'boss') {
                const bk = tgt.bossKey || 'godzilla';
                if (bk === 'godzilla' && boss.active && boss.state === 'ult_charge') {
                  boss.ultInterruptHp = Math.max(0, boss.ultInterruptHp - sk.strikeDmg);
                  if (boss.ultInterruptHp <= 0) interruptGodzillaUltimate('🌩️ THUNDERSTORM INTERRUPT!');
                }
                applyDamageToFinalBoss(bk, sk.strikeDmg, { fromPlayer: true, isUltimate: true, label: '🌩️ BOLT', color: '#fde047', fxColor: 0xfacc15 });
              } else if (tgt && tgt.kind === 'enemy') {
                const idx = enemiesList.indexOf(tgt.enemy);
                if (idx >= 0) {
                  tgt.enemy.stunnedTimer = Math.max(tgt.enemy.stunnedTimer || 0, 1.2);
                  damageEnemy(tgt.enemy, idx, sk.strikeDmg, 0, 0, { fromPlayer: true, isDragonAttack: true, stunSec: 1.2 });
                }
              }

              const chainList = enemiesList
                .filter((en) => (!tgt || en !== tgt.enemy) && Math.hypot(en.x - sx, en.z - sz) < 13.5)
                .slice(0, 2);
              for (const ce of chainList) {
                const cIdx = enemiesList.indexOf(ce);
                if (cIdx >= 0) {
                  spawnChainLightningArc(sx, sy + 1.5, sz, ce.x, getTerrainHeight(ce.x, ce.z) + 1.5, ce.z, 0xfde047);
                  ce.stunnedTimer = Math.max(ce.stunnedTimer || 0, 0.8);
                  damageEnemy(ce, cIdx, Math.round(sk.strikeDmg * 0.45), 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true, stunSec: 0.8 });
                }
              }
            }
          }
          if (sk.activePillars) {
            for (let bI = sk.activePillars.length - 1; bI >= 0; bI--) {
              const bl = sk.activePillars[bI];
              bl.age += dt;
              const p = Math.min(1, bl.age / bl.dur);
              bl.mesh.scale.set(1.25 - p * 0.75, 1, 1.25 - p * 0.75);
              bl.mesh.rotation.y += dt * 14;
              if (p >= 1) {
                removeAndDispose(bl.mesh);
                sk.activePillars.splice(bI, 1);
              }
            }
          }
          if (sk.age >= sk.duration && sk.strikesLeft <= 0 && (!sk.activePillars || sk.activePillars.length === 0)) {
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'singularity') {
          if (!pause) {
            sk.age += dt;
            sk.tickAccum += dt;

            // Slowly drift toward closest active Final Boss so Black Hole stays oppressive!
            const activeFB = getActiveFinalBossTargets();
            if (activeFB.length > 0) {
              activeFB.sort((a, b2) => Math.hypot(a.x - sk.x, a.z - sk.z) - Math.hypot(b2.x - sk.x, b2.z - sk.z));
              const tb = activeFB[0];
              const dxB = tb.x - sk.x;
              const dzB = tb.z - sk.z;
              const dB = Math.hypot(dxB, dzB) || 1;
              if (dB > 2.5) {
                sk.x += (dxB / dB) * 7.5 * dt;
                sk.z += (dzB / dB) * 7.5 * dt;
              }
            }
            sk.y = getTerrainHeight(sk.x, sk.z) + 4.8;
            sk.mesh.position.set(sk.x, sk.y, sk.z);

            const pulseSc = 1.0 + Math.sin(timeSec * 12) * 0.08 + (sk.age / sk.duration) * 0.25;
            const bhWire = sk.mesh.getObjectByName('bhWire');
            const bhD1 = sk.mesh.getObjectByName('bhDisk1');
            const bhD2 = sk.mesh.getObjectByName('bhDisk2');
            const bhD3 = sk.mesh.getObjectByName('bhDisk3');
            const bhPillar = sk.mesh.getObjectByName('bhPillar');
            if (bhWire) { bhWire.rotation.y = timeSec * 5.2; bhWire.scale.setScalar(pulseSc); }
            if (bhD1) bhD1.rotation.z = timeSec * 9.5;
            if (bhD2) bhD2.rotation.z = -timeSec * 7.6;
            if (bhD3) { bhD3.rotation.x = timeSec * 6.4; bhD3.rotation.z = timeSec * 4.2; }
            if (bhPillar) bhPillar.rotation.y = timeSec * 5.5;

            if (Math.random() < 0.85) {
              const a = Math.random() * Math.PI * 2;
              const r = 6 + Math.random() * 8;
              createParticleBurst(sk.x + Math.cos(a) * r, sk.y + (Math.random() - 0.5) * 4, sk.z + Math.sin(a) * r, Math.random() < 0.5 ? 0x9333ea : 0xf43f5e, 1, 1.1);
            }

            // Pull enemies forcefully into the Event Horizon & consume all enemy projectiles!
            for (const ae of enemiesList) {
              const dx = sk.x - ae.x;
              const dz = sk.z - ae.z;
              const d = Math.hypot(dx, dz);
              if (d < sk.pullRadius && d > 1.0) {
                ae.x += (dx / d) * 21.0 * dt;
                ae.z += (dz / d) * 21.0 * dt;
              }
            }
            for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
              const ep = enemyProjectiles[epI];
              if (Math.hypot(ep.x - sk.x, ep.z - sk.z) < sk.dmgRadius) {
                createParticleBurst(ep.x, ep.y, ep.z, 0xc084fc, 4, 0.8);
                removeAndDispose(ep.mesh);
                enemyProjectiles.splice(epI, 1);
              }
            }

            // Void Shred ticks every 0.30s + Soul Leech heal!
            if (sk.tickAccum >= 0.30) {
              sk.tickAccum -= 0.30;
              let drainedAny = false;
              for (const fb of getActiveFinalBossTargets()) {
                if (Math.hypot(fb.x - sk.x, fb.z - sk.z) < sk.dmgRadius + fb.hitR) {
                  drainedAny = true;
                  if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
                    boss.ultInterruptHp = Math.max(0, boss.ultInterruptHp - sk.tickDmg);
                    if (boss.ultInterruptHp <= 0) interruptGodzillaUltimate('🕳️ VOID INTERRUPT!');
                  }
                  applyDamageToFinalBoss(fb.key, sk.tickDmg, { isDot: true, fromPlayer: true, label: '🕳️ VOID', color: '#c084fc', fxColor: 0x9333ea });
                }
              }
              if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
                for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
                  const tm = bossMechanics.hexTotems[t];
                  if (Math.hypot(tm.x - sk.x, tm.z - sk.z) < sk.dmgRadius + 3.0) damageHexTotem(tm, t, sk.tickDmg * 1.2);
                }
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                if (Math.hypot(ae.x - sk.x, ae.z - sk.z) < sk.dmgRadius) {
                  drainedAny = true;
                  damageEnemy(ae, k, sk.tickDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
                }
              }
              if (drainedAny) healDragonHp(5, { ignoreGrievous: true });
            }
          }

          if (sk.age >= sk.duration) {
            // ABYSSAL SUPERNOVA COLLAPSE (520% DMG + 3s Minion Stun + Boss Ult Interrupt!)
            sound.playVoidSingularity();
            sound.playMeteorImpact();
            cameraState.shake = Math.max(cameraState.shake, 1.55);
            const gy = getTerrainHeight(sk.x, sk.z);
            createShockwaveRing(sk.x, gy + 0.6, sk.z, 0xf43f5e, sk.supernovaRadius);
            createShockwaveRing(sk.x, gy + 1.2, sk.z, 0x9333ea, sk.supernovaRadius * 0.78);
            createParticleBurst(sk.x, sk.y, sk.z, 0xf43f5e, 28, 2.4);
            createParticleBurst(sk.x, sk.y, sk.z, 0x9333ea, 24, 2.1);
            spawnFloatingPopup(new THREE.Vector3(sk.x, sk.y + 4.0, sk.z), '💥 ABYSSAL SUPERNOVA!!', '#f43f5e');

            for (const fb of getActiveFinalBossTargets()) {
              if (Math.hypot(fb.x - sk.x, fb.z - sk.z) < sk.supernovaRadius + fb.hitR) {
                if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
                  interruptGodzillaUltimate('🕳️ SUPERNOVA INTERRUPT!');
                }
                fb.ref.burnTimer = Math.max(fb.ref.burnTimer || 0, 4.0);
                fb.ref.burnInterval = 0.5;
                fb.ref.burnDps = Math.max(fb.ref.burnDps || 0, sk.decayDmg);
                applyDamageToFinalBoss(fb.key, sk.supernovaDmg, { fromPlayer: true, isUltimate: true, label: '🕳️ SUPERNOVA', color: '#f43f5e', fxColor: 0x9333ea });
              }
            }
            for (let k = enemiesList.length - 1; k >= 0; k--) {
              const ae = enemiesList[k];
              const dx = ae.x - sk.x;
              const dz = ae.z - sk.z;
              const d = Math.hypot(dx, dz);
              if (d < sk.supernovaRadius) {
                ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 3.0);
                damageEnemy(ae, k, sk.supernovaDmg, (dx / (d || 1)) * 2.4, (dz / (d || 1)) * 2.4, { fromPlayer: true, isDragonAttack: true, stunSec: 3.0 });
              }
            }
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'seraphim_judgment') {
          if (!pause) {
            sk.age += dt;
            sk.spawnAccum -= dt;

            if (sk.pillarsLeft > 0 && sk.spawnAccum <= 0) {
              sk.spawnAccum = 0.36;
              sk.pillarsLeft -= 1;

              // Smart Orbital Targeting: prioritizes Hex Totems -> Active Final Bosses -> Nearby Enemies!
              let tx = player.x + (Math.random() - 0.5) * 28;
              let tz = player.z + (Math.random() - 0.5) * 28;
              const activeFB = getActiveFinalBossTargets();
              if (typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0 && sk.pillarsLeft % 2 === 1) {
                const tm = bossMechanics.hexTotems[sk.pillarsLeft % bossMechanics.hexTotems.length];
                tx = tm.x; tz = tm.z;
              } else if (activeFB.length > 0) {
                const pickB = activeFB[sk.pillarsLeft % activeFB.length];
                tx = pickB.x + (Math.random() - 0.5) * 3.5;
                tz = pickB.z + (Math.random() - 0.5) * 3.5;
              } else if (enemiesList.length > 0) {
                const pickE = enemiesList[Math.floor(Math.random() * enemiesList.length)];
                if (pickE) { tx = pickE.x; tz = pickE.z; }
              }
              tx = THREE.MathUtils.clamp(tx, -(WORLD_HALF - 5), WORLD_HALF - 5);
              tz = THREE.MathUtils.clamp(tz, -(WORLD_HALF - 5), WORLD_HALF - 5);
              const ty = getTerrainHeight(tx, tz);

              // Towering 3D Orbital Celestial Beam Pillar!
              const beamGroup = new THREE.Group();
              const coreBeam = new THREE.Mesh(
                new THREE.CylinderGeometry(2.1, 2.5, 42, 14, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
              );
              coreBeam.position.y = 21;
              beamGroup.add(coreBeam);

              const outerBeam = new THREE.Mesh(
                new THREE.CylinderGeometry(4.2, 4.8, 42, 16, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
              );
              outerBeam.position.y = 21;
              beamGroup.add(outerBeam);

              const sealRing = new THREE.Mesh(
                new THREE.RingGeometry(sk.pillarRadius * 0.84, sk.pillarRadius, 28),
                new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
              );
              sealRing.rotation.x = -Math.PI / 2;
              sealRing.position.y = 0.35;
              beamGroup.add(sealRing);

              beamGroup.position.set(tx, ty, tz);
              scene.add(beamGroup);

              sound.playRadiantJudgment();
              cameraState.shake = Math.max(cameraState.shake, 0.58);
              createShockwaveRing(tx, ty + 0.5, tz, 0xfde047, sk.pillarRadius * 1.15);
              createParticleBurst(tx, ty + 2.2, tz, 0xffffff, 16, 1.8);
              createParticleBurst(tx, ty + 2.2, tz, 0xfde047, 16, 1.6);

              for (const fb of getActiveFinalBossTargets()) {
                if (Math.hypot(fb.x - tx, fb.z - tz) < sk.pillarRadius + fb.hitR) {
                  if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
                    interruptGodzillaUltimate('☀️ JUDGMENT INTERRUPT!');
                  }
                  applyDamageToFinalBoss(fb.key, sk.pillarDmg, {
                    fromPlayer: true, isUltimate: true, hexPiercePct: 0.50,
                    label: '☀️ JUDGMENT', color: '#fef08a', fxColor: 0xfde047
                  });
                }
              }
              if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
                for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
                  const tm = bossMechanics.hexTotems[t];
                  if (Math.hypot(tm.x - tx, tm.z - tz) < sk.pillarRadius + 3.0) {
                    damageHexTotem(tm, t, sk.pillarDmg * 1.6);
                  }
                }
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                if (Math.hypot(ae.x - tx, ae.z - tz) < sk.pillarRadius) {
                  ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 1.5);
                  damageEnemy(ae, k, sk.pillarDmg, 0, 0, { fromPlayer: true, isDragonAttack: true, stunSec: 1.5 });
                }
              }

              sk.activePillars.push({ mesh: beamGroup, age: 0, dur: 0.72 });
            }

            for (let p = sk.activePillars.length - 1; p >= 0; p--) {
              const pl = sk.activePillars[p];
              pl.age += dt;
              const f = Math.min(1, pl.age / pl.dur);
              pl.mesh.rotation.y += dt * 4.2;
              const xzSc = Math.max(0.1, 1 - f * 0.72);
              pl.mesh.scale.set(xzSc, 1, xzSc);
              pl.mesh.children.forEach((ch, idx) => {
                if (ch.material) ch.material.opacity = (idx === 1 ? 0.45 : 0.90) * (1 - f);
              });
              if (pl.age >= pl.dur) {
                removeAndDispose(pl.mesh);
                sk.activePillars.splice(p, 1);
              }
            }
          }
          if (sk.pillarsLeft <= 0 && sk.activePillars.length === 0) {
            elementSkillsList.splice(i, 1);
          }
        } else if (sk.kind === 'galaxy_bigbang') {
          if (!pause) {
            sk.age += dt;
            sk.beamAccum -= dt;

            // Drift spiral galaxy steadily over nearest active Final Boss!
            const activeFB = getActiveFinalBossTargets();
            if (activeFB.length > 0) {
              activeFB.sort((a, b2) => Math.hypot(a.x - sk.x, a.z - sk.z) - Math.hypot(b2.x - sk.x, b2.z - sk.z));
              const tb = activeFB[0];
              const dxB = tb.x - sk.x;
              const dzB = tb.z - sk.z;
              const dB = Math.hypot(dxB, dzB) || 1;
              if (dB > 2.5) {
                sk.x += (dxB / dB) * 9.5 * dt;
                sk.z += (dzB / dB) * 9.5 * dt;
              }
            }
            const gy = getTerrainHeight(sk.x, sk.z);
            const collapsePhase = sk.age > sk.duration - 0.85;
            const collapseT = collapsePhase ? Math.min(1, (sk.age - (sk.duration - 0.85)) / 0.85) : 0;
            const galScale = collapsePhase ? Math.max(0.18, 1.0 - collapseT * 0.82) : (1.0 + Math.sin(timeSec * 8) * 0.06);
            sk.mesh.position.set(sk.x, gy + 16.0 - collapseT * 10.5, sk.z);
            sk.mesh.scale.setScalar(galScale);

            const galSpiral = sk.mesh.getObjectByName('galSpiral');
            const galHalo = sk.mesh.getObjectByName('galHalo');
            if (galSpiral) galSpiral.rotation.y = timeSec * (collapsePhase ? 12.0 : 4.2);
            if (galHalo) { galHalo.rotation.y = -timeSec * 5.0; galHalo.rotation.x = timeSec * 3.0; }

            // Cosmic Gravity Pull on all minions + erase incoming enemy projectiles!
            for (const ae of enemiesList) {
              const dx = sk.x - ae.x;
              const dz = sk.z - ae.z;
              const d = Math.hypot(dx, dz);
              if (d < sk.pullRadius && d > 1.2) {
                ae.x += (dx / d) * 24.0 * dt;
                ae.z += (dz / d) * 24.0 * dt;
              }
            }
            for (let epI = enemyProjectiles.length - 1; epI >= 0; epI--) {
              const ep = enemyProjectiles[epI];
              if (Math.hypot(ep.x - sk.x, ep.z - sk.z) < 28.0) {
                createParticleBurst(ep.x, ep.y, ep.z, 0x67e8f9, 4, 0.9);
                removeAndDispose(ep.mesh);
                enemyProjectiles.splice(epI, 1);
              }
            }

            if (Math.random() < 0.90) {
              const a = Math.random() * Math.PI * 2;
              const r = 4 + Math.random() * 14;
              const cols = [0x38bdf8, 0xe879f9, 0xfde047, 0xffffff];
              createParticleBurst(sk.x + Math.cos(a) * r, gy + 4 + Math.random() * 14, sk.z + Math.sin(a) * r, cols[Math.floor(Math.random() * cols.length)], 1, 1.3);
            }

            // Rain 12 rapid Cosmic Star-Fall Beams before the Big Bang collapse!
            if (sk.beamsLeft > 0 && sk.beamAccum <= 0) {
              sk.beamAccum = 0.20;
              sk.beamsLeft -= 1;

              let tx = sk.x + (Math.random() - 0.5) * 24;
              let tz = sk.z + (Math.random() - 0.5) * 24;
              if (typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems.length > 0 && sk.beamsLeft % 3 === 0) {
                const tm = bossMechanics.hexTotems[sk.beamsLeft % bossMechanics.hexTotems.length];
                tx = tm.x; tz = tm.z;
              } else if (activeFB.length > 0) {
                const pickB = activeFB[sk.beamsLeft % activeFB.length];
                tx = pickB.x + (Math.random() - 0.5) * 4.5;
                tz = pickB.z + (Math.random() - 0.5) * 4.5;
              } else if (enemiesList.length > 0) {
                const pickE = enemiesList[Math.floor(Math.random() * enemiesList.length)];
                if (pickE) { tx = pickE.x; tz = pickE.z; }
              }
              tx = THREE.MathUtils.clamp(tx, -(WORLD_HALF - 5), WORLD_HALF - 5);
              tz = THREE.MathUtils.clamp(tz, -(WORLD_HALF - 5), WORLD_HALF - 5);
              const ty = getTerrainHeight(tx, tz);

              const starBeam = new THREE.Group();
              const bColor = sk.beamsLeft % 3 === 0 ? 0x38bdf8 : (sk.beamsLeft % 3 === 1 ? 0xe879f9 : 0xfde047);
              const innerB = new THREE.Mesh(
                new THREE.CylinderGeometry(1.5, 2.0, 44, 12, 1, true),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
              );
              innerB.position.y = 22;
              starBeam.add(innerB);
              const outerB = new THREE.Mesh(
                new THREE.CylinderGeometry(3.2, 4.0, 44, 14, 1, true),
                new THREE.MeshBasicMaterial({ color: bColor, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
              );
              outerB.position.y = 22;
              starBeam.add(outerB);
              starBeam.position.set(tx, ty, tz);
              scene.add(starBeam);
              sk.activePillars.push({ mesh: starBeam, age: 0, dur: 0.45 });

              sound.playRadiantJudgment();
              cameraState.shake = Math.max(cameraState.shake, 0.45);
              createShockwaveRing(tx, ty + 0.5, tz, bColor, 11.5);
              createParticleBurst(tx, ty + 2.0, tz, bColor, 14, 1.7);

              for (const fb of activeFB) {
                if (Math.hypot(fb.x - tx, fb.z - tz) < 12.5 + fb.hitR) {
                  if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
                    interruptGodzillaUltimate('🌌 COSMIC INTERRUPT!');
                  }
                  applyDamageToFinalBoss(fb.key, sk.beamDmg, {
                    fromPlayer: true, isUltimate: true, hexPiercePct: 0.75,
                    label: '🌟 STARFALL', color: '#67e8f9', fxColor: bColor
                  });
                }
              }
              if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
                for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
                  const tm = bossMechanics.hexTotems[t];
                  if (Math.hypot(tm.x - tx, tm.z - tz) < 13.0) damageHexTotem(tm, t, sk.beamDmg * 1.8);
                }
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                if (Math.hypot(ae.x - tx, ae.z - tz) < 12.0) {
                  ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 1.6);
                  damageEnemy(ae, k, sk.beamDmg, 0, 0, { fromPlayer: true, isDragonAttack: true, stunSec: 1.6 });
                }
              }
            }

            for (let bI = sk.activePillars.length - 1; bI >= 0; bI--) {
              const bm = sk.activePillars[bI];
              bm.age += dt;
              const p = Math.min(1, bm.age / bm.dur);
              bm.mesh.scale.set(1.2 - p * 0.75, 1, 1.2 - p * 0.75);
              bm.mesh.rotation.y += dt * 10;
              if (p >= 1) {
                removeAndDispose(bm.mesh);
                sk.activePillars.splice(bI, 1);
              }
            }
          }

          if (sk.age >= sk.duration) {
            // FINALE: SECOND MINI IMPACT FRAME + COLOSSAL 46m 720% PRISMATIC BIG BANG SUPERNOVA!!
            triggerMiniImpactFlash('#e879f9');
            sound.playVoidSingularity();
            sound.playMeteorImpact();
            if (typeof sound !== 'undefined' && sound.playUltGalaxy) sound.playUltGalaxy();
            cameraState.shake = Math.max(cameraState.shake, 2.2);

            const gy = getTerrainHeight(sk.x, sk.z);
            createShockwaveRing(sk.x, gy + 0.6, sk.z, 0xffffff, sk.bigBangRadius);
            createShockwaveRing(sk.x, gy + 1.2, sk.z, 0x38bdf8, sk.bigBangRadius * 0.85);
            createShockwaveRing(sk.x, gy + 1.8, sk.z, 0xe879f9, sk.bigBangRadius * 0.68);
            createShockwaveRing(sk.x, gy + 2.4, sk.z, 0xfde047, sk.bigBangRadius * 0.50);
            createParticleBurst(sk.x, gy + 5.5, sk.z, 0xffffff, 34, 2.8);
            createParticleBurst(sk.x, gy + 5.5, sk.z, 0x38bdf8, 30, 2.6);
            createParticleBurst(sk.x, gy + 5.5, sk.z, 0xe879f9, 30, 2.6);
            createParticleBurst(sk.x, gy + 5.5, sk.z, 0xfde047, 26, 2.4);
            spawnFloatingPopup(new THREE.Vector3(sk.x, gy + 9.0, sk.z), '🌌 BIG BANG SUPERNOVA!! (720% DMG)', '#fde047');

            for (const fb of getActiveFinalBossTargets()) {
              if (Math.hypot(fb.x - sk.x, fb.z - sk.z) < sk.bigBangRadius + fb.hitR) {
                if (fb.key === 'godzilla' && boss.state === 'ult_charge') {
                  interruptGodzillaUltimate('🌌 BIG BANG INTERRUPT!');
                }
                applyDamageToFinalBoss(fb.key, sk.bigBangDmg, {
                  fromPlayer: true, isUltimate: true, hexPiercePct: 0.80,
                  label: '🌌 BIG BANG', color: '#fde047', fxColor: 0xe879f9
                });
              }
            }
            if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
              for (let t = bossMechanics.hexTotems.length - 1; t >= 0; t--) {
                const tm = bossMechanics.hexTotems[t];
                if (Math.hypot(tm.x - sk.x, tm.z - sk.z) < sk.bigBangRadius) {
                  damageHexTotem(tm, t, sk.bigBangDmg * 2.0);
                }
              }
            }
            for (let k = enemiesList.length - 1; k >= 0; k--) {
              const ae = enemiesList[k];
              const dx = ae.x - sk.x;
              const dz = ae.z - sk.z;
              const d = Math.hypot(dx, dz);
              if (d < sk.bigBangRadius) {
                ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 4.0);
                damageEnemy(ae, k, sk.bigBangDmg, (dx / (d || 1)) * 3.0, (dz / (d || 1)) * 3.0, { fromPlayer: true, isDragonAttack: true, stunSec: 4.0 });
              }
            }

            sk.activePillars.forEach((bm) => removeAndDispose(bm.mesh));
            removeAndDispose(sk.mesh);
            elementSkillsList.splice(i, 1);
          }
        }
      }
    }

    function updateFireTrails(dt) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopLive && gameState.modalOpen);
      for (let i = fireTrailsList.length - 1; i >= 0; i--) {
        const tr = fireTrailsList[i];
        if (!pause) {
          tr.life -= dt;
          tr.tickAccum += dt;
        }
        const alphaScale = Math.max(0.15, Math.min(1, tr.life / Math.max(0.1, tr.maxLife)));
        tr.mesh.children.forEach((child, idx) => {
          if (child.material) child.material.opacity = (idx === 0 ? 0.42 : 0.32) * alphaScale;
        });

        // Rising flickering 3D flame tongues & sparks across the burning fan trail!
        if (!pause) {
          for (let fl = 0; fl < 2; fl++) {
            if (Math.random() < 0.85) {
              const a = tr.dirYaw + (Math.random() - 0.5) * tr.halfAngle * 2;
              const r = 2.5 + Math.random() * (tr.fanRange - 2.5);
              const fx = tr.ox + Math.sin(a) * r;
              const fz = tr.oz + Math.cos(a) * r;
              createParticleBurst(fx, getTerrainHeight(fx, fz) + 0.85, fz, Math.random() < 0.45 ? 0xfde047 : (Math.random() < 0.6 ? 0xf97316 : 0xef4444), 2, 1.05);
            }
          }
        }

        // Tick 50% Dragon DMG every 0.5 seconds!
        if (!pause && tr.tickAccum >= 0.5) {
          tr.tickAccum -= 0.5;
          const insideTrail = (tx, tz, pad = 0) => {
            const dx = tx - tr.ox;
            const dz = tz - tr.oz;
            const d = Math.hypot(dx, dz);
            if (d > tr.fanRange + pad) return false;
            if (d < 3.5 + pad) return true;
            const ang = Math.atan2(dx, dz);
            let diff = ang - tr.dirYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            return Math.abs(diff) <= tr.halfAngle + (pad > 0 ? 0.16 : 0);
          };

          for (const fb of getActiveFinalBossTargets()) {
            if (insideTrail(fb.x, fb.z, fb.hitR)) {
              applyDamageToFinalBoss(fb.key, tr.tickDmg, { isDot: true, label: '🔥 TRAIL', color: '#fb923c', fxColor: 0xf97316 });
            }
          }
          for (let j = enemiesList.length - 1; j >= 0; j--) {
            const e = enemiesList[j];
            if (insideTrail(e.x, e.z, 1.5)) {
              damageEnemy(e, j, tr.tickDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
            }
          }
        }

        if (tr.life <= 0) {
          removeAndDispose(tr.mesh);
          fireTrailsList.splice(i, 1);
        }
      }
    }


    function updateSkillVfx(dt) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopLive && gameState.modalOpen);
      for (let i = skillVfxList.length - 1; i >= 0; i--) {
        const fx = skillVfxList[i];
        if (!pause) fx.age += dt;
        const t = Math.min(1, fx.age / fx.duration);

        if (fx.kind === 'breath_sweep') {
          // Anchor directly to Dragon's mouth as it sweeps left -> right across the fan cone!
          const curYaw = fx.baseYaw - fx.halfAngle + t * (fx.halfAngle * 2);
          const mx = player.x + Math.sin(curYaw) * 4.8;
          const mz = player.z + Math.cos(curYaw) * 4.8;
          const my = player.y + 4.35;
          fx.mesh.position.set(mx, my, mz);
          fx.mesh.rotation.y = curYaw;

          const swell = t < 0.18 ? (t / 0.18) : (t > 0.75 ? Math.max(0.05, (1 - t) / 0.25) : 1.0);
          fx.mesh.scale.set(0.75 + swell * 0.45, 0.75 + swell * 0.45, 0.35 + Math.min(1, t * 3.0) * 0.65);

          fx.vortexRings.forEach((ring, idx) => {
            ring.rotation.z += dt * (14 + idx * 4);
            const prog = ((t * 2.4 + idx * 0.33) % 1);
            ring.position.z = 3.5 + prog * (fx.fanRange * 0.88);
            const sc = 0.55 + prog * 1.45;
            ring.scale.setScalar(sc);
            ring.material.opacity = Math.max(0, (1 - prog) * 0.85 * swell);
          });

          if (!pause && Math.random() < 0.9) {
            const r = 6 + Math.random() * (fx.fanRange * 0.78);
            const px = mx + Math.sin(curYaw) * r;
            const pz = mz + Math.cos(curYaw) * r;
            createParticleBurst(px, getTerrainHeight(px, pz) + 2.2, pz, Math.random() < 0.5 ? 0xf97316 : 0xfef08a, 3, 1.45);
          }
        } else if (fx.kind === 'roar_blast') {
          const easeOut = 1 - Math.pow(1 - t, 3);
          const curR = 1.5 + easeOut * fx.maxRadius;
          fx.mesh.position.set(player.x, player.y + 1.0, player.z);
          if (fx.dome) {
            fx.dome.scale.set(curR, curR * 0.55, curR);
            fx.dome.rotation.y += dt * 3.2;
            fx.dome.material.opacity = Math.max(0, 0.46 * (1 - t));
          }
          fx.sonicRings.forEach((torus, idx) => {
            const lag = Math.max(0, Math.min(1, (t - idx * 0.12) / (1 - idx * 0.12)));
            const rEase = 1 - Math.pow(1 - lag, 2.5);
            const trR = 1.0 + rEase * fx.maxRadius;
            torus.scale.set(trR, trR, 1.4);
            torus.position.y = 0.7 + idx * 1.1 + rEase * 1.8;
            torus.material.opacity = Math.max(0, 0.92 * (1 - lag));
          });
          fx.shards.forEach((sh) => {
            const r = 2.0 + easeOut * (fx.maxRadius * 1.02);
            sh.mesh.position.set(Math.cos(sh.ang) * r, 2.6 + Math.sin(t * Math.PI) * 1.8, Math.sin(sh.ang) * r);
            sh.mesh.material.opacity = Math.max(0, 0.95 * (1 - t));
          });
        } else if (fx.kind === 'chain_bolt') {
          if (fx.mesh.material) fx.mesh.material.opacity = Math.max(0, 1 - t);
        }

        if (fx.age >= fx.duration) {
          removeAndDispose(fx.mesh);
          skillVfxList.splice(i, 1);
        }
      }
    }

    function spawnChainLightningArc(x1, y1, z1, x2, y2, z2, colorHex = 0xfde047) {
      if (!scene) return;
      const pts = [];
      const segs = 6;
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jx = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 1.4;
        const jy = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 1.0 + 0.35;
        const jz = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 1.4;
        pts.push(new THREE.Vector3(
          x1 + (x2 - x1) * f + jx,
          y1 + (y2 - y1) * f + jy,
          z1 + (z2 - z1) * f + jz
        ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1.0 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      skillVfxList.push({ kind: 'chain_bolt', mesh: line, age: 0, duration: 0.24 });
    }

    function applyElementalOrbOnHit(proj, targetKind, hitEnemy, hitX, hitY, hitZ) {
      const elId = proj.elementId;
      if (!elId || !proj.fromPlayer) return;
      const isDragonShot = Boolean(proj.isFire);
      const orbLv = (typeof elementalOrbState !== 'undefined' && elementalOrbState.equipped && elementalOrbState.owned[elementalOrbState.equipped])
        ? elementalOrbState.owned[elementalOrbState.equipped].level
        : 1;
      const lvScale = 1 + (orbLv - 1) * 0.15;
      const isBossKind = (targetKind === 'boss' || targetKind === 'godzilla' || targetKind === 'witch' || targetKind === 'ghidorah' || targetKind === 'valdris' || targetKind === 'altar');
      const resolveBossRef = (k) => {
        if (k === 'witch') return witchBoss;
        if (k === 'ghidorah') return ghidorahBoss;
        if (k === 'valdris') return (typeof window !== 'undefined' && window.SecretBossSystem) ? window.SecretBossSystem.valdris : null;
        if (k === 'altar') return null;
        return boss;
      };

      if (elId === 'fire') {
        // FIRE ORB PASSIVE: Inflicts Burn ticking every 0.5s for 3.0s!
        createParticleBurst(hitX, hitY, hitZ, 0xf97316, 6, 0.95);
        if (isBossKind) {
          const bRef = resolveBossRef(targetKind);
          if (bRef && bRef.active) {
            bRef.burnTimer = Math.max(bRef.burnTimer || 0, 3.0);
            bRef.burnInterval = 0.5;
            bRef.burnDps = Math.max(bRef.burnDps || 0, Math.round(proj.damage * 0.16 * lvScale));
          }
        } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
          hitEnemy.burnTimer = Math.max(hitEnemy.burnTimer || 0, 3.0);
          hitEnemy.burnInterval = 0.5;
          const enemyBurn = Math.max(0.8, (isDragonShot ? proj.damage * DRAGON_VS_ENEMY_DMG_MULT : proj.damage) * 0.22 * lvScale);
          hitEnemy.burnDps = Math.max(hitEnemy.burnDps || 0, enemyBurn);
        }
      } else if (elId === 'water') {
        // WATER ORB PASSIVE: Piercing (+3) + 38% Hydro Splash + Riptide Crush (+16% Boss Burst & 2s Minion Slow)!
        const splashR = isDragonShot ? 6.8 : 5.0;
        const splashDmg = Math.max(1, proj.damage * 0.38 * lvScale);
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.35, hitZ, 0x38bdf8, splashR * 0.85);
        createParticleBurst(hitX, hitY, hitZ, 0x7dd3fc, 8, 1.0);
        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const riptideDmg = Math.round(proj.damage * 0.16 * lvScale);
          applyDamageToFinalBoss(bk, riptideDmg, { isDot: true, label: '💧 RIPTIDE', color: '#38bdf8', fxColor: 0x0ea5e9, fromPlayer: true });
        } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
          hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer || 0, 2.2);
        }
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          if (ae === hitEnemy) continue;
          if (Math.hypot(ae.x - hitX, ae.z - hitZ) < splashR) {
            ae.slowTimer = Math.max(ae.slowTimer || 0, 1.8);
            damageEnemy(ae, k, splashDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: isDragonShot });
          }
        }
      } else if (elId === 'earth') {
        // EARTH ORB PASSIVE: Heavy Knockback + Seismic Fracture (+22% Boss Crack, +35% vs Shield/Ult!) + Terra Shield every 3rd hit!
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.35, hitZ, 0xd97706, isDragonShot ? 6.2 : 4.2);
        createParticleBurst(hitX, hitY, hitZ, 0xf59e0b, 10, 1.15);
        if (isDragonShot) {
          player.earthHitCounter = (player.earthHitCounter || 0) + 1;
          if (player.earthHitCounter >= 3) {
            player.earthHitCounter = 0;
            const addSh = Math.round(8 * lvScale);
            player.terraShieldAmount = Math.min(75, (player.terraShieldAmount || 0) + addSh);
            player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 5.0);
          }
        }
        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const bonusPct = (bk === 'godzilla' && boss.active && (boss.shield > 0 || boss.state === 'ult_charge')) ? 0.35 : 0.22;
          const crackBonus = Math.round(proj.damage * bonusPct * lvScale);
          applyDamageToFinalBoss(bk, crackBonus, { isDot: true, label: '🪨 FRACTURE', color: '#fbbf24', fxColor: 0xd97706, fromPlayer: true });
        } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
          if (!(hitEnemy.earthStaggerCd > 0)) {
            hitEnemy.stunnedTimer = Math.max(hitEnemy.stunnedTimer || 0, 0.45);
            hitEnemy.earthStaggerCd = 1.6;
            spawnFloatingPopup(new THREE.Vector3(hitX, hitY + 1.1, hitZ), '🪨 KNOCKBACK!', '#fbbf24');
          }
        }
      } else if (elId === 'wind') {
        // WIND ORB PASSIVE: Wide Cyclone AoE (55%) + Gale Razor (+20% Single-Target Boss Slash) + Stacking Wind Momentum (+18% Spd/AtkSpd)!
        player.windMomentumTimer = 3.5;
        player.windMomentumStacks = Math.min(6, (player.windMomentumStacks || 0) + 1);
        const aoeR = isDragonShot ? 8.8 : 6.4;
        const aoeDmg = Math.max(1, proj.damage * 0.55 * lvScale);
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.4, hitZ, 0x34d399, aoeR);
        createParticleBurst(hitX, hitY, hitZ, 0x6ee7b7, 10, 1.2);
        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const razorDmg = Math.round(proj.damage * 0.20 * lvScale);
          applyDamageToFinalBoss(bk, razorDmg, { isDot: true, label: '🌪️ RAZOR', color: '#6ee7b7', fxColor: 0x34d399, fromPlayer: true });
        }
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          if (ae === hitEnemy) continue;
          const dx = ae.x - hitX;
          const dz = ae.z - hitZ;
          const d = Math.hypot(dx, dz);
          if (d < aoeR) {
            damageEnemy(ae, k, aoeDmg, (dx / (d || 1)) * 0.6, (dz / (d || 1)) * 0.6, { fromPlayer: true, isDot: true, isDragonAttack: isDragonShot });
          }
        }
        for (const fb of getActiveFinalBossTargets()) {
          if (targetKind === fb.key || (targetKind === 'boss' && fb.key === 'godzilla')) continue;
          if (Math.hypot(fb.x - hitX, fb.z - hitZ) < aoeR + fb.hitR) {
            applyDamageToFinalBoss(fb.key, Math.round(aoeDmg * 0.40), { isDot: true, label: '🌪️ GUST', color: '#34d399', fxColor: 0x10b981 });
          }
        }
      } else if (elId === 'lightning') {
        // LIGHTNING ORB PASSIVE: Chains to 3 nearby targets (50%) OR Overload Discharge (+32% Solo Boss Boomerang Bolt when <2 targets)!
        const chainRange = isDragonShot ? 17.0 : 14.0;
        const chainDmg = Math.max(1, proj.damage * 0.50 * lvScale);
        const candidates = [];
        for (const ae of enemiesList) {
          if (ae === hitEnemy || ae.invisibleTimer > 0) continue;
          const d = Math.hypot(ae.x - hitX, ae.z - hitZ);
          if (d < chainRange) candidates.push({ kind: 'enemy', enemy: ae, x: ae.x, y: getTerrainHeight(ae.x, ae.z) + 1.3, z: ae.z, dist: d });
        }
        for (const fb of getActiveFinalBossTargets()) {
          if (targetKind === fb.key || (targetKind === 'boss' && fb.key === 'godzilla')) continue;
          const bd = Math.hypot(fb.x - hitX, fb.z - hitZ);
          if (bd < chainRange + fb.hitR) {
            candidates.push({ kind: 'boss', bossKey: fb.key, x: fb.x, y: fb.hitY, z: fb.z, dist: bd });
          }
        }
        candidates.sort((a, b) => a.dist - b.dist);

        let prevX = hitX, prevY = hitY, prevZ = hitZ;
        const jumps = candidates.slice(0, 3);
        if (jumps.length > 0) sound.playArmorClink();
        for (const jmp of jumps) {
          spawnChainLightningArc(prevX, prevY, prevZ, jmp.x, jmp.y, jmp.z, 0xfde047);
          createParticleBurst(jmp.x, jmp.y, jmp.z, 0x818cf8, 6, 0.9);
          if (jmp.kind === 'boss') {
            applyDamageToFinalBoss(jmp.bossKey || 'godzilla', Math.round(chainDmg * 0.65), { isDot: true, label: '⚡ CHAIN', color: '#fde047', fxColor: 0xfacc15 });
          } else {
            const idx = enemiesList.indexOf(jmp.enemy);
            if (idx >= 0) {
              damageEnemy(jmp.enemy, idx, chainDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: isDragonShot });
            }
          }
          prevX = jmp.x;
          prevY = jmp.y;
          prevZ = jmp.z;
        }
        // Solo-Target Overload Discharge: if fewer than 2 arcs jumped, channel excess voltage into the primary Boss/Enemy!
        if (jumps.length < 2) {
          const overloadDmg = Math.max(1, Math.round(proj.damage * (jumps.length === 0 ? 0.32 : 0.18) * lvScale));
          spawnChainLightningArc(hitX, hitY + 12, hitZ, hitX, hitY, hitZ, 0xfde047);
          if (isBossKind) {
            const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
            applyDamageToFinalBoss(bk, overloadDmg, { isDot: true, label: '⚡ OVERLOAD', color: '#fde047', fxColor: 0xfacc15, fromPlayer: true });
          } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
            const hIdx = enemiesList.indexOf(hitEnemy);
            if (hIdx >= 0) damageEnemy(hitEnemy, hIdx, overloadDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: isDragonShot });
          }
        }
      } else if (elId === 'darkness' && isDragonShot) {
        // 🌑 DARKNESS DRAGON PASSIVE (ABYSSAL DEVOUR): 0.5s Decay (28%), 7.8m Gravity Implosion (65%), Soul Leech (+4 HP/Boss) & +25% Execute (<40% HP)!
        const impR = 7.8;
        const impDmg = Math.max(10, Math.round(proj.damage * 0.65 * lvScale));
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.4, hitZ, 0x9333ea, impR);
        createParticleBurst(hitX, hitY, hitZ, 0xf43f5e, 10, 1.25);

        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const bRef = resolveBossRef(bk);
          if (bRef && bRef.active) {
            bRef.burnTimer = Math.max(bRef.burnTimer || 0, 3.5);
            bRef.burnInterval = 0.5;
            bRef.burnDps = Math.max(bRef.burnDps || 0, Math.round(proj.damage * 0.28 * lvScale));
            healDragonHp(4);
            if (bRef.hp <= bRef.maxHp * 0.40) {
              const execDmg = Math.round(proj.damage * 0.25 * lvScale);
              applyDamageToFinalBoss(bk, execDmg, { isDot: true, label: '🌑 EXECUTE', color: '#f43f5e', fxColor: 0x9333ea, fromPlayer: true });
            }
          }
        } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
          hitEnemy.burnTimer = Math.max(hitEnemy.burnTimer || 0, 3.5);
          hitEnemy.burnInterval = 0.5;
          hitEnemy.burnDps = Math.max(hitEnemy.burnDps || 0, Math.max(2, proj.damage * DRAGON_VS_ENEMY_DMG_MULT * 0.30 * lvScale));
          healDragonHp(2);
          if (hitEnemy.hp <= hitEnemy.maxHp * 0.40) {
            const hIdx = enemiesList.indexOf(hitEnemy);
            if (hIdx >= 0) damageEnemy(hitEnemy, hIdx, Math.round(proj.damage * 0.30 * lvScale), 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
          }
        }

        // Gravity Implosion pulls nearby minions inward & blasts them!
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          if (ae === hitEnemy) continue;
          const dx = hitX - ae.x;
          const dz = hitZ - ae.z;
          const d = Math.hypot(dx, dz);
          if (d < impR) {
            ae.x += (dx / (d || 1)) * Math.min(2.8, d * 0.55);
            ae.z += (dz / (d || 1)) * Math.min(2.8, d * 0.55);
            damageEnemy(ae, k, impDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
          }
        }
      } else if (elId === 'light' && isDragonShot) {
        // ✨ LIGHT DRAGON PASSIVE (RADIANT JUDGMENT): +28% Holy True-DMG (50% Hex Pierce!) + Every 3rd hit heals +10 HP, grants +12 Aegis Shield & cleanses Wound!
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.4, hitZ, 0xfde047, 7.2);
        createParticleBurst(hitX, hitY, hitZ, 0xffffff, 10, 1.2);

        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const smiteDmg = Math.round(proj.damage * 0.28 * lvScale);
          spawnChainLightningArc(hitX, hitY + 14, hitZ, hitX, hitY, hitZ, 0xfef08a);
          applyDamageToFinalBoss(bk, smiteDmg, {
            isDot: true, hexPiercePct: 0.50,
            label: '✨ SMITE', color: '#fef08a', fxColor: 0xfde047, fromPlayer: true
          });
        }

        player.lightHitCounter = (player.lightHitCounter || 0) + 1;
        if (player.lightHitCounter >= 3) {
          player.lightHitCounter = 0;
          player.grievousTimer = 0;
          const healed = healDragonHp(Math.round(10 * lvScale), { ignoreGrievous: true });
          const addSh = Math.round(12 * lvScale);
          player.terraShieldAmount = Math.min(110, (player.terraShieldAmount || 0) + addSh);
          player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 6.0);
          createShockwaveRing(player.x, player.y + 0.6, player.z, 0xfef08a, 8.5);
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.2, player.z), `✨ RADIANT +${Math.round(healed)} HP • +${addSh} SHIELD!`, '#fef08a');

          for (let k = enemiesList.length - 1; k >= 0; k--) {
            const ae = enemiesList[k];
            if (Math.hypot(ae.x - hitX, ae.z - hitZ) < 7.5) {
              damageEnemy(ae, k, Math.round(proj.damage * 0.48 * lvScale), 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
            }
          }
        }
      } else if (elId === 'galaxy' && isDragonShot) {
        // 🌌 GALAXY DRAGON PASSIVE (COSMIC SOVEREIGNTY — DARK + LIGHT TRANSCENDENCE):
        // 9.5m Supernova Pull (75% AoE), +40% Astral Star-Lance Smite (75% Hex Pierce!),
        // +35% Execute below 45% HP, 0.5s Starlight Decay, +6 HP/Boss hit & every 3rd hit cleanses Wound + grants +22 Cosmic Shield!
        const cosR = 9.5;
        const cosAoE = Math.max(14, Math.round(proj.damage * 0.75 * lvScale));
        createShockwaveRing(hitX, getTerrainHeight(hitX, hitZ) + 0.4, hitZ, 0x38bdf8, cosR);
        createParticleBurst(hitX, hitY, hitZ, 0xe879f9, 10, 1.35);
        createParticleBurst(hitX, hitY, hitZ, 0xfde047, 6, 1.2);

        if (isBossKind) {
          const bk = targetKind === 'boss' ? 'godzilla' : targetKind;
          const bRef = resolveBossRef(bk);
          const smiteDmg = Math.round(proj.damage * 0.40 * lvScale);
          spawnChainLightningArc(hitX, hitY + 16, hitZ, hitX, hitY, hitZ, 0x67e8f9);
          applyDamageToFinalBoss(bk, smiteDmg, {
            isDot: true, hexPiercePct: 0.75,
            label: '🌌 ASTRAL', color: '#67e8f9', fxColor: 0xe879f9, fromPlayer: true
          });
          if (bRef && bRef.active) {
            bRef.burnTimer = Math.max(bRef.burnTimer || 0, 4.0);
            bRef.burnInterval = 0.5;
            bRef.burnDps = Math.max(bRef.burnDps || 0, Math.round(proj.damage * 0.34 * lvScale));
            healDragonHp(6, { ignoreGrievous: true });
            if (bRef.hp <= bRef.maxHp * 0.45) {
              const execDmg = Math.round(proj.damage * 0.35 * lvScale);
              applyDamageToFinalBoss(bk, execDmg, {
                isDot: true, hexPiercePct: 0.75,
                label: '🌌 NOVA EXEC', color: '#fde047', fxColor: 0x38bdf8, fromPlayer: true
              });
            }
          }
        } else if (hitEnemy && enemiesList.includes(hitEnemy)) {
          hitEnemy.burnTimer = Math.max(hitEnemy.burnTimer || 0, 4.0);
          hitEnemy.burnInterval = 0.5;
          hitEnemy.burnDps = Math.max(hitEnemy.burnDps || 0, Math.max(3, proj.damage * DRAGON_VS_ENEMY_DMG_MULT * 0.36 * lvScale));
          healDragonHp(3, { ignoreGrievous: true });
        }

        // Gravity Supernova Pull & Blast on nearby minions!
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          if (ae === hitEnemy) continue;
          const dx = hitX - ae.x;
          const dz = hitZ - ae.z;
          const d = Math.hypot(dx, dz);
          if (d < cosR) {
            ae.x += (dx / (d || 1)) * Math.min(3.6, d * 0.62);
            ae.z += (dz / (d || 1)) * Math.min(3.6, d * 0.62);
            damageEnemy(ae, k, cosAoE, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: true });
          }
        }

        player.galaxyHitCounter = (player.galaxyHitCounter || 0) + 1;
        if (player.galaxyHitCounter >= 3) {
          player.galaxyHitCounter = 0;
          player.grievousTimer = 0;
          const healed = healDragonHp(Math.round(14 * lvScale), { ignoreGrievous: true });
          const addSh = Math.round(22 * lvScale);
          player.terraShieldAmount = Math.min(160, (player.terraShieldAmount || 0) + addSh);
          player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 7.0);
          createShockwaveRing(player.x, player.y + 0.6, player.z, 0x67e8f9, 10.5);
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.5, player.z), `🌌 COSMIC +${Math.round(healed)} HP • +${addSh} SHIELD!`, '#67e8f9');
        }
      }
    }

    const ELEMENT_SKILL_BTN_META = {
      fire:      { icon: '☄️', label: 'METEOR',  grad: 'from-orange-500 via-red-600 to-rose-800',      title: 'Meteor Cataclysm [R] — Rains 8 giant flaming meteors + 0.5s Burn!' },
      water:     { icon: '🌊', label: 'TSUNAMI', grad: 'from-sky-400 via-blue-600 to-indigo-800',      title: 'Abyssal Tsunami [R] — Towering wave sweeps foes, clears shots & heals Dragon!' },
      earth:     { icon: '🌋', label: 'QUAKE',   grad: 'from-amber-500 via-yellow-700 to-stone-800',   title: 'Tectonic Earthquake [R] — Triple seismic quake, 3s Stun & +Terra Shield!' },
      wind:      { icon: '🌪️', label: 'TORNADO', grad: 'from-emerald-400 via-teal-600 to-emerald-900', title: 'Tempest Tornado [R] — Roaming vortex pulls & shreds enemies + eats projectiles!' },
      lightning: { icon: '🌩️', label: 'STORM',   grad: 'from-indigo-500 via-violet-600 to-amber-500',  title: 'Skybreaker Thunderstorm [R] — Rapid sky lightning strikes + chains + Boss Ult Interrupt!' },
      darkness:  { icon: '🕳️', label: 'VOID',    grad: 'from-slate-900 via-purple-800 to-rose-700',    title: 'Singularity Cataclysm [R] — 4.5s Black Hole pulls & shreds foes, heals Dragon & detonates for 520% Supernova!' },
      light:     { icon: '☀️', label: 'JUDGMENT',grad: 'from-amber-400 via-yellow-500 to-sky-400',     title: 'Seraphim Judgment [R] — 3.5s Golden Immunity, Full Cleanse + 30% HP Heal & 6 Orbital Solar Pillars (480% DMG)!' },
      galaxy:    { icon: '🌌', label: 'BIG BANG',grad: 'from-cyan-400 via-fuchsia-600 to-amber-400',   title: 'Supernova Big Bang [R] — 4.0s Cosmic Immunity, Rotating 3D Spiral Galaxy, 12 Star-Fall Beams & 46m 720% BIG BANG SUPERNOVA!!' }
    };

    let _lastDragonBtnStateKey = '';
    function getEffectiveDragonRestCd() {
      const b = getEquipmentBonuses();
      const phaseMult = getDragonBossPhaseCdrMult();
      const base = (typeof DRAGON_REST_BASE_CD !== 'undefined' ? DRAGON_REST_BASE_CD : 15.0);
      const raw = (base - (b.restCdReduce || 0) - (b.dragonSkillCdReduce || 0) * 0.40) * phaseMult;
      return Math.max(5.5, Number(raw.toFixed(2)));
    }

    function computeDragonNatureRestHeal() {
      // Balanced per-second heal tick while HOLDING [Z] rooted in place!
      const b = getEquipmentBonuses();
      let eqCount = 0;
      for (const s of EQUIPMENT_SLOTS) {
        if (equipmentState.equipped[s.key] && equipmentState.owned[equipmentState.equipped[s.key]]) eqCount++;
      }
      const artCount = (artifactState.equipped || []).length;
      const petCount = (petState.equipped || []).length;
      const lv = Math.max(1, gameState.level || 1);
      const flatTick = 10 + (lv - 1) * 1.1 + (b.restHealFlat || 0) * 0.14;
      const pctRate = 0.030 + eqCount * 0.0025 + artCount * 0.0035 + petCount * 0.002 + (b.restHealPct || 0) * 0.18;
      const pctTick = (player.dragonMaxHp || 460) * pctRate;
      const extScale = (typeof isExtremeMode === 'function' && isExtremeMode()) ? 0.80 : 1.0;
      return Math.max(8, Math.round((flatTick + pctTick) * (1 + (b.restHealMult || 0) * 0.50) * extScale));
    }

    function clearDragonRestVisual() {
      if (player.restVisualGroup) {
        if (typeof removeAndDispose === 'function') removeAndDispose(player.restVisualGroup);
        else if (scene) scene.remove(player.restVisualGroup);
        player.restVisualGroup = null;
      }
    }

    function buildDragonRestVisual() {
      clearDragonRestVisual();
      if (!scene || typeof THREE === 'undefined') return null;
      const g = new THREE.Group();
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(4.4, 5.1, 32),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.90, side: THREE.DoubleSide })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.35;
      outerRing.name = 'restOuterRing';
      g.add(outerRing);

      const floorGlow = new THREE.Mesh(
        new THREE.CircleGeometry(4.5, 28),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.y = 0.28;
      g.add(floorGlow);

      const auraHalo = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.14, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
      );
      auraHalo.rotation.x = Math.PI / 2;
      auraHalo.position.y = 2.6;
      auraHalo.name = 'restAuraHalo';
      g.add(auraHalo);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 2.4, 18, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      beam.position.y = 9.0;
      g.add(beam);

      const orbsGroup = new THREE.Group();
      orbsGroup.name = 'restOrbsGroup';
      const orbMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      const goldOrbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), k % 2 === 0 ? orbMat : goldOrbMat);
        orb.position.set(Math.cos(a) * 5.2, 2.8 + Math.sin(k * 2) * 0.8, Math.sin(a) * 5.2);
        orbsGroup.add(orb);
      }
      g.add(orbsGroup);

      const gy = getTerrainHeight(player.x, player.z);
      g.position.set(player.x, gy, player.z);
      scene.add(g);
      player.restVisualGroup = g;
      return g;
    }

    function startDragonNatureRest() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (!gameState.started || !gameState.isDragon || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      if (player.isResting || player.dragonRestCd > 0 || player.stunTimer > 0) return;

      player.isResting = true;
      player.restChannelMax = typeof DRAGON_REST_TICK_SEC !== 'undefined' ? DRAGON_REST_TICK_SEC : 1.0;
      player.restChannelTimer = 1.0; // Non-zero flag roots movement/hop/attack & enables Rest Poise DR!
      player.restPulseAccum = 0;
      player.restHealedSoFar = 0;
      player.vx = 0;
      player.vz = 0;

      buildDragonRestVisual();
      if (typeof sound.playNatureRestStart === 'function') sound.playNatureRestStart();
      else sound.playPowerup();
      createShockwaveRing(player.x, player.y + 0.5, player.z, 0x34d399, 8.5);
      updateDragonSkillButtonsUI();
    }

    function stopDragonNatureRest(applyCooldown = true) {
      if (!player.isResting && player.restChannelTimer <= 0) return;
      const hadHealed = player.restHealedSoFar || 0;
      player.isResting = false;
      player.restChannelTimer = 0;
      player.restPulseAccum = 0;
      clearDragonRestVisual();
      if (applyCooldown) {
        const relCd = typeof DRAGON_REST_RELEASE_CD !== 'undefined' ? DRAGON_REST_RELEASE_CD : 1.0;
        player.dragonRestCd = Math.max(player.dragonRestCd || 0, relCd);
      }
      if (hadHealed > 0 && typeof sound.playNatureRestComplete === 'function') {
        sound.playNatureRestComplete();
      }
      updateDragonSkillButtonsUI();
    }

    function castDragonNatureRest() {
      startDragonNatureRest();
    }

    function updateDragonNatureRest(dt, timeSec) {
      const coopDown = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      const holdingZ = Boolean(input && ((input.keys && input.keys['KeyZ']) || input.restHeld));
      const canHold = gameState.started && gameState.isDragon && !gameState.gameOver && !gameState.victory && !gameState.modalOpen && !coopDown && player.stunTimer <= 0;

      if (holdingZ && canHold) {
        if (!player.isResting && player.dragonRestCd <= 0) {
          startDragonNatureRest();
        }
      } else if (player.isResting) {
        stopDragonNatureRest(true);
        return;
      }

      if (!player.isResting) {
        if (player.restVisualGroup) clearDragonRestVisual();
        player.restChannelTimer = 0;
        return;
      }

      // Stay rooted while holding [Z]; accumulate full 1.0s intervals for each balanced heal tick!
      const tickSec = typeof DRAGON_REST_TICK_SEC !== 'undefined' ? DRAGON_REST_TICK_SEC : 1.0;
      player.restChannelTimer = tickSec;
      player.restPulseAccum += dt;
      const cycleProg = Math.min(1, player.restPulseAccum / tickSec);

      if (player.restVisualGroup) {
        const gy = getTerrainHeight(player.x, player.z);
        player.restVisualGroup.position.set(player.x, gy, player.z);
        const halo = player.restVisualGroup.getObjectByName('restAuraHalo');
        if (halo) {
          halo.rotation.z = timeSec * 4.5;
          halo.position.y = 2.0 + Math.sin(timeSec * 5.0) * 0.55;
        }
        const orbs = player.restVisualGroup.getObjectByName('restOrbsGroup');
        if (orbs) {
          orbs.rotation.y = timeSec * 4.2;
          const pullScale = Math.max(0.32, 1.05 - cycleProg * 0.65);
          orbs.scale.set(pullScale, 1.0, pullScale);
        }
      }

      if (Math.random() < 0.65) {
        const a = Math.random() * Math.PI * 2;
        const r = 4.2 + Math.random() * 5.5;
        const sx = player.x + Math.cos(a) * r;
        const sz = player.z + Math.sin(a) * r;
        const sy = getTerrainHeight(sx, sz) + 0.6 + Math.random() * 1.2;
        createParticleBurst(sx, sy, sz, Math.random() < 0.65 ? 0x4ade80 : 0xfef08a, 1, 0.85);
      }

      if (player.restPulseAccum >= tickSec) {
        player.restPulseAccum -= tickSec;
        const tickHeal = computeDragonNatureRestHeal();
        const gained = healDragonHp(tickHeal, { restEfficiency: true });
        player.restHealedSoFar = (player.restHealedSoFar || 0) + gained;
        if (typeof sound.playNatureRestTick === 'function') sound.playNatureRestTick();
        createShockwaveRing(player.x, player.y + 0.6, player.z, 0x4ade80, 7.5);
        spawnFloatingPopup(
          new THREE.Vector3(player.x, player.y + 5.2, player.z),
          gained > 0.5 ? `🌿 +${Math.round(gained)} HP` : '🌿 FULL HP',
          '#86efac'
        );
      }
    }

    function updateDragonSkillButtonsUI() {
      const bBtn = document.getElementById('btn-dragon-breath');
      const rBtn = document.getElementById('btn-dragon-roar');
      const bLbl = document.getElementById('dragon-breath-label');
      const rLbl = document.getElementById('dragon-roar-label');
      if (!bBtn || !rBtn || !bLbl || !rLbl) return;

      const elBtn = document.getElementById('btn-dragon-element-skill');
      const elIcon = document.getElementById('dragon-el-icon');
      const elLbl = document.getElementById('dragon-el-label');
      const restBtn = document.getElementById('btn-dragon-rest');
      const restLbl = document.getElementById('dragon-rest-label');
      const eqOrb = (gameState.isDragon && typeof getActiveElementalOrb === 'function') ? getActiveElementalOrb() : null;
      const resting = player.isResting ? 1 : 0;
      const bTxt = player.dragonBreathCd > 0 ? `${player.dragonBreathCd.toFixed(1)}s` : 'CATACLYSM';
      const rTxt = player.dragonRoarCd > 0 ? `${player.dragonRoarCd.toFixed(1)}s` : 'ROAR';
      const eTxt = !eqOrb ? '' : (player.dragonElementCd > 0 ? `${player.dragonElementCd.toFixed(1)}s` : (ELEMENT_SKILL_BTN_META[eqOrb.element] || ELEMENT_SKILL_BTN_META.fire).label);
      const zRemTick = Math.max(0.1, (typeof DRAGON_REST_TICK_SEC !== 'undefined' ? DRAGON_REST_TICK_SEC : 1.0) - (player.restPulseAccum || 0));
      const zTxt = resting ? `HOLDING (${zRemTick.toFixed(1)}s)` : (player.dragonRestCd > 0 ? `${player.dragonRestCd.toFixed(1)}s` : 'HOLD REST');
      const para = player.paralyzeTimer > 0 ? 1 : 0;
      const stateKey = `${gameState.isDragon ? 1 : 0}|${para}|${resting}|${bTxt}|${rTxt}|${eqOrb ? eqOrb.element : ''}|${eTxt}|${zTxt}`;
      if (stateKey === _lastDragonBtnStateKey) return;
      _lastDragonBtnStateKey = stateKey;

      if (!gameState.isDragon) {
        bBtn.classList.add('hidden');
        rBtn.classList.add('hidden');
        if (elBtn) elBtn.classList.add('hidden');
        if (restBtn) restBtn.classList.add('hidden');
        return;
      }
      bBtn.classList.remove('hidden');
      rBtn.classList.remove('hidden');
      if (restBtn) restBtn.classList.remove('hidden');

      bBtn.disabled = player.dragonBreathCd > 0 || para === 1 || resting === 1;
      bLbl.textContent = bTxt;
      rBtn.disabled = player.dragonRoarCd > 0 || para === 1 || resting === 1;
      rLbl.textContent = rTxt;
      if (restBtn && restLbl) {
        restBtn.disabled = player.dragonRestCd > 0 && resting === 0;
        restLbl.textContent = zTxt;
      }

      if (elBtn && elIcon && elLbl) {
        if (!eqOrb) {
          elBtn.classList.add('hidden');
        } else {
          const meta = ELEMENT_SKILL_BTN_META[eqOrb.element] || ELEMENT_SKILL_BTN_META.fire;
          const nextCls = `btn-cartoon rounded-2xl bg-gradient-to-b ${meta.grad} border-2 border-yellow-200 px-3 py-2 font-display font-bold text-white text-xs flex items-center gap-1 ${player.dragonElementCd <= 0 && para === 0 ? 'element-skill-ready' : ''}`;
          if (elBtn.className !== nextCls) elBtn.className = nextCls;
          elBtn.title = meta.title;
          elIcon.textContent = meta.icon;
          elBtn.disabled = player.dragonElementCd > 0 || para === 1;
          elLbl.textContent = eTxt;
        }
      }
    }


