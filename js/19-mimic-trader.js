    'use strict';

    /* =========================================================================
       19. MIMIC CHEST ENEMY (HIGH-LOOT AMBUSH) & WANDERING TRADER (8-ITEM SHOP)
           - Disguised Golden Treasure Chests spawn periodically in the meadow
           - Approaching or hitting snaps the Mimic awake with fangs, eyes & tongue!
           - Slaying a Mimic showers Coins, Blue Gems, EXP, Craft Materials & Points!
           - Wandering Trader arrives periodically with beacon, radar icon & alerts
           - Offers 8 curated Items buyable with Coins 🪙 or Blue Gems 💎!
       ========================================================================= */

    const TRADER_CATALOG = [
      {
        id: 'tr_vitality_elixir',
        icon: '🧪',
        name: 'Elixir of Sovereign Vitality',
        tag: 'SUSTAIN',
        tagCls: 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200',
        coinCost: 35,
        gemCost: 4,
        maxStock: 3,
        desc: 'Cleanses ALL debuffs (Poison, Burn, Slow, Stun, Paralyze, Wound) + heals +35% Max Dragon HP (or +18 🪙 & 4s Shield in Worm form)!'
      },
      {
        id: 'tr_wisdom_scroll',
        icon: '📜',
        name: 'Scroll of Instant Ascension',
        tag: 'LEVEL UP',
        tagCls: 'bg-indigo-500/25 border-indigo-400/60 text-indigo-200',
        coinCost: 50,
        gemCost: 5,
        maxStock: 3,
        desc: 'Instantly grants 1 full Level Up (+Worm/Dragon scaling & +0.08% Dragon Gacha odds)!'
      },
      {
        id: 'tr_gem_satchel',
        icon: '💎',
        name: "Smuggler's Gem Satchel",
        tag: 'COINS → GEMS',
        tagCls: 'bg-sky-500/25 border-sky-400/60 text-sky-200',
        coinCost: 45,
        gemCost: null,
        maxStock: 3,
        desc: 'Safely converts Coins directly into +6 Blue Gems 💎 with zero Gacha curse risk!'
      },
      {
        id: 'tr_gold_reserve',
        icon: '🪙',
        name: 'Royal Bullion Reserve',
        tag: 'GEMS → COINS',
        tagCls: 'bg-amber-500/25 border-amber-400/60 text-amber-200',
        coinCost: null,
        gemCost: 4,
        maxStock: 3,
        desc: 'Exchanges Blue Gems for +70 Gold Coins 🪙 instantly — perfect for Forge recipes or beating Debt!'
      },
      {
        id: 'tr_alchemist_crate',
        icon: '🧰',
        name: "Alchemist's Resource Crate",
        tag: 'CRAFTING',
        tagCls: 'bg-orange-500/25 border-orange-400/60 text-orange-200',
        coinCost: 45,
        gemCost: 4,
        maxStock: 3,
        desc: 'Instant Forge bundle: +3 Enemy Materials, +2 Elemental Spirit Materials, +2 Tier Orbs & +1 Special Orb!'
      },
      {
        id: 'tr_overdrive_flask',
        icon: '⚡',
        name: 'Hyper-Overdrive Flask',
        tag: 'ALL BUFFS',
        tagCls: 'bg-yellow-500/25 border-yellow-300/60 text-yellow-200',
        coinCost: 35,
        gemCost: 3,
        maxStock: 2,
        desc: 'Activates 20s Magnet + 20s Turbo Speed + 20s Lucky (2× Coins/XP) + 20s Lightning (2× DMG) all at once!'
      },
      {
        id: 'tr_blind_relic',
        icon: '⚔️',
        name: "Merchant's Blind Relic Box",
        tag: 'RARE+ GEAR',
        tagCls: 'bg-fuchsia-500/25 border-fuchsia-400/60 text-fuchsia-200',
        coinCost: 85,
        gemCost: 8,
        maxStock: 2,
        desc: 'Unlocks 1 guaranteed Rare, Epic, or Legendary Equipment piece immediately (duplicates level up +20%)!'
      },
      {
        id: 'tr_dragonblood_tonic',
        icon: '🐉',
        name: 'Dragonblood Resonance Tonic',
        tag: 'PERMANENT RUN BUFF',
        tagCls: 'bg-rose-500/25 border-rose-400/70 text-rose-200',
        coinCost: 130,
        gemCost: 12,
        maxStock: 1,
        desc: 'Permanent for this run: +65 Max Dragon HP, +8% All DMG & -1.0s Dragon Ult CDs (+4 Gem Pity if Worm)!'
      }
    ];

    const MIMIC_ENEMY_MATS = ['mat_red', 'mat_yellow', 'mat_purple', 'mat_blue', 'mat_orange', 'mat_black', 'mat_salamander', 'mat_crimson'];
    const MIMIC_SPIRIT_MATS = ['mat_spirit_fire', 'mat_spirit_water', 'mat_spirit_wind', 'mat_spirit_earth', 'mat_spirit_lightning'];

    function _safeRemoveMesh(m) {
      if (!m) return;
      if (typeof removeAndDispose === 'function') {
        removeAndDispose(m);
      } else if (typeof scene !== 'undefined' && scene && m.parent) {
        m.parent.remove(m);
      }
    }

    function _randMeadowSpot(minDistFromPlayer = 26, maxDistFromPlayer = 72) {
      const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 120) - 14;
      const px = typeof player !== 'undefined' ? player.x : 0;
      const pz = typeof player !== 'undefined' ? player.z : 0;
      for (let tries = 0; tries < 18; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = minDistFromPlayer + Math.random() * Math.max(8, maxDistFromPlayer - minDistFromPlayer);
        const x = Math.max(-bound, Math.min(bound, px + Math.cos(ang) * dist));
        const z = Math.max(-bound, Math.min(bound, pz + Math.sin(ang) * dist));
        if (Math.hypot(x - px, z - pz) >= Math.min(18, minDistFromPlayer * 0.7)) {
          return { x, z };
        }
      }
      return {
        x: (Math.random() - 0.5) * bound * 1.4,
        z: (Math.random() - 0.5) * bound * 1.4
      };
    }

    const MimicTraderSystem = {
      mimics: [],
      mimicSpawnTimer: 36.0,
      _mimicSeq: 1,

      trader: {
        active: false,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        mesh: null,
        timeLeft: 0,
        nextArrivalTimer: 52.0,
        warned15s: false,
        stock: {},
        shopOpen: false,
        visitNumber: 0
      },

      // Permanent run bonuses purchased from Dragonblood Resonance Tonic
      runBonuses: {
        dragonHpBonus: 0,
        allDmgMult: 0,
        ultCdrSec: 0
      },

      _hooksInstalled: false,
      _lastPromptKey: '',

      isInSecretDuel() {
        return Boolean(
          typeof window !== 'undefined' &&
          window.SecretBossSystem &&
          window.SecretBossSystem.stage &&
          window.SecretBossSystem.stage !== 'idle' &&
          window.SecretBossSystem.stage !== 'completed'
        );
      },

      isShopOpen() {
        return Boolean(this.trader.shopOpen);
      },

      isPlayerNearTrader() {
        if (!this.trader.active || typeof player === 'undefined') return false;
        return Math.hypot(player.x - this.trader.x, player.z - this.trader.z) <= 12.5;
      },

      reset() {
        this.clearMimics();
        this.despawnTrader(true);
        this.mimicSpawnTimer = 34.0 + Math.random() * 12.0;
        this.trader.nextArrivalTimer = 48.0 + Math.random() * 14.0;
        this.trader.visitNumber = 0;
        this.runBonuses.dragonHpBonus = 0;
        this.runBonuses.allDmgMult = 0;
        this.runBonuses.ultCdrSec = 0;
        this._lastPromptKey = '';
        this.updatePromptUI();
      },

      clearForDuel() {
        this.clearMimics();
        this.despawnTrader(true);
      },

      clearMimics() {
        for (const m of this.mimics) {
          if (m && m.mesh) _safeRemoveMesh(m.mesh);
        }
        this.mimics.length = 0;
      },

      // =========================================================================
      // PART 1: 3D MIMIC CHEST MONSTER (DISGUISED -> CHOMPING AMBUSH -> MASSIVE LOOT)
      // =========================================================================
      buildMimicMesh() {
        const root = new THREE.Group();

        const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.62, metalness: 0.12 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.42, roughness: 0.25, metalness: 0.82 });
        const darkMawMat = new THREE.MeshBasicMaterial({ color: 0x1c0512 });
        const toothMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa21caf, emissiveIntensity: 0.45, roughness: 0.35 });

        // Base Chest Box
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.55, 2.0), woodMat);
        body.position.y = 1.05;
        body.castShadow = true;
        root.add(body);

        // Decorative Gold Trim Bands on Base
        for (const sx of [-1.05, 1.05]) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.62, 2.08), goldMat);
          band.position.set(sx, 1.05, 0);
          root.add(band);
        }
        const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.20), goldMat);
        lockPlate.position.set(0, 1.48, 1.04);
        lockPlate.name = 'mimicLock';
        root.add(lockPlate);

        // Dark Inner Maw + Lower Row of Sharp Fangs (Hidden until Lid Opens!)
        const mawInterior = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.25, 1.75), darkMawMat);
        mawInterior.position.set(0, 1.82, 0);
        root.add(mawInterior);

        const monsterParts = new THREE.Group();
        monsterParts.name = 'mimicMonsterParts';
        monsterParts.visible = false;

        // Lower Fangs
        for (let t = -2; t <= 2; t++) {
          const fang = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 4), toothMat);
          fang.position.set(t * 0.48, 2.02, 0.84);
          monsterParts.add(fang);
        }
        // Two Glowing Crimson Predator Eyes inside the dark throat
        for (const ex of [-0.56, 0.56]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), eyeMat);
          eye.position.set(ex, 2.38, 0.35);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          pupil.position.set(ex, 2.38, 0.56);
          monsterParts.add(eye, pupil);
        }
        // Thrashing Purple Tongue
        const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 1.85), tongueMat);
        tongue.position.set(0, 2.02, 1.25);
        tongue.rotation.x = 0.24;
        tongue.name = 'mimicTongue';
        monsterParts.add(tongue);

        // 4 Scurrying Spider-Chest Legs (Pop out on Awakening!)
        const legs = [];
        const legCoords = [
          [-1.35, 0.65, 0.72], [1.35, 0.65, 0.72],
          [-1.35, 0.65, -0.72], [1.35, 0.65, -0.72]
        ];
        legCoords.forEach(([lx, ly, lz], idx) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.15, 6), woodMat);
          leg.position.set(lx, ly, lz);
          leg.rotation.z = lx < 0 ? 0.42 : -0.42;
          leg.name = `mimicLeg_${idx}`;
          monsterParts.add(leg);
          legs.push(leg);
        });
        root.add(monsterParts);

        // Hinged Chest Lid (Hinged at back edge z = -1.0, y = 1.82)
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 1.82, -1.0);
        lidPivot.name = 'mimicLidPivot';

        const lidMain = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.82, 2.04), woodMat);
        lidMain.position.set(0, 0.41, 1.0);
        lidMain.castShadow = true;
        lidPivot.add(lidMain);

        for (const sx of [-1.05, 1.05]) {
          const lBand = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.88, 2.10), goldMat);
          lBand.position.set(sx, 0.41, 1.0);
          lidPivot.add(lBand);
        }

        // Upper Row of Hanging Fangs attached to Lid
        const upperFangs = new THREE.Group();
        upperFangs.name = 'mimicUpperFangs';
        upperFangs.visible = false;
        for (let t = -2; t <= 2; t++) {
          const uf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.54, 4), toothMat);
          uf.rotation.x = Math.PI;
          uf.position.set(t * 0.48, -0.18, 1.86);
          upperFangs.add(uf);
        }
        lidPivot.add(upperFangs);
        root.add(lidPivot);

        // Tempting Ground Halo (Gold while disguised -> Crimson once awakened!)
        const groundRing = new THREE.Mesh(
          new THREE.RingGeometry(2.3, 2.75, 28),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
        );
        groundRing.rotation.x = -Math.PI / 2;
        groundRing.position.y = 0.20;
        groundRing.name = 'mimicGroundRing';
        root.add(groundRing);

        // Crisp 3D Floating Label & HP Bar Sprite
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 320;
        labelCanvas.height = 84;
        const labelTex = new THREE.CanvasTexture(labelCanvas);
        const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false }));
        labelSprite.position.set(0, 4.3, 0);
        labelSprite.scale.set(5.4, 1.45, 1);
        root.add(labelSprite);

        return { root, lidPivot, monsterParts, upperFangs, groundRing, lockPlate, tongue, legs, labelCanvas, labelTex };
      },

      updateMimicLabel(m) {
        if (!m || !m.labelCanvas || !m.labelTex) return;
        const ctx = m.labelCanvas.getContext('2d');
        ctx.clearRect(0, 0, 320, 84);
        ctx.textAlign = 'center';

        if (!m.awakened) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.beginPath();
          ctx.roundRect(42, 16, 236, 42, 14);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = 'bold 21px Fredoka, Nunito, sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('🧰 MYSTERY CHEST', 160, 44);
        } else {
          ctx.fillStyle = 'rgba(30, 8, 18, 0.88)';
          ctx.beginPath();
          ctx.roundRect(18, 6, 284, 72, 14);
          ctx.fill();
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.font = 'bold 21px Fredoka, Nunito, sans-serif';
          ctx.fillStyle = '#fda4af';
          ctx.fillText(`😈 MIMIC Lv.${m.level}`, 160, 32);

          const pct = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(36, 44, 248, 20);
          ctx.fillStyle = pct > 0.35 ? '#f43f5e' : '#facc15';
          ctx.fillRect(36, 44, Math.round(248 * pct), 20);
          ctx.strokeStyle = '#fecdd3';
          ctx.lineWidth = 2;
          ctx.strokeRect(36, 44, 248, 20);

          ctx.font = 'bold 14px Nunito, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${Math.ceil(m.hp)} / ${m.maxHp}`, 160, 59);
        }
        m.labelTex.needsUpdate = true;
      },

      spawnMimic() {
        if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
        const maxMimics = (typeof getActiveCoopPlayerCount === 'function' && getActiveCoopPlayerCount() >= 2) ? 3 : 2;
        if (this.mimics.length >= maxMimics) return;

        const spot = _randMeadowSpot(28, 78);
        const y = typeof getTerrainHeight === 'function' ? getTerrainHeight(spot.x, spot.z) : 0;
        const lv = Math.max(1, Math.floor((typeof gameState !== 'undefined' ? gameState.level : 1) + 2));
        const ts = typeof getTimeDifficultyScale === 'function' ? getTimeDifficultyScale() : { hpMult: 1.0, speedMult: 1.0 };
        const isDrag = Boolean(typeof gameState !== 'undefined' && gameState.isDragon);
        // Balanced mini-boss HP: exciting 6-10s fight in Worm form, snappy 3-5s fight in Dragon form
        const baseHp = isDrag
          ? Math.round((360 + lv * 42) * Math.min(3.5, ts.hpMult))
          : Math.round((26 + lv * 7.5) * Math.pow(1.10, Math.max(0, lv - 1)) * Math.min(3.0, ts.hpMult));

        const parts = this.buildMimicMesh();
        parts.root.position.set(spot.x, y, spot.z);
        parts.root.rotation.y = Math.random() * Math.PI * 2;
        scene.add(parts.root);

        const mimic = {
          id: 'mimic_' + (this._mimicSeq++),
          x: spot.x,
          y,
          z: spot.z,
          vx: 0,
          vz: 0,
          yaw: parts.root.rotation.y,
          level: lv,
          hp: baseHp,
          maxHp: baseHp,
          radius: 2.35,
          speed: (7.8 + Math.min(4.2, lv * 0.25)) * Math.min(1.45, ts.speedMult),
          awakened: false,
          stunnedTimer: 0,
          hitFlash: 0,
          attackCd: 2.2,
          lungeTimer: 0,
          colCd: 0,
          life: 135.0,
          mesh: parts.root,
          lidPivot: parts.lidPivot,
          monsterParts: parts.monsterParts,
          upperFangs: parts.upperFangs,
          groundRing: parts.groundRing,
          lockPlate: parts.lockPlate,
          tongue: parts.tongue,
          legs: parts.legs,
          labelCanvas: parts.labelCanvas,
          labelTex: parts.labelTex
        };

        this.updateMimicLabel(mimic);
        this.mimics.push(mimic);

        if (typeof createShockwaveRing === 'function') createShockwaveRing(spot.x, y + 0.4, spot.z, 0xfacc15, 7.5);
        if (typeof createParticleBurst === 'function') createParticleBurst(spot.x, y + 1.4, spot.z, 0xfde047, 16, 1.3);
        if (typeof showToast === 'function') {
          showToast('🧰 A mysterious Golden Treasure Chest appeared in the meadow! Check your Radar (🟨)!', 'info');
        }
      },

      awakenMimic(m) {
        if (!m || m.awakened) return;
        m.awakened = true;
        m.life = 120.0;
        if (m.monsterParts) m.monsterParts.visible = true;
        if (m.upperFangs) m.upperFangs.visible = true;
        if (m.lockPlate) m.lockPlate.visible = false;
        if (m.groundRing && m.groundRing.material) m.groundRing.material.color.setHex(0xf43f5e);
        this.updateMimicLabel(m);

        if (typeof sound !== 'undefined') {
          if (typeof sound.playBossRoar === 'function') sound.playBossRoar();
          else if (typeof sound.playPlayerHurt === 'function') sound.playPlayerHurt();
        }
        if (typeof cameraState !== 'undefined') cameraState.shake = Math.max(cameraState.shake || 0, 0.72);
        if (typeof createShockwaveRing === 'function') createShockwaveRing(m.x, m.y + 0.5, m.z, 0xf43f5e, 11.5);
        if (typeof createParticleBurst === 'function') createParticleBurst(m.x, m.y + 2.0, m.z, 0xf43f5e, 24, 1.6);
        if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
          spawnFloatingPopup(new THREE.Vector3(m.x, m.y + 3.8, m.z), "🧰😈 IT'S A MIMIC!!", '#fda4af');
        }
        if (typeof showToast === 'function') {
          showToast('😈 AMBUSH! The Treasure Chest is a MIMIC! Slay it for HUGE Coins, Gems & Materials!', 'warn');
        }
      },

      getMimicAimTargets() {
        return this.mimics.map((m) => ({ x: m.x, z: m.z, bonus: m.awakened ? -5 : 2 }));
      },

      damageMimicById(mimicId, rawDmg, knockX = 0, knockZ = 0, opts = {}) {
        const m = this.mimics.find((x) => x && x.id === mimicId);
        if (m) this.damageMimic(m, rawDmg, knockX, knockZ, opts);
      },

      damageMimic(m, rawDmg, knockX = 0, knockZ = 0, opts = {}) {
        if (!m || m.hp <= 0) return;
        const coop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        if (!opts._fromNetwork && coop && !coop.isHost) {
          m.hitFlash = 0.14;
          if (!opts.isDot) {
            if (typeof sound !== 'undefined' && typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
            if (typeof createParticleBurst === 'function') createParticleBurst(m.x, m.y + 1.8, m.z, 0xfacc15, 7, 1.0);
            if (typeof window !== 'undefined' && window.ComboMeterSystem && typeof window.ComboMeterSystem.onPlayerAttackHit === 'function') {
              window.ComboMeterSystem.onPlayerAttackHit({ isBoss: false, isCrit: Boolean(opts.isCrit) });
            }
          }
          coop.sendToHost({
            type: 'coop_dmg_mimic',
            mimicId: m.id,
            dmg: Math.max(1, Number(rawDmg) || 1),
            knockX: Number(knockX) || 0,
            knockZ: Number(knockZ) || 0,
            stunSec: Number(opts.stunSec) || 0,
            isDragonAttack: Boolean(opts.isDragonAttack),
            isCrit: Boolean(opts.isCrit)
          });
          return;
        }
        if (!m.awakened) this.awakenMimic(m);

        let dmg = Math.max(1, Number(rawDmg) || 1);
        if (opts.isDragonAttack && typeof DRAGON_VS_ENEMY_DMG_MULT !== 'undefined') {
          dmg = Math.max(1, dmg * Math.min(0.45, DRAGON_VS_ENEMY_DMG_MULT * 1.9));
        }

        m.hp -= dmg;
        m.hitFlash = 0.14;
        m.vx += knockX * 7.5;
        m.vz += knockZ * 7.5;
        if (opts.stunSec) m.stunnedTimer = Math.max(m.stunnedTimer || 0, opts.stunSec);

        if (!opts.isDot) {
          if (typeof sound !== 'undefined' && typeof sound.playHitEnemy === 'function') sound.playHitEnemy();
          if (typeof createParticleBurst === 'function') createParticleBurst(m.x, m.y + 1.8, m.z, 0xfacc15, 7, 1.0);
          if (typeof window !== 'undefined' && window.ComboMeterSystem && typeof window.ComboMeterSystem.onPlayerAttackHit === 'function') {
            window.ComboMeterSystem.onPlayerAttackHit({ isBoss: false, isCrit: Boolean(opts.isCrit) });
          }
        }

        if (m.hp <= 0) {
          this.killMimic(m);
        } else {
          this.updateMimicLabel(m);
        }
      },

      damageMimicsInRadius(cx, cz, radius, rawDmg, opts = {}) {
        for (let i = this.mimics.length - 1; i >= 0; i--) {
          const m = this.mimics[i];
          const dx = m.x - cx;
          const dz = m.z - cz;
          const d = Math.hypot(dx, dz);
          if (d <= radius + m.radius) {
            this.damageMimic(m, rawDmg, dx / (d || 1), dz / (d || 1), opts);
          }
        }
      },

      killMimic(m) {
        const idx = this.mimics.indexOf(m);
        if (idx >= 0) this.mimics.splice(idx, 1);
        const mx = m.x, my = m.y, mz = m.z;
        _safeRemoveMesh(m.mesh);

        if (typeof sound !== 'undefined') {
          if (typeof sound.playChestOpen === 'function') sound.playChestOpen('legendary');
          if (typeof sound.playGemGain === 'function') sound.playGemGain();
        }
        if (typeof cameraState !== 'undefined') cameraState.shake = Math.max(cameraState.shake || 0, 0.85);
        if (typeof createShockwaveRing === 'function') {
          createShockwaveRing(mx, my + 0.5, mz, 0xfacc15, 14);
          createShockwaveRing(mx, my + 1.0, mz, 0x38bdf8, 10);
        }
        if (typeof createParticleBurst === 'function') {
          createParticleBurst(mx, my + 2.0, mz, 0xfacc15, 30, 1.9);
          createParticleBurst(mx, my + 2.2, mz, 0x38bdf8, 22, 1.7);
        }

        // 1. MASSIVE COIN FOUNTAIN (+20%): 7 Big Coins (35) + 23 Small Coins (23) = 58+ Base Coins!
        if (typeof spawnCoin === 'function') {
          for (let b = 0; b < 7; b++) {
            const ang = (b / 7) * Math.PI * 2;
            spawnCoin(true, { x: mx + Math.cos(ang) * 3.4, z: mz + Math.sin(ang) * 3.4 });
          }
          for (let c = 0; c < 23; c++) {
            const ang = (c / 23) * Math.PI * 2 + Math.random() * 0.25;
            const spd = 5.5 + Math.random() * 4.5;
            spawnCoin(false, { x: mx, y: my + 1.4, z: mz }, { vx: Math.cos(ang) * spd, vy: 9.0 + Math.random() * 3.5, vz: Math.sin(ang) * spd });
          }
        }

        // 2. COLLECTIBLE BLUE GEM SHOWER: 6 Physical Diamonds (+6 💎)!
        if (typeof spawnMapDiamond === 'function') {
          for (let g = 0; g < 6; g++) {
            const ang = (g / 6) * Math.PI * 2 + 0.3;
            const spd = 5.0 + Math.random() * 4.2;
            spawnMapDiamond(
              { x: mx, y: my + 1.5, z: mz },
              { vx: Math.cos(ang) * spd, vy: 10.5 + Math.random() * 3.0, vz: Math.sin(ang) * spd },
              null,
              { fromEnemyDrop: true }
            );
          }
        }

        // 3. BIG EXP + CRAFTING RESOURCE JACKPOT!
        const expReward = Math.round(140 + m.level * 20);
        if (typeof gainPlayerExp === 'function') gainPlayerExp(expReward);

        const gainedTags = [];
        if (typeof addMaterial === 'function') {
          for (let i = 0; i < 3; i++) {
            const id = MIMIC_ENEMY_MATS[Math.floor(Math.random() * MIMIC_ENEMY_MATS.length)];
            addMaterial(id, 1);
          }
          for (let i = 0; i < 2; i++) {
            const sid = MIMIC_SPIRIT_MATS[Math.floor(Math.random() * MIMIC_SPIRIT_MATS.length)];
            addMaterial(sid, 1);
          }
          addMaterial('orb_strong', 2);
          addMaterial('orb_spirit', 1);
          addMaterial('orb_special', 1);
          gainedTags.push('+9 Craft Mats & Orbs');
        }

        // 4. BONUS POWER-UP + CLASS PROGRESS + RUN POINTS!
        if (typeof spawnPowerup === 'function') spawnPowerup();
        if (typeof recordClassProgress === 'function') recordClassProgress('kills', 2);
        if (typeof window !== 'undefined' && window.RubyMetaSystem && typeof window.RubyMetaSystem.addRunPoints === 'function') {
          window.RubyMetaSystem.addRunPoints(450, '🧰 MIMIC JACKPOT');
        }

        if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
          spawnFloatingPopup(new THREE.Vector3(mx, my + 3.4, mz), `🧰💥 MIMIC SLAIN! +58 🪙 • +6 💎 • +${expReward} XP!`, '#fde047');
        }
        if (typeof showToast === 'function') {
          showToast(`🧰💰 MIMIC DEFEATED! Dropped 7 Big Coins, 23 Coins, 6 Blue Gems 💎, ${gainedTags.join(', ')} & +${expReward} XP!`, 'success');
        }
      },

      updateMimics(dt, timeSec, paused) {
        const coop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const isCoopClient = Boolean(coop && !coop.isHost);
        const isDownedLocal = Boolean(coop && (coop.myDowned || coop.matchEnded));

        if (!isCoopClient && !paused && !this.isInSecretDuel()) {
          this.mimicSpawnTimer -= dt;
          if (this.mimicSpawnTimer <= 0) {
            this.mimicSpawnTimer = 58.0 + Math.random() * 20.0;
            this.spawnMimic();
          }
        }

        const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 120) - 6;
        for (let i = this.mimics.length - 1; i >= 0; i--) {
          const m = this.mimics[i];
          if (!m) continue;

          if (!isCoopClient && !paused) {
            m.life -= dt;
            if (m.life <= 0) {
              _safeRemoveMesh(m.mesh);
              this.mimics.splice(i, 1);
              continue;
            }
          }

          const dx = player.x - m.x;
          const dz = player.z - m.z;
          const dist = Math.hypot(dx, dz) || 1;

          // Check incoming player projectiles colliding with Mimic (both disguised & awakened!)
          if (!paused && typeof playerProjectiles !== 'undefined') {
            for (let pi = playerProjectiles.length - 1; pi >= 0; pi--) {
              const p = playerProjectiles[pi];
              if (!p) continue;
              if (p.hitSet && p.hitSet.has(m)) continue;
              if (Math.hypot(p.x - m.x, p.z - m.z) < m.radius + (p.radius || 1.0)) {
                const spd = Math.hypot(p.vx, p.vz) || 1;
                this.damageMimic(m, p.damage, p.vx / spd, p.vz / spd, {
                  isCrit: Boolean(p.isCrit),
                  isDragonAttack: Boolean(p.isFire)
                });
                if (p.pierceLeft > 0) {
                  p.pierceLeft -= 1;
                  if (p.hitSet) p.hitSet.add(m);
                } else {
                  _safeRemoveMesh(p.mesh);
                  playerProjectiles.splice(pi, 1);
                }
                if (m.hp <= 0) break;
              }
            }
          }
          if (m.hp <= 0) continue;

          // Check Dragon Body Slam collision against Mimic!
          if (!paused && m.colCd > 0) m.colCd = Math.max(0, m.colCd - dt);
          if (!paused && typeof gameState !== 'undefined' && gameState.isDragon && dist < m.radius + 3.0 && m.colCd <= 0) {
            m.colCd = 0.55;
            const slamDmg = typeof getDragonCollisionDamage === 'function' ? getDragonCollisionDamage() * 2.4 : 45;
            if (typeof sound !== 'undefined' && typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
            this.damageMimic(m, slamDmg, -dx / dist, -dz / dist, { isDragonAttack: true });
            if (m.hp <= 0) continue;
          }

          if (!m.awakened) {
            // Subtle tempting sparkle & nervous lid jitter when player gets within 18m!
            if (m.groundRing) {
              const sc = 0.94 + Math.sin(timeSec * 4.5) * 0.08;
              m.groundRing.scale.setScalar(sc);
            }
            if (m.lidPivot) {
              m.lidPivot.rotation.x = dist < 18 ? -(0.04 + Math.abs(Math.sin(timeSec * 14)) * 0.14) : 0;
            }
            if (!isCoopClient && !paused) {
              const nearP = (coop && typeof coop.getNearestLivingPlayer === 'function') ? coop.getNearestLivingPlayer(m.x, m.z) : player;
              if (Math.hypot(nearP.x - m.x, nearP.z - m.z) < 8.5) this.awakenMimic(m);
            }
          } else {
            // AWAKENED MIMIC AI: Host runs chase & spit; Client interpolates smoothly & checks local melee chomp!
            if (!paused) {
              if (isCoopClient) {
                if (typeof m.netTargetX === 'number') {
                  const lk = Math.min(1, dt * 12);
                  m.x = THREE.MathUtils.lerp(m.x, m.netTargetX, lk);
                  m.z = THREE.MathUtils.lerp(m.z, m.netTargetZ, lk);
                  let yd = (m.netTargetYaw || 0) - m.yaw;
                  while (yd > Math.PI) yd -= Math.PI * 2;
                  while (yd < -Math.PI) yd += Math.PI * 2;
                  m.yaw += yd * lk;
                }
              } else if (m.stunnedTimer > 0) {
                m.stunnedTimer = Math.max(0, m.stunnedTimer - dt);
              } else {
                const targetP = (coop && typeof coop.getNearestLivingPlayer === 'function') ? coop.getNearestLivingPlayer(m.x, m.z) : player;
                const tdx = targetP.x - m.x, tdz = targetP.z - m.z;
                const tdist = Math.hypot(tdx, tdz) || 1;
                const targetYaw = Math.atan2(tdx, tdz);
                let diff = targetYaw - m.yaw;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                m.yaw += diff * Math.min(1, dt * 8.0);

                // Chase nearest living player
                const moveSpd = m.lungeTimer > 0 ? m.speed * 1.55 : m.speed;
                if (m.lungeTimer > 0) m.lungeTimer = Math.max(0, m.lungeTimer - dt);
                if (tdist > 2.2) {
                  m.x += (tdx / tdist) * moveSpd * dt;
                  m.z += (tdz / tdist) * moveSpd * dt;
                }

                // Periodic Cursed Coin Spit + Chomp Lunge
                m.attackCd -= dt;
                if (m.attackCd <= 0 && tdist < 34) {
                  m.attackCd = 2.65;
                  m.lungeTimer = 0.55;
                  if (typeof spawnEnemyProjectile === 'function') {
                    for (const off of [-0.24, 0, 0.24]) {
                      const ang = targetYaw + off;
                      spawnEnemyProjectile('mimic_coin', m.x, m.y + 1.8, m.z, Math.sin(ang), Math.cos(ang), 24);
                    }
                  }
                  if (typeof sound !== 'undefined' && typeof sound.playCoin === 'function') sound.playCoin();
                }
              }

              // Melee Chomp Contact Damage (never hits Downed/post-match players!)
              if (!isDownedLocal && m.stunnedTimer <= 0 && dist < m.radius + (gameState.isDragon ? 2.6 : 1.05) && player.invulnTimer <= 0) {
                  const nx = dx / dist, nz = dz / dist;
                  if (gameState.isDragon) {
                    if (typeof hurtDragonByEnemy === 'function') {
                      hurtDragonByEnemy('orange', false, null, nx, nz, { label: '🧰 MIMIC CHOMP!', fxColor: 0xf43f5e, popupColor: '#fda4af' });
                    }
                  } else if (typeof calculateCoinDamage === 'function') {
                    const cDmg = calculateCoinDamage(6, 0.04);
                    const loss = typeof tryTriggerIronAegis === 'function' ? tryTriggerIronAegis(cDmg.total).amount : cDmg.total;
                    if (typeof recordClassProgress === 'function') recordClassProgress('damage_taken', loss);
                    player.invulnTimer = 0.72 + ((typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses().invulnBonus : 0) || 0);
                    player.vx += nx * 15;
                    player.vz += nz * 15;
                    if (typeof triggerScreenShake === 'function') triggerScreenShake(0.7, true);
                    if (typeof sound !== 'undefined' && typeof sound.playPlayerHurt === 'function') sound.playPlayerHurt();
                    if (typeof createParticleBurst === 'function') createParticleBurst(player.x, player.y + 1.2, player.z, 0xf43f5e, 12, 1.1);
                    if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
                      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.3, player.z), `-${loss} 🪙 MIMIC CHOMP!`, '#fda4af');
                    }
                    if (typeof modifyCoins === 'function') modifyCoins(-loss);
                  }
                }

              if (!isCoopClient) {
                // Apply knockback velocity decay (Host-authoritative)
                m.x = Math.max(-bound, Math.min(bound, m.x + m.vx * dt));
                m.z = Math.max(-bound, Math.min(bound, m.z + m.vz * dt));
              }
              m.vx *= Math.max(0, 1 - dt * 8);
              m.vz *= Math.max(0, 1 - dt * 8);
            }

            // Chomping Lid, Thrashing Tongue & Hopping Legs Animation
            const hopY = m.stunnedTimer > 0 ? 0 : Math.abs(Math.sin(timeSec * 10.5)) * 0.72;
            m.y = (typeof getTerrainHeight === 'function' ? getTerrainHeight(m.x, m.z) : 0);
            m.mesh.position.set(m.x, m.y + hopY, m.z);
            m.mesh.rotation.y = m.yaw;

            if (m.lidPivot) {
              m.lidPivot.rotation.x = m.stunnedTimer > 0 ? -0.95 : -(0.35 + Math.abs(Math.sin(timeSec * 12)) * 0.72);
            }
            if (m.tongue) {
              m.tongue.rotation.y = Math.sin(timeSec * 16) * 0.35;
            }
            if (m.legs) {
              m.legs.forEach((leg, li) => {
                leg.rotation.x = Math.sin(timeSec * 14 + li * 1.6) * 0.45;
              });
            }
          }

          if (m.hitFlash > 0) {
            m.hitFlash = Math.max(0, m.hitFlash - dt);
            m.mesh.scale.setScalar(1.09);
          } else {
            m.mesh.scale.setScalar(1.0);
          }
        }
      },

      // =========================================================================
      // PART 2: WANDERING TRADER (3D CARAVAN NPC + 8-ITEM COIN/GEM SHOP!)
      // =========================================================================
      buildTraderMesh() {
        const g = new THREE.Group();
        const cloakMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55, metalness: 0.15 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.8 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 });
        const packMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });

        // Hovering Ornate Merchant Carpet
        const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 3.2), new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.6 }));
        rug.position.y = 0.28;
        g.add(rug);
        const rugTrim = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.12, 3.45), trimMat);
        rugTrim.position.y = 0.24;
        g.add(rugTrim);

        // Tall Towering Cyan-Gold Sky Beacon Pillar (Visible from across the meadow!)
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 1.35, 38, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
        );
        beacon.position.y = 19.0;
        beacon.name = 'traderBeacon';
        g.add(beacon);

        // Ground Trade Interaction Circle (11m radius indicator)
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(10.4, 11.2, 42),
          new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.22;
        ring.name = 'traderRing';
        g.add(ring);

        const innerGlow = new THREE.Mesh(
          new THREE.CircleGeometry(10.5, 36),
          new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.10, side: THREE.DoubleSide })
        );
        innerGlow.rotation.x = -Math.PI / 2;
        innerGlow.position.y = 0.18;
        g.add(innerGlow);

        // Merchant Body Group (Floats gently above carpet)
        const npc = new THREE.Group();
        npc.name = 'traderNpc';
        npc.position.y = 0.45;

        const robe = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 10), cloakMat);
        robe.position.y = 1.65;
        robe.castShadow = true;
        npc.add(robe);

        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.14, 8, 18), trimMat);
        sash.rotation.x = Math.PI / 2;
        sash.position.y = 1.6;
        npc.add(sash);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), skinMat);
        head.position.y = 3.55;
        npc.add(head);

        // Glowing Friendly Eyes
        for (const ex of [-0.24, 0.24]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
          eye.position.set(ex, 3.60, 0.58);
          npc.add(eye);
        }

        // Wide Merchant Hat + Gold Feather
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.14, 18), cloakMat);
        brim.position.y = 4.05;
        const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 14), cloakMat);
        hatTop.position.set(0, 4.72, -0.06);
        hatTop.rotation.x = -0.14;
        const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.10, 6, 18), trimMat);
        hatBand.rotation.x = Math.PI / 2;
        hatBand.position.y = 4.14;
        npc.add(brim, hatTop, hatBand);

        // Oversized Treasure Backpack overflowing with Blue Gems & Gold!
        const pack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.85, 1.05), packMat);
        pack.position.set(0, 2.2, -1.05);
        npc.add(pack);
        const packGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        packGem.position.set(-0.38, 3.25, -1.05);
        const packCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 12), trimMat);
        packCoin.rotation.x = Math.PI / 2;
        packCoin.position.set(0.38, 3.22, -1.05);
        npc.add(packGem, packCoin);

        // Glowing Golden Lantern Staff
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 8), packMat);
        staff.position.set(1.42, 2.35, 0.35);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        lantern.position.set(1.42, 4.75, 0.35);
        lantern.name = 'traderLantern';
        npc.add(staff, lantern);

        g.add(npc);

        // Floating Billboard Label
        const c = document.createElement('canvas');
        c.width = 360;
        c.height = 76;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'rgba(4, 47, 46, 0.90)';
        ctx.beginPath();
        ctx.roundRect(14, 10, 332, 56, 18);
        ctx.fill();
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.font = 'bold 23px Fredoka, Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('🧙‍♂️ WANDERING TRADER [T]', 180, 46);
        const tex = new THREE.CanvasTexture(c);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.position.set(0, 6.8, 0);
        sp.scale.set(6.8, 1.45, 1);
        g.add(sp);

        return g;
      },

      spawnTrader() {
        if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
        if (this.trader.active) return;

        const spot = _randMeadowSpot(24, 62);
        const y = typeof getTerrainHeight === 'function' ? getTerrainHeight(spot.x, spot.z) : 0;

        this.trader.active = true;
        this.trader.x = spot.x;
        this.trader.y = y;
        this.trader.z = spot.z;
        this.trader.yaw = Math.atan2((player ? player.x : 0) - spot.x, (player ? player.z : 0) - spot.z);
        this.trader.timeLeft = 60.0;
        this.trader.warned15s = false;
        this.trader.visitNumber += 1;

        // Fresh stock for every visit!
        this.trader.stock = {};
        TRADER_CATALOG.forEach((it) => { this.trader.stock[it.id] = it.maxStock; });

        this.trader.mesh = this.buildTraderMesh();
        this.trader.mesh.position.set(spot.x, y, spot.z);
        this.trader.mesh.rotation.y = this.trader.yaw;
        scene.add(this.trader.mesh);

        if (typeof sound !== 'undefined') {
          if (typeof sound.playAncientChestSpawn === 'function') sound.playAncientChestSpawn();
          else if (typeof sound.playPowerup === 'function') sound.playPowerup();
        }
        if (typeof createShockwaveRing === 'function') createShockwaveRing(spot.x, y + 0.5, spot.z, 0x2dd4bf, 16);
        if (typeof createParticleBurst === 'function') createParticleBurst(spot.x, y + 2.8, spot.z, 0x5eead4, 28, 1.9);

        if (typeof showBossCenterWarning === 'function') {
          showBossCenterWarning(
            '🧙‍♂️🛍️',
            'WANDERING TRADER ARRIVED!',
            'Follow the 🛍️ Teal Beacon on Radar — 8 Rare Items for Coins 🪙 & Gems 💎 (Stays 60s)!',
            'text-teal-300',
            3.8
          );
        }
        if (typeof showToast === 'function') {
          showToast('🧙‍♂️ WANDERING TRADER ARRIVED! Find the 🛍️ Teal Marker on Radar & press [T] to trade (60s)!', 'success');
        }
        this.updatePromptUI();
      },

      despawnTrader(silent = false) {
        if (this.trader.shopOpen) this.closeShop();
        if (this.trader.mesh) {
          if (!silent && typeof createParticleBurst === 'function') {
            createParticleBurst(this.trader.x, this.trader.y + 2.5, this.trader.z, 0x2dd4bf, 22, 1.5);
          }
          _safeRemoveMesh(this.trader.mesh);
          this.trader.mesh = null;
        }
        const wasActive = this.trader.active;
        this.trader.active = false;
        this.trader.timeLeft = 0;
        this.trader.nextArrivalTimer = 85.0 + Math.random() * 25.0;
        if (wasActive && !silent && typeof showToast === 'function') {
          showToast('🧙‍♂️ The Wandering Trader packed up camp and vanished into the mist...', 'info');
        }
        this.updatePromptUI();
      },

      tryInteractWithTrader() {
        if (!this.trader.active) return false;
        if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return false;
        if (this.isPlayerNearTrader()) {
          this.openShop();
          return true;
        }
        if (typeof showToast === 'function') {
          const dist = typeof player !== 'undefined' ? Math.round(Math.hypot(player.x - this.trader.x, player.z - this.trader.z)) : 0;
          showToast(`🧙‍♂️ Wandering Trader is ${dist}m away — follow the 🛍️ Teal Beacon on Radar!`, 'info');
        }
        return false;
      },

      openShop() {
        if (!this.trader.active || typeof gameState === 'undefined' || !gameState.started || gameState.gameOver || gameState.victory) return;
        if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
        this.trader.shopOpen = true;
        gameState.modalOpen = true;
        if (typeof input !== 'undefined') input.attackHeld = false;
        if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
        if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
        this.renderShopModal();
        const modal = document.getElementById('wandering-trader-modal');
        if (modal) modal.classList.remove('hidden');
      },

      closeShop() {
        this.trader.shopOpen = false;
        const modal = document.getElementById('wandering-trader-modal');
        if (modal) modal.classList.add('hidden');
        if (typeof gameState !== 'undefined') gameState.modalOpen = false;
        if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      },

      buyItem(itemId, currency) {
        if (!this.trader.active) return;
        const item = TRADER_CATALOG.find((x) => x.id === itemId);
        if (!item) return;

        const remStock = this.trader.stock[itemId] || 0;
        if (remStock <= 0) {
          if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
          this.setShopStatus('⚠️ Out of stock for this visit!', 'error');
          return;
        }

        const cost = currency === 'gem' ? item.gemCost : item.coinCost;
        if (cost === null || cost === undefined) return;

        if (currency === 'gem') {
          if (gameState.gems < cost) {
            if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
            this.setShopStatus(`⚠️ Need ${cost} 💎 Blue Gems for ${item.name}!`, 'error');
            return;
          }
          if (typeof modifyGems === 'function') modifyGems(-cost);
        } else {
          if (gameState.coins < cost) {
            if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
            this.setShopStatus(`⚠️ Need ${cost} 🪙 Coins for ${item.name}!`, 'error');
            return;
          }
          if (typeof modifyCoins === 'function') modifyCoins(-cost);
        }

        this.trader.stock[itemId] = remStock - 1;
        const outcomeMsg = this.applyPurchasedItemEffect(item);

        if (typeof sound !== 'undefined' && typeof sound.playPowerup === 'function') sound.playPowerup();
        if (typeof updateHUD === 'function') updateHUD();
        this.setShopStatus(`✅ Bought ${item.icon} ${item.name}! ${outcomeMsg}`, 'success');
        this.renderShopModal();
      },

      applyPurchasedItemEffect(item) {
        if (item.id === 'tr_vitality_elixir') {
          player.poisonTimer = 0;
          player.burnTimer = 0;
          player.slowTimer = 0;
          player.stunTimer = 0;
          player.paralyzeTimer = 0;
          player.grievousTimer = 0;
          player.exposedTimer = 0;
          player.exposedStacks = 0;
          if (gameState.isDragon && typeof healDragonHp === 'function') {
            const hAmt = Math.round((player.dragonMaxHp || 460) * 0.35);
            const gained = healDragonHp(hAmt, { ignoreGrievous: true });
            return `Debuffs cleansed & restored +${Math.round(gained)} Dragon HP!`;
          } else {
            player.invulnTimer = Math.max(player.invulnTimer || 0, 4.0);
            if (typeof modifyCoins === 'function') modifyCoins(18);
            return 'Debuffs cleansed, +18 🪙 Buffer & 4.0s Shield!';
          }
        }

        if (item.id === 'tr_wisdom_scroll') {
          const needed = Math.max(10, Math.ceil((gameState.expToNext || 30) - (gameState.exp || 0)) + 2);
          if (typeof gainPlayerExp === 'function') gainPlayerExp(needed);
          return `Ascended to Lv.${gameState.level}!`;
        }

        if (item.id === 'tr_gem_satchel') {
          if (typeof modifyGems === 'function') modifyGems(6);
          if (typeof sound !== 'undefined' && typeof sound.playGemGain === 'function') sound.playGemGain();
          return '+6 Blue Gems 💎 added!';
        }

        if (item.id === 'tr_gold_reserve') {
          if (typeof modifyCoins === 'function') modifyCoins(70);
          if (typeof sound !== 'undefined' && typeof sound.playBigCoin === 'function') sound.playBigCoin();
          return '+70 Gold Coins 🪙 added!';
        }

        if (item.id === 'tr_alchemist_crate') {
          if (typeof addMaterial === 'function') {
            for (let i = 0; i < 3; i++) addMaterial(MIMIC_ENEMY_MATS[Math.floor(Math.random() * MIMIC_ENEMY_MATS.length)], 1);
            for (let i = 0; i < 2; i++) addMaterial(MIMIC_SPIRIT_MATS[Math.floor(Math.random() * MIMIC_SPIRIT_MATS.length)], 1);
            addMaterial('orb_strong', 1);
            addMaterial('orb_spirit', 1);
            addMaterial('orb_special', 1);
          }
          return '+8 Rare Materials & Orbs stored in your Forge Pouch [C]!';
        }

        if (item.id === 'tr_overdrive_flask') {
          player.magnetTimer = Math.max(player.magnetTimer || 0, 20.0);
          player.turboTimer = Math.max(player.turboTimer || 0, 20.0);
          player.luckyTimer = Math.max(player.luckyTimer || 0, 20.0);
          player.lightningTimer = Math.max(player.lightningTimer || 0, 20.0);
          return '20s Magnet, Turbo, 2× Lucky & 2× Lightning DMG active!';
        }

        if (item.id === 'tr_blind_relic') {
          if (typeof EQUIPMENT_CATALOG !== 'undefined' && typeof grantEquipmentItem === 'function') {
            const roll = Math.random();
            const tier = roll < 0.16 ? 'legendary' : (roll < 0.50 ? 'epic' : 'rare');
            const pool = EQUIPMENT_CATALOG.filter((eq) => eq.rarity === tier);
            const picked = pool[Math.floor(Math.random() * pool.length)] || EQUIPMENT_CATALOG[0];
            if (picked) {
              const res = grantEquipmentItem(picked);
              if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
              if (typeof syncDragonMaxHpFromGear === 'function') syncDragonMaxHpFromGear();
              return `Unboxed ${picked.icon} ${picked.name} (${tier.toUpperCase()}${res && !res.isNew ? ` • UP Lv.${res.level}` : ' • NEW'})!`;
            }
          }
          return 'Equipment unlocked!';
        }

        if (item.id === 'tr_dragonblood_tonic') {
          this.runBonuses.dragonHpBonus += 65;
          this.runBonuses.allDmgMult += 0.08;
          this.runBonuses.ultCdrSec += 1.0;
          if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
          if (typeof syncDragonMaxHpFromGear === 'function') syncDragonMaxHpFromGear();
          if (gameState.isDragon && typeof healDragonHp === 'function') {
            healDragonHp(65, { ignoreGrievous: true });
            return '+65 Max Dragon HP, +8% All DMG & -1.0s Ult CDs permanently!';
          } else {
            gameState.gemPulls = Math.min((typeof GEM_PITY_PULLS !== 'undefined' ? GEM_PITY_PULLS : 80) - 1, (gameState.gemPulls || 0) + 4);
            return '+65 Max Dragon HP, +8% All DMG, -1.0s Ult CDs & +4 Gem Pity!';
          }
        }
        return '';
      },

      setShopStatus(msg, tone = 'info') {
        const el = document.getElementById('trader-modal-status');
        if (!el) return;
        el.textContent = msg;
        el.className = tone === 'error'
          ? 'text-xs sm:text-sm font-extrabold text-rose-300 mt-0.5'
          : (tone === 'success'
            ? 'text-xs sm:text-sm font-extrabold text-emerald-300 mt-0.5'
            : 'text-xs sm:text-sm font-bold text-teal-200/90 mt-0.5');
      },

      renderShopModal() {
        const coinsEl = document.getElementById('trader-balance-coins');
        const gemsEl = document.getElementById('trader-balance-gems');
        const timerEl = document.getElementById('trader-modal-timer');
        const gridEl = document.getElementById('trader-items-grid');
        if (coinsEl) coinsEl.textContent = `${gameState.coins} 🪙`;
        if (gemsEl) gemsEl.textContent = `${gameState.gems} 💎`;
        if (timerEl) timerEl.textContent = `${Math.ceil(this.trader.timeLeft)}s left`;
        if (!gridEl) return;

        gridEl.innerHTML = TRADER_CATALOG.map((it) => {
          const left = this.trader.stock[it.id] || 0;
          const soldOut = left <= 0;
          const canCoin = !soldOut && it.coinCost !== null && gameState.coins >= it.coinCost;
          const canGem = !soldOut && it.gemCost !== null && gameState.gems >= it.gemCost;

          const btns = [];
          if (it.coinCost !== null) {
            btns.push(`
              <button type="button" data-trader-buy="${it.id}:coin" ${canCoin ? '' : 'disabled'} class="btn-cartoon flex-1 rounded-xl py-1.5 px-2 font-display font-bold text-xs ${canCoin ? 'bg-gradient-to-r from-amber-300 to-orange-500 text-slate-950' : 'bg-slate-800 text-slate-500 border border-slate-700'}">
                🪙 ${it.coinCost}
              </button>
            `);
          }
          if (it.gemCost !== null) {
            btns.push(`
              <button type="button" data-trader-buy="${it.id}:gem" ${canGem ? '' : 'disabled'} class="btn-cartoon flex-1 rounded-xl py-1.5 px-2 font-display font-bold text-xs ${canGem ? 'bg-gradient-to-r from-sky-400 to-indigo-500 text-white' : 'bg-slate-800 text-slate-500 border border-slate-700'}">
                💎 ${it.gemCost}
              </button>
            `);
          }

          return `
            <div class="rounded-2xl border-2 ${soldOut ? 'border-slate-700 bg-slate-950/75 opacity-60' : 'border-teal-400/55 bg-slate-900/90 hover:border-amber-300/80'} p-3 flex flex-col justify-between gap-2 text-left transition">
              <div>
                <div class="flex items-center justify-between gap-1.5 mb-1">
                  <span class="px-2 py-0.5 rounded-full border text-[9px] font-black uppercase ${it.tagCls}">${it.tag}</span>
                  <span class="text-[10px] font-black ${soldOut ? 'text-rose-400' : 'text-teal-200'} tabular-nums">${soldOut ? 'SOLD OUT' : `Stock: ${left}/${it.maxStock}`}</span>
                </div>
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-2xl shrink-0">${it.icon}</span>
                  <div class="font-display font-bold text-sm text-white leading-tight">${it.name}</div>
                </div>
                <p class="text-[11px] font-bold text-slate-300 leading-snug">${it.desc}</p>
              </div>
              <div class="flex items-center gap-1.5 pt-1.5 border-t border-white/10">
                ${soldOut ? '<div class="w-full text-center text-[11px] font-black text-rose-300 py-1">✓ SOLD OUT THIS VISIT</div>' : btns.join('')}
              </div>
            </div>
          `;
        }).join('');

        gridEl.querySelectorAll('[data-trader-buy]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const [id, cur] = btn.dataset.traderBuy.split(':');
            this.buyItem(id, cur);
          });
        });
      },

      updatePromptUI() {
        const promptBtn = document.getElementById('trader-interact-prompt');
        if (!promptBtn) return;
        const canShow = Boolean(
          this.trader.active &&
          !this.trader.shopOpen &&
          typeof gameState !== 'undefined' &&
          gameState.started &&
          !gameState.gameOver &&
          !gameState.victory &&
          !this.isInSecretDuel()
        );
        if (!canShow) {
          if (this._lastPromptKey !== 'hidden') {
            this._lastPromptKey = 'hidden';
            promptBtn.classList.add('hidden');
          }
          return;
        }
        const near = this.isPlayerNearTrader();
        const secs = Math.max(0, Math.ceil(this.trader.timeLeft));
        const dist = typeof player !== 'undefined' ? Math.round(Math.hypot(player.x - this.trader.x, player.z - this.trader.z)) : 0;
        const key = `${near ? 1 : 0}|${secs}|${near ? 0 : Math.floor(dist / 5)}`;
        if (key === this._lastPromptKey) return;
        this._lastPromptKey = key;

        promptBtn.classList.remove('hidden');
        if (near) {
          promptBtn.className = 'btn-cartoon pointer-events-auto rounded-full bg-gradient-to-r from-teal-400 via-emerald-400 to-amber-300 border-2 border-white px-5 py-2 font-display font-bold text-xs sm:text-sm text-slate-950 shadow-2xl animate-bounce flex items-center gap-2';
          promptBtn.innerHTML = `<span>🧙‍♂️</span><span>PRESS [T] TO TRADE WITH CARAVAN!</span><span class="px-2 py-0.5 rounded-full bg-slate-950/20 text-[11px] tabular-nums">${secs}s</span>`;
        } else {
          promptBtn.className = 'pointer-events-auto rounded-full bg-teal-950/88 hover:bg-teal-900 border-2 border-teal-300/75 px-4 py-1.5 font-display font-bold text-[11px] sm:text-xs text-teal-100 shadow-xl flex items-center gap-2 transition';
          promptBtn.innerHTML = `<span>🛍️</span><span>Wandering Trader in Meadow (${dist}m — Check Radar!)</span><span class="px-2 py-0.5 rounded-full bg-teal-400/25 text-amber-200 tabular-nums">${secs}s</span>`;
        }
      },

      getCoopSnapshot() {
        return {
          mimics: this.mimics.map((m) => ({
            id: m.id,
            x: Number(m.x.toFixed(1)),
            z: Number(m.z.toFixed(1)),
            yaw: Number((m.yaw || 0).toFixed(2)),
            level: m.level,
            hp: Math.max(0, Math.ceil(m.hp)),
            maxHp: m.maxHp,
            awakened: Boolean(m.awakened),
            stunned: m.stunnedTimer > 0
          })),
          trader: this.trader.active ? {
            active: true,
            x: Number(this.trader.x.toFixed(1)),
            z: Number(this.trader.z.toFixed(1)),
            timeLeft: Number((this.trader.timeLeft || 0).toFixed(1)),
            visitNumber: this.trader.visitNumber || 1
          } : { active: false }
        };
      },

      applyCoopSnapshot(snap) {
        if (!snap || typeof scene === 'undefined' || !scene) return;
        // 1. Sync Mimics
        if (Array.isArray(snap.mimics)) {
          const remoteIds = new Set(snap.mimics.map((rm) => rm.id));
          for (let i = this.mimics.length - 1; i >= 0; i--) {
            if (!remoteIds.has(this.mimics[i].id)) {
              _safeRemoveMesh(this.mimics[i].mesh);
              this.mimics.splice(i, 1);
            }
          }
          for (const rm of snap.mimics) {
            let local = this.mimics.find((m) => m.id === rm.id);
            if (!local) {
              const parts = this.buildMimicMesh();
              const y = typeof getTerrainHeight === 'function' ? getTerrainHeight(rm.x, rm.z) : 0;
              parts.root.position.set(rm.x, y, rm.z);
              parts.root.rotation.y = rm.yaw || 0;
              scene.add(parts.root);
              local = {
                id: rm.id, x: rm.x, y, z: rm.z, vx: 0, vz: 0, yaw: rm.yaw || 0,
                netTargetX: rm.x, netTargetZ: rm.z, netTargetYaw: rm.yaw || 0,
                level: rm.level || 1, hp: rm.hp, maxHp: rm.maxHp, radius: 2.35, speed: 0,
                awakened: false, stunnedTimer: 0, hitFlash: 0, attackCd: 99, lungeTimer: 0, colCd: 0, life: 120,
                mesh: parts.root, lidPivot: parts.lidPivot, monsterParts: parts.monsterParts,
                upperFangs: parts.upperFangs, groundRing: parts.groundRing, lockPlate: parts.lockPlate,
                tongue: parts.tongue, legs: parts.legs, labelCanvas: parts.labelCanvas, labelTex: parts.labelTex
              };
              this.mimics.push(local);
              if (!rm.awakened && typeof showToast === 'function') {
                showToast('🧰 A mysterious Golden Treasure Chest appeared in the meadow! Check your Radar (🟨)!', 'info');
              }
            }
            local.netTargetX = rm.x;
            local.netTargetZ = rm.z;
            local.netTargetYaw = rm.yaw || 0;
            local.stunnedTimer = rm.stunned ? 0.5 : 0;
            const prevHp = local.hp;
            local.hp = rm.hp;
            local.maxHp = rm.maxHp;
            if (rm.awakened && !local.awakened) {
              this.awakenMimic(local);
            } else if (prevHp !== local.hp) {
              this.updateMimicLabel(local);
            }
          }
        }
        // 2. Sync Wandering Trader (with personal per-player stock per visitNumber!)
        if (snap.trader) {
          if (snap.trader.active) {
            if (!this.trader.active || this.trader.visitNumber !== snap.trader.visitNumber) {
              if (this.trader.mesh) _safeRemoveMesh(this.trader.mesh);
              const y = typeof getTerrainHeight === 'function' ? getTerrainHeight(snap.trader.x, snap.trader.z) : 0;
              this.trader.active = true;
              this.trader.x = snap.trader.x;
              this.trader.y = y;
              this.trader.z = snap.trader.z;
              this.trader.timeLeft = snap.trader.timeLeft;
              this.trader.visitNumber = snap.trader.visitNumber;
              this.trader.warned15s = false;
              this.trader.stock = {};
              TRADER_CATALOG.forEach((it) => { this.trader.stock[it.id] = it.maxStock; });
              this.trader.mesh = this.buildTraderMesh();
              this.trader.mesh.position.set(snap.trader.x, y, snap.trader.z);
              scene.add(this.trader.mesh);
              if (typeof showBossCenterWarning === 'function') {
                showBossCenterWarning('🧙‍♂️🛍️', 'WANDERING TRADER ARRIVED!', 'Follow the 🛍️ Teal Beacon on Radar — 8 Rare Items for Coins 🪙 & Gems 💎!', 'text-teal-300', 3.6);
              }
            } else {
              this.trader.timeLeft = snap.trader.timeLeft;
            }
          } else if (this.trader.active) {
            this.despawnTrader(false);
          }
        }
      },

      updateTrader(dt, timeSec, paused) {
        const coopT = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
          ? window.CoopMultiplayer : null;
        const isCoopClient = Boolean(coopT && !coopT.isHost);
        if (!this.trader.active) {
          if (!isCoopClient && !paused && !this.isInSecretDuel()) {
            this.trader.nextArrivalTimer -= dt;
            if (this.trader.nextArrivalTimer <= 0) {
              this.spawnTrader();
            }
          }
          return;
        }

        // Animate Trader 3D Caravan & Lantern
        if (this.trader.mesh) {
          const npc = this.trader.mesh.getObjectByName('traderNpc');
          const ring = this.trader.mesh.getObjectByName('traderRing');
          const lantern = this.trader.mesh.getObjectByName('traderLantern');
          if (npc) npc.position.y = 0.45 + Math.sin(timeSec * 2.6) * 0.22;
          if (ring) ring.rotation.z = timeSec * 1.1;
          if (lantern) lantern.rotation.y = timeSec * 3.5;
          if (typeof player !== 'undefined') {
            this.trader.yaw = Math.atan2(player.x - this.trader.x, player.z - this.trader.z);
            this.trader.mesh.rotation.y = this.trader.yaw;
          }
        }

        // Pause departure timer while player is browsing the shop in Solo!
        const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched);
        const tickTimer = !isCoopClient && (!paused || (isCoopLive && this.trader.shopOpen));
        if (this.trader.shopOpen && isCoopClient) {
          const timerEl = document.getElementById('trader-modal-timer');
          if (timerEl) timerEl.textContent = `${Math.max(0, Math.ceil(this.trader.timeLeft))}s left`;
        }
        if (tickTimer) {
          this.trader.timeLeft -= dt;
          if (!this.trader.warned15s && this.trader.timeLeft <= 15.0 && this.trader.timeLeft > 0) {
            this.trader.warned15s = true;
            if (typeof showToast === 'function') showToast('⏳ Wandering Trader leaves in 15 seconds!', 'warn');
          }
          if (this.trader.shopOpen) {
            const timerEl = document.getElementById('trader-modal-timer');
            if (timerEl) timerEl.textContent = `${Math.max(0, Math.ceil(this.trader.timeLeft))}s left`;
          }
          if (this.trader.timeLeft <= 0) {
            this.despawnTrader(false);
            return;
          }
        }

        this.updatePromptUI();
      },

      // =========================================================================
      // MAIN FRAME TICK & RADAR MARKERS
      // =========================================================================
      update(dt, timeSec) {
        if (typeof gameState === 'undefined' || !gameState.started || gameState.gameOver || gameState.victory) {
          this.updatePromptUI();
          return;
        }
        const isCoopEnded = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
        const isCoopLive = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !isCoopEnded);
        const paused = isCoopEnded || (!isCoopLive && gameState.modalOpen);

        this.updateMimics(dt, timeSec, paused);
        this.updateTrader(dt, timeSec, paused);
      },

      drawOnRadar(ctx, cx, cy, maxR, toRadar) {
        if (!ctx || typeof toRadar !== 'function') return;

        // 1. Mimics on Radar (Gold Chest square when disguised -> Crimson spiked square when awakened!)
        for (const m of this.mimics) {
          const pt = toRadar(m.x, m.z);
          let rx = pt.rx, ry = pt.ry;
          if (pt.dist > maxR) {
            const sc = maxR / (pt.dist || 1);
            rx *= sc; ry *= sc;
          }
          ctx.save();
          ctx.translate(cx + rx, cy + ry);
          ctx.fillStyle = m.awakened ? '#f43f5e' : '#facc15';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.fillRect(-5.5, -5.5, 11, 11);
          ctx.strokeRect(-5.5, -5.5, 11, 11);
          ctx.restore();
        }

        // 2. Wandering Trader on Radar (Pulsing Turquoise Diamond — ALWAYS clamped to edge if far!)
        if (this.trader.active) {
          const pt = toRadar(this.trader.x, this.trader.z);
          let rx = pt.rx, ry = pt.ry;
          if (pt.dist > maxR) {
            const sc = maxR / (pt.dist || 1);
            rx *= sc; ry *= sc;
          }
          ctx.save();
          ctx.translate(cx + rx, cy + ry);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#2dd4bf';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-6.5, -6.5, 13, 13);
          ctx.strokeRect(-6.5, -6.5, 13, 13);
          ctx.restore();
        }
      },

      // =========================================================================
      // NON-INVASIVE GAMEPLAY HOOKS (DRAGON SKILLS, EQUIPMENT BONUSES & RESET)
      // =========================================================================
      installHooks() {
        if (this._hooksInstalled) return;
        this._hooksInstalled = true;

        // 1. Inject permanent Dragonblood Resonance Tonic run bonuses into getEquipmentBonuses()
        if (typeof window.getEquipmentBonuses === 'function' && !window.getEquipmentBonuses._traderHooked) {
          const origGEB = window.getEquipmentBonuses;
          const wrappedGEB = function () {
            const res = origGEB.apply(this, arguments);
            if (res && !res._traderApplied) {
              const rb = MimicTraderSystem.runBonuses;
              if (rb.dragonHpBonus > 0) res.dragonHpBonus += rb.dragonHpBonus;
              if (rb.allDmgMult > 0)    res.allDmgMult += rb.allDmgMult;
              if (rb.ultCdrSec > 0)     res.dragonSkillCdReduce += rb.ultCdrSec;
              res._traderApplied = true;
            }
            return res;
          };
          wrappedGEB._traderHooked = true;
          window.getEquipmentBonuses = wrappedGEB;
        }

        // 2. Allow Dragon [Q] Breath, [E] Sovereign Roar & [R] Element Ultimates to damage & stun Mimics!
        if (typeof window.castDragonCataclysmBreath === 'function' && !window.castDragonCataclysmBreath._mimicHooked) {
          const origQ = window.castDragonCataclysmBreath;
          const wrappedQ = function () {
            const cdBefore = typeof player !== 'undefined' ? player.dragonBreathCd : 1;
            const res = origQ.apply(this, arguments);
            if (typeof player !== 'undefined' && cdBefore <= 0 && player.dragonBreathCd > 0) {
              const dmg = typeof getDragonBaseAttackDamage === 'function' ? Math.round(getDragonBaseAttackDamage() * 4.5) : 320;
              MimicTraderSystem.damageMimicsInRadius(player.x + Math.sin(player.yaw) * 14, player.z + Math.cos(player.yaw) * 14, 18, dmg, { isDragonAttack: true });
            }
            return res;
          };
          wrappedQ._mimicHooked = true;
          window.castDragonCataclysmBreath = wrappedQ;
        }

        if (typeof window.castDragonSovereignRoar === 'function' && !window.castDragonSovereignRoar._mimicHooked) {
          const origE = window.castDragonSovereignRoar;
          const wrappedE = function () {
            const cdBefore = typeof player !== 'undefined' ? player.dragonRoarCd : 1;
            const res = origE.apply(this, arguments);
            if (typeof player !== 'undefined' && cdBefore <= 0 && player.dragonRoarCd > 0) {
              const dmg = typeof getDragonBaseAttackDamage === 'function' ? Math.round(getDragonBaseAttackDamage() * 2.0) : 180;
              MimicTraderSystem.damageMimicsInRadius(player.x, player.z, 22, dmg, { isDragonAttack: true, stunSec: 3.5 });
            }
            return res;
          };
          wrappedE._mimicHooked = true;
          window.castDragonSovereignRoar = wrappedE;
        }

        if (typeof window.castDragonElementSkill === 'function' && !window.castDragonElementSkill._mimicHooked) {
          const origR = window.castDragonElementSkill;
          const wrappedR = function () {
            const cdBefore = typeof player !== 'undefined' ? player.dragonElementCd : 1;
            const res = origR.apply(this, arguments);
            if (typeof player !== 'undefined' && cdBefore <= 0 && player.dragonElementCd > 0) {
              const dmg = typeof getDragonBaseAttackDamage === 'function' ? Math.round(getDragonBaseAttackDamage() * 5.2) : 420;
              MimicTraderSystem.damageMimicsInRadius(player.x, player.z, 30, dmg, { isDragonAttack: true, stunSec: 2.0 });
            }
            return res;
          };
          wrappedR._mimicHooked = true;
          window.castDragonElementSkill = wrappedR;
        }

        // 3. Clean reset on new run or returning to Main Menu
        if (typeof window.resetRunState === 'function' && !window.resetRunState._mimicTraderHooked) {
          const origRRS = window.resetRunState;
          const wrappedRRS = function () {
            const res = origRRS.apply(this, arguments);
            MimicTraderSystem.reset();
            return res;
          };
          wrappedRRS._mimicTraderHooked = true;
          window.resetRunState = wrappedRRS;
        }

        if (typeof window.returnToMainMenu === 'function' && !window.returnToMainMenu._mimicTraderHooked) {
          const origRMM = window.returnToMainMenu;
          const wrappedRMM = function () {
            MimicTraderSystem.reset();
            return origRMM.apply(this, arguments);
          };
          wrappedRMM._mimicTraderHooked = true;
          window.returnToMainMenu = wrappedRMM;
        }
      },

      bindUI() {
        const promptBtn = document.getElementById('trader-interact-prompt');
        if (promptBtn) {
          promptBtn.addEventListener('click', () => this.tryInteractWithTrader());
        }
        const closeBtn = document.getElementById('btn-close-trader-modal');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => this.closeShop());
        }
        const modal = document.getElementById('wandering-trader-modal');
        if (modal) {
          modal.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'wandering-trader-modal') this.closeShop();
          });
        }
      },

      init() {
        this.bindUI();
        this.installHooks();
        this.reset();
      }
    };

    window.MimicTraderSystem = MimicTraderSystem;
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', () => MimicTraderSystem.init(), { once: true });
    } else {
      MimicTraderSystem.init();
    }
