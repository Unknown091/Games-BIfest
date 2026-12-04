    'use strict';

    /* =========================================================================
       18. FOURTH SECRET FINAL BOSS: SOVEREIGN VALDRIS, THE GILDED PHANTOM
           - Triggered after defeating Witch, Godzilla & King Ghidorah (Solo 1v1)
           - Map clears & pauses -> Choice: "Prove Yourself" vs "Claim Your Prize"
           - 10,000 HP Ancient Gilded Altar -> White Flash -> Tense Sunset Arena
           - Opening RPG Dialogue -> 3-Phase High-Speed Skill-Test Boss Fight
             * Interruptible Charges: [Q/E/R], [Q/R ONLY], [E/R ONLY], [R ONLY!]
             * Phase 3 Elite Royal Guards (Knight / Archer / Mage):
               Killing a guard heals Valdris +5% Max HP! Dodge & focus the King!
           - Closing Dialogue -> Custom Win/Lose Slideshow -> Massive Rewards:
             +250/+350 Rubies, +150 Ruby Shards, +2 Trophy Gem Rolls &
             Exclusive "👑 GREED SLAYER" Leaderboard Badge!
       ========================================================================= */
    const SecretBossSystem = {
      stage: 'idle', // 'idle' | 'choice' | 'altar' | 'whiteout' | 'intro_dialogue' | 'fight' | 'outro_win' | 'outro_lose' | 'completed'

      // 25,000 HP Sealed Gilded Altar
      altar: {
        active: false,
        hp: 25000,
        maxHp: 25000,
        x: 0,
        y: 0,
        z: 0,
        hitFlash: 0,
        mesh: null
      },

      // 4th Final Boss: Sovereign Valdris (5,000,000 HP Ultra-Hard 1v1 Sovereign Duel!)
      valdris: {
        active: false,
        defeated: false,
        hp: 5000000,
        maxHp: 5000000,
        rapidHitCount: 0,
        rapidHitWindow: 0,
        adaptiveArmorTimer: 0,
        phase: 1, // 1 (100-65%), 2 (65-30%), 3 (<30% + Royal Guards!)
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        state: 'chase', // 'chase' | 'charge' | 'stunned' | 'blink_telegraph' | 'slash_recover'
        stateTimer: 0,
        chargeSkill: null, // { id, name, icon, reqKeys: ['Q','E','R']|['Q','R']|['E','R']|['R'], reqLabel, dur, maxDur, dmg, radius, coinDrain, colorHex }
        chargeInterruptHp: 0,
        chargeInterruptMax: 0,
        attackCd: 1.6,
        chargeCd: 5.5,
        blinkCd: 6.5,
        guardSummonCd: 3.5,
        slashSwingTimer: 0,
        dragonColCd: 0,
        hitFlash: 0,
        poisonTimer: 0,
        poisonDps: 0,
        poisonAccum: 0,
        burnTimer: 0,
        burnDps: 0,
        burnAccum: 0,
        burnInterval: 1.0,
        blinkDestX: 0,
        blinkDestZ: 0,
        blinkMarker: null,
        mesh: null,
        swordPivot: null,
        crownGroup: null,
        capeMesh: null,
        auraRing: null,
        chargeDome: null,
        stunGroup: null,
        wingsGroup: null
      },

      // RPG Dialogue Player State
      dialogue: {
        active: false,
        lines: [],
        idx: 0,
        startMs: 0,
        typed: 0,
        done: false,
        onFinish: null
      },

      sunsetEmbers: [],
      _whiteFlashTimer: 0,
      _whiteFlashTriggeredSwap: false,
      _uiBound: false,
      _lastHudKey: '',
      _guardKilledCount: 0,

      isDuelOrAltarActive() {
        return this.stage !== 'idle' && this.stage !== 'completed';
      },

      isValdrisFightActive() {
        return this.stage === 'fight' && this.valdris.active;
      },

      isSunsetActive() {
        return ['whiteout', 'intro_dialogue', 'fight', 'outro_win', 'outro_lose'].includes(this.stage);
      },

      isCombatFrozen() {
        return ['choice', 'whiteout', 'intro_dialogue', 'outro_win', 'outro_lose'].includes(this.stage);
      },

      // =========================================================================
      // CLEAN RESET & MAP CLEAR
      // =========================================================================
      reset() {
        this.stage = 'idle';
        this.altar.active = false;
        this.altar.hp = 25000;
        this.valdris.rapidHitCount = 0;
        this.valdris.rapidHitWindow = 0;
        this.valdris.adaptiveArmorTimer = 0;
        this.altar.hitFlash = 0;
        if (this.altar.mesh && typeof removeAndDispose === 'function') {
          removeAndDispose(this.altar.mesh);
        }
        this.altar.mesh = null;

        this.valdris.active = false;
        this.valdris.defeated = false;
        this.valdris.phase = 1;
        this.valdris.state = 'chase';
        this.valdris.chargeSkill = null;
        this.valdris.poisonTimer = 0;
        this.valdris.burnTimer = 0;
        if (this.valdris.blinkMarker && typeof removeAndDispose === 'function') {
          removeAndDispose(this.valdris.blinkMarker);
        }
        this.valdris.blinkMarker = null;
        if (this.valdris.mesh && typeof removeAndDispose === 'function') {
          removeAndDispose(this.valdris.mesh);
        }
        this.valdris.mesh = null;
        this.valdris.swordPivot = null;
        this.valdris.crownGroup = null;
        this.valdris.capeMesh = null;
        this.valdris.auraRing = null;
        this.valdris.chargeDome = null;
        this.valdris.stunGroup = null;
        this.valdris.wingsGroup = null;

        this.clearSunsetEmbers();
        this.dialogue.active = false;
        this.dialogue.onFinish = null;
        this._whiteFlashTimer = 0;
        this._whiteFlashTriggeredSwap = false;
        this._lastHudKey = '';
        this._guardKilledCount = 0;

        ['secret-duel-choice-modal', 'secret-boss-hud', 'secret-dialogue-modal', 'secret-white-flash'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
      },

      clearEntireArenaForDuel() {
        if (typeof clearBossMechanics === 'function') clearBossMechanics();
        if (this.valdris && this.valdris.blinkMarker && typeof removeAndDispose === 'function') {
          removeAndDispose(this.valdris.blinkMarker);
          this.valdris.blinkMarker = null;
        }
        if (typeof window !== 'undefined' && window.MimicTraderSystem && typeof window.MimicTraderSystem.clearForDuel === 'function') {
          window.MimicTraderSystem.clearForDuel();
        }
        // Clear all active enemies
        if (typeof enemiesList !== 'undefined') {
          for (let i = enemiesList.length - 1; i >= 0; i--) {
            if (enemiesList[i] && enemiesList[i].mesh && typeof removeAndDispose === 'function') {
              removeAndDispose(enemiesList[i].mesh);
            }
          }
          enemiesList.length = 0;
        }
        // Clear all enemy projectiles & ground hazards & enemy fire trails
        if (typeof enemyProjectiles !== 'undefined') {
          for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
            if (enemyProjectiles[i] && enemyProjectiles[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(enemyProjectiles[i].mesh);
          }
          enemyProjectiles.length = 0;
        }
        if (typeof hazardsList !== 'undefined') {
          for (let i = hazardsList.length - 1; i >= 0; i--) {
            if (hazardsList[i] && hazardsList[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(hazardsList[i].mesh);
          }
          hazardsList.length = 0;
        }
        if (typeof enemyFireTrailsList !== 'undefined') {
          for (let i = enemyFireTrailsList.length - 1; i >= 0; i--) {
            if (enemyFireTrailsList[i] && enemyFireTrailsList[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(enemyFireTrailsList[i].mesh);
          }
          enemyFireTrailsList.length = 0;
        }
        // End any running World Event cleanly
        if (typeof worldEventState !== 'undefined') {
          worldEventState.activeEvent = null;
          worldEventState.remaining = 0;
          if (typeof updateWorldEventUI === 'function') updateWorldEventUI();
        }
        // Hide the 3 standard boss HUD strips
        ['witch-boss-hud', 'boss-hud', 'ghidorah-boss-hud', 'boss-ult-wrap', 'boss-objective-banner', 'world-event-banner'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.add('hidden');
        });
        if (typeof player !== 'undefined') {
          player.vx = 0;
          player.vz = 0;
          player.poisonTimer = 0;
          player.burnTimer = 0;
          player.stunTimer = 0;
          player.paralyzeTimer = 0;
          player.slowTimer = 0;
          player.grievousTimer = 0;
          player.exposedTimer = 0;
          player.exposedStacks = 0;
        }
      },

      // =========================================================================
      // STEP 1: OFFER 1v1 SECRET DUEL AFTER ALL 3 BOSSES FALL
      // =========================================================================
      offerSecretDuel() {
        if (this.stage !== 'idle') return;
        this.stage = 'choice';
        this.clearEntireArenaForDuel();
        if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(null);

        if (typeof gameState !== 'undefined') {
          gameState.modalOpen = true;
        }
        if (typeof input !== 'undefined') {
          input.attackHeld = false;
          input.restHeld = false;
        }
        if (typeof player !== 'undefined') player.isResting = false;
        if (typeof cancelAllGachaSpins === 'function') cancelAllGachaSpins();
        if (typeof syncCursorVisibility === 'function') syncCursorVisibility();

        if (typeof sound !== 'undefined') {
          if (typeof sound.playStoryThunder === 'function') sound.playStoryThunder();
          else if (typeof sound.playAscension === 'function') sound.playAscension();
        }

        const isExt = typeof isExtremeMode === 'function' && isExtremeMode();
        const rubyBonusTxt = isExt ? '+350 ♦️ Rubies' : '+250 ♦️ Rubies';
        const prizeEl = document.getElementById('secret-duel-reward-preview');
        if (prizeEl) {
          prizeEl.innerHTML = `🎁 <b>True Victory Bonus:</b> <span class="text-rose-200">${rubyBonusTxt}</span> • <span class="text-amber-200">+150 🔺 Shards</span> • <span class="text-cyan-200">+2 Extra Trophy Gem Rolls</span> • <span class="text-yellow-200">👑 GREED SLAYER Leaderboard Badge</span>!`;
        }

        const modal = document.getElementById('secret-duel-choice-modal');
        if (modal) modal.classList.remove('hidden');
      },

      declineDuelAndClaimPrize() {
        if (this.stage !== 'choice') return;
        const modal = document.getElementById('secret-duel-choice-modal');
        if (modal) modal.classList.add('hidden');
        this.stage = 'completed';
        if (typeof gameState !== 'undefined') {
          gameState.secretDuelDeclined = true;
          gameState.modalOpen = false;
        }
        if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
        if (typeof triggerVictory === 'function') triggerVictory();
      },

      acceptDuelAndSpawnAltar() {
        if (this.stage !== 'choice') return;
        const modal = document.getElementById('secret-duel-choice-modal');
        if (modal) modal.classList.add('hidden');
        this.stage = 'altar';
        if (typeof gameState !== 'undefined') gameState.modalOpen = false;
        if (typeof syncCursorVisibility === 'function') syncCursorVisibility();

        // Spawn the 10,000 HP Sealed Gilded Altar solemnly at the center of the empty meadow
        this.altar.active = true;
        this.altar.maxHp = 25000;
        this.altar.hp = 25000;
        this.altar.x = 0;
        this.altar.z = 0;
        this.altar.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 0) : 0;
        this.altar.hitFlash = 0;
        this.buildAltarMesh();

        // Reposition player cleanly 26m away facing the Altar
        if (typeof player !== 'undefined') {
          player.x = 0;
          player.z = 28;
          player.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 28) : 0;
          player.yaw = Math.PI;
          player.dragonHp = player.dragonMaxHp;
          if (typeof updateBossHUD === 'function') updateBossHUD();
        }
        if (typeof cameraState !== 'undefined') {
          cameraState.yaw = Math.PI;
        }

        if (typeof sound !== 'undefined' && typeof sound.playAncientChestSpawn === 'function') sound.playAncientChestSpawn();
        if (typeof createShockwaveRing === 'function') createShockwaveRing(0, this.altar.y + 0.8, 0, 0xfde047, 24);
        if (typeof showBossCenterWarning === 'function') {
          showBossCenterWarning('🏛️', 'THE FORGOTTEN ALTAR APPEARED!', 'Shatter the 25,000 HP Gilded Seal in the center of the meadow to awaken the 5,000,000 HP Former King!', 'text-amber-300', 4.0);
        }
        this.updateHud(true);
      },

      // =========================================================================
      // STEP 2: 3D GIANT 10,000 HP ALTAR & 3D SOVEREIGN VALDRIS MODELS
      // =========================================================================
      buildAltarMesh() {
        if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
        if (this.altar.mesh && typeof removeAndDispose === 'function') removeAndDispose(this.altar.mesh);

        const g = new THREE.Group();
        const obsMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.55, flatShading: true });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.88 });
        const crimsonMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

        // Towering 3-tiered Obsidian & Gold Pedestal
        const step1 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 1.4, 8), obsMat);
        step1.position.y = 0.7;
        step1.castShadow = true;
        g.add(step1);

        const step2 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.0, 1.8, 8), obsMat);
        step2.position.y = 2.2;
        step2.castShadow = true;
        g.add(step2);

        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.24, 8, 32), goldMat);
        trimRing.rotation.x = Math.PI / 2;
        trimRing.position.y = 1.45;
        g.add(trimRing);

        // 4 Carved Corner Obelisk Pillars
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const pil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.2, 1.15), obsMat);
          pil.position.set(Math.cos(ang) * 4.6, 4.4, Math.sin(ang) * 4.6);
          pil.castShadow = true;
          g.add(pil);
          const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), goldMat);
          cap.position.set(Math.cos(ang) * 4.6, 8.6, Math.sin(ang) * 4.6);
          g.add(cap);
        }

        // Giant Floating Shattered Crown Monolith Core in the Center!
        const monolith = new THREE.Group();
        monolith.position.y = 6.8;
        monolith.name = 'altarCore';

        const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), goldMat);
        coreCrystal.scale.set(0.85, 1.65, 0.85);
        monolith.add(coreCrystal);

        const sealRingA = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.16, 8, 36), crimsonMat);
        sealRingA.rotation.x = Math.PI / 3;
        sealRingA.name = 'altarRingA';
        monolith.add(sealRingA);

        const sealRingB = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.14, 8, 36), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.78 }));
        sealRingB.rotation.y = Math.PI / 3;
        sealRingB.name = 'altarRingB';
        monolith.add(sealRingB);
        g.add(monolith);

        // Tall Golden Sky Pillar so it is unmistakable across the meadow
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 3.2, 72, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        beam.position.y = 36;
        g.add(beam);

        g.position.set(this.altar.x, this.altar.y, this.altar.z);
        scene.add(g);
        this.altar.mesh = g;
      },

      buildValdrisMesh() {
        if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
        if (this.valdris.mesh && typeof removeAndDispose === 'function') removeAndDispose(this.valdris.mesh);

        const g = new THREE.Group();
        const armorMat = new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: 0x451a03, emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.82, flatShading: true });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65, roughness: 0.18, metalness: 0.92 });
        const crimsonGlow = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x881337, emissive: 0x4c0519, emissiveIntensity: 0.45, roughness: 0.55, side: THREE.DoubleSide });

        // Spectral Floating Armored Lower Robe & Greaves
        const robe = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.4, 10, 1, true), armorMat);
        robe.position.y = 3.2;
        robe.castShadow = true;
        g.add(robe);

        const waistRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.24, 8, 28), goldMat);
        waistRing.rotation.x = Math.PI / 2;
        waistRing.position.y = 5.4;
        g.add(waistRing);

        // Broad Sovereign Armored Torso & Glowing Greed Heart Core
        const chest = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.75, 4.4, 8), armorMat);
        chest.position.y = 7.4;
        chest.castShadow = true;
        g.add(chest);

        const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 2.5), goldMat);
        chestTrim.scale.set(0.45, 0.95, 1.04);
        chestTrim.position.y = 7.5;
        g.add(chestTrim);

        const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), crimsonGlow);
        coreGem.position.set(0, 7.8, 1.48);
        g.add(coreGem);

        // Massive Spiked Gilded Pauldrons
        for (const side of [-1, 1]) {
          const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), goldMat);
          pauldron.scale.set(1.15, 0.85, 1.1);
          pauldron.position.set(side * 2.85, 9.2, 0.1);
          pauldron.castShadow = true;
          g.add(pauldron);
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.2, 5), goldMat);
          spike.position.set(side * 3.65, 10.3, 0);
          spike.rotation.z = -side * 0.55;
          g.add(spike);
        }

        // Billowing Crimson-Gold Royal Cape
        const cape = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 8.6, 4, 4), capeMat);
        cape.position.set(0, 5.8, -2.0);
        cape.rotation.x = 0.24;
        g.add(cape);
        this.valdris.capeMesh = cape;

        // Shadowed Royal Greathelm + Blazing Crimson Eyes
        const helm = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.38, 2.2, 8), armorMat);
        helm.position.y = 10.6;
        helm.castShadow = true;
        g.add(helm);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.22), crimsonGlow);
          eye.position.set(side * 0.46, 10.65, 1.24);
          eye.rotation.z = -side * 0.18;
          g.add(eye);
        }

        // Levitating Shattered Golden Crown Halo above Helm
        const crownGroup = new THREE.Group();
        crownGroup.position.set(0, 12.6, 0);
        const cBand = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.18, 8, 24), goldMat);
        cBand.rotation.x = Math.PI / 2;
        crownGroup.add(cBand);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const pt = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 4), i % 2 === 0 ? goldMat : crimsonGlow);
          pt.position.set(Math.cos(a) * 1.52, 0.65, Math.sin(a) * 1.52);
          crownGroup.add(pt);
        }
        g.add(crownGroup);
        this.valdris.crownGroup = crownGroup;

        // Colossal Gilded Greatsword Pivot (Right Arm — swings dramatically on cleaves & charges!)
        const swordPivot = new THREE.Group();
        swordPivot.position.set(3.2, 8.5, 0.8);
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 8), armorMat);
        hilt.rotation.x = Math.PI / 2;
        hilt.position.z = 0.8;
        swordPivot.add(hilt);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.52), goldMat);
        guard.position.z = 1.85;
        swordPivot.add(guard);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 9.2), goldMat);
        blade.position.z = 6.5;
        blade.castShadow = true;
        swordPivot.add(blade);
        const bladeEdge = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        bladeEdge.rotation.x = Math.PI / 2;
        bladeEdge.position.z = 12.2;
        swordPivot.add(bladeEdge);
        g.add(swordPivot);
        this.valdris.swordPivot = swordPivot;

        // Phase 2/3 Spectral Molten-Gold Sovereign Wings (Unfurls in Phase 2+)
        const wingsGroup = new THREE.Group();
        wingsGroup.position.set(0, 8.6, -1.6);
        const wMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
        const wInner = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
        for (const side of [-1, 1]) {
          const w1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 8.5, 3), wMat);
          w1.scale.set(0.16, 1.0, 1.15);
          w1.rotation.z = -side * (Math.PI / 2 - 0.35);
          w1.position.set(side * 4.8, 2.0, -0.4);
          wingsGroup.add(w1);
          const w2 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.2, 3), wInner);
          w2.scale.set(0.14, 1.0, 1.05);
          w2.rotation.z = -side * (Math.PI / 2 + 0.18);
          w2.position.set(side * 3.6, -0.8, -0.3);
          wingsGroup.add(w2);
        }
        wingsGroup.visible = false;
        g.add(wingsGroup);
        this.valdris.wingsGroup = wingsGroup;

        // Orbiting Gilded Coin-Rings Aura
        const auraRing = new THREE.Group();
        auraRing.position.y = 4.2;
        const rTorus = new THREE.Mesh(
          new THREE.TorusGeometry(4.6, 0.16, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.75 })
        );
        rTorus.rotation.x = Math.PI / 2;
        auraRing.add(rTorus);
        for (let c = 0; c < 8; c++) {
          const a = (c / 8) * Math.PI * 2;
          const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12), goldMat);
          coin.rotation.x = Math.PI / 2;
          coin.position.set(Math.cos(a) * 4.6, Math.sin(a * 2) * 0.5, Math.sin(a) * 4.6);
          auraRing.add(coin);
        }
        g.add(auraRing);
        this.valdris.auraRing = auraRing;

        // Charge Telegraph Dome & Ground Ring (color updates dynamically per required interrupt key!)
        const chargeDome = new THREE.Group();
        const cOuter = new THREE.Mesh(
          new THREE.RingGeometry(24.0, 26.2, 48),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
        );
        cOuter.rotation.x = -Math.PI / 2;
        cOuter.position.y = 0.4;
        cOuter.name = 'vChargeOuter';
        chargeDome.add(cOuter);

        const cFill = new THREE.Mesh(
          new THREE.CircleGeometry(25.0, 48),
          new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
        );
        cFill.rotation.x = -Math.PI / 2;
        cFill.position.y = 0.32;
        cFill.name = 'vChargeFill';
        chargeDome.add(cFill);

        const cOrb = new THREE.Mesh(
          new THREE.SphereGeometry(3.8, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45, wireframe: true })
        );
        cOrb.position.y = 8.0;
        cOrb.name = 'vChargeOrb';
        chargeDome.add(cOrb);
        chargeDome.visible = false;
        g.add(chargeDome);
        this.valdris.chargeDome = chargeDome;

        // 3D Stunned Stars Ring above Crown
        const stunGroup = new THREE.Group();
        stunGroup.position.set(0, 14.5, 0);
        for (let s = 0; s < 5; s++) {
          const a = (s / 5) * Math.PI * 2;
          const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          st.position.set(Math.cos(a) * 2.5, Math.sin(a * 2) * 0.35, Math.sin(a) * 2.5);
          stunGroup.add(st);
        }
        stunGroup.visible = false;
        g.add(stunGroup);
        this.valdris.stunGroup = stunGroup;

        g.visible = false;
        scene.add(g);
        this.valdris.mesh = g;
      },

      // =========================================================================
      // STEP 3: ALTAR SHATTER -> WHITE SCREEN -> TENSE SUNSET -> INTRO DIALOGUE
      // =========================================================================
      triggerAltarShatterWhiteout() {
        this.altar.active = false;
        if (this.altar.mesh && typeof removeAndDispose === 'function') {
          removeAndDispose(this.altar.mesh);
          this.altar.mesh = null;
        }
        this.stage = 'whiteout';
        this._whiteFlashTimer = 2.25;
        this._whiteFlashTriggeredSwap = false;
        if (typeof gameState !== 'undefined') gameState.modalOpen = true;
        if (typeof input !== 'undefined') input.attackHeld = false;

        if (typeof sound !== 'undefined') {
          if (typeof sound.playUltImpactFrame === 'function') sound.playUltImpactFrame();
          if (typeof sound.playAscension === 'function') sound.playAscension();
        }
        if (typeof cameraState !== 'undefined') cameraState.shake = 1.6;
        if (typeof createShockwaveRing === 'function') createShockwaveRing(0, 1.0, 0, 0xffffff, 42);
        if (typeof createParticleBurst === 'function') createParticleBurst(0, 6.0, 0, 0xfde047, 50, 3.0);

        const flashEl = document.getElementById('secret-white-flash');
        if (flashEl) {
          flashEl.classList.remove('hidden');
          flashEl.style.opacity = '0';
        }
      },

      applyTenseSunsetAtmosphere() {
        if (typeof scene === 'undefined' || !scene) return;
        const p = this.valdris.phase || 1;
        if (p >= 3) {
          scene.background.setHex(0x4c0519); // Blazing crimson-violet twilight
          if (scene.fog) scene.fog.color.setHex(0x881337);
        } else if (p === 2) {
          scene.background.setHex(0x7c2d12); // Deep burnt blood-sunset
          if (scene.fog) scene.fog.color.setHex(0x9a3412);
        } else {
          scene.background.setHex(0xb45309); // Tense molten-amber sunset
          if (scene.fog) scene.fog.color.setHex(0xc2410c);
        }
      },

      spawnSunsetEmbers() {
        this.clearSunsetEmbers();
        if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
        const geo = new THREE.OctahedronGeometry(0.26, 0);
        const cols = [0xfde047, 0xf97316, 0xfb7185];
        for (let i = 0; i < 48; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.78 });
          const m = new THREE.Mesh(geo, mat);
          const x = (Math.random() - 0.5) * 140;
          const z = (Math.random() - 0.5) * 140;
          const y = 1.5 + Math.random() * 22;
          m.position.set(x, y, z);
          scene.add(m);
          this.sunsetEmbers.push({ mesh: m, vy: 1.4 + Math.random() * 2.4, phase: Math.random() * Math.PI * 2 });
        }
      },

      clearSunsetEmbers() {
        for (const e of this.sunsetEmbers) {
          if (e && e.mesh && typeof removeAndDispose === 'function') removeAndDispose(e.mesh);
        }
        this.sunsetEmbers.length = 0;
      },

      prepareValdrisEncounterAndOpenIntroDialogue() {
        this.clearEntireArenaForDuel();
        this.buildValdrisMesh();
        this.spawnSunsetEmbers();

        const isExtV = typeof isExtremeMode === 'function' && isExtremeMode();
        this.valdris.maxHp = isExtV ? 6250000 : 5000000; // Ultra-Tanky 5,000,000 HP True Final Secret Boss (6.25M Extreme!)
        this.valdris.hp = this.valdris.maxHp;
        this.valdris.rapidHitCount = 0;
        this.valdris.rapidHitWindow = 0;
        this.valdris.adaptiveArmorTimer = 0;
        this.valdris.active = true;
        this.valdris.defeated = false;
        this.valdris.phase = 1;
        this.valdris.x = 0;
        this.valdris.z = 0;
        this.valdris.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 0) : 0;
        this.valdris.yaw = 0;
        this.valdris.state = 'chase';
        this.valdris.stateTimer = 0;
        this.valdris.chargeSkill = null;
        this.valdris.attackCd = 1.25;
        this.valdris.chargeCd = 4.4;
        this.valdris.blinkCd = 5.8;
        this.valdris.guardSummonCd = 2.8;
        this.valdris.hitFlash = 0;
        this.valdris.poisonTimer = 0;
        this.valdris.burnTimer = 0;
        this._guardKilledCount = 0;

        if (this.valdris.mesh) {
          this.valdris.mesh.position.set(0, this.valdris.y, 0);
          this.valdris.mesh.rotation.y = 0;
          this.valdris.mesh.visible = true;
        }
        if (this.valdris.wingsGroup) this.valdris.wingsGroup.visible = false;

        // Place Player facing Valdris in dramatic 1v1 sunset standoff!
        if (typeof player !== 'undefined') {
          player.x = 0;
          player.z = 30;
          player.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 30) : 0;
          player.yaw = Math.PI;
          player.dragonHp = player.dragonMaxHp;
          if (typeof updateBossHUD === 'function') updateBossHUD();
        }
        if (typeof cameraState !== 'undefined') {
          cameraState.yaw = Math.PI;
          cameraState.pitch = 0.28;
        }
        this.applyTenseSunsetAtmosphere();

        // Spawn a circle of 8 healing Big Coins around the outer perimeter so skilled kiting stays rewarding!
        if (typeof spawnCoin === 'function') {
          for (let c = 0; c < 8; c++) {
            const a = (c / 8) * Math.PI * 2;
            spawnCoin(true, { x: Math.cos(a) * 44, z: Math.sin(a) * 44 });
          }
        }

        const hero = (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'Young Monarch';
        this.stage = 'intro_dialogue';
        this.openDialogue([
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'solemn',
            text: `So... another crowned gambler shatters my seal at sunset. Look at yourself, ${hero} — draped in relics, drunk on spins, still carrying the same hunger that ruined this throne.`
          },
          {
            speaker: `${hero} (Dragon Sovereign)`,
            portrait: 'hero',
            mood: 'defiant',
            text: `Who are you?! I broke the Witch's curse and slew her Titans with my own wings! I earned back my kingdom!`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'solemn',
            text: `I ruled this realm long before you... and spoke those exact words. I won every wager until gold devoured my heart. Defeating the Witch does NOT cure greed — it only crowns it.`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'fierce',
            text: `This duel is my mercy, successor! Show me discipline — interrupt my wrath, resist slaying blindly for plunder, and prove YOU master the crown before greed consumes you too!`
          }
        ], () => {
          this.stage = 'fight';
          if (typeof gameState !== 'undefined') gameState.modalOpen = false;
          if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
          if (typeof sound !== 'undefined' && typeof sound.playBossRoar === 'function') sound.playBossRoar();
          if (typeof showBossCenterWarning === 'function') {
            showBossCenterWarning('👑⚔️', '1v1 DUEL: SOVEREIGN VALDRIS!', 'Watch his Charging Skills — Interrupt with [Q], [E], or [R] as prompted!', 'text-amber-300', 3.8);
          }
          this.updateHud(true);
        });
      },

      // =========================================================================
      // CINEMATIC RPG DIALOGUE OVERLAY (OPENING, WINNING & LOSING DIALOGUES!)
      // =========================================================================
      openDialogue(lines, onFinish) {
        this.dialogue.active = true;
        this.dialogue.lines = Array.isArray(lines) ? lines : [];
        this.dialogue.idx = 0;
        this.dialogue.onFinish = typeof onFinish === 'function' ? onFinish : null;
        if (typeof gameState !== 'undefined') gameState.modalOpen = true;
        if (typeof input !== 'undefined') input.attackHeld = false;
        if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
        const modal = document.getElementById('secret-dialogue-modal');
        if (modal) modal.classList.remove('hidden');
        this.showDialogueLine(0);
      },

      showDialogueLine(idx) {
        const d = this.dialogue;
        d.idx = Math.max(0, Math.min(d.lines.length - 1, idx));
        d.startMs = performance.now();
        d.typed = 0;
        d.done = false;
        const line = d.lines[d.idx];
        const spEl = document.getElementById('secret-dlg-speaker');
        const txtEl = document.getElementById('secret-dlg-text');
        const cntEl = document.getElementById('secret-dlg-counter');
        const btnEl = document.getElementById('btn-secret-dlg-next');
        if (spEl) {
          spEl.textContent = line.speaker;
          spEl.className = line.portrait === 'hero'
            ? 'font-display font-bold text-sm sm:text-base text-emerald-300'
            : 'font-display font-bold text-sm sm:text-base text-amber-300';
        }
        if (txtEl) txtEl.textContent = '';
        if (cntEl) cntEl.textContent = `${d.idx + 1} / ${d.lines.length}`;
        if (btnEl) btnEl.textContent = d.idx === d.lines.length - 1 ? 'Continue →' : 'Next ▸';
        this.drawDialoguePortrait(line.portrait, line.mood);
        if (typeof sound !== 'undefined' && typeof sound.playStoryNext === 'function') sound.playStoryNext();
      },

      advanceDialogue() {
        const d = this.dialogue;
        if (!d.active) return;
        const line = d.lines[d.idx];
        if (!d.done) {
          d.typed = line.text.length;
          d.done = true;
          const txtEl = document.getElementById('secret-dlg-text');
          if (txtEl) txtEl.textContent = line.text;
          return;
        }
        if (d.idx < d.lines.length - 1) {
          this.showDialogueLine(d.idx + 1);
        } else {
          this.closeDialogue(false);
        }
      },

      closeDialogue(aborted = false) {
        const cb = this.dialogue.onFinish;
        this.dialogue.active = false;
        this.dialogue.onFinish = null;
        const modal = document.getElementById('secret-dialogue-modal');
        if (modal) modal.classList.add('hidden');
        if (!aborted && typeof cb === 'function') cb();
      },

      drawDialoguePortrait(who, mood) {
        const c = document.getElementById('secret-dlg-portrait');
        if (!c) return;
        const ctx = c.getContext('2d');
        const W = c.width, H = c.height;
        ctx.clearRect(0, 0, W, H);

        const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 8, W * 0.5, H * 0.5, W * 0.65);
        if (who === 'hero') {
          bg.addColorStop(0, '#065f46');
          bg.addColorStop(1, '#020617');
        } else if (mood === 'peaceful') {
          bg.addColorStop(0, '#b45309');
          bg.addColorStop(1, '#1e1b4b');
        } else {
          bg.addColorStop(0, '#881337');
          bg.addColorStop(1, '#09090b');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.translate(W * 0.5, H * 0.58);
        if (who === 'hero') {
          // Fierce Dragon Monarch Portrait
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(0, 0, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(-18, -18); ctx.lineTo(-28, -46); ctx.lineTo(-4, -24);
          ctx.moveTo(18, -18); ctx.lineTo(28, -46); ctx.lineTo(4, -24);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-10, -2, 5, 0, Math.PI * 2);
          ctx.arc(10, -2, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Sovereign Valdris Portrait (Dark Greathelm + Shattered Crown + Glowing Eyes)
          ctx.fillStyle = '#18181b';
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-24, -22, 48, 52, 12) : ctx.rect(-24, -22, 48, 52);
          ctx.fill();
          ctx.stroke();
          // Shattered Crown
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(-26, -24); ctx.lineTo(-30, -48); ctx.lineTo(-12, -34);
          ctx.lineTo(0, -54); ctx.lineTo(12, -34); ctx.lineTo(30, -48); ctx.lineTo(26, -24);
          ctx.closePath();
          ctx.fill();
          // Glowing Visor Eyes
          ctx.fillStyle = mood === 'peaceful' ? '#fef08a' : '#f43f5e';
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 12;
          ctx.fillRect(-16, -6, 11, 5);
          ctx.fillRect(5, -6, 11, 5);
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      },

      // =========================================================================
      // DAMAGE HANDLING (ALTAR + VALDRIS + PHASE TRANSITIONS + GUARD HEAL TRAP)
      // =========================================================================
      getActiveTargets() {
        if (this.stage === 'altar' && this.altar.active) {
          return [{
            key: 'altar',
            ref: this.altar,
            x: this.altar.x,
            y: this.altar.y,
            z: this.altar.z,
            hitR: 7.4,
            hitY: this.altar.y + 5.8,
            label: '🏛️'
          }];
        }
        if (this.stage === 'fight' && this.valdris.active) {
          return [{
            key: 'valdris',
            ref: this.valdris,
            x: this.valdris.x,
            y: this.valdris.y,
            z: this.valdris.z,
            hitR: 5.6,
            hitY: this.valdris.y + 7.4,
            label: '👑'
          }];
        }
        return [];
      },

      applyDamage(bossKey, rawDmg, opts = {}) {
        if (bossKey === 'altar') {
          if (this.stage !== 'altar' || !this.altar.active) return 0;
          const dealt = Math.max(1, Math.round(Number(rawDmg) || 1));
          this.altar.hp = Math.max(0, this.altar.hp - dealt);
          this.altar.hitFlash = 0.10;
          if (!opts.isDot) {
            if (typeof sound !== 'undefined' && typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
            const px = opts.hitX !== undefined ? opts.hitX : this.altar.x;
            const py = opts.hitY !== undefined ? opts.hitY : (this.altar.y + 6.0);
            const pz = opts.hitZ !== undefined ? opts.hitZ : this.altar.z;
            if (typeof createParticleBurst === 'function') createParticleBurst(px, py, pz, 0xfde047, 7, 1.1);
            if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
              spawnFloatingPopup(new THREE.Vector3(px, py + 1.8, pz), `🏛️ -${dealt}`, '#fde047');
            }
          }
          this.updateHud(false);
          if (this.altar.hp <= 0) {
            this.triggerAltarShatterWhiteout();
          }
          return dealt;
        }

        if (bossKey === 'valdris') {
          const v = this.valdris;
          if (this.stage !== 'fight' || !v.active || v.hp <= 0) return 0;
          const b = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : {};
          let dmg = (Number(rawDmg) || 1) * (1 + (b.bossBonusDmg || 0) + (b.strongAndBossBonusDmg || 0));
          if (v.poisonTimer > 0 && b.vsPoisonedBonus > 0) dmg *= (1 + b.vsPoisonedBonus);
          if (opts.fromPlayer && !opts.isDot && b.doubleHitChance > 0 && Math.random() < b.doubleHitChance) {
            dmg *= (1 + (b.doubleHitMult || 0.60));
          }
          // Adaptive Sovereign Carapace: Punishes reckless basic-attack spam (-30% non-ult DMG for 3.5s after 7 rapid hits!)
          if (opts.fromPlayer && !opts.isDot && !opts.isUltimate && v.state !== 'stunned') {
            if ((v.adaptiveArmorTimer || 0) <= 0) {
              v.rapidHitWindow = 2.2;
              v.rapidHitCount = (v.rapidHitCount || 0) + 1;
              if (v.rapidHitCount >= 7) {
                v.rapidHitCount = 0;
                v.adaptiveArmorTimer = 3.5;
                if (typeof sound !== 'undefined' && typeof sound.playArmorClink === 'function') sound.playArmorClink();
                if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.0, v.z, 0xfacc15, 16);
                if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
                  spawnFloatingPopup(new THREE.Vector3(v.x, v.y + 12.5, v.z), '🛡️ SOVEREIGN CARAPACE (-30% SPAM)!', '#fde047');
                }
              }
            }
          }
          // Valdris Sovereign Armor (0.72x) vs Exposed Weakpoint (1.95x when Stunned!) + Anti-One-Shot Caps
          let resist = v.state === 'stunned' ? 1.95 : 0.72;
          if (v.state !== 'stunned' && (v.adaptiveArmorTimer || 0) > 0 && !opts.isUltimate) {
            resist *= 0.70;
          }
          const maxCap = v.maxHp * (opts.isUltimate ? 0.028 : (opts.isDot ? 0.008 : 0.012));
          const dealt = Math.max(1, Math.round(Math.min(maxCap, dmg * resist)));
          v.hp = Math.max(0, v.hp - dealt);
          v.hitFlash = 0.09;

          // Orbless fallback: high burst damage can also interrupt if player has no Elemental Orb for [R]-Only charge
          if (v.state === 'charge' && v.chargeSkill && v.chargeSkill.allowBurstFallback && v.chargeInterruptMax > 0) {
            v.chargeInterruptHp = Math.max(0, v.chargeInterruptHp - dealt);
            if (v.chargeInterruptHp <= 0) {
              this.interruptValdrisCharge('💥 BURST INTERRUPT!!');
            }
          }

          if (!opts.isDot) {
            if (typeof sound !== 'undefined' && typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
            const px = opts.hitX !== undefined ? opts.hitX : v.x;
            const py = opts.hitY !== undefined ? opts.hitY : (v.y + 7.2);
            const pz = opts.hitZ !== undefined ? opts.hitZ : v.z;
            if (typeof createParticleBurst === 'function') createParticleBurst(px, py, pz, opts.fxColor || 0xfacc15, 8, 1.1);
            if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
              spawnFloatingPopup(
                new THREE.Vector3(px, py + 2.2, pz),
                `${opts.label ? opts.label + ' ' : ''}-${dealt}${v.state === 'stunned' ? ' 💥' : ''}`,
                opts.color || (v.state === 'stunned' ? '#fde047' : '#fb923c')
              );
            }
          }

          // Check Phase 2 (65% HP) & Phase 3 (30% HP) Shifts!
          const frac = v.hp / Math.max(1, v.maxHp);
          if (v.phase === 1 && frac <= 0.65 && v.hp > 0) {
            v.phase = 2;
            v.blinkCd = 2.0;
            v.chargeCd = 3.2;
            if (v.wingsGroup) v.wingsGroup.visible = true;
            this.applyTenseSunsetAtmosphere();
            if (typeof sound !== 'undefined' && typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
            if (typeof cameraState !== 'undefined') cameraState.shake = 1.25;
            if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.0, v.z, 0xf97316, 26);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🔥👑', 'PHASE 2: SOVEREIGN OF RUIN!!', 'Faster Flash-Steps + Specific [Q]/[E]/[R] Skill Interrupts Active!', 'text-orange-300', 3.6);
            }
          } else if (v.phase < 3 && frac <= 0.30 && v.hp > 0) {
            v.phase = 3;
            v.guardSummonCd = 1.8;
            v.chargeCd = 2.8;
            this.applyTenseSunsetAtmosphere();
            if (typeof sound !== 'undefined' && typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
            if (typeof cameraState !== 'undefined') cameraState.shake = 1.45;
            if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.0, v.z, 0xf43f5e, 32);
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🩸👑', 'PHASE 3: THE CONSUMED MONARCH!!', 'Summons 2 Elite Royal Guards! ⚠️ KILLING A GUARD HEALS VALDRIS +5% HP!', 'text-rose-300', 4.2);
            }
          }

          this.updateHud(false);
          if (v.hp <= 0) {
            this.onValdrisDefeated();
          }
          return dealt;
        }
        return 0;
      },

      // =========================================================================
      // SKILL INTERRUPT ENGINE ([Q], [E], [R] — INCLUDING STRICT [R]-ONLY!)
      // =========================================================================
      onPlayerCastSkill(keyLetter) {
        const v = this.valdris;
        if (this.stage !== 'fight' || !v.active || v.state !== 'charge' || !v.chargeSkill) return;
        const sk = v.chargeSkill;
        const dist = typeof player !== 'undefined' ? Math.hypot(player.x - v.x, player.z - v.z) : 999;
        // Generous interrupt range (46m for R / 36m for Q or E) so fair tactical reactions always register!
        const maxRange = keyLetter === 'R' ? 56 : 38;
        if (dist > maxRange) return;

        if (sk.reqKeys.includes(keyLetter)) {
          const bonusPct = sk.id === 'emperor_eclipse' ? 0.065 : 0.04;
          const backlash = Math.round(v.maxHp * bonusPct);
          v.adaptiveArmorTimer = 0;
          v.rapidHitCount = 0;
          v.hp = Math.max(1, v.hp - backlash);
          this.interruptValdrisCharge(`⚡ [${keyLetter}] COUNTER-BREAK (-${backlash.toLocaleString()} HP)!!`, sk.id === 'emperor_eclipse' ? 3.0 : 2.4);
        } else {
          // Wrong skill key used — clear feedback so player learns the counter!
          if (typeof sound !== 'undefined' && typeof sound.playArmorClink === 'function') sound.playArmorClink();
          if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
            spawnFloatingPopup(new THREE.Vector3(v.x, v.y + 13.5, v.z), `🛡️ RESISTED [${keyLetter}]! USE ${sk.reqLabel}!`, '#fda4af');
          }
          if (typeof showToast === 'function') {
            showToast(`🛡️ Valdris shrugged off [${keyLetter}]! Interrupt ${sk.name} with ${sk.reqLabel}!`, 'warn');
          }
        }
      },

      interruptValdrisCharge(label, stunSec = 2.8) {
        const v = this.valdris;
        v.state = 'stunned';
        v.stateTimer = stunSec;
        v.chargeSkill = null;
        v.chargeCd = v.phase === 3 ? 6.2 : (v.phase === 2 ? 7.6 : 9.0);
        if (v.chargeDome) v.chargeDome.visible = false;
        if (v.stunGroup) v.stunGroup.visible = true;
        if (typeof player !== 'undefined') {
          player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 5.0);
        }
        if (typeof sound !== 'undefined') {
          if (typeof sound.playBossShieldBreak === 'function') sound.playBossShieldBreak();
          if (typeof sound.playLightning === 'function') sound.playLightning();
        }
        if (typeof cameraState !== 'undefined') cameraState.shake = 1.25;
        if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.0, v.z, 0xfde047, 26);
        if (typeof createParticleBurst === 'function') createParticleBurst(v.x, v.y + 8.5, v.z, 0xfde047, 36, 2.2);
        if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
          spawnFloatingPopup(new THREE.Vector3(v.x, v.y + 14.5, v.z), `${label} STUNNED ${stunSec.toFixed(1)}s!`, '#fde047');
        }
        // Drop 2 Healing Big Coins as reward for clean skill execution!
        if (typeof spawnCoin === 'function') {
          for (let k = 0; k < 2; k++) {
            const a = Math.random() * Math.PI * 2;
            const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 120) - 8;
            spawnCoin(true, {
              x: Math.max(-bound, Math.min(bound, v.x + Math.cos(a) * 14)),
              z: Math.max(-bound, Math.min(bound, v.z + Math.sin(a) * 14))
            });
          }
        }
        this.updateHud(true);
      },

      startValdrisChargeSkill() {
        const v = this.valdris;
        const isExt = typeof isExtremeMode === 'function' && isExtremeMode();
        const hasOrb = Boolean(typeof getActiveElementalOrb === 'function' && getActiveElementalOrb());

        // Pick a Phase-appropriate Interruptible Charge Skill!
        let pool;
        if (v.phase === 1) {
          pool = ['judgement', 'phalanx'];
        } else if (v.phase === 2) {
          pool = ['phalanx', 'avarice', 'emperor_eclipse'];
        } else {
          pool = ['phalanx', 'avarice', 'emperor_eclipse', 'emperor_eclipse'];
        }
        const pick = pool[Math.floor(Math.random() * pool.length)];

        let sk;
        if (pick === 'judgement') {
          sk = {
            id: 'judgement',
            name: 'GILDED JUDGEMENT SLASH',
            icon: '🔥',
            reqKeys: ['Q', 'E', 'R'],
            reqLabel: '[Q], [E], or [R]',
            dur: isExt ? 2.6 : 3.0,
            dmg: isExt ? 142 : 112,
            radius: 34,
            coinDrain: 12,
            colorHex: 0xf59e0b,
            barCls: 'from-amber-300 via-orange-500 to-rose-500',
            allowBurstFallback: false
          };
        } else if (pick === 'phalanx') {
          sk = {
            id: 'phalanx',
            name: 'SOVEREIGN PHALANX BREAKER',
            icon: '⚔️',
            reqKeys: ['Q', 'R'],
            reqLabel: '[Q] BREATH or [R] ONLY',
            dur: isExt ? 2.5 : 2.9,
            dmg: isExt ? 158 : 125,
            radius: 36,
            coinDrain: 15,
            colorHex: 0xf97316,
            barCls: 'from-orange-400 via-red-500 to-rose-600',
            allowBurstFallback: false
          };
        } else if (pick === 'avarice') {
          sk = {
            id: 'avarice',
            name: 'CROWN OF AVARICE CATACLYSM',
            icon: '⚖️',
            reqKeys: ['E', 'R'],
            reqLabel: '[E] ROAR or [R] ONLY',
            dur: isExt ? 2.5 : 2.9,
            dmg: isExt ? 150 : 120,
            radius: 38,
            coinDrain: 30,
            colorHex: 0x38bdf8,
            barCls: 'from-cyan-300 via-sky-500 to-indigo-600',
            allowBurstFallback: false
          };
        } else {
          // EMPEROR'S ECLIPSE: Strictly [R] Element Ultimate ONLY — Lethal Punishment if Missed!
          sk = {
            id: 'emperor_eclipse',
            name: "EMPEROR'S ECLIPSE: GREED DEVOURS ALL",
            icon: '👑',
            reqKeys: hasOrb ? ['R'] : ['Q', 'E'],
            reqLabel: hasOrb ? '[R] ELEMENT ULT ONLY!!' : '[Q] / [E] or BURST (No Orb)',
            dur: isExt ? 3.1 : 3.6,
            dmg: isExt ? 230 : 188,
            radius: 48,
            coinDrain: 45,
            colorHex: 0xe879f9,
            barCls: 'from-fuchsia-400 via-rose-500 to-amber-300',
            allowBurstFallback: !hasOrb
          };
        }
        sk.maxDur = sk.dur;

        // Fair Counterplay Resonance: ensure the required skill is usable before detonation!
        if (typeof player !== 'undefined') {
          const grace = Math.max(0.4, sk.dur - 1.35);
          if (sk.reqKeys.includes('R') && hasOrb && player.dragonElementCd > grace) player.dragonElementCd = grace;
          if (sk.reqKeys.length === 2 && sk.reqKeys.includes('Q') && player.dragonBreathCd > grace) player.dragonBreathCd = grace;
          if (sk.reqKeys.length === 2 && sk.reqKeys.includes('E') && player.dragonRoarCd > grace) player.dragonRoarCd = grace;
        }

        v.state = 'charge';
        v.stateTimer = sk.dur;
        v.chargeSkill = sk;
        v.chargeInterruptMax = sk.allowBurstFallback ? Math.round(v.maxHp * 0.04) : 0;
        v.chargeInterruptHp = v.chargeInterruptMax;

        if (v.chargeDome) {
          v.chargeDome.visible = true;
          const out = v.chargeDome.getObjectByName('vChargeOuter');
          const fil = v.chargeDome.getObjectByName('vChargeFill');
          const orb = v.chargeDome.getObjectByName('vChargeOrb');
          const sc = sk.radius / 25.0;
          if (out) { out.material.color.setHex(sk.colorHex); out.scale.setScalar(sc); }
          if (fil) { fil.material.color.setHex(sk.colorHex); fil.scale.setScalar(0.15); }
          if (orb) orb.material.color.setHex(sk.colorHex);
        }

        if (typeof sound !== 'undefined' && typeof sound.playBossUltCharge === 'function') sound.playBossUltCharge();
        if (typeof showBossCenterWarning === 'function') {
          showBossCenterWarning(sk.icon, `VALDRIS: ${sk.name}!!`, `INTERRUPT NOW WITH ${sk.reqLabel}!`, sk.id === 'emperor_eclipse' ? 'text-fuchsia-300' : 'text-yellow-300', 3.0);
        }
        this.updateHud(true);
      },

      // =========================================================================
      // PHASE 3: SUMMON 2 ELITE ROYAL GUARDS (KILLING A GUARD HEALS VALDRIS +5%!)
      // =========================================================================
      summonPhase3RoyalGuards() {
        const v = this.valdris;
        if (typeof enemiesList === 'undefined' || typeof spawnEnemy !== 'function') return;
        const aliveGuards = enemiesList.filter((e) => e && e.isSecretBossGuard).length;
        if (aliveGuards >= 4) return;

        // 3 Archetypes: Elite Knight (crimson), Elite Archer (black), Elite Mage (spirit_fire / spirit_lightning)
        const archetypes = [
          { type: 'crimson', role: 'ROYAL KNIGHT', icon: '⚔️' },
          { type: 'black', role: 'ROYAL ARCHER', icon: '🏹' },
          { type: Math.random() < 0.5 ? 'spirit_fire' : 'spirit_lightning', role: 'ROYAL MAGE', icon: '🔮' }
        ];
        const chosen = archetypes[Math.floor(Math.random() * archetypes.length)];
        const lv = Math.max(6, (typeof gameState !== 'undefined' ? gameState.level : 6) + 3);
        const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 120) - 10;

        for (let i = 0; i < 2; i++) {
          if (enemiesList.filter((e) => e && e.isSecretBossGuard).length >= 4) break;
          const ang = v.yaw + (i === 0 ? -1.1 : 1.1);
          const gx = Math.max(-bound, Math.min(bound, v.x + Math.cos(ang) * 14));
          const gz = Math.max(-bound, Math.min(bound, v.z + Math.sin(ang) * 14));
          const en = spawnEnemy(chosen.type, { x: gx, z: gz }, { level: lv, isOverleveled: false }, true, false, true);
          if (en) {
            en.isSecretBossGuard = true;
            en.guardRole = chosen.role;
            // Ensure Elite status + unmistakable Golden-Crimson Warning Ring around their feet!
            if (!en.eliteId && typeof ELITE_MODIFIERS !== 'undefined') {
              en.eliteId = ELITE_MODIFIERS[Math.floor(Math.random() * ELITE_MODIFIERS.length)].id;
              if (typeof ensureEnemyEliteAura3D === 'function') ensureEnemyEliteAura3D(en);
            }
            if (en.mesh && typeof THREE !== 'undefined') {
              const warnRing = new THREE.Mesh(
                new THREE.TorusGeometry(1.75, 0.12, 6, 24),
                new THREE.MeshBasicMaterial({ color: 0xfde047 })
              );
              warnRing.rotation.x = Math.PI / 2;
              warnRing.position.y = 0.25;
              en.mesh.add(warnRing);
            }
            if (typeof createShockwaveRing === 'function') {
              createShockwaveRing(gx, (typeof getTerrainHeight === 'function' ? getTerrainHeight(gx, gz) : 0) + 0.5, gz, 0xfacc15, 9);
            }
          }
        }
        if (typeof sound !== 'undefined' && typeof sound.playWarriorSummon === 'function') sound.playWarriorSummon();
        if (typeof showToast === 'function') {
          showToast(`👑 Valdris summoned 2 ELITE ${chosen.icon} ${chosen.role}S! ⚠️ DO NOT KILL THEM (Killing heals Valdris +5% HP)!`, 'warn', true);
        }
      },

      onRoyalGuardKilled(enemy) {
        const v = this.valdris;
        if (this.stage !== 'fight' || !v.active || v.hp <= 0) return;
        this._guardKilledCount++;
        const healAmt = Math.round(v.maxHp * 0.06); // BRUTAL 6% MAX HP HEAL (+300,000 HP)!
        v.hp = Math.min(v.maxHp, v.hp + healAmt);
        if (typeof sound !== 'undefined' && typeof sound.playWitchHeal === 'function') sound.playWitchHeal();
        if (typeof spawnChainLightningArc === 'function' && enemy) {
          spawnChainLightningArc(enemy.x, (enemy.y || 0) + 2, enemy.z, v.x, v.y + 7.5, v.z, 0xfde047);
        }
        if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.2, v.z, 0x34d399, 18);
        if (typeof createParticleBurst === 'function') createParticleBurst(v.x, v.y + 8.0, v.z, 0x34d399, 28, 2.0);
        if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
          spawnFloatingPopup(new THREE.Vector3(v.x, v.y + 15.0, v.z), `👑 GUARD SLAIN! +6% HP (+${healAmt.toLocaleString()})`, '#4ade80');
        }
        if (typeof showToast === 'function') {
          showToast(`⚠️ YOU KILLED A ROYAL GUARD! Valdris absorbed its soul & healed +6% HP (+${healAmt.toLocaleString()})! Dodge guards & focus Valdris!`, 'warn', true);
        }
        this.updateHud(true);
      },

      // =========================================================================
      // WINNING & LOSING CLOSING DIALOGUES -> CUSTOM STORY SLIDESHOWS -> REWARDS!
      // =========================================================================
      onValdrisDefeated() {
        const v = this.valdris;
        v.active = false;
        v.defeated = true;
        this.stage = 'outro_win';
        this.clearEntireArenaForDuel();
        if (v.chargeDome) v.chargeDome.visible = false;
        if (v.stunGroup) v.stunGroup.visible = false;
        if (v.mesh) {
          // Valdris kneels gracefully in defeat beneath the breaking dawn!
          v.mesh.position.y = (typeof getTerrainHeight === 'function' ? getTerrainHeight(v.x, v.z) : 0) - 1.2;
          v.mesh.rotation.x = 0.25;
        }
        if (typeof scene !== 'undefined' && scene) {
          scene.background.setHex(0xd97706); // Warm golden dawn breaking through!
          if (scene.fog) scene.fog.color.setHex(0xfbbf24);
        }
        if (typeof sound !== 'undefined' && typeof sound.playBossDefeat === 'function') sound.playBossDefeat();
        if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 1.5, v.z, 0xfde047, 36);
        if (typeof createParticleBurst === 'function') createParticleBurst(v.x, v.y + 8.0, v.z, 0xfde047, 50, 2.8);
        if (typeof gameState !== 'undefined') {
          gameState.secretBossDefeated = true;
          gameState.modalOpen = true;
        }
        const hud = document.getElementById('secret-boss-hud');
        if (hud) hud.classList.add('hidden');

        const hero = (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'True Monarch';
        this.openDialogue([
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'peaceful',
            text: `Hah... my gilded blade shatters at last. Through fire, ruin, and temptation, your eyes never once burned with hollow greed...`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'peaceful',
            text: `You proved it, ${hero}. You did not conquer the throne for gold — you mastered yourself. My century of torment finally ends in dawn.`
          },
          {
            speaker: `${hero} (Dragon Sovereign)`,
            portrait: 'hero',
            mood: 'peaceful',
            text: `Rest in peace, former King. I will remember your warning forever — the crown serves the kingdom, never greed.`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'peaceful',
            text: `Then rise, Greed Slayer... claim the True Sovereign's blessing and step into the sunrise!`
          }
        ], () => {
          this.stage = 'completed';
          if (v.mesh) v.mesh.visible = false;
          this.clearSunsetEmbers();
          if (typeof triggerVictory === 'function') triggerVictory();
        });
      },

      handleDefeatDuringSecretDuel(reason, onProceedToGameOver) {
        this.stage = 'outro_lose';
        this.valdris.active = false;
        if (this.valdris.chargeDome) this.valdris.chargeDome.visible = false;
        if (this.valdris.stunGroup) this.valdris.stunGroup.visible = false;
        this.clearEntireArenaForDuel();
        const hud = document.getElementById('secret-boss-hud');
        if (hud) hud.classList.add('hidden');
        if (typeof gameState !== 'undefined') gameState.modalOpen = true;

        const hero = (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'Fallen Monarch';
        this.openDialogue([
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'solemn',
            text: `Your wings fold beneath the crimson sun, ${hero}... and see what spills from your shattered scales — nothing but blinding gold.`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'solemn',
            text: `Greed still commands your heart. Had I let you walk back into that palace, you would have become the very phantom standing before you.`
          },
          {
            speaker: 'Sovereign Valdris — The Former King',
            portrait: 'valdris',
            mood: 'fierce',
            text: `Rest in the sunset, successor. Return when your discipline is stronger than your hunger... and I will test you once more.`
          }
        ], () => {
          this.stage = 'completed';
          if (this.valdris.mesh) this.valdris.mesh.visible = false;
          this.clearSunsetEmbers();
          if (typeof onProceedToGameOver === 'function') onProceedToGameOver();
        });
      },

      // =========================================================================
      // PER-FRAME 60 FPS SIMULATION (ALTAR, WHITEOUT, DIALOGUE TYPEWRITER, VALDRIS!)
      // =========================================================================
      update(dt, timeSec) {
        if (this.stage === 'idle' || this.stage === 'completed') return;

        // Animate floating golden sunset embers whenever Sunset is active!
        if (this.sunsetEmbers.length > 0) {
          for (const e of this.sunsetEmbers) {
            e.mesh.position.y += e.vy * dt;
            e.mesh.position.x += Math.sin(timeSec * 1.5 + e.phase) * dt * 1.6;
            e.mesh.rotation.y = timeSec * 2.5 + e.phase;
            if (e.mesh.position.y > 26) e.mesh.position.y = 1.2;
          }
        }

        // Whiteout Flash Transition Tick (ALWAYS ticks above dialogue so white screen NEVER soft-locks!)
        if (this._whiteFlashTimer > 0) {
          this._whiteFlashTimer = Math.max(0, this._whiteFlashTimer - dt);
          const flashEl = document.getElementById('secret-white-flash');
          const elapsed = 2.25 - this._whiteFlashTimer;
          if (flashEl) {
            if (elapsed < 0.45) {
              flashEl.style.opacity = String(Math.min(1, elapsed / 0.45));
            } else if (elapsed < 0.90) {
              flashEl.style.opacity = '1';
              if (!this._whiteFlashTriggeredSwap) {
                this._whiteFlashTriggeredSwap = true;
                this.prepareValdrisEncounterAndOpenIntroDialogue();
              }
            } else {
              const outFrac = Math.max(0, 1 - (elapsed - 0.90) / 1.35);
              flashEl.style.opacity = String(outFrac);
            }
            if (this._whiteFlashTimer <= 0) {
              flashEl.style.opacity = '0';
              flashEl.classList.add('hidden');
            }
          }
          if (this.stage === 'whiteout') return;
        }

        // Dialogue Typewriter Tick
        if (this.dialogue.active) {
          const d = this.dialogue;
          const line = d.lines[d.idx];
          if (line && !d.done) {
            const age = (performance.now() - d.startMs) / 1000;
            const target = Math.min(line.text.length, Math.floor(age * 52));
            if (target !== d.typed) {
              d.typed = target;
              const txtEl = document.getElementById('secret-dlg-text');
              if (txtEl) txtEl.textContent = line.text.slice(0, target);
            }
            if (d.typed >= line.text.length) d.done = true;
          }
          return;
        }

        // Animate 10,000 HP Sealed Gilded Altar (+ Dragon Body-Slam Collision!)
        if (this.stage === 'altar' && this.altar.active && this.altar.mesh) {
          if (typeof player !== 'undefined' && typeof gameState !== 'undefined' && gameState.isDragon && !gameState.modalOpen) {
            this.altar._colCd = Math.max(0, (this.altar._colCd || 0) - dt);
            if (this.altar._colCd <= 0 && Math.hypot(player.x - this.altar.x, player.z - this.altar.z) < 9.0) {
              this.altar._colCd = 0.55;
              const slamDmg = typeof getDragonCollisionDamage === 'function' ? getDragonCollisionDamage() * 4.5 : 85;
              if (typeof sound !== 'undefined' && typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
              this.applyDamage('altar', slamDmg, { fromPlayer: true, label: '🐉 SLAM', color: '#fde047', fxColor: 0xfacc15 });
              if (!this.altar.active) return;
            }
          }
          const core = this.altar.mesh.getObjectByName('altarCore');
          const rA = this.altar.mesh.getObjectByName('altarRingA');
          const rB = this.altar.mesh.getObjectByName('altarRingB');
          if (core) {
            core.position.y = 6.8 + Math.sin(timeSec * 2.8) * 0.65;
            core.rotation.y = timeSec * 1.1;
          }
          if (rA) rA.rotation.z = timeSec * 2.2;
          if (rB) rB.rotation.x = -timeSec * 1.8;
          if (this.altar.hitFlash > 0) {
            this.altar.hitFlash = Math.max(0, this.altar.hitFlash - dt);
            this.altar.mesh.scale.setScalar(1.04);
          } else {
            this.altar.mesh.scale.setScalar(1.0);
          }
          return;
        }

        // Main 3-Phase 1v1 Combat AI for Sovereign Valdris!
        if (this.stage === 'fight' && this.valdris.active) {
          if (typeof gameState !== 'undefined' && (gameState.modalOpen || gameState.gameOver || gameState.victory)) return;
          this.updateValdrisAI(dt, timeSec);
        }
      },

      updateValdrisAI(dt, timeSec) {
        const v = this.valdris;
        const isExt = typeof isExtremeMode === 'function' && isExtremeMode();
        const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 120) - 8;

        // Tick Poison & Burn DoTs on Valdris
        if (v.poisonTimer > 0) {
          v.poisonTimer = Math.max(0, v.poisonTimer - dt);
          v.poisonAccum += dt;
          if (v.poisonAccum >= 1.0) {
            v.poisonAccum -= 1.0;
            this.applyDamage('valdris', Math.max(10, v.poisonDps || 24), { isDot: true, fromPlayer: true });
          }
        }
        if (v.burnTimer > 0) {
          v.burnTimer = Math.max(0, v.burnTimer - dt);
          v.burnAccum += dt;
          const bi = v.burnInterval || 0.5;
          if (v.burnAccum >= bi) {
            v.burnAccum -= bi;
            this.applyDamage('valdris', Math.max(10, v.burnDps || 22), { isDot: true, fromPlayer: true });
          }
        }
        if (!v.active || v.hp <= 0) return;

        const dx = player.x - v.x;
        const dz = player.z - v.z;
        const dist = Math.hypot(dx, dz) || 1;
        const targetYaw = Math.atan2(dx, dz);

        if (v.dragonColCd > 0) v.dragonColCd = Math.max(0, v.dragonColCd - dt);
        if (v.slashSwingTimer > 0) v.slashSwingTimer = Math.max(0, v.slashSwingTimer - dt);
        if (v.rapidHitWindow > 0) {
          v.rapidHitWindow = Math.max(0, v.rapidHitWindow - dt);
          if (v.rapidHitWindow <= 0) v.rapidHitCount = 0;
        }
        if (v.adaptiveArmorTimer > 0) v.adaptiveArmorTimer = Math.max(0, v.adaptiveArmorTimer - dt);

        // Phase 3 Royal Guard Summon Timer (every 11.5s, 2 Elite Guards!)
        if (v.phase >= 3) {
          v.guardSummonCd -= dt;
          if (v.guardSummonCd <= 0) {
            v.guardSummonCd = isExt ? 9.5 : 11.5;
            this.summonPhase3RoyalGuards();
          }
        }

        // STATE MACHINE: STUNNED | CHARGE | BLINK_TELEGRAPH | CHASE
        if (v.state === 'stunned') {
          v.stateTimer -= dt;
          if (v.stunGroup) v.stunGroup.rotation.y = timeSec * 6.0;
          if (v.mesh) {
            v.mesh.rotation.x = 0.22;
            v.mesh.rotation.z = Math.sin(timeSec * 38) * 0.07;
          }
          if (v.stateTimer <= 0) {
            v.state = 'chase';
            if (v.stunGroup) v.stunGroup.visible = false;
            if (v.mesh) { v.mesh.rotation.x = 0; v.mesh.rotation.z = 0; }
            this.updateHud(true);
          }
        } else if (v.state === 'charge' && v.chargeSkill) {
          v.stateTimer -= dt;
          const sk = v.chargeSkill;
          const prog = Math.max(0, Math.min(1, 1 - v.stateTimer / sk.maxDur));
          // Slowly track player heading while raising Greatsword skyward!
          v.yaw = targetYaw;
          if (v.swordPivot) v.swordPivot.rotation.x = -1.25 - prog * 0.45;
          if (v.chargeDome) {
            const fil = v.chargeDome.getObjectByName('vChargeFill');
            const orb = v.chargeDome.getObjectByName('vChargeOrb');
            const baseSc = sk.radius / 25.0;
            if (fil) {
              fil.scale.setScalar((0.15 + prog * 0.85) * baseSc);
              fil.material.opacity = 0.16 + prog * 0.36;
            }
            if (orb) {
              orb.rotation.y = timeSec * 8;
              orb.scale.setScalar(0.8 + prog * 1.5);
            }
          }

          if (v.stateTimer <= 0) {
            // UNINTERRUPTED DETONATION!!
            if (v.chargeDome) v.chargeDome.visible = false;
            if (typeof sound !== 'undefined' && typeof sound.playBossRoar === 'function') sound.playBossRoar();
            if (typeof cameraState !== 'undefined') cameraState.shake = 1.45;
            if (typeof createShockwaveRing === 'function') {
              createShockwaveRing(v.x, v.y + 0.8, v.z, sk.colorHex, sk.radius);
              createShockwaveRing(v.x, v.y + 1.6, v.z, 0xfde047, sk.radius * 0.72);
            }
            if (typeof createParticleBurst === 'function') createParticleBurst(v.x, v.y + 6.0, v.z, sk.colorHex, 42, 2.5);

            // Launch 12 radial gilded blades + 3 targeted sunset meteors on uninterrupted detonation!
            if (typeof spawnEnemyProjectile === 'function') {
              for (let r = 0; r < 12; r++) {
                const a = (r / 12) * Math.PI * 2 + v.yaw;
                spawnEnemyProjectile('valdris_blade', v.x, v.y + 4.5, v.z, Math.sin(a), Math.cos(a), 40);
              }
            }
            if (typeof spawnGroundHazard === 'function') {
              for (let m = 0; m < 3; m++) {
                const ma = (m / 3) * Math.PI * 2 + Math.random();
                spawnGroundHazard({
                  kind: 'valdris_meteor',
                  x: player.x + Math.cos(ma) * (m === 0 ? 1.5 : 9.0),
                  z: player.z + Math.sin(ma) * (m === 0 ? 1.5 : 9.0),
                  radius: 7.2,
                  duration: 0.95,
                  colorHex: 0xf43f5e,
                  dmgDragon: isExt ? 70 : 54,
                  coinFlat: 10,
                  coinPct: 0.05
                });
              }
            }
            if (dist <= sk.radius) {
              if (sk.coinDrain > 0 && typeof modifyCoins === 'function') {
                modifyCoins(-sk.coinDrain);
              }
              if (typeof hurtDragonByBoss === 'function') {
                hurtDragonByBoss(sk.dmg, dx / dist, dz / dist, `Shattered by Valdris's ${sk.name}! Interrupt with ${sk.reqLabel}!`, { ignoreInvuln: sk.id === 'emperor_eclipse' });
              }
            }
            v.state = 'chase';
            v.chargeSkill = null;
            v.chargeCd = v.phase === 3 ? 6.0 : (v.phase === 2 ? 7.5 : 8.8);
            this.updateHud(true);
          }
        } else if (v.state === 'blink_telegraph') {
          v.stateTimer -= dt;
          if (v.blinkMarker) v.blinkMarker.rotation.z = timeSec * 12;
          if (v.stateTimer <= 0) {
            // FLASH-STEP BLINK STRIKE!!
            if (v.blinkMarker && typeof removeAndDispose === 'function') { removeAndDispose(v.blinkMarker); v.blinkMarker = null; }
            if (typeof createParticleBurst === 'function') createParticleBurst(v.x, v.y + 5.5, v.z, 0xfde047, 18, 1.5);
            v.x = v.blinkDestX;
            v.z = v.blinkDestZ;
            v.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(v.x, v.z) : 0;
            v.yaw = Math.atan2(player.x - v.x, player.z - v.z);
            v.slashSwingTimer = 0.45;
            if (typeof sound !== 'undefined' && typeof sound.playSwordSlash === 'function') sound.playSwordSlash();
            if (typeof createShockwaveRing === 'function') createShockwaveRing(v.x, v.y + 0.8, v.z, 0xfacc15, 13);
            const postDist = Math.hypot(player.x - v.x, player.z - v.z) || 1;
            if (postDist < 13.5 && typeof hurtDragonByBoss === 'function') {
              hurtDragonByBoss(v.phase === 3 ? 64 : (v.phase === 2 ? 48 : 38), (player.x - v.x) / postDist, (player.z - v.z) / postDist, "Cut down by Valdris's Flash-Step Sovereign Slash!");
            }
            // Follow-up 5-blade gilded fan!
            if (typeof spawnEnemyProjectile === 'function') {
              for (const off of [-0.42, -0.21, 0, 0.21, 0.42]) {
                const a = v.yaw + off;
                spawnEnemyProjectile('valdris_blade', v.x, v.y + 4.8, v.z, Math.sin(a), Math.cos(a), 42);
              }
            }
            v.state = 'chase';
            v.blinkCd = v.phase === 3 ? 3.5 : (v.phase === 2 ? 4.6 : 7.2);
          }
        } else {
          // CHASE STATE: Relentless Ultra-Fast Sovereign Pursuit + Flash-Steps + Blade Fans + Multi-Meteors!
          const chaseSpd = (v.phase === 3 ? 34.5 : (v.phase === 2 ? 30.0 : 25.5)) * (isExt ? 1.12 : 1.0);
          let diff = targetYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += diff * Math.min(1, dt * 10.5);

          if (dist > 6.5) {
            v.x = Math.max(-bound, Math.min(bound, v.x + (dx / dist) * chaseSpd * dt));
            v.z = Math.max(-bound, Math.min(bound, v.z + (dz / dist) * chaseSpd * dt));
          }

          // Trigger Interruptible Charge Skill!
          v.chargeCd -= dt;
          if (v.chargeCd <= 0) {
            this.startValdrisChargeSkill();
          } else if ((v.blinkCd -= dt) <= 0 && dist > 14) {
            // All-Phase Telegraphed Flash-Step Blink behind/beside player (faster in P2/P3)!
            v.state = 'blink_telegraph';
            v.stateTimer = v.phase === 3 ? 0.50 : 0.58;
            const sideAng = player.yaw + Math.PI + (Math.random() - 0.5) * 0.9;
            v.blinkDestX = Math.max(-bound, Math.min(bound, player.x + Math.sin(sideAng) * 11));
            v.blinkDestZ = Math.max(-bound, Math.min(bound, player.z + Math.cos(sideAng) * 11));
            const by = typeof getTerrainHeight === 'function' ? getTerrainHeight(v.blinkDestX, v.blinkDestZ) : 0;
            if (typeof THREE !== 'undefined' && typeof scene !== 'undefined' && scene) {
              const mk = new THREE.Mesh(
                new THREE.TorusGeometry(4.2, 0.22, 8, 28),
                new THREE.MeshBasicMaterial({ color: 0xfde047 })
              );
              mk.rotation.x = Math.PI / 2;
              mk.position.set(v.blinkDestX, by + 0.45, v.blinkDestZ);
              scene.add(mk);
              v.blinkMarker = mk;
            }
            if (typeof sound !== 'undefined' && typeof sound.playWitchBlink === 'function') sound.playWitchBlink();
          } else {
            // Regular Pressure Attacks: 5/7-Blade Gilded Fans + Multi-Sunset Coin-Meteors!
            v.attackCd -= dt;
            if (v.attackCd <= 0) {
              v.attackCd = (v.phase === 3 ? 1.15 : (v.phase === 2 ? 1.45 : 1.85)) * (isExt ? 0.85 : 1.0);
              v.slashSwingTimer = 0.38;
              if (typeof sound !== 'undefined' && typeof sound.playSwordSlash === 'function') sound.playSwordSlash();
              if (typeof spawnEnemyProjectile === 'function') {
                const fan = v.phase >= 2
                  ? [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54]
                  : [-0.36, -0.18, 0, 0.18, 0.36];
                const bSpd = v.phase === 3 ? 44 : (v.phase === 2 ? 40 : 36);
                for (const off of fan) {
                  const a = targetYaw + off;
                  spawnEnemyProjectile('valdris_blade', v.x, v.y + 5.2, v.z, Math.sin(a), Math.cos(a), bSpd);
                }
              }
              if (typeof spawnGroundHazard === 'function') {
                const mCnt = v.phase === 3 ? 3 : (v.phase === 2 ? 2 : 1);
                for (let m = 0; m < mCnt; m++) {
                  const ma = Math.random() * Math.PI * 2;
                  const mr = m === 0 ? 2.5 : (6.5 + Math.random() * 6.0);
                  spawnGroundHazard({
                    kind: 'valdris_meteor',
                    x: player.x + Math.cos(ma) * mr,
                    z: player.z + Math.sin(ma) * mr,
                    radius: v.phase === 3 ? 7.4 : 6.6,
                    duration: v.phase === 3 ? 0.92 : 1.05,
                    colorHex: 0xf59e0b,
                    dmgDragon: v.phase === 3 ? 62 : (v.phase === 2 ? 48 : 36),
                    coinFlat: 10,
                    coinPct: 0.05
                  });
                }
              }
            }
          }
        }

        // Melee Greatsword Cleave & Dragon Body Slam Collision
        if (dist < 7.8) {
          const nx = dx / dist, nz = dz / dist;
          if (gameState.isDragon && v.dragonColCd <= 0 && typeof getDragonCollisionDamage === 'function') {
            v.dragonColCd = 0.72;
            if (typeof sound !== 'undefined' && typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
            this.applyDamage('valdris', getDragonCollisionDamage(), { label: '🐉 SLAM', color: '#fde047', fxColor: 0xfacc15, fromPlayer: true });
          }
          if (v.state !== 'stunned' && v.state !== 'charge' && typeof hurtDragonByBoss === 'function') {
            v.slashSwingTimer = 0.42;
            hurtDragonByBoss(v.phase === 3 ? 60 : (v.phase === 2 ? 46 : 34), nx, nz, "Struck down by Sovereign Valdris's Gilded Greatsword!");
            if (!gameState.gameOver && typeof applyBurn === 'function') applyBurn(3.5);
          }
        }

        // Update 3D Transform & Smooth Royal Animations
        v.y = (typeof getTerrainHeight === 'function' ? getTerrainHeight(v.x, v.z) : 0) + 0.65 + Math.sin(timeSec * 3.6) * 0.45;
        if (v.mesh) {
          v.mesh.position.set(v.x, v.y, v.z);
          v.mesh.rotation.y = v.yaw;
          if (v.hitFlash > 0) {
            v.hitFlash = Math.max(0, v.hitFlash - dt);
            v.mesh.scale.setScalar(1.06);
          } else {
            v.mesh.scale.setScalar(1.0);
          }
        }
        if (v.crownGroup) {
          v.crownGroup.rotation.y = timeSec * 1.8;
          v.crownGroup.position.y = 12.6 + Math.sin(timeSec * 4.5) * 0.25;
        }
        if (v.auraRing) v.auraRing.rotation.y = -timeSec * (v.phase === 3 ? 3.8 : 2.2);
        if (v.capeMesh) v.capeMesh.rotation.x = 0.24 + Math.sin(timeSec * 6.5) * 0.12;
        if (v.wingsGroup && v.wingsGroup.visible) v.wingsGroup.rotation.y = Math.sin(timeSec * 6.0) * 0.14;
        if (v.swordPivot && v.state !== 'charge') {
          v.swordPivot.rotation.x = v.slashSwingTimer > 0
            ? (-0.8 + (1 - v.slashSwingTimer / 0.45) * 2.0)
            : (0.12 + Math.sin(timeSec * 4.2) * 0.08);
        }

        this.updateHud(false);
      },

      // =========================================================================
      // DEDICATED TOP-CENTER HUD & RADAR MARKER
      // =========================================================================
      updateHud(force = false) {
        const hud = document.getElementById('secret-boss-hud');
        if (!hud) return;

        const showAltar = this.stage === 'altar' && this.altar.active;
        const showValdris = this.stage === 'fight' && this.valdris.active;
        hud.classList.toggle('hidden', !showAltar && !showValdris);
        if (!showAltar && !showValdris) return;

        const nameEl = document.getElementById('secret-boss-name');
        const hpTxtEl = document.getElementById('secret-boss-hp-text');
        const hpBarEl = document.getElementById('secret-boss-hp-bar');
        const subEl = document.getElementById('secret-boss-sub');
        const chWrap = document.getElementById('secret-boss-charge-wrap');
        const chLbl = document.getElementById('secret-boss-charge-label');
        const chTime = document.getElementById('secret-boss-charge-time');
        const chBar = document.getElementById('secret-boss-charge-bar');

        if (showAltar) {
          const pct = Math.max(0, (this.altar.hp / this.altar.maxHp) * 100);
          if (nameEl) nameEl.textContent = '🏛️ ANCIENT GILDED ALTAR — SHATTER THE SEAL';
          if (hpTxtEl) hpTxtEl.textContent = `${Math.ceil(this.altar.hp).toLocaleString()} / ${this.altar.maxHp.toLocaleString()}`;
          if (hpBarEl) {
            hpBarEl.style.width = `${pct}%`;
            hpBarEl.className = 'h-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 transition-all duration-100';
          }
          if (subEl) subEl.textContent = 'Attack the 25,000 HP Altar in the center to awaken the 5,000,000 HP 4th Secret Final Boss!';
          if (chWrap) chWrap.classList.add('hidden');
          return;
        }

        const v = this.valdris;
        const pct = Math.max(0, (v.hp / Math.max(1, v.maxHp)) * 100);
        const phaseNames = {
          1: '👑 VALDRIS P1 — THE GILDED PHANTOM',
          2: '🔥👑 VALDRIS P2 — SOVEREIGN OF RUIN',
          3: '🩸👑 VALDRIS P3 — THE CONSUMED MONARCH'
        };
        if (nameEl) nameEl.textContent = phaseNames[v.phase] || phaseNames[1];
        if (hpTxtEl) hpTxtEl.textContent = `${Math.ceil(v.hp).toLocaleString()} / ${v.maxHp.toLocaleString()}`;
        if (hpBarEl) {
          hpBarEl.style.width = `${pct}%`;
          hpBarEl.className = v.phase === 3
            ? 'h-full bg-gradient-to-r from-rose-600 via-amber-400 to-fuchsia-500 transition-all duration-100'
            : (v.phase === 2
              ? 'h-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 transition-all duration-100'
              : 'h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 transition-all duration-100');
        }
        if (subEl) {
          const aliveG = typeof enemiesList !== 'undefined' ? enemiesList.filter((e) => e && e.isSecretBossGuard).length : 0;
          subEl.textContent = v.phase >= 3
            ? `⚠️ PHASE 3 GUARDS (${aliveG}/4) — DO NOT KILL GUARDS (+6% = +300K HEAL!) • DODGE & INTERRUPT VALDRIS!`
            : (v.phase === 2
              ? '⚡ RAPID FLASH-STEPS, MULTI-METEORS & [Q]/[E]/[R]-ONLY INTERRUPT CHARGES ACTIVE!'
              : '⚔️ 5M HP SOVEREIGN DUEL — Land [Q]/[E]/[R] Interrupts for 4%-6.5% Backlash & 2× Exposed DMG!');
        }

        if (chWrap && chLbl && chTime && chBar) {
          if (v.state === 'charge' && v.chargeSkill) {
            const sk = v.chargeSkill;
            chWrap.classList.remove('hidden');
            chWrap.className = 'mt-1.5 rounded-xl bg-rose-950/95 border-2 border-yellow-300 px-3 py-1.5 animate-pulse';
            chLbl.textContent = `${sk.icon} ${sk.name} — INTERRUPT WITH ${sk.reqLabel}`;
            chTime.textContent = `${Math.max(0, v.stateTimer).toFixed(1)}s`;
            chBar.style.width = `${Math.max(0, Math.min(100, (1 - v.stateTimer / sk.maxDur) * 100))}%`;
            chBar.className = `h-full bg-gradient-to-r ${sk.barCls} transition-all duration-75`;
          } else if (v.state === 'stunned') {
            chWrap.classList.remove('hidden');
            chWrap.className = 'mt-1.5 rounded-xl bg-sky-950/95 border-2 border-cyan-300 px-3 py-1.5';
            chLbl.textContent = '⚡ VALDRIS STUNNED & EXPOSED (WEAKPOINT 2× DMG!!)';
            chTime.textContent = `${Math.max(0, v.stateTimer).toFixed(1)}s`;
            chBar.style.width = `${Math.min(100, (v.stateTimer / 3.6) * 100)}%`;
            chBar.className = 'h-full bg-gradient-to-r from-cyan-300 via-sky-400 to-yellow-300 transition-all duration-75';
          } else {
            chWrap.classList.add('hidden');
          }
        }
      },

      drawOnRadar(ctx, cx, cy, maxR, toRadar) {
        if (!ctx) return;
        const nowT = performance.now() * 0.001;
        if (this.stage === 'altar' && this.altar.active) {
          const p = toRadar(this.altar.x, this.altar.z);
          const s = p.dist > maxR ? maxR / p.dist : 1;
          const x = cx + p.rx * s, y = cy + p.ry * s;
          const sz = 6.5 + Math.sin(nowT * 7) * 1.4;
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(x, y - sz); ctx.lineTo(x + sz, y); ctx.lineTo(x, y + sz); ctx.lineTo(x - sz, y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (this.stage === 'fight' && this.valdris.active) {
          const p = toRadar(this.valdris.x, this.valdris.z);
          const s = p.dist > maxR ? maxR / p.dist : 1;
          const x = cx + p.rx * s, y = cy + p.ry * s;
          ctx.fillStyle = Math.floor(nowT * 8) % 2 === 0 ? '#facc15' : '#f43f5e';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(x, y, 7.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      },

      bindUI() {
        if (this._uiBound) return;
        this._uiBound = true;
        const claimBtn = document.getElementById('btn-secret-claim-prize');
        const proveBtn = document.getElementById('btn-secret-prove-yourself');
        const dlgNext = document.getElementById('btn-secret-dlg-next');
        const dlgSkip = document.getElementById('btn-secret-dlg-skip');
        const dlgBox = document.getElementById('secret-dialogue-box');

        if (claimBtn) claimBtn.addEventListener('click', () => this.declineDuelAndClaimPrize());
        if (proveBtn) proveBtn.addEventListener('click', () => this.acceptDuelAndSpawnAltar());
        if (dlgNext) dlgNext.addEventListener('click', () => this.advanceDialogue());
        if (dlgSkip) dlgSkip.addEventListener('click', () => this.closeDialogue(false));
        if (dlgBox) {
          dlgBox.addEventListener('click', (e) => {
            if (e.target && e.target.closest('button')) return;
            this.advanceDialogue();
          });
        }

        window.addEventListener('keydown', (e) => {
          if (!this.dialogue.active || e.repeat) return;
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            this.advanceDialogue();
          } else if (e.code === 'Escape') {
            e.preventDefault();
            this.closeDialogue(false);
          }
        });
      },

      init() {
        this.bindUI();
      }
    };

    window.SecretBossSystem = SecretBossSystem;
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', () => SecretBossSystem.init(), { once: true });
    } else {
      SecretBossSystem.init();
    }
