    'use strict';

    function updateGodzilla(dt, timeSec) {
      const coopG = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (!boss.active || gameState.gameOver || gameState.victory || (coopG && coopG.matchEnded) || (!coopG && gameState.modalOpen)) return;

      // Spawn periodic Healing Big Coins during the epic raid fight (targets living squadmates in Co-op!)
      boss.bigCoinSpawnAccum += dt;
      if (boss.bigCoinSpawnAccum >= 13.5) {
        boss.bigCoinSpawnAccum = 0;
        const livingG = (coopG && typeof coopG.getAllLivingPlayers === 'function')
          ? coopG.getAllLivingPlayers()
          : [player];
        const anchorG = livingG[Math.floor(Math.random() * livingG.length)] || player;
        const ang = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 26;
        spawnCoin(true, {
          x: THREE.MathUtils.clamp(anchorG.x + Math.cos(ang) * r, -(WORLD_HALF - 8), WORLD_HALF - 8),
          z: THREE.MathUtils.clamp(anchorG.z + Math.sin(ang) * r, -(WORLD_HALF - 8), WORLD_HALF - 8)
        });
      }

      const summonBossSpecialSquad = (count) => {
        const types = ['salamander', 'crimson'];
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2 + Math.random() * 0.4;
          const r = 14 + Math.random() * 6;
          const spType = types[k % 2];
          spawnEnemy(
            spType,
            { x: boss.x + Math.cos(ang) * r, z: boss.z + Math.sin(ang) * r },
            { level: gameState.level, isOverleveled: false },
            true,
            false,
            true // isBossSummon = true (uncapped from map limit & triggers Kaiju Backlash on kill!)
          );
        }
      };

      // Tick Godzilla Adaptive Carapace & Rapid-Hit Anti-Spam Window
      if (boss.rapidHitWindow > 0) {
        boss.rapidHitWindow = Math.max(0, boss.rapidHitWindow - dt);
        if (boss.rapidHitWindow <= 0) boss.rapidHitCount = 0;
      }
      if (boss.adaptiveArmorTimer > 0) {
        boss.adaptiveArmorTimer = Math.max(0, boss.adaptiveArmorTimer - dt);
        if (boss.adaptiveArmorTimer <= 0) updateBossHUD();
      }

      // PHASE 2: ENRAGED (< 65% HP) — 20% Atomic Shield, ALL MAP ENEMIES AGGRO, 4 Specials + 2 every 14s!
      if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.65) {
        boss.phase = 2;
        boss.enraged = true;
        boss.specialSummonAccum = 0;
        boss.maxShield = Math.round(boss.maxHp * 0.20);
        boss.shield = boss.maxShield;
        applyWorldEventAtmosphere(worldEventState.activeEvent);
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playBossRoar();
        cameraState.shake = 1.25;
        createShockwaveRing(boss.x, boss.y + 0.8, boss.z, 0xf43f5e, 30);
        summonBossSpecialSquad(4);
        showToast('🔥 GODZILLA PHASE 2: 20% ATOMIC SHIELD + ALL ENEMIES AGGRO + 4 SPECIAL GUARDIANS!', 'warn');
        updateBossHUD();
      }

      // PHASE 3: APOCALYPTIC FRENZY (< 30% HP) — 30% Atomic Shield, BLOOD-RED SKY, FRENZIED HORDE!
      if (boss.phase < 3 && boss.hp <= boss.maxHp * 0.30) {
        boss.phase = 3;
        boss.enraged = true;
        boss.specialSummonAccum = 0;
        boss.maxShield = Math.round(boss.maxHp * 0.30);
        boss.shield = boss.maxShield;
        boss.ultCooldown = Math.min(boss.ultCooldown, 5.0);
        applyWorldEventAtmosphere(worldEventState.activeEvent);
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playBossRoar();
        sound.playLightning();
        cameraState.shake = 1.65;
        createShockwaveRing(boss.x, boss.y + 0.8, boss.z, 0xdc2626, 38);
        createShockwaveRing(boss.x, boss.y + 1.5, boss.z, 0xfacc15, 30);
        createParticleBurst(boss.x, boss.y + 8, boss.z, 0xf97316, 48, 2.8);
        summonBossSpecialSquad(4);
        showToast("🩸 GODZILLA PHASE 3 APOCALYPSE!! 30% ATOMIC SHIELD + RED SKY FRENZY!!", 'warn');
        updateBossHUD();
      }

      // PHASE 3 APOCALYPTIC CHAOS ATMOSPHERE: Pulsing Blood-Red Sky, Volcanic Ember Rain & Distant Tremors!
      if (boss.phase === 3) {
        const pulseRed = 0.5 + Math.sin(timeSec * 4.5) * 0.5;
        scene.background.setRGB(0.28 + pulseRed * 0.14, 0.03, 0.04);
        if (scene.fog) scene.fog.color.setRGB(0.55 + pulseRed * 0.18, 0.08, 0.08);
        if (Math.random() < 0.65) {
          const ea = Math.random() * Math.PI * 2;
          const er = 4 + Math.random() * 34;
          const ex = player.x + Math.cos(ea) * er;
          const ez = player.z + Math.sin(ea) * er;
          createParticleBurst(ex, player.y + 16 + Math.random() * 6, ez, Math.random() < 0.55 ? 0xf97316 : 0xef4444, 1, 0.85);
        }
        if (Math.random() < 0.012) {
          cameraState.shake = Math.max(cameraState.shake, 0.25);
        }
      }

      // Phase 2: 2 Special Enemies every 14s | Phase 3 Chaos: 2 Special Enemies every 9s (uncapped from map limit!)
      if (boss.phase >= 2 && boss.state !== 'stunned') {
        const summonInterval = boss.phase === 3 ? 9.0 : 14.0;
        boss.specialSummonAccum += dt;
        if (boss.specialSummonAccum >= summonInterval) {
          boss.specialSummonAccum = 0;
          summonBossSpecialSquad(2);
          sound.playWarriorSummon();
          createShockwaveRing(boss.x, boss.y + 0.8, boss.z, 0xdc2626, 24);
          spawnFloatingPopup(
            new THREE.Vector3(boss.x, boss.y + 13.5, boss.z),
            boss.phase === 3 ? '🩸 +2 FRENZIED SPECIALS!!' : '⚔️🦎 +2 SPECIAL REINFORCEMENTS!',
            '#fda4af'
          );
        }
      }

      boss.dorsalFins.forEach((fin, idx) => {
        const pulse = 0.75 + Math.sin(timeSec * (boss.phase === 3 ? 16 : (boss.enraged ? 12 : 6)) + idx) * 0.45;
        fin.material.emissiveIntensity = pulse;
        if (boss.phase === 3) {
          const isGold = Math.floor(timeSec * 10 + idx) % 2 === 0;
          fin.material.color.setHex(isGold ? 0xfacc15 : 0xdc2626);
          fin.material.emissive.setHex(isGold ? 0xf59e0b : 0xf43f5e);
        } else if (boss.enraged) {
          const isRed = Math.floor(timeSec * 6 + idx) % 2 === 0;
          fin.material.color.setHex(isRed ? 0xf43f5e : 0x38bdf8);
          fin.material.emissive.setHex(isRed ? 0xe11d48 : 0x0ea5e9);
        }
      });

      const targetPG = (coopG && typeof coopG.getNearestLivingPlayer === 'function')
        ? coopG.getNearestLivingPlayer(boss.x, boss.z)
        : player;
      const dx = targetPG.x - boss.x;
      const dz = targetPG.z - boss.z;
      const dist = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      const ldxG = player.x - boss.x;
      const ldzG = player.z - boss.z;
      const ldistG = Math.hypot(ldxG, ldzG);

      if (boss.beamHitCooldown > 0) boss.beamHitCooldown -= dt;
      if (boss.dragonColCd > 0) boss.dragonColCd = Math.max(0, boss.dragonColCd - dt);
      boss.attackCooldown -= dt;
      if (boss.state !== 'ult_charge' && boss.state !== 'stunned') {
        boss.ultCooldown = Math.max(0, boss.ultCooldown - dt);
      }

      // Alchemist / Artifact Poison & Burn DoTs ticking on Final Boss Godzilla!
      if (boss.poisonTimer > 0) {
        boss.poisonTimer = Math.max(0, boss.poisonTimer - dt);
        boss.poisonAccum += dt;
        if (Math.random() < 0.35) createParticleBurst(boss.x + (Math.random() - 0.5) * 4, boss.y + 6, boss.z + (Math.random() - 0.5) * 4, 0x84cc16, 1, 0.7);
        if (boss.poisonAccum >= 1.0) {
          boss.poisonAccum -= 1.0;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('godzilla', Math.max(15, boss.poisonDps || 30), { isDot: true, label: '☠️', color: '#a3e635', fxColor: 0x84cc16 });
          if (gameState.victory) return;
        }
      }
      if (boss.burnTimer > 0) {
        boss.burnTimer = Math.max(0, boss.burnTimer - dt);
        boss.burnAccum += dt;
        if (Math.random() < 0.35) createParticleBurst(boss.x + (Math.random() - 0.5) * 4, boss.y + 6, boss.z + (Math.random() - 0.5) * 4, 0xf97316, 1, 0.7);
        const bStep = boss.burnInterval || 1.0;
        if (boss.burnAccum >= bStep) {
          boss.burnAccum -= bStep;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('godzilla', Math.max(15, boss.burnDps || 30), { isDot: true, label: '🔥', color: '#fb923c', fxColor: 0xf97316 });
          if (gameState.victory) return;
        }
      }

      const isExtG = typeof isExtremeMode === 'function' && isExtremeMode();
      const phaseCdScale = (boss.phase === 3 ? 0.36 : (boss.phase === 2 ? 0.62 : 0.85)) * (isExtG ? 0.78 : 1.0) * 1.15;
      const ultChargeDur = Math.max(2.6, (boss.phase === 3 ? 3.1 : (boss.phase === 2 ? 4.0 : 4.5)) - (isExtG ? 0.5 : 0));

      if (boss.state === 'chase') {
        let diff = targetYaw - boss.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        boss.yaw += diff * Math.min(1, dt * (boss.phase === 3 ? 8.0 : (boss.enraged ? 5.6 : 3.8)));

        // +15% Faster Godzilla Chase so kiting stays tense!
        const spd = boss.phase === 3 ? 27.0 : (boss.enraged ? 21.5 : 15.0);
        if (dist > 7.5) {
          boss.x += Math.sin(boss.yaw) * spd * dt;
          boss.z += Math.cos(boss.yaw) * spd * dt;
        }

        const strideRate = boss.phase === 3 ? 12.0 : (boss.enraged ? 9.5 : 7.5);
        boss.legs[0].rotation.x = Math.sin(timeSec * strideRate) * 0.44;
        boss.legs[1].rotation.x = -Math.sin(timeSec * strideRate) * 0.44;
        boss.tail.rotation.y = Math.sin(timeSec * (strideRate * 0.7)) * 0.48;

        if (boss.ultCooldown <= 0) {
          boss.state = 'ult_charge';
          boss.stateTimer = ultChargeDur;
          boss.ultInterruptMax = Math.round((1300 + Math.max(0, gameState.level - 1) * 85 + (boss.phase - 1) * 320) * (isExtG ? 1.25 : 1.0));
          boss.ultInterruptHp = boss.ultInterruptMax;
          if (boss.ultDomeMesh) boss.ultDomeMesh.visible = true;
          boss.beamMesh.visible = false;
          spawnSanctuaryDome({ anchorX: targetPG.x, anchorZ: targetPG.z });
          if (typeof sound.playBossUltCharge === 'function') sound.playBossUltCharge();
          sound.playBossRoar();
          cameraState.shake = 1.05;
          if (typeof showBossCenterWarning === 'function') {
            showBossCenterWarning('☢️', `GODZILLA: ATOMIC EXTINCTION (${ultChargeDur.toFixed(1)}s)!!`, 'INTERRUPT WITH [Q]/[E] OR FLY INTO THE 🟢 GOLDEN SANCTUARY DOME!', 'text-yellow-300', Math.min(4.0, ultChargeDur));
          }
          showToast(`☢️ ATOMIC EXTINCTION (${ultChargeDur.toFixed(1)}s)!! INTERRUPT [Q]/[E] OR ENTER THE GOLDEN DOME!`, 'warn', true);
          updateBossHUD();
          if (coopG && coopG.isHost && typeof coopG.broadcastWorldSnapshot === 'function') coopG.broadcastWorldSnapshot();
        } else if (boss.attackCooldown <= 0) {
          const r = Math.random();
          const wantLeap = (dist > 15 && r < 0.34) || (r < 0.18);
          if (wantLeap) {
            // NEW SKILL: KAIJU SKY-LEAP & 1.0s ATOMIC CRATER BLAST!
            boss.state = 'leap_air';
            boss.leapDur = boss.phase === 3 ? 0.68 : 0.78;
            boss.stateTimer = boss.leapDur;
            boss.leapStartX = boss.x;
            boss.leapStartZ = boss.z;
            const maxJump = 58;
            const jumpRatio = dist > maxJump ? (maxJump / dist) : 1.0;
            boss.leapTargetX = THREE.MathUtils.clamp(boss.x + dx * jumpRatio, -(WORLD_HALF - 8), WORLD_HALF - 8);
            boss.leapTargetZ = THREE.MathUtils.clamp(boss.z + dz * jumpRatio, -(WORLD_HALF - 8), WORLD_HALF - 8);
            boss.leapBlastRadius = boss.phase === 3 ? 29.0 : (boss.phase === 2 ? 26.5 : 24.0);
            boss.yaw = targetYaw;

            if (boss.leapVisualMesh) { removeAndDispose(boss.leapVisualMesh); boss.leapVisualMesh = null; }
            const lvG = new THREE.Group();
            const lvOuter = new THREE.Mesh(
              new THREE.RingGeometry(boss.leapBlastRadius - 0.9, boss.leapBlastRadius, 36),
              new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
            );
            lvOuter.rotation.x = -Math.PI / 2;
            lvOuter.position.y = 0.32;
            lvG.add(lvOuter);
            const lvFill = new THREE.Mesh(
              new THREE.CircleGeometry(boss.leapBlastRadius - 0.8, 36),
              new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
            );
            lvFill.rotation.x = -Math.PI / 2;
            lvFill.position.y = 0.25;
            lvFill.scale.setScalar(0.15);
            lvFill.name = 'leapBlastFill';
            lvG.add(lvFill);
            lvG.position.set(boss.leapTargetX, getTerrainHeight(boss.leapTargetX, boss.leapTargetZ), boss.leapTargetZ);
            scene.add(lvG);
            boss.leapVisualMesh = lvG;

            if (typeof sound.playGodzillaLeap === 'function') sound.playGodzillaLeap();
            sound.playBossRoar();
            createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0x38bdf8, 18);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🦖☄️', 'GODZILLA: KAIJU SKY-LEAP & ATOMIC BLAST!', 'Godzilla leaps to your position, charges 1s, then detonates a massive blast ring — FLY OUT!', 'text-rose-300', 2.4);
            }
          } else if (boss.phase === 3 && r < 0.50) {
            boss.state = 'nova_pulse';
            boss.stateTimer = 0.40;
            sound.playBossRoar();
            createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0xfacc15, 32);
          } else if (boss.phase >= 2 && dist > 13 && r < 0.64) {
            boss.state = 'dash_charge';
            boss.stateTimer = boss.phase === 3 ? 0.28 : 0.44;
            boss.dashDirX = dx / (dist || 1);
            boss.dashDirZ = dz / (dist || 1);
            boss.yaw = targetYaw;
            sound.playBossRoar();
            createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0xf43f5e, 18);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🦖', 'GODZILLA: KAIJU CHARGE SLAM!', 'Dash sideways immediately to evade the impact!', 'text-rose-300', 2.0);
            }
          } else if (dist < 26 && r < 0.64) {
            boss.state = 'stomp_charge';
            boss.stateTimer = boss.phase === 3 ? 0.30 : (boss.enraged ? 0.46 : 0.64);
            createShockwaveRing(boss.x, boss.y + 0.5, boss.z, 0xf97316, boss.phase === 3 ? 33 : 28);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('💥', 'GODZILLA: EARTHQUAKE STOMP!', 'Move back 30m+ out of the glowing orange shockwave!', 'text-orange-300', 2.2);
            }
          } else if (r < 0.79) {
            boss.state = 'meteor_barrage';
            boss.stateTimer = 0.25;
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('☄️', 'GODZILLA: ATOMIC METEOR RAIN!', 'Keep flying — avoid the glowing red blast zones!', 'text-amber-300', 2.3);
            }
          } else if (r < 0.91) {
            boss.state = 'beam_charge';
            boss.stateTimer = boss.phase === 3 ? 0.28 : (boss.enraged ? 0.44 : 0.64);
            boss.beamYaw = targetYaw - 0.68;
            sound.playBossRoar();
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('⚡', 'GODZILLA: ATOMIC BREATH SWEEP!', 'Circle behind Godzilla to dodge the sweeping beam!', 'text-sky-300', 2.2);
            }
          } else {
            boss.state = 'orb_barrage';
            boss.stateTimer = 0.25;
          }
        }
      } else if (boss.state === 'leap_air') {
        boss.stateTimer -= dt;
        const pLeap = 1 - Math.max(0, boss.stateTimer / Math.max(0.1, boss.leapDur || 0.78));
        boss.x = THREE.MathUtils.lerp(boss.leapStartX, boss.leapTargetX, pLeap);
        boss.z = THREE.MathUtils.lerp(boss.leapStartZ, boss.leapTargetZ, pLeap);
        boss.yaw = Math.atan2(boss.leapTargetX - boss.leapStartX, boss.leapTargetZ - boss.leapStartZ);
        const arcH = Math.sin(pLeap * Math.PI) * 28.0;
        boss._leapArcH = arcH;
        if (Math.random() < 0.65) {
          createParticleBurst(boss.x, getTerrainHeight(boss.x, boss.z) + arcH + 2, boss.z, 0x38bdf8, 2, 1.3);
        }
        if (boss.stateTimer <= 0) {
          boss._leapArcH = 0;
          boss.x = boss.leapTargetX;
          boss.z = boss.leapTargetZ;
          boss.state = 'leap_charge';
          boss.stateTimer = 1.0; // Charges for 1.0 full second before releasing massive radius blast!
          if (typeof sound.playBossStomp === 'function') sound.playBossStomp();
          if (typeof sound.playBossUltCharge === 'function') sound.playBossUltCharge();
          cameraState.shake = Math.max(cameraState.shake, 1.0);
          createShockwaveRing(boss.x, getTerrainHeight(boss.x, boss.z) + 0.6, boss.z, 0xf97316, 16);
          spawnFloatingPopup(new THREE.Vector3(boss.x, getTerrainHeight(boss.x, boss.z) + 14.5, boss.z), '☢️ CHARGING ATOMIC BLAST (1.0s)!!', '#fde047');
        }
      } else if (boss.state === 'leap_charge') {
        boss.stateTimer -= dt;
        boss._leapArcH = 0;
        const cProg = 1 - Math.max(0, boss.stateTimer / 1.0);
        boss.group.rotation.x = -0.22 * cProg + Math.sin(timeSec * 32) * 0.03;
        if (boss.leapVisualMesh) {
          const fill = boss.leapVisualMesh.getObjectByName('leapBlastFill');
          if (fill) {
            fill.scale.setScalar(0.15 + cProg * 0.85);
            fill.material.opacity = 0.20 + cProg * 0.42;
          }
        }
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          const rr = 4 + Math.random() * 10;
          createParticleBurst(boss.x + Math.cos(a) * rr, boss.y + 5, boss.z + Math.sin(a) * rr, Math.random() < 0.5 ? 0xfacc15 : 0xf43f5e, 2, 1.5);
        }
        if (boss.stateTimer <= 0) {
          const blastR = boss.leapBlastRadius || 26.0;
          const blastDmg = boss.phase === 3 ? 86 : (boss.phase === 2 ? 70 : 56);
          if (boss.leapVisualMesh) { removeAndDispose(boss.leapVisualMesh); boss.leapVisualMesh = null; }
          boss.group.rotation.x = 0;
          sound.playBossBeam();
          sound.playBossRoar();
          cameraState.shake = 1.65;
          createShockwaveRing(boss.x, boss.y + 0.7, boss.z, 0xf43f5e, blastR);
          createShockwaveRing(boss.x, boss.y + 1.3, boss.z, 0xfacc15, blastR * 0.78);
          createParticleBurst(boss.x, boss.y + 5, boss.z, 0xf97316, 42, 2.8);
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + timeSec;
            spawnEnemyProjectile('atomic', boss.x + Math.sin(ang) * 4.5, boss.y + 8.0, boss.z + Math.cos(ang) * 4.5, Math.sin(ang), Math.cos(ang), 40);
          }
          if (coopG && coopG.isHost) {
            coopG.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(boss.x.toFixed(2)),
              z: Number(boss.z.toFixed(2)),
              radius: blastR,
              dmgDragon: blastDmg,
              colorHex: 0xf43f5e,
              reason: "Obliterated by Godzilla's Kaiju Leap Atomic Blast!"
            });
          }
          if (Math.hypot(player.x - boss.x, player.z - boss.z) < blastR) {
            const nxL = (player.x - boss.x) / (Math.hypot(player.x - boss.x, player.z - boss.z) || 1);
            const nzL = (player.z - boss.z) / (Math.hypot(player.x - boss.x, player.z - boss.z) || 1);
            hurtDragonByBoss(blastDmg, nxL * 1.5, nzL * 1.5, "Obliterated by Godzilla's Kaiju Leap Atomic Blast!");
          }
          boss.state = 'chase';
          boss.attackCooldown = 1.45 * phaseCdScale;
        }
      } else if (boss.state === 'beam_charge') {
        boss.stateTimer -= dt;
        boss.yaw = targetYaw;
        createParticleBurst(boss.x + Math.sin(boss.yaw) * 4, boss.y + 12, boss.z + Math.cos(boss.yaw) * 4, 0x38bdf8, 4, 1.1);
        if (boss.stateTimer <= 0) {
          boss.state = 'beam_fire';
          boss.stateTimer = boss.phase === 3 ? 1.55 : (boss.enraged ? 1.50 : 1.35);
          boss.beamYaw = targetYaw - 0.72;
          boss.beamMesh.visible = true;
          boss.beamMesh.material.color.setHex(boss.phase === 3 ? 0xfacc15 : (boss.enraged ? 0xf43f5e : 0x38bdf8));
          sound.playBossBeam();
        }
      } else if (boss.state === 'beam_fire') {
        boss.stateTimer -= dt;
        boss.beamYaw += (boss.phase === 3 ? 1.68 : (boss.enraged ? 1.32 : 1.05)) * dt;
        boss.yaw = boss.beamYaw;

        const bx = Math.sin(boss.yaw);
        const bz = Math.cos(boss.yaw);
        const proj = ldxG * bx + ldzG * bz;
        if (proj > 2 && proj < 76) {
          const perp = Math.abs(ldxG * bz - ldzG * bx);
          if (perp < 5.2 && boss.beamHitCooldown <= 0) {
            boss.beamHitCooldown = boss.phase === 3 ? 0.34 : 0.44;
            hurtDragonByBoss(boss.phase === 3 ? 52 : (boss.enraged ? 38 : 28), bx, bz, "Incinerated by Godzilla's Sweeping Atomic Breath!");
          }
        }

        if (boss.stateTimer <= 0) {
          boss.beamMesh.visible = false;
          boss.state = 'chase';
          boss.attackCooldown = 1.65 * phaseCdScale;
        }
      } else if (boss.state === 'stomp_charge') {
        boss.stateTimer -= dt;
        if (boss.stateTimer <= 0) {
          const stompR = boss.phase === 3 ? 33.0 : 28.0;
          if (typeof sound.playBossStomp === 'function') sound.playBossStomp();
          sound.playBossRoar();
          cameraState.shake = 1.25;
          createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0xf43f5e, stompR);
          createParticleBurst(boss.x, boss.y + 1.5, boss.z, 0xf97316, 36, 2.4);
          if (coopG && coopG.isHost) {
            coopG.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(boss.x.toFixed(2)),
              z: Number(boss.z.toFixed(2)),
              radius: stompR,
              dmgDragon: boss.phase === 3 ? 56 : (boss.enraged ? 42 : 30),
              colorHex: 0xf43f5e,
              reason: "Crushed by Godzilla's Kaiju Earthquake Stomp!"
            });
          }
          if (ldistG < stompR) {
            const nx = ldxG / (ldistG || 1);
            const nz = ldzG / (ldistG || 1);
            hurtDragonByBoss(boss.phase === 3 ? 56 : (boss.enraged ? 42 : 30), nx, nz, "Crushed by Godzilla's Kaiju Earthquake Stomp!");
          }
          boss.state = 'chase';
          boss.attackCooldown = 1.65 * phaseCdScale;
        }
      } else if (boss.state === 'meteor_barrage') {
        const mCount = boss.phase === 3 ? 9 : (boss.phase === 2 ? 7 : 5);
        for (let m = 0; m < mCount; m++) {
          const ang = (m / mCount) * Math.PI * 2 + Math.random() * 0.45;
          const r = m === 0 ? 1.5 : (7.5 + Math.random() * 14.0);
          const mx = THREE.MathUtils.clamp(targetPG.x + Math.cos(ang) * r, -(WORLD_HALF - 6), WORLD_HALF - 6);
          const mz = THREE.MathUtils.clamp(targetPG.z + Math.sin(ang) * r, -(WORLD_HALF - 6), WORLD_HALF - 6);
          spawnGroundHazard({
            kind: 'meteor',
            x: mx,
            z: mz,
            radius: boss.phase === 3 ? 7.6 : 6.6,
            duration: boss.phase === 3 ? 0.78 : (boss.phase === 2 ? 1.02 : 1.25),
            colorHex: boss.phase === 3 ? 0xef4444 : 0xf97316,
            dmgDragon: boss.phase === 3 ? 50 : (boss.phase === 2 ? 38 : 28)
          });
        }
        sound.playBossBeam();
        boss.state = 'chase';
        boss.attackCooldown = 1.85 * phaseCdScale;
      } else if (boss.state === 'dash_charge') {
        boss.stateTimer -= dt;
        createParticleBurst(boss.x, boss.y + 4, boss.z, 0xf43f5e, 5, 1.5);
        if (boss.stateTimer <= 0) {
          boss.state = 'dash_active';
          boss.stateTimer = boss.phase === 3 ? 0.62 : 0.70;
          sound.playBossRoar();
        }
      } else if (boss.state === 'dash_active') {
        boss.stateTimer -= dt;
        const dashSpd = boss.phase === 3 ? 58 : 44;
        boss.x += boss.dashDirX * dashSpd * dt;
        boss.z += boss.dashDirZ * dashSpd * dt;
        if (Math.random() < 0.85) createParticleBurst(boss.x, boss.y + 2, boss.z, 0xf97316, 4, 1.6);
        if (boss.stateTimer <= 0) {
          const endSlamR = boss.phase === 3 ? 22.0 : 18.0;
          createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0xf43f5e, endSlamR);
          if (coopG && coopG.isHost) {
            coopG.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(boss.x.toFixed(2)),
              z: Number(boss.z.toFixed(2)),
              radius: endSlamR * 0.82,
              dmgDragon: boss.phase === 3 ? 48 : 35,
              colorHex: 0xf43f5e,
              reason: "Flattened by Godzilla's Kaiju Dash Slam!"
            });
          }
          if (Math.hypot(player.x - boss.x, player.z - boss.z) < endSlamR * 0.82) {
            hurtDragonByBoss(boss.phase === 3 ? 48 : 35, boss.dashDirX, boss.dashDirZ, "Flattened by Godzilla's Kaiju Dash Slam!");
          }
          boss.state = 'chase';
          boss.attackCooldown = 1.55 * phaseCdScale;
        }
      } else if (boss.state === 'nova_pulse') {
        boss.stateTimer -= dt;
        createParticleBurst(boss.x, boss.y + 7, boss.z, 0xfacc15, 6, 1.8);
        if (boss.stateTimer <= 0) {
          sound.playBossBeam();
          cameraState.shake = 1.4;
          const novaR = 30.0;
          createShockwaveRing(boss.x, boss.y + 0.8, boss.z, 0xfacc15, novaR);
          if (coopG && coopG.isHost) {
            coopG.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(boss.x.toFixed(2)),
              z: Number(boss.z.toFixed(2)),
              radius: novaR,
              dmgDragon: 54,
              colorHex: 0xfacc15,
              reason: "Vaporized by Godzilla's Thermonuclear Nova!"
            });
          }
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2 + timeSec;
            spawnEnemyProjectile('atomic', boss.x + Math.sin(ang) * 4.5, boss.y + 8.5, boss.z + Math.cos(ang) * 4.5, Math.sin(ang), Math.cos(ang), 42);
          }
          if (ldistG < novaR) {
            hurtDragonByBoss(54, ldxG / (ldistG || 1), ldzG / (ldistG || 1), "Vaporized by Godzilla's Thermonuclear Nova!");
          }
          boss.state = 'chase';
          boss.attackCooldown = 1.35 * phaseCdScale;
        }
      } else if (boss.state === 'orb_barrage') {
        const count = boss.phase === 3 ? 11 : (boss.enraged ? 9 : 7);
        for (let k = 0; k < count; k++) {
          const offset = (k - (count - 1) / 2) * 0.18;
          const ang = targetYaw + offset;
          const ox = boss.x + Math.sin(ang) * 4.5;
          const oz = boss.z + Math.cos(ang) * 4.5;
          spawnEnemyProjectile('atomic', ox, boss.y + 8.5, oz, Math.sin(ang), Math.cos(ang), boss.phase === 3 ? 45 : (boss.enraged ? 38 : 32));
        }
        sound.playBossBeam();
        boss.state = 'chase';
        boss.attackCooldown = 1.70 * phaseCdScale;
      } else if (boss.state === 'ult_charge') {
        boss.stateTimer -= dt;
        boss.yaw = targetYaw;
        // Dramatic Charging Animation: rear back slightly + pulsing crimson/gold 44m dome + inward sparks!
        boss.group.rotation.x = -0.18 + Math.sin(timeSec * 26) * 0.035;
        boss.group.rotation.z = Math.sin(timeSec * 34) * 0.045;
        if (boss.ultDomeMesh) {
          boss.ultDomeMesh.visible = true;
          const prog = 1 - Math.max(0, boss.stateTimer / ultChargeDur);
          const fill = boss.ultDomeMesh.getObjectByName('ultFillCircle');
          const core = boss.ultDomeMesh.getObjectByName('ultCoreSphere');
          if (fill) {
            fill.scale.setScalar(0.15 + prog * 0.85);
            fill.material.opacity = 0.18 + prog * 0.38;
          }
          if (core) {
            core.rotation.y = timeSec * 6.5;
            core.rotation.x = timeSec * 4.5;
            core.scale.setScalar(0.9 + prog * 1.6);
          }
        }
        if (Math.random() < 0.82) {
          const ang = Math.random() * Math.PI * 2;
          createParticleBurst(boss.x + Math.cos(ang) * 12, boss.y + 8, boss.z + Math.sin(ang) * 12, Math.random() < 0.5 ? 0xfacc15 : 0xf43f5e, 3, 1.5);
        }
        updateBossHUD();

        if (boss.stateTimer <= 0) {
          // FAILED TO INTERRUPT -> CATACLYSMIC 44m ATOMIC EXTINCTION DETONATION!
          if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
          boss.group.rotation.x = 0;
          boss.group.rotation.z = 0;
          sound.playBossRoar();
          sound.playBossBeam();
          cameraState.shake = 1.9;
          createShockwaveRing(boss.x, boss.y + 0.8, boss.z, 0xf43f5e, 46);
          createShockwaveRing(boss.x, boss.y + 1.5, boss.z, 0xfacc15, 36);
          if (coopG && coopG.isHost) {
            coopG.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(boss.x.toFixed(2)),
              z: Number(boss.z.toFixed(2)),
              radius: 44.5,
              dmgDragon: boss.phase === 3 ? 165 : (boss.phase === 2 ? 135 : 110),
              colorHex: 0xf43f5e,
              ignoreInvuln: true,
              isAtomicExtinction: true,
              reason: "Obliterated by Godzilla's Atomic Extinction!"
            });
          }
          createParticleBurst(boss.x, boss.y + 8, boss.z, 0xf43f5e, 56, 3.2);
          createParticleBurst(boss.x, boss.y + 8, boss.z, 0xfacc15, 42, 2.8);
          for (let k = 0; k < 20; k++) {
            const ang = (k / 20) * Math.PI * 2;
            spawnEnemyProjectile('atomic', boss.x + Math.sin(ang) * 5, boss.y + 8.5, boss.z + Math.cos(ang) * 5, Math.sin(ang), Math.cos(ang), 42);
          }
          const insideSanctuary = Boolean(
            bossMechanics.sanctuaryDome &&
            Math.hypot(player.x - bossMechanics.sanctuaryDome.x, player.z - bossMechanics.sanctuaryDome.z) <= bossMechanics.sanctuaryDome.radius + 1.5
          );
          if (insideSanctuary) {
            sound.playAscension();
            player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 5.0);
            const bonusHeal = healDragonHp(10, { ignoreGrievous: true });
            createShockwaveRing(player.x, player.y + 0.6, player.z, 0xfde047, 15);
            spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), `🛡️ SANCTUARY SAVED! ⚡ +40% DMG (+${Math.round(bonusHeal)} HP)!`, '#fde047');
            showToast('🛡️ SANCTUARY DOME BLOCKED ATOMIC EXTINCTION! ⚡ 5s COUNTER-SURGE (+40% DMG)!', 'success');
          } else if (ldistG < 44.5) {
            const nx = ldxG / (ldistG || 1);
            const nz = ldzG / (ldistG || 1);
            hurtDragonByBoss(boss.phase === 3 ? 165 : (boss.phase === 2 ? 135 : 110), nx * 1.7, nz * 1.7, "Obliterated by Godzilla's Atomic Extinction! Interrupt [Q]/[E] or shelter in the Golden Dome!", { ignoreInvuln: true });
          }
          clearSanctuaryDome();
          boss.state = 'chase';
          boss.ultCooldown = boss.phase === 3 ? 10.0 : (boss.phase === 2 ? 14.5 : 18.0);
          boss.attackCooldown = 1.5 * phaseCdScale;
          updateBossHUD();
        }
      } else if (boss.state === 'stunned') {
        boss.stateTimer -= dt;
        // 3.0s STUNNED & PARALYZED ANIMATION: Slumped forward, violent electric shudder, orbiting stars & crackling rings!
        boss.group.rotation.x = 0.28 + Math.sin(timeSec * 36) * 0.035;
        boss.group.rotation.z = Math.sin(timeSec * 46) * 0.085;
        boss.legs[0].rotation.x = -0.22;
        boss.legs[1].rotation.x = -0.22;
        if (boss.tail) boss.tail.rotation.y = Math.sin(timeSec * 28) * 0.14;
        boss.dorsalFins.forEach((fin) => {
          fin.material.emissiveIntensity = 0.15 + Math.random() * 0.25;
        });
        if (boss.stunVisualGroup) {
          boss.stunVisualGroup.visible = true;
          boss.stunVisualGroup.rotation.y = timeSec * 5.8;
          const r1 = boss.stunVisualGroup.getObjectByName('bossParaRing1');
          const r2 = boss.stunVisualGroup.getObjectByName('bossParaRing2');
          if (r1) r1.rotation.z = timeSec * 9.0;
          if (r2) r2.rotation.y = -timeSec * 7.5;
        }
        if (Math.random() < 0.55) {
          createParticleBurst(boss.x + (Math.random() - 0.5) * 6, boss.y + 8 + Math.random() * 4, boss.z + (Math.random() - 0.5) * 6, Math.random() < 0.5 ? 0xfde047 : 0x38bdf8, 2, 1.1);
        }
        updateBossHUD();

        if (boss.stateTimer <= 0) {
          boss.state = 'chase';
          boss.group.rotation.x = 0;
          boss.group.rotation.z = 0;
          if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
          boss.attackCooldown = 1.1;
          updateBossHUD();
        }
      }

      if (boss.state !== 'ult_charge' && boss.state !== 'stunned' && boss.state !== 'leap_charge') {
        boss.group.rotation.x = 0;
        boss.group.rotation.z = 0;
        if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
        if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
      }
      if (boss.state !== 'leap_air' && boss.state !== 'leap_charge' && boss.leapVisualMesh) {
        removeAndDispose(boss.leapVisualMesh);
        boss.leapVisualMesh = null;
      }

      boss.x = THREE.MathUtils.clamp(boss.x, -(WORLD_HALF - 6), WORLD_HALF - 6);
      boss.z = THREE.MathUtils.clamp(boss.z, -(WORLD_HALF - 6), WORLD_HALF - 6);
      boss.y = getTerrainHeight(boss.x, boss.z) + (boss.state === 'leap_air' ? (boss._leapArcH || 0) : 0);
      boss.group.position.set(boss.x, boss.y, boss.z);
      boss.group.rotation.y = boss.yaw;

      if (boss.hitFlash > 0) {
        boss.hitFlash -= dt;
        boss.group.scale.setScalar(1.03);
      } else {
        boss.group.scale.setScalar(1.0);
      }

      if (ldistG < 7.2) {
        const nx = ldxG / (ldistG || 1);
        const nz = ldzG / (ldistG || 1);
        // Innate Dragon Collision vs Godzilla: Dragon-only Slam (Worms cannot Dragon-slam Bosses!)
        if (gameState.isDragon && boss.dragonColCd <= 0) {
          boss.dragonColCd = 0.75;
          const colBossDmg = getDragonCollisionDamage();
          if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
          applyDamageToFinalBoss('godzilla', colBossDmg, { label: '🐉 SLAM', color: '#fb923c', fxColor: 0xf97316, fromPlayer: true });
          triggerCollisionShockwave(boss.x, boss.z, colBossDmg, null, true);
        }
        if (boss.state !== 'stunned') {
          hurtDragonByBoss(boss.phase === 3 ? 42 : (boss.enraged ? 30 : 22), nx, nz, 'Trampled by Final Boss Godzilla!');
        }
      }
    }


    /* =========================================================================
       13B. FINAL BOSS I AI: CRIMSON DOUYIN WITCH (AGILE KITER + SUMMONS + HEALS + COIN FIREBALL)
       ========================================================================= */
    function destroyCoinsInRadius(cx, cz, radius, showMsg = false) {
      let burned = 0;
      for (let i = coinsList.length - 1; i >= 0; i--) {
        const c = coinsList[i];
        if (Math.hypot(c.x - cx, c.z - cz) <= radius) {
          createParticleBurst(c.x, c.y, c.z, 0xf97316, 4, 0.75);
          scene.remove(c.mesh);
          coinsList.splice(i, 1);
          burned++;
        }
      }
      if (burned > 0) {
        sound.playCoinBurn();
        if (showMsg) {
          spawnFloatingPopup(new THREE.Vector3(cx, getTerrainHeight(cx, cz) + 3.2, cz), `🔥 ${burned} COIN${burned > 1 ? 'S' : ''} BURNED!`, '#fb923c');
        }
      }
      return burned;
    }

    function spawnEnemyFireTrail(x, z, radius = 4.2, duration = 6.5) {
      if (!scene) return;
      const y = getTerrainHeight(x, z) + 0.28;
      const g = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 18),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      g.add(outer);

      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.62, 16),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.40, side: THREE.DoubleSide })
      );
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.06;
      g.add(inner);

      g.position.set(x, y, z);
      scene.add(g);

      enemyFireTrailsList.push({
        mesh: g,
        x,
        z,
        radius,
        life: duration,
        maxLife: duration,
        tickAccum: 0
      });
    }

    function updateEnemyFireTrails(dt) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopLive && gameState.modalOpen);
      for (let i = enemyFireTrailsList.length - 1; i >= 0; i--) {
        const ft = enemyFireTrailsList[i];
        if (!pause) {
          ft.life -= dt;
          ft.tickAccum += dt;
          if (Math.random() < 0.38) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * ft.radius;
            createParticleBurst(ft.x + Math.cos(a) * r, getTerrainHeight(ft.x, ft.z) + 0.7, ft.z + Math.sin(a) * r, Math.random() < 0.5 ? 0xf97316 : 0xfde047, 1, 0.75);
          }
          if (ft.tickAccum >= 0.45) {
            ft.tickAccum -= 0.45;
            destroyCoinsInRadius(ft.x, ft.z, ft.radius + 0.8, false);
            const isDownedFt = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned);
            if (!isDownedFt && Math.hypot(player.x - ft.x, player.z - ft.z) < ft.radius + (gameState.isDragon ? 1.8 : 0.8)) {
              applyBurn(3.0);
              if (player.invulnTimer <= 0) {
                hurtDragonByBoss(14, 0, 0, "Scorched by the Crimson Witch's Blazing Fire Trail!");
              }
            }
          }
        }
        const aScale = Math.max(0.12, Math.min(1, ft.life / Math.max(0.1, ft.maxLife)));
        ft.mesh.children.forEach((ch, idx) => {
          if (ch.material) ch.material.opacity = (idx === 0 ? 0.42 : 0.40) * aScale;
        });
        if (ft.life <= 0) {
          removeAndDispose(ft.mesh);
          enemyFireTrailsList.splice(i, 1);
        }
      }
    }

    function updateWitchBoss(dt, timeSec) {
      const coopW = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (!witchBoss.active || gameState.gameOver || gameState.victory || (coopW && coopW.matchEnded) || (!coopW && gameState.modalOpen)) return;

      // Phase Transitions:
      // Phase 2 (<65% HP): Summon Godzilla, Enrage, 5-fan poison, 2%/s self-heal, 5% boss heal, buffed Spirit summons!
      if (witchBoss.phase === 1 && witchBoss.hp <= witchBoss.maxHp * 0.65) {
        witchBoss.phase = 2;
        updateWitchVisualPhase(2);
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playAscension();
        sound.playWitchCast();
        cameraState.shake = 1.25;
        createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.8, witchBoss.z, 0xf43f5e, 24);
        createParticleBurst(witchBoss.x, witchBoss.y + 5, witchBoss.z, 0xf43f5e, 38, 2.2);
        showToast('🧙‍♀️🔥 WITCH PHASE 2: ENRAGED! SUMMONING GODZILLA + 5-FAN POISON + SELF & BOSS HEALS!', 'warn');
        awakenGodzilla();
        updateBossHUD();
      }

      // Phase 3 (<30% HP): Summon King Ghidorah, Max Enrage, 10% boss heal, Giant Coin-Destroying Fireball + Fire Trails!
      if (witchBoss.phase < 3 && witchBoss.hp <= witchBoss.maxHp * 0.30) {
        witchBoss.phase = 3;
        updateWitchVisualPhase(3);
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playAscension();
        sound.playGhidorahRoar();
        cameraState.shake = 1.60;
        createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.8, witchBoss.z, 0xf97316, 30);
        createParticleBurst(witchBoss.x, witchBoss.y + 5, witchBoss.z, 0xfde047, 45, 2.5);
        showToast('🧙‍♀️🌋 WITCH PHASE 3: SUMMONING KING GHIDORAH + 10% BOSS HEAL + COIN-BURNING FIREBALL!!', 'warn');
        awakenGhidorahBoss();
        updateBossHUD();
      }

      // Player DoTs ticking on Witch
      if (witchBoss.dragonColCd > 0) witchBoss.dragonColCd = Math.max(0, witchBoss.dragonColCd - dt);
      if (witchBoss.poisonTimer > 0) {
        witchBoss.poisonTimer = Math.max(0, witchBoss.poisonTimer - dt);
        witchBoss.poisonAccum += dt;
        if (witchBoss.poisonAccum >= 1.0) {
          witchBoss.poisonAccum -= 1.0;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('witch', Math.max(15, witchBoss.poisonDps || 30), { isDot: true, label: '☠️', color: '#a3e635', fxColor: 0x84cc16 });
          if (!witchBoss.active || gameState.victory) return;
        }
      }
      if (witchBoss.burnTimer > 0) {
        witchBoss.burnTimer = Math.max(0, witchBoss.burnTimer - dt);
        witchBoss.burnAccum += dt;
        const bStep = witchBoss.burnInterval || 1.0;
        if (witchBoss.burnAccum >= bStep) {
          witchBoss.burnAccum -= bStep;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('witch', Math.max(15, witchBoss.burnDps || 30), { isDot: true, label: '🔥', color: '#fb923c', fxColor: 0xf97316 });
          if (!witchBoss.active || gameState.victory) return;
        }
      }

      // Witch Stunned (2.5s after shattering all Blood Hex Totems!)
      if (witchBoss.stunnedTimer > 0) {
        witchBoss.stunnedTimer = Math.max(0, witchBoss.stunnedTimer - dt);
        witchBoss.group.position.set(witchBoss.x, witchBoss.y + Math.sin(timeSec * 22) * 0.25, witchBoss.z);
        witchBoss.group.rotation.z = Math.sin(timeSec * 32) * 0.16;
        if (Math.random() < 0.35) createParticleBurst(witchBoss.x, witchBoss.y + 5.2, witchBoss.z, 0xfde047, 1, 0.9);
        return;
      } else if (witchBoss.group) {
        witchBoss.group.rotation.z = 0;
      }

      // Phase 2+: Blood Hex Totems Mechanic (Plants 2 Magenta Hex Crystals shielding all Bosses by 75%!)
      if (witchBoss.phase >= 2 && bossMechanics.hexTotems.length === 0) {
        witchBoss.hexTotemCooldown -= dt;
        if (witchBoss.hexTotemCooldown <= 0) {
          witchBoss.hexTotemCooldown = witchBoss.phase === 3 ? 19.0 : 22.0;
          spawnWitchHexTotems();
        }
      }

      // Tick Witch Adaptive Carapace & Rapid-Hit Anti-Spam Window
      if (witchBoss.rapidHitWindow > 0) {
        witchBoss.rapidHitWindow = Math.max(0, witchBoss.rapidHitWindow - dt);
        if (witchBoss.rapidHitWindow <= 0) witchBoss.rapidHitCount = 0;
      }
      if (witchBoss.adaptiveArmorTimer > 0) {
        witchBoss.adaptiveArmorTimer = Math.max(0, witchBoss.adaptiveArmorTimer - dt);
        if (witchBoss.adaptiveArmorTimer <= 0) updateBossHUD();
      }

      // Phase 2+: Witch Self-Heals 1.5%/s (P2) or 2.0%/s (P3) (+25% faster in Extreme, cut by -35% if Poisoned!)
      const isExtW = typeof isExtremeMode === 'function' && isExtremeMode();
      const bAntiW = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : null;
      const poisonCutW = Math.min(0.75, Math.max(0.35, (bAntiW && bAntiW.alchemistAntiHealPct) || 0.35));
      if (witchBoss.phase >= 2 && witchBoss.hp > 0 && witchBoss.hp < witchBoss.maxHp) {
        const antiHealMult = witchBoss.poisonTimer > 0 ? (1 - poisonCutW) : 1.0;
        const selfRate = (witchBoss.phase >= 3 ? 0.016 : 0.012) * (isExtW ? 1.25 : 1.0);
        const selfHeal = witchBoss.maxHp * selfRate * antiHealMult * dt;
        witchBoss.hp = Math.min(witchBoss.maxHp, witchBoss.hp + selfHeal);
        witchBoss.regenAccum += dt;
        if (Math.random() < 0.30) {
          createParticleBurst(witchBoss.x, witchBoss.y + 4.5, witchBoss.z, 0x4ade80, 1, 0.75);
        }
        if (witchBoss.regenAccum >= 1.0) {
          witchBoss.regenAccum -= 1.0;
          updateBossHUD();
        }
      }

      // Phase 2+: Periodic Boss Heal on Godzilla & King Ghidorah (6% in Phase 2, 9% in Phase 3; -35% if Poisoned!)
      if (witchBoss.phase >= 2) {
        witchBoss.bossHealCooldown -= dt;
        if (witchBoss.bossHealCooldown <= 0) {
          witchBoss.bossHealCooldown = (witchBoss.phase === 3 ? 9.5 : 10.5) * (isExtW ? 0.78 : 1.0) * 1.15;
          const healPct = (witchBoss.phase === 3 ? 0.075 : 0.05) + (isExtW ? 0.015 : 0);
          let healedAny = false;
          if (boss.active && boss.hp > 0 && boss.hp < boss.maxHp) {
            const amt = Math.round(boss.maxHp * healPct * (boss.poisonTimer > 0 ? (1 - poisonCutW) : 1.0));
            boss.hp = Math.min(boss.maxHp, boss.hp + amt);
            healedAny = true;
            createShockwaveRing(boss.x, boss.y + 1.0, boss.z, 0x4ade80, 18);
            createParticleBurst(boss.x, boss.y + 7, boss.z, 0x86efac, 24, 1.8);
            spawnFloatingPopup(new THREE.Vector3(boss.x, boss.y + 13.5, boss.z), `🧙‍♀️💚 +${amt.toLocaleString()} HP (+${Math.round(healPct * 100)}%)!`, '#4ade80');
          }
          if (ghidorahBoss.active && ghidorahBoss.hp > 0 && ghidorahBoss.hp < ghidorahBoss.maxHp) {
            const amt = Math.round(ghidorahBoss.maxHp * healPct * (ghidorahBoss.poisonTimer > 0 ? (1 - poisonCutW) : 1.0));
            ghidorahBoss.hp = Math.min(ghidorahBoss.maxHp, ghidorahBoss.hp + amt);
            healedAny = true;
            createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.0, ghidorahBoss.z, 0x4ade80, 20);
            createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 8, ghidorahBoss.z, 0x86efac, 26, 1.9);
            spawnFloatingPopup(new THREE.Vector3(ghidorahBoss.x, ghidorahBoss.y + 15.0, ghidorahBoss.z), `🧙‍♀️💚 +${amt.toLocaleString()} HP (+${Math.round(healPct * 100)}%)!`, '#4ade80');
          }
          if (healedAny) {
            sound.playWitchHeal();
            createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.6, witchBoss.z, 0x4ade80, 14);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🧙‍♀️💚', `WITCH HEALED BOSSES (+${Math.round(healPct * 100)}% HP)!`, 'Focus the Crimson Witch first — Poison cuts boss heals by 35%!', 'text-emerald-300', 2.4);
            }
            showToast(`🧙‍♀️💚 Crimson Witch healed allied Final Bosses for +${Math.round(healPct * 100)}% HP!`, 'warn');
            updateBossHUD();
          }
        }
      }

      // Ultra-Agile Kiting Movement: Orbits & surrounds nearest living player!
      const targetPW = (coopW && typeof coopW.getNearestLivingPlayer === 'function')
        ? coopW.getNearestLivingPlayer(witchBoss.x, witchBoss.z)
        : player;
      const dx = targetPW.x - witchBoss.x;
      const dz = targetPW.z - witchBoss.z;
      const dist = Math.hypot(dx, dz) || 1;
      const toPlayerYaw = Math.atan2(dx, dz);
      const ldistW = Math.hypot(player.x - witchBoss.x, player.z - witchBoss.z);
      witchBoss.yaw = toPlayerYaw;

      witchBoss.orbitSwitchTimer -= dt;
      if (witchBoss.orbitSwitchTimer <= 0) {
        witchBoss.orbitSwitchTimer = 2.2 + Math.random() * 2.4;
        witchBoss.orbitSign *= -1;
      }

      const agileSpd = witchBoss.phase === 3 ? 31.5 : (witchBoss.phase === 2 ? 27.5 : 24.0);
      const safeMinDist = 20.5;
      const safeMaxDist = 31.0;

      if (witchBoss.dashTimer > 0) {
        witchBoss.dashTimer -= dt;
        witchBoss.x += witchBoss.dashDirX * (agileSpd * 1.65) * dt;
        witchBoss.z += witchBoss.dashDirZ * (agileSpd * 1.65) * dt;
        if (Math.random() < 0.75) {
          createParticleBurst(witchBoss.x, witchBoss.y + 3.5, witchBoss.z, witchBoss.phase === 3 ? 0xf97316 : 0xe879f9, 1, 0.9);
        }
      } else {
        // Sudden blink-dash away + sideways if Dragon gets dangerously close
        if (dist < 15.5) {
          const fleeAng = toPlayerYaw + Math.PI + witchBoss.orbitSign * 0.65;
          witchBoss.dashDirX = Math.sin(fleeAng);
          witchBoss.dashDirZ = Math.cos(fleeAng);
          witchBoss.dashTimer = 0.42;
          if (typeof sound.playWitchBlink === 'function') sound.playWitchBlink();
          else sound.playHop();
          createParticleBurst(witchBoss.x, witchBoss.y + 3.5, witchBoss.z, 0xf472b6, 12, 1.2);
        } else {
          // Smooth circling orbit while maintaining safe range
          const tangentYaw = toPlayerYaw + (Math.PI / 2) * witchBoss.orbitSign;
          let moveX = Math.sin(tangentYaw) * 0.92;
          let moveZ = Math.cos(tangentYaw) * 0.92;
          let chaseBoost = 1.0;
          if (dist < safeMinDist) {
            moveX -= (dx / dist) * 0.85;
            moveZ -= (dz / dist) * 0.85;
          } else if (dist > safeMaxDist) {
            // Actively fly & pursue the Dragon instead of teleporting!
            const directWeight = dist > 46 ? 1.85 : 1.15;
            moveX = moveX * (dist > 46 ? 0.35 : 0.75) + (dx / dist) * directWeight;
            moveZ = moveZ * (dist > 46 ? 0.35 : 0.75) + (dz / dist) * directWeight;
            chaseBoost = dist > 46 ? 1.42 : 1.18;
          }
          // Steer gently inward if near fence edge so she never gets trapped in corners
          const edgePull = WORLD_HALF - 16;
          if (Math.abs(witchBoss.x) > edgePull) moveX -= Math.sign(witchBoss.x) * 0.9;
          if (Math.abs(witchBoss.z) > edgePull) moveZ -= Math.sign(witchBoss.z) * 0.9;
          const mLen = Math.hypot(moveX, moveZ) || 1;
          witchBoss.x += (moveX / mLen) * (agileSpd * chaseBoost) * dt;
          witchBoss.z += (moveZ / mLen) * (agileSpd * chaseBoost) * dt;
        }
      }

      witchBoss.x = THREE.MathUtils.clamp(witchBoss.x, -(WORLD_HALF - 6), WORLD_HALF - 6);
      witchBoss.z = THREE.MathUtils.clamp(witchBoss.z, -(WORLD_HALF - 6), WORLD_HALF - 6);
      const hoverY = 1.6 + Math.sin(timeSec * 5.2) * 0.55;
      witchBoss.y = getTerrainHeight(witchBoss.x, witchBoss.z) + hoverY;
      witchBoss.group.position.set(witchBoss.x, witchBoss.y, witchBoss.z);
      witchBoss.group.rotation.y = witchBoss.yaw;

      // Animate Witch Twin-Tails, Staff, Aura Ring, Runes & Wings
      witchBoss.twinTails.forEach((tt) => {
        tt.pivot.rotation.z = tt.side * (0.14 + Math.sin(timeSec * 6.5 + tt.side) * 0.14);
        tt.pivot.rotation.x = 0.18 + Math.sin(timeSec * 5.0) * 0.12;
      });
      if (witchBoss.staffGroup) {
        witchBoss.staffGroup.position.y = 3.85 + Math.sin(timeSec * 4.2) * 0.32;
        witchBoss.staffGroup.rotation.y = timeSec * 2.2;
      }
      if (witchBoss.auraRing) witchBoss.auraRing.rotation.z = timeSec * (witchBoss.phase === 3 ? 6.5 : 3.5);
      if (witchBoss.runesGroup && witchBoss.runesGroup.visible) witchBoss.runesGroup.rotation.y = -timeSec * 3.2;
      if (witchBoss.wingsGroup && witchBoss.wingsGroup.visible) {
        witchBoss.wingsGroup.rotation.y = Math.sin(timeSec * 8.5) * 0.18;
      }

      const baseScale = witchBoss.phase === 3 ? 1.58 : (witchBoss.phase === 2 ? 1.48 : 1.38);
      if (witchBoss.hitFlash > 0) {
        witchBoss.hitFlash -= dt;
        witchBoss.group.scale.setScalar(baseScale * 1.07);
      } else {
        witchBoss.group.scale.setScalar(baseScale);
      }

      // Skill 1: Salamander-style Fan Poison Volley (Phase 1: 3 projectiles | Phase 2 & 3: 5 projectiles!)
      witchBoss.attackCooldown -= dt;
      if (witchBoss.attackCooldown <= 0) {
        witchBoss.attackCooldown = (witchBoss.phase === 3 ? 1.95 : (witchBoss.phase === 2 ? 2.35 : 2.85)) * (isExtW ? 0.78 : 1.0) * 1.15;
        const fanCount = witchBoss.phase >= 2 ? 5 : 3;
        const halfSpread = witchBoss.phase >= 2 ? 0.44 : 0.28;
        const shotSpd = witchBoss.phase === 3 ? 31.0 : (witchBoss.phase === 2 ? 27.5 : 24.5);
        for (let k = 0; k < fanCount; k++) {
          const off = fanCount === 1 ? 0 : (-halfSpread + (k / (fanCount - 1)) * (halfSpread * 2));
          const ang = toPlayerYaw + off;
          const fx = Math.sin(ang);
          const fz = Math.cos(ang);
          spawnEnemyProjectile('witch_poison', witchBoss.x + fx * 2.2, witchBoss.y + 4.4, witchBoss.z + fz * 2.2, fx, fz, shotSpd);
        }
        sound.playWitchCast();
        createParticleBurst(witchBoss.x, witchBoss.y + 4.6, witchBoss.z, 0xa3e635, 10, 1.15);
      }

      // Skill 2: Uncapped Elemental Spirit Summons (does NOT count toward the 4-Spirit map limit!)
      witchBoss.summonCooldown -= dt;
      if (witchBoss.summonCooldown <= 0) {
        witchBoss.summonCooldown = witchBoss.phase === 3 ? 10.5 : (witchBoss.phase === 2 ? 11.5 : 12.5);
        const waveCount = witchBoss.phase === 3 ? 3 : (witchBoss.phase === 2 ? 3 : 2);
        let spawned = 0;
        for (let s = 0; s < waveCount; s++) {
          const spType = SPIRIT_TYPES[Math.floor(Math.random() * SPIRIT_TYPES.length)];
          const ang = (s / waveCount) * Math.PI * 2 + Math.random() * 0.4;
          const r = 7 + Math.random() * 6;
          const en = spawnEnemy(
            spType,
            { x: witchBoss.x + Math.cos(ang) * r, z: witchBoss.z + Math.sin(ang) * r },
            { level: gameState.level, isOverleveled: false },
            true,
            false,
            true // isBossSummon = true -> completely exempt from the 4-Spirit map limit!
          );
          if (en) spawned++;
        }
        if (spawned > 0) {
          sound.playWarriorSummon();
          createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.6, witchBoss.z, 0xe879f9, 14);
          spawnFloatingPopup(new THREE.Vector3(witchBoss.x, witchBoss.y + 9.5, witchBoss.z), `🧙‍♀️✨ +${spawned} SPIRIT SUMMONS!`, '#f0abfc');
        }
      }

      // BLOOD MOON CRIMSON HEX NOVA (Casts in range while actively chasing — NO instant teleport onto the player!)
      witchBoss.hexNovaCooldown = (witchBoss.hexNovaCooldown !== undefined ? witchBoss.hexNovaCooldown : 7.5) - dt;
      if (witchBoss.hexNovaCooldown <= 0 && dist <= 56) {
        witchBoss.hexNovaCooldown = (witchBoss.phase === 3 ? 5.6 : (witchBoss.phase === 2 ? 6.6 : 7.6)) * (isExtW ? 0.80 : 1.0) * 1.15;
        createParticleBurst(witchBoss.x, witchBoss.y + 4.5, witchBoss.z, 0xe879f9, 16, 1.4);
        if (typeof sound.playWitchHexNova === 'function') sound.playWitchHexNova();
        else sound.playWitchCast();
        createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.6, witchBoss.z, 0xe879f9, 14);

        // Drop 2 (P1) or 3 (P2/P3) interlocking Crimson Hex Seal Zones around the target!
        const sealCount = witchBoss.phase >= 2 ? 3 : 2;
        const sealDmg = witchBoss.phase === 3 ? 64 : (witchBoss.phase === 2 ? 52 : 40);
        for (let s = 0; s < sealCount; s++) {
          const sa = (s / sealCount) * Math.PI * 2 + Math.random() * 0.4;
          const sr = s === 0 ? 1.0 : 8.8;
          const sx = THREE.MathUtils.clamp(targetPW.x + Math.cos(sa) * sr, -(WORLD_HALF - 7), WORLD_HALF - 7);
          const sz = THREE.MathUtils.clamp(targetPW.z + Math.sin(sa) * sr, -(WORLD_HALF - 7), WORLD_HALF - 7);
          spawnGroundHazard({
            kind: 'witch_hex_nova',
            x: sx,
            z: sz,
            radius: 10.5,
            duration: witchBoss.phase === 3 ? 0.95 : 1.12,
            colorHex: 0xd946ef,
            dmgDragon: sealDmg
          });
        }
        if (typeof showBossCenterWarning === 'function') {
          showBossCenterWarning('🧙‍♀️💥', 'WITCH: BLOOD MOON HEX NOVA!', 'Crimson Hex Seals summoned around you — DODGE OUT before they erupt!', 'text-fuchsia-300', 2.4);
        }
      }

      // Skill 3 (Phase 3 ONLY): Giant Coin-Destroying Fireball + Burning Ground Trail!
      if (witchBoss.phase === 3) {
        witchBoss.fireballCooldown -= dt;
        if (witchBoss.fireballCooldown <= 0) {
          witchBoss.fireballCooldown = 6.2;
          const fx = dx / dist;
          const fz = dz / dist;
          spawnEnemyProjectile('witch_fireball', witchBoss.x + fx * 3.2, witchBoss.y + 4.8, witchBoss.z + fz * 3.2, fx, fz, 25.0);
          sound.playMeteorImpact();
          sound.playWitchCast();
          createParticleBurst(witchBoss.x + fx * 3.0, witchBoss.y + 4.8, witchBoss.z + fz * 3.0, 0xf97316, 20, 1.5);
          spawnFloatingPopup(new THREE.Vector3(witchBoss.x, witchBoss.y + 10.5, witchBoss.z), '☄️ COIN-BURNER FIREBALL!!', '#fb923c');
          if (typeof showBossCenterWarning === 'function') {
            showBossCenterWarning('☄️', 'WITCH: COIN-BURNING FIREBALL!', 'Dodge the giant meteor — it burns away healing coins!', 'text-orange-300', 2.3);
          }
        }
      }

      // Dragon Collision Slam vs Witch (local player)
      if (ldistW < 5.6) {
        if (gameState.isDragon && witchBoss.dragonColCd <= 0) {
          witchBoss.dragonColCd = 0.75;
          const colDmg = getDragonCollisionDamage();
          if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
          applyDamageToFinalBoss('witch', colDmg, { label: '🐉 SLAM', color: '#f472b6', fxColor: 0xf472b6, fromPlayer: true });
          triggerCollisionShockwave(witchBoss.x, witchBoss.z, colDmg, null, 'witch');
        }
      }
    }

    /* =========================================================================
       13C. FINAL BOSS III AI: KING GHIDORAH (TRIPLE LASERS, BARRAGE, FLY CHASE,
            POISON+BURN ON ALL ATTACKS, 2%/3%/4% REGEN, P2 LIVE ELEMENT MIRROR, P3 ALL 5 ELEMENTS)
       ========================================================================= */
    function applyGhidorahAttackEffects(baseDmg, knockX, knockZ, reasonText) {
      if (gameState.gameOver || gameState.victory) return;
      if (typeof player !== 'undefined' && (player.invulnTimer > 0 || player.seraphimInvulnTimer > 0)) return;
      const el = ghidorahBoss.activeElement;
      const isOmni = el === 'omni';

      // Extra element damage scaling in Phase 2/3 (includes Darkness & Light Apex Mirrors!)
      let dmg = baseDmg;
      if (el === 'fire' || isOmni) dmg = Math.round(dmg * 1.12);
      if (el === 'water' || isOmni) dmg = Math.round(dmg * 1.08);
      if (el === 'darkness') dmg = Math.round(dmg * 1.15);
      if (el === 'light') dmg = Math.round(dmg * 1.12);
      if (el === 'galaxy') dmg = Math.round(dmg * 1.18);

      const knockMult = (el === 'earth' || isOmni) ? 2.15 : 1.0;
      hurtDragonByBoss(dmg, knockX * knockMult, knockZ * knockMult, reasonText);
      if (gameState.gameOver) return;

      // ALL Ghidorah attacks apply BOTH Poison AND Burn!
      applyPoison(el === 'fire' || isOmni ? 6.5 : 5.5);
      applyBurn(el === 'fire' || isOmni ? 5.0 : 3.5);

      // Phase 2 Mirrored Element OR Phase 3 All-5-Elements Effects!
      if (el === 'water' || isOmni) {
        applyPlayerSlow(2.4);
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0x0ea5e9, 7.5);
      }
      if (el === 'earth' || isOmni) {
        cameraState.shake = Math.max(cameraState.shake, 1.05);
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0xd97706, 8.5);
        spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 5.8, player.z), '🪨 GHIDORAH QUAKE KNOCKBACK!', '#fbbf24');
      }
      if (el === 'wind' || isOmni) {
        createShockwaveRing(player.x, player.y + 0.8, player.z, 0x10b981, 9.0);
        createParticleBurst(player.x, player.y + 3.2, player.z, 0x34d399, 14, 1.3);
      }
      if (el === 'lightning' || isOmni) {
        // Fair internal stun guard so continuous hits don't lock the player permanently
        if (player.stunTimer <= 0 && Math.random() < (isOmni ? 0.45 : 0.65)) {
          applyStun(1.0);
        }
        createParticleBurst(player.x, player.y + 3.5, player.z, 0xfacc15, 14, 1.3);
      }
      if (el === 'darkness') {
        player.grievousTimer = Math.max(player.grievousTimer || 0, 5.5);
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0x9333ea, 8.5);
        createParticleBurst(player.x, player.y + 3.2, player.z, 0xf43f5e, 14, 1.3);
      }
      if (el === 'light') {
        applyPlayerSlow(1.8);
        createShockwaveRing(player.x, player.y + 0.5, player.z, 0xfef08a, 8.5);
        createParticleBurst(player.x, player.y + 3.5, player.z, 0xffffff, 14, 1.3);
      }
    }

    function updateGhidorahBoss(dt, timeSec) {
      const coopGh = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (!ghidorahBoss.active || gameState.gameOver || gameState.victory || (coopGh && coopGh.matchEnded) || (!coopGh && gameState.modalOpen)) return;

      // Tick Ghidorah Adaptive Carapace & Rapid-Hit Anti-Spam Window
      if (ghidorahBoss.rapidHitWindow > 0) {
        ghidorahBoss.rapidHitWindow = Math.max(0, ghidorahBoss.rapidHitWindow - dt);
        if (ghidorahBoss.rapidHitWindow <= 0) ghidorahBoss.rapidHitCount = 0;
      }
      if (ghidorahBoss.adaptiveArmorTimer > 0) {
        ghidorahBoss.adaptiveArmorTimer = Math.max(0, ghidorahBoss.adaptiveArmorTimer - dt);
        if (ghidorahBoss.adaptiveArmorTimer <= 0) updateBossHUD();
      }

      const BASIC_FIVE_ELEMENTS = ['fire', 'water', 'earth', 'wind', 'lightning'];
      const resolveGhidorahP2Element = (playerEl) => {
        if (!playerEl) {
          ghidorahBoss._lastMirrorSrc = null;
          ghidorahBoss._randomBasicEl = null;
          return null;
        }
        if (BASIC_FIVE_ELEMENTS.includes(playerEl)) {
          ghidorahBoss._lastMirrorSrc = playerEl;
          ghidorahBoss._randomBasicEl = null;
          return playerEl;
        }
        // Darkness or Light equipped -> Ghidorah can ONLY copy the 5 basic elements, so roll a random basic element!
        if (ghidorahBoss._lastMirrorSrc !== playerEl || !ghidorahBoss._randomBasicEl) {
          ghidorahBoss._lastMirrorSrc = playerEl;
          ghidorahBoss._randomBasicEl = BASIC_FIVE_ELEMENTS[Math.floor(Math.random() * BASIC_FIVE_ELEMENTS.length)];
        }
        return ghidorahBoss._randomBasicEl;
      };

      // Phase 2 (<65% HP): 22% Storm Aegis Shield + Live 5-Basic-Element Mirror + 3% Regen!
      if (ghidorahBoss.phase === 1 && ghidorahBoss.hp <= ghidorahBoss.maxHp * 0.65) {
        ghidorahBoss.phase = 2;
        ghidorahBoss.maxShield = Math.round(ghidorahBoss.maxHp * 0.22);
        ghidorahBoss.shield = ghidorahBoss.maxShield;
        const pOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
        const rawEl = pOrb ? pOrb.element : null;
        ghidorahBoss.activeElement = resolveGhidorahP2Element(rawEl);
        updateGhidorahVisualState(2, ghidorahBoss.activeElement);
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playGhidorahRoar();
        sound.playLightning();
        cameraState.shake = 1.45;
        createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.0, ghidorahBoss.z, 0xfacc15, 32);
        const isApexFallback = rawEl && !BASIC_FIVE_ELEMENTS.includes(rawEl);
        showToast(
          ghidorahBoss.activeElement
            ? (isApexFallback
              ? `🐲⚡ GHIDORAH PHASE 2: CANNOT COPY ${rawEl.toUpperCase()} — ROLLED RANDOM ${ghidorahBoss.activeElement.toUpperCase()} + 22% SHIELD!`
              : `🐲⚡ GHIDORAH PHASE 2: 22% STORM SHIELD + MIRRORED ${ghidorahBoss.activeElement.toUpperCase()} + 3% REGEN!`)
            : '🐲⚡ GHIDORAH PHASE 2: 22% STORM SHIELD + ELEMENTAL MIRROR + 3% REGEN!',
          'warn'
        );
        updateBossHUD();
      }

      // Phase 3 (<30% HP): 32% Omni-Storm Shield + ALL 5 ELEMENTS SIMULTANEOUSLY + 4% Regen!
      if (ghidorahBoss.phase < 3 && ghidorahBoss.hp <= ghidorahBoss.maxHp * 0.30) {
        ghidorahBoss.phase = 3;
        ghidorahBoss.maxShield = Math.round(ghidorahBoss.maxHp * 0.32);
        ghidorahBoss.shield = ghidorahBoss.maxShield;
        ghidorahBoss.activeElement = 'omni';
        updateGhidorahVisualState(3, 'omni');
        if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
        sound.playGhidorahRoar();
        sound.playLightning();
        cameraState.shake = 1.75;
        createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.0, ghidorahBoss.z, 0xf43f5e, 38);
        createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 8, ghidorahBoss.z, 0xfde047, 50, 2.6);
        showToast('🐲🌈 GHIDORAH PHASE 3: 32% OMNI SHIELD + ALL 5 ELEMENTS + 4% REGEN!!', 'warn');
        updateBossHUD();
      }

      // LIVE REAL-TIME PHASE 2 ELEMENTAL MIRROR CHECK (Only copies 5 basic elements; Darkness/Light rolls random basic!)
      if (ghidorahBoss.phase === 2) {
        const curOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
        const rawEl = curOrb ? curOrb.element : null;
        const desiredEl = resolveGhidorahP2Element(rawEl);
        if (ghidorahBoss.activeElement !== desiredEl) {
          ghidorahBoss.activeElement = desiredEl;
          updateGhidorahVisualState(2, desiredEl);
          sound.playGhidorahRoar();
          createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.2, ghidorahBoss.z, desiredEl ? 0x38bdf8 : 0xfacc15, 22);
          const isApexSub = rawEl && !BASIC_FIVE_ELEMENTS.includes(rawEl);
          showToast(
            desiredEl
              ? (isApexSub
                ? `🐲🔮 GHIDORAH CANNOT COPY ${rawEl.toUpperCase()} — SHIFTED TO RANDOM ${desiredEl.toUpperCase()}!!`
                : `🐲🔮 KING GHIDORAH INSTANTLY MIRRORED YOUR ${desiredEl.toUpperCase()} ELEMENT!!`)
              : '🐲⚪ KING GHIDORAH SHIFTED TO NON-ELEMENTAL FORM!',
            'warn'
          );
          updateBossHUD();
        }
      }

      // Player DoTs ticking on Ghidorah
      if (ghidorahBoss.dragonColCd > 0) ghidorahBoss.dragonColCd = Math.max(0, ghidorahBoss.dragonColCd - dt);
      if (ghidorahBoss.beamHitCooldown > 0) ghidorahBoss.beamHitCooldown -= dt;
      if (ghidorahBoss.poisonTimer > 0) {
        ghidorahBoss.poisonTimer = Math.max(0, ghidorahBoss.poisonTimer - dt);
        ghidorahBoss.poisonAccum += dt;
        if (ghidorahBoss.poisonAccum >= 1.0) {
          ghidorahBoss.poisonAccum -= 1.0;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('ghidorah', Math.max(15, ghidorahBoss.poisonDps || 30), { isDot: true, label: '☠️', color: '#a3e635', fxColor: 0x84cc16 });
          if (!ghidorahBoss.active || gameState.victory) return;
        }
      }
      if (ghidorahBoss.burnTimer > 0) {
        ghidorahBoss.burnTimer = Math.max(0, ghidorahBoss.burnTimer - dt);
        ghidorahBoss.burnAccum += dt;
        const bStep = ghidorahBoss.burnInterval || 1.0;
        if (ghidorahBoss.burnAccum >= bStep) {
          ghidorahBoss.burnAccum -= bStep;
          recordClassProgress('dot_ticks', 1);
          applyDamageToFinalBoss('ghidorah', Math.max(15, ghidorahBoss.burnDps || 30), { isDot: true, label: '🔥', color: '#fb923c', fxColor: 0xf97316 });
          if (!ghidorahBoss.active || gameState.victory) return;
        }
      }

      // Ghidorah Interactive Mechanic: Storm Conduit Runes (4.5s Sky-Storm Countdown + 3 Grounding Runes!)
      if (!bossMechanics.stormConduit) {
        ghidorahBoss.stormConduitCooldown -= dt;
        if (ghidorahBoss.stormConduitCooldown <= 0) {
          ghidorahBoss.stormConduitCooldown = ghidorahBoss.phase === 3 ? 15.0 : 17.5;
          spawnGhidorahStormConduit();
        }
      }

      // Ghidorah Regen Skill: 2%/3%/4% (+1% in Extreme Mode!) periodic burst regen (-35% if Poisoned!)
      const isExtGh = typeof isExtremeMode === 'function' && isExtremeMode();
      ghidorahBoss.regenCooldown -= dt;
      if (ghidorahBoss.regenCooldown <= 0 && ghidorahBoss.hp < ghidorahBoss.maxHp) {
        ghidorahBoss.regenCooldown = (ghidorahBoss.phase === 3 ? 9.0 : (ghidorahBoss.phase === 2 ? 10.0 : 11.5)) * (isExtGh ? 0.78 : 1.0) * 1.15;
        const pct = (ghidorahBoss.phase === 3 ? 0.040 : (ghidorahBoss.phase === 2 ? 0.030 : 0.020)) + (isExtGh ? 0.010 : 0);
        const bAntiGh = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : null;
        const poisonCutGh = Math.min(0.75, Math.max(0.35, (bAntiGh && bAntiGh.alchemistAntiHealPct) || 0.35));
        const heal = Math.round(ghidorahBoss.maxHp * pct * (ghidorahBoss.poisonTimer > 0 ? (1 - poisonCutGh) : 1.0));
        ghidorahBoss.hp = Math.min(ghidorahBoss.maxHp, ghidorahBoss.hp + heal);
        sound.playWitchHeal();
        createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.0, ghidorahBoss.z, 0x4ade80, 20);
        createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 8, ghidorahBoss.z, 0x86efac, 26, 1.8);
        spawnFloatingPopup(new THREE.Vector3(ghidorahBoss.x, ghidorahBoss.y + 15.5, ghidorahBoss.z), `🐲💚 REGEN +${heal.toLocaleString()} HP (+${Math.round(pct * 100)}%)!`, '#4ade80');
        updateBossHUD();
      }

      const targetPGh = (coopGh && typeof coopGh.getNearestLivingPlayer === 'function')
        ? coopGh.getNearestLivingPlayer(ghidorahBoss.x, ghidorahBoss.z)
        : player;
      const dx = targetPGh.x - ghidorahBoss.x;
      const dz = targetPGh.z - ghidorahBoss.z;
      const dist = Math.hypot(dx, dz) || 1;
      const targetYaw = Math.atan2(dx, dz);
      const ldxGh = player.x - ghidorahBoss.x;
      const ldzGh = player.z - ghidorahBoss.z;
      const ldistGh = Math.hypot(ldxGh, ldzGh) || 1;
      const cdScale = (ghidorahBoss.phase === 3 ? 0.46 : (ghidorahBoss.phase === 2 ? 0.62 : 0.78)) * (isExtGh ? 0.78 : 1.0) * 1.15;

      ghidorahBoss.attackCooldown -= dt;

      if (ghidorahBoss.state === 'hover') {
        let diff = targetYaw - ghidorahBoss.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ghidorahBoss.yaw += diff * Math.min(1, dt * (ghidorahBoss.phase === 3 ? 6.5 : 4.5));

        const hoverSpd = ghidorahBoss.phase === 3 ? 25.5 : (ghidorahBoss.phase === 2 ? 21.5 : 18.0);
        if (dist > 19) {
          ghidorahBoss.x += Math.sin(ghidorahBoss.yaw) * hoverSpd * dt;
          ghidorahBoss.z += Math.cos(ghidorahBoss.yaw) * hoverSpd * dt;
        } else if (dist < 11) {
          ghidorahBoss.x -= Math.sin(ghidorahBoss.yaw) * (hoverSpd * 0.55) * dt;
          ghidorahBoss.z -= Math.cos(ghidorahBoss.yaw) * (hoverSpd * 0.55) * dt;
        }
        ghidorahBoss.flyAltitude = THREE.MathUtils.lerp(ghidorahBoss.flyAltitude, 2.6 + Math.sin(timeSec * 3.5) * 0.8, Math.min(1, dt * 4));

        if (ghidorahBoss.attackCooldown <= 0) {
          const r = Math.random();
          const wantPursuit = (dist > 22 && r < 0.44) || (r < 0.28);
          if (wantPursuit) {
            // NEW SKILL: HYPER-STORM PURSUIT DIVE (Blazing Pursuit + Tracking Bolts + 22m Wing-Gale Slam!)
            ghidorahBoss.state = 'storm_pursuit';
            ghidorahBoss.stateTimer = ghidorahBoss.phase === 3 ? 3.5 : 3.0;
            ghidorahBoss.pursuitBoltAccum = 0.25;
            sound.playGhidorahRoar();
            sound.playLightning();
            createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 1.0, ghidorahBoss.z, 0xfacc15, 22);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🐲🌪️', 'GHIDORAH: HYPER-STORM PURSUIT!!', 'Ghidorah surges after you at extreme speed — dash sideways & dodge the Wing-Gale Slam!', 'text-yellow-300', 2.5);
            }
          } else if (r < 0.56) {
            // Triple Gravity Laser Sweep!
            ghidorahBoss.state = 'laser_charge';
            ghidorahBoss.stateTimer = ghidorahBoss.phase === 3 ? 0.42 : 0.58;
            ghidorahBoss.beamYaw = targetYaw - 0.68;
            sound.playGhidorahRoar();
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🐲⚡', 'GHIDORAH: TRIPLE GRAVITY LASERS!', 'Fly behind King Ghidorah to evade the sweeping golden beams!', 'text-amber-300', 2.4);
            }
          } else if (r < 0.80) {
            // Continuous Rapid Projectile Barrage from all 3 heads!
            ghidorahBoss.state = 'barrage';
            ghidorahBoss.barrageLeft = ghidorahBoss.phase === 3 ? 16 : (ghidorahBoss.phase === 2 ? 13 : 10);
            ghidorahBoss.barrageTimer = 0;
            sound.playGhidorahRoar();
          } else {
            // Relentless High-Speed Flying Collision Chase!
            ghidorahBoss.state = 'fly_chase';
            ghidorahBoss.stateTimer = ghidorahBoss.phase === 3 ? 3.8 : 3.2;
            sound.playGhidorahRoar();
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🐲⚡', 'GHIDORAH: STORM FLIGHT CHASE!', 'Ghidorah is hunting you down — keep banking sharply!', 'text-amber-300', 2.2);
            }
          }
        }
      } else if (ghidorahBoss.state === 'laser_charge') {
        ghidorahBoss.stateTimer -= dt;
        ghidorahBoss.yaw = targetYaw;
        createParticleBurst(ghidorahBoss.x + Math.sin(ghidorahBoss.yaw) * 5, ghidorahBoss.y + 15, ghidorahBoss.z + Math.cos(ghidorahBoss.yaw) * 5, 0xfacc15, 4, 1.3);
        if (ghidorahBoss.stateTimer <= 0) {
          ghidorahBoss.state = 'laser_fire';
          ghidorahBoss.stateTimer = ghidorahBoss.phase === 3 ? 1.75 : 1.50;
          ghidorahBoss.beamYaw = targetYaw - 0.72;
          ghidorahBoss.beams.forEach((b) => { b.visible = true; });
          sound.playGhidorahLaser();
        }
      } else if (ghidorahBoss.state === 'laser_fire') {
        ghidorahBoss.stateTimer -= dt;
        ghidorahBoss.beamYaw += (ghidorahBoss.phase === 3 ? 1.35 : 1.05) * dt;
        ghidorahBoss.yaw = ghidorahBoss.beamYaw;

        const bx = Math.sin(ghidorahBoss.yaw);
        const bz = Math.cos(ghidorahBoss.yaw);
        const proj = ldxGh * bx + ldzGh * bz;
        if (proj > 2 && proj < 74) {
          const perp = Math.abs(ldxGh * bz - ldzGh * bx);
          if (perp < 6.4 && ghidorahBoss.beamHitCooldown <= 0) {
            ghidorahBoss.beamHitCooldown = ghidorahBoss.phase === 3 ? 0.36 : 0.48;
            applyGhidorahAttackEffects(
              ghidorahBoss.phase === 3 ? 42 : (ghidorahBoss.phase === 2 ? 32 : 24),
              bx, bz,
              "Vaporized by King Ghidorah's Triple Gravity Lasers!"
            );
          }
        }

        if (ghidorahBoss.stateTimer <= 0) {
          ghidorahBoss.beams.forEach((b) => { b.visible = false; });
          ghidorahBoss.state = 'hover';
          ghidorahBoss.attackCooldown = 1.65 * cdScale;
        }
      } else if (ghidorahBoss.state === 'barrage') {
        ghidorahBoss.yaw = targetYaw;
        ghidorahBoss.barrageTimer -= dt;
        // Strafe slowly while continuously launching projectiles from all 3 heads!
        const strafeAng = targetYaw + Math.PI / 2;
        ghidorahBoss.x += Math.sin(strafeAng) * 8.0 * dt;
        ghidorahBoss.z += Math.cos(strafeAng) * 8.0 * dt;

        if (ghidorahBoss.barrageTimer <= 0 && ghidorahBoss.barrageLeft > 0) {
          ghidorahBoss.barrageTimer = ghidorahBoss.phase === 3 ? 0.16 : 0.21;
          ghidorahBoss.barrageLeft -= 1;
          const headIdx = ghidorahBoss.barrageLeft % 3;
          const spread = (headIdx - 1) * 0.16 + (Math.random() - 0.5) * 0.08;
          const ang = targetYaw + spread;
          const ox = ghidorahBoss.x + Math.sin(ang) * 4.5 + (headIdx - 1) * 2.2;
          const oz = ghidorahBoss.z + Math.cos(ang) * 4.5;
          const pSpd = ghidorahBoss.phase === 3 ? 42.0 : (ghidorahBoss.phase === 2 ? 36.0 : 31.0);
          spawnEnemyProjectile('ghidorah_orb', ox, ghidorahBoss.y + 13.5, oz, Math.sin(ang), Math.cos(ang), pSpd, { elementId: ghidorahBoss.activeElement });
          sound.playSpit();
        }
        if (ghidorahBoss.barrageLeft <= 0) {
          ghidorahBoss.state = 'hover';
          ghidorahBoss.attackCooldown = 1.60 * cdScale;
        }
      } else if (ghidorahBoss.state === 'fly_chase') {
        ghidorahBoss.stateTimer -= dt;
        let diff = targetYaw - ghidorahBoss.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ghidorahBoss.yaw += diff * Math.min(1, dt * 9.5);

        const chaseSpd = ghidorahBoss.phase === 3 ? 44.0 : (ghidorahBoss.phase === 2 ? 38.5 : 33.5);
        ghidorahBoss.x += Math.sin(ghidorahBoss.yaw) * chaseSpd * dt;
        ghidorahBoss.z += Math.cos(ghidorahBoss.yaw) * chaseSpd * dt;
        ghidorahBoss.flyAltitude = THREE.MathUtils.lerp(ghidorahBoss.flyAltitude, 4.4, Math.min(1, dt * 6));
        if (Math.random() < 0.75) {
          createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 4, ghidorahBoss.z, ghidorahBoss.phase === 3 ? 0xf43f5e : 0xfacc15, 2, 1.4);
        }
        if (ghidorahBoss.stateTimer <= 0) {
          ghidorahBoss.state = 'hover';
          ghidorahBoss.attackCooldown = 1.40 * cdScale;
        }
      } else if (ghidorahBoss.state === 'storm_pursuit') {
        ghidorahBoss.stateTimer -= dt;
        ghidorahBoss.pursuitBoltAccum = (ghidorahBoss.pursuitBoltAccum || 0) - dt;
        let diff = targetYaw - ghidorahBoss.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ghidorahBoss.yaw += diff * Math.min(1, dt * 11.0);

        // Blazing Hyper-Storm Pursuit speed that genuinely catches fast Dragons!
        const pursuitSpd = ghidorahBoss.phase === 3 ? 54.0 : (ghidorahBoss.phase === 2 ? 48.0 : 42.0);
        ghidorahBoss.x += Math.sin(ghidorahBoss.yaw) * pursuitSpd * dt;
        ghidorahBoss.z += Math.cos(ghidorahBoss.yaw) * pursuitSpd * dt;
        ghidorahBoss.flyAltitude = THREE.MathUtils.lerp(ghidorahBoss.flyAltitude, 3.2, Math.min(1, dt * 7));

        if (Math.random() < 0.90) {
          createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 4.5, ghidorahBoss.z, ghidorahBoss.phase === 3 ? 0xf43f5e : 0xfde047, 3, 1.7);
        }
        // Fire tracking twin storm orbs while pursuing!
        if (ghidorahBoss.pursuitBoltAccum <= 0) {
          ghidorahBoss.pursuitBoltAccum = ghidorahBoss.phase === 3 ? 0.38 : 0.50;
          for (const off of [-0.14, 0.14]) {
            const ang = targetYaw + off;
            spawnEnemyProjectile('ghidorah_orb', ghidorahBoss.x + Math.sin(ang) * 4.2, ghidorahBoss.y + 11.5, ghidorahBoss.z + Math.cos(ang) * 4.2, Math.sin(ang), Math.cos(ang), 44.0, { elementId: ghidorahBoss.activeElement });
          }
          sound.playSpit();
        }
        // Finish Pursuit with a massive 22m Wing-Gale Thunder Slam!
        if (ghidorahBoss.stateTimer <= 0 || dist < 9.0) {
          const slamR = 22.0;
          const slamDmg = ghidorahBoss.phase === 3 ? 66 : (ghidorahBoss.phase === 2 ? 54 : 42);
          sound.playLightning();
          sound.playGhidorahRoar();
          cameraState.shake = Math.max(cameraState.shake, 1.35);
          createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 0.8, ghidorahBoss.z, 0xfacc15, slamR);
          createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 5, ghidorahBoss.z, 0xfde047, 32, 2.3);
          if (coopGh && coopGh.isHost) {
            coopGh.broadcast({
              type: 'coop_aoe_fx',
              kind: 'boss_blast',
              x: Number(ghidorahBoss.x.toFixed(2)),
              z: Number(ghidorahBoss.z.toFixed(2)),
              radius: slamR,
              dmgDragon: slamDmg,
              colorHex: 0xfacc15,
              reason: "Blasted by King Ghidorah's Wing-Gale Pursuit Slam!"
            });
          }
          if (ldistGh < slamR) {
            applyGhidorahAttackEffects(slamDmg, ldxGh / ldistGh, ldzGh / ldistGh, "Blasted by King Ghidorah's Wing-Gale Pursuit Slam!");
          }
          ghidorahBoss.state = 'hover';
          ghidorahBoss.attackCooldown = 1.45 * cdScale;
        }
      }

      ghidorahBoss.x = THREE.MathUtils.clamp(ghidorahBoss.x, -(WORLD_HALF - 7), WORLD_HALF - 7);
      ghidorahBoss.z = THREE.MathUtils.clamp(ghidorahBoss.z, -(WORLD_HALF - 7), WORLD_HALF - 7);
      ghidorahBoss.y = getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + ghidorahBoss.flyAltitude;
      ghidorahBoss.group.position.set(ghidorahBoss.x, ghidorahBoss.y, ghidorahBoss.z);
      ghidorahBoss.group.rotation.y = ghidorahBoss.yaw;

      // Animate Ghidorah's Storm Wings, 3 Sinuous Necks, Twin Tails & Elemental Aura Rig!
      const flapSpd = (ghidorahBoss.state === 'fly_chase' || ghidorahBoss.state === 'storm_pursuit') ? 16.5 : (ghidorahBoss.phase === 3 ? 11.5 : 8.5);
      ghidorahBoss.wings.forEach((w) => {
        const fl = Math.sin(timeSec * flapSpd);
        w.pivot.rotation.z = w.side * (0.22 + fl * 0.52);
        if (w.outerPivot) w.outerPivot.rotation.z = w.side * (-0.15 + Math.sin(timeSec * flapSpd - 0.75) * 0.32);
      });
      ghidorahBoss.necks.forEach((nk) => {
        nk.pivot.rotation.y = nk.baseYaw + Math.sin(timeSec * 4.8 + nk.idx * 2.1) * 0.16;
        nk.pivot.rotation.x = Math.sin(timeSec * 3.9 + nk.idx * 1.4) * 0.08;
      });
      ghidorahBoss.tails.forEach((tl) => {
        tl.group.rotation.y = Math.sin(timeSec * 5.2 + tl.side) * 0.35;
      });
      if (ghidorahBoss.elementRig && ghidorahBoss.elementRig.visible) {
        ghidorahBoss.elementRig.rotation.y = timeSec * (ghidorahBoss.phase === 3 ? 3.8 : 2.2);
        const omniOrbs = ghidorahBoss.elementRig.getObjectByName('ghidOmniOrbs');
        if (omniOrbs && omniOrbs.visible) omniOrbs.rotation.y = -timeSec * 4.5;
      }

      const gScale = ghidorahBoss.phase === 3 ? 1.12 : (ghidorahBoss.phase === 2 ? 1.06 : 1.0);
      if (ghidorahBoss.hitFlash > 0) {
        ghidorahBoss.hitFlash -= dt;
        ghidorahBoss.group.scale.setScalar(gScale * 1.04);
      } else {
        ghidorahBoss.group.scale.setScalar(gScale);
      }

      // Collision check: Dragon slam vs Ghidorah AND Ghidorah Flying Chase collision damage!
      if (ldistGh < 8.4) {
        const nx = ldxGh / ldistGh;
        const nz = ldzGh / ldistGh;
        if (gameState.isDragon && ghidorahBoss.dragonColCd <= 0) {
          ghidorahBoss.dragonColCd = 0.75;
          const colDmg = getDragonCollisionDamage();
          if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
          applyDamageToFinalBoss('ghidorah', colDmg, { label: '🐉 SLAM', color: '#fde047', fxColor: 0xfacc15, fromPlayer: true });
          triggerCollisionShockwave(ghidorahBoss.x, ghidorahBoss.z, colDmg, null, 'ghidorah');
        }
        const colHurt = ghidorahBoss.state === 'fly_chase'
          ? (ghidorahBoss.phase === 3 ? 46 : (ghidorahBoss.phase === 2 ? 36 : 28))
          : (ghidorahBoss.phase === 3 ? 32 : 22);
        applyGhidorahAttackEffects(colHurt, nx, nz, 'Crushed by King Ghidorah in Mid-Air Collision!');
      }
    }

    /* =========================================================================
       13D. INTERACTIVE 3-BOSS ARENA MECHANICS (HEX TOTEMS, SANCTUARY DOME, STORM RUNES)
       ========================================================================= */
    function createTotemLabelSprite(hp, maxHp) {
      const canvas = document.createElement('canvas');
      canvas.width = 220;
      canvas.height = 60;
      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(4.6, 1.25, 1);
      sprite.userData = { canvas, tex };
      updateTotemLabel(sprite, hp, maxHp);
      return sprite;
    }

    function updateTotemLabel(sprite, hp, maxHp) {
      if (!sprite || !sprite.userData) return;
      const { canvas, tex } = sprite.userData;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(88, 28, 135, 0.94)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(6, 4, 208, 52, 12); ctx.fill(); }
      else ctx.fillRect(6, 4, 208, 52);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.font = 'bold 17px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`🔮 HEX TOTEM • ${Math.ceil(Math.max(0, hp))}`, 110, 23);
      const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(18, 34, 184, 12);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(18, 34, 184 * ratio, 12);
      tex.needsUpdate = true;
    }

    function clearWitchHexTotems() {
      for (const tm of bossMechanics.hexTotems) {
        if (tm.mesh) removeAndDispose(tm.mesh);
        if (tm.beams) tm.beams.forEach((b) => removeAndDispose(b));
      }
      bossMechanics.hexTotems.length = 0;
      updateBossHUD();
      updateBossObjectiveUI();
    }

    function createHexTotemEntity(id, tx, tz, hp, maxHp) {
      const ty = getTerrainHeight(tx, tz);
      const g = new THREE.Group();
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.55, 1.4, 7),
        new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.55, metalness: 0.4 })
      );
      ped.position.y = 0.7;
      g.add(ped);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.45, 0),
        new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xd946ef, emissiveIntensity: 0.95, roughness: 0.15 })
      );
      crystal.scale.set(0.85, 1.65, 0.85);
      crystal.position.y = 3.4;
      crystal.name = 'totemCrystal';
      g.add(crystal);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.14, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.6;
      ring.name = 'totemRing';
      g.add(ring);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.65, 18, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      beacon.position.y = 9.0;
      g.add(beacon);

      const label = createTotemLabelSprite(hp, maxHp);
      label.position.set(0, 6.4, 0);
      g.add(label);

      g.position.set(tx, ty, tz);
      scene.add(g);
      createShockwaveRing(tx, ty + 0.5, tz, 0xe879f9, 8.5);

      return { id, mesh: g, label, beams: [], x: tx, y: ty, z: tz, hp, maxHp, hitFlash: 0 };
    }

    function spawnWitchHexTotems() {
      if (!witchBoss.active || !scene) return;
      clearWitchHexTotems();
      const isExtTot = typeof isExtremeMode === 'function' && isExtremeMode();
      const count = (witchBoss.phase >= 3 ? 3 : 2) + (isExtTot ? 1 : 0);
      const coopMultT = (typeof getActiveCoopPlayerCount === 'function' && getActiveCoopPlayerCount() >= 2) ? 1.45 : 1.0;
      const totemHp = Math.round((820 + Math.max(0, gameState.level - 1) * 55) * coopMultT);
      const stamp = Date.now().toString(36);
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 2 + Math.random() * Math.PI;
        const distR = 18 + Math.random() * 8;
        const tx = THREE.MathUtils.clamp(witchBoss.x + Math.cos(ang) * distR, -(WORLD_HALF - 10), WORLD_HALF - 10);
        const tz = THREE.MathUtils.clamp(witchBoss.z + Math.sin(ang) * distR, -(WORLD_HALF - 10), WORLD_HALF - 10);
        bossMechanics.hexTotems.push(createHexTotemEntity(`ht-${stamp}-${k}`, tx, tz, totemHp, totemHp));
      }

      if (typeof sound.playHexTotemSpawn === 'function') sound.playHexTotemSpawn();
      sound.playWitchCast();
      updateBossHUD();
      updateBossObjectiveUI();
      if (typeof showBelowBossNotice === 'function') {
        showBelowBossNotice('🔮', `Witch summoned ${count} Blood Hex Totems (75% Shield) — Break ◆ Crystals!`, 'fuchsia', 3.4);
      } else {
        showToast(`🔮 WITCH SUMMONED ${count} BLOOD HEX TOTEMS! Break ◆ Crystals!`, 'warn');
      }
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.isHost && typeof window.CoopMultiplayer.broadcastWorldSnapshot === 'function') {
        window.CoopMultiplayer.broadcastWorldSnapshot();
      }
    }

    function damageHexTotem(totem, idx, rawDmg, opts = {}) {
      if (!totem || totem.hp <= 0) return;
      const coopT = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;

      // Co-op Client: send authoritative totem damage to Host!
      if (!opts._fromNetwork && coopT && !coopT.isHost) {
        totem.hitFlash = 0.12;
        sound.playHitEnemy();
        createParticleBurst(totem.x, totem.y + 3.4, totem.z, 0xf0abfc, 8, 1.1);
        spawnFloatingPopup(new THREE.Vector3(totem.x, totem.y + 5.2, totem.z), `🔮 -${Math.round(rawDmg)}`, '#f0abfc');
        if (totem.id) {
          coopT.sendToHost({ type: 'coop_dmg_totem', totemId: totem.id, dmg: Math.max(10, Math.round(rawDmg)) });
        }
        return;
      }

      totem.hp -= Math.max(10, rawDmg);
      totem.hitFlash = 0.12;
      sound.playHitEnemy();
      createParticleBurst(totem.x, totem.y + 3.4, totem.z, 0xf0abfc, 8, 1.1);
      spawnFloatingPopup(new THREE.Vector3(totem.x, totem.y + 5.2, totem.z), `🔮 -${Math.round(rawDmg)}`, '#f0abfc');

      if (totem.hp <= 0) {
        if (typeof sound.playHexTotemBreak === 'function') sound.playHexTotemBreak();
        sound.playLightning();
        createShockwaveRing(totem.x, totem.y + 0.5, totem.z, 0xfde047, 13);
        createParticleBurst(totem.x, totem.y + 3.4, totem.z, 0xe879f9, 18, 1.7);
        spawnCoin(true, { x: totem.x, z: totem.z }); // Reward: Healing Big Coin!

        if (totem.mesh) removeAndDispose(totem.mesh);
        if (totem.beams) totem.beams.forEach((b) => removeAndDispose(b));
        const liveIdx = bossMechanics.hexTotems.indexOf(totem);
        if (liveIdx >= 0) bossMechanics.hexTotems.splice(liveIdx, 1);

        if (bossMechanics.hexTotems.length === 0) {
          bossMechanics.hexExposedTimer = 5.0;
          player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 4.0);
          if (witchBoss.active) {
            witchBoss.stunnedTimer = 2.5;
            spawnFloatingPopup(new THREE.Vector3(witchBoss.x, witchBoss.y + 9.8, witchBoss.z), '💫 HEX BROKEN! STUNNED 2.5s!', '#fde047');
          }
          sound.playAscension();
          showToast('💥 ALL HEX TOTEMS SHATTERED! WITCH STUNNED 2.5s & BOSSES TAKE +35% DMG (5s)!', 'success', true);
          if (coopT && coopT.isHost) {
            coopT.broadcast({ type: 'coop_hex_broken' });
          }
        } else {
          showToast(`💥 Hex Totem Shattered! (${bossMechanics.hexTotems.length} remaining)`, 'info');
        }
        updateBossHUD();
        updateBossObjectiveUI();
      } else {
        updateTotemLabel(totem.label, totem.hp, totem.maxHp);
      }
      if (coopT && coopT.isHost && typeof coopT.broadcastWorldSnapshot === 'function') {
        coopT.broadcastWorldSnapshot();
      }
    }

    function clearSanctuaryDome() {
      if (bossMechanics.sanctuaryDome) {
        if (bossMechanics.sanctuaryDome.mesh) removeAndDispose(bossMechanics.sanctuaryDome.mesh);
        bossMechanics.sanctuaryDome = null;
      }
      updateBossObjectiveUI();
    }

    function spawnSanctuaryDome(forcedCfg = null) {
      if ((!boss.active && !(forcedCfg && forcedCfg.x !== undefined)) || !scene) return;
      clearSanctuaryDome();
      let sx, sz, rad = 8.5;
      if (forcedCfg && typeof forcedCfg.x === 'number' && typeof forcedCfg.z === 'number') {
        sx = forcedCfg.x;
        sz = forcedCfg.z;
        rad = Number(forcedCfg.radius) || 8.5;
      } else {
        const ax = (forcedCfg && typeof forcedCfg.anchorX === 'number') ? forcedCfg.anchorX : player.x;
        const az = (forcedCfg && typeof forcedCfg.anchorZ === 'number') ? forcedCfg.anchorZ : player.z;
        const ang = Math.atan2(ax - boss.x, az - boss.z) + (Math.random() < 0.5 ? 0.85 : -0.85);
        sx = THREE.MathUtils.clamp(boss.x + Math.sin(ang) * 24, -(WORLD_HALF - 12), WORLD_HALF - 12);
        sz = THREE.MathUtils.clamp(boss.z + Math.cos(ang) * 24, -(WORLD_HALF - 12), WORLD_HALF - 12);
      }
      const sy = getTerrainHeight(sx, sz);

      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.65, rad, 32),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.32;
      g.add(ring);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(rad - 0.5, 32),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.26;
      g.add(floor);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.34, wireframe: true })
      );
      dome.name = 'sanctuaryWire';
      g.add(dome);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 1.15, 22, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
      );
      pillar.position.y = 11.0;
      g.add(pillar);

      g.position.set(sx, sy, sz);
      scene.add(g);

      bossMechanics.sanctuaryDome = { mesh: g, x: sx, y: sy, z: sz, radius: rad };
      createShockwaveRing(sx, sy + 0.5, sz, 0xfde047, 12);
      updateBossObjectiveUI();
    }

    function clearStormConduit() {
      if (bossMechanics.stormConduit) {
        if (bossMechanics.stormConduit.runes) {
          bossMechanics.stormConduit.runes.forEach((r) => { if (r.mesh) removeAndDispose(r.mesh); });
        }
        bossMechanics.stormConduit = null;
      }
      updateBossObjectiveUI();
    }

    function createStormRuneMesh(rx, ry, rz) {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(3.8, 4.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.35;
      g.add(outer);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      core.position.y = 2.6;
      core.name = 'runeCore';
      g.add(core);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.85, 16, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      beam.position.y = 8.0;
      g.add(beam);

      g.position.set(rx, ry, rz);
      scene.add(g);
      createShockwaveRing(rx, ry + 0.5, rz, 0xfacc15, 7);
      return g;
    }

    function spawnGhidorahStormConduit(forcedData = null) {
      if ((!ghidorahBoss.active && !forcedData) || !scene) return;
      clearStormConduit();
      const runes = [];
      if (forcedData && Array.isArray(forcedData.runes)) {
        forcedData.runes.forEach((rd, idx) => {
          const rx = Number(rd.x) || 0;
          const rz = Number(rd.z) || 0;
          const ry = getTerrainHeight(rx, rz);
          const active = Boolean(rd.active);
          const mesh = active ? createStormRuneMesh(rx, ry, rz) : null;
          runes.push({ idx, mesh, x: rx, y: ry, z: rz, active, _sentTouch: false });
        });
        bossMechanics.stormConduit = {
          timer: Number(forcedData.timer) || 5.0,
          maxTimer: Number(forcedData.maxTimer) || 5.0,
          runes,
          cleared: Number(forcedData.cleared) || 0
        };
      } else {
        const coopSc = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const anchor = (coopSc && typeof coopSc.getNearestLivingPlayer === 'function')
          ? coopSc.getNearestLivingPlayer(ghidorahBoss.x, ghidorahBoss.z)
          : player;
        const baseAng = Math.atan2(ghidorahBoss.x - anchor.x, ghidorahBoss.z - anchor.z);
        const offsets = [-0.85, 0.0, 0.85];
        for (let i = 0; i < 3; i++) {
          const ang = baseAng + offsets[i] + (Math.random() - 0.5) * 0.25;
          const r = 15 + i * 3.5;
          const rx = THREE.MathUtils.clamp(anchor.x + Math.sin(ang) * r, -(WORLD_HALF - 10), WORLD_HALF - 10);
          const rz = THREE.MathUtils.clamp(anchor.z + Math.cos(ang) * r, -(WORLD_HALF - 10), WORLD_HALF - 10);
          const ry = getTerrainHeight(rx, rz);
          const mesh = createStormRuneMesh(rx, ry, rz);
          runes.push({ idx: i, mesh, x: rx, y: ry, z: rz, active: true, _sentTouch: false });
        }
        const isExtSc = typeof isExtremeMode === 'function' && isExtremeMode();
        const durSc = Math.max(3.6, (coopSc ? 6.0 : 4.5) - (isExtSc ? 0.7 : 0));
        bossMechanics.stormConduit = {
          timer: durSc,
          maxTimer: durSc,
          runes,
          cleared: 0
        };
        if (coopSc && coopSc.isHost && typeof coopSc.broadcastWorldSnapshot === 'function') {
          coopSc.broadcastWorldSnapshot();
        }
      }
      sound.playLightning();
      updateBossObjectiveUI();
      if (typeof showBossCenterWarning === 'function') {
        showBossCenterWarning('⚡', `GHIDORAH: SKY-STORM LOCK (${bossMechanics.stormConduit.maxTimer.toFixed(1)}s)!`, 'Fly through ALL 3 Golden Runes (🔵 on Radar) to blast Ghidorah for -8% HP!', 'text-yellow-300', 3.8);
      }
      showToast(`⚡ GHIDORAH SKY-STORM LOCK (${bossMechanics.stormConduit.maxTimer.toFixed(1)}s)! TOUCH ALL 3 GOLDEN RUNES (🔵 ON RADAR) TO REDIRECT IT INTO GHIDORAH!`, 'warn', true);
    }

    function groundStormConduitRune(runeIdx, byX = player.x, byZ = player.z) {
      const sc = bossMechanics.stormConduit;
      if (!sc || !sc.runes || !sc.runes[runeIdx] || !sc.runes[runeIdx].active) return;
      const r = sc.runes[runeIdx];
      r.active = false;
      sc.cleared += 1;
      if (r.mesh) { removeAndDispose(r.mesh); r.mesh = null; }
      if (typeof sound.playRuneChime === 'function') sound.playRuneChime(sc.cleared);
      else sound.playPowerup();
      createShockwaveRing(r.x, r.y + 0.5, r.z, 0x38bdf8, 8.5);
      createParticleBurst(r.x, r.y + 2.5, r.z, 0xfde047, 12, 1.3);
      spawnFloatingPopup(new THREE.Vector3(r.x, r.y + 4.2, r.z), `⚡ RUNE ${sc.cleared}/3 GROUNDED!`, '#fde047');

      const coopSc = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;

      if (sc.cleared >= 3) {
        clearStormConduit();
        player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 4.5);
        if (ghidorahBoss.active) {
          const backlash = Math.round(ghidorahBoss.maxHp * 0.08);
          ghidorahBoss.regenCooldown = Math.max(ghidorahBoss.regenCooldown, 11.0);
          spawnChainLightningArc(byX, getTerrainHeight(byX, byZ) + 4.5, byZ, ghidorahBoss.x, ghidorahBoss.y + 8.5, ghidorahBoss.z, 0xfde047);
          spawnChainLightningArc(ghidorahBoss.x, ghidorahBoss.y + 30, ghidorahBoss.z, ghidorahBoss.x, ghidorahBoss.y + 8.5, ghidorahBoss.z, 0x38bdf8);
          if (typeof sound.playStormRedirect === 'function') sound.playStormRedirect();
          sound.playLightning();
          cameraState.shake = 1.2;
          applyDamageToFinalBoss('ghidorah', backlash, { isUltimate: true, ignoreHexShield: true, label: '⚡ STORM REDIRECT', color: '#fde047', fxColor: 0x38bdf8 });
          for (let c = 0; c < 2; c++) {
            const ca = (c / 2) * Math.PI * 2 + Math.random();
            spawnCoin(true, {
              x: THREE.MathUtils.clamp(byX + Math.cos(ca) * 9, -(WORLD_HALF - 6), WORLD_HALF - 6),
              z: THREE.MathUtils.clamp(byZ + Math.sin(ca) * 9, -(WORLD_HALF - 6), WORLD_HALF - 6)
            });
          }
          showToast('⚡ STORM REDIRECTED INTO GHIDORAH (-8% HP + REGEN RESET + 2 BIG COINS)!', 'success', true);
        }
        if (coopSc && coopSc.isHost) {
          coopSc.broadcast({ type: 'coop_storm_result', success: true });
          if (typeof coopSc.broadcastWorldSnapshot === 'function') coopSc.broadcastWorldSnapshot();
        }
      } else if (coopSc && coopSc.isHost && typeof coopSc.broadcastWorldSnapshot === 'function') {
        coopSc.broadcastWorldSnapshot();
      }
      updateBossObjectiveUI();
    }

    let _lastBossObjKey = 'hidden';
    function updateBossObjectiveUI() {
      const bar = document.getElementById('boss-objective-banner');
      if (!bar) return;

      let nextKey = 'hidden';
      let nextCls = '';
      let nextHtml = '';

      if (boss.active && boss.state === 'ult_charge' && bossMechanics.sanctuaryDome) {
        const tStr = Math.max(0, boss.stateTimer).toFixed(1);
        nextKey = `ult|${tStr}`;
        nextCls = 'objective-callout-glow w-full max-w-2xl rounded-2xl px-4 py-2.5 bg-gradient-to-r from-red-950/96 via-amber-950/96 to-red-950/96 border-[3px] border-yellow-300 text-yellow-100 font-display text-center shadow-2xl';
        nextHtml = `
          <div class="text-sm sm:text-base font-bold tracking-wide text-yellow-200">☢️ GODZILLA ATOMIC EXTINCTION IN <span class="px-2 py-0.5 rounded-lg bg-rose-600 text-white tabular-nums">${tStr}s</span>!</div>
          <div class="text-xs sm:text-sm font-extrabold text-amber-100 mt-0.5">👉 INTERRUPT WITH [Q]/[E] OR FLY INTO THE GOLDEN SANCTUARY DOME (🟢 ON RADAR)!</div>
        `;
      } else if (bossMechanics.stormConduit) {
        const sc = bossMechanics.stormConduit;
        const tStr = Math.max(0, sc.timer).toFixed(1);
        nextKey = `storm|${tStr}|${sc.cleared}`;
        nextCls = 'objective-callout-glow w-full max-w-2xl rounded-2xl px-4 py-2.5 bg-gradient-to-r from-indigo-950/96 via-sky-950/96 to-indigo-950/96 border-[3px] border-cyan-300 text-cyan-100 font-display text-center shadow-2xl';
        nextHtml = `
          <div class="text-sm sm:text-base font-bold tracking-wide text-yellow-200">⚡ GHIDORAH SKY-STORM LOCK (<span class="px-2 py-0.5 rounded-lg bg-sky-500 text-slate-950 tabular-nums">${tStr}s</span>) — RUNES ${sc.cleared}/3!</div>
          <div class="text-xs sm:text-sm font-extrabold text-cyan-100 mt-0.5">👉 FLY THROUGH ALL 3 GOLDEN RUNES (🔵 ON RADAR) TO BLAST GHIDORAH FOR -8% HP!</div>
        `;
      } else if (bossMechanics.hexTotems.length > 0) {
        const cnt = bossMechanics.hexTotems.length;
        nextKey = `hex|${cnt}`;
        nextCls = 'w-full max-w-lg rounded-xl px-3 py-1.5 bg-fuchsia-950/92 border-2 border-pink-400/90 text-pink-100 font-display text-center shadow-lg';
        nextHtml = `
          <div class="text-xs sm:text-sm font-bold text-pink-200">🔮 Blood Hex Active — <span class="px-1.5 py-0.2 rounded bg-fuchsia-600 text-white">${cnt} Totem${cnt > 1 ? 's' : ''} Left</span> (75% Shield • Break ◆ on Radar)</div>
        `;
      } else if (bossMechanics.hexExposedTimer > 0) {
        const tStr = bossMechanics.hexExposedTimer.toFixed(1);
        nextKey = `exp|${tStr}`;
        nextCls = 'w-full max-w-2xl rounded-2xl px-4 py-2 bg-gradient-to-r from-emerald-950/95 via-teal-950/95 to-emerald-950/95 border-[3px] border-emerald-300 text-emerald-100 font-display text-center shadow-2xl';
        nextHtml = `
          <div class="text-sm sm:text-base font-bold text-yellow-200">💥 HEX SHIELD SHATTERED! ALL BOSSES TAKE +35% DMG (${tStr}s)!</div>
          <div class="text-xs font-extrabold text-emerald-200">👉 UNLEASH EVERYTHING NOW! WITCH IS STUNNED!</div>
        `;
      }

      if (nextKey === _lastBossObjKey) return;
      _lastBossObjKey = nextKey;

      if (nextKey === 'hidden') {
        bar.classList.add('hidden');
      } else {
        if (bar.className !== nextCls) bar.className = nextCls;
        bar.innerHTML = nextHtml;
      }
    }

    function updateBossMechanics(dt, timeSec) {
      const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || (!isCoopLive && gameState.modalOpen);

      // 1. Hex Vulnerability Countdown
      if (!pause && bossMechanics.hexExposedTimer > 0) {
        bossMechanics.hexExposedTimer = Math.max(0, bossMechanics.hexExposedTimer - dt);
        if (bossMechanics.hexExposedTimer <= 0) updateBossHUD();
      }

      // 2. Animate Witch Blood Hex Totems & Update 3D Tether Beams to Active Bosses!
      if (bossMechanics.hexTotems.length > 0) {
        const activeBosses = getActiveFinalBossTargets();
        for (let i = bossMechanics.hexTotems.length - 1; i >= 0; i--) {
          const tm = bossMechanics.hexTotems[i];
          const crys = tm.mesh.getObjectByName('totemCrystal');
          const ring = tm.mesh.getObjectByName('totemRing');
          if (crys) {
            crys.rotation.y = timeSec * 2.6 + i;
            crys.position.y = 3.4 + Math.sin(timeSec * 4 + i) * 0.35;
          }
          if (ring) ring.rotation.z = timeSec * 4.2;
          if (tm.hitFlash > 0) {
            tm.hitFlash -= dt;
            tm.mesh.scale.setScalar(1.12);
          } else {
            tm.mesh.scale.setScalar(1.0);
          }

          // Maintain 3D tether line to each active boss
          while (tm.beams.length < activeBosses.length) {
            const bGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
            const bLine = new THREE.Line(bGeo, new THREE.LineBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.78 }));
            scene.add(bLine);
            tm.beams.push(bLine);
          }
          while (tm.beams.length > activeBosses.length) {
            const old = tm.beams.pop();
            scene.remove(old);
            if (old.geometry) old.geometry.dispose();
          }
          activeBosses.forEach((ab, bIdx) => {
            const posAttr = tm.beams[bIdx].geometry.attributes.position;
            posAttr.setXYZ(0, tm.x, tm.y + 3.5, tm.z);
            posAttr.setXYZ(1, ab.x, ab.hitY, ab.z);
            posAttr.needsUpdate = true;
          });

          // Allow living Dragon Collision Slam to smash Hex Totems directly!
          const isDownedTm = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned);
          if (!pause && !isDownedTm && gameState.isDragon && Math.hypot(player.x - tm.x, player.z - tm.z) < 4.8) {
            if (!tm._colCd || tm._colCd <= 0) {
              tm._colCd = 0.45;
              damageHexTotem(tm, i, getDragonCollisionDamage() * 3.5);
            }
          }
          if (tm._colCd > 0) tm._colCd = Math.max(0, tm._colCd - dt);
        }
      }

      // 3. Animate Godzilla Golden Sanctuary Dome
      if (bossMechanics.sanctuaryDome) {
        const sd = bossMechanics.sanctuaryDome;
        const wire = sd.mesh.getObjectByName('sanctuaryWire');
        if (wire) wire.rotation.y = timeSec * 1.4;
        const isClientBm = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost);
        if (!isClientBm && (!boss.active || boss.state !== 'ult_charge')) clearSanctuaryDome();
      }

      // 4. Update Ghidorah Storm Conduit Runes Countdown & Pickup (Full Co-op Sync!)
      if (!pause && bossMechanics.stormConduit) {
        const sc = bossMechanics.stormConduit;
        const coopBm = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const isClientBm = Boolean(coopBm && !coopBm.isHost);
        const isDownedBm = Boolean(coopBm && coopBm.myDowned);

        if (!isClientBm) sc.timer = Math.max(0, sc.timer - dt);

        const livingCheckers = (!isClientBm && coopBm && typeof coopBm.getAllLivingPlayers === 'function')
          ? coopBm.getAllLivingPlayers()
          : (isDownedBm ? [] : [player]);

        for (let rIdx = 0; rIdx < sc.runes.length; rIdx++) {
          const r = sc.runes[rIdx];
          if (!r.active) continue;
          if (r.mesh) {
            const core = r.mesh.getObjectByName('runeCore');
            if (core) {
              core.rotation.y = timeSec * 4.5;
              core.position.y = 2.6 + Math.sin(timeSec * 5.0) * 0.4;
            }
          }
          if (isClientBm) {
            if (!isDownedBm && !r._sentTouch && Math.hypot(player.x - r.x, player.z - r.z) < 5.6) {
              r._sentTouch = true;
              coopBm.sendToHost({ type: 'coop_rune_touch', runeIdx: rIdx });
              if (typeof sound.playRuneChime === 'function') sound.playRuneChime(sc.cleared + 1);
            }
          } else {
            const toucher = livingCheckers.find((lp) => Math.hypot(lp.x - r.x, lp.z - r.z) < 5.6);
            if (toucher) {
              groundStormConduitRune(rIdx, toucher.x, toucher.z);
              if (!bossMechanics.stormConduit) return;
            }
          }
        }

        if (!isClientBm && bossMechanics.stormConduit && sc.timer <= 0) {
          // FAILED TO GROUND ALL 3 RUNES -> HEAVY SKY-STORM BOLT STRIKES ALL LIVING PLAYERS!
          clearStormConduit();
          const stormDmg = ghidorahBoss.phase === 3 ? 78 : (ghidorahBoss.phase === 2 ? 64 : 52);
          if (coopBm && coopBm.isHost) {
            coopBm.broadcast({ type: 'coop_storm_result', success: false, dmg: stormDmg });
            if (typeof coopBm.broadcastWorldSnapshot === 'function') coopBm.broadcastWorldSnapshot();
          }
          if (!isDownedBm) {
            spawnChainLightningArc(player.x, player.y + 30, player.z, player.x, player.y + 2.5, player.z, 0xfacc15);
            sound.playLightning();
            createShockwaveRing(player.x, player.y + 0.6, player.z, 0xf43f5e, 12);
            hurtDragonByBoss(stormDmg, 0, 0, "Struck down by Ghidorah's ungrounded Sky-Storm! Touch all 3 Golden Runes!", { ignoreInvuln: true });
            if (!gameState.gameOver) applyStun(0.75);
          }
        }
      }

      if (isAnyFinalBossActive() || bossMechanics.hexExposedTimer > 0) {
        updateBossObjectiveUI();
      }
    }

    function updateProjectilesAndFX(dt) {
      updateBossMechanics(dt, performance.now() * 0.001);

      // Player Projectiles (Worm Spitballs & Heavy Dragon Fire Breath)
      for (let i = playerProjectiles.length - 1; i >= 0; i--) {
        const p = playerProjectiles[i];
        p.life -= dt;
        if (p.isHoming) {
          let tx = null, tz = null, bestD = 36;
          for (const en of enemiesList) {
            if (en.invisibleTimer > 0) continue;
            const d = Math.hypot(en.x - p.x, en.z - p.z);
            if (d < bestD) { bestD = d; tx = en.x; tz = en.z; }
          }
          for (const fb of getActiveFinalBossTargets()) {
            const bd = Math.hypot(fb.x - p.x, fb.z - p.z);
            if (bd < Math.max(bestD, 44) && (tx === null || bd < bestD + 5)) { bestD = bd; tx = fb.x; tz = fb.z; }
          }
          if (tx !== null) {
            const spd = Math.hypot(p.vx, p.vz) || 36;
            const dxH = tx - p.x;
            const dzH = tz - p.z;
            const dH = Math.hypot(dxH, dzH) || 1;
            p.vx = THREE.MathUtils.lerp(p.vx, (dxH / dH) * spd, Math.min(1, dt * 8.5));
            p.vz = THREE.MathUtils.lerp(p.vz, (dzH / dH) * spd, Math.min(1, dt * 8.5));
            p.mesh.rotation.y = Math.atan2(p.vx, p.vz);
          }
        }
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.y = getTerrainHeight(p.x, p.z) + (p.isFire ? 3.5 : 1.05);
        p.mesh.position.set(p.x, p.y, p.z);

        if (p.isSpiritBomb) {
          const grown = 1 + (1 - Math.max(0, p.life / (p.maxLife || 1.55))) * 0.85;
          p.mesh.scale.setScalar(grown);
          p.mesh.rotation.y += dt * 4.2;
          p.mesh.rotation.x += dt * 2.6;
          if (Math.random() < 0.7) createParticleBurst(p.x, p.y, p.z, Math.random() < 0.5 ? 0x4ade80 : 0x818cf8, 1, 0.9);
          for (const ae of enemiesList) {
            const dxP = p.x - ae.x, dzP = p.z - ae.z;
            const dP = Math.hypot(dxP, dzP);
            if (dP > 1.5 && dP < 12.5) {
              ae.x += (dxP / dP) * 9.5 * dt;
              ae.z += (dzP / dP) * 9.5 * dt;
            }
          }
        } else if (p.isFire && Math.random() < 0.55) {
          createParticleBurst(p.x, p.y, p.z, 0xf97316, 1, 0.45);
        }

        let hit = false;

        // Check Hit on Witch Blood Hex Totems first (high priority objective!)
        if (bossMechanics.hexTotems.length > 0) {
          for (let ti = bossMechanics.hexTotems.length - 1; ti >= 0; ti--) {
            const tm = bossMechanics.hexTotems[ti];
            if (Math.hypot(p.x - tm.x, p.z - tm.z) < 2.8 + (p.isFire ? 0.8 : 0)) {
              damageHexTotem(tm, ti, p.damage);
              hit = true;
              break;
            }
          }
        }

        // Check Hit on ALL 3 Active Final Bosses (Witch, Godzilla & King Ghidorah!)
        for (const fb of getActiveFinalBossTargets()) {
          if (hit) break;
          if (p.hitSet && p.hitSet.has(fb.key)) continue;
          if (Math.hypot(p.x - fb.x, p.z - fb.z) < fb.hitR + (p.isFire ? 0.6 : 0)) {
            const bBoss = getEquipmentBonuses();
            if (p.fromPlayer) {
              recordClassProgress('proj_hit', 1);
              if (p.isCrit) {
                recordClassProgress('crit', 1);
                if (bBoss.assassinCritCdr > 0 && gameState.isDragon) {
                  player.dragonBreathCd = Math.max(0, player.dragonBreathCd - bBoss.assassinCritCdr);
                  player.dragonRoarCd = Math.max(0, player.dragonRoarCd - bBoss.assassinCritCdr);
                  player.dragonElementCd = Math.max(0, player.dragonElementCd - bBoss.assassinCritCdr);
                  player.dragonRestCd = Math.max(0, player.dragonRestCd - bBoss.assassinCritCdr);
                }
              }
              if (p.isRangerMissile) {
                player.rangerMomentumStacks = Math.min(10, (player.rangerMomentumStacks || 0) + 1);
                player.rangerMomentumTimer = 5.0;
                if (gameState.isDragon) {
                  player.dragonBreathCd = Math.max(0, player.dragonBreathCd - 0.25);
                  player.dragonRoarCd = Math.max(0, player.dragonRoarCd - 0.25);
                  player.dragonElementCd = Math.max(0, player.dragonElementCd - 0.25);
                }
              }
              if (bBoss.pickpocketChance > 0 && Math.random() < bBoss.pickpocketChance) {
                const ppCoins = bBoss.pickpocketCoins || 1;
                modifyCoins(ppCoins);
                spawnFloatingPopup(new THREE.Vector3(fb.x, fb.hitY + 2.2, fb.z), `💰 +${ppCoins} 🪙 STEAL`, '#fde047');
              }
              if (bBoss.attackPoisonDpsPct > 0) {
                fb.ref.poisonTimer = 5.5;
                fb.ref.poisonDps = Math.max(fb.ref.poisonDps || 0, Math.round(p.damage * bBoss.attackPoisonDpsPct * 1.40));
              }
              if (bBoss.burnDpsPct > 0) {
                fb.ref.burnTimer = 4.0;
                fb.ref.burnDps = Math.max(fb.ref.burnDps || 0, Math.round(p.damage * bBoss.burnDpsPct));
              }
            }

            applyDamageToFinalBoss(fb.key, p.damage, {
              fromPlayer: Boolean(p.fromPlayer),
              hitX: p.x,
              hitY: p.y + 2.4,
              hitZ: p.z,
              label: p.isCrit ? '💥' : '',
              color: p.isCrit ? '#fde047' : '#fb923c',
              fxColor: p.isArcaneNova ? 0xa855f7 : 0xf97316
            });
            if (p.elementId && typeof applyElementalOrbOnHit === 'function') {
              applyElementalOrbOnHit(p, fb.key, null, p.x, p.y + 2.4, p.z);
            }

            // Verdant Alchemist Unique: Venom Detonation every 5th/4th hit on Poisoned Boss!
            if (p.fromPlayer && bBoss.alchemistDetonateEveryN > 0 && fb.ref && fb.ref.poisonTimer > 0) {
              player.alchemistHitCounter = (player.alchemistHitCounter || 0) + 1;
              if (player.alchemistHitCounter % bBoss.alchemistDetonateEveryN === 0) {
                const detDmg = Math.max(20, Math.round(p.damage * (bBoss.alchemistDetonateMult || 2.4)));
                if (typeof sound.playVenomDetonate === 'function') sound.playVenomDetonate();
                createShockwaveRing(fb.x, fb.y + 1.2, fb.z, 0xa3e635, 11.5);
                createParticleBurst(fb.x, fb.hitY, fb.z, 0x84cc16, 20, 1.5);
                applyDamageToFinalBoss(fb.key, detDmg, { fromPlayer: true, isUltimate: true, label: '🧪 VENOM DETONATE', color: '#bef264', fxColor: 0x84cc16 });
              }
            }

            if (p.isArcaneNova && p.novaDmg > 0) {
              createShockwaveRing(fb.x, fb.y + 1.2, fb.z, 0xa855f7, 10.5);
              createParticleBurst(fb.x, fb.hitY, fb.z, 0xc084fc, 18, 1.4);
              spawnFloatingPopup(new THREE.Vector3(fb.x, fb.hitY + 2.5, fb.z), '🔮 ARCANE NOVA!', '#e9d5ff');
              if (fb.ref.active) {
                applyDamageToFinalBoss(fb.key, Math.round(p.novaDmg * 0.70), { isDot: true, label: '🔮 NOVA', color: '#e9d5ff', fxColor: 0xa855f7 });
              }
              for (let k = enemiesList.length - 1; k >= 0; k--) {
                const ae = enemiesList[k];
                if (Math.hypot(ae.x - fb.x, ae.z - fb.z) < 11.5) {
                  if (p.novaSlow > 0) ae.slowTimer = Math.max(ae.slowTimer || 0, p.novaSlow);
                  damageEnemy(ae, k, p.novaDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: Boolean(p.isFire) });
                }
              }
            }

            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
              if (p.hitSet) p.hitSet.add(fb.key);
            } else {
              hit = true;
            }
          }
        }

        // Check Hit on Regular, Strong & Special Enemies
        if (!hit) {
          for (let j = enemiesList.length - 1; j >= 0; j--) {
            const e = enemiesList[j];
            if (p.hitSet && p.hitSet.has(e)) continue;
            if (Math.hypot(p.x - e.x, p.z - e.z) < p.radius + 1.25 * e.baseScale) {
              const spd = Math.hypot(p.vx, p.vz) || 1;
              if (p.fromPlayer) {
                recordClassProgress('proj_hit', 1);
                const bHitP = getEquipmentBonuses();
                if (p.isCrit && bHitP.assassinCritCdr > 0 && gameState.isDragon) {
                  player.dragonBreathCd = Math.max(0, player.dragonBreathCd - bHitP.assassinCritCdr);
                  player.dragonRoarCd = Math.max(0, player.dragonRoarCd - bHitP.assassinCritCdr);
                  player.dragonElementCd = Math.max(0, player.dragonElementCd - bHitP.assassinCritCdr);
                  player.dragonRestCd = Math.max(0, player.dragonRestCd - bHitP.assassinCritCdr);
                }
                if (p.isRangerMissile) {
                  player.rangerMomentumStacks = Math.min(10, (player.rangerMomentumStacks || 0) + 1);
                  player.rangerMomentumTimer = 5.0;
                  if (gameState.isDragon) {
                    player.dragonBreathCd = Math.max(0, player.dragonBreathCd - 0.25);
                    player.dragonRoarCd = Math.max(0, player.dragonRoarCd - 0.25);
                  }
                }
                if (bHitP.alchemistDetonateEveryN > 0 && e.poisonTimer > 0) {
                  player.alchemistHitCounter = (player.alchemistHitCounter || 0) + 1;
                  if (player.alchemistHitCounter % bHitP.alchemistDetonateEveryN === 0) {
                    const detDmg = Math.max(3, Math.round(p.damage * (bHitP.alchemistDetonateMult || 2.4)));
                    if (typeof sound.playVenomDetonate === 'function') sound.playVenomDetonate();
                    createShockwaveRing(e.x, getTerrainHeight(e.x, e.z) + 0.5, e.z, 0xa3e635, 8.5);
                    spawnFloatingPopup(new THREE.Vector3(e.x, getTerrainHeight(e.x, e.z) + 2.4, e.z), `🧪 DETONATE -${detDmg}!`, '#bef264');
                    for (let kD = enemiesList.length - 1; kD >= 0; kD--) {
                      const aeD = enemiesList[kD];
                      if (Math.hypot(aeD.x - e.x, aeD.z - e.z) < 8.5) {
                        damageEnemy(aeD, kD, detDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: Boolean(p.isFire) });
                      }
                    }
                  }
                }
              }
              if (p.isFrost) {
                e.slowTimer = Math.max(e.slowTimer || 0, 2.5);
                createParticleBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, 0x7dd3fc, 8, 0.9);
              }

              // Arcane Mage Nova AoE Explosion!
              if (p.isArcaneNova && p.novaDmg > 0) {
                const nx0 = e.x;
                const nz0 = e.z;
                const ny0 = getTerrainHeight(nx0, nz0) + 0.5;
                const novaRadius = p.isFire ? 9.0 : 6.8;
                createShockwaveRing(nx0, ny0, nz0, 0xa855f7, novaRadius);
                createParticleBurst(nx0, ny0 + 0.8, nz0, 0xc084fc, 16, 1.25);
                spawnFloatingPopup(new THREE.Vector3(nx0, ny0 + 2.2, nz0), '🔮 ARCANE NOVA!', '#e9d5ff');
                for (let k = enemiesList.length - 1; k >= 0; k--) {
                  const ae = enemiesList[k];
                  if (ae === e) continue;
                  if (Math.hypot(ae.x - nx0, ae.z - nz0) < novaRadius) {
                    if (p.novaSlow > 0) ae.slowTimer = Math.max(ae.slowTimer || 0, p.novaSlow);
                    damageEnemy(ae, k, p.novaDmg, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: Boolean(p.isFire) });
                  }
                }
                for (const fb of getActiveFinalBossTargets()) {
                  if (Math.hypot(fb.x - nx0, fb.z - nz0) < novaRadius + fb.hitR) {
                    applyDamageToFinalBoss(fb.key, Math.round(p.novaDmg * 0.70), { isDot: true, label: '🔮 NOVA', color: '#e9d5ff', fxColor: 0xa855f7 });
                  }
                }
                if (p.novaSlow > 0) e.slowTimer = Math.max(e.slowTimer || 0, p.novaSlow);
              }

              const curIdx = enemiesList.indexOf(e);
              if (curIdx >= 0) {
                const hitX = e.x;
                const hitY = getTerrainHeight(e.x, e.z) + 1.3;
                const hitZ = e.z;
                damageEnemy(e, curIdx, p.damage, p.vx / spd, p.vz / spd, {
                  fromPlayer: Boolean(p.fromPlayer),
                  isCrit: Boolean(p.isCrit),
                  isDragonAttack: Boolean(p.isFire),
                  elementId: p.elementId || null
                });
                if (p.elementId && typeof applyElementalOrbOnHit === 'function') {
                  applyElementalOrbOnHit(p, 'enemy', e, hitX, hitY, hitZ);
                }
              }

              // Gale Ranger Piercing Shot support (works in BOTH Worm & Dragon Form!)
              if (p.pierceLeft > 0) {
                p.pierceLeft -= 1;
                if (p.hitSet) p.hitSet.add(e);
              } else {
                hit = true;
                break;
              }
            }
          }
        }

        if (hit || p.life <= 0 || Math.abs(p.x) > WORLD_HALF || Math.abs(p.z) > WORLD_HALF) {
          if (p.isSpiritBomb) {
            const radSB = p.spiritBombRadius || 14.0;
            const gySB = getTerrainHeight(p.x, p.z) + 0.5;
            if (typeof sound.playSpiritBomb === 'function') sound.playSpiritBomb();
            cameraState.shake = Math.max(cameraState.shake, 0.75);
            createShockwaveRing(p.x, gySB, p.z, 0x34d399, radSB);
            createShockwaveRing(p.x, gySB + 0.6, p.z, 0x818cf8, radSB * 0.72);
            createParticleBurst(p.x, gySB + 1.8, p.z, 0x4ade80, 28, 2.0);
            spawnFloatingPopup(new THREE.Vector3(p.x, gySB + 3.2, p.z), '🟢💥 SPIRIT BOMB DETONATION!!', '#6ee7b7');
            for (const fb of getActiveFinalBossTargets()) {
              if (Math.hypot(fb.x - p.x, fb.z - p.z) < radSB + fb.hitR) {
                applyDamageToFinalBoss(fb.key, p.damage, { fromPlayer: true, isUltimate: true, label: '🟢 SPIRIT BOMB', color: '#6ee7b7', fxColor: 0x34d399 });
              }
            }
            for (let kSB = enemiesList.length - 1; kSB >= 0; kSB--) {
              const aeSB = enemiesList[kSB];
              if (Math.hypot(aeSB.x - p.x, aeSB.z - p.z) < radSB) {
                aeSB.slowTimer = Math.max(aeSB.slowTimer || 0, p.spiritBombSlow || 3.5);
                damageEnemy(aeSB, kSB, p.damage, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: Boolean(p.isFire) });
              }
            }
          } else if (p.isThiefBomb && hit) {
            const gyTB = getTerrainHeight(p.x, p.z) + 0.5;
            const bonusGold = (typeof runBuildState !== 'undefined' && runBuildState.blessingUnlocked) ? 4 : 2;
            modifyCoins(bonusGold);
            sound.playCoin();
            createShockwaveRing(p.x, gyTB, p.z, 0xfacc15, 8.2);
            createParticleBurst(p.x, gyTB + 1.0, p.z, 0xfde047, 16, 1.4);
            spawnFloatingPopup(new THREE.Vector3(p.x, gyTB + 2.4, p.z), `💰 PAYDAY BOMB +${bonusGold} 🪙!`, '#fde047');
            for (let kTB = enemiesList.length - 1; kTB >= 0; kTB--) {
              const aeTB = enemiesList[kTB];
              if (Math.hypot(aeTB.x - p.x, aeTB.z - p.z) < 8.2) {
                damageEnemy(aeTB, kTB, p.damage * 0.65, 0, 0, { fromPlayer: true, isDot: true, isDragonAttack: Boolean(p.isFire) });
              }
            }
          }
          removeAndDispose(p.mesh);
          playerProjectiles.splice(i, 1);
        }
      }

      // Enemy & Godzilla Projectiles
      for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = enemyProjectiles[i];
        ep.life -= dt;
        ep.x += ep.vx * dt;
        ep.z += ep.vz * dt;
        ep.y = getTerrainHeight(ep.x, ep.z) + ((ep.kind === 'atomic' || ep.kind === 'witch_fireball' || ep.kind === 'ghidorah_orb') ? 3.2 : 1.35);
        ep.mesh.position.set(ep.x, ep.y, ep.z);
        if (['stun', 'black', 'crimson', 'chocolate_slow', 'wind_spirit', 'earth_spirit', 'lightning_spirit', 'witch_poison', 'witch_fireball', 'ghidorah_orb'].includes(ep.kind)) {
          ep.mesh.rotation.y += dt * (ep.kind === 'wind_spirit' ? 14 : 9);
          ep.mesh.rotation.x += dt * (ep.kind === 'earth_spirit' ? 4 : 6);
        }

        // Witch Phase 3 Giant Fireball: Destroys coins along its path AND leaves burning fire trails!
        if (ep.kind === 'witch_fireball') {
          destroyCoinsInRadius(ep.x, ep.z, 5.8, true);
          ep.trailAccum = (ep.trailAccum || 0) + dt;
          if (Math.random() < 0.85) createParticleBurst(ep.x, ep.y, ep.z, 0xf97316, 2, 1.25);
          if (ep.trailAccum >= 0.24) {
            ep.trailAccum = 0;
            spawnEnemyFireTrail(ep.x, ep.z, 4.4, 7.0);
          }
        }

        const coopEp = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const isLocalDowned = Boolean(coopEp && (coopEp.myDowned || coopEp.matchEnded));
        let remove = false;
        const distP = Math.hypot(ep.x - player.x, ep.z - player.z);

        if (gameState.started && !gameState.gameOver && !gameState.victory && !isLocalDowned && distP < ep.radius + (gameState.isDragon ? 2.1 : 0.85)) {
          const epSpd = Math.hypot(ep.vx, ep.vz) || 1;
          const enx = ep.vx / epSpd;
          const enz = ep.vz / epSpd;

          if (ep.kind === 'poison') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('salamander', true, null, enx, enz, {
                  invulnSec: 0.72 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 7,
                  fxColor: 0xa3e635,
                  label: '🦎',
                  popupColor: '#bef264'
                });
              } else {
                player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('salamander', true);
                const pLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', pLoss);
                modifyCoins(-pLoss);
                sound.playPlayerHurt();
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${pLoss} 🪙 🦎`, '#bef264');
              }
            }
            triggerScreenShake(0.65, true);
            if (!gameState.gameOver) applyPoison(gameState.isDragon ? 6.0 : 9.0);
            remove = true;
          } else if (ep.kind === 'stun') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('spirit_lightning', true, null, enx, enz, {
                  invulnSec: 0.72 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 6,
                  fxColor: 0xfacc15,
                  label: '⚡',
                  popupColor: '#fde047'
                });
              } else {
                player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('spirit_lightning', true);
                const pLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', pLoss);
                modifyCoins(-pLoss);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${pLoss} 🪙 ⚡`, '#fde047');
              }
            }
            triggerScreenShake(0.60, true);
            if (!gameState.gameOver) applyStun(1.0);
            remove = true;
          } else if (ep.kind === 'chocolate_slow') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('chocolate', true, null, enx, enz, {
                  invulnSec: 0.72 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 6,
                  fxColor: 0x86efac,
                  label: '🫧',
                  popupColor: '#86efac'
                });
              } else {
                player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('chocolate', true);
                const cLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', cLoss);
                modifyCoins(-cLoss);
                sound.playPlayerHurt();
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${cLoss} 🪙 🫧`, '#86efac');
              }
            }
            triggerScreenShake(0.55, true);
            if (!gameState.gameOver) applyPlayerSlow(3.0); // 30% Slow for 3s, NO Stun!
            remove = true;
          } else if (ep.kind === 'fire_spirit') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('spirit_fire', true, null, enx, enz, {
                  invulnSec: 0.65 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 8,
                  fxColor: 0xf97316,
                  label: '🔥',
                  popupColor: '#fb923c'
                });
              } else {
                player.invulnTimer = 0.75 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('spirit_fire', true);
                const fLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', fLoss);
                modifyCoins(-fLoss);
                sound.playPlayerHurt();
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${fLoss} 🪙 🔥`, '#fb923c');
              }
            }
            triggerScreenShake(0.62, true);
            if (!gameState.gameOver) applyBurn(3.5);
            remove = true;
          } else if (ep.kind === 'wind_spirit') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('spirit_wind', true, null, enx, enz, {
                  invulnSec: 0.36 + getEquipmentBonuses().invulnBonus * 0.3,
                  knockForce: 8,
                  fxColor: 0x34d399,
                  label: '🌪️',
                  popupColor: '#6ee7b7'
                });
              } else {
                player.invulnTimer = 0.42 + getEquipmentBonuses().invulnBonus * 0.4;
                const dmg = getEnemyCoinDamage('spirit_wind', true);
                const wLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', wLoss);
                modifyCoins(-wLoss);
                sound.playPlayerHurt();
                createParticleBurst(player.x, player.y + 1.2, player.z, 0x34d399, 8, 1.0);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${wLoss} 🪙 🌪️`, '#6ee7b7');
              }
            }
            triggerScreenShake(0.50, true);
            remove = true;
          } else if (ep.kind === 'earth_spirit') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('spirit_earth', true, null, enx, enz, {
                  invulnSec: 0.85 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 24,
                  shake: 0.95,
                  fxColor: 0xd97706,
                  label: '🪨 KNOCKBACK!',
                  popupColor: '#fbbf24'
                });
              } else {
                player.invulnTimer = 0.95 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('spirit_earth', true);
                const eLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', eLoss);
                modifyCoins(-eLoss);
                player.vx += enx * 28;
                player.vz += enz * 28;
                sound.playBoulderThrow();
                sound.playPlayerHurt();
                createParticleBurst(player.x, player.y + 1.3, player.z, 0xd97706, 18, 1.4);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.2, player.z), `🪨 -${eLoss} 🪙 KNOCKBACK!!`, '#fbbf24');
              }
            }
            triggerScreenShake(0.95, true);
            remove = true;
          } else if (ep.kind === 'lightning_spirit') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('spirit_lightning', true, null, enx, enz, {
                  invulnSec: 0.72 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 7,
                  fxColor: 0xfacc15,
                  label: '⚡',
                  popupColor: '#fde047'
                });
              } else {
                player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('spirit_lightning', true);
                const lLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', lLoss);
                modifyCoins(-lLoss);
                sound.playPlayerHurt();
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `-${lLoss} 🪙 ⚡`, '#fde047');
              }
            }
            triggerScreenShake(0.65, true);
            if (!gameState.gameOver) applyStun(1.0); // 1.0s Stun!
            remove = true;
          } else if (ep.kind === 'black') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('black', true, null, enx, enz, {
                  invulnSec: 0.48 + getEquipmentBonuses().invulnBonus * 0.4,
                  knockForce: 7,
                  fxColor: 0xf43f5e,
                  label: '⚫',
                  popupColor: '#fda4af'
                });
              } else {
                player.invulnTimer = 0.55 + getEquipmentBonuses().invulnBonus * 0.5;
                const dmg = getEnemyCoinDamage('black', true);
                const pLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', pLoss);
                modifyCoins(-pLoss);
                sound.playPlayerHurt();
                createParticleBurst(player.x, player.y + 1.2, player.z, 0xf43f5e, 10, 1.0);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.9, player.z), `-${pLoss} 🪙 ⚫`, '#fda4af');
              }
            }
            triggerScreenShake(0.70, true);
            remove = true;
          } else if (ep.kind === 'crimson') {
            if (player.invulnTimer <= 0) {
              sound.playSwordSlash();
              if (gameState.isDragon) {
                hurtDragonByEnemy('crimson', true, null, enx, enz, {
                  invulnSec: 0.75 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 9,
                  fxColor: 0xdc2626,
                  label: '⚔️',
                  popupColor: '#fda4af'
                });
              } else {
                player.invulnTimer = 0.85 + getEquipmentBonuses().invulnBonus;
                const dmg = getEnemyCoinDamage('crimson', true);
                const pLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', pLoss);
                modifyCoins(-pLoss);
                sound.playPlayerHurt();
                createParticleBurst(player.x, player.y + 1.3, player.z, 0xdc2626, 14, 1.2);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 1.8, player.z), `⚔️ -${pLoss} 🪙`, '#fda4af');
              }
            }
            triggerScreenShake(0.82, true);
            if (!gameState.gameOver) applyParalyze(2.0);
            remove = true;
          } else if (ep.kind === 'mirror') {
            if (player.invulnTimer <= 0) {
              if (gameState.isDragon) {
                hurtDragonByEnemy('mirror', true, null, enx, enz, {
                  invulnSec: 0.65 + getEquipmentBonuses().invulnBonus * 0.5,
                  knockForce: 10,
                  fxColor: 0xe879f9,
                  label: '🪞',
                  popupColor: '#f0abfc'
                });
              } else {
                player.invulnTimer = 0.70 + getEquipmentBonuses().invulnBonus * 0.5;
                const dmg = calculateCoinDamage(4, 0.02);
                const pLoss = tryTriggerIronAegis(dmg.total).amount;
                recordClassProgress('damage_taken', pLoss);
                modifyCoins(-pLoss);
                player.vx += enx * 12;
                player.vz += enz * 12;
                sound.playPlayerHurt();
                createParticleBurst(player.x, player.y + 1.3, player.z, 0xe879f9, 12, 1.1);
                spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.0, player.z), `🪞 REFLECT -${pLoss} 🪙!`, '#f0abfc');
              }
            }
            triggerScreenShake(0.68, true);
            remove = true;
          } else if (ep.kind === 'witch_poison') {
            hurtDragonByBoss(witchBoss.phase === 3 ? 28 : (witchBoss.phase === 2 ? 22 : 16), enx, enz, "Poisoned by the Crimson Witch's Arcane Volley!");
            if (!gameState.gameOver) applyPoison(witchBoss.phase >= 2 ? 6.5 : 5.5);
            remove = true;
          } else if (ep.kind === 'witch_fireball') {
            hurtDragonByBoss(44, enx * 1.4, enz * 1.4, "Incinerated by the Crimson Witch's Giant Coin-Burning Fireball!");
            if (!gameState.gameOver) applyBurn(4.5);
            remove = true;
          } else if (ep.kind === 'ghidorah_orb') {
            applyGhidorahAttackEffects(
              ghidorahBoss.phase === 3 ? 34 : (ghidorahBoss.phase === 2 ? 26 : 20),
              enx, enz,
              "Blasted by King Ghidorah's Elemental Gravity Barrage!"
            );
            remove = true;
          } else if (ep.kind === 'atomic') {
            hurtDragonByBoss(boss.phase === 3 ? 38 : (boss.enraged ? 28 : 20), enx, enz, "Blasted by Godzilla's Atomic Plasma Orbs!");
            remove = true;
          } else if (ep.kind === 'valdris_blade') {
            const vPhase = (typeof window !== 'undefined' && window.SecretBossSystem && window.SecretBossSystem.valdris)
              ? (window.SecretBossSystem.valdris.phase || 1) : 1;
            hurtDragonByBoss(vPhase === 3 ? 34 : (vPhase === 2 ? 26 : 20), enx, enz, "Sliced by Sovereign Valdris's Gilded Blade Wave!");
            remove = true;
          } else if (ep.kind === 'mimic_coin') {
            if (gameState.isDragon) {
              hurtDragonByEnemy('orange', true, null, enx, enz, { label: '🧰 MIMIC BOLT', fxColor: 0xfacc15, popupColor: '#fde047' });
            } else {
              const mDmg = calculateCoinDamage(5, 0.035);
              const mLoss = tryTriggerIronAegis(mDmg.total).amount;
              recordClassProgress('damage_taken', mLoss);
              player.invulnTimer = 0.65 + (getEquipmentBonuses().invulnBonus || 0);
              player.vx += enx * 12;
              player.vz += enz * 12;
              triggerScreenShake(0.65, true);
              sound.playPlayerHurt();
              createParticleBurst(player.x, player.y + 1.2, player.z, 0xfacc15, 10, 1.0);
              spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.2, player.z), `-${mLoss} 🪙 MIMIC BOLT!`, '#fde047');
              modifyCoins(-mLoss);
            }
            remove = true;
          }
        }

        // Stop Enemy/Boss Projectiles when they hit a living Co-op teammate so they NEVER pierce through!
        if (!remove && coopEp && coopEp.remoteAvatars) {
          for (const [pid, av] of Object.entries(coopEp.remoteAvatars)) {
            const pInfo = coopEp.players && coopEp.players[pid];
            if (!pInfo || pInfo.downed || !av || !av.initializedPos) continue;
            const hitR = ep.radius + (av.isDragon ? 2.15 : 0.95);
            if (Math.hypot(ep.x - av.x, ep.z - av.z) < hitR) {
              remove = true;
              av.hitFlash = 0.16;
              const fxMap = {
                poison: 0xa3e635, witch_poison: 0xa3e635,
                fire_spirit: 0xf97316, witch_fireball: 0xf97316,
                chocolate_slow: 0x86efac, wind_spirit: 0x34d399,
                earth_spirit: 0xd97706, lightning_spirit: 0xfacc15,
                stun: 0xfacc15, crimson: 0xdc2626, black: 0xf43f5e,
                mirror: 0xe879f9, atomic: 0x38bdf8, ghidorah_orb: 0xfacc15
              };
              createParticleBurst(ep.x, ep.y, ep.z, fxMap[ep.kind] || 0xf43f5e, 10, 1.1);
              break;
            }
          }
        }

        if (remove || ep.life <= 0 || Math.abs(ep.x) > WORLD_HALF + 5 || Math.abs(ep.z) > WORLD_HALF + 5) {
          if (ep.kind === 'witch_fireball') {
            // Giant Fireball Detonation: Vaporizes coins in 10.5m radius & leaves a massive scorched fire patch!
            sound.playMeteorImpact();
            destroyCoinsInRadius(ep.x, ep.z, 10.5, true);
            spawnEnemyFireTrail(ep.x, ep.z, 7.6, 8.5);
            createShockwaveRing(ep.x, getTerrainHeight(ep.x, ep.z) + 0.5, ep.z, 0xf97316, 11.5);
            createParticleBurst(ep.x, ep.y, ep.z, 0xf97316, 26, 1.9);
          }
          removeAndDispose(ep.mesh);
          enemyProjectiles.splice(i, 1);
        }
      }

      // Particles
      for (let i = particlesList.length - 1; i >= 0; i--) {
        const pt = particlesList[i];
        pt.life -= dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= 18 * dt;
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particlesList.splice(i, 1);
        }
      }

      // Shockwave Rings
      for (let i = ringsList.length - 1; i >= 0; i--) {
        const rg = ringsList[i];
        rg.age += dt;
        const t = rg.age / rg.duration;
        rg.mesh.scale.setScalar(1 + t * rg.maxRadius);
        rg.mesh.material.opacity = Math.max(0, 0.9 * (1 - t));
        if (rg.age >= rg.duration) {
          scene.remove(rg.mesh);
          if (rg.mesh.material) rg.mesh.material.dispose();
          ringsList.splice(i, 1);
        }
      }

      // Drifting Clouds (scales cleanly with Giant 3-4x Co-op Arena!)
      const cloudLim = WORLD_HALF + 50;
      for (const cl of cloudsList) {
        cl.position.x += cl.userData.speed * dt;
        if (cl.position.x > cloudLim) cl.position.x = -cloudLim;
      }

      // Scenic Floating Meadow Fireflies / Sun-Motes (distance-culled for crisp 60 FPS!)
      if (typeof ambientFirefliesList !== 'undefined' && ambientFirefliesList.length > 0) {
        const tFf = performance.now() * 0.001;
        for (let f = 0; f < ambientFirefliesList.length; f++) {
          const ff = ambientFirefliesList[f];
          const dxF = ff.baseX - player.x;
          const dzF = ff.baseZ - player.z;
          if (dxF * dxF + dzF * dzF > 5625) {
            if (ff.mesh.visible) ff.mesh.visible = false;
            continue;
          }
          if (!ff.mesh.visible) ff.mesh.visible = true;
          const a = tFf * ff.speed + ff.phase;
          ff.mesh.position.set(
            ff.baseX + Math.cos(a) * ff.orbitR,
            ff.baseY + Math.sin(a * 1.7) * 0.85,
            ff.baseZ + Math.sin(a * 0.9) * ff.orbitR
          );
          const sc = 0.72 + Math.sin(tFf * 3.4 + ff.phase) * 0.35;
          ff.mesh.scale.setScalar(sc);
        }
      }
    }

    function updateCamera(dt) {
      const targetH = gameState.isDragon ? 4.2 : 1.5;
      let ultZoomOffset = 0;
      if (cameraState.ultZoomTimer > 0) {
        cameraState.ultZoomTimer = Math.max(0, cameraState.ultZoomTimer - dt);
        const zp = Math.sin((cameraState.ultZoomTimer / 0.85) * Math.PI);
        ultZoomOffset = -zp * 5.2;
      }
      const dist = Math.max(8, cameraState.distance + ultZoomOffset);
      const isShiftLocked = Boolean(cameraState.shiftLock && gameState.started && !gameState.modalOpen);
      const shoulderRight = isShiftLocked ? (gameState.isDragon ? 2.6 : 1.45) : 0;
      const rightX = Math.cos(cameraState.yaw) * shoulderRight;
      const rightZ = -Math.sin(cameraState.yaw) * shoulderRight;

      const desiredX = player.x + Math.sin(cameraState.yaw) * Math.cos(cameraState.pitch) * dist + rightX;
      const desiredZ = player.z + Math.cos(cameraState.yaw) * Math.cos(cameraState.pitch) * dist + rightZ;
      const desiredY = Math.max(
        getTerrainHeight(desiredX, desiredZ) + 2.2,
        player.y + targetH + Math.sin(cameraState.pitch) * dist
      );

      const camFollow = Math.min(1, dt * (isShiftLocked ? 12.5 : 8.5));
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, camFollow);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, camFollow);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, camFollow);

      let sx = 0;
      let sy = 0;
      let sz = 0;
      if (cameraState.shake > 0) {
        cameraState.shake = Math.max(0, cameraState.shake - dt * 2.6);
        sx = (Math.random() - 0.5) * cameraState.shake * 1.85;
        sy = (Math.random() - 0.5) * cameraState.shake * 1.85;
        sz = (Math.random() - 0.5) * cameraState.shake * 1.1;
        camera.position.x += sx * 0.55;
        camera.position.y += sy * 0.55;
        camera.position.z += sz * 0.55;
      }

      camera.lookAt(player.x + rightX + sx, player.y + targetH + sy, player.z + rightZ + sz);
    }

