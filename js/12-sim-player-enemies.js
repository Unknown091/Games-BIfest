    'use strict';

    /* =========================================================================
       13. MAIN SIMULATION UPDATES (PLAYER, ENEMIES, GODZILLA, PROJECTILES)
       ========================================================================= */
    function triggerClassCooldownPassive(classId, b) {
      const refDmg = gameState.isDragon ? getDragonBaseAttackDamage() : getWormDamage();
      const findNearestTarget = (maxRange) => {
        let best = null;
        let bestD = maxRange;
        for (let idx = 0; idx < enemiesList.length; idx++) {
          const en = enemiesList[idx];
          if (en.invisibleTimer > 0) continue;
          const d = Math.hypot(en.x - player.x, en.z - player.z);
          if (d < bestD) { bestD = d; best = { kind: 'enemy', enemy: en, index: idx, x: en.x, z: en.z, dist: d }; }
        }
        for (const fb of getActiveFinalBossTargets()) {
          const bd = Math.hypot(fb.x - player.x, fb.z - player.z);
          if (bd < Math.max(maxRange, 44) && (!best || bd < bestD + 6)) {
            bestD = bd;
            best = { kind: 'boss', bossKey: fb.key, ref: fb.ref, x: fb.x, y: fb.y, z: fb.z, dist: bd };
          }
        }
        return best;
      };

      if (classId === 'ranger' && b.rangerHomingCount > 0) {
        const tgt = findNearestTarget(38);
        if (!tgt) return false;
        const count = b.rangerHomingCount;
        const arrowDmg = Math.max(1, Math.round(refDmg * (gameState.isDragon ? b.rangerHomingMult * 0.72 : b.rangerHomingMult)));
        sound.playSpit();
        for (let k = 0; k < count; k++) {
          const spread = (k - (count - 1) / 2) * 0.34;
          const ang = Math.atan2(tgt.x - player.x, tgt.z - player.z) + spread;
          const sx = Math.sin(ang);
          const sz = Math.cos(ang);
          const mesh = new THREE.Mesh(
            new THREE.ConeGeometry(gameState.isDragon ? 0.55 : 0.32, gameState.isDragon ? 1.8 : 1.1, 6).rotateX(Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x34d399 })
          );
          const ox = player.x + sx * 2.0;
          const oy = player.y + (gameState.isDragon ? 3.4 : 1.2);
          const oz = player.z + sz * 2.0;
          mesh.position.set(ox, oy, oz);
          scene.add(mesh);
          playerProjectiles.push({
            mesh, x: ox, y: oy, z: oz,
            vx: sx * 38, vz: sz * 38,
            damage: arrowDmg,
            radius: gameState.isDragon ? 1.8 : 1.0,
            life: 2.1,
            isFire: gameState.isDragon,
            isHoming: true,
            isRangerMissile: true,
            fromPlayer: true,
            isCrit: false
          });
        }
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), `🏹 WIND VOLLEY ×${count}!`, '#34d399');
        return true;
      }

      if (classId === 'assassin' && b.assassinAmbushMult > 0) {
        // BUFFED SHADOW AMBUSH: Chains 3 (or 4 Ascended) Guaranteed-Crit Shadow Slashes across nearby enemies or stacks onto Godzilla!
        const slashCount = b.assassinAmbushHits || 3;
        const extraPierce = b.assassinAmbushPierce || 0.50;
        const candidates = [];
        for (let idx = 0; idx < enemiesList.length; idx++) {
          const en = enemiesList[idx];
          if (en.invisibleTimer > 0) continue;
          const d = Math.hypot(en.x - player.x, en.z - player.z);
          if (d < 34) candidates.push({ kind: 'enemy', enemy: en, x: en.x, z: en.z, dist: d });
        }
        candidates.sort((a, b2) => a.dist - b2.dist);
        for (const fb of getActiveFinalBossTargets()) {
          const bd = Math.hypot(fb.x - player.x, fb.z - player.z);
          if (bd < 48) {
            candidates.unshift({ kind: 'boss', bossKey: fb.key, ref: fb.ref, x: fb.x, y: fb.y, z: fb.z, dist: bd });
          }
        }
        if (candidates.length === 0) return false;

        const hitDmg = Math.max(3, Math.round(refDmg * b.assassinAmbushMult));
        player.killSpeedTimer = Math.max(player.killSpeedTimer, runBuildState.blessingUnlocked ? 2.6 : 2.2);
        sound.playSwordSlash();
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0xa855f7, 7.0);

        let ambushKills = 0;
        for (let s = 0; s < slashCount; s++) {
          const pick = candidates[s % candidates.length];
          if (pick.kind === 'boss') {
            if (!pick.ref || !pick.ref.active) continue;
            recordClassProgress('crit', 1);
            createShockwaveRing(pick.ref.x, pick.ref.y + 1.5 + s * 0.4, pick.ref.z, 0xc084fc, 8.5);
            createParticleBurst(pick.ref.x + (Math.random() - 0.5) * 4, pick.ref.y + 6 + s, pick.ref.z + (Math.random() - 0.5) * 4, 0xa855f7, 12, 1.4);
            applyDamageToFinalBoss(pick.bossKey || 'godzilla', hitDmg, { fromPlayer: true, label: `🗡️ AMBUSH #${s + 1}`, color: '#e9d5ff', fxColor: 0xa855f7 });
          } else {
            const curIdx = enemiesList.indexOf(pick.enemy);
            if (curIdx < 0) continue;
            const en = pick.enemy;
            // Apply bonus Armor Pierce by scaling damage up if enemy wears Iron Armor
            const pierceBonus = en.hasArmor ? (1 + 0.25 * extraPierce) : 1.0;
            const finalSlash = Math.max(3, Math.round(hitDmg * pierceBonus));
            const ty = getTerrainHeight(en.x, en.z) + 1.4;
            createShockwaveRing(en.x, ty - 1.0, en.z, 0xa855f7, 5.2);
            createParticleBurst(en.x, ty, en.z, 0xc084fc, 14, 1.4);
            spawnFloatingPopup(new THREE.Vector3(en.x, ty + 1.5 + s * 0.35, en.z), `🗡️ AMBUSH -${finalSlash}!`, '#e9d5ff');
            const prevLen = enemiesList.length;
            damageEnemy(en, curIdx, finalSlash, 0, 0, { fromPlayer: true, isCrit: true, isDragonAttack: gameState.isDragon });
            if (enemiesList.length < prevLen) ambushKills++;
          }
        }
        // Ascended Assassin Bonus: Kills from Shadow Ambush refund -1.5s off Dragon Ult Cooldowns!
        if (runBuildState.blessingUnlocked && ambushKills > 0 && gameState.isDragon) {
          const refund = ambushKills * 1.5;
          player.dragonBreathCd = Math.max(0, player.dragonBreathCd - refund);
          player.dragonRoarCd = Math.max(0, player.dragonRoarCd - refund);
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.6, player.z), `🗡️ SHADOW RESET -${refund.toFixed(1)}s ULT CD!`, '#d8b4fe');
        }
        return true;
      }

      if (classId === 'thief' && b.thiefSnatchCoins > 0) {
        // BUFFED GOLDEN SNATCH: Vacuums coins within 24m, steals +8/+16 Coins & hurls Golden Coin Blades scaling with held gold!
        let pulled = 0;
        for (const c of coinsList) {
          if (c.pickupDelay <= 0 && Math.hypot(c.x - player.x, c.z - player.z) < 24) {
            c.x = THREE.MathUtils.lerp(c.x, player.x, 0.78);
            c.z = THREE.MathUtils.lerp(c.z, player.z, 0.78);
            pulled++;
          }
        }
        const targets = [];
        for (let idx = 0; idx < enemiesList.length; idx++) {
          const en = enemiesList[idx];
          if (en.invisibleTimer > 0) continue;
          const d = Math.hypot(en.x - player.x, en.z - player.z);
          if (d < 34) targets.push({ kind: 'enemy', enemy: en, x: en.x, z: en.z, dist: d });
        }
        targets.sort((a, b2) => a.dist - b2.dist);
        for (const fb of getActiveFinalBossTargets()) {
          const bd = Math.hypot(fb.x - player.x, fb.z - player.z);
          if (bd < 48) {
            targets.unshift({ kind: 'boss', bossKey: fb.key, ref: fb.ref, x: fb.x, y: fb.y, z: fb.z, dist: bd });
          }
        }
        if (targets.length === 0 && pulled === 0) return false;

        const stealAmt = b.thiefSnatchCoins;
        modifyCoins(stealAmt);
        sound.playCoin();
        createShockwaveRing(player.x, player.y + 0.4, player.z, 0xfacc15, 13.0);
        createParticleBurst(player.x, player.y + 2.0, player.z, 0xfde047, 16, 1.3);

        // SURPRISE: Golden Coin-Blade Barrage (up to 3 targets, +1% bonus DMG per 25 Coins held, up to +120%!)
        const goldBladeMult = 1 + Math.min(1.20, Math.floor(Math.max(0, gameState.coins) / 25) * 0.01);
        const bladeDmg = Math.max(2, Math.round(refDmg * (b.thiefBladeMult || 1.60) * goldBladeMult));
        const strikeList = targets.slice(0, 3);
        for (const t of strikeList) {
          if (t.kind === 'boss') {
            if (!t.ref || !t.ref.active) continue;
            createParticleBurst(t.ref.x, t.ref.y + 6.0, t.ref.z, 0xfacc15, 14, 1.35);
            applyDamageToFinalBoss(t.bossKey || 'godzilla', bladeDmg, { fromPlayer: true, label: '🪙 COIN BLADE', color: '#fde047', fxColor: 0xfacc15 });
          } else {
            const curIdx = enemiesList.indexOf(t.enemy);
            if (curIdx < 0) continue;
            const en = t.enemy;
            const ty = getTerrainHeight(en.x, en.z) + 1.3;
            createParticleBurst(en.x, ty, en.z, 0xfacc15, 10, 1.2);
            spawnFloatingPopup(new THREE.Vector3(en.x, ty + 1.2, en.z), `🪙 BLADE -${bladeDmg}!`, '#fde047');
            damageEnemy(en, curIdx, bladeDmg, 0, 0, { fromPlayer: true, isDragonAttack: gameState.isDragon });
          }
        }

        spawnFloatingPopup(
          new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z),
          `💰 GOLDEN SNATCH +${stealAmt} 🪙!`,
          '#fde047'
        );
        return true;
      }

      if (classId === 'mage' && (b.mageSpiritBombMult > 0 || b.mageMeteorMult > 0)) {
        const tgt = findNearestTarget(42);
        if (!tgt) return false;
        const bombMult = b.mageSpiritBombMult || b.mageMeteorMult || 3.4;
        const bombRad = (b.mageSpiritBombRadius || 14.0) + Math.min(4.5, Math.max(0, (gameState.level || 1) - 1) * 0.25);
        const mDmg = Math.max(4, Math.round(refDmg * bombMult));
        const dxB = tgt.x - player.x;
        const dzB = tgt.z - player.z;
        const dB = Math.hypot(dxB, dzB) || 1;
        const sx = dxB / dB, sz = dzB / dB;

        const bombG = new THREE.Group();
        const coreB = new THREE.Mesh(
          new THREE.SphereGeometry(gameState.isDragon ? 1.55 : 0.95, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0x86efac })
        );
        const shellB = new THREE.Mesh(
          new THREE.SphereGeometry(gameState.isDragon ? 2.25 : 1.38, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.62 })
        );
        const ringB = new THREE.Mesh(
          new THREE.TorusGeometry(gameState.isDragon ? 2.6 : 1.55, 0.14, 6, 22),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.88 })
        );
        bombG.add(coreB);
        bombG.add(shellB);
        bombG.add(ringB);

        const ox = player.x + sx * (gameState.isDragon ? 4.2 : 1.8);
        const oy = player.y + (gameState.isDragon ? 4.4 : 1.8);
        const oz = player.z + sz * (gameState.isDragon ? 4.2 : 1.8);
        bombG.position.set(ox, oy, oz);
        scene.add(bombG);

        if (typeof sound.playSpiritBomb === 'function') sound.playSpiritBomb();
        else sound.playBossBeam();
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 5.6 : 2.6), player.z), '🟢🔮 NATURE SPIRIT BOMB!!', '#6ee7b7');

        playerProjectiles.push({
          mesh: bombG, x: ox, y: oy, z: oz,
          vx: sx * (gameState.isDragon ? 32 : 24), vz: sz * (gameState.isDragon ? 32 : 24),
          damage: mDmg,
          radius: gameState.isDragon ? 2.8 : 1.8,
          life: 1.55,
          maxLife: 1.55,
          isFire: gameState.isDragon,
          isHoming: true,
          isSpiritBomb: true,
          spiritBombRadius: bombRad,
          spiritBombSlow: runBuildState.blessingUnlocked ? 4.0 : 3.5,
          fromPlayer: true,
          isCrit: false
        });
        return true;
      }

      if (classId === 'berserker' && b.berserkSurgeMult > 0) {
        // TRUE MISSING-HP BLOODRAGE SURGE: Lower HP = Bigger Bloodwave & Massive Lifesteal!
        const surgeR = b.berserkSurgeRadius || 15.0;
        const missFracB = gameState.isDragon && player.dragonMaxHp > 0
          ? Math.max(0, Math.min(0.90, 1 - (player.dragonHp / player.dragonMaxHp)))
          : Math.max(0, Math.min(0.75, (100 - Math.max(0, gameState.coins)) / 120));
        const isLowLife = missFracB >= 0.35;
        const rageBoost = 1 + missFracB * (runBuildState.blessingUnlocked ? 1.25 : 0.95);
        const sDmg = Math.max(3, Math.round(refDmg * b.berserkSurgeMult * rageBoost));
        const stunSec = b.berserkSurgeStun || 0.9;
        player.frenzyTimer = Math.max(player.frenzyTimer, runBuildState.blessingUnlocked ? 5.0 : 4.5);

        sound.playBossRoar();
        cameraState.shake = Math.max(cameraState.shake, 0.55);
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0xf43f5e, surgeR);
        createShockwaveRing(player.x, player.y + 1.0, player.z, 0xf97316, surgeR * 0.72);
        createParticleBurst(player.x, player.y + 2.0, player.z, 0xe11d48, 28, 1.75);

        let hitAny = false;
        for (const fb of getActiveFinalBossTargets()) {
          if (Math.hypot(fb.x - player.x, fb.z - player.z) < surgeR + fb.hitR) {
            hitAny = true;
            if (b.berserkSurgeBurn) {
              fb.ref.burnTimer = 4.5;
              fb.ref.burnDps = Math.max(fb.ref.burnDps || 0, Math.round(refDmg * 0.45));
            }
            applyDamageToFinalBoss(fb.key, sDmg, { fromPlayer: true, label: isLowLife ? '🪓 MAX BLOODRAGE' : '🪓 BLOODRAGE', color: '#fb7185', fxColor: 0xe11d48 });
          }
        }
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          const dx = ae.x - player.x;
          const dz = ae.z - player.z;
          const d = Math.hypot(dx, dz);
          if (d < surgeR) {
            hitAny = true;
            ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, stunSec);
            if (b.berserkSurgeBurn) {
              ae.burnTimer = 4.0;
              ae.burnDps = Math.max(ae.burnDps || 0, Math.max(1, getWormDamage() * 0.35));
            }
            damageEnemy(ae, k, sDmg, (dx / (d || 1)) * 2.2, (dz / (d || 1)) * 2.2, { fromPlayer: true, isDragonAttack: gameState.isDragon });
          }
        }

        // Sustain Reward: Heals +12/+20 Dragon HP (or +4/+8 Blood-Leech Coins in Worm form if it struck foes!)
        let sustainTag = '';
        if (gameState.isDragon && player.dragonHp < player.dragonMaxHp) {
          const rawLeech = Math.round((b.berserkSurgeHeal || 24) * (1 + missFracB * 1.45));
          const heal = healDragonHp(rawLeech);
          sustainTag = ` +${Math.round(heal)} HP`;
        } else if (!gameState.isDragon && hitAny && b.berserkSurgeCoins > 0) {
          modifyCoins(b.berserkSurgeCoins);
          sustainTag = ` +${b.berserkSurgeCoins} 🪙`;
        }
        spawnFloatingPopup(
          new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z),
          `🪓 BLOODRAGE SURGE${sustainTag}!`,
          '#fb7185'
        );
        return true;
      }

      if (classId === 'gambler' && b.gamblerDicePower > 0) {
        const roll = Math.floor(Math.random() * 4);
        const pwr = b.gamblerDicePower;
        sound.playPowerup();
        createParticleBurst(player.x, player.y + 2.0, player.z, 0xfacc15, 14, 1.2);
        if (roll === 0) {
          const cGain = pwr === 2 ? 16 : 8;
          modifyCoins(cGain);
          let healTag = '';
          if (gameState.isDragon) {
            const hAmt = healDragonHp(pwr === 2 ? 48 : 28);
            healTag = ` +${Math.round(hAmt)} HP`;
          }
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), `🎲 DICE: +${cGain} 🪙${healTag}!`, '#fde047');
        } else if (roll === 1) {
          const gGain = pwr === 2 ? 2 : 1;
          modifyGems(gGain);
          sound.playGemGain();
          if (gameState.isDragon) {
            const tgt = findNearestTarget(46);
            const laserDmg = Math.max(12, Math.round(refDmg * (pwr === 2 ? 4.2 : 2.9)));
            if (tgt && tgt.kind === 'boss') {
              spawnChainLightningArc(player.x, player.y + 4.0, player.z, tgt.x, tgt.y + 5.5, tgt.z, 0x38bdf8);
              applyDamageToFinalBoss(tgt.bossKey || 'godzilla', laserDmg, { fromPlayer: true, label: '💎 LASER', color: '#38bdf8', fxColor: 0x38bdf8 });
            } else if (tgt) {
              damageEnemy(tgt.enemy, tgt.index, laserDmg, 0, 0, { fromPlayer: true, isCrit: true, isDragonAttack: true });
            }
          }
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), `🎲 DICE: +${gGain} 💎${gameState.isDragon ? ' + LASER' : ''}!`, '#38bdf8');
        } else if (roll === 2) {
          const ovSec = pwr === 2 ? 6.0 : 4.5;
          player.lightningTimer = Math.max(player.lightningTimer, ovSec);
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), `🎲 DICE: ⚡ OVERCHARGE (${ovSec}s)!`, '#38bdf8');
        } else {
          const tgt = findNearestTarget(46);
          const boltDmg = Math.max(6, Math.round(refDmg * (pwr === 2 ? 5.6 : 3.9)));
          if (tgt && tgt.kind === 'boss') {
            spawnChainLightningArc(player.x, player.y + 4.0, player.z, tgt.x, tgt.y + 5.5, tgt.z, 0xfde047);
            applyDamageToFinalBoss(tgt.bossKey || 'godzilla', boltDmg, { fromPlayer: true, isUltimate: true, label: '🎲 JACKPOT', color: '#fde047', fxColor: 0xfacc15 });
          } else if (tgt) {
            damageEnemy(tgt.enemy, tgt.index, boltDmg, 0, 0, { fromPlayer: true, isCrit: true, isDragonAttack: gameState.isDragon });
          }
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.8 : 2.3), player.z), '🎲 DICE: 💥 JACKPOT BOLT!', '#f0abfc');
        }
        return true;
      }

      if (classId === 'alchemist' && b.alchemistFlaskMult > 0) {
        const tgt = findNearestTarget(42);
        if (!tgt) return false;
        const fRad = runBuildState.blessingUnlocked ? 11.0 : 9.5;
        const fDmg = Math.max(3, Math.round(refDmg * b.alchemistFlaskMult));
        const fx = tgt.x;
        const fz = tgt.z;
        const fy = getTerrainHeight(fx, fz) + 0.5;
        sound.playPoisonTick();
        createShockwaveRing(fx, fy, fz, 0x84cc16, fRad);
        createParticleBurst(fx, fy + 1.2, fz, 0xa3e635, 22, 1.45);
        for (const fb of getActiveFinalBossTargets()) {
          if (Math.hypot(fb.x - fx, fb.z - fz) < fRad + fb.hitR) {
            fb.ref.poisonTimer = 7.5;
            fb.ref.poisonDps = Math.max(fb.ref.poisonDps || 0, Math.round(fDmg * 0.62));
            applyDamageToFinalBoss(fb.key, fDmg, { fromPlayer: true, label: '🧪 ELIXIR VENOM', color: '#bef264', fxColor: 0x84cc16 });
          }
        }
        for (let k = enemiesList.length - 1; k >= 0; k--) {
          const ae = enemiesList[k];
          if (Math.hypot(ae.x - fx, ae.z - fz) < fRad) {
            ae.slowTimer = Math.max(ae.slowTimer || 0, 3.5);
            ae.poisonTimer = 6.5;
            ae.poisonDps = Math.max(ae.poisonDps || 0, Math.max(1, getWormDamage() * 0.45));
            damageEnemy(ae, k, fDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: gameState.isDragon });
          }
        }
        let healLabel = '🧪 PLAGUE ELIXIR!';
        if (gameState.isDragon && b.alchemistFlaskHeal > 0) {
          const hAmt = healDragonHp(b.alchemistFlaskHeal, { restEfficiency: true });
          player.grievousTimer = Math.max(0, (player.grievousTimer || 0) - 1.5);
          healLabel = `🧪 ELIXIR +${Math.round(hAmt)} HP!`;
        }
        spawnFloatingPopup(new THREE.Vector3(fx, fy + 2.5, fz), healLabel, '#bef264');
        return true;
      }

      return false;
    }

    function updatePlayer(dt, timeSec) {
      const coopMatchOver = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const coopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !coopMatchOver);
      const isDowned = Boolean(coopLive && window.CoopMultiplayer.myDowned);
      // In Co-op, time/cooldowns/debuffs NEVER stop when opening Gacha/Gear! Only WASD/attack input pauses while clicking UI.
      const canMove = gameState.started && !gameState.gameOver && !gameState.victory && !coopMatchOver && (coopLive || !gameState.modalOpen);
      const canControl = gameState.started && !gameState.gameOver && !gameState.victory && !coopMatchOver && !gameState.modalOpen && !isDowned;

      if (player.hopCooldown > 0) player.hopCooldown = Math.max(0, player.hopCooldown - dt);
      if (player.hopTimer > 0) {
        player.hopTimer = Math.max(0, player.hopTimer - dt);
        player.wasHopping = true;
      } else if (player.wasHopping) {
        player.wasHopping = false;
        if (!gameState.isDragon && canMove) {
          if (typeof sound.playWormLand === 'function') sound.playWormLand();
          createParticleBurst(player.x, player.y + 0.15, player.z, 0xbbf7d0, 5, 0.55);
        }
      }
      if (player.twirlTimer > 0) player.twirlTimer = Math.max(0, player.twirlTimer - dt);
      if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt);
      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.aegisTimer > 0 && canMove) player.aegisTimer = Math.max(0, player.aegisTimer - dt);
      if (player.dragonBreathCd > 0 && canMove) player.dragonBreathCd = Math.max(0, player.dragonBreathCd - dt);
      if (player.dragonRoarCd > 0 && canMove) player.dragonRoarCd = Math.max(0, player.dragonRoarCd - dt);
      if (player.dragonElementCd > 0 && canMove) player.dragonElementCd = Math.max(0, player.dragonElementCd - dt);
      if (player.dragonRestCd > 0 && canMove) player.dragonRestCd = Math.max(0, player.dragonRestCd - dt);
      if (player.rangerMomentumTimer > 0 && canMove) {
        player.rangerMomentumTimer = Math.max(0, player.rangerMomentumTimer - dt);
        if (player.rangerMomentumTimer <= 0) player.rangerMomentumStacks = 0;
      }
      if (canMove && typeof updateDragonNatureRest === 'function') {
        updateDragonNatureRest(dt, timeSec);
      }
      if (player.terraShieldTimer > 0 && canMove) {
        player.terraShieldTimer = Math.max(0, player.terraShieldTimer - dt);
        if (player.terraShieldTimer <= 0) player.terraShieldAmount = 0;
      }
      if (player.windMomentumTimer > 0 && canMove) {
        player.windMomentumTimer = Math.max(0, player.windMomentumTimer - dt);
        if (player.windMomentumTimer <= 0) player.windMomentumStacks = 0;
      }
      if (!gameState.isDragon) {
        player.grievousTimer = 0;
        player.exposedTimer = 0;
        player.exposedStacks = 0;
        player.counterSurgeTimer = 0;
        player.seraphimInvulnTimer = 0;
      } else if (canMove) {
        if (player.grievousTimer > 0) player.grievousTimer = Math.max(0, player.grievousTimer - dt);
        if (player.exposedTimer > 0) {
          player.exposedTimer = Math.max(0, player.exposedTimer - dt);
          if (player.exposedTimer <= 0) player.exposedStacks = 0;
        }
        if (player.counterSurgeTimer > 0) player.counterSurgeTimer = Math.max(0, player.counterSurgeTimer - dt);
        if (player.seraphimInvulnTimer > 0) {
          player.seraphimInvulnTimer = Math.max(0, player.seraphimInvulnTimer - dt);
          if (Math.random() < 0.45) createParticleBurst(player.x + (Math.random() - 0.5) * 3, player.y + 3.2, player.z + (Math.random() - 0.5) * 3, 0xfef08a, 1, 0.75);
        }
      }
      const gBadge = document.getElementById('badge-grievous');
      const gTime = document.getElementById('grievous-time');
      if (gBadge && gTime) {
        if (gameState.isDragon && player.grievousTimer > 0) {
          gBadge.classList.remove('hidden');
          const lblSpan = gBadge.children[1];
          if (lblSpan) lblSpan.textContent = (typeof isExtremeMode === 'function' && isExtremeMode()) ? 'WOUND -65% HEAL' : 'WOUND -50% HEAL';
          gTime.textContent = `${player.grievousTimer.toFixed(1)}s`;
        } else {
          gBadge.classList.add('hidden');
        }
      }
      const eBadge = document.getElementById('badge-exposed');
      const eTxt = document.getElementById('exposed-text');
      const eTime = document.getElementById('exposed-time');
      if (eBadge && eTxt && eTime) {
        if (gameState.isDragon && player.exposedTimer > 0 && player.exposedStacks > 0) {
          eBadge.classList.remove('hidden');
          eTxt.textContent = `EXPOSED +${player.exposedStacks * 20}%`;
          eTime.textContent = `${player.exposedTimer.toFixed(1)}s`;
        } else {
          eBadge.classList.add('hidden');
        }
      }
      const sBadge = document.getElementById('badge-surge');
      const sTime = document.getElementById('surge-time');
      if (sBadge && sTime) {
        if (gameState.isDragon && player.counterSurgeTimer > 0) {
          sBadge.classList.remove('hidden');
          sTime.textContent = `${player.counterSurgeTimer.toFixed(1)}s`;
        } else {
          sBadge.classList.add('hidden');
        }
      }
      const serBadge = document.getElementById('badge-seraphim');
      const serTime = document.getElementById('seraphim-time');
      if (serBadge && serTime) {
        if (gameState.isDragon && player.seraphimInvulnTimer > 0) {
          serBadge.classList.remove('hidden');
          serTime.textContent = `${player.seraphimInvulnTimer.toFixed(1)}s`;
        } else {
          serBadge.classList.add('hidden');
        }
      }
      const tsBadge = document.getElementById('badge-terra-shield');
      const tsTxt = document.getElementById('terra-shield-text');
      if (tsBadge && tsTxt) {
        if (gameState.isDragon && player.terraShieldTimer > 0 && player.terraShieldAmount > 0) {
          tsBadge.classList.remove('hidden');
          tsTxt.textContent = `TERRA SHIELD ${Math.ceil(player.terraShieldAmount)} (${player.terraShieldTimer.toFixed(1)}s)`;
        } else {
          tsBadge.classList.add('hidden');
        }
      }
      if (gameState.isDragon) updateDragonSkillButtonsUI();
      if (gameState.bailoutCooldown > 0) {
        gameState.bailoutCooldown = Math.max(0, gameState.bailoutCooldown - dt);
        if (gameState.modalOpen) updateGachaUI();
      }

      // Keep cursor hidden during active gameplay unless holding Alt (or inside a menu)
      syncCursorVisibility();

      // Hold-to-Fire Support (blocked while UI modal is open or player is Downed)
      if (canControl) {
        if (input.attackHeld || input.keys['KeyF'] || input.keys['KeyJ']) {
          performPlayerAttack();
        }
      }

      // Buff Timers & Badges (pause cleanly when a Solo menu is open!)
      const syncBadge = (timerKey, badgeId, timeId) => {
        if (player[timerKey] > 0) {
          if (canMove) player[timerKey] = Math.max(0, player[timerKey] - dt);
          document.getElementById(badgeId).classList.remove('hidden');
          document.getElementById(timeId).textContent = `${player[timerKey].toFixed(1)}s`;
        } else {
          document.getElementById(badgeId).classList.add('hidden');
        }
      };
      syncBadge('magnetTimer', 'badge-magnet', 'magnet-time');
      syncBadge('turboTimer', 'badge-turbo', 'turbo-time');
      syncBadge('luckyTimer', 'badge-lucky', 'lucky-time');
      syncBadge('lightningTimer', 'badge-lightning', 'lightning-time');

      // Universal 8-Class Cooldown Passive Engine & Live HUD Badge!
      const cpBadge = document.getElementById('badge-class-passive');
      const cpIcon = document.getElementById('class-passive-icon');
      const cpTxt = document.getElementById('class-passive-text');
      const activeClsHud = getActiveClass();
      const bClsHud = getEquipmentBonuses();

      if (canMove && !isDowned && activeClsHud && bClsHud.classPassiveCd > 0) {
        player.classPassiveTimer = Math.max(0, player.classPassiveTimer - dt);
        if (player.classPassiveTimer <= 0) {
          const fired = triggerClassCooldownPassive(activeClsHud.id, bClsHud);
          player.classPassiveTimer = fired ? bClsHud.classPassiveCd : 0.35;
        }
      }

      if (cpBadge && cpIcon && cpTxt && activeClsHud) {
        cpIcon.textContent = activeClsHud.passiveIcon || activeClsHud.icon;
        if (bClsHud.aegisBlockCd > 0) {
          cpBadge.classList.remove('hidden');
          if (player.aegisTimer <= 0) {
            cpTxt.textContent = `IRON AEGIS READY (-${Math.round((bClsHud.aegisBlockPct || 0.5) * 100)}%)`;
            cpBadge.classList.add('bg-sky-600/95', 'border-yellow-300');
            cpBadge.classList.remove('bg-slate-700/85', 'border-slate-400');
          } else {
            cpTxt.textContent = `Iron Aegis ${player.aegisTimer.toFixed(1)}s`;
            cpBadge.classList.remove('bg-sky-600/95', 'border-yellow-300');
            cpBadge.classList.add('bg-slate-700/85', 'border-slate-400');
          }
        } else if (bClsHud.classPassiveCd > 0) {
          cpBadge.classList.remove('hidden');
          const lbl = (activeClsHud.passiveLabel || 'Skill').toUpperCase();
          if (player.classPassiveTimer <= 0.4) {
            cpTxt.textContent = `${lbl} READY`;
            cpBadge.classList.add('bg-indigo-600/95', 'border-yellow-300');
            cpBadge.classList.remove('bg-slate-700/85', 'border-slate-400');
          } else {
            cpTxt.textContent = `${activeClsHud.passiveLabel} ${player.classPassiveTimer.toFixed(1)}s`;
            cpBadge.classList.remove('bg-indigo-600/95', 'border-yellow-300');
            cpBadge.classList.add('bg-slate-700/85', 'border-slate-400');
          }
        } else {
          cpBadge.classList.add('hidden');
        }
      }

      player.electricAura.visible = !gameState.isDragon && player.lightningTimer > 0;
      if (player.electricAura.visible) {
        player.electricAura.rotation.z = timeSec * 5;
      }

      // Basic Yellow Stun Debuff (Player cannot move for 1.0s)
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned && player.stunTimer > 0) {
        if (canMove) player.stunTimer = Math.max(0, player.stunTimer - dt);
        document.getElementById('badge-stun').classList.remove('hidden');
        document.getElementById('stun-time').textContent = `${player.stunTimer.toFixed(1)}s`;
        document.getElementById('stun-vignette').classList.remove('hidden');
        if (Math.random() < 0.35) {
          createParticleBurst(player.x, player.y + 1.5, player.z, 0xfacc15, 1, 0.5);
        }
      } else {
        document.getElementById('badge-stun').classList.add('hidden');
        document.getElementById('stun-vignette').classList.add('hidden');
      }

      // Crimson Warrior Paralyze Debuff (Worm can still move, CANNOT attack for 2.0s!)
      const atkBtnEl = document.getElementById('btn-attack');
      const atkTxtEl = document.getElementById('attack-btn-text');
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned && player.paralyzeTimer > 0) {
        if (canMove) player.paralyzeTimer = Math.max(0, player.paralyzeTimer - dt);
        document.getElementById('badge-paralyze').classList.remove('hidden');
        document.getElementById('paralyze-time').textContent = `${player.paralyzeTimer.toFixed(1)}s`;
        document.getElementById('paralyze-vignette').classList.remove('hidden');
        if (atkBtnEl) atkBtnEl.disabled = true;
        if (atkTxtEl) atkTxtEl.textContent = 'PARALYZED';
        if (Math.random() < 0.35) {
          createParticleBurst(player.x, player.y + 1.2, player.z, 0xf43f5e, 1, 0.55);
        }
      } else {
        document.getElementById('badge-paralyze').classList.add('hidden');
        document.getElementById('paralyze-vignette').classList.add('hidden');
        if (atkBtnEl && atkBtnEl.disabled) atkBtnEl.disabled = false;
        if (atkTxtEl && atkTxtEl.textContent === 'PARALYZED') {
          atkTxtEl.textContent = gameState.isDragon ? 'FIRE [F]' : 'SPIT [F]';
        }
      }

      // Toxic Salamander Poison Tick (-5 coins every 1.0 second! Paused in Solo menus & when Downed)
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned && player.poisonTimer > 0) {
        if (canMove) {
          player.poisonTimer = Math.max(0, player.poisonTimer - dt);
          player.poisonAccum += dt;
        }
        document.getElementById('badge-poison').classList.remove('hidden');
        document.getElementById('poison-time').textContent = `${player.poisonTimer.toFixed(1)}s`;
        document.getElementById('poison-vignette').classList.remove('hidden');

        if (Math.random() < 0.35) {
          createParticleBurst(player.x, player.y + 0.9, player.z, 0xa3e635, 1, 0.55);
        }
        if (player.poisonAccum >= 1.0) {
          player.poisonAccum -= 1.0;
          const bPois = getEquipmentBonuses();
          const pDmg = calculateCoinDamage(5, 0.02); // -5 coin + -2% coin per second
          const pResist = bPois.poisonResist || 0;
          const finalPoisonLoss = pResist > 0 ? Math.max(1, Math.round(pDmg.total * (1 - pResist))) : pDmg.total;
          modifyCoins(-finalPoisonLoss);
          let poisonHpLoss = 0;
          if (gameState.isDragon && !gameState.gameOver) {
            poisonHpLoss = Math.max(1, Math.round(3 * (1 - pResist)));
            player.dragonHp = Math.max(0, player.dragonHp - poisonHpLoss);
            updateBossHUD();
          }
          recordClassProgress('damage_taken', finalPoisonLoss + poisonHpLoss);
          triggerScreenShake(0.32 * (1 - pResist * 0.6), false);
          sound.playPoisonTick();
          spawnFloatingPopup(
            new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.4 : 1.9), player.z),
            poisonHpLoss > 0 ? `-${finalPoisonLoss} 🪙 & -${poisonHpLoss} HP ☠️` : `-${finalPoisonLoss} 🪙 ☠️`,
            '#a3e635'
          );
          if (gameState.isDragon && player.dragonHp <= 0 && !gameState.gameOver) {
            triggerGameOver('Succumbed to Toxic Salamander Poison during the Godzilla battle!', '🦎☠️');
            return;
          }
          if (gameState.gameOver) return;
        }
      } else {
        document.getElementById('badge-poison').classList.add('hidden');
        document.getElementById('poison-vignette').classList.add('hidden');
        player.poisonAccum = 0;
      }

      // Fire Spirit Burn Tick (ticks every 0.5 seconds! Paused in Solo menus & when Downed)
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned && player.burnTimer > 0) {
        if (canMove) {
          player.burnTimer = Math.max(0, player.burnTimer - dt);
          player.burnAccum += dt;
        }
        document.getElementById('badge-burn').classList.remove('hidden');
        document.getElementById('burn-time').textContent = `${player.burnTimer.toFixed(1)}s`;
        document.getElementById('burn-vignette').classList.remove('hidden');

        if (Math.random() < 0.45) {
          createParticleBurst(player.x, player.y + (gameState.isDragon ? 2.8 : 1.0), player.z, 0xf97316, 1, 0.65);
        }
        if (player.burnAccum >= 0.5) {
          player.burnAccum -= 0.5;
          const bDmg = calculateCoinDamage(2, 0.01);
          modifyCoins(-bDmg.total);
          let burnHpLoss = 0;
          if (gameState.isDragon && !gameState.gameOver) {
            burnHpLoss = 2;
            player.dragonHp = Math.max(0, player.dragonHp - burnHpLoss);
            updateBossHUD();
          }
          recordClassProgress('damage_taken', bDmg.total + burnHpLoss);
          sound.playBurnTick();
          spawnFloatingPopup(
            new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 4.4 : 2.0), player.z),
            burnHpLoss > 0 ? `-${bDmg.total} 🪙 & -${burnHpLoss} HP 🔥` : `-${bDmg.total} 🪙 🔥`,
            '#fb923c'
          );
          if (gameState.isDragon && player.dragonHp <= 0 && !gameState.gameOver) {
            triggerGameOver('Incinerated by Fire Spirit Burn during the Godzilla battle!', '🔥🐉');
            return;
          }
          if (gameState.gameOver) return;
        }
      } else {
        document.getElementById('badge-burn').classList.add('hidden');
        document.getElementById('burn-vignette').classList.add('hidden');
        player.burnAccum = 0;
      }

      // Mire Ooze Slow Debuff (-30% Movement Speed for 3.0s)
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned && player.slowTimer > 0) {
        if (canMove) player.slowTimer = Math.max(0, player.slowTimer - dt);
        document.getElementById('badge-slow').classList.remove('hidden');
        document.getElementById('slow-time').textContent = `${player.slowTimer.toFixed(1)}s`;
        document.getElementById('slow-vignette').classList.remove('hidden');
        if (Math.random() < 0.30) {
          createParticleBurst(player.x, player.y + 0.5, player.z, 0x86efac, 1, 0.4);
        }
      } else {
        document.getElementById('badge-slow').classList.add('hidden');
        document.getElementById('slow-vignette').classList.add('hidden');
      }

      // Minus Coin Countdown (30s Normal / 15s Extreme) & Instant Bankruptcy (-50 / -25) (paused while Downed in Co-op!)
      if (gameState.started && !gameState.gameOver && !gameState.victory && !isDowned) {
        const effBk = typeof getEffectiveBankruptcyCoins === 'function' ? getEffectiveBankruptcyCoins() : INSTANT_BANKRUPTCY_COINS;
        const effDebtLim = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : MINUS_COIN_LIMIT;
        if (gameState.coins <= effBk) {
          triggerGameOver(`Your coins dropped to ${gameState.coins} 🪙 (≤ ${effBk} 🪙) — INSTANT BANKRUPTCY!`, '💀💸');
          return;
        }
        if (gameState.coins < 0) {
          if (canMove) gameState.debtTimer = Math.max(0, gameState.debtTimer - dt);
          if (gameState.debtTimer <= 10.0 && canMove) {
            player.debtTickAccum = (player.debtTickAccum || 0) + dt;
            if (player.debtTickAccum >= 1.0) {
              player.debtTickAccum -= 1.0;
              if (typeof sound.playDebtTick === 'function') sound.playDebtTick();
            }
          }
          updateHUD();
          if (gameState.debtTimer <= 0) {
            triggerGameOver(`You stayed in minus coins (< 0 🪙) for ${Math.round(effDebtLim)} full seconds — BANKRUPTCY!`, '💸💀');
            return;
          }
        } else {
          gameState.debtTimer = effDebtLim;
          player.debtTickAccum = 0;
        }
      }

      // Movement Input Vector relative to Camera Heading (locked while Stunned, Channeling [Z] Rest, Downed, or inside a Modal!)
      let ix = 0;
      let iz = 0;
      if (canControl && player.stunTimer <= 0 && player.restChannelTimer <= 0) {
        if (input.keys['KeyW'] || input.keys['ArrowUp']) iz -= 1;
        if (input.keys['KeyS'] || input.keys['ArrowDown']) iz += 1;
        if (input.keys['KeyA'] || input.keys['ArrowLeft']) ix -= 1;
        if (input.keys['KeyD'] || input.keys['ArrowRight']) ix += 1;

        // Virtual joystick removed — pure WASD / Arrow movement
      }

      const mag = Math.hypot(ix, iz);
      // Faster, snappier Worm speed (+~28% base speed) with smooth level-up scaling
      let moveSpeed = (gameState.isDragon
        ? 25.5
        : (18.2 + (gameState.level - 1) * 0.55)) * getEquipmentBonuses().speedMult;
      if (player.killSpeedTimer > 0) {
        player.killSpeedTimer = Math.max(0, player.killSpeedTimer - dt);
        moveSpeed *= 1.15;
      }
      if (player.frenzyTimer > 0) {
        player.frenzyTimer = Math.max(0, player.frenzyTimer - dt);
        moveSpeed *= 1.20;
        if (Math.random() < 0.35) createParticleBurst(player.x, player.y + 1.0, player.z, 0xf43f5e, 1, 0.55);
      }
      // Elite Modifier #6: Frostbound chilling aura slows Worm (22%) & Dragon (18%) when nearby!
      const chilled = enemiesList.some((en) => en.eliteId === 'frostbound' && Math.hypot(en.x - player.x, en.z - player.z) < 7.5);
      if (chilled) {
        moveSpeed *= gameState.isDragon ? 0.82 : 0.78;
        if (Math.random() < 0.25) createParticleBurst(player.x, player.y + (gameState.isDragon ? 2.4 : 0.8), player.z, 0x38bdf8, 1, 0.45);
      }
      if (player.slowTimer > 0) {
        moveSpeed *= 0.70; // Mire Ooze 30% movement speed slow
      }
      if (player.turboTimer > 0) moveSpeed *= 1.42;
      if (player.hopTimer > 0) moveSpeed *= 1.75;

      // Artifact Periodic Passives: Dragon Regen (every 5s) & Overheat Burn Aura (every 1s)
      if (canMove && !isDowned) {
        const bPer = getEquipmentBonuses();
        if (gameState.isDragon && bPer.dragonRegenPer5s > 0 && player.dragonHp < player.dragonMaxHp) {
          player.dragonRegenAccum += dt;
          if (player.dragonRegenAccum >= 5.0) {
            player.dragonRegenAccum -= 5.0;
            const regAmt = healDragonHp(bPer.dragonRegenPer5s);
            spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 4.4, player.z), `+${regAmt.toFixed(regAmt % 1 ? 1 : 0)} HP 🟠`, '#4ade80');
          }
        }
        if (bPer.auraBurnPct > 0 && enemiesList.length > 0) {
          player.auraBurnAccum += dt;
          if (player.auraBurnAccum >= 1.0) {
            player.auraBurnAccum -= 1.0;
            const auraDmg = Math.max(1, getWormDamage() * bPer.auraBurnPct);
            for (let j = enemiesList.length - 1; j >= 0; j--) {
              const en = enemiesList[j];
              if (Math.hypot(en.x - player.x, en.z - player.z) < 7.2) {
                createParticleBurst(en.x, getTerrainHeight(en.x, en.z) + 1.1, en.z, 0xf97316, 3, 0.55);
                damageEnemy(en, j, auraDmg, 0, 0, { fromPlayer: true, isDot: true });
              }
            }
          }
        }
      }

      if (mag > 0.05) {
        const nx = ix / Math.max(1, mag);
        const nz = iz / Math.max(1, mag);
        const sinC = Math.sin(cameraState.yaw);
        const cosC = Math.cos(cameraState.yaw);

        const worldDirX = nx * cosC + nz * sinC;
        const worldDirZ = -nx * sinC + nz * cosC;

        player.x += worldDirX * moveSpeed * dt;
        player.z += worldDirZ * moveSpeed * dt;
        player.moveDist += moveSpeed * dt;

        if (!cameraState.shiftLock) {
          const targetYaw = Math.atan2(worldDirX, worldDirZ);
          let diff = targetYaw - player.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.yaw += diff * Math.min(1, dt * 15);
        }
      }

      // Shift Lock Mode: Player smoothly locks heading forward along camera look direction (classic strafe + aim!)
      if (cameraState.shiftLock && !gameState.modalOpen && !input.altHeld) {
        const lockYaw = cameraState.yaw + Math.PI;
        let lDiff = lockYaw - player.yaw;
        while (lDiff > Math.PI) lDiff -= Math.PI * 2;
        while (lDiff < -Math.PI) lDiff += Math.PI * 2;
        player.yaw += lDiff * Math.min(1, dt * 20);
      }

      // Apply knockback impulse
      if (Math.hypot(player.vx, player.vz) > 0.1) {
        player.x += player.vx * dt;
        player.z += player.vz * dt;
        player.vx *= Math.pow(0.04, dt);
        player.vz *= Math.pow(0.04, dt);
      }

      // Clamp to Fenced Meadow
      const limit = WORLD_HALF - 2.2;
      player.x = THREE.MathUtils.clamp(player.x, -limit, limit);
      player.z = THREE.MathUtils.clamp(player.z, -limit, limit);
      player.y = getTerrainHeight(player.x, player.z);

      const hopArc = player.hopTimer > 0 ? Math.sin((player.hopTimer / 0.42) * Math.PI) * 2.5 : 0;
      const twirlAngle = player.twirlTimer > 0 ? (player.twirlTimer / 0.36) * Math.PI * 2 : 0;

      // Animate Worm or Dragon Model
      if (!gameState.isDragon) {
        player.wormGroup.position.set(player.x, player.y + hopArc, player.z);
        player.wormGroup.rotation.y = player.yaw + twirlAngle;
        // Subtle cartoon squash & stretch polish during hop arc (pure visual polish!)
        const stretchY = player.hopTimer > 0 ? (1.0 + Math.sin((player.hopTimer / 0.44) * Math.PI) * 0.12) : 1.0;
        const squashXZ = player.hopTimer > 0 ? (1.0 / Math.sqrt(stretchY)) : 1.0;
        player.wormGroup.scale.set(squashXZ, stretchY, squashXZ);
        const wShadow = player.wormGroup.getObjectByName('wormShadow');
        if (wShadow) {
          wShadow.position.y = Math.max(-2.4, 0.06 - hopArc);
          const shScale = Math.max(0.55, 1.0 - hopArc * 0.14);
          wShadow.scale.set(shScale, 2.35 * shScale, 1.0);
        }

        for (let i = 0; i < player.wormSegments.length; i++) {
          const seg = player.wormSegments[i];
          const wiggle = mag > 0.05 ? Math.sin(player.moveDist * 1.45 - i * 0.85) * 0.28 : Math.sin(timeSec * 3 - i * 0.6) * 0.05;
          const bob = mag > 0.05 ? Math.abs(Math.sin(player.moveDist * 1.45 - i * 0.7)) * 0.18 : 0;
          seg.position.x = wiggle * (i === 0 ? 0.35 : 1);
          seg.position.y = (0.85 - i * 0.075) + bob;
        }
        if (player.sproutGroup) {
          player.sproutGroup.rotation.z = Math.sin(timeSec * 6 + player.moveDist) * 0.22;
        }
        if (player.wormElementRig && player.wormElementRig.visible) {
          const orbit = player.wormElementRig.getObjectByName('wormElOrbit');
          const halo = player.wormElementRig.getObjectByName('wormElHalo');
          if (orbit) {
            const oa = timeSec * 3.2;
            orbit.position.set(Math.cos(oa) * 1.35, 1.55 + Math.sin(timeSec * 5.0) * 0.22, Math.sin(oa) * 1.15);
            orbit.rotation.y = timeSec * 4.0;
          }
          if (halo) halo.rotation.z = timeSec * 2.6;
        }
        // Simple 3D Equipped Gear, Artifacts & Pantheon Emblem Orbiting Smoothly Around the Worm!
        if (player.wormGearRig && player.wormGearRig.visible && player.wormGearItems && player.wormGearItems.length > 0) {
          const totalItems = player.wormGearItems.length;
          const orbitR = totalItems >= 5 ? 2.45 : 2.15;
          for (let gi = 0; gi < totalItems; gi++) {
            const entry = player.wormGearItems[gi];
            const ang = -timeSec * 1.75 + (gi / totalItems) * Math.PI * 2;
            const bobY = 1.55 + Math.sin(timeSec * 3.8 + gi * 1.35) * 0.24;
            entry.group.position.set(Math.cos(ang) * orbitR, bobY, Math.sin(ang) * orbitR - 0.45);
            const mdl = entry.group.getObjectByName('gearVisualModel');
            if (mdl) {
              mdl.rotation.y = timeSec * 2.6 + gi;
              if (entry.kind === 'boots') {
                const wL = mdl.getObjectByName('bootWingL');
                const wR = mdl.getObjectByName('bootWingR');
                const flap = Math.sin(timeSec * 12 + gi) * 0.34;
                if (wL) wL.rotation.z = 1.05 + flap;
                if (wR) wR.rotation.z = -1.05 - flap;
              } else if (entry.kind === 'artifact') {
                const band = mdl.getObjectByName('artifactBand');
                if (band) band.rotation.z = timeSec * 4.2;
              }
            }
            const halo = entry.group.getObjectByName('gearHalo');
            if (halo) halo.rotation.z = timeSec * 3.4;
          }
        }
      } else {
        if (player.breathAnimTimer > 0) player.breathAnimTimer = Math.max(0, player.breathAnimTimer - dt);
        if (player.roarAnimTimer > 0) player.roarAnimTimer = Math.max(0, player.roarAnimTimer - dt);
        if (player.elementAnimTimer > 0) player.elementAnimTimer = Math.max(0, player.elementAnimTimer - dt);

        let extraHover = 0;
        let pitchX = 0;
        let rollZ = 0;
        let yawOffset = 0;
        let wingSpeed = 10.5;
        let wingAmp = 0.62;
        let wingBias = 0.25;

        if (player.breathAnimTimer > 0) {
          const p = 1 - (player.breathAnimTimer / player.breathAnimMax);
          if (p < 0.16) {
            // Brief inhale rear-back
            const k = p / 0.16;
            pitchX = -0.28 * k;
            extraHover = 0.8 * k;
            wingBias = 0.72;
          } else {
            // Sweeping forward flame surge!
            const s = (p - 0.16) / 0.84;
            pitchX = 0.22 * (1 - s * 0.5);
            yawOffset = (-0.52 + s * 1.04) * Math.sin((1 - s) * Math.PI * 0.65);
            rollZ = Math.sin(timeSec * 36) * 0.05;
            wingSpeed = 18.0;
            wingAmp = 0.45;
            wingBias = 0.52;
          }
          if (player.dragonMouthOrb) {
            player.dragonMouthOrb.visible = true;
            player.dragonMouthOrb.material.color.setHex(p < 0.2 ? 0xfef08a : 0xf97316);
            const orbScale = p < 0.2 ? (0.8 + p * 7.5) : Math.max(0.15, (1 - p) * 2.2);
            player.dragonMouthOrb.scale.setScalar(orbScale);
          }
        } else if (player.roarAnimTimer > 0) {
          const p = 1 - (player.roarAnimTimer / player.roarAnimMax);
          const peak = Math.sin(p * Math.PI);
          extraHover = peak * 2.4;
          pitchX = -0.45 * peak; // Rear up heroically toward the sky!
          rollZ = Math.sin(timeSec * 42) * 0.085 * peak;
          wingSpeed = 16.0;
          wingAmp = 0.85;
          wingBias = 0.68 * peak;
          if (player.dragonMouthOrb) {
            player.dragonMouthOrb.visible = true;
            player.dragonMouthOrb.material.color.setHex(0x34d399);
            player.dragonMouthOrb.scale.setScalar(0.7 + peak * 1.8);
          }
        } else if (player.elementAnimTimer > 0) {
          const p = 1 - (player.elementAnimTimer / player.elementAnimMax);
          const surge = Math.sin(p * Math.PI);
          extraHover = surge * 2.8;
          pitchX = -0.36 * surge;
          wingSpeed = 17.5;
          wingAmp = 0.82;
          wingBias = 0.62 * surge;
          if (player.dragonMouthOrb) {
            player.dragonMouthOrb.visible = true;
            player.dragonMouthOrb.material.color.setHex(player.dragonParticleHex || 0xfde047);
            player.dragonMouthOrb.scale.setScalar(0.8 + surge * 1.9);
          }
        } else if (player.restChannelTimer > 0) {
          // [Z] NATURE'S RESPITE POSE: Meditative Emerald Glow, Gentle Floating Levitation & Tucked Wings!
          extraHover = 1.2 + Math.sin(timeSec * 3.8) * 0.35;
          pitchX = -0.22;
          wingSpeed = 3.2;
          wingAmp = 0.16;
          wingBias = -0.35;
          if (player.dragonMouthOrb) {
            player.dragonMouthOrb.visible = true;
            player.dragonMouthOrb.material.color.setHex(0x4ade80);
            player.dragonMouthOrb.scale.setScalar(0.85 + Math.sin(timeSec * 8) * 0.25);
          }
        } else if (player.dragonMouthOrb) {
          player.dragonMouthOrb.visible = false;
        }

        const hover = 1.65 + Math.sin(timeSec * 4.5) * 0.45 + hopArc + extraHover;
        player.dragonGroup.position.set(player.x, player.y + hover, player.z);
        player.dragonGroup.rotation.set(pitchX, player.yaw + yawOffset, rollZ);

        // Dual-jointed Bat Wing Flap (inner arm + flexing outer wingtips)
        for (const w of player.dragonWings) {
          const flap = Math.sin(timeSec * wingSpeed);
          w.pivot.rotation.z = w.side * (wingBias + flap * wingAmp);
          if (w.outerPivot) {
            w.outerPivot.rotation.z = w.side * (-0.18 + Math.sin(timeSec * wingSpeed - 0.85) * (wingAmp * 0.55));
          }
        }

        // Articulated Roaring Jaw (snarls wide during Breath, Roar, Element Skill, or Fireballs!)
        if (player.dragonJaw) {
          let jawOpen = 0.16 + Math.sin(timeSec * 3.8) * 0.04;
          if (player.breathAnimTimer > 0) jawOpen = 0.72;
          else if (player.roarAnimTimer > 0 || player.elementAnimTimer > 0) jawOpen = 0.85;
          else if (player.attackCooldown > 0.30) jawOpen = 0.45;
          player.dragonJaw.rotation.x = THREE.MathUtils.lerp(player.dragonJaw.rotation.x, jawOpen, Math.min(1, dt * 16));
        }

        // Sinuous Whip-Tail Sway in Flight
        if (player.dragonTailSegments && player.dragonTailSegments.length > 0) {
          for (let t = 0; t < player.dragonTailSegments.length; t++) {
            const seg = player.dragonTailSegments[t];
            const wave = Math.sin(timeSec * 5.2 - t * 0.65) * (0.14 + t * 0.08);
            seg.position.x = wave;
            seg.rotation.y = Math.cos(timeSec * 5.2 - t * 0.65) * 0.18;
          }
        }

        // Distinct Elemental Dragon 3D Rig Animations & Subtle Ambient Aura Particles
        if (player.dragonElementRig) {
          const animA = player.dragonElementRig.getObjectByName('elAnimA');
          const animB = player.dragonElementRig.getObjectByName('elAnimB');
          const key = player.activeDragonKey;
          if (key === 'fire') {
            if (animA) animA.scale.y = 0.92 + Math.sin(timeSec * 14) * 0.18;
            if (animB) animB.rotation.y = timeSec * 2.8;
          } else if (key === 'water') {
            if (animA) animA.rotation.y = -timeSec * 2.4;
            if (animB) animB.rotation.z = timeSec * 2.2;
          } else if (key === 'wind') {
            if (animA) animA.rotation.z = timeSec * 5.8;
            if (animB) animB.rotation.z = -timeSec * 4.4;
          } else if (key === 'earth') {
            if (animA) animA.rotation.y = timeSec * 1.45;
          } else if (key === 'lightning') {
            if (animA) animA.rotation.z = timeSec * 7.5;
            if (animB) animB.rotation.z = -timeSec * 6.5;
          } else if (key === 'darkness') {
            if (animA) { animA.rotation.z = timeSec * 3.8; animA.rotation.y = Math.sin(timeSec * 2.4) * 0.35; }
            if (animB) animB.rotation.y = -timeSec * 3.2;
          } else if (key === 'light') {
            const animC = player.dragonElementRig.getObjectByName('elAnimC');
            if (animA) animA.rotation.z = timeSec * 2.2;
            if (animB) animB.rotation.y = timeSec * 2.6;
            if (animC) animC.rotation.y = Math.sin(timeSec * 6.8) * 0.16;
          } else if (key === 'galaxy') {
            const animC = player.dragonElementRig.getObjectByName('elAnimC');
            if (animA) { animA.rotation.z = timeSec * 3.2; animA.rotation.y = Math.sin(timeSec * 1.8) * 0.25; }
            if (animB) { animB.rotation.y = -timeSec * 2.4; animB.rotation.z = Math.sin(timeSec * 2.1) * 0.18; }
            if (animC) animC.rotation.y = Math.sin(timeSec * 7.2) * 0.20;
            if (Math.random() < 0.55) {
              const ga = Math.random() * Math.PI * 2;
              const gr = 1.6 + Math.random() * 2.8;
              const gCols = [0x38bdf8, 0xe879f9, 0xfde047, 0xffffff];
              createParticleBurst(
                player.x + Math.cos(ga) * gr,
                player.y + 2.4 + Math.random() * 2.6,
                player.z + Math.sin(ga) * gr,
                gCols[Math.floor(Math.random() * gCols.length)],
                1,
                0.72
              );
            }
          }

          if (key && key !== 'default' && Math.random() < 0.28) {
            const pa = Math.random() * Math.PI * 2;
            const pr = 1.4 + Math.random() * 2.2;
            createParticleBurst(
              player.x + Math.cos(pa) * pr,
              player.y + 2.2 + Math.random() * 2.0,
              player.z + Math.sin(pa) * pr,
              player.dragonParticleHex || 0xfde047,
              1,
              0.55
            );
          }
        }

        // Polished Dragon Ambient Audio: subtle majestic wingbeats in flight & low-HP heartbeat!
        if (canMove) {
          player.wingFlapAccum = (player.wingFlapAccum || 0) + dt;
          if (player.wingFlapAccum >= 1.15) {
            player.wingFlapAccum -= 1.15;
            if (typeof sound.playDragonWingFlap === 'function') sound.playDragonWingFlap();
          }
          if (player.dragonHp > 0 && player.dragonHp <= player.dragonMaxHp * 0.35) {
            player.heartbeatAccum = (player.heartbeatAccum || 0) + dt;
            if (player.heartbeatAccum >= 1.10) {
              player.heartbeatAccum -= 1.10;
              if (typeof sound.playLowHpHeartbeat === 'function') sound.playLowHpHeartbeat();
            }
          } else {
            player.heartbeatAccum = 0;
          }
        }
      }

      // Golden Transformation Light Beam fadeout
      if (transformBeamTimer > 0) {
        transformBeamTimer = Math.max(0, transformBeamTimer - dt);
        transformBeamMesh.position.set(player.x, player.y + 24, player.z);
        transformBeamMesh.rotation.y += dt * 4;
        transformBeamMesh.material.opacity = Math.min(0.7, transformBeamTimer * 0.55);
        if (transformBeamTimer <= 0) transformBeamMesh.visible = false;
      }
    }

    let _mapDiamondSeq = 1;
    function spawnMapDiamond(forcedPos = null, velocity = null, forcedNetId = null, opts = {}) {
      if (!scene || typeof mapDiamondsList === 'undefined') return null;
      const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 8;
      let x, z;
      if (forcedPos && typeof forcedPos.x === 'number' && typeof forcedPos.z === 'number') {
        x = THREE.MathUtils.clamp(forcedPos.x, -bound, bound);
        z = THREE.MathUtils.clamp(forcedPos.z, -bound, bound);
      } else {
        for (let tries = 0; tries < 10; tries++) {
          x = (Math.random() * 2 - 1) * bound;
          z = (Math.random() * 2 - 1) * bound;
          if (typeof player === 'undefined' || Math.hypot(x - player.x, z - player.z) > 14) break;
        }
      }
      const floorBase = getTerrainHeight(x, z);
      const y = (forcedPos && typeof forcedPos.y === 'number') ? forcedPos.y : (floorBase + 1.55);

      const g = new THREE.Group();
      const gemMesh = new THREE.Mesh(
        mapDiamondGeo || new THREE.OctahedronGeometry(1.12, 0),
        mapDiamondMat || new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.72 })
      );
      g.add(gemMesh);

      const halo = new THREE.Mesh(
        mapDiamondHaloGeo || new THREE.RingGeometry(1.25, 1.75, 16),
        mapDiamondHaloMat || new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.95;
      g.add(halo);

      g.position.set(x, y, z);
      scene.add(g);

      const entry = {
        netId: forcedNetId || ('dm-' + Date.now().toString(36) + '-' + (_mapDiamondSeq++)),
        mesh: g,
        x,
        y,
        z,
        baseGroundY: floorBase,
        vx: velocity ? (velocity.vx || 0) : 0,
        vy: velocity ? (velocity.vy || 0) : 0,
        vz: velocity ? (velocity.vz || 0) : 0,
        pickupDelay: velocity ? 0.24 : 0,
        gemValue: 1, // Strictly +1 Gem per map / enemy-dropped diamond!
        fromEnemyDrop: Boolean(opts && opts.fromEnemyDrop),
        phase: Math.random() * Math.PI * 2
      };
      mapDiamondsList.push(entry);
      return entry;
    }

    function updateCoinsAndPowerups(dt, timeSec) {
      let regCount = 0;
      let bigCount = 0;
      const rawMagnet = (player.magnetTimer > 0 ? 22 : 3.2) + getEquipmentBonuses().magnetBonus;
      const magnetRadius = (gameState.isDragon && isAnyFinalBossActive()) ? Math.max(3.6, rawMagnet * BOSS_MAGNET_JAM_MULT) : rawMagnet;

      for (let i = coinsList.length - 1; i >= 0; i--) {
        const c = coinsList[i];
        if (c.isBig) bigCount++;
        else regCount++;

        if (c.pickupDelay > 0) c.pickupDelay -= dt;

        // Coin bounce physics when dropped by enemies
        if (Math.abs(c.vx) > 0.05 || Math.abs(c.vy) > 0.05 || Math.abs(c.vz) > 0.05) {
          c.x += c.vx * dt;
          c.z += c.vz * dt;
          c.y += c.vy * dt;
          c.vy -= 22 * dt;
          const floorY = getTerrainHeight(c.x, c.z) + (c.isBig ? 1.55 : 0.95);
          if (c.y <= floorY) {
            c.y = floorY;
            c.vx = 0;
            c.vy = 0;
            c.vz = 0;
          }
        } else {
          if (c._settledX !== c.x || c._settledZ !== c.z) {
            c._settledGroundY = getTerrainHeight(c.x, c.z);
            c._settledX = c.x;
            c._settledZ = c.z;
          }
          c.y = c._settledGroundY + (c.isBig ? 1.55 : 0.95) + Math.sin(timeSec * 3.5 + c.phase) * 0.22;
        }

        const coopCoin = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const isDownedCoin = Boolean(coopCoin && (coopCoin.myDowned || coopCoin.matchEnded));

        // Magnet Pull toward Player (disabled while Downed or after Match End so allies can grab coins!)
        const dx = player.x - c.x;
        const dz = player.z - c.z;
        const dist = Math.hypot(dx, dz);
        if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedCoin && c.pickupDelay <= 0 && dist < magnetRadius && dist > 0.1) {
          const pull = player.magnetTimer > 0 ? 26 : 11;
          c.x += (dx / dist) * pull * dt;
          c.z += (dz / dist) * pull * dt;
        }

        c.mesh.position.set(c.x, c.y, c.z);
        c.mesh.rotation.y = timeSec * (c.isBig ? 2.4 : 3.0) + c.phase;

        // Player Pickup Check
        const grabRadius = gameState.isDragon ? 4.2 : (c.isBig ? 2.45 : 1.95);
        if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedCoin && c.pickupDelay <= 0 && dist < grabRadius) {
          const mult = player.luckyTimer > 0 ? 2 : 1;
          const gain = Math.max(1, Math.round(c.value * mult * getEquipmentBonuses().coinMult));
          modifyCoins(gain);
          gainPlayerExp(c.isBig ? 14 : 4);
          player.twirlTimer = 0.36;

          if (c.isBig) {
            sound.playBigCoin();
            if (!gameState.isDragon && typeof sound.playWormTwirl === 'function') sound.playWormTwirl();
            createParticleBurst(c.x, c.y, c.z, 0xf59e0b, 18, 1.3);
            if (gameState.isDragon) {
              const coinHeals = typeof getEffectiveDragonCoinHeals === 'function' ? getEffectiveDragonCoinHeals() : { small: DRAGON_SMALL_COIN_HEAL, big: DRAGON_BIG_COIN_HEAL };
              const rawBig = coinHeals.big * (1 + (getEquipmentBonuses().bigCoinHealMult || 0));
              const healed = healDragonHp(rawBig);
              const wTag = player.grievousTimer > 0 ? ' 🩸' : ' 💚';
              spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 1, c.z), `+${gain} 🪙 & +${healed.toFixed(healed % 1 ? 1 : 0)} HP${wTag}`, player.grievousTimer > 0 ? '#fda4af' : '#4ade80');
            } else {
              spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 1, c.z), `+${gain} 🪙 BIG COIN!`, '#fbbf24');
            }
          } else {
            sound.playCoin();
            createParticleBurst(c.x, c.y, c.z, 0xfde047, 7, 0.85);
            if (gameState.isDragon) {
              const coinHeals = typeof getEffectiveDragonCoinHeals === 'function' ? getEffectiveDragonCoinHeals() : { small: DRAGON_SMALL_COIN_HEAL, big: DRAGON_BIG_COIN_HEAL };
              const healed = healDragonHp(coinHeals.small);
              const wTag = player.grievousTimer > 0 ? ' 🩸' : ' 💚';
              spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 0.8, c.z), `+${gain} 🪙 +${healed.toFixed(healed % 1 ? 1 : 0)} HP${wTag}`, player.grievousTimer > 0 ? '#fda4af' : '#86efac');
            } else {
              spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 0.8, c.z), `+${gain} 🪙`, '#fde047');
            }
          }

          if (coopCoin && !coopCoin.isHost && c.netId) {
            coopCoin.sendToHost({ type: 'coop_pickup_coin', netId: c.netId });
          }
          scene.remove(c.mesh);
          coinsList.splice(i, 1);
          continue;
        }

        // Agile Enemies eat coins on the map (Host-authoritative in Co-op, never pauses on modal!)
        if (gameState.started && (!coopCoin ? !gameState.modalOpen : coopCoin.isHost) && c.pickupDelay <= 0) {
          for (const e of enemiesList) {
            if (Math.hypot(e.x - c.x, e.z - c.z) < 1.65) {
              giveEnemyExp(e, c.isBig ? 16 : 6);
              createParticleBurst(c.x, c.y, c.z, 0xc084fc, 5, 0.65);
              scene.remove(c.mesh);
              coinsList.splice(i, 1);
              break;
            }
          }
        }
      }

      const coopSp = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      // Respawn coins continuously (Host-only in Co-op!)
      if (!coopSp || coopSp.isHost) {
        if (regCount < TARGET_COINS) spawnCoin(false);
        if (bigCount < TARGET_BIG_COINS) spawnCoin(true);
      }

      // Update Spawnable Map Blue Diamonds (Rarer than Big Coins • +Blue Gems & +5 HP Dragon Heal!)
      if (typeof mapDiamondsList !== 'undefined') {
        const isDownedDm = Boolean(coopSp && (coopSp.myDowned || coopSp.matchEnded));
        for (let i = mapDiamondsList.length - 1; i >= 0; i--) {
          const dm = mapDiamondsList[i];
          if (dm.pickupDelay > 0) dm.pickupDelay -= dt;

          if (Math.abs(dm.vx) > 0.05 || Math.abs(dm.vy) > 0.05 || Math.abs(dm.vz) > 0.05) {
            dm.x += dm.vx * dt;
            dm.z += dm.vz * dt;
            dm.y += dm.vy * dt;
            dm.vy -= 22 * dt;
            const boundD = WORLD_HALF - 4;
            dm.x = THREE.MathUtils.clamp(dm.x, -boundD, boundD);
            dm.z = THREE.MathUtils.clamp(dm.z, -boundD, boundD);
            const flY = getTerrainHeight(dm.x, dm.z) + 1.55;
            if (dm.y <= flY) {
              dm.y = flY;
              dm.baseGroundY = flY - 1.55;
              dm.vx = 0; dm.vy = 0; dm.vz = 0;
            }
          } else {
            dm.y = (dm.baseGroundY !== undefined ? dm.baseGroundY : getTerrainHeight(dm.x, dm.z)) + 1.55 + Math.sin(timeSec * 3.8 + dm.phase) * 0.28;
          }

          const dxD = player.x - dm.x;
          const dzD = player.z - dm.z;
          const distD = Math.hypot(dxD, dzD);
          if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedDm && dm.pickupDelay <= 0 && distD < magnetRadius && distD > 0.1) {
            const pull = player.magnetTimer > 0 ? 25 : 11;
            dm.x += (dxD / distD) * pull * dt;
            dm.z += (dzD / distD) * pull * dt;
            dm.baseGroundY = getTerrainHeight(dm.x, dm.z);
          }

          dm.mesh.position.set(dm.x, dm.y, dm.z);
          dm.mesh.rotation.y = timeSec * 2.8 + dm.phase;

          const grabD = gameState.isDragon ? 4.4 : 2.55;
          if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedDm && dm.pickupDelay <= 0 && distD < grabD) {
            const gemGain = Math.max(1, Number(dm.gemValue) || 1); // Strictly +1 Gem per map / dropped Gem!
            modifyGems(gemGain);
            gainPlayerExp(dm.fromEnemyDrop ? 4 : 8);
            player.twirlTimer = 0.32;
            if (typeof sound.playDiamondPickup === 'function') sound.playDiamondPickup();
            else sound.playGemGain();
            createParticleBurst(dm.x, dm.y, dm.z, 0x38bdf8, 12, 1.15);

            if (gameState.isDragon) {
              const dHeals = typeof getEffectiveDragonCoinHeals === 'function' ? getEffectiveDragonCoinHeals() : { diamond: DRAGON_DIAMOND_HEAL };
              const dHealRaw = dHeals.diamond !== undefined ? dHeals.diamond : DRAGON_DIAMOND_HEAL;
              const healedD = healDragonHp(dHealRaw);
              const wTag = player.grievousTimer > 0 ? ' 🩸' : ' 💚';
              spawnFloatingPopup(new THREE.Vector3(dm.x, dm.y + 1.1, dm.z), `+${gemGain} 💎 & +${healedD.toFixed(healedD % 1 ? 1 : 0)} HP${wTag}`, '#38bdf8');
            } else {
              spawnFloatingPopup(new THREE.Vector3(dm.x, dm.y + 1.1, dm.z), `+${gemGain} 💎 GEM!`, '#38bdf8');
            }

            if (coopSp && !coopSp.isHost && dm.netId) {
              coopSp.sendToHost({ type: 'coop_pickup_diamond', netId: dm.netId });
            }
            scene.remove(dm.mesh);
            mapDiamondsList.splice(i, 1);
          }
        }

        // Rarer than Big Coins: low periodic spawn chance up to TARGET_MAP_DIAMONDS (Host-only in Co-op!)
        const maxDm = typeof TARGET_MAP_DIAMONDS !== 'undefined' ? TARGET_MAP_DIAMONDS : 3;
        const naturalDmCount = mapDiamondsList.filter((d) => !d.fromEnemyDrop).length;
        if ((!coopSp || coopSp.isHost) && naturalDmCount < maxDm && mapDiamondsList.length < 48 && Math.random() < 0.0085) {
          spawnMapDiamond();
        }
      }

      // Update Power-Ups
      for (let i = powerupsList.length - 1; i >= 0; i--) {
        const pu = powerupsList[i];
        pu.y = getTerrainHeight(pu.x, pu.z) + 1.45 + Math.sin(timeSec * 3.2 + pu.phase) * 0.3;
        pu.mesh.position.set(pu.x, pu.y, pu.z);
        pu.mesh.rotation.y = timeSec * 2.2;

        const isDownedPu = Boolean(coopSp && (coopSp.myDowned || coopSp.matchEnded));
        if (gameState.started && !gameState.gameOver && !gameState.victory && !isDownedPu && Math.hypot(player.x - pu.x, player.z - pu.z) < 2.5) {
          sound.playPowerup();
          const durScale = 1 + (getEquipmentBonuses().buffDurationMult || 0);
          if (pu.type === 'magnet') {
            const dSec = Number((8.0 * durScale).toFixed(1));
            player.magnetTimer = Math.max(player.magnetTimer, dSec);
            spawnFloatingPopup(new THREE.Vector3(pu.x, pu.y + 1, pu.z), `🧲 COIN MAGNET (${dSec}s)!`, '#22d3ee');
          } else {
            const dSec = Number((7.0 * durScale).toFixed(1));
            player.turboTimer = Math.max(player.turboTimer, dSec);
            spawnFloatingPopup(new THREE.Vector3(pu.x, pu.y + 1, pu.z), `🚀 TURBO SPEED (${dSec}s)!`, '#fb923c');
          }
          createParticleBurst(pu.x, pu.y, pu.z, pu.type === 'magnet' ? 0x22d3ee : 0xf97316, 16, 1.15);
          if (coopSp && !coopSp.isHost && pu.netId) {
            coopSp.sendToHost({ type: 'coop_pickup_powerup', netId: pu.netId });
          }
          removeAndDispose(pu.mesh);
          powerupsList.splice(i, 1);
        }
      }

      if ((!coopSp || coopSp.isHost) && powerupsList.length < TARGET_POWERUPS && Math.random() < 0.02) {
        spawnPowerup();
      }
    }

    let _lastThreatHudKey = '';
    function updateEnemies(dt, timeSec) {
      const coop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer
        : null;
      if (coop && coop.matchEnded) return;
      const ts = (typeof getTimeDifficultyScale === 'function') ? getTimeDifficultyScale() : {
        elapsedSec: 0, threatTier: 0, hasOrbResonance: false, hpMult: 1, dmgMult: 1, speedMult: 1, skillTempoMult: 1
      };

      // Update Live World Threat HUD Pill for BOTH Solo/Host AND Co-op Clients!
      if (gameState.started) {
        const isExtHud = typeof isExtremeMode === 'function' && isExtremeMode();
        const baseThreatTier = isExtHud ? 1 : 0;
        if (ts.elapsedSec < 5 && gameState.lastThreatTierNotified !== baseThreatTier) {
          gameState.lastThreatTierNotified = baseThreatTier;
        }
        const hpDisp = Number(ts.hpMult || 1).toFixed(1);
        const threatKey = `${ts.threatTier}|${ts.hasOrbResonance ? 1 : 0}|${hpDisp}|${isExtHud ? 1 : 0}`;
        if (threatKey !== _lastThreatHudKey) {
          _lastThreatHudKey = threatKey;
          const tPill = document.getElementById('hud-threat-pill');
          const tTier = document.getElementById('hud-threat-tier');
          const tMeta = document.getElementById('hud-threat-meta');
          if (tPill && tTier) {
            tTier.textContent = ts.threatTier === 0 ? 'CALM' : `LV.${ts.threatTier}`;
            if (tMeta) tMeta.textContent = ts.hasOrbResonance ? `🔮 x${hpDisp}` : `x${hpDisp}`;
            tPill.className = ts.threatTier >= 4
              ? 'hidden lg:flex items-center gap-1 rounded-xl px-1.5 py-0.5 bg-rose-100/95 border border-rose-500 animate-pulse'
              : (ts.threatTier >= 1 || ts.hasOrbResonance
                ? 'hidden lg:flex items-center gap-1 rounded-xl px-1.5 py-0.5 bg-orange-100/90 border border-orange-400'
                : 'hidden lg:flex items-center gap-1 rounded-xl px-1.5 py-0.5 bg-emerald-100/80 border border-emerald-300/80');
          }
        }
      }

      if (coop && !coop.isHost) {
        // Show synchronized World Threat LV.X toast on Co-op Clients too!
        if (gameState.started && !gameState.gameOver && !gameState.victory && ts.threatTier > (gameState.lastThreatTierNotified || 0)) {
          gameState.lastThreatTierNotified = ts.threatTier;
          const hpPctTxt = Math.round(((ts.hpMult || 1) - 1) * 100);
          const spdPctTxt = Math.round(((ts.speedMult || 1) - 1) * 100);
          const dmgPctTxt = Math.round(((ts.dmgMult || 1) - 1) * 100);
          const orbNote = ts.hasOrbResonance ? ' • 🔮 Orb Resonance Active!' : '';
          showToast(
            `🔥 WORLD THREAT LV.${ts.threatTier}! Enemies grew stronger (+${hpPctTxt}% HP, +${spdPctTxt}% Spd, +${dmgPctTxt}% DMG${orbNote})`,
            'warn',
            true
          );
        }
        if (typeof coop.updateClientEnemiesAndBosses === 'function') {
          coop.updateClientEnemiesAndBosses(dt, timeSec);
        }
        return;
      }
      const pause = !gameState.started || gameState.gameOver || gameState.victory || (!coop && gameState.modalOpen);
      const isHostDowned = Boolean(coop && coop.myDowned);

      // Minute-by-Minute World Threat Escalation Enemy Empowerment (Solo & Co-op Host)
      if (gameState.started) {

        if (!pause && ts.threatTier > (gameState.lastThreatTierNotified || 0)) {
          gameState.lastThreatTierNotified = ts.threatTier;
          // Empower existing roaming enemies so the map immediately feels deadlier each minute!
          for (const en of enemiesList) {
            const hpPct = en.maxHp > 0 ? Math.max(0.15, en.hp / en.maxHp) : 1;
            const newStats = getEnemyStats(en.type, en.level, en.isClone);
            if (newStats.maxHp > en.maxHp) {
              en.maxHp = newStats.maxHp;
              en.hp = Math.min(en.maxHp, Math.ceil(en.maxHp * hpPct));
            }
            en.speed = Math.max(en.speed, newStats.speed);
            en.aggroRange = Math.max(en.aggroRange, newStats.aggro);
            updateEnemyLabel(en);
          }
          const hpPctTxt = Math.round((ts.hpMult - 1) * 100);
          const spdPctTxt = Math.round((ts.speedMult - 1) * 100);
          const dmgPctTxt = Math.round((ts.dmgMult - 1) * 100);
          const orbNote = ts.hasOrbResonance ? ' • 🔮 Orb Resonance Active!' : '';
          showToast(
            `🔥 WORLD THREAT LV.${ts.threatTier}! Enemies grew stronger (+${hpPctTxt}% HP, +${spdPctTxt}% Spd, +${dmgPctTxt}% DMG${orbNote})`,
            'warn',
            true
          );
        }
      }

      let regularCount = 0;
      let spiritCount = 0;

      for (let i = enemiesList.length - 1; i >= 0; i--) {
        const e = enemiesList[i];
        if (isSpiritEnemyType(e.type) && !e.isBossSummon) spiritCount++;
        else if (e.tier !== 'special' && !e.isClone) regularCount++;

        const targetP = (coop && typeof coop.getNearestLivingPlayer === 'function')
          ? coop.getNearestLivingPlayer(e.x, e.z)
          : player;
        const dx = targetP.x - e.x;
        const dz = targetP.z - e.z;
        const dist = Math.hypot(dx, dz);
        const localDx = player.x - e.x;
        const localDz = player.z - e.z;
        const localDist = Math.hypot(localDx, localDz);
        let skillHop = 0;

        if (!pause) {
          // Artifact Status DoTs on Enemy: Poison (Salamander Fang / Sovereign Crown) & Burn (Volcanic Vial)
          if (e.dragonColCd > 0) e.dragonColCd = Math.max(0, e.dragonColCd - dt);
          if (e.earthStaggerCd > 0) e.earthStaggerCd = Math.max(0, e.earthStaggerCd - dt);
          if (e.poisonTimer > 0) {
            e.poisonTimer = Math.max(0, e.poisonTimer - dt);
            e.poisonAccum += dt;
            if (Math.random() < 0.25) createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, 0x84cc16, 1, 0.45);
            if (e.poisonAccum >= 1.0) {
              e.poisonAccum -= 1.0;
              recordClassProgress('dot_ticks', 1);
              const pd = Math.max(0.5, e.poisonDps || 1);
              spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.0, e.z), `☠️ -${pd.toFixed(1)}`, '#a3e635');
              damageEnemy(e, i, pd, 0, 0, { fromPlayer: true, isDot: true });
              if (!enemiesList[i] || enemiesList[i] !== e) continue;
            }
          }
          if (e.burnTimer > 0) {
            e.burnTimer = Math.max(0, e.burnTimer - dt);
            e.burnAccum += dt;
            if (Math.random() < 0.25) createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, 0xf97316, 1, 0.45);
            const bStep = e.burnInterval || 1.0;
            if (e.burnAccum >= bStep) {
              e.burnAccum -= bStep;
              recordClassProgress('dot_ticks', 1);
              const bd = Math.max(0.5, e.burnDps || 1);
              spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.0, e.z), `🔥 -${bd.toFixed(1)}`, '#fb923c');
              damageEnemy(e, i, bd, 0, 0, { fromPlayer: true, isDot: true });
              if (!enemiesList[i] || enemiesList[i] !== e) continue;
            }
          }
          if (e.stunnedTimer > 0) {
            if (e.waterFanMesh) {
              e.mesh.remove(e.waterFanMesh);
              e.waterFanMesh = null;
            }
            e.stunnedTimer = Math.max(0, e.stunnedTimer - dt);
            e.mesh.position.set(e.x, getTerrainHeight(e.x, e.z) + 0.15, e.z);
            continue;
          }

          // Base Enemy Attack & Skill Speed + Minute-by-Minute Threat + World Event / Elite / Boss Phase 3 acceleration!
          const isBossFrenzy = getMaxFinalBossPhase() >= 3;
          let cdRate = ENEMY_ATTACK_SPEED_MULT * ts.skillTempoMult;
          if (worldEventState.activeEvent && worldEventState.activeEvent.id === 'blood_moon') cdRate *= 1.25;
          if (e.eliteId === 'enraged' && e.hp <= e.maxHp * 0.5) cdRate *= 1.25;
          if (isBossFrenzy) {
            cdRate *= 1.50; // +50% Enemy Attack & Skill Speed in Phase 3 Chaos!
            if (Math.random() < 0.22) createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.4, e.z, 0xef4444, 1, 0.75);
          }
          e.skillCooldown -= dt * cdRate;

          // Elite Modifier #8: BASTION Shield Regeneration after 5s without taking damage
          if (e.eliteId === 'bastion' && e.bastionMaxShield > 0 && e.bastionShield < e.bastionMaxShield) {
            if (e.bastionRegenDelay > 0) {
              e.bastionRegenDelay = Math.max(0, e.bastionRegenDelay - dt);
            } else {
              e.bastionShield = Math.min(e.bastionMaxShield, e.bastionShield + e.bastionMaxShield * 0.16 * dt);
              e.regenAccum += dt;
              if (e.regenAccum >= 0.45) { e.regenAccum = 0; updateEnemyLabel(e); }
            }
          }

          // Elite Modifier #5: BLINKER teleports beside/behind the Worm or Dragon every 6.5s!
          if (e.eliteId === 'blinker' && dist > 6 && dist < 34) {
            e.blinkCooldown -= dt;
            if (e.blinkCooldown <= 0) {
              e.blinkCooldown = 6.5;
              const blinkAng = (targetP.yaw || 0) + Math.PI + (Math.random() - 0.5) * 1.4;
              const bx = THREE.MathUtils.clamp(targetP.x + Math.sin(blinkAng) * 5.8, -(WORLD_HALF - 4), WORLD_HALF - 4);
              const bz = THREE.MathUtils.clamp(targetP.z + Math.cos(blinkAng) * 5.8, -(WORLD_HALF - 4), WORLD_HALF - 4);
              createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, 0xa855f7, 12, 1.0);
              e.x = bx;
              e.z = bz;
              createShockwaveRing(e.x, getTerrainHeight(e.x, e.z) + 0.3, e.z, 0xa855f7, 4.0);
              spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.2, e.z), '⚡ BLINK!', '#c084fc');
            }
          }
          if (e.cloneCooldown > 0) e.cloneCooldown = Math.max(0, e.cloneCooldown - dt);
          if (e.meleeSwingTimer > 0) e.meleeSwingTimer = Math.max(0, e.meleeSwingTimer - dt);
          if (e.slashAnimTimer > 0) e.slashAnimTimer = Math.max(0, e.slashAnimTimer - dt);

          // 8. SPECIAL CRIMSON WARRIOR: Second Slash of Melee Double-Hit (checks actual local distance so dashing dodges!)
          if (e.type === 'crimson' && e.pendingDoubleHitTimer > 0) {
            e.pendingDoubleHitTimer -= dt;
            if (e.pendingDoubleHitTimer <= 0 && !gameState.gameOver && !gameState.victory && !isHostDowned) {
              e.slashAnimTimer = 0.26;
              sound.playSwordSlash();
              const slash2Reach = (gameState.isDragon ? 4.8 : 3.2) * Math.min(1.50, e.baseScale);
              if (localDist < slash2Reach) {
              const d2 = localDist || 1;
              const nx2 = localDx / d2;
              const nz2 = localDz / d2;
              if (gameState.isDragon) {
                hurtDragonByEnemy('crimson', false, e, nx2, nz2, {
                  invulnSec: 0.95 + getEquipmentBonuses().invulnBonus * 0.6,
                  knockForce: 11,
                  shake: 0.82,
                  fxColor: 0xdc2626,
                  label: '⚔️ DOUBLE HIT!',
                  popupColor: '#f43f5e',
                  deathReason: 'Cut down by a Crimson Warrior Double-Slash during the Godzilla battle!'
                });
              } else {
                player.invulnTimer = 1.15 + getEquipmentBonuses().invulnBonus;
                player.vx += nx2 * 14;
                player.vz += nz2 * 14;
                triggerScreenShake(0.85, true);
                sound.playPlayerHurt();
                const dmg2 = getEnemyCoinDamage('crimson', false, e); // -5 coin + -5% coin
                const c2Loss = tryTriggerIronAegis(dmg2.total).amount;
                recordClassProgress('damage_taken', c2Loss);
                modifyCoins(-c2Loss);
                createParticleBurst(player.x, player.y + 1.3, player.z, 0xdc2626, 16, 1.25);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.5, player.z), `⚔️ -${c2Loss} 🪙 DOUBLE HIT!!`, '#f43f5e');
              }
              giveEnemyExp(e, 6);
              }
            }
          }

          // 5. STRONG ORANGE: Regenerative Skill (5% of max HP per second)
          if (e.type === 'orange' && e.hp > 0 && e.hp < e.maxHp) {
            const healAmt = e.maxHp * 0.05 * dt;
            e.hp = Math.min(e.maxHp, e.hp + healAmt);
            e.regenAccum += dt;
            if (Math.random() < 0.22) {
              createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.5, e.z, 0x4ade80, 1, 0.55);
            }
            if (e.regenAccum >= 0.45) {
              e.regenAccum = 0;
              updateEnemyLabel(e);
            }
          }

          // 7. SPECIAL SALAMANDER: Reusable 2-Second Invisibility Skill
          if (e.type === 'salamander') {
            if (e.invisibleTimer > 0) {
              e.invisibleTimer = Math.max(0, e.invisibleTimer - dt);
              e.mesh.visible = false;
              if (e.invisibleTimer <= 0) {
                e.mesh.visible = true;
                e.invisCooldown = 6.5;
                sound.playVanish();
                const sy = getTerrainHeight(e.x, e.z) + 1.0;
                createParticleBurst(e.x, sy, e.z, 0xa3e635, 14, 1.0);
                spawnFloatingPopup(new THREE.Vector3(e.x, sy + 1.3, e.z), '🧪 PLAGUE REAPPEARED!', '#bef264');
              }
            } else {
              e.mesh.visible = true;
              e.invisCooldown -= dt;
              if (e.invisCooldown <= 0 && dist < 32) {
                e.invisibleTimer = 2.0;
                e.mesh.visible = false;
                sound.playVanish();
                const sy = getTerrainHeight(e.x, e.z) + 1.0;
                createParticleBurst(e.x, sy, e.z, 0xa3e635, 16, 1.1);
                spawnFloatingPopup(new THREE.Vector3(e.x, sy + 1.3, e.z), '🧪 PLAGUE VANISH (2s)!', '#d9f99d');
              }
            }
          }

          // Active Skill State Machine (accelerates with World Threat Level!)
          if (e.skillState === 'telegraph') {
            e.skillTimer -= dt * ENEMY_ATTACK_SPEED_MULT * Math.min(1.45, ts.skillTempoMult);
            e.yaw = Math.atan2(dx, dz);
            const ey = getTerrainHeight(e.x, e.z);
            if (e.type === 'phantom' && Math.random() < 0.6) {
              createParticleBurst(e.x, ey + 1.4, e.z, 0x38bdf8, 1, 0.75);
            } else if (e.type === 'beetle' && Math.random() < 0.55) {
              createParticleBurst(e.x, ey + 1.0, e.z, 0xc084fc, 1, 0.65);
            } else if (e.type === 'chocolate' && Math.random() < 0.55) {
              createParticleBurst(e.x, ey + 1.4, e.z, 0x86efac, 1, 0.65);
            } else if (e.type === 'spirit_fire' && Math.random() < 0.65) {
              createParticleBurst(e.x, ey + 1.8, e.z, 0xf97316, 1, 0.75);
            } else if (e.type === 'spirit_earth' && Math.random() < 0.65) {
              createParticleBurst(e.x, ey + 1.8, e.z, 0xf59e0b, 1, 0.8);
            } else if (e.type === 'spirit_lightning' && Math.random() < 0.65) {
              createParticleBurst(e.x, ey + 1.8, e.z, 0xfacc15, 1, 0.75);
            } else if (e.type === 'spirit_wind' && Math.random() < 0.6) {
              createParticleBurst(e.x, ey + 1.7, e.z, 0x34d399, 1, 0.7);
            } else if (e.type === 'spirit_water') {
              if (!e.waterFanMesh) {
                const fanGeo = new THREE.CircleGeometry(13.5, 22, -0.58, 1.16);
                fanGeo.rotateX(-Math.PI / 2);
                const fanMesh = new THREE.Mesh(
                  fanGeo,
                  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
                );
                fanMesh.position.set(0, 0.25, 0);
                fanMesh.rotation.y = -Math.PI / 2;
                fanMesh.scale.setScalar(1 / e.baseScale);
                e.mesh.add(fanMesh);
                e.waterFanMesh = fanMesh;
              }
              if (e.waterFanMesh) {
                e.waterFanMesh.material.opacity = 0.25 + (1 - Math.max(0, e.skillTimer / 0.58)) * 0.42;
              }
            } else if (e.type === 'black' && Math.random() < 0.65) {
              createParticleBurst(e.x, ey + 1.4, e.z, 0xf43f5e, 1, 0.7);
            } else if (e.type === 'crimson' && Math.random() < 0.7) {
              createParticleBurst(e.x, ey + 2.0, e.z, 0xdc2626, 1, 0.85);
            }

            if (e.skillTimer <= 0) {
              const dNorm = dist || 1;
              e.skillDirX = dx / dNorm;
              e.skillDirZ = dz / dNorm;

              if (e.type === 'salamander') {
                // 7 Green Poison Projectiles in a Fan Shape!
                const baseAng = Math.atan2(dx, dz);
                const sy = ey + 1.15;
                const fanCount = 7;
                const halfSpread = 0.48;
                for (let k = 0; k < fanCount; k++) {
                  const offset = -halfSpread + (k / (fanCount - 1)) * (halfSpread * 2);
                  const ang = baseAng + offset;
                  const fx = Math.sin(ang);
                  const fz = Math.cos(ang);
                  spawnEnemyProjectile('poison', e.x + fx * 1.6, sy, e.z + fz * 1.6, fx, fz, 17.5);
                }
                sound.playPoisonTick();
                e.skillState = 'none';
                e.skillCooldown = 4.6;
              } else if (e.type === 'chocolate') {
                // 1 Pale-Green Mire Ooze Slow Projectile (30% Slow for 3s, NO Stun!)
                spawnEnemyProjectile('chocolate_slow', e.x + e.skillDirX * 1.4, ey + 1.35, e.z + e.skillDirZ * 1.4, e.skillDirX, e.skillDirZ, 19.5);
                sound.playSpit();
                e.skillState = 'none';
                e.skillCooldown = 3.5;
              } else if (e.type === 'spirit_fire') {
                // Fire Spirit: 3-Fan Fireball Projectile + Burn (ticks every 0.5s)
                const baseAng = Math.atan2(dx, dz);
                for (const offset of [-0.26, 0, 0.26]) {
                  const ang = baseAng + offset;
                  const fx = Math.sin(ang);
                  const fz = Math.cos(ang);
                  spawnEnemyProjectile('fire_spirit', e.x + fx * 1.5, ey + 1.65, e.z + fz * 1.5, fx, fz, 21.0);
                }
                sound.playFireBreath();
                e.skillState = 'none';
                e.skillCooldown = 3.8;
              } else if (e.type === 'spirit_water') {
                // Water Spirit: Fan-Shaped Tidal AoE Wave!
                if (e.waterFanMesh) {
                  e.mesh.remove(e.waterFanMesh);
                  e.waterFanMesh = null;
                }
                const waveYaw = Math.atan2(dx, dz);
                const fanRange = 13.5;
                const halfSpread = 0.58;
                sound.playWaterWave();
                for (let k = 0; k < 9; k++) {
                  const a = waveYaw - halfSpread + (k / 8) * (halfSpread * 2);
                  for (const r of [5.5, 9.5, 13.0]) {
                    const wx = e.x + Math.sin(a) * r;
                    const wz = e.z + Math.cos(a) * r;
                    createParticleBurst(wx, getTerrainHeight(wx, wz) + 1.0, wz, k % 2 === 0 ? 0x38bdf8 : 0xbae6fd, 2, 1.15);
                  }
                }
                createShockwaveRing(e.x + Math.sin(waveYaw) * 5.5, ey + 0.4, e.z + Math.cos(waveYaw) * 5.5, 0x0ea5e9, 7.5);
                if (coop && coop.isHost) {
                  coop.broadcast({
                    type: 'coop_aoe_fx',
                    kind: 'water_fan',
                    x: Number(e.x.toFixed(2)),
                    z: Number(e.z.toFixed(2)),
                    yaw: Number(waveYaw.toFixed(3)),
                    radius: fanRange
                  });
                }

                const hitPad = gameState.isDragon ? 2.2 : 0.85;
                const pAng = Math.atan2(localDx, localDz);
                let angDiff = pAng - waveYaw;
                while (angDiff > Math.PI) angDiff -= Math.PI * 2;
                while (angDiff < -Math.PI) angDiff += Math.PI * 2;
                const inFan = localDist <= fanRange + hitPad && (localDist < 3.2 || Math.abs(angDiff) <= halfSpread + 0.12);

                if (inFan && !gameState.gameOver && !gameState.victory && !isHostDowned && player.invulnTimer <= 0) {
                  const nxW = localDx / (localDist || 1);
                  const nzW = localDz / (localDist || 1);
                  if (gameState.isDragon) {
                    hurtDragonByEnemy('spirit_water', true, e, nxW, nzW, {
                      invulnSec: 0.75 + getEquipmentBonuses().invulnBonus * 0.5,
                      knockForce: 12,
                      fxColor: 0x38bdf8,
                      label: '💧 TIDAL FAN!',
                      popupColor: '#7dd3fc'
                    });
                  } else {
                    player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                    const dmg = getEnemyCoinDamage('spirit_water', true, e);
                    const wLoss = tryTriggerIronAegis(dmg.total).amount;
                    recordClassProgress('damage_taken', wLoss);
                    modifyCoins(-wLoss);
                    player.vx += nxW * 13;
                    player.vz += nzW * 13;
                    triggerScreenShake(0.68, true);
                    sound.playPlayerHurt();
                    spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.0, player.z), `💧 -${wLoss} 🪙 TIDAL WAVE!`, '#7dd3fc');
                  }
                }
                e.skillState = 'none';
                e.skillCooldown = 4.0;
              } else if (e.type === 'spirit_wind') {
                // Wind Spirit: 3 Continuous Rapid Wind Blades
                e.skillState = 'burst';
                e.burstLeft = 3;
                e.burstTimer = 0;
              } else if (e.type === 'spirit_earth') {
                // Earth Spirit: 1 Giant Knockback Boulder Projectile
                spawnEnemyProjectile('earth_spirit', e.x + e.skillDirX * 1.8, ey + 1.8, e.z + e.skillDirZ * 1.8, e.skillDirX, e.skillDirZ, 19.5);
                sound.playBoulderThrow();
                e.skillState = 'none';
                e.skillCooldown = 4.2;
              } else if (e.type === 'spirit_lightning') {
                // Lightning Spirit: 3-Fan Electric Projectiles + 1.0s Stun!
                const baseAng = Math.atan2(dx, dz);
                for (const offset of [-0.28, 0, 0.28]) {
                  const ang = baseAng + offset;
                  const lx = Math.sin(ang);
                  const lz = Math.cos(ang);
                  spawnEnemyProjectile('lightning_spirit', e.x + lx * 1.5, ey + 1.65, e.z + lz * 1.5, lx, lz, 22.0);
                }
                sound.playStun();
                e.skillState = 'none';
                e.skillCooldown = 4.2;
              } else if (e.type === 'crimson') {
                // Throw Crimson Paralyze Blade Projectile (-5 coins + 2.0s Paralyze)
                const cy = ey + 2.1;
                spawnEnemyProjectile('crimson', e.x + e.skillDirX * 2.0, cy, e.z + e.skillDirZ * 2.0, e.skillDirX, e.skillDirZ, 24.0);
                e.slashAnimTimer = 0.28;
                sound.playSwordSlash();
                e.skillState = 'none';
                e.skillCooldown = 3.6;
              } else if (e.type === 'black') {
                // Begin 3-shot continuous black projectile burst
                e.skillState = 'burst';
                e.burstLeft = 3;
                e.burstTimer = 0;
              } else {
                // Melee Leap / Dash (Red Jump, Purple Dash, Blue Faster & Farther Dash)
                e.skillState = 'active';
                if (e.type === 'phantom') e.skillTimer = 0.58;      // Farther dash
                else if (e.type === 'beetle') e.skillTimer = 0.50;  // Standard dash
                else e.skillTimer = 0.44;                           // Red jump pounce
                sound.playHop();
              }
            }
          } else if (e.skillState === 'burst') {
            // 6. STRONG BLACK & WIND SPIRIT: Continuous 3-shot burst (accelerates with World Threat Level!)
            e.burstTimer -= dt * ENEMY_ATTACK_SPEED_MULT * Math.min(1.40, ts.skillTempoMult);
            e.yaw = Math.atan2(dx, dz);
            const strafeAng = e.yaw + (Math.PI / 2) * e.freeStrafeSign;
            e.x += Math.sin(strafeAng) * (e.speed * 0.72) * dt;
            e.z += Math.cos(strafeAng) * (e.speed * 0.72) * dt;

            if (e.burstTimer <= 0 && e.burstLeft > 0) {
              const dNorm = dist || 1;
              const bx = dx / dNorm;
              const bz = dz / dNorm;
              const by = getTerrainHeight(e.x, e.z) + (e.type === 'spirit_wind' ? 1.65 : 1.35);
              if (e.type === 'spirit_wind') {
                spawnEnemyProjectile('wind_spirit', e.x + bx * 1.5, by, e.z + bz * 1.5, bx, bz, 25.0);
                e.burstTimer = 0.16;
              } else {
                spawnEnemyProjectile('black', e.x + bx * 1.4, by, e.z + bz * 1.4, bx, bz, 23.0);
                e.burstTimer = 0.18;
              }
              sound.playSpit();
              e.burstLeft -= 1;
            }
            if (e.burstLeft <= 0) {
              e.skillState = 'none';
              e.skillCooldown = e.type === 'spirit_wind' ? 3.4 : 3.2;
            }
          } else if (e.skillState === 'active') {
            e.skillTimer -= dt;
            let dashMult = 2.1;
            if (e.type === 'phantom') dashMult = 3.15;      // Strong Blue: Faster & farther dash!
            else if (e.type === 'beetle') dashMult = 2.25;  // Basic Purple: Standard dash

            e.x += e.skillDirX * (e.speed * dashMult) * dt;
            e.z += e.skillDirZ * (e.speed * dashMult) * dt;

            if (e.type === 'slime') {
              skillHop = Math.sin(Math.max(0, e.skillTimer / 0.44) * Math.PI) * 3.4;
            } else if (e.type === 'phantom' && Math.random() < 0.7) {
              createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, 0x38bdf8, 1, 0.75);
            } else if (e.type === 'beetle' && Math.random() < 0.5) {
              createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 0.9, e.z, 0xc084fc, 1, 0.6);
            }

            if (e.skillTimer <= 0) {
              e.skillState = 'none';
              if (e.type === 'phantom') e.skillCooldown = 4.8;
              else if (e.type === 'beetle') e.skillCooldown = 5.0;
              else e.skillCooldown = 4.2;
            }
          } else {
            // Movement & Skill Trigger Logic (+2m aggro pressure during Worm phase; Phase 2+ auto-aggros Dragon!)
            const effectiveAggro = (getMaxFinalBossPhase() >= 2)
              ? 999
              : (e.aggroRange + (gameState.isDragon ? 0 : WORM_PHASE_AGGRO_BONUS));
            if (dist < effectiveAggro && dist > 0.6) {
              const targetYaw = Math.atan2(dx, dz);
              let diff = targetYaw - e.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              e.yaw += diff * Math.min(1, dt * (e.type === 'black' ? 12 : 8.5));

              if (e.slowTimer > 0) {
                e.slowTimer = Math.max(0, e.slowTimer - dt);
                if (Math.random() < 0.28) createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.1, e.z, 0x7dd3fc, 1, 0.45);
              }
              const slowMult = e.slowTimer > 0 ? 0.65 : 1.0;
              let boostMult = 1.0;
              if (e.eliteId === 'enraged' && e.hp <= e.maxHp * 0.5) boostMult *= 1.32;
              if (worldEventState.activeEvent) {
                if (worldEventState.activeEvent.id === 'blood_moon') boostMult *= 1.22;
                else if (worldEventState.activeEvent.id === 'thunder_storm') boostMult *= 1.15;
              }
              if (getMaxFinalBossPhase() >= 3) boostMult *= 1.35; // Phase 3 Enemy Frenzy (+35% Movement Speed!)
              if (!gameState.isDragon) boostMult *= WORM_PHASE_ENEMY_SPEED_MULT; // Slightly tougher Worm-phase pressure!
              const moveSpd = ((e.type === 'salamander' && e.invisibleTimer > 0) ? e.speed * 1.28 : e.speed) * slowMult * boostMult;

              if (e.type === 'black' || e.type === 'spirit_wind') {
                // Strong Black & Wind Spirit dart laterally around the player!
                e.freeMoveTimer -= dt;
                if (e.freeMoveTimer <= 0) {
                  e.freeMoveTimer = 0.42 + Math.random() * 0.55;
                  e.freeStrafeSign = Math.random() < 0.5 ? -1 : 1;
                }
                const flankOffset = dist < 11 ? (Math.PI * 0.45 * e.freeStrafeSign) : (0.52 * e.freeStrafeSign);
                const moveYaw = e.yaw + flankOffset;
                e.x += Math.sin(moveYaw) * moveSpd * dt;
                e.z += Math.cos(moveYaw) * moveSpd * dt;
              } else if (e.type === 'chocolate' || e.type === 'spirit_fire' || e.type === 'spirit_lightning' || e.type === 'spirit_earth') {
                // Mire Ooze & ranged Elemental Spirits maintain mid-range
                if (dist > 13.5) {
                  e.x += Math.sin(e.yaw) * moveSpd * dt;
                  e.z += Math.cos(e.yaw) * moveSpd * dt;
                } else if (dist < 7.5) {
                  e.x -= Math.sin(e.yaw) * (moveSpd * 0.72) * dt;
                  e.z -= Math.cos(e.yaw) * (moveSpd * 0.72) * dt;
                } else {
                  const strafeYaw = e.yaw + Math.sin(timeSec * 2.5 + e.phase) * 0.9;
                  e.x += Math.sin(strafeYaw) * (moveSpd * 0.55) * dt;
                  e.z += Math.cos(strafeYaw) * (moveSpd * 0.55) * dt;
                }
              } else if (e.type === 'spirit_water') {
                // Water Spirit glides into fan-wave range
                if (dist > 9.5) {
                  e.x += Math.sin(e.yaw) * moveSpd * dt;
                  e.z += Math.cos(e.yaw) * moveSpd * dt;
                } else {
                  const strafeYaw = e.yaw + Math.sin(timeSec * 2.8 + e.phase) * 0.85;
                  e.x += Math.sin(strafeYaw) * (moveSpd * 0.60) * dt;
                  e.z += Math.cos(strafeYaw) * (moveSpd * 0.60) * dt;
                }
              } else if (e.type === 'salamander') {
                const weave = Math.sin(timeSec * 4.5 + e.phase) * 0.25;
                if (dist > 10.5 || e.invisibleTimer > 0) {
                  e.x += Math.sin(e.yaw + weave) * moveSpd * dt;
                  e.z += Math.cos(e.yaw + weave) * moveSpd * dt;
                }
              } else {
                const weave = Math.sin(timeSec * 4.5 + e.phase) * (e.type === 'phantom' ? 0.24 : 0.12);
                e.x += Math.sin(e.yaw + weave) * moveSpd * dt;
                e.z += Math.cos(e.yaw + weave) * moveSpd * dt;
              }

              // Trigger Unique Enemy Skills (Active in BOTH Worm & Dragon Boss Battles!)
              if (e.skillCooldown <= 0) {
                if (e.type === 'crimson' && dist > 5.5 && dist < 29) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.32;
                } else if (e.type === 'salamander' && dist < 26 && e.invisibleTimer <= 0) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.48;
                } else if (e.type === 'black' && dist < 26) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.34;
                } else if (e.type === 'chocolate' && dist < 23) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.42;
                } else if (e.type === 'spirit_fire' && dist < 25) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.45;
                } else if (e.type === 'spirit_water' && dist < 13.5) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.58;
                } else if (e.type === 'spirit_wind' && dist < 26) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.30;
                } else if (e.type === 'spirit_earth' && dist < 25) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.55;
                } else if (e.type === 'spirit_lightning' && dist < 25) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.45;
                } else if (e.type === 'phantom' && dist < 23 && dist > 3.2) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.44;
                } else if (e.type === 'beetle' && dist < 15.5 && dist > 3.0) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.62;
                } else if (e.type === 'slime' && dist < 11.5 && dist > 2.6) {
                  e.skillState = 'telegraph';
                  e.skillTimer = 0.44;
                }
              }
            } else {
              // Patrol or seek nearest coin to level up!
              let seekCoin = null;
              let bestCoinDist = 14;
              for (const c of coinsList) {
                const cd = Math.hypot(c.x - e.x, c.z - e.z);
                if (cd < bestCoinDist) {
                  bestCoinDist = cd;
                  seekCoin = c;
                }
              }

              if (seekCoin && e.type !== 'black') {
                const cyaw = Math.atan2(seekCoin.x - e.x, seekCoin.z - e.z);
                e.yaw = cyaw;
                e.x += Math.sin(e.yaw) * (e.speed * 0.85) * dt;
                e.z += Math.cos(e.yaw) * (e.speed * 0.85) * dt;
              } else {
                e.wanderTimer -= dt;
                if (e.wanderTimer <= 0) {
                  e.wanderTimer = e.type === 'black' ? (0.45 + Math.random() * 0.6) : (0.9 + Math.random() * 1.5);
                  e.wanderYaw = Math.random() * Math.PI * 2;
                }
                let diff = e.wanderYaw - e.yaw;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                e.yaw += diff * Math.min(1, dt * 8);
                const roamFactor = e.type === 'black' ? 0.80 : 0.62;
                e.x += Math.sin(e.yaw) * (e.speed * roamFactor) * dt;
                e.z += Math.cos(e.yaw) * (e.speed * roamFactor) * dt;
              }
            }
          }
        }

        // Knockback decay
        if (Math.hypot(e.vx, e.vz) > 0.1) {
          e.x += e.vx * dt;
          e.z += e.vz * dt;
          e.vx *= Math.pow(0.05, dt);
          e.vz *= Math.pow(0.05, dt);
        }

        e.x = THREE.MathUtils.clamp(e.x, -(WORLD_HALF - 3), WORLD_HALF - 3);
        e.z = THREE.MathUtils.clamp(e.z, -(WORLD_HALF - 3), WORLD_HALF - 3);

        const groundY = getTerrainHeight(e.x, e.z);
        const isFloatMage = isPureSpiritEnemyType(e.type);
        const hop = skillHop > 0
          ? skillHop
          : (isFloatMage
            ? 0.36 + Math.sin(timeSec * 5.5 + e.phase) * 0.22
            : Math.abs(Math.sin(timeSec * (e.type === 'orange' ? 5.2 : 8.2) + e.phase)) * 0.14);

        e.mesh.position.set(e.x, groundY + hop, e.z);
        e.mesh.rotation.y = e.yaw;

        // Universal Medieval Marching Stride & Flowing Cape Animation!
        const legL = e.mesh.getObjectByName('legL');
        const legR = e.mesh.getObjectByName('legR');
        const strideSpd = e.skillState === 'active' ? 16 : (e.type === 'black' || e.type === 'spirit_wind' ? 12 : 8.5);
        const strideAmp = isFloatMage ? 0.12 : (e.skillState === 'active' ? 0.82 : 0.48);
        if (legL) legL.rotation.x = Math.sin(timeSec * strideSpd + e.phase) * strideAmp;
        if (legR) legR.rotation.x = -Math.sin(timeSec * strideSpd + e.phase) * strideAmp;

        const cape = e.mesh.getObjectByName('enemyCape');
        if (cape) cape.rotation.x = 0.18 + Math.sin(timeSec * 6.5 + e.phase) * 0.10;

        // Weapon Arm Animations (Swords, Lances, Bows, Crossbows, Staves)
        const stdArmL = e.mesh.getObjectByName('armL');
        const stdArmR = e.mesh.getObjectByName('armR');
        if (stdArmL && stdArmR) {
          if (e.type === 'chocolate' || e.type === 'spirit_wind') {
            // Archers raise bow steady when telegraphing/firing
            stdArmL.rotation.x = e.skillState === 'telegraph' || e.skillState === 'burst' ? -0.42 : -0.16;
            stdArmR.rotation.x = e.skillState === 'telegraph' || e.skillState === 'burst' ? -0.35 : Math.sin(timeSec * 5 + e.phase) * 0.18;
          } else if (e.type === 'beetle') {
            // Violet Lancer levels jousting lance forward during dash charge!
            stdArmR.rotation.x = e.skillState === 'active' ? -0.52 : Math.sin(timeSec * 7 + e.phase) * 0.24;
            stdArmL.rotation.x = -0.14;
          } else if (isFloatMage || e.type === 'salamander' || e.type === 'spirit_earth') {
            // Warlocks, Clerics, Inquisitors, Geomancers & Plague Doctors lift staves while casting!
            stdArmR.rotation.x = e.skillState === 'telegraph' ? -0.62 : Math.sin(timeSec * 4.5 + e.phase) * 0.22;
            stdArmL.rotation.x = e.skillState === 'telegraph' ? -0.45 : -Math.sin(timeSec * 4.5 + e.phase) * 0.20;
          } else {
            // Footmen, Duelists & Crossbowmen swing weapons actively in combat!
            const wSpd = (dist < 6.0 || e.skillState === 'active' || e.skillState === 'burst') ? 18 : 8.5;
            const wAmp = (dist < 6.0 || e.skillState === 'active') ? 0.78 : 0.30;
            stdArmR.rotation.x = Math.sin(timeSec * wSpd + e.phase) * wAmp;
            stdArmL.rotation.x = -Math.sin(timeSec * wSpd + e.phase) * (wAmp * 0.65);
          }
        }

        const elRing = e.mesh.getObjectByName('eliteAuraRing');
        if (elRing) elRing.rotation.z = timeSec * 4.5;
        const ovRing = e.mesh.getObjectByName('overlevelRing');
        if (ovRing) ovRing.rotation.z = -timeSec * 3.2;
        animateEnemySpiritAndEliteAura(e, timeSec);

        if (e.type === 'phantom') {
          const ring = e.mesh.getObjectByName('phantomRing');
          if (ring) ring.rotation.z = timeSec * 5.4;
        } else if (e.type === 'black') {
          const ring = e.mesh.getObjectByName('blackRing');
          if (ring) ring.rotation.z = -timeSec * 7.5;
        } else if (e.type === 'orange') {
          const armL = e.mesh.getObjectByName('orangeArmL');
          const armR = e.mesh.getObjectByName('orangeArmR');
          const swingSpeed = dist < 5.5 ? 24 : 5.5;
          const swingAmp = dist < 5.5 ? 1.20 : 0.32;
          if (armL) armL.rotation.x = Math.sin(timeSec * swingSpeed + e.phase) * swingAmp;
          if (armR) armR.rotation.x = -Math.sin(timeSec * swingSpeed + e.phase) * swingAmp;
        } else if (e.type === 'crimson') {
          const ring = e.mesh.getObjectByName('crimsonRing');
          if (ring) ring.rotation.z = timeSec * 6.5;
          const swL = e.mesh.getObjectByName('crimsonSwordL');
          const swR = e.mesh.getObjectByName('crimsonSwordR');
          const slSpd = e.slashAnimTimer > 0 ? 28 : 9;
          const slAmp = e.slashAnimTimer > 0 ? 1.35 : 0.35;
          if (swL) swL.rotation.x = Math.sin(timeSec * slSpd + e.phase) * slAmp;
          if (swR) swR.rotation.x = -Math.sin(timeSec * slSpd + e.phase) * slAmp;
        }

        if (e.hitFlash > 0) {
          e.hitFlash -= dt;
          e.mesh.scale.setScalar(e.baseScale * 1.14);
        } else {
          e.mesh.scale.setScalar(e.baseScale);
        }

        // Collision / Melee Attack with Local Player (Innate Dragon Collision + Enemy Counter-Attacks!)
        const baseHitR = e.type === 'orange' ? 2.15 : (e.type === 'crimson' ? 2.0 : 1.7);
        const hitRadius = (gameState.isDragon ? 3.3 : baseHitR) * Math.min(1.50, e.baseScale);
        if (!pause && !isHostDowned && localDist < hitRadius) {
          // Innate Dragon Collision Mechanic: Balanced Base DMG (+ Collision Flat/Pct & AoE Shockwave Passives!)
          if (gameState.isDragon && e.dragonColCd <= 0) {
            e.dragonColCd = 0.50;
            const colDmg = getDragonCollisionDamage();
            const rnx = -localDx / (localDist || 1);
            const rnz = -localDz / (localDist || 1);
            const colX = e.x;
            const colZ = e.z;
            const colY = getTerrainHeight(colX, colZ) + 1.4;
            if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
            createParticleBurst(colX, colY, colZ, 0xf97316, 12, 1.15);
            spawnFloatingPopup(new THREE.Vector3(colX, colY + 1.1, colZ), `🐉 SLAM -${colDmg}!`, '#fb923c');
            damageEnemy(e, i, colDmg, rnx * 1.5, rnz * 1.5, { fromPlayer: true, isCollision: true });
            triggerCollisionShockwave(colX, colZ, colDmg, e, false);
            if (!enemiesList[i] || enemiesList[i] !== e) continue;
          }

          // Orange has VERY FAST melee attack speed (0.45s rapid strikes!)
          const canStrike = e.type === 'orange'
            ? (e.meleeSwingTimer <= 0 && player.invulnTimer <= 0.35)
            : (player.invulnTimer <= 0);

          if (canStrike) {
            const bHit = getEquipmentBonuses();
            const nx = localDx / (localDist || 1);
            const nz = localDz / (localDist || 1);

            if (e.type === 'orange') {
              e.meleeSwingTimer = (getMaxFinalBossPhase() >= 3) ? 0.23 : 0.37; // +20% faster Orange Golem rapid strikes!
            } else if (e.type === 'crimson') {
              // Hit 1 now, Hit 2 follows 0.22s later!
              e.slashAnimTimer = 0.30;
              e.pendingDoubleHitTimer = 0.22;
            }

            if (gameState.isDragon) {
              if (e.type === 'crimson') sound.playSwordSlash();
              const invSec = e.type === 'orange'
                ? (0.42 + bHit.invulnBonus * 0.25)
                : (0.85 + bHit.invulnBonus * 0.6);
              hurtDragonByEnemy(e.type, false, e, nx, nz, {
                invulnSec: invSec,
                knockForce: e.type === 'orange' ? 8 : 10,
                shake: e.tier === 'basic' ? 0.50 : 0.72,
                label: e.type === 'crimson' ? '⚔️ SLASH 1!' : (e.type === 'orange' ? '🟠 SLAM!' : ''),
                popupColor: e.tier === 'basic' ? '#fb7185' : '#f43f5e'
              });
            } else {
              const dmgInfo = getEnemyCoinDamage(e.type, false, e);
              let tierRed = 0;
              if (e.tier === 'basic' && bHit.basicDmgRed > 0) tierRed = bHit.basicDmgRed;
              else if (e.tier === 'strong' && bHit.strongDmgRed > 0) tierRed = bHit.strongDmgRed;
              let coinLoss = tierRed > 0 ? Math.max(1, Math.round(dmgInfo.total * (1 - tierRed))) : dmgInfo.total;
              coinLoss = tryTriggerIronAegis(coinLoss).amount;
              recordClassProgress('damage_taken', coinLoss);
              player.invulnTimer = e.type === 'orange'
                ? (0.40 + bHit.invulnBonus * 0.25)
                : ((e.type === 'crimson' ? 1.2 : 1.15) + bHit.invulnBonus);

              player.vx += nx * (e.type === 'orange' ? 11 : (e.type === 'crimson' ? 9 : 15));
              player.vz += nz * (e.type === 'orange' ? 11 : (e.type === 'crimson' ? 9 : 15));
              triggerScreenShake(e.tier === 'basic' ? 0.55 : 0.80, true);
              if (e.type === 'crimson') sound.playSwordSlash();
              sound.playPlayerHurt();

              modifyCoins(-coinLoss);
              spawnFloatingPopup(
                new THREE.Vector3(player.x, player.y + 2.0, player.z),
                e.type === 'crimson'
                  ? `⚔️ -${coinLoss} 🪙 SLASH 1!`
                  : (e.type === 'orange' ? `-${coinLoss} 🪙 SLAM!` : `-${coinLoss} 🪙 OUCH!`),
                e.tier === 'basic' ? '#fb7185' : '#f43f5e'
              );
            }

            if (gameState.gameOver) return;
            giveEnemyExp(e, 8);

            if (e.type === 'salamander') {
              applyPoison(gameState.isDragon ? 6.0 : 9.0);
            } else if (e.type === 'phantom') {
              cloneShadowPhantom(e);
            }

            // Elite Modifier #3: LIFESTEAL heals 14% Max HP when hitting the Worm or Dragon!
            if (e.eliteId === 'lifesteal' && e.hp > 0 && e.hp < e.maxHp) {
              const lsHeal = Math.max(2, Math.round(e.maxHp * 0.14));
              e.hp = Math.min(e.maxHp, e.hp + lsHeal);
              updateEnemyLabel(e);
              createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.4, e.z, 0xe11d48, 12, 1.0);
              spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.3, e.z), `🩸 +${lsHeal} HP`, '#fb7185');
            }

            // Vanguard Knight & Spiked Carapace Thorns Reflect + Stun!
            if (bHit.thornsMult > 0 && enemiesList[i] === e) {
              const thDmg = gameState.isDragon
                ? Math.max(14, Math.round(DRAGON_BASE_COLLISION_DMG * 0.90 * bHit.thornsMult))
                : Math.max(2, getWormDamage() * bHit.thornsMult);
              if (bHit.knightThornsStunSec > 0) {
                e.stunnedTimer = Math.max(e.stunnedTimer || 0, bHit.knightThornsStunSec);
                createShockwaveRing(e.x, getTerrainHeight(e.x, e.z) + 0.4, e.z, 0x38bdf8, 5.0);
              }
              spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.1, e.z), bHit.knightThornsStunSec > 0 ? `🛡️ THORNS STUN -${Math.round(thDmg)}!` : `🪲 THORNS -${Math.round(thDmg)}!`, '#7dd3fc');
              damageEnemy(e, i, thDmg, -nx * 1.4, -nz * 1.4, { fromPlayer: true, isDot: true });
            }
          }
        }
      }

      // Optimization: Quietly cull distant non-special minions far from ALL players during 3-Boss chaos!
      const inBossBattle = Boolean(gameState.isDragon || isAnyFinalBossActive());
      const cullCap = Math.max(18, DRAGON_BATTLE_MAX_ENEMIES + 4);
      const cullDist = coop ? 120 : 72;
      if (!pause && inBossBattle && enemiesList.length > cullCap) {
        for (let ci = enemiesList.length - 1; ci >= 0 && enemiesList.length > cullCap; ci--) {
          const ce = enemiesList[ci];
          const nearP = (coop && typeof coop.getNearestLivingPlayer === 'function')
            ? coop.getNearestLivingPlayer(ce.x, ce.z)
            : player;
          if (ce.tier !== 'special' && !ce.isBossSummon && Math.hypot(ce.x - nearP.x, ce.z - nearP.z) > cullDist) {
            removeAndDispose(ce.mesh);
            enemiesList.splice(ci, 1);
          }
        }
      }

      // Optimized Enemy Spawning during 3-Boss Final Battle (works even if Client awakens Dragon before Host!)
      const normalEnemiesCount = enemiesList.filter((en) => !en.isBossSummon && !isSpiritEnemyType(en.type)).length;
      const bossPhase = inBossBattle ? Math.max(1, getMaxFinalBossPhase()) : 1;
      const activeTarget = !inBossBattle
        ? TARGET_REGULAR_ENEMIES
        : Math.max(bossPhase === 3 ? 14 : (bossPhase === 2 ? 12 : 10), Math.round(DRAGON_BATTLE_MAX_ENEMIES * 0.78));
      const activeCap = !inBossBattle
        ? MAX_ENEMIES
        : Math.max(bossPhase === 3 ? 18 : (bossPhase === 2 ? 16 : DRAGON_BATTLE_MAX_ENEMIES), DRAGON_BATTLE_MAX_ENEMIES);
      const activeSpawnRate = !inBossBattle
        ? ENEMY_SPAWN_CHANCE
        : (bossPhase === 3 ? ENEMY_SPAWN_CHANCE * 1.6 : (bossPhase === 2 ? ENEMY_SPAWN_CHANCE * 1.35 : ENEMY_SPAWN_CHANCE * 1.15));
      const currentCount = inBossBattle ? normalEnemiesCount : regularCount;
      const secretDuelActive = Boolean(typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.isDuelOrAltarActive === 'function' && window.SecretBossSystem.isDuelOrAltarActive());
      if (!pause && !secretDuelActive && currentCount < activeTarget && normalEnemiesCount < activeCap && Math.random() < activeSpawnRate) {
        spawnEnemy(null, null, null, true, false, false);
      }

      // Independent Elemental Spirit Spawner (strict cap of 4 natural Spirits — Witch summons do NOT count!)
      if (!pause && !secretDuelActive && spiritCount < MAX_SPIRIT_ENEMIES && Math.random() < SPIRIT_SPAWN_CHANCE) {
        const presentTypes = new Set(enemiesList.filter((en) => !en.isBossSummon && isSpiritEnemyType(en.type)).map((en) => en.type));
        const missing = SPIRIT_TYPES.filter((t) => !presentTypes.has(t));
        const pool = missing.length > 0 ? missing : SPIRIT_TYPES;
        const pickType = pool[Math.floor(Math.random() * pool.length)];
        spawnEnemy(pickType, null, null, true, false, false);
      }
    }
