    'use strict';

    // -------------------------------------------------------------------------
    // 10B. COIN GACHA SYSTEM (3-SLOT 5🪙, 5-SLOT 10🪙, ROULETTE 15🪙 -> GEMS!)
    // -------------------------------------------------------------------------
    const quickGacha = {
      active: false,
      timerId: null,
      rafId: null,
      skipNow: null,
      countRafIds: []
    };

    function isAnyGachaSpinning() {
      return gachaMachines.classic.isSpinning || gachaMachines.mega.isSpinning || gachaMachines.roulette.isSpinning || quickGacha.active;
    }

    // Fair Anti-Ambush Cursed Gacha Summon Queue (Works identically in BOTH Singleplayer & Co-op!)
    // - UNCAPPED: Every cursed roll spawns (roll 10 => all 10 spawn!).
    // - Never spawns Special enemies while you are still inside Gacha/Gear menus!
    // - NEVER surrounds the player: all portals open on ONE distant side (28-42m away in a ~80° wedge
    //   biased toward open arena space) so you ALWAYS have ~280° of clear escape room!
    function queueGachaCurseSummon(enemyType) {
      if (!gameState.pendingGachaSummons) {
        gameState.pendingGachaSummons = { salamander: 0, crimson: 0 };
      }
      const key = enemyType === 'crimson' ? 'crimson' : 'salamander';
      gameState.pendingGachaSummons[key] = (gameState.pendingGachaSummons[key] || 0) + 1;
      updatePendingGachaCurseBanner();
    }

    function updatePendingGachaCurseBanner() {
      const bar = document.getElementById('gacha-pending-curse-bar');
      const txt = document.getElementById('gacha-pending-curse-text');
      if (!bar || !txt) return;
      const p = gameState.pendingGachaSummons || { salamander: 0, crimson: 0 };
      const total = (p.salamander || 0) + (p.crimson || 0);
      if (total > 0) {
        const parts = [];
        if (p.salamander > 0) parts.push(`🧪 Plague Doctor ×${p.salamander}`);
        if (p.crimson > 0) parts.push(`⚔️ Crimson Dread-Knight ×${p.crimson}`);
        txt.textContent = `⚠️ CURSED HORDE QUEUED (${total}): ${parts.join(' • ')} — Will emerge on ONE distant side (30m+ away) AFTER you exit menus!`;
        bar.classList.remove('hidden');
      } else {
        bar.classList.add('hidden');
      }
    }

    function releasePendingGachaSummons() {
      const p = gameState.pendingGachaSummons;
      if (!p || ((p.salamander || 0) + (p.crimson || 0)) <= 0) return;
      if (!gameState.started || gameState.gameOver || gameState.victory || gameState.modalOpen) return;
      const coopRel = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (coopRel && (coopRel.myDowned || coopRel.matchEnded)) return;

      const list = [];
      for (let i = 0; i < (p.salamander || 0); i++) list.push('salamander');
      for (let i = 0; i < (p.crimson || 0); i++) list.push('crimson');
      p.salamander = 0;
      p.crimson = 0;
      updatePendingGachaCurseBanner();

      // Choose ONE breach direction in open arena space maximizing clearance from ALL living players (Solo + Co-op!)
      const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 8;
      const allLiving = (coopRel && typeof coopRel.getAllLivingPlayers === 'function')
        ? coopRel.getAllLivingPlayers()
        : [player];
      const minClearanceToAnyPlayer = (cx, cz) => {
        let m = Infinity;
        for (const pl of allLiving) {
          const d = Math.hypot(cx - pl.x, cz - pl.z);
          if (d < m) m = d;
        }
        return m;
      };

      let bestBaseAng = Math.random() * Math.PI * 2;
      let bestScore = -1e9;
      const seedOff = Math.random() * Math.PI * 2;
      for (let c = 0; c < 12; c++) {
        const candAng = seedOff + (c / 12) * Math.PI * 2;
        const tx = player.x + Math.cos(candAng) * 34;
        const tz = player.z + Math.sin(candAng) * 34;
        const cx = Math.max(-bound, Math.min(bound, tx));
        const cz = Math.max(-bound, Math.min(bound, tz));
        const borderPenalty = Math.hypot(tx - cx, tz - cz) * 2.5;
        const clear = minClearanceToAnyPlayer(cx, cz);
        const score = clear - borderPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestBaseAng = candAng;
        }
      }
      const baseAng = bestBaseAng;

      // Focus ALL portals inside a single ~80° wedge (never 360° surrounding any player!)
      // Layer rows deeper (28m -> 42m) when many are queued, with staggered wave emergence!
      const perRow = 5;
      const portalsToSpawn = [];
      list.forEach((sType, idx) => {
        const row = Math.floor(idx / perRow);
        const col = idx % perRow;
        const rowCount = Math.min(perRow, list.length - row * perRow);
        const spreadT = rowCount <= 1 ? 0 : (col / (rowCount - 1)) - 0.5;
        const ang = baseAng + spreadT * 1.35 + (Math.random() - 0.5) * 0.14;
        const dist = 28 + row * 6.5 + Math.random() * 5.0;
        let px = Math.max(-bound, Math.min(bound, player.x + Math.cos(ang) * dist));
        let pz = Math.max(-bound, Math.min(bound, player.z + Math.sin(ang) * dist));

        // If clamping pushed a portal too close to any living player, nudge outward along baseAng
        if (minClearanceToAnyPlayer(px, pz) < 20) {
          for (const tryAng of [baseAng, baseAng + 0.35, baseAng - 0.35]) {
            const altX = Math.max(-bound, Math.min(bound, player.x + Math.cos(tryAng) * 32));
            const altZ = Math.max(-bound, Math.min(bound, player.z + Math.sin(tryAng) * 32));
            if (minClearanceToAnyPlayer(altX, altZ) > minClearanceToAnyPlayer(px, pz)) {
              px = altX;
              pz = altZ;
            }
          }
        }

        const portalDelay = Number(Math.min(5.5, 2.5 + idx * 0.25).toFixed(2));
        portalsToSpawn.push({
          kind: 'curse_portal',
          x: Number(px.toFixed(2)),
          z: Number(pz.toFixed(2)),
          radius: 3.4,
          duration: portalDelay,
          colorHex: sType === 'crimson' ? 0xdc2626 : 0xa3e635,
          summonType: sType
        });
      });

      if (coopRel && !coopRel.isHost) {
        // Ask Host to authoritatively open & broadcast all curse portals so EVERY teammate sees them!
        coopRel.sendToHost({
          type: 'coop_curse_portals_req',
          portals: portalsToSpawn
        });
      } else if (typeof spawnGroundHazard === 'function') {
        portalsToSpawn.forEach((pCfg) => spawnGroundHazard(pCfg));
      }

      const salCnt = list.filter((x) => x === 'salamander').length;
      const crmCnt = list.filter((x) => x === 'crimson').length;
      if (typeof showToast === 'function') {
        showToast(
          `⚠️ CURSED GACHA RIFT! ${salCnt ? `🧪×${salCnt} ` : ''}${crmCnt ? `⚔️×${crmCnt} ` : ''}opening on one distant flank (30m+ away) in 2.5s!`,
          'warn',
          true
        );
      }
    }

    function skipActiveCoinGachaSpins() {
      if (!isAnyGachaSpinning()) return false;
      let skipped = false;
      if (quickGacha.active && typeof quickGacha.skipNow === 'function') {
        const fn = quickGacha.skipNow;
        quickGacha.skipNow = null;
        fn();
        skipped = true;
      }
      ['classic', 'mega', 'roulette'].forEach((id) => {
        const m = gachaMachines[id];
        if (m && m.isSpinning && typeof m.skipResolve === 'function') {
          const fn = m.skipResolve;
          m.skipResolve = null;
          fn();
          skipped = true;
        }
      });
      if (skipped && typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') {
        sound.playUiClick();
      }
      return skipped;
    }

    function cancelAllGachaSpins() {
      ['classic', 'mega'].forEach((id) => {
        const m = gachaMachines[id];
        if (m.tickInterval) { clearInterval(m.tickInterval); m.tickInterval = null; }
        m.timers.forEach((t) => clearTimeout(t));
        m.timers = [];
        m.skipResolve = null;
        m.isSpinning = false;
        const cab = document.getElementById(`gacha-cabinet-${id}`);
        if (cab) cab.classList.remove('cabinet-spinning');
      });
      if (gachaMachines.roulette.rafId) {
        cancelAnimationFrame(gachaMachines.roulette.rafId);
        gachaMachines.roulette.rafId = null;
      }
      gachaMachines.roulette.skipResolve = null;
      gachaMachines.roulette.isSpinning = false;
      const rcab = document.getElementById('gacha-cabinet-roulette');
      if (rcab) rcab.classList.remove('cabinet-spinning');
      if (chestCutscene.rafId) {
        cancelAnimationFrame(chestCutscene.rafId);
        chestCutscene.rafId = null;
      }
      chestCutscene.active = false;
      chestCutscene.wonDragon = false;
      const ccOv = document.getElementById('chest-cutscene-overlay');
      if (ccOv) ccOv.classList.add('hidden');
      if (quickGacha.timerId) {
        clearTimeout(quickGacha.timerId);
        quickGacha.timerId = null;
      }
      if (quickGacha.rafId) {
        cancelAnimationFrame(quickGacha.rafId);
        quickGacha.rafId = null;
      }
      quickGacha.skipNow = null;
      quickGacha.countRafIds.forEach((id) => cancelAnimationFrame(id));
      quickGacha.countRafIds = [];
      quickGacha.active = false;
      gameState.isSpinning = false;
    }

    function drawRouletteWheel() {
      const canvas = document.getElementById('roulette-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const outerR = w * 0.47;
      const innerR = outerR * 0.34;
      const n = ROULETTE_POCKETS.length;
      const slice = (Math.PI * 2) / n;

      ctx.clearRect(0, 0, w, h);

      // Outer gold bezel
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();

      // Rotating wedges
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(gachaMachines.roulette.wheelAngle);

      ROULETTE_POCKETS.forEach((p, idx) => {
        const a0 = idx * slice;
        const a1 = (idx + 1) * slice;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, outerR, a0, a1);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const mid = a0 + slice / 2;
        ctx.save();
        ctx.rotate(mid);
        ctx.translate(outerR * 0.74, 0);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = p.type === 'green_x3' ? '900 15px Fredoka, sans-serif' : '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, 0, 0);
        ctx.restore();
      });

      // Inner wooden hub & gold star cap
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.fillStyle = '#78350f';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, innerR * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.restore();

      // Ivory Roulette Ball
      const bx = cx + Math.cos(gachaMachines.roulette.ballAngle) * gachaMachines.roulette.ballRadius;
      const by = cy + Math.sin(gachaMachines.roulette.ballAngle) * gachaMachines.roulette.ballRadius;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
    }

    function initSlotReels() {
      cancelAllGachaSpins();
      const initClassic = ['💎', '🪙', '🍀'];
      for (let i = 0; i < 3; i++) {
        const strip = document.getElementById(`classic-reel-strip-${i}`);
        const winEl = document.getElementById(`classic-reel-win-${i}`);
        if (strip) {
          strip.innerHTML = `<div class="reel-cell">${initClassic[i]}</div>`;
          strip.style.transition = 'none';
          strip.style.transform = 'translateY(0px)';
        }
        if (winEl) winEl.classList.remove('reel-locked-dragon', 'reel-locked-gold', 'reel-locked-lightning', 'reel-locked-joker', 'reel-locked-crimson');
      }

      const initMega = ['💎', '🪙', '🍀', '⚡', '⭐'];
      for (let i = 0; i < 5; i++) {
        const strip = document.getElementById(`mega-reel-strip-${i}`);
        const winEl = document.getElementById(`mega-reel-win-${i}`);
        if (strip) {
          strip.innerHTML = `<div class="reel-cell">${initMega[i]}</div>`;
          strip.style.transition = 'none';
          strip.style.transform = 'translateY(0px)';
        }
        if (winEl) winEl.classList.remove('reel-locked-dragon', 'reel-locked-gold', 'reel-locked-lightning', 'reel-locked-joker', 'reel-locked-crimson');
      }

      const slice = (Math.PI * 2) / ROULETTE_POCKETS.length;
      gachaMachines.roulette.wheelAngle = -Math.PI / 2 - slice / 2;
      gachaMachines.roulette.ballAngle = -Math.PI / 2;
      gachaMachines.roulette.ballRadius = 82;
      drawRouletteWheel();

      ['classic', 'mega', 'roulette'].forEach((id) => {
        const cab = document.getElementById(`gacha-cabinet-${id}`);
        if (cab) cab.classList.remove('cabinet-spinning', 'cabinet-jackpot', 'cabinet-lightning', 'cabinet-joker', 'cabinet-crimson');
      });
    }

    function getEffectiveCoinGachaCost(machineId) {
      const base = GACHA_COSTS[machineId] || 5;
      const b = (typeof getEquipmentBonuses === 'function') ? getEquipmentBonuses() : null;
      const disc = Math.min(0.50, Math.max(0, (b && b.gachaCostDiscount) || 0));
      return Math.max(2, Math.round(base * (1 - disc)));
    }

    function getCoinSlotOdds(isMega) {
      const b = (typeof getEquipmentBonuses === 'function') ? getEquipmentBonuses() : null;
      const luck = Math.min(0.75, Math.max(0, (b && b.gamblerLuckBoost) || 0));
      const goodMult = 1 + luck;
      const curseMult = Math.max(0.40, 1 - luck * 1.15);
      return {
        pDiamond:   (isMega ? 0.16 : 0.12) * goodMult,
        pCoins:     (isMega ? 0.10 : 0.08) * goodMult,
        pClover:    (isMega ? 0.09 : 0.07) * goodMult,
        pLightning: (isMega ? 0.09 : 0.07) * goodMult,
        pStar:      (isMega ? 0.08 : 0.06) * goodMult,
        pJoker:     0.085 * curseMult,
        pCrimson:   0.085 * curseMult
      };
    }

    function pickWeightedRoulettePocketIndex() {
      const b = (typeof getEquipmentBonuses === 'function') ? getEquipmentBonuses() : null;
      const luck = Math.min(0.75, Math.max(0, (b && b.gamblerLuckBoost) || 0));
      const totalPockets = ROULETTE_POCKETS.length;
      const weights = [];
      let sumW = 0;
      for (let idx = 0; idx < totalPockets; idx++) {
        const pt = ROULETTE_POCKETS[idx].type;
        let w = 1.0;
        if (pt === 'joker' || pt === 'crimson') w = Math.max(0.42, 1.095 - luck * 1.10);
        else if (pt === 'miss') w = Math.max(0.35, 1.0 - luck * 0.90);
        else if (pt === 'diamond' || pt === 'green_x3') w = 1.0 + luck * 1.55;
        else w = 1.0 + luck * 0.65;
        weights.push(w);
        sumW += w;
      }
      let rRoll = Math.random() * sumW;
      for (let idx = 0; idx < totalPockets; idx++) {
        rRoll -= weights[idx];
        if (rRoll <= 0) return idx;
      }
      return totalPockets - 1;
    }

    function updateGachaUI() {
      gameState.isSpinning = isAnyGachaSpinning();

      const cEl = document.getElementById('gacha-coins');
      const gEl = document.getElementById('gacha-gems-display');
      const aEl = document.getElementById('gacha-attempts');
      if (cEl) cEl.textContent = `${gameState.coins} 🪙`;
      if (gEl) gEl.textContent = `${gameState.gems} 💎`;
      if (aEl) aEl.textContent = gameState.attempts;

      // HUD Coin Gacha button (remains usable to farm Gems even after Dragon, pulses when >= 5 coins)
      const classicCostNow = getEffectiveCoinGachaCost('classic');
      const openBtn = document.getElementById('btn-open-gacha');
      if (openBtn) {
        if (gameState.coins >= classicCostNow) openBtn.classList.add('gacha-ready-pulse');
        else openBtn.classList.remove('gacha-ready-pulse');
      }

      const btnConfigs = [
        { id: 'classic',  elId: 'btn-spin-classic',  icon: '🎰', label: 'SPIN CLASSIC',  cost: classicCostNow },
        { id: 'mega',     elId: 'btn-spin-mega',     icon: '👑', label: 'SPIN MEGA',     cost: getEffectiveCoinGachaCost('mega') },
        { id: 'roulette', elId: 'btn-spin-roulette', icon: '🎡', label: 'SPIN ROULETTE', cost: getEffectiveCoinGachaCost('roulette') }
      ];

      btnConfigs.forEach((cfg) => {
        const btn = document.getElementById(cfg.elId);
        const m = gachaMachines[cfg.id];
        if (!btn) return;

        if (quickGacha.active) {
          btn.disabled = true;
          btn.textContent = `${cfg.icon} QUICK BLITZ...`;
        } else if (m.isSpinning) {
          btn.disabled = true;
          btn.textContent = `${cfg.icon} SPINNING...`;
        } else if (gameState.coins < cfg.cost) {
          btn.disabled = true;
          btn.textContent = gameState.coins < 0
            ? `💸 IN DEBT (${gameState.coins} 🪙)`
            : `Need ${cfg.cost - gameState.coins} More 🪙 (${cfg.cost} 🪙)`;
        } else {
          btn.disabled = false;
          const spinGem = COIN_GACHA_SPIN_GEM_BONUS[cfg.id] || 0;
          btn.textContent = `${cfg.icon} ${cfg.label} (${cfg.cost} 🪙 → +${spinGem} 💎)`;
        }
      });

      const quickBtn = document.getElementById('btn-quick-gacha');
      const quickTxt = document.getElementById('quick-gacha-btn-text');
      if (quickBtn && quickTxt) {
        const individualBusy = gachaMachines.classic.isSpinning || gachaMachines.mega.isSpinning || gachaMachines.roulette.isSpinning;
        if (quickGacha.active) {
          quickBtn.disabled = true;
        } else if (individualBusy) {
          quickBtn.disabled = true;
          quickTxt.textContent = 'WAIT FOR CURRENT SPINS TO FINISH...';
        } else if (gameState.coins < classicCostNow) {
          quickBtn.disabled = true;
          quickTxt.textContent = gameState.coins < 0
            ? `QUICK GACHA (IN DEBT: ${gameState.coins} 🪙)`
            : `QUICK GACHA ALL COINS (Need ${classicCostNow}+ 🪙)`;
        } else {
          quickBtn.disabled = false;
          quickTxt.textContent = `QUICK GACHA ALL ${gameState.coins} 🪙 [X] (3-Slot → 5-Slot → Roulette)`;
        }
      }

      updatePendingGachaCurseBanner();
      const bailoutBtn = document.getElementById('btn-bailout');
      if (bailoutBtn) {
        if (!gameState.isDragon && gameState.coins <= 0) {
          bailoutBtn.classList.remove('hidden');
          if (typeof isExtremeMode === 'function' && isExtremeMode()) {
            bailoutBtn.disabled = true;
            bailoutBtn.textContent = '🚫 EXTREME MODE: ZERO SAFETY NET (NO BAILOUT!)';
          } else if (gameState.bailoutCooldown > 0) {
            bailoutBtn.disabled = true;
            bailoutBtn.textContent = `⏳ Emergency Bailout Ready in ${Math.ceil(gameState.bailoutCooldown)}s`;
          } else {
            bailoutBtn.disabled = false;
            bailoutBtn.textContent = '🙏 EMERGENCY BAILOUT (+5 🪙)';
          }
        } else {
          bailoutBtn.classList.add('hidden');
        }
      }
    }

    function openGachaModal() {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (chestCutscene.active) return;
      ['gem-gacha-modal', 'gear-modal', 'gear-index-modal', 'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      gameState.modalOpen = true;
      input.attackHeld = false;
      updateGachaUI();
      document.getElementById('gacha-modal').classList.remove('hidden');
      drawRouletteWheel();
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeGachaModal() {
      if (isAnyGachaSpinning()) {
        showToast('⏳ Wait for active Coin Gacha spins to finish!', 'info');
        return;
      }
      gameState.modalOpen = false;
      document.getElementById('gacha-modal').classList.add('hidden');
      const ch = document.getElementById('coin-gacha-help-modal');
      if (ch) ch.classList.add('hidden');
      const qr = document.getElementById('quick-gacha-results-modal');
      if (qr) qr.classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function triggerLightningFlash(machineId = 'classic') {
      sound.playLightning();
      const overlay = document.getElementById('lightning-overlay');
      const svg = document.getElementById(`gacha-lightning-svg-${machineId}`);
      if (svg) svg.classList.remove('hidden');
      if (!overlay) return;
      overlay.classList.remove('hidden', 'animate-lightning-flash');
      void overlay.offsetWidth;
      overlay.classList.add('animate-lightning-flash');
      if (overlay._hideT) clearTimeout(overlay._hideT);
      overlay._hideT = setTimeout(() => overlay.classList.add('hidden'), 750);
    }

    function applyGamblerCoinSpinBonus(tally = null) {
      recordClassProgress('coin_spins', 1);
      const b = getEquipmentBonuses();
      let bonusGem = 0;
      if (b.gamblerExtraGemChance > 0 && Math.random() < b.gamblerExtraGemChance) {
        modifyGems(1);
        bonusGem = 1;
        if (tally) {
          tally.spinGems += 1;
          tally.totalGems += 1;
        }
      }
      if (b.gamblerMatEveryNSpins > 0) {
        runBuildState.gamblerSpinCounter += 1;
        if (runBuildState.gamblerSpinCounter % b.gamblerMatEveryNSpins === 0) {
          const mr = rollGemGachaMaterial();
          addMaterial(mr.id, 1);
          if (!tally) {
            const meta = getMaterialMeta(mr.id);
            showToast(`🎰 Gambler Sovereign Bonus: +1 ${meta ? meta.icon + ' ' + meta.name : mr.id}!`, 'success');
          }
        }
      }
      return bonusGem;
    }

    // Reworked Coin Slot Machine (Classic 3-slot 5🪙 -> 3 Gems, Mega 5-slot 10🪙 -> 5 Gems, NO Dragon!)
    function spinSlotMachine(machineId) {
      const isMega = machineId === 'mega';
      const cost = getEffectiveCoinGachaCost(machineId);
      const gemReward = COIN_GACHA_GEM_REWARDS[machineId];
      const m = gachaMachines[machineId];
      const reelCount = isMega ? 5 : 3;

      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (m.isSpinning || quickGacha.active || gameState.gameOver || gameState.victory || coopBlocked || gameState.coins < cost) return;

      sound.unlock();
      m.isSpinning = true;
      gameState.attempts += 1;
      const spinGemBonus = COIN_GACHA_SPIN_GEM_BONUS[machineId] || 1;
      modifyCoins(-cost);
      modifyGems(spinGemBonus); // Guaranteed +1 Gem per 3-slot / 5-slot spin!
      applyGamblerCoinSpinBonus();

      const roll = Math.random();
      let outcome = 'fail';
      let jokerWild = false;
      let targetSymbols = [];

      const fillReels = (sym, withWild = false) => {
        const arr = Array(reelCount).fill(sym);
        if (withWild) arr[reelCount - 1] = '🃏';
        return arr;
      };

      // NO Dragon chance in Coin Gacha — Diamond drops Blue Gems! (Gambler & Sets boost jackpot odds & cut curses!)
      const { pDiamond, pCoins, pClover, pLightning, pStar, pJoker, pCrimson } = getCoinSlotOdds(isMega);

      if (roll < pDiamond) {
        outcome = 'diamond';
        targetSymbols = fillReels('💎');
      } else if (roll < pDiamond + pCoins) {
        outcome = 'coins';
        jokerWild = Math.random() < 0.32;
        targetSymbols = fillReels('🪙', jokerWild);
      } else if (roll < pDiamond + pCoins + pClover) {
        outcome = 'clover';
        jokerWild = Math.random() < 0.32;
        targetSymbols = fillReels('🍀', jokerWild);
      } else if (roll < pDiamond + pCoins + pClover + pLightning) {
        outcome = 'lightning';
        jokerWild = Math.random() < 0.32;
        targetSymbols = fillReels('⚡', jokerWild);
      } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar) {
        outcome = 'star';
        targetSymbols = fillReels('⭐');
      } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar + pJoker) {
        outcome = 'joker';
        targetSymbols = fillReels('🃏');
      } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar + pJoker + pCrimson) {
        outcome = 'crimson';
        targetSymbols = fillReels('⚔️');
      } else {
        outcome = 'fail';
        // Near-miss tease for Blue Gems!
        if (Math.random() < 0.16) {
          const miss = NORMAL_SYMBOLS[Math.floor(Math.random() * NORMAL_SYMBOLS.length)];
          targetSymbols = fillReels('💎');
          targetSymbols[reelCount - 1] = miss;
        } else {
          const specialMatches = ['💎', '🪙', '🍀', '⚡', '⭐', '🃏', '⚔️'];
          const wildEligible = ['🪙', '🍀', '⚡'];
          let arr;
          do {
            arr = [];
            for (let k = 0; k < reelCount; k++) {
              arr.push(SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]);
            }
            const allSameSpecial = arr.every((s) => s === arr[0]) && specialMatches.includes(arr[0]);
            const firstWildable = wildEligible.includes(arr[0]);
            const isWildCombo = firstWildable && arr.slice(0, reelCount - 1).every((s) => s === arr[0]) && arr[reelCount - 1] === '🃏';
            if (!allSameSpecial && !isWildCombo) break;
          } while (true);
          targetSymbols = arr;
        }
      }

      const cabinet = document.getElementById(`gacha-cabinet-${machineId}`);
      const svg = document.getElementById(`gacha-lightning-svg-${machineId}`);
      const msgEl = document.getElementById(`gacha-message-${machineId}`);

      cabinet.classList.remove('cabinet-jackpot', 'cabinet-lightning', 'cabinet-joker', 'cabinet-crimson');
      cabinet.classList.add('cabinet-spinning');
      if (svg) svg.classList.add('hidden');

      msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-amber-100 border-2 border-amber-300 px-2.5 py-1 mb-2.5 font-bold text-xs text-amber-900';
      msgEl.textContent = `${isMega ? '👑' : '🎰'} +${spinGemBonus} 💎 Spin Bonus! Spinning for 💎 +${gemReward} Gems...`;

      const stopTimes = isMega ? [820, 1220, 1620, 2020, 2480] : [920, 1520, 2240];
      const cellHeight = isMega ? 76 : 92;
      m.tickInterval = setInterval(() => sound.playSlotTick(), 85);

      for (let i = 0; i < reelCount; i++) {
        const winEl = document.getElementById(`${machineId}-reel-win-${i}`);
        const strip = document.getElementById(`${machineId}-reel-strip-${i}`);
        winEl.classList.remove('reel-locked-dragon', 'reel-locked-gold', 'reel-locked-lightning', 'reel-locked-joker', 'reel-locked-crimson');

        const spinCells = (isMega ? 14 : 16) + i * (isMega ? 5 : 7);
        let html = '';
        for (let k = 0; k < spinCells; k++) {
          const sym = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
          html += `<div class="reel-cell">${sym}</div>`;
        }
        html += `<div class="reel-cell">${targetSymbols[i]}</div>`;

        strip.style.transition = 'none';
        strip.innerHTML = html;
        strip.style.transform = 'translateY(0px)';
        void strip.offsetHeight;

        strip.style.transition = `transform ${stopTimes[i]}ms cubic-bezier(0.14, 0.85, 0.22, 1)`;
        strip.style.transform = `translateY(-${spinCells * cellHeight}px)`;

        const stopTimer = setTimeout(() => {
          const s = targetSymbols[i];
          const isSpecial = ['💎', '🪙', '🍀', '⚡', '⭐'].includes(s);
          sound.playReelStop(isSpecial, i);

          if (s === '🍀') winEl.classList.add('reel-locked-dragon');
          else if (s === '🪙' || s === '⭐') winEl.classList.add('reel-locked-gold');
          else if (s === '⚡' || s === '💎') winEl.classList.add('reel-locked-lightning');
          else if (s === '🃏') winEl.classList.add('reel-locked-joker');
          else if (s === '⚔️') winEl.classList.add('reel-locked-crimson');

          if (i === reelCount - 2 && targetSymbols.slice(0, reelCount - 1).every((x) => x === '💎')) {
            msgEl.textContent = `💎 ONE REEL AWAY FROM +${gemReward} BLUE GEMS!!`;
          }
        }, stopTimes[i]);
        m.timers.push(stopTimer);
      }

      const finishSlotSpin = (wasSkipped = false) => {
        if (!m.isSpinning) return;
        m.skipResolve = null;
        if (m.tickInterval) { clearInterval(m.tickInterval); m.tickInterval = null; }
        m.timers.forEach((t) => clearTimeout(t));
        m.timers = [];
        cabinet.classList.remove('cabinet-spinning');
        m.isSpinning = false;

        if (wasSkipped) {
          for (let i = 0; i < reelCount; i++) {
            const winEl = document.getElementById(`${machineId}-reel-win-${i}`);
            const strip = document.getElementById(`${machineId}-reel-strip-${i}`);
            if (strip) {
              strip.style.transition = 'none';
              strip.innerHTML = `<div class="reel-cell">${targetSymbols[i]}</div>`;
              strip.style.transform = 'translateY(0px)';
            }
            if (winEl) {
              winEl.classList.remove('reel-locked-dragon', 'reel-locked-gold', 'reel-locked-lightning', 'reel-locked-joker', 'reel-locked-crimson');
              const s = targetSymbols[i];
              if (s === '🍀') winEl.classList.add('reel-locked-dragon');
              else if (s === '🪙' || s === '⭐') winEl.classList.add('reel-locked-gold');
              else if (s === '⚡' || s === '💎') winEl.classList.add('reel-locked-lightning');
              else if (s === '🃏') winEl.classList.add('reel-locked-joker');
              else if (s === '⚔️') winEl.classList.add('reel-locked-crimson');
            }
          }
        }

        const coopDoneSlot = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
        if (gameState.gameOver || gameState.victory || coopDoneSlot) {
          updateGachaUI();
          return;
        }

        if (outcome === 'diamond') {
          cabinet.classList.add('cabinet-lightning');
          sound.playGemGain();
          modifyGems(gemReward);
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 border-2 border-sky-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
          msgEl.textContent = `💎 GEM JACKPOT!! +${gemReward} BLUE GEMS!! (Total: ${gameState.gems} 💎)`;
        } else if (outcome === 'coins') {
          const prize = isMega ? 45 : 20;
          const xp = isMega ? 45 : 20;
          cabinet.classList.add('cabinet-jackpot');
          sound.playBigCoin();
          modifyCoins(prize);
          gainPlayerExp(xp);
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-amber-400 border-2 border-amber-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-amber-950';
          msgEl.textContent = jokerWild
            ? `🃏 JOKER WILDCARD! +${prize} 🪙 & +${xp} XP!`
            : `🪙 COIN JACKPOT!! +${prize} 🪙 & +${xp} XP!`;
        } else if (outcome === 'clover') {
          const dur = Number(((isMega ? 22.0 : 15.0) * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          const refund = isMega ? 15 : 5;
          const xp = isMega ? 60 : 35;
          cabinet.classList.add('cabinet-jackpot');
          sound.playPowerup();
          player.luckyTimer = Math.max(player.luckyTimer, dur);
          modifyCoins(refund);
          gainPlayerExp(xp);
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-500 border-2 border-emerald-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
          msgEl.textContent = `🍀 LUCKY CLOVER! 2x Coins/XP (${dur}s) +${refund} 🪙 +${xp} XP!`;
        } else if (outcome === 'lightning') {
          const dur = Number(((isMega ? 18.0 : 12.0) * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          const xp = isMega ? 70 : 40;
          cabinet.classList.add('cabinet-lightning');
          triggerLightningFlash(machineId);
          player.lightningTimer = Math.max(player.lightningTimer, dur);
          player.turboTimer = Math.max(player.turboTimer, dur);
          gainPlayerExp(xp);
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-sky-600 border-2 border-yellow-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-yellow-200';
          msgEl.textContent = `⚡ OVERCHARGE! 2x DMG + Rapid + Turbo (${dur}s) +${xp} XP!`;
        } else if (outcome === 'star') {
          const xp = isMega ? 130 : 60;
          cabinet.classList.add('cabinet-jackpot');
          sound.playLevelUp();
          gainPlayerExp(xp);
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-indigo-500 border-2 border-indigo-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
          msgEl.textContent = `⭐ STAR SURGE!! +${xp} XP (+Gem Dragon Odds)!`;
        } else if (outcome === 'joker') {
          const penalty = isMega ? -10 : -5;
          cabinet.classList.add('cabinet-joker');
          sound.playJokerLaugh();
          modifyCoins(penalty);
          queueGachaCurseSummon('salamander');
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-rose-600 border-2 border-lime-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
          msgEl.textContent = `🃏 JOKER CURSE! ${penalty} 🪙 — Plague Doctor 🧪 queued (spawns after you exit menus)!`;
          showToast('🃏🧪 JOKER CURSE QUEUED! Plague Doctor will emerge 2.5s AFTER you close menus!', 'warn');
        } else if (outcome === 'crimson') {
          cabinet.classList.add('cabinet-crimson');
          sound.playWarriorSummon();
          queueGachaCurseSummon('crimson');
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-red-700 border-2 border-rose-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
          msgEl.textContent = '⚔️ DUAL SWORD!! Crimson Dread-Knight queued (spawns after you exit menus)!';
          showToast('⚔️ DREAD-KNIGHT QUEUED! Will emerge from a 2.5s portal AFTER you close menus!', 'warn');
        } else {
          sound.playFail();
          msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-white border-2 border-slate-200 px-2.5 py-1 mb-2.5 font-bold text-xs text-slate-600';
          msgEl.textContent = targetSymbols.slice(0, reelCount - 1).every((x) => x === '💎')
            ? '😭 SO CLOSE to Blue Gems! Spin again!'
            : 'No match! Spin again or try another machine!';
        }

        updateGachaUI();
      };
      m.skipResolve = () => finishSlotSpin(true);
      const finalTimer = setTimeout(() => finishSlotSpin(false), stopTimes[reelCount - 1] + 120);
      m.timers.push(finalTimer);
    }

    // Reworked Lucky Roulette (15 coins, single Green x3, Diamond -> +10 Gems, NO Dragon!)
    function spinRouletteMachine() {
      const cost = getEffectiveCoinGachaCost('roulette');
      const gemReward = COIN_GACHA_GEM_REWARDS.roulette;
      const rm = gachaMachines.roulette;

      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (rm.isSpinning || quickGacha.active || gameState.gameOver || gameState.victory || coopBlocked || gameState.coins < cost) return;

      sound.unlock();
      rm.isSpinning = true;
      gameState.attempts += 1;
      const spinGemBonus = COIN_GACHA_SPIN_GEM_BONUS.roulette;
      modifyCoins(-cost);
      modifyGems(spinGemBonus); // Guaranteed +2 Gems per Roulette spin!
      applyGamblerCoinSpinBonus();

      const pocketIndex = pickWeightedRoulettePocketIndex();
      const pocket = ROULETTE_POCKETS[pocketIndex];
      const cabinet = document.getElementById('gacha-cabinet-roulette');
      const msgEl = document.getElementById('gacha-message-roulette');

      cabinet.classList.remove('cabinet-jackpot', 'cabinet-lightning', 'cabinet-joker', 'cabinet-crimson');
      cabinet.classList.add('cabinet-spinning');
      msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-100 border-2 border-emerald-300 px-2.5 py-1 mb-2.5 font-bold text-xs text-emerald-900';
      msgEl.textContent = `🎡 +${spinGemBonus} 💎 Spin Bonus! Spinning for 💎 +10 Gems or 🟢 Green x3...`;

      const n = ROULETTE_POCKETS.length;
      const slice = (Math.PI * 2) / n;
      const targetWheelMod = ((-Math.PI / 2) - (pocketIndex + 0.5) * slice);
      const startWheel = rm.wheelAngle;
      const normDiff = (((targetWheelMod - startWheel) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const finalWheel = startWheel + normDiff + Math.PI * 2 * 5;

      const startBall = -Math.PI / 2;
      const finalBall = -Math.PI / 2 - Math.PI * 2 * 6;
      const durationMs = 2650;
      const startTs = performance.now();
      rm.lastTickAt = startTs;

      const resolveRouletteSpin = (wasSkipped = false) => {
        if (!rm.isSpinning) return;
        rm.skipResolve = null;
        if (rm.rafId) { cancelAnimationFrame(rm.rafId); rm.rafId = null; }
        rm.isSpinning = false;
        cabinet.classList.remove('cabinet-spinning');
        if (wasSkipped) {
          rm.wheelAngle = finalWheel;
          rm.ballAngle = finalBall;
          rm.ballRadius = 74;
          drawRouletteWheel();
        }

          const coopDoneR = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
          if (gameState.gameOver || gameState.victory || coopDoneR) {
            updateGachaUI();
            return;
          }

          if (pocket.type === 'green_x3') {
            const payout = GACHA_COSTS.roulette * 3; // Always 45 coins even with Gambler discount!
            cabinet.classList.add('cabinet-jackpot');
            sound.playBigCoin();
            modifyCoins(payout);
            gainPlayerExp(80);
            player.luckyTimer = Math.max(player.luckyTimer, Number((20.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1)));
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-500 border-2 border-yellow-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = `🟢 GREEN x3 MULTIPLIER!! +${payout} 🪙, +80 XP & 2x Buff (20s)!`;
            showToast(`🟢 GREEN x3 MULTIPLIER HIT! +${payout} 🪙 & 2x Surge (20s)!`, 'success');
          } else if (pocket.type === 'diamond') {
            cabinet.classList.add('cabinet-lightning');
            sound.playGemGain();
            modifyGems(gemReward);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 border-2 border-sky-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = `💎 DIAMOND POCKET!! +${gemReward} BLUE GEMS!! (Total: ${gameState.gems} 💎)`;
          } else if (pocket.type === 'coins_big') {
            cabinet.classList.add('cabinet-jackpot');
            sound.playBigCoin();
            modifyCoins(30);
            gainPlayerExp(30);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-amber-400 border-2 border-amber-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-amber-950';
            msgEl.textContent = '🪙 RED WIN!! +30 🪙 & +30 XP!';
          } else if (pocket.type === 'coins_small') {
            sound.playCoin();
            modifyCoins(15);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-amber-100 border-2 border-amber-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-amber-900';
            msgEl.textContent = '🪙 BLACK REFUND! +15 🪙 Back!';
          } else if (pocket.type === 'clover') {
            cabinet.classList.add('cabinet-jackpot');
            sound.playPowerup();
            player.luckyTimer = Math.max(player.luckyTimer, Number((20.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1)));
            modifyCoins(15);
            gainPlayerExp(50);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-500 border-2 border-emerald-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = '🍀 LUCKY POCKET! 2x Coins/XP (20s) +15 🪙 +50 XP!';
          } else if (pocket.type === 'lightning') {
            cabinet.classList.add('cabinet-lightning');
            triggerLightningFlash('roulette');
            const rDur = Number((16.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
            player.lightningTimer = Math.max(player.lightningTimer, rDur);
            player.turboTimer = Math.max(player.turboTimer, rDur);
            gainPlayerExp(60);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-sky-600 border-2 border-yellow-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-yellow-200';
            msgEl.textContent = '⚡ ROULETTE OVERCHARGE! 2x DMG + Turbo (16s) +60 XP!';
          } else if (pocket.type === 'star') {
            cabinet.classList.add('cabinet-jackpot');
            sound.playLevelUp();
            gainPlayerExp(140);
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-indigo-500 border-2 border-indigo-200 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = '⭐ STAR POCKET!! +140 XP (+Gem Dragon Odds)!';
          } else if (pocket.type === 'joker') {
            cabinet.classList.add('cabinet-joker');
            sound.playJokerLaugh();
            modifyCoins(-10);
            queueGachaCurseSummon('salamander');
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-rose-600 border-2 border-lime-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = '🃏 JOKER POCKET! -10 🪙 — Plague Doctor 🧪 queued for after menus!';
            showToast('🃏🧪 JOKER CURSE QUEUED! Plague Doctor will emerge 2.5s AFTER you close menus!', 'warn');
          } else if (pocket.type === 'crimson') {
            cabinet.classList.add('cabinet-crimson');
            sound.playWarriorSummon();
            queueGachaCurseSummon('crimson');
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-red-700 border-2 border-rose-300 px-2.5 py-1 mb-2.5 font-display font-bold text-xs text-white';
            msgEl.textContent = '⚔️ DUAL SWORD POCKET!! Crimson Dread-Knight queued for after menus!';
            showToast('⚔️ DREAD-KNIGHT QUEUED! Will emerge from a 2.5s portal AFTER you close menus!', 'warn');
          } else {
            sound.playFail();
            msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-white border-2 border-slate-200 px-2.5 py-1 mb-2.5 font-bold text-xs text-slate-600';
            msgEl.textContent = '✖ Roulette Miss! Try again or spin the Slots!';
          }

          updateGachaUI();
      };

      rm.skipResolve = () => resolveRouletteSpin(true);

      const animateWheel = (now) => {
        if (!rm.isSpinning) return;
        const t = Math.min(1, (now - startTs) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3.2);

        rm.wheelAngle = startWheel + (finalWheel - startWheel) * eased;
        rm.ballAngle = startBall + (finalBall - startBall) * eased;
        rm.ballRadius = 92 - eased * 18;

        const tickIntervalMs = 55 + eased * 170;
        if (t < 0.96 && now - rm.lastTickAt >= tickIntervalMs) {
          rm.lastTickAt = now;
          sound.playSlotTick();
        }

        drawRouletteWheel();

        if (t < 1) {
          rm.rafId = requestAnimationFrame(animateWheel);
        } else {
          resolveRouletteSpin(false);
        }
      };

      rm.rafId = requestAnimationFrame(animateWheel);
    }

    // -------------------------------------------------------------------------
    // QUICK GACHA ALL COINS (3-Slot -> 5-Slot -> Roulette -> ... until < 5 coins)
    // -------------------------------------------------------------------------
    function spawnQuickMiniPop(machineId, text, bgClass = 'bg-sky-500 text-white') {
      const card = document.getElementById(`gacha-card-${machineId}`);
      if (!card) return;
      const badge = document.createElement('div');
      badge.className = `quick-mini-pop ${bgClass}`;
      badge.textContent = text;
      card.appendChild(badge);
      setTimeout(() => badge.remove(), 640);
    }

    function flashQuickMachine(machineId) {
      const card = document.getElementById(`gacha-card-${machineId}`);
      if (!card) return;
      card.classList.remove('quick-machine-flash');
      void card.offsetWidth;
      card.classList.add('quick-machine-flash');
    }

    function quickAnimateSlotReels(machineId, targetSymbols, cabinetClass = '') {
      const isMega = machineId === 'mega';
      const reelCount = isMega ? 5 : 3;
      const cellHeight = isMega ? 76 : 92;
      const cabinet = document.getElementById(`gacha-cabinet-${machineId}`);
      if (cabinet) {
        cabinet.classList.remove('cabinet-spinning', 'cabinet-jackpot', 'cabinet-lightning', 'cabinet-joker', 'cabinet-crimson');
        if (cabinetClass) cabinet.classList.add(cabinetClass);
      }

      for (let i = 0; i < reelCount; i++) {
        const winEl = document.getElementById(`${machineId}-reel-win-${i}`);
        const strip = document.getElementById(`${machineId}-reel-strip-${i}`);
        if (!strip || !winEl) continue;

        winEl.classList.remove('reel-locked-dragon', 'reel-locked-gold', 'reel-locked-lightning', 'reel-locked-joker', 'reel-locked-crimson');
        const spinCells = 3 + i;
        let html = '';
        for (let k = 0; k < spinCells; k++) {
          html += `<div class="reel-cell">${SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]}</div>`;
        }
        html += `<div class="reel-cell">${targetSymbols[i]}</div>`;

        strip.style.transition = 'none';
        strip.innerHTML = html;
        strip.style.transform = 'translateY(0px)';
        void strip.offsetHeight;

        strip.style.transition = `transform ${120 + i * 22}ms cubic-bezier(0.16, 0.85, 0.25, 1)`;
        strip.style.transform = `translateY(-${spinCells * cellHeight}px)`;

        const s = targetSymbols[i];
        if (s === '🍀') winEl.classList.add('reel-locked-dragon');
        else if (s === '🪙' || s === '⭐') winEl.classList.add('reel-locked-gold');
        else if (s === '⚡' || s === '💎') winEl.classList.add('reel-locked-lightning');
        else if (s === '🃏') winEl.classList.add('reel-locked-joker');
        else if (s === '⚔️') winEl.classList.add('reel-locked-crimson');
      }
    }

    function quickAnimateRoulettePocket(pocketIndex, cabinetClass = '') {
      const rm = gachaMachines.roulette;
      const n = ROULETTE_POCKETS.length;
      const slice = (Math.PI * 2) / n;
      rm.wheelAngle = ((-Math.PI / 2) - (pocketIndex + 0.5) * slice) + Math.PI * 2;
      rm.ballAngle = -Math.PI / 2;
      rm.ballRadius = 74;
      drawRouletteWheel();

      const cabinet = document.getElementById('gacha-cabinet-roulette');
      if (cabinet) {
        cabinet.classList.remove('cabinet-spinning', 'cabinet-jackpot', 'cabinet-lightning', 'cabinet-joker', 'cabinet-crimson');
        if (cabinetClass) cabinet.classList.add(cabinetClass);
      }
    }

    function executeSingleQuickSpin(machineId, tally) {
      const cost = getEffectiveCoinGachaCost(machineId);
      const spinGemBonus = COIN_GACHA_SPIN_GEM_BONUS[machineId] || 1;
      const gemReward = COIN_GACHA_GEM_REWARDS[machineId];

      gameState.attempts += 1;
      tally.totalSpins += 1;
      tally.machineSpins[machineId] += 1;
      tally.coinsSpent += cost;
      tally.spinGems += spinGemBonus;
      tally.totalGems += spinGemBonus;

      modifyCoins(-cost);
      modifyGems(spinGemBonus);
      applyGamblerCoinSpinBonus(tally);
      if (gameState.gameOver || gameState.victory) return null;

      if (machineId === 'classic' || machineId === 'mega') {
        const isMega = machineId === 'mega';
        const reelCount = isMega ? 5 : 3;
        const fillReels = (sym, withWild = false) => {
          const arr = Array(reelCount).fill(sym);
          if (withWild) arr[reelCount - 1] = '🃏';
          return arr;
        };

        const { pDiamond, pCoins, pClover, pLightning, pStar, pJoker, pCrimson } = getCoinSlotOdds(isMega);
        const roll = Math.random();

        if (roll < pDiamond) {
          modifyGems(gemReward);
          tally.jackpotGems += gemReward;
          tally.totalGems += gemReward;
          tally.diamondHits += 1;
          return {
            machineId,
            symbols: fillReels('💎'),
            cabinetClass: 'cabinet-lightning',
            popText: `+${spinGemBonus + gemReward} 💎 JACKPOT!`,
            popClass: 'bg-sky-500 text-white border border-sky-200',
            msgText: `💎 GEM JACKPOT!! +${gemReward} 💎 (+${spinGemBonus} spin bonus)`,
            tone: 'gem'
          };
        } else if (roll < pDiamond + pCoins) {
          const prize = isMega ? 45 : 20;
          const xp = isMega ? 45 : 20;
          const wild = Math.random() < 0.32;
          modifyCoins(prize);
          gainPlayerExp(xp);
          tally.bonusCoins += prize;
          tally.totalExp += xp;
          return {
            machineId,
            symbols: fillReels('🪙', wild),
            cabinetClass: 'cabinet-jackpot',
            popText: `+${prize} 🪙 +${xp} XP!`,
            popClass: 'bg-amber-400 text-amber-950 border border-yellow-100',
            msgText: `🪙 COIN JACKPOT!! +${prize} 🪙 & +${xp} XP!`,
            tone: 'coin'
          };
        } else if (roll < pDiamond + pCoins + pClover) {
          const dur = Number(((isMega ? 22.0 : 15.0) * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          const refund = isMega ? 15 : 5;
          const xp = isMega ? 60 : 35;
          const wild = Math.random() < 0.32;
          player.luckyTimer = Math.max(player.luckyTimer, dur);
          modifyCoins(refund);
          gainPlayerExp(xp);
          tally.bonusCoins += refund;
          tally.totalExp += xp;
          tally.cloverHits += 1;
          return {
            machineId,
            symbols: fillReels('🍀', wild),
            cabinetClass: 'cabinet-jackpot',
            popText: `🍀 2x Buff +${refund} 🪙`,
            popClass: 'bg-emerald-500 text-white border border-emerald-200',
            msgText: `🍀 LUCKY CLOVER! 2x Buff (${dur}s) +${refund} 🪙 +${xp} XP!`,
            tone: 'buff'
          };
        } else if (roll < pDiamond + pCoins + pClover + pLightning) {
          const dur = Number(((isMega ? 18.0 : 12.0) * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          const xp = isMega ? 70 : 40;
          const wild = Math.random() < 0.32;
          player.lightningTimer = Math.max(player.lightningTimer, dur);
          player.turboTimer = Math.max(player.turboTimer, dur);
          gainPlayerExp(xp);
          tally.totalExp += xp;
          tally.lightningHits += 1;
          return {
            machineId,
            symbols: fillReels('⚡', wild),
            cabinetClass: 'cabinet-lightning',
            popText: `⚡ 2x DMG +${xp} XP!`,
            popClass: 'bg-sky-600 text-yellow-200 border border-yellow-300',
            msgText: `⚡ OVERCHARGE! 2x DMG + Turbo (${dur}s) +${xp} XP!`,
            tone: 'buff'
          };
        } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar) {
          const xp = isMega ? 130 : 60;
          gainPlayerExp(xp);
          tally.totalExp += xp;
          return {
            machineId,
            symbols: fillReels('⭐'),
            cabinetClass: 'cabinet-jackpot',
            popText: `⭐ +${xp} XP!`,
            popClass: 'bg-indigo-500 text-white border border-indigo-200',
            msgText: `⭐ STAR SURGE!! +${xp} XP!`,
            tone: 'buff'
          };
        } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar + pJoker) {
          const penalty = isMega ? 10 : 5;
          modifyCoins(-penalty);
          queueGachaCurseSummon('salamander');
          tally.salamanders += 1;
          tally.jokerPenalty += penalty;
          return {
            machineId,
            symbols: fillReels('🃏'),
            cabinetClass: 'cabinet-joker',
            popText: `🃏 -${penalty} 🪙 (🧪 Queued!)`,
            popClass: 'bg-rose-600 text-lime-200 border border-lime-300',
            msgText: `🃏 JOKER CURSE! -${penalty} 🪙 — Plague Doctor queued!`,
            tone: 'curse'
          };
        } else if (roll < pDiamond + pCoins + pClover + pLightning + pStar + pJoker + pCrimson) {
          queueGachaCurseSummon('crimson');
          tally.crimsonWarriors += 1;
          return {
            machineId,
            symbols: fillReels('⚔️'),
            cabinetClass: 'cabinet-crimson',
            popText: `⚔️ DREAD-KNIGHT!`,
            popClass: 'bg-red-700 text-rose-100 border border-rose-300',
            msgText: `⚔️ DUAL SWORD!! Crimson Dread-Knight queued!`,
            tone: 'curse'
          };
        } else {
          const missArr = [];
          for (let k = 0; k < reelCount; k++) {
            missArr.push(NORMAL_SYMBOLS[Math.floor(Math.random() * NORMAL_SYMBOLS.length)]);
          }
          if (missArr.every((s) => s === missArr[0])) {
            missArr[reelCount - 1] = NORMAL_SYMBOLS[(NORMAL_SYMBOLS.indexOf(missArr[0]) + 1) % NORMAL_SYMBOLS.length];
          }
          return {
            machineId,
            symbols: missArr,
            cabinetClass: '',
            popText: `+${spinGemBonus} 💎`,
            popClass: 'bg-slate-700 text-sky-200 border border-sky-400/50',
            msgText: `+${spinGemBonus} 💎 Spin Bonus (No match)`,
            tone: 'tick'
          };
        }
      } else {
        const pocketIndex = pickWeightedRoulettePocketIndex();
        const pocket = ROULETTE_POCKETS[pocketIndex];

        if (pocket.type === 'green_x3') {
          const payout = GACHA_COSTS.roulette * 3;
          modifyCoins(payout);
          gainPlayerExp(80);
          const gDur = Number((20.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          player.luckyTimer = Math.max(player.luckyTimer, gDur);
          tally.bonusCoins += payout;
          tally.totalExp += 80;
          tally.cloverHits += 1;
          tally.greenX3Hits += 1;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-jackpot',
            popText: `🟢 x3! +${payout} 🪙!`,
            popClass: 'bg-emerald-500 text-yellow-200 border border-yellow-300',
            msgText: `🟢 GREEN x3!! +${payout} 🪙, +80 XP & 2x Buff!`,
            tone: 'coin'
          };
        } else if (pocket.type === 'diamond') {
          modifyGems(gemReward);
          tally.jackpotGems += gemReward;
          tally.totalGems += gemReward;
          tally.diamondHits += 1;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-lightning',
            popText: `+${spinGemBonus + gemReward} 💎 JACKPOT!`,
            popClass: 'bg-sky-500 text-white border border-sky-200',
            msgText: `💎 DIAMOND POCKET!! +${gemReward} 💎 (+${spinGemBonus} spin bonus)`,
            tone: 'gem'
          };
        } else if (pocket.type === 'coins_big') {
          modifyCoins(30);
          gainPlayerExp(30);
          tally.bonusCoins += 30;
          tally.totalExp += 30;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-jackpot',
            popText: `+30 🪙 +30 XP!`,
            popClass: 'bg-amber-400 text-amber-950 border border-yellow-100',
            msgText: '🪙 RED WIN!! +30 🪙 & +30 XP!',
            tone: 'coin'
          };
        } else if (pocket.type === 'coins_small') {
          modifyCoins(15);
          tally.bonusCoins += 15;
          return {
            machineId,
            pocketIndex,
            cabinetClass: '',
            popText: `+15 🪙 Back!`,
            popClass: 'bg-amber-200 text-amber-950 border border-amber-400',
            msgText: '🪙 BLACK REFUND! +15 🪙 Back!',
            tone: 'tick'
          };
        } else if (pocket.type === 'clover') {
          const cDur = Number((20.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          player.luckyTimer = Math.max(player.luckyTimer, cDur);
          modifyCoins(15);
          gainPlayerExp(50);
          tally.bonusCoins += 15;
          tally.totalExp += 50;
          tally.cloverHits += 1;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-jackpot',
            popText: `🍀 2x +15 🪙`,
            popClass: 'bg-emerald-500 text-white border border-emerald-200',
            msgText: '🍀 LUCKY POCKET! 2x Buff +15 🪙 +50 XP!',
            tone: 'buff'
          };
        } else if (pocket.type === 'lightning') {
          const rDur = Number((16.0 * (1 + (getEquipmentBonuses().buffDurationMult || 0))).toFixed(1));
          player.lightningTimer = Math.max(player.lightningTimer, rDur);
          player.turboTimer = Math.max(player.turboTimer, rDur);
          gainPlayerExp(60);
          tally.totalExp += 60;
          tally.lightningHits += 1;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-lightning',
            popText: `⚡ 2x DMG +60 XP!`,
            popClass: 'bg-sky-600 text-yellow-200 border border-yellow-300',
            msgText: '⚡ OVERCHARGE! 2x DMG + Turbo +60 XP!',
            tone: 'buff'
          };
        } else if (pocket.type === 'star') {
          gainPlayerExp(140);
          tally.totalExp += 140;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-jackpot',
            popText: `⭐ +140 XP!`,
            popClass: 'bg-indigo-500 text-white border border-indigo-200',
            msgText: '⭐ STAR POCKET!! +140 XP!',
            tone: 'buff'
          };
        } else if (pocket.type === 'joker') {
          modifyCoins(-10);
          queueGachaCurseSummon('salamander');
          tally.salamanders += 1;
          tally.jokerPenalty += 10;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-joker',
            popText: `🃏 -10 🪙 (🧪 Queued!)`,
            popClass: 'bg-rose-600 text-lime-200 border border-lime-300',
            msgText: '🃏 JOKER POCKET! -10 🪙 — Plague Doctor queued!',
            tone: 'curse'
          };
        } else if (pocket.type === 'crimson') {
          queueGachaCurseSummon('crimson');
          tally.crimsonWarriors += 1;
          return {
            machineId,
            pocketIndex,
            cabinetClass: 'cabinet-crimson',
            popText: `⚔️ DREAD-KNIGHT!`,
            popClass: 'bg-red-700 text-rose-100 border border-rose-300',
            msgText: '⚔️ DUAL SWORD POCKET!! Crimson Dread-Knight queued!',
            tone: 'curse'
          };
        } else {
          return {
            machineId,
            pocketIndex,
            cabinetClass: '',
            popText: `+${spinGemBonus} 💎`,
            popClass: 'bg-slate-700 text-sky-200 border border-sky-400/50',
            msgText: `+${spinGemBonus} 💎 Spin Bonus (Roulette Miss)`,
            tone: 'tick'
          };
        }
      }
    }

    function animateCountUp(el, targetValue, prefix = '', suffix = '', durationMs = 520) {
      if (!el) return;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(targetValue * eased);
        el.textContent = `${prefix}${cur.toLocaleString()}${suffix}`;
        if (p < 1) {
          const id = requestAnimationFrame(step);
          quickGacha.countRafIds.push(id);
        }
      };
      const id = requestAnimationFrame(step);
      quickGacha.countRafIds.push(id);
    }

    function showQuickGachaResultsPopup(tally) {
      if (gameState.gameOver || gameState.victory) return;

      const modal = document.getElementById('quick-gacha-results-modal');
      const cardEl = document.getElementById('quick-gacha-results-card');
      const summaryEl = document.getElementById('quick-results-summary');
      const gridEl = document.getElementById('quick-results-grid');
      const gemBtn = document.getElementById('btn-quick-results-gem-gacha');
      const confettiWrap = document.getElementById('quick-results-confetti');
      if (!modal || !gridEl) return;

      // Re-trigger modal pop animation
      cardEl.classList.remove('animate-reward-modal');
      void cardEl.offsetWidth;
      cardEl.classList.add('animate-reward-modal');

      // Confetti burst inside popup header
      confettiWrap.innerHTML = '';
      const confettiColors = ['#fde047', '#38bdf8', '#34d399', '#f472b6', '#fb923c', '#c084fc'];
      for (let i = 0; i < 24; i++) {
        const dot = document.createElement('span');
        dot.className = 'quick-confetti-dot';
        dot.style.left = `${4 + Math.random() * 92}%`;
        dot.style.top = `${Math.random() * 14}px`;
        dot.style.backgroundColor = confettiColors[i % confettiColors.length];
        dot.style.animationDelay = `${Math.random() * 0.35}s`;
        confettiWrap.appendChild(dot);
      }

      summaryEl.textContent =
        `${tally.totalSpins} Total Spins (🎰 ${tally.machineSpins.classic} • 👑 ${tally.machineSpins.mega} • 🎡 ${tally.machineSpins.roulette}) • Coins Left: ${gameState.coins} 🪙`;

      const rewardCards = [];

      // 1. Always show Total Blue Gems Won
      rewardCards.push({
        icon: '💎',
        title: 'Blue Gems Won',
        countTarget: tally.totalGems,
        prefix: '+',
        suffix: ' 💎',
        sub: `Spin Bonus +${tally.spinGems} • Jackpots +${tally.jackpotGems}`,
        style: 'border-sky-400 bg-gradient-to-b from-sky-900/90 to-blue-950/90 text-sky-100 card-mythic-glow'
      });

      // 2. Total EXP & Level Ups
      if (tally.totalExp > 0 || gameState.level > tally.startLevel) {
        const lvDiff = gameState.level - tally.startLevel;
        rewardCards.push({
          icon: '⭐',
          title: lvDiff > 0 ? `Level Up! (Lv.${tally.startLevel}→${gameState.level})` : 'Total EXP',
          countTarget: tally.totalExp,
          prefix: '+',
          suffix: ' XP',
          sub: lvDiff > 0 ? `🐉 Dragon Odds now ${(getDragonChance() * 100).toFixed(1)}%!` : `Current Lv.${gameState.level}`,
          style: 'border-indigo-400 bg-gradient-to-b from-indigo-900/90 to-slate-900 text-indigo-100'
        });
      }

      // 3. Bonus Coins Won Back
      if (tally.bonusCoins > 0) {
        rewardCards.push({
          icon: '🪙',
          title: 'Bonus Coins Won',
          countTarget: tally.bonusCoins,
          prefix: '+',
          suffix: ' 🪙',
          sub: tally.greenX3Hits > 0 ? `Includes 🟢 Green x3 ×${tally.greenX3Hits}!` : 'Re-invested in Quick Blitz!',
          style: 'border-amber-400 bg-gradient-to-b from-amber-900/80 to-slate-900 text-amber-100'
        });
      }

      // 4. Lucky Clover 2x Buff
      if (tally.cloverHits > 0) {
        rewardCards.push({
          icon: '🍀',
          title: '2x Coins & XP Buff',
          staticVal: `×${tally.cloverHits} Triggered`,
          sub: `Active: ${player.luckyTimer.toFixed(1)}s`,
          style: 'border-emerald-400 bg-gradient-to-b from-emerald-900/85 to-slate-900 text-emerald-100'
        });
      }

      // 5. Lightning Overcharge 2x DMG
      if (tally.lightningHits > 0) {
        rewardCards.push({
          icon: '⚡',
          title: 'Overcharge 2x DMG',
          staticVal: `×${tally.lightningHits} Triggered`,
          sub: `Active: ${player.lightningTimer.toFixed(1)}s + Turbo`,
          style: 'border-cyan-300 bg-gradient-to-b from-sky-800/85 to-slate-900 text-yellow-200'
        });
      }

      // 6. Summoned Special Enemies (Plague Doctor)
      if (tally.salamanders > 0) {
        rewardCards.push({
          icon: '🧪',
          title: 'Plague Doctors Summoned',
          countTarget: tally.salamanders,
          prefix: '×',
          suffix: ' Boss',
          sub: `Joker Curse -${tally.jokerPenalty} 🪙 • Drops +5 💎!`,
          style: 'border-lime-400 bg-gradient-to-b from-lime-950/90 to-rose-950/90 text-lime-200'
        });
      }

      // 7. Summoned Special Enemies (Crimson Dread-Knight)
      if (tally.crimsonWarriors > 0) {
        rewardCards.push({
          icon: '⚔️',
          title: 'Crimson Dread-Knights',
          countTarget: tally.crimsonWarriors,
          prefix: '×',
          suffix: ' Boss',
          sub: 'Armored Dark Knight • Drops +5 💎!',
          style: 'border-rose-400 bg-gradient-to-b from-red-900/90 to-slate-950 text-rose-100'
        });
      }

      gridEl.innerHTML = '';
      if (rewardCards.length <= 2) {
        gridEl.className = 'grid grid-cols-1 sm:grid-cols-2 max-w-md mx-auto gap-2.5 mb-4 text-center';
      } else {
        gridEl.className = 'grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4 text-center';
      }

      quickGacha.countRafIds.forEach((id) => cancelAnimationFrame(id));
      quickGacha.countRafIds = [];

      rewardCards.forEach((rc, idx) => {
        const div = document.createElement('div');
        div.className = `animate-card-pop rounded-2xl border-2 p-3 flex flex-col items-center justify-between ${rc.style}`;
        div.style.animationDelay = `${idx * 75}ms`;
        div.innerHTML = `
          <div class="text-3xl mb-0.5">${rc.icon}</div>
          <div class="text-[11px] font-black uppercase opacity-85 leading-tight">${rc.title}</div>
          <div class="quick-val font-display font-bold text-xl sm:text-2xl my-0.5 tabular-nums">${rc.staticVal || '0'}</div>
          <div class="text-[10px] font-bold opacity-80 leading-tight">${rc.sub}</div>
        `;
        gridEl.appendChild(div);

        if (typeof rc.countTarget === 'number') {
          const valEl = div.querySelector('.quick-val');
          animateCountUp(valEl, rc.countTarget, rc.prefix || '', rc.suffix || '', 480 + idx * 55);
        }
      });

      if (gemBtn) {
        if (gameState.gems >= GEM_PULL_1_COST) {
          gemBtn.classList.remove('hidden');
          gemBtn.textContent = `💎 OPEN GEM GACHA (${gameState.gems} 💎) →`;
        } else {
          gemBtn.classList.add('hidden');
        }
      }

      sound.playGemGain();
      if (tally.bonusCoins > 0 || tally.jackpotGems > 0) {
        setTimeout(() => sound.playBigCoin(), 140);
      }
      if (tally.salamanders > 0 || tally.crimsonWarriors > 0) {
        const qS = (gameState.pendingGachaSummons && gameState.pendingGachaSummons.salamander) || 0;
        const qC = (gameState.pendingGachaSummons && gameState.pendingGachaSummons.crimson) || 0;
        showToast(`⚠️ Cursed Rift queued (${qS ? `🧪×${qS} ` : ''}${qC ? `⚔️×${qC}` : ''}) — will open on ONE distant side AFTER you close menus!`, 'warn');
      }

      modal.classList.remove('hidden');
    }

    function closeQuickGachaResultsModal() {
      document.getElementById('quick-gacha-results-modal').classList.add('hidden');
      updateGachaUI();
    }

    function startQuickGachaAll() {
      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (isAnyGachaSpinning() || gameState.gameOver || gameState.victory || coopBlocked || gameState.coins < getEffectiveCoinGachaCost('classic')) return;

      sound.unlock();
      quickGacha.active = true;
      updateGachaUI();

      const QUICK_CYCLE = ['classic', 'mega', 'roulette'];
      let cycleIdx = 0;
      const MAX_QUICK_SPINS = 180;
      const initialCoins = gameState.coins;
      const batchSize = initialCoins > 420 ? 3 : (initialCoins > 190 ? 2 : 1);
      const spinIntervalMs = initialCoins > 260 ? 72 : (initialCoins > 95 ? 92 : 125);

      const tally = {
        totalSpins: 0,
        machineSpins: { classic: 0, mega: 0, roulette: 0 },
        coinsSpent: 0,
        bonusCoins: 0,
        spinGems: 0,
        jackpotGems: 0,
        totalGems: 0,
        diamondHits: 0,
        totalExp: 0,
        startLevel: gameState.level,
        cloverHits: 0,
        lightningHits: 0,
        greenX3Hits: 0,
        salamanders: 0,
        crimsonWarriors: 0,
        jokerPenalty: 0
      };

      const isBlockedNow = () => {
        const coopStop = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
        return gameState.gameOver || gameState.victory || coopStop;
      };

      const performNextSingleSpin = () => {
        if (isBlockedNow() || tally.totalSpins >= MAX_QUICK_SPINS) return null;
        let pickedMachine = null;
        let pickedIdx = -1;
        for (let offset = 0; offset < 3; offset++) {
          const idx = (cycleIdx + offset) % 3;
          const id = QUICK_CYCLE[idx];
          if (gameState.coins >= getEffectiveCoinGachaCost(id)) {
            pickedMachine = id;
            pickedIdx = idx;
            break;
          }
        }
        if (!pickedMachine) return null;
        cycleIdx = (pickedIdx + 1) % 3;
        return executeSingleQuickSpin(pickedMachine, tally);
      };

      // Add smooth continuous spinning glow to all 3 cabinets during the Blitz!
      ['classic', 'mega', 'roulette'].forEach((id) => {
        const cab = document.getElementById(`gacha-cabinet-${id}`);
        if (cab) cab.classList.add('cabinet-spinning');
      });

      const finishQuickBlitz = (instantSkip = false) => {
        if (!quickGacha.active) return;
        if (quickGacha.rafId) { cancelAnimationFrame(quickGacha.rafId); quickGacha.rafId = null; }
        if (quickGacha.timerId) { clearTimeout(quickGacha.timerId); quickGacha.timerId = null; }
        quickGacha.skipNow = null;

        let finalVisual = null;
        if (instantSkip) {
          while (!isBlockedNow() && gameState.coins >= getEffectiveCoinGachaCost('classic') && tally.totalSpins < MAX_QUICK_SPINS) {
            const r = performNextSingleSpin();
            if (!r) break;
            finalVisual = r;
          }
          if (finalVisual) {
            const mid = finalVisual.machineId;
            if (mid === 'classic' || mid === 'mega') quickAnimateSlotReels(mid, finalVisual.symbols, finalVisual.cabinetClass);
            else quickAnimateRoulettePocket(finalVisual.pocketIndex, finalVisual.cabinetClass);
          }
        }

        ['classic', 'mega', 'roulette'].forEach((id) => {
          const cab = document.getElementById(`gacha-cabinet-${id}`);
          if (cab) cab.classList.remove('cabinet-spinning');
        });
        quickGacha.active = false;
        updateGachaUI();
        if (tally.totalSpins > 0 && !isBlockedNow()) {
          showQuickGachaResultsPopup(tally);
        }
      };

      quickGacha.skipNow = () => finishQuickBlitz(true);

      let lastFrameMs = performance.now();
      let spinAccumMs = spinIntervalMs; // trigger first spin immediately!
      let lastVisualByMachine = {};
      const rm = gachaMachines.roulette;

      const tickQuickBlitzRaf = (now) => {
        if (!quickGacha.active) return;
        if (isBlockedNow()) {
          finishQuickBlitz(false);
          return;
        }
        const dtMs = Math.min(60, Math.max(8, now - lastFrameMs));
        lastFrameMs = now;
        spinAccumMs += dtMs;

        // Silky-smooth 60 FPS continuous roulette wheel & ivory ball glide throughout the Blitz!
        rm.wheelAngle += (dtMs / 1000) * 10.5;
        rm.ballAngle -= (dtMs / 1000) * 14.5;
        rm.ballRadius = 82 + Math.sin(now * 0.012) * 5;
        drawRouletteWheel();

        if (spinAccumMs >= spinIntervalMs) {
          spinAccumMs -= spinIntervalMs;
          let lastVisual = null;
          for (let b = 0; b < batchSize; b++) {
            const res = performNextSingleSpin();
            if (!res) break;
            lastVisual = res;
            lastVisualByMachine[res.machineId] = res;
          }

          if (lastVisual) {
            const mid = lastVisual.machineId;
            flashQuickMachine(mid);
            if (mid === 'classic' || mid === 'mega') {
              quickAnimateSlotReels(mid, lastVisual.symbols, lastVisual.cabinetClass);
            }
            const msgEl = document.getElementById(`gacha-message-${mid}`);
            if (msgEl) {
              msgEl.className = 'min-h-[44px] flex items-center justify-center rounded-xl bg-amber-50 border-2 border-amber-300 px-2.5 py-1 mb-2.5 font-bold text-xs text-slate-800';
              msgEl.textContent = lastVisual.msgText;
            }
            spawnQuickMiniPop(mid, lastVisual.popText, lastVisual.popClass);

            if (lastVisual.tone === 'gem') sound.playGemGain();
            else if (lastVisual.tone === 'coin') sound.playCoin();
            else if (lastVisual.tone === 'curse') sound.playJokerLaugh();
            else sound.playSlotTick();

            const cEl = document.getElementById('gacha-coins');
            const gEl = document.getElementById('gacha-gems-display');
            const aEl = document.getElementById('gacha-attempts');
            if (cEl) cEl.textContent = `${gameState.coins} 🪙`;
            if (gEl) gEl.textContent = `${gameState.gems} 💎`;
            if (aEl) aEl.textContent = gameState.attempts;

            const quickTxt = document.getElementById('quick-gacha-btn-text');
            if (quickTxt) {
              quickTxt.textContent = `⚡ BLITZ... (#${tally.totalSpins} • +${tally.totalGems} 💎 • Esc to Skip)`;
            }
          }
        }

        const canContinue = !isBlockedNow() && gameState.coins >= getEffectiveCoinGachaCost('classic') && tally.totalSpins < MAX_QUICK_SPINS;
        if (canContinue) {
          quickGacha.rafId = requestAnimationFrame(tickQuickBlitzRaf);
        } else {
          // Settle Roulette smoothly on final pocket before opening Results Popup!
          if (lastVisualByMachine.roulette) {
            quickAnimateRoulettePocket(lastVisualByMachine.roulette.pocketIndex, lastVisualByMachine.roulette.cabinetClass);
          }
          quickGacha.rafId = null;
          quickGacha.timerId = setTimeout(() => finishQuickBlitz(false), 180);
        }
      };

      quickGacha.rafId = requestAnimationFrame(tickQuickBlitzRaf);
    }

