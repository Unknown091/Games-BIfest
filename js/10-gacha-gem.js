    'use strict';

    // -------------------------------------------------------------------------
    // 10C. GEM GACHA MENU (1 PULL = 10 GEMS, 10 PULL = 100 GEMS, 80 PITY)
    //      & DIGGING + OPENING CHEST CUTSCENE
    // -------------------------------------------------------------------------
    const chestCutscene = {
      active: false,
      rafId: null,
      phase: 'idle', // 'dig' | 'shake' | 'open' | 'done'
      startMs: 0,
      results: [],
      bonusMaterials: [],
      bestRarity: 'common',
      wonDragon: false,
      dirtParticles: [],
      sparkParticles: [],
      lastDigStep: -1,
      lastRattleAt: 0,
      openedPlayed: false
    };

    function updateGemGachaUI() {
      const chancePct = (getDragonChance() * 100).toFixed(2);
      const pityCount = Math.min(GEM_PITY_PULLS, gameState.gemPulls);
      const isNextPity = !gameState.isDragon && (gameState.gemPulls + 1) >= GEM_PITY_PULLS;

      const balEl = document.getElementById('gem-gacha-balance');
      const badgeEl = document.getElementById('gem-gacha-chance-badge');
      const rateEl = document.getElementById('gem-rate-dragon');
      const pityTxt = document.getElementById('gem-pity-text');
      const pityBar = document.getElementById('gem-pity-bar');
      const openGemBtn = document.getElementById('btn-open-gem-gacha');
      const pull1Btn = document.getElementById('btn-gem-pull-1');
      const pull10Btn = document.getElementById('btn-gem-pull-10');

      if (balEl) balEl.textContent = `${gameState.gems}`;
      if (badgeEl) {
        badgeEl.textContent = gameState.isDragon
          ? '🐉 DRAGON AWAKENED — PULL FOR LEGENDARY GEAR!'
          : (isNextPity ? '🌟 PULL #70 PITY — 100% GUARANTEED DRAGON!!' : `${chancePct}% DRAGON CHANCE (Lv.${gameState.level})`);
      }
      if (rateEl) rateEl.textContent = `${chancePct}% (70 Pity)`;
      if (pityTxt) {
        pityTxt.textContent = gameState.isDragon
          ? '🐉 AWAKENED!'
          : (isNextPity ? '69 / 70 — NEXT PULL 🐉!' : `${pityCount} / ${GEM_PITY_PULLS}`);
      }
      if (pityBar) {
        pityBar.style.width = `${gameState.isDragon ? 100 : (pityCount / GEM_PITY_PULLS) * 100}%`;
      }

      // Pulse HUD Gem Gacha button when player has >= 10 Gems
      if (openGemBtn) {
        if (gameState.gems >= GEM_PULL_1_COST) openGemBtn.classList.add('gem-ready-pulse');
        else openGemBtn.classList.remove('gem-ready-pulse');
      }

      if (pull1Btn) {
        pull1Btn.disabled = chestCutscene.active || gameState.gems < GEM_PULL_1_COST;
      }
      if (pull10Btn) {
        pull10Btn.disabled = chestCutscene.active || gameState.gems < GEM_PULL_10_COST;
      }
    }

    function openGemGachaModal() {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (isAnyGachaSpinning()) {
        showToast('⏳ Wait for Coin Gacha spins to finish first!', 'info');
        return;
      }
      ['gacha-modal', 'gear-modal', 'gear-index-modal', 'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      gameState.modalOpen = true;
      input.attackHeld = false;
      updateGemGachaUI();
      document.getElementById('gem-gacha-modal').classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeGemGachaModal() {
      if (chestCutscene.active) return;
      gameState.modalOpen = false;
      document.getElementById('gem-gacha-modal').classList.add('hidden');
      const gh = document.getElementById('gem-gacha-help-modal');
      if (gh) gh.classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    // Dedicated Gem Gacha Bonus Material Drop Table (Total = 100.0%)
    // 1 Pull grants +1 rolled material; 10 Pull grants +10 rolled materials
    const GEM_MATERIAL_DROP_TABLE = [
      // Basic Tier (50.0%)
      { id: 'orb_basic',      weight: 0.14, tier: 'basic' },
      { id: 'mat_red',        weight: 0.12, tier: 'basic' },
      { id: 'mat_yellow',     weight: 0.12, tier: 'basic' },
      { id: 'mat_purple',     weight: 0.12, tier: 'basic' },
      // Strong Tier (36.0%)
      { id: 'orb_strong',     weight: 0.12, tier: 'strong' },
      { id: 'mat_blue',       weight: 0.08, tier: 'strong' },
      { id: 'mat_orange',     weight: 0.08, tier: 'strong' },
      { id: 'mat_black',      weight: 0.08, tier: 'strong' },
      // Special Tier (14.0%)
      { id: 'orb_special',    weight: 0.05, tier: 'special' },
      { id: 'mat_salamander', weight: 0.045, tier: 'special' },
      { id: 'mat_crimson',    weight: 0.045, tier: 'special' }
    ];

    function rollGemGachaMaterial() {
      let r = Math.random();
      for (const entry of GEM_MATERIAL_DROP_TABLE) {
        r -= entry.weight;
        if (r <= 0) return entry;
      }
      return GEM_MATERIAL_DROP_TABLE[0];
    }

    function pickRandomGearByRarity(rarity) {
      const pool = EQUIPMENT_CATALOG.filter((item) => item.rarity === rarity);
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function performGemGachaPull(count) {
      const cost = count === 10 ? GEM_PULL_10_COST : GEM_PULL_1_COST;
      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (chestCutscene.active || gameState.gameOver || gameState.victory || coopBlocked) return;
      if (gameState.gems < cost) {
        sound.playFail();
        showToast(`💎 Need ${cost} Blue Gems (you have ${gameState.gems})! Farm 💎 in Coin Gacha!`, 'warn');
        return;
      }

      sound.unlock();
      modifyGems(-cost);

      const dragonChance = getDragonChance(); // 1.0% base + 0.1% per Player Level
      const results = [];
      const bonusMaterials = [];
      let wonDragonThisBatch = false;
      let hasRareOrBetter = false;

      for (let i = 0; i < count; i++) {
        gameState.gemPulls += 1;

        // Every Gem Gacha pull also rolls 1 bonus crafting material (1 for 1-pull, 10 for 10-pull)
        const matRoll = rollGemGachaMaterial();
        addMaterial(matRoll.id, 1);
        bonusMaterials.push({
          id: matRoll.id,
          tier: matRoll.tier,
          meta: getMaterialMeta(matRoll.id)
        });
        const isPity = !gameState.isDragon && !wonDragonThisBatch && gameState.gemPulls >= GEM_PITY_PULLS;
        const roll = Math.random();

        if (!gameState.isDragon && !wonDragonThisBatch && (isPity || roll < dragonChance)) {
          wonDragonThisBatch = true;
          hasRareOrBetter = true;
          results.push({
            kind: 'dragon',
            rarity: 'mythic',
            isPity,
            icon: '🐉',
            name: isPity ? 'PITY DRAGON AWAKENING!' : 'DRAGON AWAKENING!',
            subtitle: 'Transform into the Mighty Dragon & face Godzilla!'
          });
          continue;
        }

        // Pet (5.0% — same as Legendary Gear!) & Equipment drop table (guaranteed Rare+ on 10th pull)
        const eqRoll = Math.random();
        if (eqRoll < 0.05) {
          hasRareOrBetter = true;
          const pet = pickRandomPet();
          const grant = grantPetItem(pet);
          results.push({
            kind: 'pet',
            rarity: 'pet',
            pet,
            isNew: grant.isNew,
            level: grant.level
          });
          continue;
        }

        let rarity;
        if (eqRoll < 0.10) rarity = 'legendary';      // 5.0% Legendary Gear
        else if (eqRoll < 0.25) rarity = 'epic';      // 15.0% Epic Gear
        else if (eqRoll < 0.57) rarity = 'rare';      // 32.0% Rare Gear
        else rarity = 'common';                       // 43.0% Common Gear

        if (count === 10 && i === 9 && !hasRareOrBetter && rarity === 'common') {
          rarity = 'rare';
        }
        if (rarity !== 'common') hasRareOrBetter = true;

        const item = pickRandomGearByRarity(rarity);
        const grant = grantEquipmentItem(item);
        results.push({
          kind: 'equipment',
          rarity: item.rarity,
          item,
          isNew: grant.isNew,
          level: grant.level
        });
      }

      updateHUD();
      startChestCutscene(results, wonDragonThisBatch, bonusMaterials);
    }

    function startChestCutscene(results, wonDragon, bonusMaterials = []) {
      let bestRank = 1;
      let bestRarity = 'common';
      results.forEach((r) => {
        const rk = RARITY_META[r.rarity].rank;
        if (rk > bestRank) {
          bestRank = rk;
          bestRarity = r.rarity;
        }
      });

      chestCutscene.active = true;
      chestCutscene.phase = 'dig';
      chestCutscene.startMs = performance.now();
      chestCutscene.results = results;
      chestCutscene.bonusMaterials = bonusMaterials;
      chestCutscene.bestRarity = bestRarity;
      chestCutscene.wonDragon = wonDragon;
      chestCutscene.dirtParticles = [];
      chestCutscene.sparkParticles = [];
      chestCutscene.lastDigStep = -1;
      chestCutscene.lastRattleAt = 0;
      chestCutscene.openedPlayed = false;

      document.getElementById('cutscene-title').textContent = results.length === 10
        ? '⛏️ Digging Up 10× Mystic Treasure Chest...'
        : '⛏️ Digging Up Buried Treasure Chest...';
      document.getElementById('cutscene-rewards-wrap').classList.add('hidden');
      document.getElementById('btn-skip-cutscene').classList.remove('hidden');
      document.getElementById('chest-cutscene-overlay').classList.remove('hidden');

      const animateCutscene = (now) => {
        if (!chestCutscene.active) return;
        const elapsed = (now - chestCutscene.startMs) / 1000;
        renderChestCutsceneFrame(elapsed, now);

        if (elapsed < 3.15) {
          chestCutscene.rafId = requestAnimationFrame(animateCutscene);
        } else {
          finishChestCutsceneReveal();
        }
      };

      chestCutscene.rafId = requestAnimationFrame(animateCutscene);
    }

    function spawnCutsceneDirt(cx, cy, count = 10) {
      for (let i = 0; i < count; i++) {
        chestCutscene.dirtParticles.push({
          x: cx + (Math.random() - 0.5) * 44,
          y: cy,
          vx: (Math.random() - 0.5) * 190,
          vy: -80 - Math.random() * 140,
          size: 4 + Math.random() * 6,
          color: Math.random() > 0.35 ? '#92400e' : '#4ade80',
          life: 0.55 + Math.random() * 0.25
        });
      }
    }

    function spawnCutsceneSparks(cx, cy, color, count = 34) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        chestCutscene.sparkParticles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 3 + Math.random() * 5,
          color: i % 3 === 0 ? '#ffffff' : color,
          life: 0.75 + Math.random() * 0.45
        });
      }
    }

    function renderChestCutsceneFrame(elapsed, now) {
      const canvas = document.getElementById('chest-cutscene-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const groundY = H * 0.72;
      const rarityColor = RARITY_META[chestCutscene.bestRarity].glowHex;

      const digDur = 1.35;
      const shakeEnd = 2.20;

      // Sky & Meadow Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.55, '#1e3a8a');
      skyGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, groundY);

      // Twinkling stars
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let s = 0; s < 16; s++) {
        const sx = ((s * 67) % (W - 20)) + 10;
        const sy = ((s * 43) % (groundY - 40)) + 12;
        const sr = 1.2 + Math.sin(elapsed * 5 + s) * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, sr), 0, Math.PI * 2);
        ctx.fill();
      }

      // Grassy Ground
      const grassGrad = ctx.createLinearGradient(0, groundY, 0, H);
      grassGrad.addColorStop(0, '#22c55e');
      grassGrad.addColorStop(1, '#15803d');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, groundY, W, H - groundY);

      // Dug Hole (Dark Earth Ellipse)
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 12, 74, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      let chestY = groundY + 26;
      let shakeX = 0;
      let shakeY = 0;
      let lidOpen = 0;
      let glowAlpha = 0;

      if (elapsed < digDur) {
        const p = elapsed / digDur;
        chestY = (groundY + 34) - p * 44;
        const digStep = Math.floor(elapsed / 0.32);
        if (digStep > chestCutscene.lastDigStep) {
          chestCutscene.lastDigStep = digStep;
          sound.playDig();
          spawnCutsceneDirt(cx, groundY + 6, 12);
        }
        shakeX = Math.sin(elapsed * 32) * 2.5;
      } else if (elapsed < shakeEnd) {
        const p = (elapsed - digDur) / (shakeEnd - digDur);
        chestY = groundY - 10;
        const amp = 3 + p * 8;
        shakeX = Math.sin(elapsed * 58) * amp;
        shakeY = Math.cos(elapsed * 46) * (amp * 0.4);
        glowAlpha = 0.25 + p * 0.65;
        if (now - chestCutscene.lastRattleAt > 110) {
          chestCutscene.lastRattleAt = now;
          sound.playChestRattle();
        }
        document.getElementById('cutscene-title').textContent = '✨ Treasure Unearthed! Opening Chest...';
      } else {
        const p = Math.min(1, (elapsed - shakeEnd) / 0.45);
        chestY = groundY - 10;
        lidOpen = 1 - Math.pow(1 - p, 3);
        glowAlpha = 0.95;
        if (!chestCutscene.openedPlayed) {
          chestCutscene.openedPlayed = true;
          sound.playChestOpen(chestCutscene.bestRarity);
          spawnCutsceneSparks(cx, chestY - 26, rarityColor, chestCutscene.wonDragon ? 55 : 36);
          document.getElementById('cutscene-title').textContent = chestCutscene.wonDragon
            ? '🐉✨ MYTHIC DRAGON AWAKENING!! ✨🐉'
            : '🎉 TREASURE CHEST OPENED!!';
        }
      }

      // Radiant Light Beams behind / bursting from Chest
      if (glowAlpha > 0.05) {
        ctx.save();
        ctx.translate(cx, chestY - 24);
        ctx.rotate(elapsed * 0.9);
        const rays = chestCutscene.wonDragon ? 14 : 10;
        for (let r = 0; r < rays; r++) {
          ctx.rotate((Math.PI * 2) / rays);
          ctx.fillStyle = chestCutscene.wonDragon
            ? (r % 2 === 0 ? `rgba(52,211,153,${glowAlpha * 0.45})` : `rgba(250,204,21,${glowAlpha * 0.45})`)
            : rarityColor;
          ctx.globalAlpha = chestCutscene.wonDragon ? 0.6 : glowAlpha * 0.32;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-18, -220);
          ctx.lineTo(18, -220);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      // Draw Treasure Chest (clipped neatly above dirt rim while rising)
      ctx.save();
      if (elapsed < digDur) {
        ctx.beginPath();
        ctx.rect(0, 0, W, groundY + 14);
        ctx.clip();
      }
      ctx.translate(cx + shakeX, chestY + shakeY);

      // Chest Base Box
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-52, -32, 104, 52, 8);
      else ctx.rect(-52, -32, 104, 52);
      ctx.fill();
      ctx.stroke();

      // Gold vertical bands
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-34, -32, 10, 52);
      ctx.fillRect(24, -32, 10, 52);

      // Inner glow when lid opens
      if (lidOpen > 0.05) {
        ctx.fillStyle = rarityColor;
        ctx.globalAlpha = Math.min(1, lidOpen * 1.1);
        ctx.beginPath();
        ctx.ellipse(0, -32, 46, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Chest Lid (tilts upward & back when opening)
      ctx.save();
      ctx.translate(0, -32 - lidOpen * 26);
      ctx.scale(1, Math.max(0.35, 1 - lidOpen * 0.45));
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-55, -26, 110, 28, [14, 14, 4, 4]);
      else ctx.rect(-55, -26, 110, 28);
      ctx.fill();
      ctx.stroke();

      // Blue Gem Clasp on Lid
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, -4);
      ctx.lineTo(0, 8);
      ctx.lineTo(-10, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Front Dirt Rim overlapping bottom of hole
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 18, 76, 12, 0, 0, Math.PI);
      ctx.fill();

      // Animated Shovel during Digging Phase!
      if (elapsed < digDur) {
        const swing = Math.sin(elapsed * 19.6);
        ctx.save();
        ctx.translate(cx + 56 - Math.max(0, swing) * 26, groundY - 22 + Math.max(0, swing) * 24);
        ctx.rotate(-0.55 - swing * 0.55);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-4, -68, 8, 62);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5;
        ctx.strokeRect(-10, -76, 20, 10);
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.lineTo(14, -8);
        ctx.lineTo(10, 18);
        ctx.lineTo(0, 28);
        ctx.lineTo(-10, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Update & Draw Dirt Particles
      const dt = 0.016;
      for (let i = chestCutscene.dirtParticles.length - 1; i >= 0; i--) {
        const p = chestCutscene.dirtParticles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        if (p.life <= 0) {
          chestCutscene.dirtParticles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      // Update & Draw Treasure Sparkles
      for (let i = chestCutscene.sparkParticles.length - 1; i >= 0; i--) {
        const p = chestCutscene.sparkParticles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.life <= 0) {
          chestCutscene.sparkParticles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    function finishChestCutsceneReveal() {
      if (chestCutscene.rafId) {
        cancelAnimationFrame(chestCutscene.rafId);
        chestCutscene.rafId = null;
      }
      if (!chestCutscene.openedPlayed) {
        renderChestCutsceneFrame(2.7, performance.now());
      }
      document.getElementById('btn-skip-cutscene').classList.add('hidden');

      const wrap = document.getElementById('cutscene-rewards-wrap');
      const grid = document.getElementById('cutscene-rewards-grid');
      const awakenBtn = document.getElementById('btn-cutscene-awaken-dragon');
      const autoBtn = document.getElementById('btn-cutscene-auto-equip');

      grid.innerHTML = '';
      if (chestCutscene.results.length === 1) {
        grid.className = 'grid grid-cols-1 max-w-xs mx-auto gap-2.5 mb-4';
      } else {
        grid.className = 'grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4';
      }

      chestCutscene.results.forEach((r, idx) => {
        const meta = RARITY_META[r.rarity];
        const card = document.createElement('div');
        card.style.animationDelay = `${idx * 65}ms`;

        if (r.kind === 'dragon') {
          card.className = `animate-card-pop card-mythic-glow rounded-2xl border-2 ${meta.border} bg-gradient-to-b ${meta.darkBg} p-3 flex flex-col items-center justify-between text-center`;
          card.innerHTML = `
            <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${meta.badge}">${r.isPity ? '70 PITY MYTHIC' : 'MYTHIC'}</span>
            <div class="text-4xl my-1">🐉</div>
            <div class="font-display font-bold text-xs text-yellow-200 leading-tight">${r.name}</div>
            <div class="text-[10px] font-bold text-emerald-200 mt-0.5">${r.subtitle}</div>
          `;
        } else if (r.kind === 'pet') {
          const pet = r.pet;
          const isEquipped = petState.equipped.includes(pet.id);
          card.className = `animate-card-pop card-mythic-glow rounded-2xl border-2 ${meta.border} bg-gradient-to-b ${meta.darkBg} p-2.5 flex flex-col items-center justify-between text-center`;
          card.innerHTML = `
            <div class="w-full flex items-center justify-between text-[9px] font-black">
              <span class="px-1.5 py-0.2 rounded-full uppercase ${meta.badge}">🐾 PET</span>
              <span class="${r.isNew ? 'text-emerald-300' : 'text-amber-300'}">${r.isNew ? 'NEW!' : `UP Lv.${r.level}!`}</span>
            </div>
            <div class="text-3xl my-1">${pet.icon}</div>
            <div class="font-display font-bold text-xs text-pink-200 leading-tight">${pet.name}</div>
            <div class="text-[9px] font-bold text-amber-200/95 mt-0.5">✨ ${formatPetPassiveShort(pet, r.level)}</div>
            <button type="button" class="mt-1.5 w-full rounded-lg py-0.5 font-display font-bold text-[10px] ${isEquipped ? 'bg-pink-500/90 text-white' : 'bg-white/20 hover:bg-white/30 text-white'}">
              ${isEquipped ? '✓ Equipped' : 'Equip Pet'}
            </button>
          `;
          const btn = card.querySelector('button');
          btn.addEventListener('click', () => {
            if (!petState.equipped.includes(pet.id)) {
              toggleEquipPet(pet.id);
              if (petState.equipped.includes(pet.id)) {
                btn.textContent = '✓ Equipped';
                btn.className = 'mt-1.5 w-full rounded-lg py-0.5 font-display font-bold text-[10px] bg-pink-500/90 text-white';
              }
            }
          });
        } else {
          const item = r.item;
          const slotMeta = EQUIPMENT_SLOTS.find((s) => s.key === item.slot);
          const isEquipped = equipmentState.equipped[item.slot] === item.id;
          card.className = `animate-card-pop rounded-2xl border-2 ${meta.border} bg-gradient-to-b ${meta.darkBg} p-2.5 flex flex-col items-center justify-between text-center`;
          card.innerHTML = `
            <div class="w-full flex items-center justify-between text-[9px] font-black">
              <span class="px-1.5 py-0.2 rounded-full uppercase ${meta.badge}">${meta.label}</span>
              <span class="${r.isNew ? 'text-emerald-300' : 'text-amber-300'}">${r.isNew ? 'NEW!' : `UP Lv.${r.level}!`}</span>
            </div>
            <div class="text-3xl my-1">${item.icon}</div>
            <div class="font-display font-bold text-xs text-white leading-tight">${item.name}</div>
            <div class="text-[9px] font-bold text-sky-200/90 mt-0.5">${slotMeta.icon} ${formatItemStatsShort(item, r.level)}</div>
            <button type="button" class="mt-1.5 w-full rounded-lg py-0.5 font-display font-bold text-[10px] ${isEquipped ? 'bg-emerald-500/80 text-white' : 'bg-white/20 hover:bg-white/30 text-white'}">
              ${isEquipped ? '✓ Equipped' : 'Equip'}
            </button>
          `;
          const btn = card.querySelector('button');
          btn.addEventListener('click', () => {
            if (equipmentState.equipped[item.slot] !== item.id) {
              toggleEquipItem(item.id);
              btn.textContent = '✓ Equipped';
              btn.className = 'mt-1.5 w-full rounded-lg py-0.5 font-display font-bold text-[10px] bg-emerald-500/80 text-white';
            }
          });
        }
        grid.appendChild(card);
      });

      if (chestCutscene.wonDragon && !gameState.isDragon) {
        awakenBtn.classList.remove('hidden');
      } else {
        awakenBtn.classList.add('hidden');
      }

      // Render Bonus Crafting Materials (aggregated cleanly with tier styling)
      const matWrap = document.getElementById('cutscene-materials-wrap');
      const matTitle = document.getElementById('cutscene-materials-title');
      const matList = document.getElementById('cutscene-materials-list');
      if (matWrap && matTitle && matList) {
        const bm = chestCutscene.bonusMaterials || [];
        if (bm.length > 0) {
          const grouped = {};
          bm.forEach((m) => {
            if (!grouped[m.id]) grouped[m.id] = { id: m.id, tier: m.tier, meta: m.meta, qty: 0 };
            grouped[m.id].qty += 1;
          });
          const tierOrder = { special: 0, strong: 1, basic: 2 };
          const sortedMats = Object.values(grouped).sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);

          matTitle.textContent = `🧪 Bonus Crafting Materials Added to Pouch (+${bm.length}):`;
          matList.innerHTML = sortedMats.map((g, idx) => {
            const tierCls = g.tier === 'special'
              ? 'border-rose-400 bg-rose-950/90 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.6)]'
              : (g.tier === 'strong'
                ? 'border-sky-400 bg-sky-950/90 text-sky-100'
                : 'border-emerald-400/70 bg-emerald-950/80 text-emerald-100');
            const label = g.meta ? `${g.meta.icon} ${g.meta.name}` : g.id;
            return `<span class="animate-card-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[11px] font-display font-bold ${tierCls}" style="animation-delay:${(chestCutscene.results.length + idx) * 50}ms">+${g.qty} ${label}</span>`;
          }).join('');
          matWrap.classList.remove('hidden');
        } else {
          matWrap.classList.add('hidden');
        }
      }

      const hasEquipment = chestCutscene.results.some((r) => r.kind === 'equipment' || r.kind === 'pet');
      autoBtn.classList.toggle('hidden', !hasEquipment);

      wrap.classList.remove('hidden');
      updateGemGachaUI();
    }

    function closeChestCutsceneOverlay() {
      if (chestCutscene.rafId) {
        cancelAnimationFrame(chestCutscene.rafId);
        chestCutscene.rafId = null;
      }
      const coopBlockedClose = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      const triggerDragonAfter = chestCutscene.wonDragon && !gameState.isDragon && !gameState.gameOver && !gameState.victory && !coopBlockedClose;
      chestCutscene.active = false;
      chestCutscene.wonDragon = false;
      document.getElementById('chest-cutscene-overlay').classList.add('hidden');
      updateGemGachaUI();
      if (triggerDragonAfter) {
        triggerDragonTransformation();
      }
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