/* =========================================================================
       13B. UPGRADED 3D ENEMIES: 5 PURE NON-HUMAN ELEMENTAL SPIRITS,
            8 ENHANCED MEDIEVAL/SPECIAL MODELS & 8 VOLUMETRIC 3D ELITE AURAS!
       ========================================================================= */
    function isPureSpiritEnemyType(type) {
      return type === 'spirit_fire' || type === 'spirit_water' || type === 'spirit_wind' || type === 'spirit_earth' || type === 'spirit_lightning';
    }

    function buildArmorOverlay(g, isSpirit, scaleY = 1.0) {
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
      const darkRimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.8 });
      const armorGrp = new THREE.Group();
      armorGrp.name = 'enemyArmorRig';

      if (isSpirit) {
        // Non-human floating runic iron containment rings & orbital shield shards
        const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 18), steelMat);
        ringA.rotation.x = Math.PI / 2;
        ringA.position.y = 1.45;
        armorGrp.add(ringA);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const plate = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), darkRimMat);
          plate.scale.set(1.2, 1.5, 0.45);
          plate.position.set(Math.cos(a) * 0.98, 1.48, Math.sin(a) * 0.98);
          plate.lookAt(0, 1.48, 0);
          armorGrp.add(plate);
        }
      } else {
        // Layered Steel Shoulder Pauldrons, Chest Cuirass & Spiked Brow Guard
        for (const side of [-1, 1]) {
          const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65), steelMat);
          pauldron.position.set(side * 0.62, 1.66 * scaleY, 0);
          armorGrp.add(pauldron);
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), darkRimMat);
          spike.position.set(side * 0.72, 1.88 * scaleY, 0);
          spike.rotation.z = -side * 0.45;
          armorGrp.add(spike);
        }
        const breast = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62 * scaleY, 0.66), steelMat);
        breast.position.set(0, 1.38 * scaleY, 0.04);
        armorGrp.add(breast);
        const crest = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 14), darkRimMat);
        crest.rotation.x = Math.PI / 2;
        crest.position.set(0, 1.86 * scaleY, 0);
        armorGrp.add(crest);
      }
      g.add(armorGrp);
    }

    function buildEnemyMesh(type, hasArmor = false) {
      const g = new THREE.Group();
      const stdMat = (color, rough = 0.48, metal = 0.2, em = 0x000000, emInt = 0) =>
        new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: em, emissiveIntensity: emInt });
      const glowMat = (color, op = 1.0) =>
        new THREE.MeshBasicMaterial({ color, transparent: op < 1.0, opacity: op });

      // =======================================================================
      // PART A: 5 PURE NON-HUMAN ELEMENTAL SPIRITS (INSTANTLY RECOGNIZABLE!)
      // =======================================================================
      if (type === 'spirit_fire') {
        // Living Roaring Flame Wisp — Tapered Multi-Layer Fire Body, Glowing Spirit Eyes, 3 Rising Flame Wisps
        const innerCore = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.48, 8), glowMat(0xfef08a));
        innerCore.position.y = 1.55;
        innerCore.name = 'spiritCore';
        g.add(innerCore);

        const midFlame = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.95, 9), new THREE.MeshStandardMaterial({
          color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.88
        }));
        midFlame.position.y = 1.62;
        g.add(midFlame);

        const baseTail = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.95, 8), glowMat(0xdc2626, 0.78));
        baseTail.rotation.x = Math.PI;
        baseTail.position.y = 0.56;
        g.add(baseTail);

        // 2 Fierce Slanted Glowing Spirit Eyes (Floating inside flame — zero face!)
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), glowMat(0xffffff));
          eye.position.set(side * 0.22, 1.48, 0.48);
          eye.rotation.z = -side * 0.28;
          g.add(eye);
        }

        // 3 Orbiting Rising Fire-Wisps
        const orbitA = new THREE.Group();
        orbitA.name = 'spiritOrbitA';
        orbitA.position.y = 1.38;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.72, 6), glowMat(k % 2 === 0 ? 0xfb923c : 0xfde047, 0.88));
          wisp.position.set(Math.cos(a) * 0.96, (k - 1) * 0.22, Math.sin(a) * 0.96);
          wisp.rotation.z = -Math.cos(a) * 0.25;
          orbitA.add(wisp);
        }
        g.add(orbitA);

        const spRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.075, 6, 22), glowMat(0xf97316, 0.85));
        spRing.rotation.x = Math.PI / 2;
        spRing.position.y = 0.82;
        spRing.name = 'spiritRing';
        g.add(spRing);

        if (hasArmor) buildArmorOverlay(g, true);
        return g;
      }

      if (type === 'spirit_water') {
        // Living Abyssal Hydro Vortex — Translucent Sapphire Droplet, Flowing Water Tail, Orbiting Bubbles
        const corePearl = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), glowMat(0xe0f2fe));
        corePearl.position.y = 1.56;
        corePearl.name = 'spiritCore';
        g.add(corePearl);

        const hydroBody = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), new THREE.MeshStandardMaterial({
          color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.74
        }));
        hydroBody.scale.set(1.0, 1.38, 1.0);
        hydroBody.position.y = 1.58;
        g.add(hydroBody);

        // Swirling Liquid Funnel Tail
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.15, 10), glowMat(0x38bdf8, 0.62));
        tail.rotation.x = Math.PI;
        tail.position.y = 0.56;
        g.add(tail);

        // Ice-White Glowing Spirit Eyes
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat(0xffffff));
          eye.position.set(side * 0.24, 1.66, 0.62);
          g.add(eye);
        }

        // Orbiting Hydro Ribbons & Levitating Water Droplets
        const orbitA = new THREE.Group();
        orbitA.name = 'spiritOrbitA';
        orbitA.position.y = 1.45;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), glowMat(k % 2 === 0 ? 0x7dd3fc : 0xbae6fd, 0.90));
          drop.scale.set(0.85, 1.35, 0.85);
          drop.position.set(Math.cos(a) * 1.05, Math.sin(k * 1.6) * 0.28, Math.sin(a) * 1.05);
          orbitA.add(drop);
        }
        g.add(orbitA);

        const spRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.09, 8, 22), glowMat(0x38bdf8, 0.78));
        spRing.rotation.x = Math.PI / 2;
        spRing.position.y = 1.08;
        spRing.name = 'spiritRing';
        g.add(spRing);

        if (hasArmor) buildArmorOverlay(g, true);
        return g;
      }

      if (type === 'spirit_wind') {
        // Living Emerald Cyclone Elemental — Stacked Swirling Funnel + 3 Sweeping Crescent Wind-Wings!
        const coreGrp = new THREE.Group();
        coreGrp.name = 'spiritCore';
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 8), glowMat(0x6ee7b7, 0.75));
        c1.rotation.x = Math.PI;
        c1.position.y = 0.56;
        coreGrp.add(c1);
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.88, 10), new THREE.MeshStandardMaterial({
          color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7, transparent: true, opacity: 0.78, roughness: 0.2
        }));
        c2.rotation.x = Math.PI;
        c2.position.y = 1.28;
        coreGrp.add(c2);
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.65, 10), glowMat(0x34d399, 0.72));
        c3.rotation.x = Math.PI;
        c3.position.y = 1.92;
        coreGrp.add(c3);
        g.add(coreGrp);

        // Glowing Mint Eye-of-the-Storm Slits
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), glowMat(0xecfdf5));
          eye.position.set(side * 0.24, 1.76, 0.62);
          eye.rotation.z = side * 0.22;
          g.add(eye);
        }

        // 3 Sweeping Translucent Crescent Wind-Wings!
        const orbitA = new THREE.Group();
        orbitA.name = 'spiritOrbitA';
        orbitA.position.y = 1.65;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const wing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.09, 6, 14, Math.PI * 0.72), glowMat(0xa7f3d0, 0.88));
          wing.rotation.y = a;
          wing.rotation.x = 0.55;
          wing.position.set(Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35);
          orbitA.add(wing);
        }
        g.add(orbitA);

        const spRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.065, 6, 22), glowMat(0x34d399, 0.85));
        spRing.rotation.x = Math.PI / 2;
        spRing.position.y = 1.25;
        spRing.name = 'spiritRing';
        g.add(spRing);

        if (hasArmor) buildArmorOverlay(g, true);
        return g;
      }

      if (type === 'spirit_earth') {
        // Living Tectonic Monolith — Floating Golden Amber Crystal Core Surrounded by 5 Orbiting Boulders!
        const crystalCore = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.56, 0),
          stdMat(0xf59e0b, 0.18, 0.35, 0xd97706, 0.85)
        );
        crystalCore.scale.set(0.95, 1.55, 0.95);
        crystalCore.position.y = 1.52;
        crystalCore.name = 'spiritCore';
        g.add(crystalCore);

        // Ancient Floating Rune-Stone Faceplate (Non-human Floating Mask Slab!)
        const rockMat = stdMat(0x57534e, 0.88, 0.08);
        const maskSlab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rockMat);
        maskSlab.scale.set(1.15, 0.92, 0.45);
        maskSlab.position.set(0, 1.62, 0.48);
        g.add(maskSlab);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.10), glowMat(0xfef08a));
          eye.position.set(side * 0.18, 1.66, 0.68);
          g.add(eye);
        }

        // 5 Orbiting Jagged Floating Granite Boulders!
        const orbitA = new THREE.Group();
        orbitA.name = 'spiritOrbitA';
        orbitA.position.y = 1.48;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          const bSize = 0.28 + (k % 2) * 0.10;
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(bSize, 0), k % 2 === 0 ? rockMat : stdMat(0x78716c, 0.85, 0.1));
          rock.position.set(Math.cos(a) * 1.12, ((k % 3) - 1) * 0.36, Math.sin(a) * 1.12);
          rock.rotation.set(k * 0.8, k * 1.2, 0.4);
          orbitA.add(rock);
        }
        g.add(orbitA);

        // Tilted Golden Leyline Binding Ring
        const spRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.07, 6, 22), glowMat(0xfbbf24, 0.86));
        spRing.rotation.x = Math.PI / 2 + 0.25;
        spRing.position.y = 1.45;
        spRing.name = 'spiritRing';
        g.add(spRing);

        if (hasArmor) buildArmorOverlay(g, true);
        return g;
      }

      if (type === 'spirit_lightning') {
        // Living Voltaic Plasma Star — Levitating Jagged Star-Core + Gyroscopic Thunder Rings + Volt Nodes!
        const coreGrp = new THREE.Group();
        coreGrp.name = 'spiritCore';
        coreGrp.position.y = 1.58;
        const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), glowMat(0xfde047));
        coreGrp.add(starCore);
        const starShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.70, 0), glowMat(0x6366f1, 0.55));
        starShell.rotation.set(Math.PI / 4, Math.PI / 4, 0);
        coreGrp.add(starShell);
        // 4 Crackling Spikes
        for (let s = 0; s < 4; s++) {
          const a = (s / 4) * Math.PI * 2;
          const spk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 4), glowMat(0xfef08a));
          spk.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
          spk.rotation.z = -Math.cos(a) * (Math.PI / 2);
          spk.rotation.x = Math.sin(a) * (Math.PI / 2);
          coreGrp.add(spk);
        }
        g.add(coreGrp);

        // Bright Electric Slit Eyes
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.09), glowMat(0xffffff));
          eye.position.set(side * 0.20, 1.62, 0.56);
          eye.rotation.z = -side * 0.25;
          g.add(eye);
        }

        // Gyroscopic Intersecting Thunder Rings + 4 Volt Orbs
        const spRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.065, 6, 22), glowMat(0xfacc15, 0.92));
        spRing.rotation.x = Math.PI / 3;
        spRing.position.y = 1.56;
        spRing.name = 'spiritRing';
        g.add(spRing);

        const orbitA = new THREE.Group();
        orbitA.name = 'spiritOrbitA';
        orbitA.position.y = 1.56;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.06, 6, 22), glowMat(0x818cf8, 0.85));
        ring2.rotation.y = Math.PI / 3;
        orbitA.add(ring2);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), glowMat(0xfef08a));
          node.position.set(Math.cos(a) * 1.10, (k % 2 === 0 ? 0.26 : -0.26), Math.sin(a) * 1.10);
          orbitA.add(node);
        }
        g.add(orbitA);

        if (hasArmor) buildArmorOverlay(g, true);
        return g;
      }

      // =======================================================================
      // PART B: 8 UPGRADED MEDIEVAL & SPECIAL ENEMIES (SAME CONCEPTS, WAY SHARPER!)
      // =======================================================================
      const makeLegs = (col, bootCol = 0x1e293b, h = 0.72) => {
        const lMat = stdMat(col, 0.55, 0.25);
        const bMat = stdMat(bootCol, 0.5, 0.35);
        for (const side of [-1, 1]) {
          const leg = new THREE.Group();
          leg.name = side < 0 ? 'legL' : 'legR';
          leg.position.set(side * 0.24, h, 0);
          const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, h, 7), lMat);
          thigh.position.y = -h * 0.45;
          leg.add(thigh);
          const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.34), bMat);
          boot.position.set(0, -h * 0.88, 0.06);
          leg.add(boot);
          g.add(leg);
        }
      };

      const makeCape = (col, y = 1.66, len = 1.15, w = 0.88) => {
        const cape = new THREE.Mesh(
          new THREE.BoxGeometry(w, len, 0.09),
          stdMat(col, 0.72, 0.08)
        );
        cape.position.set(0, y - len * 0.46, -0.38);
        cape.rotation.x = 0.18;
        cape.name = 'enemyCape';
        g.add(cape);
      };

      if (type === 'slime') {
        // 1. CRIMSON SQUIRE (Upgraded Red-Tabard Footman with Plumed Steel Helm, Kite Shield & Broadsword)
        makeLegs(0x7f1d1d, 0x334155);
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.92, 8), stdMat(0xdc2626, 0.45, 0.25));
        torso.position.y = 1.24;
        g.add(torso);
        const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.14, 8), stdMat(0x451a03, 0.7, 0.15));
        belt.position.y = 0.92;
        g.add(belt);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.10), stdMat(0xfacc15, 0.25, 0.8));
        buckle.position.set(0, 0.92, 0.38);
        g.add(buckle);
        makeCape(0x991b1b, 1.66, 1.05, 0.82);

        // Bassinet Steel Helm + Glowing Visor + Scarlet Plume
        const helm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), stdMat(0xcbd5e1, 0.24, 0.82));
        helm.position.y = 2.02;
        g.add(helm);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.14), glowMat(0xfef08a));
        visor.position.set(0, 2.02, 0.32);
        g.add(visor);
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), stdMat(0xef4444, 0.4, 0.1, 0x991b1b, 0.3));
        plume.position.set(0, 2.45, -0.08);
        plume.rotation.x = -0.35;
        g.add(plume);

        // Left Arm + Iron-Trimmed Kite Shield
        const armL = new THREE.Group();
        armL.name = 'armL';
        armL.position.set(-0.56, 1.56, 0);
        const shRim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.88, 0.62), stdMat(0xcbd5e1, 0.28, 0.8));
        shRim.position.set(-0.08, -0.20, 0.22);
        armL.add(shRim);
        const shFace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.46), stdMat(0xdc2626, 0.4, 0.2));
        shFace.position.set(-0.09, -0.20, 0.22);
        armL.add(shFace);
        g.add(armL);

        // Right Arm + Steel Broadsword with Gold Crossguard
        const armR = new THREE.Group();
        armR.name = 'armR';
        armR.position.set(0.56, 1.56, 0);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.56, 7), stdMat(0xb91c1c));
        sleeve.position.y = -0.26;
        armR.add(sleeve);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.12), stdMat(0xfacc15, 0.25, 0.8));
        guard.position.set(0, -0.52, 0.30);
        armR.add(guard);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 1.15), stdMat(0xf1f5f9, 0.18, 0.9));
        blade.position.set(0, -0.52, 0.86);
        armR.add(blade);
        g.add(armR);
        if (hasArmor) buildArmorOverlay(g, false, 1.0);
        return g;
      }

      if (type === 'chocolate') {
        // 2. BOG ARCHER (Upgraded Pale-Green Swamp Ranger with Pointed Hood, Recurve Bow, Glowing Arrow & Back Quiver!)
        makeLegs(0x365314, 0x1a2e05);
        const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.95, 8), stdMat(0x4d7c0f, 0.65, 0.1));
        tunic.position.y = 1.24;
        g.add(tunic);
        makeCape(0x3f6212, 1.66, 1.08, 0.80);

        // Pointed Hood + Shadowed Face + Glowing Pale-Green Eyes
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 9, 8), stdMat(0x0f172a, 0.9, 0.0));
        head.position.y = 1.98;
        g.add(head);
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 8), stdMat(0x65a30d, 0.6, 0.1));
        hood.position.set(0, 2.24, -0.05);
        hood.rotation.x = -0.22;
        g.add(hood);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), glowMat(0x86efac));
          eye.position.set(side * 0.13, 2.00, 0.28);
          g.add(eye);
        }

        // Back Quiver with Arrows
        const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.74, 7), stdMat(0x713f12, 0.75, 0.1));
        quiver.position.set(0.18, 1.54, -0.44);
        quiver.rotation.z = -0.32;
        g.add(quiver);

        // Left Arm + Curved Recurve Longbow + Nocked Glowing Mire Arrow
        const armL = new THREE.Group();
        armL.name = 'armL';
        armL.position.set(-0.46, 1.56, 0.10);
        const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 6, 14, Math.PI * 1.05), stdMat(0x78350f, 0.6, 0.1));
        bowArc.rotation.y = Math.PI / 2;
        bowArc.rotation.z = -Math.PI / 2;
        bowArc.position.set(0, -0.10, 0.54);
        armL.add(bowArc);
        const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 5), glowMat(0x86efac));
        arrowShaft.rotation.x = Math.PI / 2;
        arrowShaft.position.set(0.06, -0.10, 0.68);
        armL.add(arrowShaft);
        g.add(armL);

        const armR = new THREE.Group();
        armR.name = 'armR';
        armR.position.set(0.46, 1.56, 0);
        const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.56, 6), stdMat(0x4d7c0f));
        rSleeve.position.y = -0.24;
        armR.add(rSleeve);
        g.add(armR);
        if (hasArmor) buildArmorOverlay(g, false, 1.0);
        return g;
      }

      if (type === 'beetle') {
        // 3. VIOLET LANCER (Upgraded Winged-Helm Purple Knight with Colossal Jousting Lance & Pennant Flag!)
        makeLegs(0x4c1d95, 0x1e1b4b);
        const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.96, 8), stdMat(0x7e22ce, 0.30, 0.65));
        chest.position.y = 1.26;
        g.add(chest);
        makeCape(0x581c87, 1.70, 1.15, 0.88);

        // Winged Sallet Helmet
        const helm = new THREE.Mesh(new THREE.ConeGeometry(0.40, 0.68, 8), stdMat(0x9333ea, 0.25, 0.72));
        helm.position.y = 2.12;
        g.add(helm);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.16), glowMat(0xe879f9));
        visor.position.set(0, 1.98, 0.32);
        g.add(visor);
        for (const side of [-1, 1]) {
          const wing = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), stdMat(0xfde047, 0.25, 0.8));
          wing.position.set(side * 0.42, 2.24, -0.04);
          wing.rotation.z = -side * 0.65;
          g.add(wing);
        }

        const armL = new THREE.Group();
        armL.name = 'armL';
        armL.position.set(-0.56, 1.56, 0);
        const sh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.78, 4), stdMat(0x6b21a8, 0.3, 0.65));
        sh.rotation.x = Math.PI;
        sh.scale.set(0.35, 1.0, 1.1);
        sh.position.set(-0.08, -0.22, 0.20);
        armL.add(sh);
        g.add(armL);

        // Giant Jousting Lance + Fluttering Gold Pennant
        const armR = new THREE.Group();
        armR.name = 'armR';
        armR.position.set(0.56, 1.56, 0);
        const lance = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.35, 8), stdMat(0xe2e8f0, 0.2, 0.9));
        lance.rotation.x = Math.PI / 2;
        lance.position.set(0, -0.28, 0.98);
        armR.add(lance);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.52), glowMat(0xfacc15));
        flag.position.set(0, -0.46, 1.15);
        armR.add(flag);
        g.add(armR);
        if (hasArmor) buildArmorOverlay(g, false, 1.0);
        return g;
      }

      if (type === 'phantom') {
        // 4. SAPPHIRE MIRAGE DUELIST (Upgraded Spectral Mist-Robe + Horned Ice Mask + Twin Crystalline Rapiers!)
        const mistTail = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.12, 10), glowMat(0x0284c7, 0.60));
        mistTail.rotation.x = Math.PI;
        mistTail.position.y = 0.62;
        g.add(mistTail);

        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.30, 0.98, 8), stdMat(0x0ea5e9, 0.25, 0.5, 0x0369a1, 0.45));
        torso.position.y = 1.48;
        g.add(torso);
        makeCape(0x38bdf8, 1.82, 1.24, 0.90);

        const mask = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), stdMat(0xe0f2fe, 0.15, 0.7));
        mask.position.y = 2.22;
        g.add(mask);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 5), glowMat(0x7dd3fc));
          horn.position.set(side * 0.26, 2.55, 0);
          horn.rotation.z = -side * 0.38;
          g.add(horn);
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.08), glowMat(0x00ffff));
          eye.position.set(side * 0.14, 2.24, 0.34);
          g.add(eye);
        }

        for (const side of [-1, 1]) {
          const arm = new THREE.Group();
          arm.name = side < 0 ? 'armL' : 'armR';
          arm.position.set(side * 0.56, 1.72, 0);
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, 1.38), glowMat(0x7dd3fc));
          blade.position.set(0, -0.30, 0.72);
          arm.add(blade);
          const hilt = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat(0xe0f2fe));
          hilt.position.set(0, -0.30, 0.12);
          arm.add(hilt);
          g.add(arm);
        }

        const pRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.07, 6, 22), glowMat(0x38bdf8, 0.85));
        pRing.rotation.x = Math.PI / 2;
        pRing.position.y = 0.72;
        pRing.name = 'phantomRing';
        g.add(pRing);
        if (hasArmor) buildArmorOverlay(g, false, 1.08);
        return g;
      }

      if (type === 'orange') {
        // 5. SUN-FORGED PALADIN (Upgraded Towering Golden Juggernaut with Sun-Ray Halo & Twin Forge Warhammers!)
        makeLegs(0x9a3412, 0x78350f, 0.84);
        const chest = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.12, 0.78), stdMat(0xea580c, 0.28, 0.72, 0xc2410c, 0.25));
        chest.position.y = 1.48;
        g.add(chest);
        const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat(0xfef08a));
        sunCore.position.set(0, 1.56, 0.42);
        g.add(sunCore);
        makeCape(0xb45309, 1.98, 1.32, 1.06);

        // Greathelm + Radiant Sun-Ray Halo Crown behind Head
        const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.62, 8), stdMat(0xf59e0b, 0.22, 0.85));
        helm.position.y = 2.34;
        g.add(helm);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.16), glowMat(0xfef08a));
        visor.position.set(0, 2.36, 0.36);
        g.add(visor);
        const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 18), glowMat(0xfde047, 0.92));
        sunHalo.position.set(0, 2.42, -0.18);
        g.add(sunHalo);

        // Twin Heavy Sun-Forged Warhammers (orangeArmL / orangeArmR)
        for (const side of [-1, 1]) {
          const arm = new THREE.Group();
          arm.name = side < 0 ? 'orangeArmL' : 'orangeArmR';
          arm.position.set(side * 0.78, 1.88, 0);
          const shldr = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), stdMat(0xf59e0b, 0.25, 0.8));
          arm.add(shldr);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.45, 7), stdMat(0x78350f, 0.6, 0.2));
          shaft.position.set(0, -0.52, 0.44);
          shaft.rotation.x = 0.75;
          arm.add(shaft);
          const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.78), stdMat(0xfbbf24, 0.2, 0.85, 0xf97316, 0.45));
          hammerHead.position.set(0, -0.96, 0.94);
          arm.add(hammerHead);
          g.add(arm);
        }
        if (hasArmor) buildArmorOverlay(g, false, 1.15);
        return g;
      }

      if (type === 'black') {
        // 6. NIGHTBLADE CROSSBOWMAN (Upgraded Hooded Obsidian Assassin with Crimson Slit Eyes & Repeating Crossbow!)
        makeLegs(0x09090b, 0x18181b);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.96, 8), stdMat(0x18181b, 0.5, 0.35));
        body.position.y = 1.24;
        g.add(body);
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), glowMat(0xe11d48));
        sash.position.y = 0.96;
        g.add(sash);
        makeCape(0x09090b, 1.68, 1.20, 0.92);

        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.76, 8), stdMat(0x09090b, 0.55, 0.2));
        hood.position.set(0, 2.22, -0.04);
        hood.rotation.x = -0.18;
        g.add(hood);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), stdMat(0x020617, 0.8, 0.1));
        head.position.y = 1.96;
        g.add(head);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.08), glowMat(0xf43f5e));
          eye.position.set(side * 0.13, 1.98, 0.29);
          eye.rotation.z = -side * 0.25;
          g.add(eye);
        }

        const armL = new THREE.Group();
        armL.name = 'armL';
        armL.position.set(-0.48, 1.54, 0);
        const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.68, 4), glowMat(0xf43f5e));
        dagger.rotation.x = Math.PI / 2;
        dagger.position.set(0, -0.32, 0.36);
        armL.add(dagger);
        g.add(armL);

        // Heavy Repeating Mechanical Crossbow (armR)
        const armR = new THREE.Group();
        armR.name = 'armR';
        armR.position.set(0.48, 1.54, 0);
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.98), stdMat(0x27272a, 0.4, 0.6));
        stock.position.set(0, -0.26, 0.52);
        armR.add(stock);
        const bowBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 0.14), stdMat(0x9f1239, 0.3, 0.7, 0xe11d48, 0.5));
        bowBar.position.set(0, -0.24, 0.86);
        armR.add(bowBar);
        const boltTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.44, 4), glowMat(0xfb7185));
        boltTip.rotation.x = Math.PI / 2;
        boltTip.position.set(0, -0.20, 1.08);
        armR.add(boltTip);
        g.add(armR);

        const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.06, 6, 20), glowMat(0xe11d48, 0.82));
        bRing.rotation.x = Math.PI / 2;
        bRing.position.y = 0.24;
        bRing.name = 'blackRing';
        g.add(bRing);
        if (hasArmor) buildArmorOverlay(g, false, 1.0);
        return g;
      }

      if (type === 'salamander') {
        // 7. SPECIAL: PLAGUE DOCTOR PHANTOM (Curved Ivory Bird-Beak Mask, Plague Hat, Neon Poison Vials & Lantern-Staff!)
        makeLegs(0x1e1b4b, 0x0f172a, 0.82);
        const coat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.48, 10), stdMat(0x1f2937, 0.72, 0.12));
        coat.position.y = 1.24;
        g.add(coat);
        makeCape(0x14532d, 1.92, 1.38, 1.02);

        // Chest Bandolier of 3 Glowing Toxic-Lime Poison Vials
        for (let v = -1; v <= 1; v++) {
          const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 7), glowMat(0xa3e635));
          vial.position.set(v * 0.22, 1.48 - v * 0.08, 0.46);
          vial.rotation.z = 0.25;
          g.add(vial);
        }

        // Iconic Curved Ivory Venetian Bird-Beak Mask + Wide-Brimmed Plague Hat!
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), stdMat(0x0f172a, 0.8, 0.1));
        head.position.y = 2.16;
        g.add(head);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.72, 7), stdMat(0xfefce8, 0.35, 0.08));
        beak.rotation.x = Math.PI / 2 + 0.24;
        beak.position.set(0, 2.08, 0.52);
        g.add(beak);
        for (const side of [-1, 1]) {
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat(0xa3e635));
          lens.position.set(side * 0.16, 2.20, 0.30);
          g.add(lens);
        }
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.08, 12), stdMat(0x18181b, 0.6, 0.15));
        brim.position.y = 2.48;
        g.add(brim);
        const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.48, 10), stdMat(0x18181b, 0.6, 0.15));
        hatTop.position.y = 2.74;
        g.add(hatTop);
        const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 10), glowMat(0x84cc16));
        hatBand.position.y = 2.56;
        g.add(hatBand);

        const armL = new THREE.Group();
        armL.name = 'armL';
        armL.position.set(-0.56, 1.74, 0);
        const flask = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 9), glowMat(0xa3e635));
        flask.position.set(0, -0.42, 0.32);
        armL.add(flask);
        g.add(armL);

        // Tall Iron Lantern-Staff with Glowing Toxic Censer
        const armR = new THREE.Group();
        armR.name = 'armR';
        armR.position.set(0.58, 1.74, 0);
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 7), stdMat(0x3f3f46, 0.4, 0.7));
        staff.position.set(0, 0.12, 0.22);
        armR.add(staff);
        const censer = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), glowMat(0xa3e635));
        censer.position.set(0, 1.32, 0.34);
        armR.add(censer);
        const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 14), stdMat(0x18181b, 0.4, 0.8));
        cRing.position.set(0, 1.32, 0.34);
        armR.add(cRing);
        g.add(armR);
        if (hasArmor) buildArmorOverlay(g, false, 1.15);
        return g;
      }

      // 8. SPECIAL: CRIMSON DREAD-KNIGHT (Colossal Demon-Horned Dark Knight, Blazing Magma Chest & Twin Flaming Greatswords!)
      makeLegs(0x18181b, 0x450a0a, 0.88);
      const dreadChest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.16, 0.82), stdMat(0x18181b, 0.28, 0.82));
      dreadChest.position.y = 1.54;
      g.add(dreadChest);
      const magmaCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glowMat(0xf43f5e));
      magmaCore.scale.set(1.1, 1.35, 0.55);
      magmaCore.position.set(0, 1.58, 0.42);
      g.add(magmaCore);
      makeCape(0x991b1b, 2.04, 1.48, 1.18);

      // Slotted Black-Iron Greathelm + Curved Obsidian Demon Horns + Blazing Ruby Visor
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.64, 8), stdMat(0x09090b, 0.22, 0.88));
      helm.position.y = 2.42;
      g.add(helm);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 0.16), glowMat(0xff1e42));
      visor.position.set(0, 2.42, 0.35);
      g.add(visor);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.82, 6), stdMat(0x991b1b, 0.3, 0.5, 0x7f1d1d, 0.45));
        horn.position.set(side * 0.44, 2.84, -0.02);
        horn.rotation.z = -side * 0.52;
        g.add(horn);
        const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.62, 6), stdMat(0x7f1d1d, 0.3, 0.7));
        pauldron.position.set(side * 0.78, 2.04, 0);
        pauldron.rotation.z = -side * 0.72;
        g.add(pauldron);
      }

      // Twin Colossal Flaming Crimson Greatswords (crimsonSwordL / crimsonSwordR)
      for (const side of [-1, 1]) {
        const sw = new THREE.Group();
        sw.name = side < 0 ? 'crimsonSwordL' : 'crimsonSwordR';
        sw.position.set(side * 0.78, 1.78, 0);
        const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.16), stdMat(0xfacc15, 0.25, 0.85));
        hilt.position.set(0, -0.48, 0.34);
        sw.add(hilt);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.98), stdMat(0xdc2626, 0.15, 0.75, 0xf43f5e, 0.75));
        blade.position.set(0, -0.48, 1.34);
        sw.add(blade);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 4), glowMat(0xfda4af));
        tip.rotation.x = Math.PI / 2;
        tip.position.set(0, -0.48, 2.52);
        sw.add(tip);
        g.add(sw);
      }

      const cRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.09, 6, 24), glowMat(0xdc2626, 0.88));
      cRing.rotation.x = Math.PI / 2;
      cRing.position.y = 0.28;
      cRing.name = 'crimsonRing';
      g.add(cRing);

      if (hasArmor) buildArmorOverlay(g, false, 1.2);
      return g;
    }
    if (typeof window !== 'undefined') window.buildEnemyMesh = buildEnemyMesh;

    // =========================================================================
    // 8 VOLUMETRIC 3D ELITE SKILL AURAS (UNMISTAKABLE AT A GLANCE — NO TEXT NEEDED!)
    // =========================================================================
    function buildEliteSkillAura3D(eliteId) {
      const aura = new THREE.Group();
      aura.name = 'eliteAura3D';
      aura.userData.eliteId = eliteId;

      if (eliteId === 'volatile') {
        // 💥 VOLATILE: Pulsing Crimson Hazard Core + 6 Protruding Danger Spikes + Expanding Blast Ring!
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(1.12, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.24, depthWrite: false })
        );
        core.position.y = 1.45;
        core.name = 'vCore';
        aura.add(core);

        const spikesGrp = new THREE.Group();
        spikesGrp.position.y = 1.45;
        spikesGrp.name = 'vSpikes';
        const spkMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const spk = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 5), spkMat);
          spk.position.set(Math.cos(a) * 1.18, (i % 2 === 0 ? 0.16 : -0.16), Math.sin(a) * 1.18);
          spk.rotation.z = -Math.cos(a) * (Math.PI / 2);
          spk.rotation.x = Math.sin(a) * (Math.PI / 2);
          spikesGrp.add(spk);
        }
        aura.add(spikesGrp);

        const warnRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.38, 0.08, 6, 22),
          new THREE.MeshBasicMaterial({ color: 0xfca5a5, transparent: true, opacity: 0.85 })
        );
        warnRing.rotation.x = Math.PI / 2;
        warnRing.position.y = 0.42;
        warnRing.name = 'vRing';
        aura.add(warnRing);
      } else if (eliteId === 'blinker') {
        // ⚡ BLINKER: Flickering Violet Phase-Afterimage Ghost Shell + 2 Rising Vertical Teleport Rune Rings!
        const ghostShell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.54, 2.05, 8),
          new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.28, wireframe: true })
        );
        ghostShell.position.set(-0.32, 1.35, -0.34);
        ghostShell.name = 'bGhost';
        aura.add(ghostShell);

        for (let r = 0; r < 2; r++) {
          const tRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.12, 0.065, 6, 20),
            new THREE.MeshBasicMaterial({ color: r === 0 ? 0xc084fc : 0xe879f9, transparent: true, opacity: 0.85 })
          );
          tRing.rotation.x = Math.PI / 2;
          tRing.position.y = 0.6 + r * 1.1;
          tRing.name = r === 0 ? 'bRingA' : 'bRingB';
          aura.add(tRing);
        }
      } else if (eliteId === 'mirror') {
        // 🪞 MIRROR: 3 Large Shimmering Angled Prism Mirror-Shields Orbiting at Chest Height!
        const orb = new THREE.Group();
        orb.position.y = 1.48;
        orb.name = 'mOrbit';
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0xf5d0fe, emissive: 0xe879f9, emissiveIntensity: 0.72, roughness: 0.05, metalness: 0.95, transparent: true, opacity: 0.84
        });
        const rimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          const panel = new THREE.Group();
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.08), glassMat);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.04, 0.04), rimMat);
          panel.add(trim);
          panel.add(plate);
          panel.position.set(Math.cos(a) * 1.24, 0, Math.sin(a) * 1.24);
          panel.lookAt(0, 0, 0);
          orb.add(panel);
        }
        aura.add(orb);
      } else if (eliteId === 'antiburst') {
        // 🧱 ANTI-BURST: 4 Heavy Golden Hexagonal Fortress Barrier Plates Orbiting the Flanks!
        const wallGrp = new THREE.Group();
        wallGrp.position.y = 1.38;
        wallGrp.name = 'abWalls';
        const plateMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.52, roughness: 0.25, metalness: 0.85
        });
        const trimMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const wall = new THREE.Group();
          const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 6), plateMat);
          hex.rotation.x = Math.PI / 2;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.16), trimMat);
          wall.add(hex);
          wall.add(bar);
          wall.position.set(Math.cos(a) * 1.26, 0, Math.sin(a) * 1.26);
          wall.lookAt(0, 0, 0);
          wallGrp.add(wall);
        }
        aura.add(wallGrp);
      } else if (eliteId === 'lifesteal') {
        // 🩸 LIFESTEAL: Rising Swirling Crimson Blood-Vortex Rings + 4 Orbiting Ruby Fangs!
        const vampGrp = new THREE.Group();
        vampGrp.position.y = 1.35;
        vampGrp.name = 'lsVortex';
        const rubyMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
        const pinkMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.78 });
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const fang = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), rubyMat);
          fang.scale.set(0.75, 1.8, 0.75);
          fang.position.set(Math.cos(a) * 1.15, ((k % 2) - 0.5) * 0.55, Math.sin(a) * 1.15);
          vampGrp.add(fang);
        }
        const helix1 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 6, 20), pinkMat);
        helix1.rotation.set(Math.PI / 2 + 0.35, 0, 0);
        vampGrp.add(helix1);
        const helix2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 6, 20), rubyMat);
        helix2.rotation.set(Math.PI / 2 - 0.35, 0.6, 0);
        vampGrp.add(helix2);
        aura.add(vampGrp);
      } else if (eliteId === 'enraged') {
        // 🔥 ENRAGED: Blazing Vertical Flame Pillars + Fiery Crown (Flares 1.85x Fiercer Below 50% HP!)
        const rageGrp = new THREE.Group();
        rageGrp.position.y = 1.15;
        rageGrp.name = 'enFlames';
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.22, 1.35, 6),
            new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0xf97316 : 0xfde047, transparent: true, opacity: 0.82 })
          );
          flame.position.set(Math.cos(a) * 1.04, 0.25, Math.sin(a) * 1.04);
          rageGrp.add(flame);
        }
        const crown = new THREE.Mesh(
          new THREE.TorusGeometry(0.78, 0.08, 6, 18),
          new THREE.MeshBasicMaterial({ color: 0xfb923c })
        );
        crown.rotation.x = Math.PI / 2;
        crown.position.y = 1.65;
        rageGrp.add(crown);
        aura.add(rageGrp);
      } else if (eliteId === 'frostbound') {
        // 🧊 FROSTBOUND: Translucent Icy Mist Dome + 6 Orbiting Ice Crystal Shards!
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
        );
        dome.position.y = 0.08;
        dome.name = 'frDome';
        aura.add(dome);

        const shardGrp = new THREE.Group();
        shardGrp.position.y = 1.35;
        shardGrp.name = 'frShards';
        const iceMat = new THREE.MeshStandardMaterial({
          color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.65, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.88
        });
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), iceMat);
          shard.scale.set(0.65, 1.85, 0.65);
          shard.position.set(Math.cos(a) * 1.34, Math.sin(k * 1.1) * 0.35, Math.sin(a) * 1.34);
          shardGrp.add(shard);
        }
        aura.add(shardGrp);
      } else if (eliteId === 'bastion') {
        // 💠 BASTION: Full Geodesic Cyan Energy Shield Bubble + Wireframe Tech Shell!
        const shieldGrp = new THREE.Group();
        shieldGrp.position.y = 1.48;
        shieldGrp.name = 'baBubble';
        const bubble = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.48, 1),
          new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.22, depthWrite: false })
        );
        shieldGrp.add(bubble);
        const wire = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.50, 1),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.58 })
        );
        shieldGrp.add(wire);
        aura.add(shieldGrp);
      }

      return aura;
    }

    function ensureEnemyEliteAura3D(enemy) {
      if (!enemy || !enemy.mesh || !enemy.eliteId) return;
      const existing = enemy.mesh.getObjectByName('eliteAura3D');
      if (existing && existing.userData.eliteId === enemy.eliteId) return;
      if (existing) enemy.mesh.remove(existing);
      // Subtly dim the plain flat floor ring so our volumetric 3D aura owns the silhouette!
      const flatRing = enemy.mesh.getObjectByName('eliteAuraRing');
      if (flatRing && flatRing.material) {
        flatRing.material.opacity = 0.35;
      }
      const aura3D = buildEliteSkillAura3D(enemy.eliteId);
      enemy.mesh.add(aura3D);
    }

    function animateEnemySpiritAndEliteAura(e, timeSec) {
      if (!e || !e.mesh) return;

      // 1. Animate 5 Pure Non-Human Elemental Spirits (Swirling Cores, Wings, Orbiting Boulders & Plasma Rings)
      if (isPureSpiritEnemyType(e.type)) {
        const core = e.mesh.getObjectByName('spiritCore');
        const orbA = e.mesh.getObjectByName('spiritOrbitA');
        const spRing = e.mesh.getObjectByName('spiritRing');
        const pulse = 1.0 + Math.sin(timeSec * 6.5 + e.phase) * 0.08;
        if (core) {
          if (e.type === 'spirit_fire') {
            core.scale.set(pulse, 1.0 + Math.sin(timeSec * 11 + e.phase) * 0.14, pulse);
            core.rotation.y = timeSec * 3.8;
          } else if (e.type === 'spirit_wind') {
            core.rotation.y = timeSec * 8.5;
          } else if (e.type === 'spirit_earth') {
            core.rotation.y = timeSec * 1.8;
            core.position.y = 1.52 + Math.sin(timeSec * 3.2 + e.phase) * 0.14;
          } else if (e.type === 'spirit_lightning') {
            core.rotation.y = timeSec * 5.8;
            core.rotation.z = Math.sin(timeSec * 9.0 + e.phase) * 0.22;
          } else {
            core.rotation.y = timeSec * 3.2;
            core.scale.setScalar(pulse);
          }
        }
        if (orbA) {
          if (e.type === 'spirit_lightning') {
            orbA.rotation.x = timeSec * 3.6;
            orbA.rotation.y = -timeSec * 4.4;
          } else if (e.type === 'spirit_wind') {
            orbA.rotation.y = -timeSec * 6.2;
          } else if (e.type === 'spirit_earth') {
            orbA.rotation.y = timeSec * 2.1;
          } else {
            orbA.rotation.y = timeSec * 4.0;
          }
        }
        if (spRing) {
          if (e.type === 'spirit_lightning') {
            spRing.rotation.x = Math.PI / 3 + Math.sin(timeSec * 4.2 + e.phase) * 0.4;
            spRing.rotation.z = timeSec * 6.5;
          } else {
            spRing.rotation.z = timeSec * 4.6;
          }
        }
      }

      // 2. Ensure & Animate the 8 Volumetric 3D Elite Skill Auras!
      if (e.eliteId) {
        ensureEnemyEliteAura3D(e);
        const aura = e.mesh.getObjectByName('eliteAura3D');
        if (aura) {
          const hpFrac = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 1;
          if (e.eliteId === 'volatile') {
            const urgency = hpFrac < 0.35 ? 16 : 7.5;
            const p = 1.0 + Math.sin(timeSec * urgency + e.phase) * (hpFrac < 0.35 ? 0.22 : 0.10);
            const vc = aura.getObjectByName('vCore');
            const vs = aura.getObjectByName('vSpikes');
            const vr = aura.getObjectByName('vRing');
            if (vc) { vc.scale.setScalar(p); vc.material.opacity = hpFrac < 0.35 ? 0.42 : 0.24; }
            if (vs) { vs.rotation.y = timeSec * (hpFrac < 0.35 ? 5.5 : 2.6); vs.scale.setScalar(p); }
            if (vr) { vr.scale.setScalar(0.95 + ((timeSec * 1.4) % 0.45)); }
          } else if (e.eliteId === 'blinker') {
            const bg = aura.getObjectByName('bGhost');
            const ra = aura.getObjectByName('bRingA');
            const rb = aura.getObjectByName('bRingB');
            if (bg) {
              bg.position.x = Math.sin(timeSec * 17 + e.phase) * 0.34;
              bg.position.z = -0.28 + Math.cos(timeSec * 13 + e.phase) * 0.24;
              bg.material.opacity = 0.16 + 0.26 * (0.5 + 0.5 * Math.sin(timeSec * 22));
            }
            if (ra) { ra.position.y = 0.35 + ((timeSec * 1.8 + e.phase) % 2.1); ra.rotation.z = timeSec * 5; }
            if (rb) { rb.position.y = 0.35 + ((timeSec * 1.8 + e.phase + 1.05) % 2.1); rb.rotation.z = -timeSec * 5; }
          } else if (e.eliteId === 'mirror') {
            const mo = aura.getObjectByName('mOrbit');
            if (mo) {
              mo.rotation.y = timeSec * 2.8;
              mo.position.y = 1.48 + Math.sin(timeSec * 3.5 + e.phase) * 0.12;
            }
          } else if (e.eliteId === 'antiburst') {
            const aw = aura.getObjectByName('abWalls');
            if (aw) aw.rotation.y = -timeSec * 1.65;
          } else if (e.eliteId === 'lifesteal') {
            const lv = aura.getObjectByName('lsVortex');
            if (lv) {
              lv.rotation.y = timeSec * 3.8;
              lv.position.y = 1.25 + Math.sin(timeSec * 4.2 + e.phase) * 0.18;
            }
          } else if (e.eliteId === 'enraged') {
            const ef = aura.getObjectByName('enFlames');
            if (ef) {
              const isEnragedNow = hpFrac <= 0.50;
              ef.rotation.y = timeSec * (isEnragedNow ? 6.5 : 2.6);
              const scY = (isEnragedNow ? 1.55 : 0.92) + Math.sin(timeSec * 12 + e.phase) * 0.16;
              ef.scale.set(isEnragedNow ? 1.25 : 1.0, scY, isEnragedNow ? 1.25 : 1.0);
            }
          } else if (e.eliteId === 'frostbound') {
            const fs = aura.getObjectByName('frShards');
            const fd = aura.getObjectByName('frDome');
            if (fs) fs.rotation.y = -timeSec * 2.4;
            if (fd) fd.rotation.y = timeSec * 0.9;
          } else if (e.eliteId === 'bastion') {
            const bb = aura.getObjectByName('baBubble');
            if (bb) {
              const hasShield = e.bastionMaxShield > 0 ? (e.bastionShield > 0.5) : true;
              bb.visible = hasShield;
              if (hasShield) {
                const sFrac = e.bastionMaxShield > 0 ? Math.max(0.45, e.bastionShield / e.bastionMaxShield) : 1.0;
                bb.rotation.y = timeSec * 1.6;
                bb.rotation.x = Math.sin(timeSec * 1.2 + e.phase) * 0.18;
                bb.scale.setScalar(0.94 + sFrac * 0.10 + Math.sin(timeSec * 4.5 + e.phase) * 0.03);
              }
            }
          }
        }
      }
    }
    if (typeof window !== 'undefined') {
      window.ensureEnemyEliteAura3D = ensureEnemyEliteAura3D;
      window.animateEnemySpiritAndEliteAura = animateEnemySpiritAndEliteAura;
      window.isPureSpiritEnemyType = isPureSpiritEnemyType;
    }

