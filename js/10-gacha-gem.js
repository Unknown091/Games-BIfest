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

    function getEffectiveGemPullCost(count) {
      const base = count === 10 ? GEM_PULL_10_COST : GEM_PULL_1_COST;
      const b = (typeof getEquipmentBonuses === 'function') ? getEquipmentBonuses() : null;
      const disc = Math.min(0.50, Math.max(0, (b && b.gachaCostDiscount) || 0));
      return Math.max(count === 10 ? 50 : 5, Math.round(base * (1 - disc)));
    }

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
          : (isNextPity ? `🌟 PULL #${GEM_PITY_PULLS} PITY — 100% GUARANTEED DRAGON!!` : `${chancePct}% DRAGON CHANCE (Lv.${gameState.level})`);
      }
      if (rateEl) rateEl.textContent = `${chancePct}% (${GEM_PITY_PULLS} Pity)`;
      if (pityTxt) {
        pityTxt.textContent = gameState.isDragon
          ? '🐉 AWAKENED!'
          : (isNextPity ? `${GEM_PITY_PULLS - 1} / ${GEM_PITY_PULLS} — NEXT PULL 🐉!` : `${pityCount} / ${GEM_PITY_PULLS}`);
      }
      if (pityBar) {
        pityBar.style.width = `${gameState.isDragon ? 100 : (pityCount / GEM_PITY_PULLS) * 100}%`;
      }

      const cost1 = getEffectiveGemPullCost(1);
      const cost10 = getEffectiveGemPullCost(10);
      if (openGemBtn) {
        if (gameState.gems >= cost1) openGemBtn.classList.add('gem-ready-pulse');
        else openGemBtn.classList.remove('gem-ready-pulse');
      }

      if (pull1Btn) {
        pull1Btn.disabled = chestCutscene.active || gameState.gems < cost1;
        const spans1 = pull1Btn.querySelectorAll('span');
        const sub1 = spans1[spans1.length - 1];
        if (sub1) sub1.textContent = cost1 < GEM_PULL_1_COST ? `VIP Cost: ${cost1} 💎 (was ${GEM_PULL_1_COST})` : `Cost: ${cost1} Blue Gems 💎`;
      }
      if (pull10Btn) {
        pull10Btn.disabled = chestCutscene.active || gameState.gems < cost10;
        const spans10 = pull10Btn.querySelectorAll('span');
        const sub10 = spans10[spans10.length - 1];
        if (sub10) sub10.textContent = cost10 < GEM_PULL_10_COST ? `VIP Cost: ${cost10} 💎 (was ${GEM_PULL_10_COST})` : `Cost: ${cost10} Blue Gems 💎`;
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
      startGemDragonPreview();
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeGemGachaModal() {
      if (chestCutscene.active) return;
      gameState.modalOpen = false;
      stopGemDragonPreview();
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
      const cost = getEffectiveGemPullCost(count);
      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (chestCutscene.active || gameState.gameOver || gameState.victory || coopBlocked) return;
      if (gameState.gems < cost) {
        sound.playFail();
        showToast(`💎 Need ${cost} Blue Gems (you have ${gameState.gems})! Farm 💎 in Coin Gacha!`, 'warn');
        return;
      }

      sound.unlock();
      modifyGems(-cost);

      const bLuck = (typeof getEquipmentBonuses === 'function') ? getEquipmentBonuses() : null;
      const luckBoost = Math.min(0.75, Math.max(0, (bLuck && bLuck.gamblerLuckBoost) || 0));
      const dragonChance = Math.min(1.0, getDragonChance() * (1 + luckBoost)); // Gambler & Fortune Sets boost Dragon odds!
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
        const minNoDragon = typeof HIDDEN_MIN_DRAGON_PULL !== 'undefined' ? HIDDEN_MIN_DRAGON_PULL : 30;
        const canRollDragon = gameState.gemPulls > minNoDragon;
        const isPity = !gameState.isDragon && !wonDragonThisBatch && gameState.gemPulls >= GEM_PITY_PULLS;
        const roll = Math.random();

        if (!gameState.isDragon && !wonDragonThisBatch && canRollDragon && (isPity || roll < dragonChance)) {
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

        // Pet & Equipment drop table — boosted by Gambler & Fortune Set Luck!
        const petRate = 0.05 * (1 + luckBoost);
        const legRate = 0.05 * (1 + luckBoost);
        const epicRate = 0.15 * (1 + luckBoost * 0.75);
        const rareRate = 0.32;
        const eqRoll = Math.random();
        if (eqRoll < petRate) {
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
        if (eqRoll < petRate + legRate) rarity = 'legendary';
        else if (eqRoll < petRate + legRate + epicRate) rarity = 'epic';
        else if (eqRoll < petRate + legRate + epicRate + rareRate) rarity = 'rare';
        else rarity = 'common';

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
            ${pet.setId && typeof getPetSetMeta === 'function' && getPetSetMeta(pet.setId) ? `<div class="text-[8px] font-black text-cyan-200 mt-0.5">${getPetSetMeta(pet.setId).icon} ${getPetSetMeta(pet.setId).name} Set</div>` : ''}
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
            ${item.setId && typeof getEquipmentSetMeta === 'function' && getEquipmentSetMeta(item.setId) ? `<div class="text-[8px] font-black text-amber-300 mt-0.5">${getEquipmentSetMeta(item.setId).icon} ${getEquipmentSetMeta(item.setId).name} Set</div>` : ''}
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



    // -------------------------------------------------------------------------
    // 10C-2. LIVE 60 FPS ELEMENTAL DRAGON SHOWCASE STAGE INSIDE GEM GACHA!
    //        (Inspired by the Main Menu Showcase — Cycles & Clicks Through All 8 Dragons!)
    // -------------------------------------------------------------------------
    const GEM_DRAGON_SHOWCASE = [
      {
        id: 'fire', orbId: 'orb_el_fire', icon: '🔥', name: 'Solaris Fire Dragon',
        tierTag: 'ELEMENTAL DRAGON', tagCls: 'bg-orange-500/30 border-orange-300 text-orange-200',
        bgTop: '#450a0a', bgMid: '#9a3412', bgBot: '#1c1917',
        bodyCol: '#dc2626', wingCol: '#f97316', glowCol: '#fb923c', eyeCol: '#fef08a',
        passive: 'Blazing Shots (0.5s Burn)', ult: '☄️ Meteor Cataclysm [R]',
        blurb: 'Rains 8 colossal flaming meteors across the meadow & scorches every Boss!'
      },
      {
        id: 'water', orbId: 'orb_el_water', icon: '💧', name: 'Abyssal Water Dragon',
        tierTag: 'ELEMENTAL DRAGON', tagCls: 'bg-sky-500/30 border-sky-300 text-sky-200',
        bgTop: '#082f49', bgMid: '#0369a1', bgBot: '#0f172a',
        bodyCol: '#0284c7', wingCol: '#38bdf8', glowCol: '#7dd3fc', eyeCol: '#e0f2fe',
        passive: 'Piercing +3 & Riptide Crush', ult: '🌊 Abyssal Tsunami [R]',
        blurb: 'Cleanses debuffs & Wound, heals Dragon HP, erases enemy shots & crushes Bosses!'
      },
      {
        id: 'earth', orbId: 'orb_el_earth', icon: '🪨', name: 'Tectonic Earth Dragon',
        tierTag: 'ELEMENTAL DRAGON', tagCls: 'bg-amber-500/30 border-amber-300 text-amber-200',
        bgTop: '#292524', bgMid: '#78350f', bgBot: '#0c0a09',
        bodyCol: '#a16207', wingCol: '#d97706', glowCol: '#fbbf24', eyeCol: '#fef3c7',
        passive: 'Seismic Fracture & Terra Shield', ult: '🌋 Tectonic Earthquake [R]',
        blurb: 'Erupts 24 jagged pillars, stuns minions for 3s & wraps you in heavy Terra Armor!'
      },
      {
        id: 'wind', orbId: 'orb_el_wind', icon: '🌪️', name: 'Tempest Wind Dragon',
        tierTag: 'ELEMENTAL DRAGON', tagCls: 'bg-emerald-500/30 border-emerald-300 text-emerald-200',
        bgTop: '#022c22', bgMid: '#047857', bgBot: '#0f172a',
        bodyCol: '#059669', wingCol: '#34d399', glowCol: '#6ee7b7', eyeCol: '#ecfdf5',
        passive: 'Gale Cyclone & Stacking Speed', ult: '🌪️ Tempest Tornado [R]',
        blurb: 'Summons a roaming 3D hurricane vortex that sucks in foes & shreds incoming shots!'
      },
      {
        id: 'lightning', orbId: 'orb_el_lightning', icon: '⚡', name: 'Stormcaller Lightning Dragon',
        tierTag: 'ELEMENTAL DRAGON', tagCls: 'bg-indigo-500/30 border-yellow-300 text-yellow-200',
        bgTop: '#1e1b4b', bgMid: '#4338ca', bgBot: '#0f172a',
        bodyCol: '#4f46e5', wingCol: '#818cf8', glowCol: '#fde047', eyeCol: '#fef08a',
        passive: 'Chain Arcs & Solo Overload', ult: '🌩️ Skybreaker Storm [R]',
        blurb: 'Calls rapid golden lightning pillars from thunderclouds & interrupts Boss Ultimates!'
      },
      {
        id: 'darkness', orbId: 'orb_el_darkness', icon: '🌑', name: 'Abyssal Shadow Dragon',
        tierTag: 'MYTHIC 5-ORB FUSION', tagCls: 'bg-fuchsia-600/40 border-rose-300 text-fuchsia-100',
        bgTop: '#020617', bgMid: '#4c1d95', bgBot: '#4c0519',
        bodyCol: '#18181b', wingCol: '#9333ea', glowCol: '#f43f5e', eyeCol: '#fb7185',
        passive: 'Gravity Pull, Leech & Execute', ult: '🕳️ Singularity Cataclysm [R]',
        blurb: 'Tears open a 4.5s Black Hole that drains souls & collapses in a 520% Supernova!'
      },
      {
        id: 'light', orbId: 'orb_el_light', icon: '✨', name: 'Seraphim Light Dragon',
        tierTag: 'MYTHIC 5-ORB FUSION', tagCls: 'bg-amber-400/35 border-yellow-200 text-yellow-100',
        bgTop: '#78350f', bgMid: '#ca8a04', bgBot: '#0c4a6e',
        bodyCol: '#f8fafc', wingCol: '#fde047', glowCol: '#fef08a', eyeCol: '#38bdf8',
        passive: 'Holy True-DMG & Radiant Cleanse', ult: '☀️ Seraphim Judgment [R]',
        blurb: 'Grants 3.5s Golden Immunity + 30% HP Heal & calls 6 Orbital Solar Pillars!'
      },
      {
        id: 'galaxy', orbId: 'orb_el_galaxy', icon: '🌌', name: 'Transcendent Galaxy Dragon',
        tierTag: 'TRANSCENDENT APEX (STRONGEST)', tagCls: 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-300 text-slate-950 border-white',
        bgTop: '#020617', bgMid: '#312e81', bgBot: '#701a75',
        bodyCol: '#312e81', wingCol: '#e879f9', glowCol: '#67e8f9', eyeCol: '#fde047',
        passive: 'Dark + Light Cosmic Fusion', ult: '🌌 Supernova Big Bang [R]',
        blurb: '4.0s Cosmic Immunity, rotating 3D Spiral Galaxy, 12 Star-Fall Beams & 720% BIG BANG!!'
      }
    ];

    const gemDragonPreview = {
      active: false,
      rafId: null,
      idx: 0,
      lastSwitchMs: 0,
      autoCycle: true
    };

    function selectGemDragonPreview(idx, manual = false) {
      gemDragonPreview.idx = ((idx % GEM_DRAGON_SHOWCASE.length) + GEM_DRAGON_SHOWCASE.length) % GEM_DRAGON_SHOWCASE.length;
      gemDragonPreview.lastSwitchMs = performance.now();
      if (manual && typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
      updateGemDragonPreviewMetaUI();
    }

    function updateGemDragonPreviewMetaUI() {
      const item = GEM_DRAGON_SHOWCASE[gemDragonPreview.idx] || GEM_DRAGON_SHOWCASE[0];
      const tagEl = document.getElementById('gem-preview-tag');
      const nameEl = document.getElementById('gem-preview-name');
      const descEl = document.getElementById('gem-preview-desc');
      const pillsEl = document.getElementById('gem-preview-skill-pills');
      const ownEl = document.getElementById('gem-preview-owned-badge');

      if (tagEl) {
        tagEl.textContent = `${item.icon} ${item.tierTag}`;
        tagEl.className = `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${item.tagCls}`;
      }
      if (nameEl) nameEl.textContent = item.name;
      if (descEl) descEl.textContent = item.blurb;
      if (pillsEl) {
        pillsEl.innerHTML = `
          <span class="px-2 py-0.5 rounded-lg bg-white/12 border border-white/20 text-[10px] font-extrabold text-cyan-100">✨ ${item.passive}</span>
          <span class="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/45 text-[10px] font-extrabold text-amber-200">🐉 ${item.ult}</span>
        `;
      }
      if (ownEl) {
        const hasOrb = typeof elementalOrbState !== 'undefined' && Boolean(elementalOrbState.owned[item.orbId]);
        const isEq = typeof elementalOrbState !== 'undefined' && elementalOrbState.equipped === item.orbId;
        ownEl.textContent = isEq ? '★ EQUIPPED' : (hasOrb ? '✓ ORB FORGED' : '🔨 FORGE IN [C]');
        ownEl.className = isEq
          ? 'px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-black'
          : (hasOrb ? 'px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black' : 'px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-sky-200 text-[10px] font-black');
      }

      document.querySelectorAll('[data-gem-dragon-idx]').forEach((btn) => {
        const isSel = Number(btn.dataset.gemDragonIdx) === gemDragonPreview.idx;
        btn.classList.toggle('ring-2', isSel);
        btn.classList.toggle('ring-amber-300', isSel);
        btn.classList.toggle('bg-white/25', isSel);
        btn.classList.toggle('scale-105', isSel);
        btn.classList.toggle('bg-slate-900/70', !isSel);
      });
    }

    function drawGemDragonShowcaseFrame(now) {
      if (!gemDragonPreview.active) return;
      const modal = document.getElementById('gem-gacha-modal');
      if (!modal || modal.classList.contains('hidden')) {
        stopGemDragonPreview();
        return;
      }
      if (gemDragonPreview.autoCycle && now - gemDragonPreview.lastSwitchMs >= 4600) {
        selectGemDragonPreview(gemDragonPreview.idx + 1, false);
      }

      const canvas = document.getElementById('gem-dragon-preview-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.45;
        const t = now * 0.001;
        const item = GEM_DRAGON_SHOWCASE[gemDragonPreview.idx] || GEM_DRAGON_SHOWCASE[0];

        // Rich Elemental Sky Backdrop
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, item.bgTop);
        bg.addColorStop(0.55, item.bgMid);
        bg.addColorStop(1, item.bgBot);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Soft Radial Energy Aura behind the Dragon
        const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, W * 0.52);
        aura.addColorStop(0, item.glowCol + '55');
        aura.addColorStop(0.55, item.wingCol + '22');
        aura.addColorStop(1, 'rgba(2,6,23,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, W, H);

        // Element-Specific Background FX
        if (item.id === 'galaxy') {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 0.65);
          for (let arm = 0; arm < 3; arm++) {
            ctx.strokeStyle = arm === 0 ? 'rgba(56,189,248,0.42)' : (arm === 1 ? 'rgba(232,121,249,0.42)' : 'rgba(253,224,71,0.34)');
            ctx.lineWidth = 4;
            ctx.beginPath();
            for (let s = 0; s < 28; s++) {
              const a = arm * (Math.PI * 2 / 3) + s * 0.24;
              const rr = 14 + s * 6.5;
              if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.52);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.52);
            }
            ctx.stroke();
          }
          ctx.restore();
          // Twinkling stars
          for (let s = 0; s < 36; s++) {
            const sx = (s * 97 + t * (8 + (s % 4) * 4)) % W;
            const sy = (s * 53) % (H * 0.85);
            ctx.fillStyle = s % 3 === 0 ? '#67e8f9' : (s % 3 === 1 ? '#fde047' : '#ffffff');
            ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + s));
            ctx.beginPath();
            ctx.arc(sx, sy, 1.4 + (s % 3) * 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (item.id === 'darkness') {
          ctx.save();
          ctx.translate(cx, cy - 8);
          ctx.fillStyle = '#020617';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 32;
          ctx.beginPath();
          ctx.arc(0, 0, 56, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3.5;
          ctx.rotate(t * 1.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, 96, 26, 0.25, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (item.id === 'light') {
          ctx.save();
          ctx.translate(cx, cy - 10);
          ctx.rotate(t * 0.35);
          for (let r = 0; r < 14; r++) {
            const a = (r / 14) * Math.PI * 2;
            ctx.fillStyle = r % 2 === 0 ? 'rgba(254,240,138,0.18)' : 'rgba(255,255,255,0.12)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a - 0.08) * 240, Math.sin(a - 0.08) * 240);
            ctx.lineTo(Math.cos(a + 0.08) * 240, Math.sin(a + 0.08) * 240);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        } else if (item.id === 'lightning') {
          ctx.strokeStyle = '#fde047';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.6;
          for (let b = 0; b < 3; b++) {
            const bx = cx + (b - 1) * 145 + Math.sin(t * 9 + b) * 10;
            ctx.beginPath();
            ctx.moveTo(bx, 0);
            ctx.lineTo(bx - 16, H * 0.28);
            ctx.lineTo(bx + 14, H * 0.52);
            ctx.lineTo(bx - 10, H * 0.78);
            ctx.stroke();
          }
          ctx.shadowBlur = 0;
        } else if (item.id === 'fire') {
          for (let m = 0; m < 18; m++) {
            const mx = (m * 73 + Math.sin(t * 2 + m) * 18) % W;
            const my = H - ((t * 58 + m * 41) % (H + 20));
            ctx.fillStyle = m % 2 === 0 ? '#fb923c' : '#fde047';
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.arc(mx, my, 2.2 + (m % 3), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (item.id === 'water') {
          ctx.strokeStyle = 'rgba(125,211,252,0.36)';
          ctx.lineWidth = 3;
          for (let wv = 0; wv < 3; wv++) {
            ctx.beginPath();
            for (let x = 0; x <= W; x += 22) {
              const y = H * 0.62 + wv * 22 + Math.sin(x * 0.025 + t * 3.4 + wv) * 10;
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        } else if (item.id === 'wind') {
          ctx.strokeStyle = 'rgba(110,231,183,0.40)';
          ctx.lineWidth = 2.8;
          for (let r = 0; r < 5; r++) {
            const rr = 58 + r * 24 + Math.sin(t * 4 + r) * 6;
            ctx.beginPath();
            ctx.ellipse(cx, cy + (r - 2) * 16, rr, rr * 0.24, 0, t * 2 + r, t * 2 + r + Math.PI * 1.4);
            ctx.stroke();
          }
        } else if (item.id === 'earth') {
          for (let rk = 0; rk < 7; rk++) {
            const a = t * 0.9 + (rk / 7) * Math.PI * 2;
            const rx = cx + Math.cos(a) * 135;
            const ry = cy + Math.sin(a) * 46;
            ctx.fillStyle = rk % 2 === 0 ? '#78716c' : '#f59e0b';
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(rx, ry - 11);
            ctx.lineTo(rx + 10, ry);
            ctx.lineTo(rx, ry + 11);
            ctx.lineTo(rx - 10, ry);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        // Majestic Animated Elemental Dragon Silhouette in Center Stage!
        const bobY = Math.sin(t * 2.8) * 7;
        const flap = Math.sin(t * 4.8) * 20;
        ctx.save();
        ctx.translate(cx, cy + bobY);

        // Extra Astral / Seraphim Wings for Light & Galaxy Dragons!
        if (item.id === 'light' || item.id === 'galaxy') {
          ctx.globalAlpha = 0.65;
          for (const side of [-1, 1]) {
            ctx.fillStyle = item.id === 'galaxy' ? '#38bdf8' : '#fef08a';
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(side * 126, -78 + flap * 0.7);
            ctx.lineTo(side * 145, -24 + flap * 0.5);
            ctx.lineTo(side * 72, -4);
            ctx.closePath();
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Primary Swept Bat-Like Dragon Wings
        ctx.shadowColor = item.glowCol;
        ctx.shadowBlur = 22;
        for (const side of [-1, 1]) {
          ctx.fillStyle = item.wingCol;
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(side * 112, -56 + flap);
          ctx.lineTo(side * 150, -6 + flap * 0.65);
          ctx.lineTo(side * 96, 26);
          ctx.lineTo(side * 48, 12);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = item.glowCol;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Sculpted Chest, Neck, Horns, Tail & Glowing Eyes
        ctx.fillStyle = item.bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 14, 22, 38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = item.glowCol;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Whip Tail
        ctx.strokeStyle = item.bodyCol;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 48);
        ctx.quadraticCurveTo(Math.sin(t * 4) * 24, 72, Math.sin(t * 4 + 1) * 34, 92);
        ctx.stroke();

        // S-Neck & Head
        ctx.fillStyle = item.bodyCol;
        ctx.beginPath();
        ctx.moveTo(-12, -20);
        ctx.lineTo(-6, -58);
        ctx.lineTo(6, -58);
        ctx.lineTo(12, -20);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, -64, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Swept Horns
        ctx.fillStyle = item.eyeCol;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 9, -74);
          ctx.lineTo(side * 28, -104);
          ctx.lineTo(side * 16, -68);
          ctx.closePath();
          ctx.fill();
        }

        // Glowing Dragon Eyes & Chest Core Gem
        ctx.shadowBlur = 12;
        ctx.shadowColor = item.eyeCol;
        ctx.fillStyle = item.eyeCol;
        ctx.beginPath();
        ctx.arc(-6, -66, 3.4, 0, Math.PI * 2);
        ctx.arc(6, -66, 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(7, 10);
        ctx.lineTo(0, 22);
        ctx.lineTo(-7, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Subtle Saturn Rings around Galaxy Dragon
        if (item.id === 'galaxy') {
          ctx.save();
          ctx.translate(cx, cy + bobY + 8);
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 92, 22, -0.22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, 108, 28, 0.24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Bottom Cinematic Gradient Scrim for text clarity
        const scrim = ctx.createLinearGradient(0, H * 0.56, 0, H);
        scrim.addColorStop(0, 'rgba(2,6,23,0)');
        scrim.addColorStop(1, 'rgba(2,6,23,0.92)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, H * 0.56, W, H * 0.44);
      }

      gemDragonPreview.rafId = requestAnimationFrame(drawGemDragonShowcaseFrame);
    }

    function startGemDragonPreview() {
      const pillsWrap = document.getElementById('gem-dragon-selector-pills');
      if (pillsWrap && pillsWrap.children.length === 0) {
        pillsWrap.innerHTML = GEM_DRAGON_SHOWCASE.map((d, idx) => `
          <button type="button" data-gem-dragon-idx="${idx}" title="${d.name}" class="px-2 py-1 rounded-xl border border-white/20 bg-slate-900/70 hover:bg-white/20 text-xs font-display font-bold text-white flex items-center gap-1 transition">
            <span>${d.icon}</span><span class="hidden sm:inline text-[10px]">${d.id === 'lightning' ? 'Volt' : (d.id === 'darkness' ? 'Dark' : d.id.charAt(0).toUpperCase() + d.id.slice(1))}</span>
          </button>
        `).join('');
        pillsWrap.querySelectorAll('[data-gem-dragon-idx]').forEach((btn) => {
          btn.addEventListener('click', () => selectGemDragonPreview(Number(btn.dataset.gemDragonIdx), true));
        });
      }
      // If player owns/equipped an Elemental Orb, spotlight it first!
      const activeO = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      if (activeO) {
        const foundIdx = GEM_DRAGON_SHOWCASE.findIndex((d) => d.id === activeO.element);
        if (foundIdx >= 0) gemDragonPreview.idx = foundIdx;
      }
      gemDragonPreview.active = true;
      gemDragonPreview.lastSwitchMs = performance.now();
      updateGemDragonPreviewMetaUI();
      if (gemDragonPreview.rafId) cancelAnimationFrame(gemDragonPreview.rafId);
      gemDragonPreview.rafId = requestAnimationFrame(drawGemDragonShowcaseFrame);
    }

    function stopGemDragonPreview() {
      gemDragonPreview.active = false;
      if (gemDragonPreview.rafId) {
        cancelAnimationFrame(gemDragonPreview.rafId);
        gemDragonPreview.rafId = null;
      }
    }

