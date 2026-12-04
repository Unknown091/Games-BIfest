    'use strict';

    /* =========================================================================
       11. DRAGON TRANSFORMATION, BOSS VICTORY & GAME OVER
       ========================================================================= */
    function triggerDragonTransformation() {
      if (gameState.isDragon) return;
      cancelAllGachaSpins();
      gameState.isDragon = true;
      gameState.modalOpen = false;
      document.getElementById('gacha-modal').classList.add('hidden');
      document.getElementById('gem-gacha-modal').classList.add('hidden');
      document.getElementById('gear-modal').classList.add('hidden');
      document.getElementById('chest-cutscene-overlay').classList.add('hidden');
      document.getElementById('quick-gacha-results-modal').classList.add('hidden');
      document.getElementById('coin-gacha-help-modal').classList.add('hidden');
      document.getElementById('gem-gacha-help-modal').classList.add('hidden');
      document.getElementById('gear-index-modal').classList.add('hidden');
      document.getElementById('craft-modal').classList.add('hidden');

      // Auto-awaken Transcendent Galaxy Orb (top priority) or Mythic Darkness/Light Orb if forged early!
      if (typeof elementalOrbState !== 'undefined') {
        const curEq = elementalOrbState.equipped ? getElementalOrb(elementalOrbState.equipped) : null;
        if (!curEq || !curEq.isCosmic) {
          if (elementalOrbState.owned['orb_el_galaxy']) {
            elementalOrbState.equipped = 'orb_el_galaxy';
          } else if (!curEq || !curEq.dragonOnly) {
            const apexOwned = ['orb_el_darkness', 'orb_el_light'].find((id) => Boolean(elementalOrbState.owned[id]));
            if (apexOwned) elementalOrbState.equipped = apexOwned;
          }
        }
      }
      if (typeof syncDragonMaxHpFromGear === 'function') syncDragonMaxHpFromGear();

      // Swap 3D models (picks equipped Elemental/Apex Dragon or fierce Original Dragon!) & cure debuffs
      const eqOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      player.wormGroup.visible = false;
      if (typeof applyPlayerElementVisuals === 'function') applyPlayerElementVisuals();
      player.dragonGroup.visible = true;
      player.dragonHp = player.dragonMaxHp;
      player.dragonBreathCd = 0;
      player.dragonRoarCd = 0;
      player.dragonElementCd = 0;
      player.dragonRestCd = 0;
      player.restChannelTimer = 0;
      if (typeof clearDragonRestVisual === 'function') clearDragonRestVisual();
      player.terraShieldTimer = 0;
      player.terraShieldAmount = 0;
      player.lightHitCounter = 0;
      player.galaxyHitCounter = 0;
      player.seraphimInvulnTimer = 0;
      player.poisonTimer = 0;
      player.burnTimer = 0;
      player.burnAccum = 0;
      player.slowTimer = 0;
      player.stunTimer = 0;
      player.paralyzeTimer = 0;
      cameraState.distance = 20;
      cameraState.shake = 0.85;

      // Golden Transformation Beam & Shockwaves
      transformBeamMesh.position.set(player.x, player.y + 24, player.z);
      transformBeamMesh.visible = true;
      transformBeamTimer = 1.65;
      createShockwaveRing(player.x, player.y + 0.5, player.z, 0xfde047, 13);
      createShockwaveRing(player.x, player.y + 0.9, player.z, 0x34d399, 10);
      createParticleBurst(player.x, player.y + 3, player.z, 0xfde047, 36, 1.9);
      createParticleBurst(player.x, player.y + 3, player.z, 0x34d399, 28, 1.7);
      sound.playDragonRoar();
      if (eqOrb && typeof sound.playOrbMorph === 'function') sound.playOrbMorph();

      // Update HUD for Dragon Form
      document.getElementById('hud-avatar').textContent = eqOrb ? eqOrb.icon : '🐉';
      document.getElementById('attack-btn-icon').textContent = eqOrb ? eqOrb.icon : '🔥';
      document.getElementById('attack-btn-text').textContent = 'FIRE [F]';
      updateDragonSkillButtonsUI();
      if (typeof updateBossHUD === 'function') updateBossHUD();
      updateHUD();

      // Show Dragon Awakening Banner (Customized if an Elemental Orb is equipped!)
      const banner = document.getElementById('dragon-banner');
      const bTitle = banner.querySelector('h2');
      if (bTitle) {
        bTitle.textContent = eqOrb
          ? `YOU BECAME A ${eqOrb.dragonTitle.toUpperCase()}!`
          : 'YOU BECAME A DRAGON!';
      }
      banner.classList.remove('hidden');
      if (banner._hideTimer) clearTimeout(banner._hideTimer);
      banner._hideTimer = setTimeout(() => banner.classList.add('hidden'), 3800);

      // Launch the 3-Boss Final Gauntlet! Opens with Final Boss I: Crimson Douyin Witch!
      gameState.finalBattleStarted = true;
      awakenWitchBoss();
    }

    async function triggerVictory() {
      if (gameState.victory || gameState.gameOver) return;
      cancelAllGachaSpins();
      gameState.victory = true;
      gameState.modalOpen = false;
      if (typeof input !== 'undefined') input.attackHeld = false;
      [
        'gacha-modal', 'gem-gacha-modal', 'gear-modal', 'chest-cutscene-overlay',
        'quick-gacha-results-modal', 'coin-gacha-help-modal', 'gem-gacha-help-modal',
        'gear-index-modal', 'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal'
      ].forEach((mid) => {
        const el = document.getElementById(mid);
        if (el) el.classList.add('hidden');
      });
      if (gameState.elapsedMs > 0) {
        gameState.elapsedMs = Math.max(100, Math.round(gameState.elapsedMs));
      } else if (gameState.startTimeMs > 0) {
        gameState.elapsedMs = Math.max(100, Math.round(performance.now() - gameState.startTimeMs));
      }
      boss.active = false;
      boss.group.visible = false;
      boss.beamMesh.visible = false;
      if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
      if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
      witchBoss.active = false;
      if (witchBoss.group) witchBoss.group.visible = false;
      ghidorahBoss.active = false;
      if (ghidorahBoss.group) ghidorahBoss.group.visible = false;
      // Keep gameState.secretBossDefeated intact until victory rewards & leaderboard read it!
      if (ghidorahBoss.beams) ghidorahBoss.beams.forEach((b) => { b.visible = false; });
      document.getElementById('boss-ult-wrap').classList.add('hidden');
      document.getElementById('boss-hud').classList.add('hidden');
      const wHudV = document.getElementById('witch-boss-hud');
      if (wHudV) wHudV.classList.add('hidden');
      const ghHudV = document.getElementById('ghidorah-boss-hud');
      if (ghHudV) ghHudV.classList.add('hidden');
      applyWorldEventAtmosphere(worldEventState.activeEvent);

      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      sound.playVictory();
      createParticleBurst(player.x, player.y + 6, player.z, 0xfde047, 52, 2.6);
      createParticleBurst(player.x, player.y + 6, player.z, 0x38bdf8, 38, 2.3);
      createShockwaveRing(player.x, player.y + 1, player.z, 0xfde047, 24);

      document.getElementById('victory-time').textContent = formatTime(gameState.elapsedMs);
      document.getElementById('victory-stats').textContent = `Level ${gameState.level} • ${gameState.attempts} Gacha Spins`;
      document.getElementById('victory-rank').textContent = 'Submitting to Global Leaderboard...';

      const isCoopWin = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop);
      const isCoopMvpWin = Boolean(isCoopWin && window.CoopMultiplayer.amIMvp);
      const isExtremeWin = typeof isExtremeMode === 'function' && isExtremeMode();
      const isSecretWin = Boolean(gameState.secretBossDefeated);
      if (window.SecretBossSystem && typeof window.SecretBossSystem.reset === 'function') window.SecretBossSystem.reset();

      // Roll & persist Pure-Trophy Victory Gems:
      // +2 EXTRA Boosted Trophy Gem Rolls when defeating the 4th Secret Boss Sovereign Valdris!!
      let wonGem = null;
      let recordMeta = null;
      const bonusRollQueue = [];
      if (typeof rollVictoryTrophyGem === 'function' && typeof TrophyGemService !== 'undefined') {
        wonGem = rollVictoryTrophyGem(isExtremeWin || isSecretWin);
        recordMeta = TrophyGemService.recordGem(wonGem);
        if (isExtremeWin) {
          const extGem2 = rollVictoryTrophyGem(true);
          const extMeta2 = TrophyGemService.recordGem(extGem2);
          bonusRollQueue.push({
            gem: extGem2,
            meta: extMeta2,
            title: '💀🔥 EXTREME MODE BONUS 2ND TROPHY GEM (FINE+ BOOSTED)!!',
            btnLabel: '💀 OPEN EXTREME BONUS 2ND TROPHY GEM!! →'
          });
        }
        if (isSecretWin) {
          for (let sb = 1; sb <= 2; sb++) {
            const sbGem = rollVictoryTrophyGem(true);
            const sbMeta = TrophyGemService.recordGem(sbGem);
            bonusRollQueue.push({
              gem: sbGem,
              meta: sbMeta,
              title: `👑⚔️ GREED SLAYER BONUS TROPHY GEM #${sb} (FINE+ BOOSTED)!!`,
              btnLabel: `👑 OPEN GREED SLAYER BONUS GEM #${sb}!! →`
            });
          }
        }
        if (isCoopMvpWin) {
          const mvpGem = rollVictoryTrophyGem(isExtremeWin);
          const mvpMeta = TrophyGemService.recordGem(mvpGem);
          const rollNum = bonusRollQueue.length + 2;
          bonusRollQueue.push({
            gem: mvpGem,
            meta: mvpMeta,
            title: `👑 GRAND SOVEREIGN MVP BONUS #${rollNum} TROPHY GEM!!`,
            btnLabel: `👑 OPEN MVP BONUS #${rollNum} TROPHY GEM!! →`
          });
        }
        if (typeof renderVictoryTrophySummary === 'function') {
          renderVictoryTrophySummary(wonGem, recordMeta);
        }
      }

      // Build linked chain of bonus rolls so 2x and 3x ceremonies unfold seamlessly!
      let chainedBonusRoll = null;
      for (let bi = bonusRollQueue.length - 1; bi >= 0; bi--) {
        chainedBonusRoll = Object.assign({}, bonusRollQueue[bi], { nextBonusRoll: chainedBonusRoll });
      }

      // Launch Dramatic Transition -> Winning Story Slideshow -> End Credits -> Victory Trophy Gem Ceremony!
      const openPostWinCeremony = () => {
        document.getElementById('victory-modal').classList.remove('hidden');
        if (wonGem && typeof openVictoryTrophyCeremony === 'function') {
          openVictoryTrophyCeremony(wonGem, recordMeta, {
            customSubtitle: isExtremeWin
              ? '💀🔥 EXTREME VICTORY REWARD — Fine (Tier 3+) Guaranteed & Up To 6.5× Ultra-Rare Odds!'
              : undefined,
            nextBonusRoll: chainedBonusRoll
          });
        }
      };

      const runCreditsThenWin = () => {
        if (typeof openCreditsScene === 'function') {
          openCreditsScene('victory', openPostWinCeremony);
        } else {
          openPostWinCeremony();
        }
      };

      if (typeof playStoryTransitionAndOpen === 'function') {
        playStoryTransitionAndOpen(isSecretWin ? 'secret_victory' : 'victory', () => {
          runCreditsThenWin();
        });
      } else {
        runCreditsThenWin();
      }

      if (isCoopWin) {
        const totalRolls = 1 + bonusRollQueue.length;
        document.getElementById('victory-rank').textContent = isCoopMvpWin
          ? `👑 ${isExtremeWin ? '💀 EXTREME ' : ''}CO-OP MVP! (+${totalRolls}× Mystery Trophy Gem Rolls!)`
          : (isExtremeWin
            ? '💀🔥 EXTREME Co-op Squad Victory! (+2× Boosted Trophy Gem Rolls!)'
            : '🛡️ Co-op Squad Victory! (Solo Leaderboard skipped in Co-op)');
      } else if (window.CloudLeaderboard && !gameState.scoreSubmitted) {
        gameState.scoreSubmitted = true;
        const buildSnapshot = typeof captureCurrentPlayerBuild === 'function' ? captureCurrentPlayerBuild() : null;
        const res = await window.CloudLeaderboard.submitScore(
          gameState.username,
          gameState.elapsedMs,
          gameState.level,
          gameState.attempts,
          buildSnapshot,
          isExtremeWin,
          isSecretWin
        );
        const modeTag = window.CloudLeaderboard.mode === 'cloud' ? 'Global' : 'Leaderboard';
        document.getElementById('victory-rank').textContent = isSecretWin
          ? `👑⚔️ GREED SLAYER ${isExtremeWin ? 'EXTREME ' : ''}${modeTag} Rank #${res.rank} of ${res.total} (+👑 GREED SLAYER Badge & +2 Trophy Rolls!)`
          : (isExtremeWin
            ? `💀🔥 EXTREME ${modeTag} Rank #${res.rank} of ${res.total} (+💀 EXTREME Badge & 2× Trophy Gems!)`
            : `🏆 ${modeTag} Rank #${res.rank} of ${res.total}!`);
      }
    }

    function captureCurrentPlayerBuild() {
      const cls = typeof getActiveClass === 'function' ? getActiveClass() : null;
      const god = typeof getActivePantheon === 'function' ? getActivePantheon() : null;
      const orb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
      const orbLv = (orb && typeof elementalOrbState !== 'undefined' && elementalOrbState.owned[orb.id])
        ? (elementalOrbState.owned[orb.id].level || 1)
        : 1;

      const eqList = [];
      if (typeof EQUIPMENT_SLOTS !== 'undefined' && typeof equipmentState !== 'undefined') {
        EQUIPMENT_SLOTS.forEach((slot) => {
          const id = equipmentState.equipped[slot.key];
          if (!id || !equipmentState.owned[id]) return;
          const item = getEquipmentItem(id);
          if (!item) return;
          eqList.push({
            slot: slot.key,
            id: item.id,
            name: item.name,
            icon: item.icon,
            rarity: item.rarity,
            level: equipmentState.owned[id].level || 1
          });
        });
      }

      const artList = [];
      if (typeof artifactState !== 'undefined') {
        (artifactState.equipped || []).forEach((id) => {
          const owned = artifactState.owned[id];
          const art = owned ? getArtifactItem(id) : null;
          if (!art) return;
          artList.push({
            id: art.id,
            name: art.name,
            icon: art.icon,
            rarity: art.rarity,
            level: owned.level || 1
          });
        });
      }

      const petList = [];
      if (typeof petState !== 'undefined') {
        (petState.equipped || []).forEach((id) => {
          const owned = petState.owned[id];
          const pet = owned ? getPetItem(id) : null;
          if (!pet) return;
          petList.push({
            id: pet.id,
            name: pet.name,
            icon: pet.icon,
            level: owned.level || 1
          });
        });
      }

      return {
        classInfo: cls ? { id: cls.id, name: cls.name, icon: cls.icon, ascended: Boolean(runBuildState.blessingUnlocked) } : null,
        pantheon: god ? { id: god.id, name: god.name, icon: god.icon } : null,
        orb: orb ? { id: orb.id, name: orb.name, icon: orb.icon, level: orbLv, dragonOnly: Boolean(orb.dragonOnly) } : null,
        equipment: eqList,
        artifacts: artList,
        pets: petList
      };
    }

    function triggerGameOver(reason, emoji = '💀💸') {
      if (gameState.gameOver || gameState.victory) return;
      cancelAllGachaSpins();
      gameState.gameOver = true;
      gameState.modalOpen = false;
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      document.getElementById('gacha-modal').classList.add('hidden');
      document.getElementById('gem-gacha-modal').classList.add('hidden');
      document.getElementById('gear-modal').classList.add('hidden');
      document.getElementById('chest-cutscene-overlay').classList.add('hidden');
      document.getElementById('quick-gacha-results-modal').classList.add('hidden');
      document.getElementById('coin-gacha-help-modal').classList.add('hidden');
      document.getElementById('gem-gacha-help-modal').classList.add('hidden');
      document.getElementById('gear-index-modal').classList.add('hidden');
      document.getElementById('craft-modal').classList.add('hidden');
      gameState.lastDefeatReason = String(reason || '');
      gameState.lastDefeatEmoji = emoji;
      sound.playGameOver();

      document.getElementById('gameover-emoji').textContent = emoji;
      document.getElementById('gameover-reason').textContent = reason;
      document.getElementById('gameover-stats').textContent =
        `Time: ${formatTime(gameState.elapsedMs)} • Level ${gameState.level} • ${gameState.attempts} Spins`;

      // Launch Dramatic Transition -> Losing Story Slideshow -> End Credits Scene -> Game Over Summary!
      const showGameOverPopup = () => {
        document.getElementById('gameover-modal').classList.remove('hidden');
      };
      const runCreditsThenGameOver = () => {
        if (typeof openCreditsScene === 'function') {
          openCreditsScene('defeat', showGameOverPopup);
        } else {
          showGameOverPopup();
        }
      };
      const diedToSecretBoss = Boolean(window.SecretBossSystem && typeof window.SecretBossSystem.isValdrisFightActive === 'function' && window.SecretBossSystem.isValdrisFightActive());
      const startDefeatStory = () => {
        if (typeof playStoryTransitionAndOpen === 'function') {
          playStoryTransitionAndOpen(diedToSecretBoss ? 'secret_defeat' : 'defeat', () => {
            runCreditsThenGameOver();
          });
        } else {
          runCreditsThenGameOver();
        }
      };
      if (diedToSecretBoss && typeof window.SecretBossSystem.handleDefeatDuringSecretDuel === 'function') {
        window.SecretBossSystem.handleDefeatDuringSecretDuel(reason, startDefeatStory);
      } else {
        startDefeatStory();
      }
    }

    function returnToMainMenu() {
      cancelAllGachaSpins();
      if (typeof sound.stopStoryMusic === 'function') sound.stopStoryMusic();
      if (typeof closeStorySlideshow === 'function') closeStorySlideshow(true);
      if (typeof closeCreditsScene === 'function') closeCreditsScene(true);
      if (typeof closeVictoryTrophyCeremony === 'function') closeVictoryTrophyCeremony();
      if (typeof clearBossMechanics === 'function') clearBossMechanics();
      if (typeof clearDragonRestVisual === 'function') clearDragonRestVisual();
      if (typeof stopElementUltCutscene === 'function') stopElementUltCutscene();
      if (window.SecretBossSystem && typeof window.SecretBossSystem.reset === 'function') window.SecretBossSystem.reset();
      gameState.secretBossDefeated = false;
      gameState.secretDuelDeclined = false;
      player.restChannelTimer = 0;
      clearWorldDynamicEntities();

      gameState.started = false;
      gameState.victory = false;
      gameState.gameOver = false;
      gameState.pendingGachaSummons = { salamander: 0, crimson: 0 };
      gameState.isDragon = false;
      gameState.modalOpen = false;
      gameState.storyActive = false;
      gameState.creditsActive = false;
      gameState.finalBattleStarted = false;

      if (boss.group) boss.group.visible = false;
      if (boss.beamMesh) boss.beamMesh.visible = false;
      boss.active = false;
      if (witchBoss.group) witchBoss.group.visible = false;
      witchBoss.active = false;
      if (ghidorahBoss.group) ghidorahBoss.group.visible = false;
      ghidorahBoss.active = false;

      player.x = 0;
      player.z = 0;
      player.y = getTerrainHeight(0, 0);
      player.yaw = 0;
      if (player.wormGroup) {
        player.wormGroup.visible = true;
        player.wormGroup.position.set(0, player.y, 0);
      }
      if (player.dragonGroup) player.dragonGroup.visible = false;
      if (player.dragonModels) {
        Object.values(player.dragonModels).forEach((entry) => {
          if (entry && entry.group) entry.group.visible = false;
        });
      }

      applyWorldEventAtmosphere(null);
      cameraState.distance = 16.0;
      cameraState.pitch = 0.34;
      cameraState.shake = 0;

      // Hide HUD & every gameplay/endgame modal cleanly
      [
        'hud', 'account-modal', 'extreme-confirm-modal', 'credits-scene-modal', 'victory-modal', 'gameover-modal', 'trophy-reveal-modal', 'trophy-vault-modal',
        'leaderboard-modal', 'gacha-modal', 'gem-gacha-modal', 'gear-modal', 'craft-modal',
        'codex-modal', 'help-modal', 'class-select-modal', 'pantheon-select-modal',
        'chest-cutscene-overlay', 'quick-gacha-results-modal', 'coin-gacha-help-modal',
        'gem-gacha-help-modal', 'gear-index-modal', 'dragon-banner', 'ascension-banner',
        'boss-hud', 'witch-boss-hud', 'ghidorah-boss-hud', 'dragon-hp-hud', 'boss-ult-wrap',
        'boss-objective-banner', 'world-event-banner', 'debt-warning-bar',
        'coop-mvp-modal', 'coop-lobby-modal', 'coop-prerun-wait-modal', 'coop-squad-hud',
        'coop-downed-banner', 'coop-revive-progress-banner', 'coop-ping-emote-bar',
        'coop-center-chest-banner', 'coop-gambit-banner',
        'poison-vignette', 'stun-vignette', 'paralyze-vignette', 'burn-vignette', 'slow-vignette',
        'hit-flash-overlay', 'low-hp-vignette'
      ].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      if (typeof cameraState !== 'undefined') cameraState.shiftLock = false;
      // Repopulate lively background coins & diamonds for the scenic 3D Main Menu backdrop
      for (let i = 0; i < 25; i++) spawnCoin(false);
      for (let i = 0; i < 3; i++) spawnCoin(true);
      if (typeof spawnMapDiamond === 'function') {
        for (let i = 0; i < 2; i++) spawnMapDiamond();
      }

      const startModal = document.getElementById('start-modal');
      if (startModal) startModal.classList.remove('hidden');
      if (typeof renderStartTrophyPreview === 'function') renderStartTrophyPreview();
      if (typeof refreshMainMenuStats === 'function') refreshMainMenuStats();
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      if (typeof sound.startMenuMusic === 'function') sound.startMenuMusic();
    }

    /* =========================================================================
       12. RESET & START RUN
       ========================================================================= */
    function clearWorldDynamicEntities() {
      for (const c of coinsList) removeAndDispose(c.mesh);
      coinsList.length = 0;
      if (typeof mapDiamondsList !== 'undefined') {
        for (const d of mapDiamondsList) removeAndDispose(d.mesh);
        mapDiamondsList.length = 0;
      }
      for (const p of powerupsList) removeAndDispose(p.mesh);
      powerupsList.length = 0;
      for (const e of enemiesList) removeAndDispose(e.mesh);
      enemiesList.length = 0;
      for (const ap of activePetsList) removeAndDispose(ap.mesh);
      activePetsList.length = 0;
      for (const pr of playerProjectiles) removeAndDispose(pr.mesh);
      playerProjectiles.length = 0;
      for (const ep of enemyProjectiles) removeAndDispose(ep.mesh);
      enemyProjectiles.length = 0;
      for (const pt of particlesList) removeAndDispose(pt.mesh);
      particlesList.length = 0;
      for (const rg of ringsList) removeAndDispose(rg.mesh);
      ringsList.length = 0;
      for (const tr of fireTrailsList) removeAndDispose(tr.mesh);
      fireTrailsList.length = 0;
      for (const et of enemyFireTrailsList) removeAndDispose(et.mesh);
      enemyFireTrailsList.length = 0;
      for (const fx of skillVfxList) removeAndDispose(fx.mesh);
      skillVfxList.length = 0;
      for (const sk of elementSkillsList) {
        if (sk.mesh) removeAndDispose(sk.mesh);
        if (sk.activeMeteors) {
          for (const mt of sk.activeMeteors) {
            removeAndDispose(mt.mesh);
            removeAndDispose(mt.ring);
          }
        }
        if (sk.activePillars) {
          for (const pl of sk.activePillars) {
            removeAndDispose(pl.mesh);
          }
        }
      }
      elementSkillsList.length = 0;
      for (const hz of hazardsList) removeAndDispose(hz.mesh);
      hazardsList.length = 0;
    }

    function resetRunState() {
      if (typeof clearBossMechanics === 'function') clearBossMechanics();
      if (typeof clearDragonRestVisual === 'function') clearDragonRestVisual();
      if (typeof stopElementUltCutscene === 'function') stopElementUltCutscene();
      player.restChannelTimer = 0;
      clearWorldDynamicEntities();
      transformBeamTimer = 0;
      if (transformBeamMesh) transformBeamMesh.visible = false;

      gameState.coins = 0;
      gameState.totalCoinsEarned = 0;
      gameState.gems = 0;
      gameState.attempts = 0;
      gameState.gemPulls = 0;
      gameState.level = 1;
      gameState.exp = 0;
      gameState.expToNext = 30;
      gameState.isDragon = false;
      gameState.isSpinning = false;
      gameState.victory = false;
      gameState.gameOver = false;
      gameState.scoreSubmitted = false;
      gameState.modalOpen = false;
      gameState.finalBattleStarted = false;
      gameState.lastThreatTierNotified = (typeof isExtremeMode === 'function' && isExtremeMode()) ? 1 : 0;
      gameState.pendingGachaSummons = { salamander: 0, crimson: 0 };
      gameState.debtTimer = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : MINUS_COIN_LIMIT;
      gameState.bailoutCooldown = 0;
      gameState.startTimeMs = performance.now();
      gameState.elapsedMs = 0;

      player.x = 0;
      player.z = 0;
      player.y = getTerrainHeight(0, 0);
      player.yaw = 0;
      player.vx = 0;
      player.vz = 0;
      player.moveDist = 0;
      player.hopTimer = 0;
      player.hopCooldown = 0;
      player.twirlTimer = 0;
      player.attackCooldown = 0;
      player.invulnTimer = 0;
      player.magnetTimer = 0;
      player.turboTimer = 0;
      player.luckyTimer = 0;
      player.lightningTimer = 0;
      player.poisonTimer = 0;
      player.poisonAccum = 0;
      player.burnTimer = 0;
      player.burnAccum = 0;
      player.slowTimer = 0;
      player.stunTimer = 0;
      player.paralyzeTimer = 0;
      player.shotCount = 0;
      player.postHopAttackReady = false;
      player.killSpeedTimer = 0;
      player.frenzyTimer = 0;
      player.aegisTimer = 0;
      player.classPassiveTimer = 2.0;
      player.dragonBreathCd = 0;
      player.dragonRoarCd = 0;
      player.breathAnimTimer = 0;
      player.roarAnimTimer = 0;
      player.dragonElementCd = 0;
      player.elementAnimTimer = 0;
      player.dragonRestCd = 0;
      player.restChannelTimer = 0;
      player.restPulseAccum = 0;
      player.restHealTotal = 0;
      player.restHealedSoFar = 0;
      if (typeof clearDragonRestVisual === 'function') clearDragonRestVisual();
      player.knightResolveStacks = 0;
      player.rangerMomentumStacks = 0;
      player.rangerMomentumTimer = 0;
      player.alchemistHitCounter = 0;
      player.thiefBombCounter = 0;
      player.terraShieldTimer = 0;
      player.terraShieldAmount = 0;
      player.windMomentumTimer = 0;
      player.windMomentumStacks = 0;
      player.earthHitCounter = 0;
      player.lightHitCounter = 0;
      player.galaxyHitCounter = 0;
      player.seraphimInvulnTimer = 0;
      player.grievousTimer = 0;
      player.exposedTimer = 0;
      player.exposedStacks = 0;
      player.counterSurgeTimer = 0;
      player.wasHopping = false;
      player.wingFlapAccum = 0;
      player.heartbeatAccum = 0;
      player.debtTickAccum = 0;
      if (player.dragonMouthOrb) player.dragonMouthOrb.visible = false;
      player.dragonGroup.rotation.set(0, 0, 0);
      player.dragonRegenAccum = 0;
      player.auraBurnAccum = 0;
      player.dragonHp = player.dragonMaxHp;

      player.wormGroup.visible = true;
      player.dragonGroup.visible = false;
      if (player.dragonModels) {
        Object.values(player.dragonModels).forEach((entry) => {
          if (entry && entry.group) {
            entry.group.visible = false;
            entry.group.rotation.set(0, 0, 0);
          }
        });
      }
      player.electricAura.visible = false;

      boss.active = false;
      boss.defeated = false;
      boss.awakened = false;
      boss.shield = 0;
      boss.maxShield = 0;
      boss.phase = 1;
      boss.enraged = false;
      boss.state = 'chase';
      boss.poisonTimer = 0;
      boss.burnTimer = 0;
      boss.adaptiveArmorTimer = 0;
      boss.rapidHitCount = 0;
      boss.rapidHitWindow = 0;
      boss.group.visible = false;
      boss.beamMesh.visible = false;
      if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
      if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
      boss.group.rotation.set(0, 0, 0);
      document.getElementById('boss-ult-wrap').classList.add('hidden');

      witchBoss.active = false;
      witchBoss.defeated = false;
      witchBoss.awakened = false;
      witchBoss.phase = 1;
      witchBoss.stunnedTimer = 0;
      witchBoss.poisonTimer = 0;
      witchBoss.burnTimer = 0;
      witchBoss.adaptiveArmorTimer = 0;
      if (witchBoss.group) witchBoss.group.visible = false;

      ghidorahBoss.active = false;
      ghidorahBoss.defeated = false;
      ghidorahBoss.awakened = false;
      ghidorahBoss.phase = 1;
      ghidorahBoss.shield = 0;
      ghidorahBoss.maxShield = 0;
      ghidorahBoss.poisonTimer = 0;
      ghidorahBoss.burnTimer = 0;
      ghidorahBoss.adaptiveArmorTimer = 0;
      ghidorahBoss.activeElement = null;
      ghidorahBoss.state = 'hover';
      if (ghidorahBoss.group) ghidorahBoss.group.visible = false;
      if (ghidorahBoss.beams) ghidorahBoss.beams.forEach((b) => { b.visible = false; });

      if (window.SecretBossSystem && typeof window.SecretBossSystem.reset === 'function') window.SecretBossSystem.reset();
      gameState.secretBossDefeated = false;
      gameState.secretDuelDeclined = false;

      // Reset World Event Cycle (90s Normal / 55s Extreme) & Sky Atmosphere
      worldEventState.activeEvent = null;
      worldEventState.timeUntilNext = typeof getEffectiveWorldEventInterval === 'function' ? getEffectiveWorldEventInterval() : WORLD_EVENT_INTERVAL;
      worldEventState.remaining = 0;
      worldEventState.lastEventId = null;
      worldEventState.strikeAccum = 0;
      applyWorldEventAtmosphere(null);
      updateWorldEventUI();

      cameraState.yaw = 0;
      cameraState.distance = 13.5;
      cameraState.shake = 0;

      document.getElementById('hud-avatar').textContent = '🪱';
      document.getElementById('attack-btn-icon').textContent = '💥';
      document.getElementById('attack-btn-text').textContent = 'SPIT [F]';
      document.getElementById('boss-hud').classList.add('hidden');
      const wHudR = document.getElementById('witch-boss-hud');
      if (wHudR) wHudR.classList.add('hidden');
      const ghHudR = document.getElementById('ghidorah-boss-hud');
      if (ghHudR) ghHudR.classList.add('hidden');
      document.getElementById('dragon-hp-hud').classList.add('hidden');
      document.getElementById('poison-vignette').classList.add('hidden');
      document.getElementById('stun-vignette').classList.add('hidden');
      document.getElementById('paralyze-vignette').classList.add('hidden');
      document.getElementById('burn-vignette').classList.add('hidden');
      document.getElementById('slow-vignette').classList.add('hidden');
      const tsBadgeReset = document.getElementById('badge-terra-shield');
      if (tsBadgeReset) tsBadgeReset.classList.add('hidden');
      const serBadgeReset = document.getElementById('badge-seraphim');
      if (serBadgeReset) serBadgeReset.classList.add('hidden');
      document.getElementById('hit-flash-overlay').classList.add('hidden');
      const lowVigReset = document.getElementById('low-hp-vignette');
      if (lowVigReset) lowVigReset.classList.add('hidden');
      document.getElementById('victory-modal').classList.add('hidden');
      document.getElementById('gameover-modal').classList.add('hidden');
      if (typeof closeCreditsScene === 'function') closeCreditsScene(true);
      if (typeof closeVictoryTrophyCeremony === 'function') closeVictoryTrophyCeremony();
      const tvModal = document.getElementById('trophy-vault-modal');
      if (tvModal) tvModal.classList.add('hidden');
      const vTrophyCard = document.getElementById('victory-trophy-card');
      if (vTrophyCard) vTrophyCard.classList.add('hidden');
      const extConfReset = document.getElementById('extreme-confirm-modal');
      if (extConfReset) extConfReset.classList.add('hidden');
      document.getElementById('leaderboard-modal').classList.add('hidden');
      document.getElementById('gacha-modal').classList.add('hidden');
      document.getElementById('gem-gacha-modal').classList.add('hidden');
      document.getElementById('gear-modal').classList.add('hidden');
      document.getElementById('chest-cutscene-overlay').classList.add('hidden');
      document.getElementById('quick-gacha-results-modal').classList.add('hidden');
      document.getElementById('coin-gacha-help-modal').classList.add('hidden');
      document.getElementById('gem-gacha-help-modal').classList.add('hidden');
      document.getElementById('gear-index-modal').classList.add('hidden');
      document.getElementById('craft-modal').classList.add('hidden');
      document.getElementById('codex-modal').classList.add('hidden');
      document.getElementById('ascension-banner').classList.add('hidden');
      document.getElementById('dragon-banner').classList.add('hidden');
      ['boss-objective-banner', 'coop-gambit-banner', 'coop-center-chest-banner', 'coop-downed-banner', 'coop-revive-progress-banner'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      updateDragonSkillButtonsUI();

      resetEquipmentState();
      syncDragonMaxHpFromGear();
      player.dragonHp = player.dragonMaxHp;
      initSlotReels();

      // Populate World Coins, Big Coins, Rare Blue Diamonds, Power-Ups & Agile Enemies
      for (let i = 0; i < TARGET_COINS; i++) spawnCoin(false);
      for (let i = 0; i < TARGET_BIG_COINS; i++) spawnCoin(true);
      if (typeof spawnMapDiamond === 'function') {
        const initDiamonds = Math.max(1, Math.floor((typeof TARGET_MAP_DIAMONDS !== 'undefined' ? TARGET_MAP_DIAMONDS : 3) * 0.7));
        for (let i = 0; i < initDiamonds; i++) spawnMapDiamond();
      }
      for (let i = 0; i < TARGET_POWERUPS; i++) spawnPowerup();
      // Spawn balanced initial enemies (Lv.1-2 opening so early game feels fair & tense)
      for (let i = 0; i < TARGET_REGULAR_ENEMIES; i++) {
        spawnEnemy(null, null, 1 + Math.floor(Math.random() * 2), false);
      }
      // Spawn 2 initial random Elemental Spirits (max 4 can roam the map simultaneously)
      const shuffledSpirits = [...SPIRIT_TYPES].sort(() => Math.random() - 0.5);
      for (let i = 0; i < 2; i++) {
        spawnEnemy(shuffledSpirits[i], null, 1 + Math.floor(Math.random() * 2), false);
      }

      // Reset all cached HUD keys so Rematches & New Runs immediately refresh every pill!
      if (typeof _lastThreatHudKey !== 'undefined') _lastThreatHudKey = '';
      if (typeof _lastWorldEvUiKey !== 'undefined') _lastWorldEvUiKey = '';
      if (typeof _lastDragonBtnStateKey !== 'undefined') _lastDragonBtnStateKey = '';
      if (typeof _lastNextStepKey !== 'undefined') _lastNextStepKey = '';
      if (typeof _lastBossObjKey !== 'undefined') _lastBossObjKey = 'hidden';

      if (typeof syncExtremeModeUI === 'function') syncExtremeModeUI();
      updateHUD();
    }

