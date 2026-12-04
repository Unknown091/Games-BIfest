    'use strict';

    /* =========================================================================
       15. 2-4 PLAYER CO-OP MULTIPLAYER ENGINE (COMPLETE & BUG-FIXED v5)
           - PeerJS WebRTC Room Codes (Zero Server Setup)
           - 3.0x - 4.0x Giant Scaled Co-op Arena + Scaled Enemies & Bosses
           - Live 3D Teammates, Nameplates, Projectiles, Skills & Radar Dots
           - Host-Authoritative Enemies & 3-Boss Gauntlet Sync
           - Downed/Revive System, Dragon Resonance (2x Gems, 3x Odds) & Squad MVP
       ========================================================================= */
    (function initCoopMultiplayerModule() {
      const COOP_PREFIX = 'ccnn-coop-v1-';
      const SQUAD_COLORS = [
        { hex: '#f472b6', name: 'Rose',    badge: 'bg-pink-500' },
        { hex: '#38bdf8', name: 'Azure',   badge: 'bg-sky-500' },
        { hex: '#fbbf24', name: 'Gold',    badge: 'bg-amber-400' },
        { hex: '#34d399', name: 'Emerald', badge: 'bg-emerald-500' }
      ];

      const QUICK_EMOTES = {
        help:   { icon: '🆘', label: 'HELP!',     color: '#fb7185', hex: 0xf43f5e, isPing: true  },
        attack: { icon: '🎯', label: 'ATTACK!',   color: '#fbbf24', hex: 0xf59e0b, isPing: true  },
        chest:  { icon: '🧰', label: 'GATHER!',   color: '#22d3ee', hex: 0x06b6d4, isPing: true  },
        nice:   { icon: '😎', label: 'NICE!',     color: '#34d399', hex: 0x10b981, isPing: false },
        lol:    { icon: '😂', label: 'LOL!',      color: '#a78bfa', hex: 0x8b5cf6, isPing: false },
        hype:   { icon: '🔥', label: "LET'S GO!", color: '#fb923c', hex: 0xf97316, isPing: false }
      };

      const POSTGAME_EMOTES = {
        gg:      { icon: '🤝', text: 'GG! Well played squad!',   cls: 'bg-emerald-500/30 border-emerald-300 text-emerald-100' },
        bow:     { icon: '👑', text: 'All hail the MVP!',        cls: 'bg-amber-500/30 border-yellow-300 text-yellow-100' },
        carry:   { icon: '💪', text: 'Thanks for the carry!',    cls: 'bg-sky-500/30 border-sky-300 text-sky-100' },
        floor:   { icon: '😂', text: 'Elite Floor Inspection!',  cls: 'bg-fuchsia-500/30 border-fuchsia-300 text-fuchsia-100' },
        rematch: { icon: '🔥', text: 'Run it back!!',            cls: 'bg-rose-500/30 border-rose-300 text-rose-100' }
      };

      function generateRoomCode() {
        const digits = Math.floor(1000 + Math.random() * 9000);
        return `NAGA-${digits}`;
      }

      const CoopMultiplayer = {
        isCoop: false,
        isHost: false,
        roomCode: '',
        myId: '',
        peer: null,
        hostConn: null,
        clientConns: {},       // peerId -> DataConnection (Host only)
        players: {},           // peerId -> { id, name, colorIdx, isHost, ready, preRunReady, classId, pantheonId, downed }
        playerOrder: [],       // ordered peerIds (max 4)
        chatLog: [],
        runLaunched: false,
        arenaLaunched: false,
        matchEnded: false,
        _savedSoloExtremeMode: null,
        syncedExtremeMode: null,
        syncedThreat: null,
        _reviveGraceUntilByPeer: {},
        _worldSnapSeq: 0,
        _lastCoinSyncCount: -1,
        _lastPuSyncCount: -1,
        _lastMarkPruneMs: 0,
        _initialized: false,
        _origFinalizePreRun: null,
        _pendingClassId: null,
        _pendingPantheonId: null,
        remoteAvatars: {},     // peerId -> 3D avatar entry
        remoteProjectiles: [], // { mesh, x, y, z, vx, vy, vz, life, isFire }
        localBadgeSprite: null,
        worldPings: [],        // { mesh, x, z, color, label, icon, life, maxLife }
        activeEmotes: {},      // peerId -> { sprite, life, maxLife }
        centerChest: {
          active: false,
          isAncient: false,    // Ancient Chest = 5x Royal Value, 2x Open Time (20s), 3x Bigger Visual!
          meshIsAncient: false,
          spawnCount: 0,
          x: 0,
          z: 0,
          radius: 15.0,        // 15m Royal Vault | 24m Ancient Chest!
          progress: 0,         // 0..10s Royal | 0..20s Ancient
          maxProgress: 10.0,
          playersInside: 0,
          cooldown: 30.0,      // first chest spawns 30s into run!
          mesh: null
        },
        gambitDie: {
          active: false,
          x: 0,
          z: 0,
          cooldown: 42.0,      // First Cursed Gambit Die spawns 42s into a Co-op run!
          mesh: null,
          bannerTimer: 0
        },
        elementMarks: {},      // targetKey -> { element, byPeerId, expiresAt, reactionCdUntil }
        _suppressSpawnBroadcast: false,
        _lastLocalBroadcastMs: 0,
        _lastHeartbeatMs: 0,
        _lastWorldSyncMs: 0,
        _lastSquadHudMs: 0,
        _lastLocalInputMs: performance.now(),
        _lastHostMsgMs: performance.now(),
        _peerLastHeardMs: {},
        _peerLastActiveMs: {},
        _peerAfkWarned: {},
        _watchdogIntervalId: null,
        _emoteCdMs: 0,
        _reviveCd: 0,
        _reviveTargetId: null,
        _reviveProgress: 0,
        myDowned: false,
        amIMvp: false,
        dragonResonanceActive: false,
        statsByPeer: {},       // peerId -> { id, name, colorIdx, bossDmg, kills, revives, coinsEarned, damageTaken, timesDowned, chestsCaptured, dragonsAwakened }
        _pendingAfterMvpCb: null,

        setStatus(text, tone = 'info') {
          const el = document.getElementById('coop-status-banner');
          if (!el) return;
          el.textContent = text;
          el.className = tone === 'error'
            ? 'text-xs sm:text-sm font-extrabold text-rose-300 mt-1'
            : (tone === 'success'
              ? 'text-xs sm:text-sm font-extrabold text-emerald-300 mt-1'
              : 'text-xs sm:text-sm font-bold text-sky-200/85 mt-1');
        },

        openLobbyModal() {
          const modal = document.getElementById('coop-lobby-modal');
          if (modal) modal.classList.remove('hidden');
          this.renderLobbyUI();
        },

        closeLobbyModal() {
          const modal = document.getElementById('coop-lobby-modal');
          if (modal) modal.classList.add('hidden');
        },

        exitLobbyToMainMenu() {
          if (this.isCoop && !this.runLaunched) {
            this.leaveRoom(true);
          }
          this.closeLobbyModal();
          const startModal = document.getElementById('start-modal');
          if (!startModal || startModal.classList.contains('hidden')) {
            // Coming from a Co-op Rematch / Post-Game lobby: restore the full Main Menu cleanly!
            if (typeof returnToMainMenu === 'function') {
              returnToMainMenu();
              return;
            }
          }
          if (typeof applyArenaScaleConfig === 'function') applyArenaScaleConfig(1);
          if (typeof rebuildArenaWorldForCurrentScale === 'function') rebuildArenaWorldForCurrentScale();
          if (startModal) startModal.classList.remove('hidden');
          if (typeof refreshMainMenuStats === 'function') refreshMainMenuStats();
          if (typeof syncExtremeModeUI === 'function') syncExtremeModeUI();
          if (typeof sound !== 'undefined' && typeof sound.startMenuMusic === 'function') sound.startMenuMusic();
        },

        applySyncedExtremeFromHost(extVal, showNotice = false) {
          if (typeof extVal !== 'boolean') return;
          const next = Boolean(extVal);
          this.syncedExtremeMode = next;
          if (typeof gameState !== 'undefined') {
            const changed = Boolean(gameState.extremeMode) !== next;
            gameState.extremeMode = next;
            const effLim = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : (next ? 15.0 : 30.0);
            if (gameState.debtTimer > effLim) gameState.debtTimer = effLim;
            if (typeof _lastThreatHudKey !== 'undefined') _lastThreatHudKey = '';
            if (typeof syncDragonMaxHpFromGear === 'function') syncDragonMaxHpFromGear();
            if (typeof syncExtremeModeUI === 'function') syncExtremeModeUI();
            if (typeof updateHUD === 'function') updateHUD();
            if (typeof updateBossHUD === 'function') updateBossHUD();
            if (changed && showNotice && typeof showToast === 'function') {
              showToast(
                next
                  ? '💀 Room Difficulty synced to Host: EXTREME MODE!'
                  : '⚔️ Room Difficulty synced to Host: NORMAL MODE!',
                next ? 'warn' : 'info',
                true
              );
            }
          }
        },

        getSquadMaxOrbTier() {
          let best = 0;
          Object.values(this.remoteAvatars).forEach((av) => {
            if (av && av.orbTier > best) best = av.orbTier;
          });
          return best;
        },

        ensurePeerJsAvailable() {
          if (typeof window.Peer === 'undefined') {
            this.setStatus('⚠️ PeerJS failed to load — check your internet connection and refresh!', 'error');
            return false;
          }
          return true;
        },

        hostRoom() {
          if (!this.ensurePeerJsAvailable()) return;
          this.leaveRoom(true);

          const code = generateRoomCode();
          const peerId = COOP_PREFIX + code;
          this.setStatus(`⏳ Creating room ${code}...`, 'info');

          const peer = new window.Peer(peerId);
          this.peer = peer;
          this.roomCode = code;
          this.isHost = true;
          this.isCoop = true;

          peer.on('open', (id) => {
            this.myId = id;
            this.players = {};
            this.playerOrder = [id];
            this.players[id] = {
              id,
              name: (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'HostKing',
              colorIdx: 0,
              isHost: true,
              ready: true,
              preRunReady: false,
              preRunStage: 'lobby',
              classId: null,
              pantheonId: null,
              downed: false
            };
            this.statsByPeer = {};
            this.ensurePeerStats(id);
            this.chatLog = [{ sys: true, text: `👑 Room ${code} opened! Share the code with 1–3 friends.` }];
            this.setStatus(`✅ Room ${code} is live! Waiting for teammates (2–4 players)...`, 'success');
            this.renderLobbyUI();
          });

          peer.on('connection', (conn) => {
            conn.on('open', () => {
              if (this.playerOrder.length >= 4 || this.runLaunched) {
                conn.send({ type: 'coop_error', reason: this.runLaunched ? 'Run already in progress!' : 'Room is full (4/4)!' });
                setTimeout(() => { try { conn.close(); } catch (e) {} }, 150);
                return;
              }
              this.clientConns[conn.peer] = conn;
              const nowT = performance.now();
              this._peerLastHeardMs[conn.peer] = nowT;
              this._peerLastActiveMs[conn.peer] = nowT;
              this._peerAfkWarned[conn.peer] = false;
            });

            conn.on('data', (msg) => this.handleHostMessage(conn, msg));
            conn.on('close', () => this.handleClientDisconnect(conn.peer));
            conn.on('error', () => this.handleClientDisconnect(conn.peer));
          });

          peer.on('error', (err) => {
            this.setStatus(`⚠️ Connection error: ${err && err.type ? err.type : 'Could not create room'}`, 'error');
            if (!this.myId) {
              this.leaveRoom(true);
              this.renderLobbyUI();
            }
          });
        },

        joinRoom(rawCode) {
          if (!this.ensurePeerJsAvailable()) return;
          const clean = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
          if (!clean) {
            this.setStatus('⚠️ Enter a valid Room Code (e.g. NAGA-4829)!', 'error');
            return;
          }
          const code = clean.startsWith('NAGA-') ? clean : `NAGA-${clean}`;
          this.leaveRoom(true);

          this.setStatus(`⏳ Connecting to room ${code}...`, 'info');
          const peer = new window.Peer();
          this.peer = peer;
          this.roomCode = code;
          this.isHost = false;
          this.isCoop = true;

          peer.on('open', (id) => {
            this.myId = id;
            const conn = peer.connect(COOP_PREFIX + code, { reliable: true });
            this.hostConn = conn;

            if (typeof gameState !== 'undefined' && this._savedSoloExtremeMode === null) {
              this._savedSoloExtremeMode = Boolean(gameState.extremeMode);
            }
            conn.on('open', () => {
              this._lastHostMsgMs = performance.now();
              this._lastLocalInputMs = performance.now();
              conn.send({
                type: 'coop_join',
                name: (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'WormAlly',
                extremeMode: Boolean(typeof gameState !== 'undefined' && gameState.extremeMode),
                lbEntries: (window.CloudLeaderboard && typeof window.CloudLeaderboard.getSorted === 'function')
                  ? window.CloudLeaderboard.getSorted() : []
              });
            });

            conn.on('data', (msg) => this.handleClientMessage(msg));
            conn.on('close', () => {
              if (this.isCoop) {
                const wasInRun = Boolean(this.runLaunched);
                this.setStatus('🔌 Disconnected from Host.', 'error');
                this.leaveRoom(wasInRun);
                if (wasInRun && typeof returnToMainMenu === 'function') {
                  returnToMainMenu();
                  if (typeof showToast === 'function') {
                    showToast('🔌 Host disconnected — returned cleanly to Main Menu.', 'warn', true);
                  }
                }
              }
            });
            conn.on('error', () => {
              this.setStatus(`⚠️ Could not reach room ${code}. Check the code!`, 'error');
            });
          });

          peer.on('error', (err) => {
            this.setStatus(`⚠️ Join failed (${err && err.type ? err.type : 'room not found'}). Check the Room Code!`, 'error');
            if (this.playerOrder.length === 0) {
              this.leaveRoom(true);
              this.renderLobbyUI();
            }
          });

          if (this._joinTimeoutId) clearTimeout(this._joinTimeoutId);
          this._joinTimeoutId = setTimeout(() => {
            if (this.isCoop && !this.isHost && this.playerOrder.length === 0) {
              this.setStatus(`⚠️ Timed out joining ${code} — verify the Room Code and try again!`, 'error');
              this.leaveRoom(true);
              this.renderLobbyUI();
            }
          }, 10000);
        },

        leaveRoom(silent = false) {
          if (this._joinTimeoutId) { clearTimeout(this._joinTimeoutId); this._joinTimeoutId = null; }
          if (this.isCoop) {
            try {
              if (this.isHost) this.broadcast({ type: 'coop_host_left' });
              else if (this.hostConn && this.hostConn.open) this.hostConn.send({ type: 'coop_leave' });
            } catch (e) {}
          }
          this.clearAllRemoteAvatars();
          const wasClient = this.isCoop && !this.isHost;
          this.isCoop = false;
          this.isHost = false;
          this.runLaunched = false;
          this.arenaLaunched = false;
          this.matchEnded = false;
          this.myDowned = false;
          this.syncedExtremeMode = null;
          this.syncedThreat = null;
          this._reviveGraceUntilByPeer = {};
          if (wasClient && this._savedSoloExtremeMode !== null && typeof gameState !== 'undefined') {
            gameState.extremeMode = Boolean(this._savedSoloExtremeMode);
            this._savedSoloExtremeMode = null;
            if (typeof syncExtremeModeUI === 'function') syncExtremeModeUI();
          }
          this.dragonResonanceActive = false;
          this.roomCode = '';
          this.players = {};
          this.playerOrder = [];
          this.statsByPeer = {};
          this.chatLog = [];
          this._peerLastHeardMs = {};
          this._peerLastActiveMs = {};
          this._peerAfkWarned = {};
          Object.values(this.clientConns).forEach((c) => { try { c.close(); } catch (e) {} });
          this.clientConns = {};
          if (this.hostConn) { try { this.hostConn.close(); } catch (e) {} this.hostConn = null; }
          if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
          const waitModal = document.getElementById('coop-prerun-wait-modal');
          if (waitModal) waitModal.classList.add('hidden');
          ['coop-squad-hud', 'coop-downed-banner', 'coop-revive-progress-banner', 'coop-ping-emote-bar', 'coop-center-chest-banner', 'coop-gambit-banner'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          this.amIMvp = false;
          this._reviveTargetId = null;
          this._reviveProgress = 0;
          if (!silent) {
            this.setStatus('Host a room to get a shareable Room Code, or join a friend\'s squad!', 'info');
            this.renderLobbyUI();
          }
        },


        returnToLobbyForRematch(fromNetwork = false) {
          if (!this.isCoop) {
            if (typeof openClassSelectionModal === 'function') openClassSelectionModal();
            return;
          }
          if (this.isHost && !fromNetwork) {
            this.broadcast({ type: 'coop_rematch_lobby' });
          } else if (!this.isHost && !fromNetwork) {
            this.sendToHost({ type: 'coop_rematch_req' });
          }
          this.clearAllRemoteAvatars();
          this.runLaunched = false;
          this.arenaLaunched = false;
          this.matchEnded = false;
          this.myDowned = false;
          this.syncedThreat = null;
          this._reviveGraceUntilByPeer = {};
          this.amIMvp = false;
          this.dragonResonanceActive = false;
          this._pendingAfterMvpCb = null;
          this._reviveTargetId = null;
          this._reviveProgress = 0;

          if (typeof cancelAllGachaSpins === 'function') cancelAllGachaSpins();
          if (typeof sound !== 'undefined' && typeof sound.stopStoryMusic === 'function') sound.stopStoryMusic();
          if (typeof closeStorySlideshow === 'function') closeStorySlideshow(true);
          if (typeof closeCreditsScene === 'function') closeCreditsScene(true);
          if (typeof closeVictoryTrophyCeremony === 'function') closeVictoryTrophyCeremony();
          if (typeof closeTrophyVaultModal === 'function') closeTrophyVaultModal();
          if (typeof clearBossMechanics === 'function') clearBossMechanics();
          if (typeof clearDragonRestVisual === 'function') clearDragonRestVisual();
          if (typeof stopElementUltCutscene === 'function') stopElementUltCutscene();
          if (typeof player !== 'undefined') {
            player.isResting = false;
            player.restChannelTimer = 0;
            if (player.wormGroup) player.wormGroup.visible = true;
            if (player.dragonGroup) player.dragonGroup.visible = false;
            if (player.dragonModels) {
              Object.values(player.dragonModels).forEach((entry) => { if (entry && entry.group) entry.group.visible = false; });
            }
          }
          if (window.ComboMeterSystem && typeof window.ComboMeterSystem.reset === 'function') window.ComboMeterSystem.reset();
          if (window.MimicTraderSystem && typeof window.MimicTraderSystem.reset === 'function') window.MimicTraderSystem.reset();
          if (window.SecretBossSystem && typeof window.SecretBossSystem.reset === 'function') window.SecretBossSystem.reset();
          if (typeof input !== 'undefined') input.restHeld = false;
          if (typeof clearWorldDynamicEntities === 'function') clearWorldDynamicEntities();

          if (typeof gameState !== 'undefined') {
            gameState.started = false;
            gameState.modalOpen = false;
            gameState.victory = false;
            gameState.gameOver = false;
            gameState.storyActive = false;
            gameState.creditsActive = false;
            gameState.isDragon = false;
            gameState.finalBattleStarted = false;
            gameState.pendingGachaSummons = { salamander: 0, crimson: 0 };
          }
          if (typeof input !== 'undefined') input.attackHeld = false;
          if (typeof boss !== 'undefined') {
            boss.active = false;
            if (boss.group) boss.group.visible = false;
            if (boss.beamMesh) boss.beamMesh.visible = false;
          }
          if (typeof witchBoss !== 'undefined') {
            witchBoss.active = false;
            if (witchBoss.group) witchBoss.group.visible = false;
          }
          if (typeof ghidorahBoss !== 'undefined') {
            ghidorahBoss.active = false;
            if (ghidorahBoss.group) ghidorahBoss.group.visible = false;
            if (ghidorahBoss.beams) ghidorahBoss.beams.forEach((b) => { if (b) b.visible = false; });
          }
          if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(null);

          [
            'hud', 'victory-modal', 'gameover-modal', 'coop-mvp-modal', 'coop-prerun-wait-modal',
            'coop-squad-hud', 'coop-downed-banner', 'coop-revive-progress-banner', 'coop-ping-emote-bar',
            'coop-center-chest-banner', 'coop-gambit-banner', 'class-select-modal', 'pantheon-select-modal',
            'story-curtain-overlay', 'story-slideshow-modal', 'credits-scene-modal', 'trophy-reveal-modal',
            'trophy-vault-modal', 'gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal',
            'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal', 'chest-cutscene-overlay',
            'quick-gacha-results-modal', 'coin-gacha-help-modal', 'gem-gacha-help-modal',
            'boss-hud', 'witch-boss-hud', 'ghidorah-boss-hud', 'dragon-hp-hud', 'boss-ult-wrap',
            'boss-objective-banner', 'world-event-banner', 'debt-warning-bar', 'dragon-banner',
            'ascension-banner', 'poison-vignette', 'stun-vignette', 'paralyze-vignette', 'burn-vignette',
            'slow-vignette', 'hit-flash-overlay', 'low-hp-vignette'
          ].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
          if (typeof sound !== 'undefined' && typeof sound.startMenuMusic === 'function') sound.startMenuMusic();

          Object.values(this.players).forEach((p) => {
            if (!p) return;
            p.preRunReady = false;
            p.preRunStage = 'lobby';
            p.downed = false;
            p.ready = Boolean(p.isHost);
          });
          if (this.isHost) {
            this.syncRosterToAll();
          }
          this.setStatus(`🔄 Returned to Room ${this.roomCode}! Toggle Ready for a synced Rematch!`, 'success');
          this.openLobbyModal();
        },

        broadcast(msg, excludePeerId = null) {
          if (!this.isHost) return;
          Object.entries(this.clientConns).forEach(([pid, conn]) => {
            if (pid === excludePeerId) return;
            try { if (conn.open) conn.send(msg); } catch (e) {}
          });
        },

        sendToHost(msg) {
          if (this.isHost) return;
          try { if (this.hostConn && this.hostConn.open) this.hostConn.send(msg); } catch (e) {}
        },

        syncRosterToAll() {
          if (!this.isHost) return;
          const payload = {
            type: 'coop_roster',
            roomCode: this.roomCode,
            extremeMode: Boolean(typeof gameState !== 'undefined' && gameState.extremeMode),
            players: this.players,
            playerOrder: this.playerOrder
          };
          this.broadcast(payload);
          this.renderLobbyUI();
          this.renderPreRunWaitUI();
        },

        ensurePeerStats(pid) {
          if (!pid) return null;
          const p = this.players[pid];
          if (!this.statsByPeer[pid]) {
            this.statsByPeer[pid] = {
              id: pid,
              name: p ? p.name : ((pid === this.myId && typeof gameState !== 'undefined') ? gameState.username : 'Player'),
              colorIdx: p ? p.colorIdx : 0,
              bossDmg: 0,
              kills: 0,
              revives: 0,
              coinsEarned: 0,
              damageTaken: 0,
              timesDowned: 0,
              chestsCaptured: 0,
              dragonsAwakened: 0,
              reactions: 0,
              gambitsRolled: 0
            };
          } else if (p) {
            this.statsByPeer[pid].name = p.name;
            this.statsByPeer[pid].colorIdx = p.colorIdx;
          }
          return this.statsByPeer[pid];
        },

        handleHostMessage(conn, msg) {
          if (!msg || typeof msg !== 'object') return;
          const pid = conn.peer;
          const nowMs = performance.now();
          this._peerLastHeardMs[pid] = nowMs;
          if (msg.type !== 'coop_p_state' && msg.type !== 'coop_heartbeat') {
            this._peerLastActiveMs[pid] = nowMs;
            this._peerAfkWarned[pid] = false;
          }

          if (msg.type === 'coop_leave') {
            this.handleClientDisconnect(pid, 'left the game');
            return;
          } else if (msg.type === 'coop_heartbeat') {
            if (typeof msg.inactiveSec === 'number' && msg.inactiveSec < 4 && !msg.hidden) {
              this._peerLastActiveMs[pid] = nowMs;
              this._peerAfkWarned[pid] = false;
            }
            return;
          } else if (msg.type === 'coop_join') {
            if (this.playerOrder.length >= 4) {
              conn.send({ type: 'coop_error', reason: 'Room is full (4/4)!' });
              return;
            }
            const usedColors = new Set(Object.values(this.players).map((p) => p.colorIdx));
            let colorIdx = 0;
            while (usedColors.has(colorIdx) && colorIdx < 3) colorIdx++;
            this.players[pid] = {
              id: pid,
              name: String(msg.name || 'WormAlly').slice(0, 16),
              colorIdx,
              isHost: false,
              ready: false,
              preRunReady: false,
              preRunStage: 'lobby',
              classId: null,
              pantheonId: null,
              downed: false
            };
            if (!this.playerOrder.includes(pid)) this.playerOrder.push(pid);
            this.ensurePeerStats(pid);
            const hostExt = Boolean(typeof gameState !== 'undefined' && gameState.extremeMode);
            const diffNote = (typeof msg.extremeMode === 'boolean' && msg.extremeMode !== hostExt)
              ? (hostExt ? ' (Synced to 💀 EXTREME MODE!)' : ' (Synced to ⚔️ NORMAL MODE!)')
              : '';
            // Automatically merge Leaderboards across all Co-op friends!
            if (window.CloudLeaderboard && typeof window.CloudLeaderboard.mergeExternalEntries === 'function') {
              if (Array.isArray(msg.lbEntries) && msg.lbEntries.length > 0) {
                window.CloudLeaderboard.mergeExternalEntries(msg.lbEntries);
              }
              const mergedLb = window.CloudLeaderboard.getSorted();
              this.broadcast({ type: 'coop_lb_sync', entries: mergedLb });
            }
            this.pushChat({ sys: true, text: `✨ ${this.players[pid].name} joined the squad!${diffNote}` }, true);
            this.syncRosterToAll();
          } else if (msg.type === 'coop_ready') {
            if (this.players[pid]) {
              this.players[pid].ready = Boolean(msg.ready);
              this.syncRosterToAll();
            }
          } else if (msg.type === 'coop_chat') {
            const p = this.players[pid];
            if (p && msg.text) {
              this.pushChat({ name: p.name, colorIdx: p.colorIdx, text: String(msg.text).slice(0, 80) }, true);
            }
          } else if (msg.type === 'coop_prerun_stage') {
            if (this.players[pid] && !this.players[pid].preRunReady) {
              this.players[pid].preRunStage = String(msg.stage || 'class');
              this.syncRosterToAll();
            }
          } else if (msg.type === 'coop_prerun_ready') {
            if (this.players[pid]) {
              this.players[pid].preRunReady = true;
              this.players[pid].preRunStage = 'ready';
              this.players[pid].classId = msg.classId || null;
              this.players[pid].pantheonId = msg.pantheonId || null;
              this.syncRosterToAll();
              this.checkAllPreRunReadyAndLaunch();
            }
          } else if (msg.type === 'coop_req_world_sync') {
            this.sendFullEnemyListToPeer(conn);
            this.broadcastWorldSnapshot();
          } else if (msg.type === 'coop_p_state') {
            const prevAv = this.remoteAvatars[pid];
            const movedDist = (prevAv && msg.state) ? Math.hypot((Number(msg.state.x) || 0) - prevAv.targetX, (Number(msg.state.z) || 0) - prevAv.targetZ) : 1;
            const yawChanged = (prevAv && msg.state) ? Math.abs((Number(msg.state.yaw) || 0) - prevAv.targetYaw) > 0.04 : false;
            const clientActive = Boolean(msg.state && !msg.state.hidden && ((typeof msg.state.inactiveSec === 'number' && msg.state.inactiveSec < 5) || movedDist > 0.15 || yawChanged));
            if (clientActive) {
              this._peerLastActiveMs[pid] = nowMs;
              this._peerAfkWarned[pid] = false;
            }
            this.applyRemotePlayerState(pid, msg.state);
            // Continuous 20Hz Downed-State Self-Healing (prevents Host/Client alive-vs-downed desync!)
            if (this.arenaLaunched && !this.matchEnded && msg.state && typeof msg.state.downed === 'boolean' && this.players[pid]) {
              const graceUntil = this._reviveGraceUntilByPeer[pid] || 0;
              if (performance.now() >= graceUntil && Boolean(msg.state.downed) !== Boolean(this.players[pid].downed)) {
                this.handleHostPlayerStatus(pid, { downed: Boolean(msg.state.downed), reason: 'Synced' });
              }
            }
            this.broadcast({ type: 'coop_p_state', fromId: pid, state: msg.state }, pid);
          } else if (msg.type === 'coop_p_action') {
            this.applyRemotePlayerAction(pid, msg.action);
            this.broadcast({ type: 'coop_p_action', fromId: pid, action: msg.action }, pid);
          } else if (msg.type === 'coop_dmg_enemy') {
            this.handleHostEnemyDamageRequest(pid, msg);
          } else if (msg.type === 'coop_dmg_mimic') {
            if (window.MimicTraderSystem && typeof window.MimicTraderSystem.damageMimicById === 'function') {
              window.MimicTraderSystem.damageMimicById(msg.mimicId, Number(msg.dmg) || 1, Number(msg.knockX) || 0, Number(msg.knockZ) || 0, {
                _fromNetwork: true,
                stunSec: Number(msg.stunSec) || 0,
                isDragonAttack: Boolean(msg.isDragonAttack),
                isCrit: Boolean(msg.isCrit),
                killerPeerId: pid
              });
            }
          } else if (msg.type === 'coop_dmg_boss') {
            this.handleHostBossDamageRequest(pid, msg);
          } else if (msg.type === 'coop_boss_interrupt') {
            if (typeof interruptGodzillaUltimate === 'function') {
              interruptGodzillaUltimate(msg.sourceLabel || '⚡ SQUAD INTERRUPT!', false);
            }
          } else if (msg.type === 'coop_dmg_totem') {
            if (typeof bossMechanics !== 'undefined' && typeof damageHexTotem === 'function') {
              const tIdx = bossMechanics.hexTotems.findIndex((t) => t.id === msg.totemId);
              if (tIdx >= 0) {
                damageHexTotem(bossMechanics.hexTotems[tIdx], tIdx, Number(msg.dmg) || 20, { _fromNetwork: true });
              }
            }
          } else if (msg.type === 'coop_rune_touch') {
            if (typeof groundStormConduitRune === 'function') {
              const av = this.remoteAvatars[pid];
              groundStormConduitRune(Number(msg.runeIdx), av ? av.x : 0, av ? av.z : 0);
            }
          } else if (msg.type === 'coop_p_status') {
            this.handleHostPlayerStatus(pid, msg.status);
          } else if (msg.type === 'coop_revive_req') {
            this.handleHostReviveRequest(pid, msg.targetId);
          } else if (msg.type === 'coop_dragon_resonance') {
            const byName = msg.byName || (this.players[pid] ? this.players[pid].name : 'A teammate');
            const st = this.ensurePeerStats(pid);
            if (st) st.dragonsAwakened = (st.dragonsAwakened || 0) + 1;
            this.broadcast({ type: 'coop_dragon_resonance', byName }, pid);
            this.activateDragonResonance(byName);
            // If first Dragon awakened in Co-op on a client, awaken the Crimson Witch on Host too!
            if (typeof witchBoss !== 'undefined' && !witchBoss.awakened && typeof awakenWitchBoss === 'function') {
              awakenWitchBoss();
            }
          } else if (msg.type === 'coop_stat_add') {
            const st = this.ensurePeerStats(pid);
            if (st && msg.key && typeof msg.delta === 'number') {
              st[msg.key] = (Number(st[msg.key]) || 0) + msg.delta;
            }
          } else if (msg.type === 'coop_pickup_coin') {
            this.handleHostPickupCoin(msg.netId);
          } else if (msg.type === 'coop_pickup_diamond') {
            this.handleHostPickupDiamond(msg.netId);
          } else if (msg.type === 'coop_pickup_powerup') {
            this.handleHostPickupPowerup(msg.netId);
          } else if (msg.type === 'coop_curse_portals_req') {
            this.handleHostCursePortalsRequest(pid, msg);
          } else if (msg.type === 'coop_gacha_summon') {
            this.handleHostGachaSummon(pid, msg);
          } else if (msg.type === 'coop_emote_ping') {
            this.applyRemoteEmotePing(pid, msg);
            this.broadcast({ type: 'coop_emote_ping', fromId: pid, kind: msg.kind, x: msg.x, z: msg.z }, pid);
          } else if (msg.type === 'coop_postgame_emote') {
            this.showPostGameEmote(pid, msg.kind);
            this.broadcast({ type: 'coop_postgame_emote', fromId: pid, kind: msg.kind }, pid);
          } else if (msg.type === 'coop_rematch_req') {
            const p = this.players[pid];
            if (p) {
              p.ready = false;
              p.preRunReady = false;
              p.preRunStage = 'lobby';
              this.pushChat({ sys: true, text: `🔄 ${p.name} returned to the Lobby and is ready for a Rematch!` }, true);
              if (typeof showToast === 'function') {
                showToast(`🔄 ${p.name} returned to the Squad Lobby for a Rematch!`, 'info');
              }
              this.syncRosterToAll();
            }
          }
        },

        handleClientDisconnect(pid, reasonText = 'left the squad') {
          const left = this.players[pid];
          const conn = this.clientConns[pid];
          delete this.clientConns[pid];
          delete this.players[pid];
          delete this._peerLastHeardMs[pid];
          delete this._peerLastActiveMs[pid];
          delete this._peerAfkWarned[pid];
          this.playerOrder = this.playerOrder.filter((id) => id !== pid);
          if (conn) { try { conn.close(); } catch (e) {} }
          if (this.remoteAvatars[pid]) {
            if (this.remoteAvatars[pid].group && typeof removeAndDispose === 'function') {
              removeAndDispose(this.remoteAvatars[pid].group);
            }
            delete this.remoteAvatars[pid];
          }
          if (left) {
            this.pushChat({ sys: true, text: `🚪 ${left.name} ${reasonText}.` }, true);
            if (this.runLaunched && typeof showToast === 'function') {
              showToast(`🚪 ${left.name} ${reasonText} (removed from active squad).`, 'warn', true);
            }
            this.syncRosterToAll();
            this.renderSquadHud();
            this.updateDownedBannerUI();
            if (this.runLaunched && !this.arenaLaunched) {
              this.checkAllPreRunReadyAndLaunch();
            } else if (this.runLaunched && this.arenaLaunched && !this.matchEnded && typeof gameState !== 'undefined' && gameState.started && !gameState.gameOver && !gameState.victory) {
              const allRemainingDowned = this.playerOrder.length > 0 && this.playerOrder.every((id) => this.players[id] && this.players[id].downed);
              if (allRemainingDowned) {
                const stats = this.buildSortedMvpList();
                const reason = '💀 ALL ACTIVE SQUADMATES DOWNED — Team Wipe!';
                this.broadcast({ type: 'coop_team_wipe', stats, reason });
                this.handleTeamWipeSignal(stats, reason);
              }
            }
          }
        },

        handleClientMessage(msg) {
          if (!msg || typeof msg !== 'object') return;
          this._lastHostMsgMs = performance.now();
          if (msg.type === 'coop_error') {
            this.setStatus(`⚠️ ${msg.reason || 'Could not join room'}`, 'error');
            this.leaveRoom(true);
            this.renderLobbyUI();
          } else if (msg.type === 'coop_kick') {
            const wasInRun = Boolean(this.runLaunched);
            const reason = msg.reason || 'Removed from the squad by Host.';
            this.setStatus(`👢 ${reason}`, 'error');
            this.leaveRoom(wasInRun);
            if (wasInRun && typeof returnToMainMenu === 'function') {
              returnToMainMenu();
              if (typeof showToast === 'function') showToast(`👢 ${reason}`, 'warn', true);
            } else {
              this.renderLobbyUI();
            }
          } else if (msg.type === 'coop_host_left') {
            const wasInRun = Boolean(this.runLaunched);
            this.setStatus('🔌 The Host closed the room.', 'error');
            this.leaveRoom(wasInRun);
            if (wasInRun && typeof returnToMainMenu === 'function') {
              returnToMainMenu();
              if (typeof showToast === 'function') showToast('🔌 Host left the match — returned to Main Menu.', 'warn', true);
            } else {
              this.renderLobbyUI();
            }
          } else if (msg.type === 'coop_afk_warn') {
            if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
            if (typeof showToast === 'function') {
              showToast(`⚠️ AFK WARNING! Move or act within ${msg.secsLeft || 10}s or you will be removed from the squad!`, 'warn', true);
            }
          } else if (msg.type === 'coop_lb_sync') {
            if (Array.isArray(msg.entries) && window.CloudLeaderboard && typeof window.CloudLeaderboard.mergeExternalEntries === 'function') {
              const added = window.CloudLeaderboard.mergeExternalEntries(msg.entries);
              if (added > 0 && typeof showToast === 'function') {
                showToast(`🏆 Squad Leaderboard synced (+${added} new friend records)!`, 'info');
              }
            }
          } else if (msg.type === 'coop_roster') {
            this.roomCode = msg.roomCode || this.roomCode;
            if (typeof msg.extremeMode === 'boolean') {
              this.applySyncedExtremeFromHost(msg.extremeMode, true);
            }
            this.players = msg.players || {};
            this.playerOrder = msg.playerOrder || [];
            const extNote = (typeof isExtremeMode === 'function' && isExtremeMode()) ? ' [💀 EXTREME MODE — LOCKED TO HOST]' : ' [⚔️ NORMAL MODE]';
            this.setStatus(`✅ Connected to Room ${this.roomCode}!${extNote} Toggle Ready when set.`, 'success');
            this.renderLobbyUI();
            this.renderPreRunWaitUI();
          } else if (msg.type === 'coop_chat_broadcast') {
            this.pushChat(msg.entry, false);
          } else if (msg.type === 'coop_start_saga') {
            if (typeof msg.extremeMode === 'boolean') {
              this.applySyncedExtremeFromHost(msg.extremeMode, false);
            }
            this.beginSyncedSaga(msg.playerCount || this.playerOrder.length, Boolean(msg.skipIntro));
          } else if (msg.type === 'coop_launch_arena') {
            if (typeof msg.extremeMode === 'boolean') {
              this.applySyncedExtremeFromHost(msg.extremeMode, false);
            }
            this.enterCoopArenaNow(msg.playerCount || this.playerOrder.length);
          } else if (msg.type === 'coop_p_state' && msg.fromId) {
            this.applyRemotePlayerState(msg.fromId, msg.state);
          } else if (msg.type === 'coop_p_action' && msg.fromId) {
            this.applyRemotePlayerAction(msg.fromId, msg.action);
          } else if (msg.type === 'coop_enemy_spawn') {
            this.applyRemoteEnemySpawn(msg.enemy);
          } else if (msg.type === 'coop_world_snap') {
            this.applyRemoteWorldSnapshot(msg.snap);
          } else if (msg.type === 'coop_enemy_hit') {
            this.applyRemoteEnemyHit(msg);
          } else if (msg.type === 'coop_enemy_dead') {
            this.applyRemoteEnemyDead(msg);
          } else if (msg.type === 'coop_e_proj') {
            this.applyRemoteEnemyProjectile(msg.proj);
          } else if (msg.type === 'coop_hazard_spawn') {
            this.applyRemoteGroundHazard(msg.hazard);
          } else if (msg.type === 'coop_world_event') {
            this.applyRemoteWorldEvent(msg);
          } else if (msg.type === 'coop_dragon_resonance') {
            this.activateDragonResonance(msg.byName);
          } else if (msg.type === 'coop_revive_done') {
            this.applyReviveDone(msg.reviverId, msg.targetId, msg.reviverName, msg.targetName);
          } else if (msg.type === 'coop_boss_interrupted') {
            if (typeof interruptGodzillaUltimate === 'function') {
              interruptGodzillaUltimate(msg.sourceLabel || '⚡ INTERRUPTED!!', true);
            }
          } else if (msg.type === 'coop_hex_broken') {
            if (typeof clearWitchHexTotems === 'function') clearWitchHexTotems();
            if (typeof bossMechanics !== 'undefined') bossMechanics.hexExposedTimer = 5.0;
            if (typeof player !== 'undefined') player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 4.0);
            if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
            if (typeof showToast === 'function') {
              showToast('💥 ALL HEX TOTEMS SHATTERED! WITCH STUNNED 2.5s & BOSSES TAKE +35% DMG (5s)!', 'success', true);
            }
            if (typeof updateBossHUD === 'function') updateBossHUD();
            if (typeof updateBossObjectiveUI === 'function') updateBossObjectiveUI();
          } else if (msg.type === 'coop_storm_result') {
            if (typeof clearStormConduit === 'function') clearStormConduit();
            if (msg.success) {
              if (typeof player !== 'undefined') player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 4.5);
              if (typeof sound !== 'undefined' && typeof sound.playStormRedirect === 'function') sound.playStormRedirect();
              if (typeof ghidorahBoss !== 'undefined' && ghidorahBoss.active && typeof spawnChainLightningArc === 'function') {
                spawnChainLightningArc(ghidorahBoss.x, ghidorahBoss.y + 30, ghidorahBoss.z, ghidorahBoss.x, ghidorahBoss.y + 8.5, ghidorahBoss.z, 0x38bdf8);
              }
              if (typeof showToast === 'function') {
                showToast('⚡ STORM REDIRECTED INTO GHIDORAH (-8% HP + REGEN RESET + 2 BIG COINS)!', 'success', true);
              }
            } else if (!this.myDowned && !gameState.gameOver && !gameState.victory && typeof player !== 'undefined') {
              if (typeof spawnChainLightningArc === 'function') spawnChainLightningArc(player.x, player.y + 30, player.z, player.x, player.y + 2.5, player.z, 0xfacc15);
              if (typeof sound !== 'undefined' && typeof sound.playLightning === 'function') sound.playLightning();
              if (typeof createShockwaveRing === 'function') createShockwaveRing(player.x, player.y + 0.6, player.z, 0xf43f5e, 12);
              if (typeof hurtDragonByBoss === 'function') {
                hurtDragonByBoss(Number(msg.dmg) || 64, 0, 0, "Struck down by Ghidorah's ungrounded Sky-Storm! Touch all 3 Golden Runes!", { ignoreInvuln: true });
              }
              if (!gameState.gameOver && typeof applyStun === 'function') applyStun(0.75);
            }
            if (typeof updateBossObjectiveUI === 'function') updateBossObjectiveUI();
          } else if (msg.type === 'coop_aoe_fx') {
            this.applyRemoteAoeFx(msg);
          } else if (msg.type === 'coop_emote_ping' && msg.fromId) {
            this.applyRemoteEmotePing(msg.fromId, msg);
          } else if (msg.type === 'coop_postgame_emote' && msg.fromId) {
            this.showPostGameEmote(msg.fromId, msg.kind);
          } else if (msg.type === 'coop_chest_reward') {
            this.applyCenterChestRewardClient(msg);
          } else if (msg.type === 'coop_reaction_fx') {
            this.applyCoopReactionFx(msg);
          } else if (msg.type === 'coop_gambit_result') {
            this.applyGambitDieOutcome(msg);
          } else if (msg.type === 'coop_rematch_lobby') {
            this.returnToLobbyForRematch(true);
          } else if (msg.type === 'coop_team_wipe') {
            this.handleTeamWipeSignal(msg.stats || [], msg.reason);
          } else if (msg.type === 'coop_mvp_show') {
            this.openSquadMvpModal(msg.stats || [], Boolean(msg.isWin), true);
          }
        },

        kickPlayer(pid) {
          if (!this.isHost || pid === this.myId) return;
          const conn = this.clientConns[pid];
          if (conn && conn.open) {
            try { conn.send({ type: 'coop_kick' }); } catch (e) {}
            setTimeout(() => { try { conn.close(); } catch (e) {} }, 120);
          }
          this.handleClientDisconnect(pid);
        },

        toggleReady() {
          if (!this.isCoop || !this.players[this.myId]) return;
          const next = !this.players[this.myId].ready;
          this.players[this.myId].ready = next;
          if (this.isHost) {
            this.syncRosterToAll();
          } else {
            this.sendToHost({ type: 'coop_ready', ready: next });
            this.renderLobbyUI();
          }
        },

        pushChat(entry, shouldBroadcast = false) {
          this.chatLog.push(entry);
          if (this.chatLog.length > 30) this.chatLog.shift();
          if (shouldBroadcast && this.isHost) {
            this.broadcast({ type: 'coop_chat_broadcast', entry });
          }
          this.renderChatLog();
        },

        sendChatMessage(rawText) {
          const text = String(rawText || '').trim().slice(0, 80);
          if (!text || !this.isCoop) return;
          const me = this.players[this.myId];
          if (!me) return;
          if (this.isHost) {
            this.pushChat({ name: me.name, colorIdx: me.colorIdx, text }, true);
          } else {
            this.sendToHost({ type: 'coop_chat', text });
          }
        },

        hostStartSaga() {
          if (!this.isHost || !this.isCoop) return;
          const count = this.playerOrder.length;
          if (count < 2) {
            this.setStatus('⚠️ Need at least 2 players in the room to start Co-op!', 'error');
            return;
          }
          const allReady = this.playerOrder.every((id) => this.players[id] && this.players[id].ready);
          if (!allReady) {
            this.setStatus('⚠️ Waiting for all teammates to click READY!', 'error');
            return;
          }
          this.runLaunched = true;
          this.arenaLaunched = false;
          this.matchEnded = false;
          this.myDowned = false;
          this.dragonResonanceActive = false;
          this._reviveGraceUntilByPeer = {};
          this.statsByPeer = {};
          const skipIntroChk = document.getElementById('chk-skip-intro-story');
          const skipIntro = Boolean(skipIntroChk && skipIntroChk.checked);
          this.playerOrder.forEach((id) => {
            if (this.players[id]) {
              this.players[id].preRunReady = false;
              this.players[id].preRunStage = skipIntro ? 'class' : 'story';
              this.players[id].downed = false;
            }
            this.ensurePeerStats(id);
          });
          this.broadcast({ type: 'coop_start_saga', playerCount: count, skipIntro, extremeMode: Boolean(typeof gameState !== 'undefined' && gameState.extremeMode) });
          this.beginSyncedSaga(count, skipIntro);
        },

        toggleRoomExtremeMode() {
          if (!this.isCoop || !this.isHost || this.runLaunched || typeof gameState === 'undefined') return;
          gameState.extremeMode = !gameState.extremeMode;
          if (typeof syncExtremeModeUI === 'function') syncExtremeModeUI();
          // Reset non-host Ready flags so teammates confirm the new difficulty before launch!
          this.playerOrder.forEach((id) => {
            if (this.players[id] && !this.players[id].isHost) {
              this.players[id].ready = false;
            }
          });
          this.pushChat({
            sys: true,
            text: gameState.extremeMode
              ? '💀🔥 Host armed EXTREME MODE for the entire squad! (Teammates please re-Ready!)'
              : '⚔️ Host switched Room Mode back to NORMAL CO-OP! (Teammates please re-Ready!)'
          }, true);
          this.syncRosterToAll();
        },

        reportPreRunStage(stage) {
          if (!this.isCoop || !this.runLaunched || this.arenaLaunched) return;
          if (this.players[this.myId] && !this.players[this.myId].preRunReady) {
            this.players[this.myId].preRunStage = stage;
          }
          if (this.isHost) {
            this.syncRosterToAll();
          } else {
            this.sendToHost({ type: 'coop_prerun_stage', stage });
          }
        },

        beginSyncedSaga(playerCount, skipIntro) {
          this.runLaunched = true;
          this.arenaLaunched = false;
          this.matchEnded = false;
          this.myDowned = false;
          this.dragonResonanceActive = false;
          if (typeof applyArenaScaleConfig === 'function') {
            applyArenaScaleConfig(playerCount);
          }
          this.closeLobbyModal();
          const startModal = document.getElementById('start-modal');
          if (startModal) startModal.classList.add('hidden');

          if (skipIntro) {
            if (typeof openClassSelectionModal === 'function') openClassSelectionModal();
          } else if (typeof playStoryTransitionAndOpen === 'function') {
            playStoryTransitionAndOpen('intro', () => {
              if (typeof openClassSelectionModal === 'function') openClassSelectionModal();
            });
          } else if (typeof openClassSelectionModal === 'function') {
            openClassSelectionModal();
          }
        },

        notifyPreRunReady(classId, pantheonId) {
          if (!this.isCoop) return;
          this._pendingClassId = classId;
          this._pendingPantheonId = pantheonId;

          const clsModal = document.getElementById('class-select-modal');
          const panModal = document.getElementById('pantheon-select-modal');
          if (clsModal) clsModal.classList.add('hidden');
          if (panModal) panModal.classList.add('hidden');

          if (this.players[this.myId]) {
            this.players[this.myId].preRunReady = true;
            this.players[this.myId].preRunStage = 'ready';
            this.players[this.myId].classId = classId || null;
            this.players[this.myId].pantheonId = pantheonId || null;
          }
          const waitModal = document.getElementById('coop-prerun-wait-modal');
          if (waitModal) waitModal.classList.remove('hidden');

          if (this.isHost) {
            this.syncRosterToAll();
            this.checkAllPreRunReadyAndLaunch();
          } else {
            this.sendToHost({ type: 'coop_prerun_ready', classId: classId || null, pantheonId: pantheonId || null });
            this.renderPreRunWaitUI();
          }
        },

        checkAllPreRunReadyAndLaunch() {
          if (!this.isHost || !this.isCoop || this.arenaLaunched || this.playerOrder.length === 0) return;
          // STRICT SYNC LOCK: Host CANNOT launch until 100% of connected teammates finish Story, Class & Pantheon!
          const allPicked = this.playerOrder.every((id) => this.players[id] && this.players[id].preRunReady);
          if (allPicked) {
            const count = this.playerOrder.length;
            const extFlag = Boolean(typeof gameState !== 'undefined' && gameState.extremeMode);
            this.broadcast({ type: 'coop_launch_arena', playerCount: count, extremeMode: extFlag });
            this.enterCoopArenaNow(count);
          }
        },

        enterCoopArenaNow(playerCount) {
          if (this.arenaLaunched) return; // Prevent double-launch!
          this.arenaLaunched = true;

          // Force-close any lingering story/class/pantheon modals cleanly so nobody enters AFK
          if (typeof closeStorySlideshow === 'function') closeStorySlideshow(true);
          const waitModal = document.getElementById('coop-prerun-wait-modal');
          if (waitModal) waitModal.classList.add('hidden');
          [
            'story-curtain-overlay', 'story-slideshow-modal', 'class-select-modal', 'pantheon-select-modal',
            'coop-gambit-banner', 'coop-center-chest-banner', 'coop-downed-banner', 'coop-revive-progress-banner', 'coop-mvp-modal'
          ].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          this.clearAllRemoteAvatars();
          this.matchEnded = false;
          this.myDowned = false;
          this.syncedThreat = null;
          this._reviveGraceUntilByPeer = {};
          const launchNow = performance.now();
          this._lastLocalInputMs = launchNow;
          this._lastHostMsgMs = launchNow;
          this.playerOrder.forEach((pid) => {
            this._peerLastHeardMs[pid] = launchNow;
            this._peerLastActiveMs[pid] = launchNow;
            this._peerAfkWarned[pid] = false;
          });
          Object.values(this.players).forEach((p) => { if (p) p.downed = false; });
          this.dragonResonanceActive = false;
          this._worldSnapSeq = 0;
          this._lastCoinSyncCount = -1;
          this._lastPuSyncCount = -1;

          const arenaCfg = (typeof applyArenaScaleConfig === 'function')
            ? applyArenaScaleConfig(playerCount)
            : { areaLabel: '3.0×', bossHpMult: 1.75 };

          if (typeof rebuildArenaWorldForCurrentScale === 'function') {
            rebuildArenaWorldForCurrentScale();
          }

          const chosenClass = this._pendingClassId || ((typeof runBuildState !== 'undefined' && runBuildState.classId) || 'knight');
          const chosenGod = this._pendingPantheonId || ((typeof runBuildState !== 'undefined' && runBuildState.pantheonId) || 'zeus');

          this._suppressSpawnBroadcast = true;
          try {
            if (typeof this._origFinalizePreRun === 'function') {
              this._origFinalizePreRun(chosenClass, chosenGod);
            } else if (typeof resetRunState === 'function') {
              if (typeof gameState !== 'undefined') gameState.started = true;
              const hud = document.getElementById('hud');
              if (hud) hud.classList.remove('hidden');
              resetRunState();
            }
          } finally {
            this._suppressSpawnBroadcast = false;
          }

          // Spread squad members slightly around spawn so nobody overlaps on frame 1!
          const mySlot = Math.max(0, this.playerOrder.indexOf(this.myId));
          const spreadAng = (mySlot / Math.max(1, playerCount)) * Math.PI * 2;
          const spreadR = playerCount > 1 ? 4.5 : 0;
          if (typeof player !== 'undefined') {
            player.x = Math.cos(spreadAng) * spreadR;
            player.z = Math.sin(spreadAng) * spreadR;
            player.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(player.x, player.z) : 0;
            player.invulnTimer = 3.0; // 3s synchronized spawn grace so nobody gets hit frame 1!
          }

          // Clients clear locally-spawned enemies/coins/powerups and pull Host's shared world!
          if (!this.isHost) {
            if (typeof enemiesList !== 'undefined') {
              for (let i = enemiesList.length - 1; i >= 0; i--) {
                if (enemiesList[i] && enemiesList[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(enemiesList[i].mesh);
              }
              enemiesList.length = 0;
            }
            if (typeof coinsList !== 'undefined') {
              for (let i = coinsList.length - 1; i >= 0; i--) {
                if (coinsList[i] && coinsList[i].mesh && typeof scene !== 'undefined') scene.remove(coinsList[i].mesh);
              }
              coinsList.length = 0;
            }
            if (typeof mapDiamondsList !== 'undefined') {
              for (let i = mapDiamondsList.length - 1; i >= 0; i--) {
                if (mapDiamondsList[i] && mapDiamondsList[i].mesh && typeof scene !== 'undefined') scene.remove(mapDiamondsList[i].mesh);
              }
              mapDiamondsList.length = 0;
            }
            if (typeof powerupsList !== 'undefined') {
              for (let i = powerupsList.length - 1; i >= 0; i--) {
                if (powerupsList[i] && powerupsList[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(powerupsList[i].mesh);
              }
              powerupsList.length = 0;
            }
            this.sendToHost({ type: 'coop_req_world_sync' });
            setTimeout(() => { if (this.isCoop && !this.isHost && this.runLaunched) this.sendToHost({ type: 'coop_req_world_sync' }); }, 650);
          } else if (this.isHost) {
            this.broadcastAllCurrentEnemies();
            this.broadcastWorldSnapshot();
          }
          this.centerChest.active = false;
          this.centerChest.isAncient = false;
          this.centerChest.spawnCount = 0;
          this.centerChest.radius = 15.0;
          this.centerChest.maxProgress = 10.0;
          this.centerChest.progress = 0;
          this.centerChest.playersInside = 0;
          this.centerChest.cooldown = 28.0;
          this.gambitDie.active = false;
          this.gambitDie.cooldown = 42.0;
          this.gambitDie.bannerTimer = 0;
          this.elementMarks = {};
          this.amIMvp = false;
          const pingBar = document.getElementById('coop-ping-emote-bar');
          if (pingBar) pingBar.classList.remove('hidden');
          this.renderSquadHud();

          this.ensureRemoteAvatarsExist();
          this.ensureLocalBadgeExists();
          if (typeof showToast === 'function') {
            showToast(`🌐 CO-OP SQUAD LAUNCHED (${playerCount}P • ${arenaCfg.areaLabel} Giant Arena)!`, 'success', true);
          }
        },

        packEnemyForSpawn(e) {
          return {
            netId: e.netId,
            type: e.type,
            level: e.level,
            maxHp: e.maxHp,
            hp: e.hp,
            x: Number(e.x.toFixed(2)),
            z: Number(e.z.toFixed(2)),
            yaw: Number((e.yaw || 0).toFixed(3)),
            scale: e.baseScale,
            hasArmor: e.hasArmor,
            eliteId: e.eliteId,
            isOverleveled: e.isOverleveled,
            isClone: e.isClone,
            isBossSummon: e.isBossSummon
          };
        },

        sendFullEnemyListToPeer(conn) {
          if (!this.isHost || !conn || !conn.open || typeof enemiesList === 'undefined') return;
          for (const e of enemiesList) {
            try { conn.send({ type: 'coop_enemy_spawn', enemy: this.packEnemyForSpawn(e) }); } catch (err) {}
          }
        },

        broadcastAllCurrentEnemies() {
          if (!this.isHost || typeof enemiesList === 'undefined') return;
          for (const e of enemiesList) {
            this.broadcast({ type: 'coop_enemy_spawn', enemy: this.packEnemyForSpawn(e) });
          }
        },

        getPlayerSlotTag(pid) {
          const idx = this.playerOrder.indexOf(pid);
          if (idx >= 0) return `P${idx + 1}`;
          const p = this.players[pid];
          return `P${((p && p.colorIdx) || 0) + 1}`;
        },

        createPlayerBadgeSprite(slotTag, nameText, colorHex, isDowned = false) {
          const canvas = document.createElement('canvas');
          canvas.width = 300;
          canvas.height = 84;
          const tex = new THREE.CanvasTexture(canvas);
          const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
          const sprite = new THREE.Sprite(mat);
          sprite.scale.set(5.4, 1.5, 1);
          sprite.userData = { canvas, tex, lastKey: '' };
          this.updatePlayerBadgeSprite(sprite, slotTag, nameText, colorHex, isDowned);
          return sprite;
        },

        updatePlayerBadgeSprite(sprite, slotTag, nameText, colorHex, isDowned = false) {
          if (!sprite || !sprite.userData) return;
          const key = `${slotTag}|${nameText}|${colorHex}|${isDowned ? 1 : 0}`;
          if (sprite.userData.lastKey === key) return;
          sprite.userData.lastKey = key;

          const { canvas, tex } = sprite.userData;
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Main Pill
          ctx.fillStyle = isDowned ? 'rgba(136, 19, 55, 0.94)' : 'rgba(15, 23, 42, 0.90)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(10, 6, 280, 52, 18);
          else ctx.rect(10, 6, 280, 52);
          ctx.fill();
          ctx.strokeStyle = isDowned ? '#34d399' : (colorHex || '#38bdf8');
          ctx.lineWidth = 4;
          ctx.stroke();

          // Left P1/P2/P3/P4 Chip
          ctx.fillStyle = isDowned ? '#10b981' : (colorHex || '#38bdf8');
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(18, 13, 66, 38, 12);
          else ctx.rect(18, 13, 66, 38);
          ctx.fill();

          ctx.font = '900 24px Fredoka, Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#0f172a';
          ctx.fillText(slotTag, 51, 33);

          // Player Name / Downed Status
          ctx.font = '800 21px Fredoka, Nunito, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = isDowned ? '#fde047' : '#ffffff';
          const label = isDowned ? '💀 DOWN — RESCUE' : String(nameText || 'Ally').slice(0, 12);
          ctx.fillText(label, 96, 33);

          // Downward Pointer Arrow
          ctx.fillStyle = isDowned ? '#34d399' : (colorHex || '#38bdf8');
          ctx.beginPath();
          ctx.moveTo(138, 60);
          ctx.lineTo(162, 60);
          ctx.lineTo(150, 78);
          ctx.closePath();
          ctx.fill();

          tex.needsUpdate = true;
        },

        ensureLocalBadgeExists() {
          if (!this.isCoop || !this.myId || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
          const me = this.players[this.myId];
          if (!me) return;
          const tag = this.getPlayerSlotTag(this.myId);
          const col = (SQUAD_COLORS[me.colorIdx || 0] || SQUAD_COLORS[0]).hex;
          if (!this.localBadgeSprite) {
            this.localBadgeSprite = this.createPlayerBadgeSprite(tag, `${me.name}`, col, Boolean(this.myDowned));
            scene.add(this.localBadgeSprite);
          } else {
            this.updatePlayerBadgeSprite(this.localBadgeSprite, tag, `${me.name}`, col, Boolean(this.myDowned));
          }
        },

        createEmoteBubbleSprite(icon, label, colorHex) {
          const canvas = document.createElement('canvas');
          canvas.width = 280;
          canvas.height = 96;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(10, 6, 260, 64, 22);
          else ctx.rect(10, 6, 260, 64);
          ctx.fill();
          ctx.strokeStyle = colorHex || '#fde047';
          ctx.lineWidth = 4.5;
          ctx.stroke();

          ctx.fillStyle = colorHex || '#fde047';
          ctx.beginPath();
          ctx.moveTo(126, 70);
          ctx.lineTo(154, 70);
          ctx.lineTo(140, 90);
          ctx.closePath();
          ctx.fill();

          ctx.font = '900 30px Fredoka, Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${icon} ${label}`, 140, 39);

          const tex = new THREE.CanvasTexture(canvas);
          const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
          const sprite = new THREE.Sprite(mat);
          sprite.scale.set(6.2, 2.15, 1);
          return sprite;
        },

        triggerQuickPingEmote(kind) {
          if (!this.isCoop || !this.runLaunched || !QUICK_EMOTES[kind] || typeof player === 'undefined') return;
          const now = performance.now();
          if (now - this._emoteCdMs < 900) return;
          this._emoteCdMs = now;
          const payload = {
            kind,
            x: Number(player.x.toFixed(2)),
            z: Number(player.z.toFixed(2))
          };
          this.applyRemoteEmotePing(this.myId, payload);
          if (this.isHost) {
            this.broadcast({ type: 'coop_emote_ping', fromId: this.myId, kind: payload.kind, x: payload.x, z: payload.z });
          } else {
            this.sendToHost({ type: 'coop_emote_ping', kind: payload.kind, x: payload.x, z: payload.z });
          }
        },

        applyRemoteEmotePing(fromId, msg) {
          if (!msg || !QUICK_EMOTES[msg.kind] || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
          const meta = QUICK_EMOTES[msg.kind];
          const pInfo = this.players[fromId];
          const tag = this.getPlayerSlotTag(fromId);
          const pName = pInfo ? pInfo.name : 'Ally';

          // 1. Attach floating 3D Emote Bubble above the sender's head!
          if (this.activeEmotes[fromId] && this.activeEmotes[fromId].sprite) {
            if (typeof removeAndDispose === 'function') removeAndDispose(this.activeEmotes[fromId].sprite);
          }
          const emSprite = this.createEmoteBubbleSprite(meta.icon, meta.label, meta.color);
          scene.add(emSprite);
          this.activeEmotes[fromId] = { sprite: emSprite, life: 3.6, maxLife: 3.6 };

          // 2. If it's a tactical Ping (HELP / ATTACK / GATHER), drop a towering 3D Sky-Pillar Ping Beacon!
          const px = Number(msg.x) || 0;
          const pz = Number(msg.z) || 0;
          const py = typeof getTerrainHeight === 'function' ? getTerrainHeight(px, pz) : 0;
          if (meta.isPing) {
            const pg = new THREE.Group();
            const beam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 1.4, 34, 10, 1, true),
              new THREE.MeshBasicMaterial({ color: meta.hex, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
            );
            beam.position.y = 17;
            pg.add(beam);

            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(3.8, 0.22, 8, 28),
              new THREE.MeshBasicMaterial({ color: meta.hex, transparent: true, opacity: 0.92 })
            );
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 0.45;
            ring.name = 'pingRing';
            pg.add(ring);

            const lbl = this.createEmoteBubbleSprite(meta.icon, `${tag} ${meta.label}`, meta.color);
            lbl.position.set(0, 7.2, 0);
            pg.add(lbl);

            pg.position.set(px, py, pz);
            scene.add(pg);
            this.worldPings.push({ mesh: pg, x: px, z: pz, color: meta.color, icon: meta.icon, tag, life: 7.0, maxLife: 7.0 });
            if (typeof createShockwaveRing === 'function') createShockwaveRing(px, py + 0.5, pz, meta.hex, 12);
          } else if (typeof createParticleBurst === 'function') {
            createParticleBurst(px, py + 2.5, pz, meta.hex, 12, 1.15);
          }

          if (typeof sound !== 'undefined') {
            if (meta.isPing && typeof sound.playPowerup === 'function') sound.playPowerup();
            else if (typeof sound.playUiClick === 'function') sound.playUiClick();
          }
          if (typeof showToast === 'function' && fromId !== this.myId) {
            showToast(`${meta.icon} [${tag} ${pName}]: ${meta.label}`, meta.kind === 'help' ? 'warn' : 'info');
          }
        },

        // ---- GIANT CENTER MAP CO-OP VAULT CHEST (10-SECOND SHARED CAPTURE CIRCLE!) ----
        buildCenterChestMesh(isAncient = false) {
          if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return null;
          const root = new THREE.Group();
          const woodMat = new THREE.MeshStandardMaterial({
            color: isAncient ? 0x1e1b4b : 0x78350f,
            emissive: isAncient ? 0x3b0764 : 0x000000,
            emissiveIntensity: isAncient ? 0.45 : 0,
            roughness: isAncient ? 0.25 : 0.5,
            metalness: isAncient ? 0.65 : 0.25
          });
          const goldMat = new THREE.MeshStandardMaterial({
            color: isAncient ? 0xfef08a : 0xfacc15,
            emissive: isAncient ? 0xf59e0b : 0xd97706,
            emissiveIntensity: isAncient ? 0.85 : 0.55,
            roughness: 0.18,
            metalness: 0.90
          });
          const gemMat = new THREE.MeshStandardMaterial({
            color: isAncient ? 0xe879f9 : 0x38bdf8,
            emissive: isAncient ? 0xc026d3 : 0x0ea5e9,
            emissiveIntensity: 1.0,
            roughness: 0.08
          });

          // Royal Vault = 1.55x | ANCIENT CHEST = 3× BIGGER VISUAL (4.65x Towering Monolith Chest!!)!
          const chestBody = new THREE.Group();
          chestBody.scale.setScalar(isAncient ? 4.65 : 1.55);

          const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.6, 3.2), woodMat);
          base.position.y = 1.3;
          base.castShadow = true;
          chestBody.add(base);

          const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4.64, 12, 1, false, 0, Math.PI), woodMat);
          lid.rotation.z = Math.PI / 2;
          lid.position.y = 2.6;
          lid.name = 'chestLid';
          chestBody.add(lid);

          for (const bx of [-1.85, -0.62, 0.62, 1.85]) {
            const band = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.72, 3.34), goldMat);
            band.position.set(bx, 1.35, 0);
            chestBody.add(band);
          }
          const crownTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.72, 6), goldMat);
          crownTop.position.set(0, 4.45, 0);
          chestBody.add(crownTop);

          const lockGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), gemMat);
          lockGem.position.set(0, 2.4, 1.78);
          lockGem.name = 'chestGem';
          chestBody.add(lockGem);

          const topDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), gemMat);
          topDiamond.scale.set(0.85, 1.35, 0.85);
          topDiamond.position.set(0, 5.75, 0);
          topDiamond.name = 'chestTopDiamond';
          chestBody.add(topDiamond);

          if (isAncient) {
            // Ancient Monolith Crown Halo & Winged Horns on the 3× Giant Ancient Chest!
            const halo = new THREE.Mesh(
              new THREE.TorusGeometry(2.4, 0.14, 8, 28),
              new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 })
            );
            halo.rotation.x = Math.PI / 2;
            halo.position.set(0, 5.75, 0);
            halo.name = 'ancientHalo';
            chestBody.add(halo);
            for (const side of [-1, 1]) {
              const horn = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.4, 5), goldMat);
              horn.position.set(side * 2.55, 3.6, 0);
              horn.rotation.z = -side * 0.42;
              chestBody.add(horn);
            }
          }

          root.add(chestBody);

          const R = isAncient ? 24.0 : 15.0;
          const capRing = new THREE.Mesh(
            new THREE.TorusGeometry(R, isAncient ? 0.58 : 0.34, 8, 56),
            new THREE.MeshBasicMaterial({ color: isAncient ? 0xe879f9 : 0xfde047, transparent: true, opacity: 0.96 })
          );
          capRing.rotation.x = Math.PI / 2;
          capRing.position.y = 0.50;
          capRing.name = 'chestCapRing';
          root.add(capRing);

          const capFloor = new THREE.Mesh(
            new THREE.CircleGeometry(R - 0.3, 48),
            new THREE.MeshBasicMaterial({ color: isAncient ? 0x9333ea : 0xf59e0b, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
          );
          capFloor.rotation.x = -Math.PI / 2;
          capFloor.position.y = 0.28;
          capFloor.name = 'chestCapFloor';
          root.add(capFloor);

          const skyBeam = new THREE.Mesh(
            new THREE.CylinderGeometry(isAncient ? 2.6 : 0.95, isAncient ? 6.2 : 2.6, isAncient ? 120 : 56, 14, 1, true),
            new THREE.MeshBasicMaterial({ color: isAncient ? 0xe879f9 : 0xfde047, transparent: true, opacity: isAncient ? 0.42 : 0.32, side: THREE.DoubleSide })
          );
          skyBeam.position.y = isAncient ? 60 : 28;
          root.add(skyBeam);

          const labelSp = this.createEmoteBubbleSprite(
            isAncient ? '🏛️👑' : '🧰💎',
            isAncient ? 'ANCIENT CHEST (20s • 5× LOOT!)' : 'GRAND ROYAL VAULT (10s)',
            isAncient ? '#f0abfc' : '#fde047'
          );
          labelSp.position.set(0, isAncient ? 31.0 : 10.6, 0);
          if (isAncient) labelSp.scale.multiplyScalar(1.65);
          root.add(labelSp);

          const cy = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 0) : 0;
          root.position.set(0, cy, 0);
          scene.add(root);
          return root;
        },

        updateCenterChest(dt, timeSec) {
          const ch = this.centerChest;
          const banner = document.getElementById('coop-center-chest-banner');
          const lblEl = document.getElementById('coop-center-chest-label');
          const pEl = document.getElementById('coop-center-chest-players');
          const barEl = document.getElementById('coop-center-chest-bar');

          if (!this.isCoop || !this.runLaunched || this.matchEnded || (typeof gameState !== 'undefined' && (!gameState.started || gameState.gameOver || gameState.victory))) {
            if (ch.mesh) ch.mesh.visible = false;
            if (banner) banner.classList.add('hidden');
            return;
          }

          // Host drives Chest Spawn Timer & 10-Second Shared Capture Circle!
          if (this.isHost) {
            if (!ch.active) {
              ch.cooldown -= dt;
              if (ch.cooldown <= 0) {
                ch.spawnCount = (ch.spawnCount || 0) + 1;
                // Chest #1 = Royal Vault (10s), Chest #2 = GUARANTEED 3× Giant Ancient Chest (20s, 5× Loot!), then 50% Ancient!
                ch.isAncient = (ch.spawnCount === 2) || (ch.spawnCount > 2 && Math.random() < 0.50);
                ch.maxProgress = ch.isAncient ? 20.0 : 10.0;
                ch.radius = ch.isAncient ? 24.0 : 15.0;
                ch.active = true;
                ch.progress = 0;
                ch.playersInside = 0;
                if (ch.isAncient) {
                  if (typeof sound !== 'undefined' && typeof sound.playAncientChestSpawn === 'function') sound.playAncientChestSpawn();
                  else if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                  if (typeof showBossCenterWarning === 'function') {
                    showBossCenterWarning('🏛️👑', 'COLOSSAL ANCIENT CHEST DESCENDED AT CENTER!!', '5× ROYAL VAULT VALUE • 20s CAPTURE • 3× GIANT MONOLITH — GATHER YOUR SQUAD!', 'text-fuchsia-300', 4.0);
                  }
                } else {
                  if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                  if (typeof showBossCenterWarning === 'function') {
                    showBossCenterWarning('🧰💎', 'ROYAL VAULT CHEST SPAWNED AT CENTER!', 'Gather inside the golden circle for 10s for massive Coins & Gems!', 'text-amber-300', 3.2);
                  }
                }
              }
            } else {
              const living = this.getAllLivingPlayers();
              const inside = living.filter((p) => Math.hypot(p.x - ch.x, p.z - ch.z) <= ch.radius + 1.5);
              const minRequired = Math.min(2, Math.max(1, living.length));
              ch.playersInside = inside.length;
              ch.requiredInside = minRequired;
              if (inside.length >= minRequired) {
                const speedMult = inside.length >= 4 ? 2.15 : (inside.length === 3 ? 1.70 : (inside.length === 2 ? 1.35 : 1.0));
                ch.progress = Math.min(ch.maxProgress, ch.progress + dt * speedMult);
                if (ch.progress >= ch.maxProgress) {
                  const isAnc = Boolean(ch.isAncient);
                  const valMult = isAnc ? 5 : 1; // ANCIENT CHEST = EXACT 5× ROYAL CHEST VALUE!
                  const squadBonusMult = 1 + Math.max(0, inside.length - 1) * 0.38;
                  const gemGrant = Math.round(25 * squadBonusMult * valMult);
                  const coinGrant = Math.round(48 * squadBonusMult * valMult); // +20% Chest Coin Grant
                  const bigCoinCount = isAnc ? (34 + inside.length * 7) : (12 + inside.length * 5); // +20% Big Coins
                  const smallCoinCount = isAnc ? (65 + inside.length * 12) : (34 + inside.length * 12); // +20% Small Coins
                  const diamondCount = isAnc ? (25 + inside.length * 5) : (5 + inside.length * 2);
                  const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(ch.x, ch.z) : 0;

                  if (typeof spawnCoin === 'function') {
                    for (let b = 0; b < bigCoinCount; b++) {
                      const a = (b / bigCoinCount) * Math.PI * 2 + Math.random() * 0.3;
                      const r = (isAnc ? 7.0 : 4.5) + Math.random() * (isAnc ? 18.0 : 11.5);
                      spawnCoin(true, { x: ch.x + Math.cos(a) * r, z: ch.z + Math.sin(a) * r });
                    }
                    for (let c = 0; c < smallCoinCount; c++) {
                      const a = (c / smallCoinCount) * Math.PI * 2 + Math.random() * 0.2;
                      spawnCoin(false, { x: ch.x, y: gy + (isAnc ? 7.5 : 3.8), z: ch.z }, { vx: Math.cos(a) * (10 + Math.random() * 11), vy: 14 + Math.random() * 7, vz: Math.sin(a) * (10 + Math.random() * 11) });
                    }
                  }
                  if (typeof spawnMapDiamond === 'function') {
                    for (let d = 0; d < diamondCount; d++) {
                      const a = (d / diamondCount) * Math.PI * 2 + Math.random() * 0.25;
                      spawnMapDiamond(
                        { x: ch.x, y: gy + (isAnc ? 8.5 : 4.4), z: ch.z },
                        { vx: Math.cos(a) * (9.0 + Math.random() * 10.0), vy: 15 + Math.random() * 6, vz: Math.sin(a) * (9.0 + Math.random() * 10.0) },
                        null,
                        { fromEnemyDrop: true }
                      );
                    }
                  }
                  inside.forEach((p) => {
                    const st = this.ensurePeerStats(p.peerId);
                    if (st) st.chestsCaptured = (st.chestsCaptured || 0) + (isAnc ? 2 : 1);
                  });
                  const rewardMsg = { type: 'coop_chest_reward', isAncient: isAnc, gems: gemGrant, coins: coinGrant, diamonds: diamondCount, insideCount: inside.length };
                  this.broadcast(rewardMsg);
                  this.applyCenterChestRewardClient(rewardMsg);

                  ch.active = false;
                  ch.progress = 0;
                  ch.playersInside = 0;
                  ch.cooldown = 68.0;
                  this.broadcastWorldSnapshot();
                }
              } else if (ch.progress > 0) {
                ch.progress = Math.max(0, ch.progress - dt * 0.35);
              }
            }
          }

          // Sync 3D Chest Visuals on both Host & Clients (rebuild automatically if switching Royal <-> 3× Ancient!)
          if (ch.active) {
            if (ch.mesh && Boolean(ch.meshIsAncient) !== Boolean(ch.isAncient)) {
              if (typeof removeAndDispose === 'function') removeAndDispose(ch.mesh);
              else if (typeof scene !== 'undefined' && scene) scene.remove(ch.mesh);
              ch.mesh = null;
            }
            if (!ch.mesh) {
              ch.mesh = this.buildCenterChestMesh(Boolean(ch.isAncient));
              ch.meshIsAncient = Boolean(ch.isAncient);
            }
            if (ch.mesh) {
              ch.mesh.visible = true;
              const gem = ch.mesh.getObjectByName('chestGem');
              if (gem) gem.rotation.y = timeSec * 3.2;
              const topDm = ch.mesh.getObjectByName('chestTopDiamond');
              if (topDm) {
                topDm.rotation.y = -timeSec * 2.6;
                topDm.position.y = 5.75 + Math.sin(timeSec * 4.2) * 0.35;
              }
              const ring = ch.mesh.getObjectByName('chestCapRing');
              if (ring) {
                const s = 0.97 + Math.sin(timeSec * 5) * 0.04;
                ring.scale.set(s, s, 1);
                const reqNow = ch.requiredInside || 2;
                const enoughNow = ch.playersInside >= reqNow;
                ring.material.color.setHex(enoughNow ? 0x34d399 : 0xfde047);
              }
              const floor = ch.mesh.getObjectByName('chestCapFloor');
              if (floor) {
                const reqNow = ch.requiredInside || 2;
                const enoughNow = ch.playersInside >= reqNow;
                floor.material.opacity = 0.16 + (ch.progress / ch.maxProgress) * 0.34;
                floor.material.color.setHex(enoughNow ? 0x10b981 : 0xf59e0b);
              }
            }
            if (banner) {
              banner.classList.remove('hidden');
              const reqNow = ch.requiredInside || 2;
              const enoughNow = ch.playersInside >= reqNow;
              const pct = Math.round((ch.progress / ch.maxProgress) * 100);
              const remSec = Math.max(0, ch.maxProgress - ch.progress).toFixed(1);
              if (lblEl) {
                const cIcon = ch.isAncient ? '🏛️👑' : '🧰';
                const cName = ch.isAncient ? 'ANCIENT CHEST (5× LOOT!)' : 'ROYAL VAULT';
                lblEl.textContent = enoughNow
                  ? `${cIcon} OPENING ${cName}... ${pct}% (${remSec}s)`
                  : (ch.playersInside > 0
                    ? `${cIcon} NEED ${reqNow} TEAMMATES FOR ${cName} (${ch.playersInside}/${reqNow})!`
                    : `${cIcon} ${cName} AT CENTER — GATHER ${reqNow}+ PLAYERS!`);
              }
              if (pEl) pEl.textContent = `${ch.playersInside}/${reqNow} MIN`;
              if (barEl) barEl.style.width = `${pct}%`;
            }
          } else {
            if (ch.mesh) ch.mesh.visible = false;
            if (banner) banner.classList.add('hidden');
          }
        },

        applyCenterChestRewardClient(msg) {
          const isAnc = Boolean(msg && msg.isAncient);
          const gems = Number(msg && msg.gems) || (isAnc ? 125 : 25);
          const coins = Number(msg && msg.coins) || (isAnc ? 200 : 40);
          const dmCnt = Number(msg && msg.diamonds) || (isAnc ? 25 : 5);
          const cnt = Number(msg && msg.insideCount) || 1;
          if (typeof modifyGems === 'function') modifyGems(gems);
          if (typeof modifyCoins === 'function') modifyCoins(coins);
          if (isAnc && typeof rollGemGachaMaterial === 'function' && typeof addMaterial === 'function') {
            for (let m = 0; m < 10; m++) {
              const mr = rollGemGachaMaterial();
              if (mr && mr.id) addMaterial(mr.id, 1);
            }
          }
          if (typeof player !== 'undefined' && !this.myDowned) {
            player.luckyTimer = Math.max(player.luckyTimer || 0, isAnc ? 25.0 : 12.0);
            player.turboTimer = Math.max(player.turboTimer || 0, isAnc ? 20.0 : 10.0);
            if (isAnc) player.lightningTimer = Math.max(player.lightningTimer || 0, 15.0);
          }
          if (typeof sound !== 'undefined') {
            if (isAnc && typeof sound.playAncientChestSpawn === 'function') sound.playAncientChestSpawn();
            else if (typeof sound.playAscension === 'function') sound.playAscension();
            if (typeof sound.playDiamondPickup === 'function') sound.playDiamondPickup();
            else if (typeof sound.playBigCoin === 'function') sound.playBigCoin();
          }
          const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(0, 0) : 0;
          if (typeof createShockwaveRing === 'function') {
            createShockwaveRing(0, gy + 0.6, 0, isAnc ? 0xe879f9 : 0xfde047, isAnc ? 48 : 28);
            createShockwaveRing(0, gy + 1.4, 0, 0xfde047, isAnc ? 36 : 22);
          }
          if (typeof createParticleBurst === 'function') {
            createParticleBurst(0, gy + (isAnc ? 8.0 : 4.0), 0, isAnc ? 0xe879f9 : 0xfde047, isAnc ? 48 : 30, isAnc ? 3.2 : 2.4);
            createParticleBurst(0, gy + (isAnc ? 8.0 : 4.0), 0, 0xfde047, isAnc ? 42 : 26, isAnc ? 2.8 : 2.1);
          }
          if (isAnc && typeof showBossCenterWarning === 'function') {
            showBossCenterWarning('🏛️👑', `ANCIENT CHEST OPENED (${cnt}P 5× LOOT)!!`, `+${gems} 💎 • +${coins} 🪙 • +10 Craft Mats • ${dmCnt} Gems & Giant Coin Fountain!`, 'text-amber-300', 4.0);
          } else if (typeof showToast === 'function') {
            showToast(`🧰💎 GRAND ROYAL VAULT OPENED (${cnt}P Bonus)! Everyone won +${gems} 💎, +${coins} 🪙, 2× Buff + ${dmCnt} Gems & Coin Fountain!`, 'success', true);
          }
        },


        // =========================================================================
        // SURPRISE CO-OP FEATURE A: ⚡ CO-OP ELEMENTAL REACTION COMBOS
        // =========================================================================
        resolveElementalReactionRecipe(elA, elB) {
          const pair = new Set([elA, elB]);
          if (pair.has('galaxy')) {
            return { id: 'cosmic_bigbang', name: '🌌 COSMIC BIG BANG!!', color: '#67e8f9', hex: 0xe879f9, mult: 4.4, radius: 24, special: 'eclipse' };
          }
          if (pair.has('darkness') && pair.has('light')) {
            return { id: 'eclipse', name: '🌑✨ ECLIPSE ANNIHILATION!!', color: '#f0abfc', hex: 0xc084fc, mult: 3.6, radius: 20, special: 'eclipse' };
          }
          if (pair.has('fire') && pair.has('water')) {
            return { id: 'vaporize', name: '💨 STEAM VAPORIZE!!', color: '#bae6fd', hex: 0x38bdf8, mult: 2.4, radius: 14, special: 'vaporize' };
          }
          if (pair.has('fire') && pair.has('lightning')) {
            return { id: 'overload', name: '💥 OVERLOAD CATACLYSM!!', color: '#fb923c', hex: 0xf97316, mult: 2.25, radius: 16, special: 'overload' };
          }
          if (pair.has('water') && pair.has('lightning')) {
            return { id: 'electro', name: '⚡ ELECTRO-STORM!!', color: '#fde047', hex: 0xfacc15, mult: 2.0, radius: 18, special: 'electro' };
          }
          if (pair.has('wind') && (pair.has('fire') || pair.has('water') || pair.has('lightning'))) {
            return { id: 'swirl', name: '🌪️ ELEMENTAL SWIRL!!', color: '#6ee7b7', hex: 0x10b981, mult: 2.1, radius: 17, special: 'swirl' };
          }
          if (pair.has('earth')) {
            return { id: 'crystallize', name: '🛡️ CRYSTALLIZE AEGIS!!', color: '#fcd34d', hex: 0xf59e0b, mult: 1.85, radius: 14, special: 'crystallize' };
          }
          return { id: 'fusion', name: '✨ RESONANT FUSION!!', color: '#f472b6', hex: 0xe879f9, mult: 1.95, radius: 15, special: 'fusion' };
        },

        pruneExpiredElementMarks(nowMs) {
          if (nowMs - (this._lastMarkPruneMs || 0) < 10000) return;
          this._lastMarkPruneMs = nowMs;
          Object.keys(this.elementMarks).forEach((k) => {
            const m = this.elementMarks[k];
            if (!m || (m.expiresAt < nowMs && (!m.reactionCdUntil || m.reactionCdUntil < nowMs))) {
              delete this.elementMarks[k];
            }
          });
        },

        registerCoopElementalHit(targetKind, targetId, tx, tz, attackerPeerId, elementId, baseDmg, targetRef) {
          if (!this.isHost || !this.isCoop || !this.runLaunched || this.matchEnded || !elementId || !attackerPeerId || !targetId) return;
          const now = performance.now();
          this.pruneExpiredElementMarks(now);
          const key = `${targetKind}:${targetId}`;
          const prev = this.elementMarks[key];

          if (!prev || prev.expiresAt < now) {
            this.elementMarks[key] = { element: elementId, byPeerId: attackerPeerId, expiresAt: now + 6500, reactionCdUntil: prev ? prev.reactionCdUntil : 0 };
            return;
          }

          // Refresh mark if same player or same element
          if (prev.byPeerId === attackerPeerId || prev.element === elementId) {
            prev.expiresAt = now + 6500;
            return;
          }

          // Cooldown guard so reactions feel punchy & never spam FPS
          if (prev.reactionCdUntil && prev.reactionCdUntil > now) return;

          // DIFFERENT TEAMMATE + DIFFERENT ELEMENT => TRIGGER CO-OP ELEMENTAL REACTION!!
          const recipe = this.resolveElementalReactionRecipe(prev.element, elementId);
          const p1Name = (this.players[prev.byPeerId] && this.players[prev.byPeerId].name) || 'Ally';
          const p2Name = (this.players[attackerPeerId] && this.players[attackerPeerId].name) || 'Ally';
          const st1 = this.ensurePeerStats(prev.byPeerId);
          const st2 = this.ensurePeerStats(attackerPeerId);
          if (st1) st1.reactions = (st1.reactions || 0) + 1;
          if (st2) st2.reactions = (st2.reactions || 0) + 1;

          // Consume mark & set brief 1.8s reaction cooldown on this target
          this.elementMarks[key] = { element: null, byPeerId: null, expiresAt: 0, reactionCdUntil: now + 1800 };

          // Apply Authoritative Host Reaction Damage & Effects (with exact single MVP credit!)
          const bonusDmg = Math.max(8, Math.round((Number(baseDmg) || 12) * recipe.mult));
          if (targetKind === 'boss' && typeof applyDamageToFinalBoss === 'function') {
            let finalBurst = bonusDmg;
            if (recipe.special === 'eclipse' && targetRef && targetRef.maxHp) {
              finalBurst = Math.max(bonusDmg, Math.round(targetRef.maxHp * 0.04));
            } else if (recipe.special === 'overload' && targetRef && targetRef.shield > 0) {
              targetRef.shield = Math.max(0, targetRef.shield - Math.round(targetRef.maxShield * 0.25));
            }
            const dealtReact = applyDamageToFinalBoss(targetId, finalBurst, {
              fromPlayer: true,
              isUltimate: true,
              _isReaction: true,
              _coopCreditPeerId: attackerPeerId,
              label: recipe.name.split(' ')[0],
              color: recipe.color,
              fxColor: recipe.hex
            });
            if (st2 && dealtReact > 0) st2.bossDmg = (st2.bossDmg || 0) + dealtReact;
          } else if (typeof enemiesList !== 'undefined' && typeof damageEnemy === 'function') {
            const isClientTrigger = attackerPeerId !== this.myId;
            for (let k = enemiesList.length - 1; k >= 0; k--) {
              const ae = enemiesList[k];
              if (!ae) continue;
              const dx = ae.x - tx;
              const dz = ae.z - tz;
              const d = Math.hypot(dx, dz);
              if (d <= recipe.radius) {
                if (recipe.special === 'vaporize' || recipe.special === 'electro') {
                  ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 2.0);
                } else if (recipe.special === 'swirl' && d > 1.5) {
                  ae.x -= (dx / d) * Math.min(4.0, d * 0.45);
                  ae.z -= (dz / d) * Math.min(4.0, d * 0.45);
                }
                const kPush = recipe.special === 'overload' ? 2.4 : 0.8;
                const aeNetId = ae.netId;
                const aeType = ae.type;
                const prevLen = enemiesList.length;
                damageEnemy(ae, k, bonusDmg, (dx / (d || 1)) * kPush, (dz / (d || 1)) * kPush, {
                  fromPlayer: true,
                  isDot: true,
                  _isReaction: true,
                  _coopCreditPeerId: isClientTrigger ? attackerPeerId : undefined
                });
                if (isClientTrigger && enemiesList.length < prevLen && aeNetId) {
                  if (st2) st2.kills = (st2.kills || 0) + 1;
                  const deadPayload = this.buildEnemyKillRewardPayload(ae, attackerPeerId);
                  this.broadcast(deadPayload);
                }
              }
            }
          }

          if (recipe.special === 'eclipse' && typeof spawnCoin === 'function') {
            for (let c = 0; c < 3; c++) {
              const a = (c / 3) * Math.PI * 2;
              spawnCoin(true, { x: tx + Math.cos(a) * 4.5, z: tz + Math.sin(a) * 4.5 });
            }
          }

          const fxMsg = {
            type: 'coop_reaction_fx',
            name: recipe.name,
            special: recipe.special,
            color: recipe.color,
            hex: recipe.hex,
            radius: recipe.radius,
            x: Number(tx.toFixed(2)),
            z: Number(tz.toFixed(2)),
            p1: p1Name,
            p2: p2Name
          };
          this.broadcast(fxMsg);
          this.applyCoopReactionFx(fxMsg);
        },

        applyCoopReactionFx(msg) {
          if (!msg) return;
          const rx = Number(msg.x) || 0;
          const rz = Number(msg.z) || 0;
          const ry = (typeof getTerrainHeight === 'function' ? getTerrainHeight(rx, rz) : 0) + 1.8;
          const hex = Number(msg.hex) || 0xfde047;
          const rad = Number(msg.radius) || 15;

          if (typeof createShockwaveRing === 'function') {
            createShockwaveRing(rx, ry - 1.2, rz, hex, rad);
            createShockwaveRing(rx, ry - 0.6, rz, 0xffffff, rad * 0.68);
          }
          if (typeof createParticleBurst === 'function') {
            createParticleBurst(rx, ry, rz, hex, 22, 1.85);
          }
          if (typeof spawnFloatingPopup === 'function' && typeof THREE !== 'undefined') {
            spawnFloatingPopup(new THREE.Vector3(rx, ry + 3.2, rz), msg.name || '⚡ CO-OP REACTION!', msg.color || '#fde047');
          }
          if (typeof sound !== 'undefined') {
            if (msg.special === 'electro' && typeof sound.playLightning === 'function') sound.playLightning();
            else if (msg.special === 'eclipse' && typeof sound.playRadiantJudgment === 'function') sound.playRadiantJudgment();
            else if (typeof sound.playAscension === 'function') sound.playAscension();
          }

          // Squad-wide Beneficial Synergy Buffs!
          if (!this.myDowned && typeof player !== 'undefined') {
            if (msg.special === 'crystallize') {
              player.terraShieldAmount = Math.min(140, (player.terraShieldAmount || 0) + 35);
              player.terraShieldTimer = Math.max(player.terraShieldTimer || 0, 7.0);
            } else if (msg.special === 'eclipse' && typeof healDragonHp === 'function' && typeof gameState !== 'undefined' && gameState.isDragon) {
              healDragonHp(45, { ignoreGrievous: true });
            } else if (msg.special === 'fusion' && typeof gameState !== 'undefined' && gameState.isDragon) {
              player.dragonBreathCd = Math.max(0, (player.dragonBreathCd || 0) - 2.0);
              player.dragonRoarCd = Math.max(0, (player.dragonRoarCd || 0) - 2.0);
              player.dragonElementCd = Math.max(0, (player.dragonElementCd || 0) - 2.0);
            }
          }

          if (typeof showToast === 'function') {
            showToast(`${msg.name} (${msg.p1} × ${msg.p2} Co-op Synergy!)`, 'success');
          }
        },

        // =========================================================================
        // SURPRISE CO-OP FEATURE B: 🎲 THE CURSED GAMBIT DIE (3D ARENA FATE EVENT!)
        // =========================================================================
        buildGambitDieMesh() {
          if (typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return null;
          const root = new THREE.Group();

          // Giant Hovering Obsidian-and-Gold Cursed Die Cube
          const dieGroup = new THREE.Group();
          dieGroup.position.y = 4.6;
          dieGroup.name = 'gambitCube';
          const cube = new THREE.Mesh(
            new THREE.BoxGeometry(2.9, 2.9, 2.9),
            new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: 0x581c87, emissiveIntensity: 0.65, roughness: 0.22, metalness: 0.72 })
          );
          cube.castShadow = true;
          dieGroup.add(cube);

          const wire = new THREE.Mesh(
            new THREE.BoxGeometry(3.05, 3.05, 3.05),
            new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true })
          );
          dieGroup.add(wire);

          // Glowing Golden Pips on all 6 faces
          const pipMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
          const pipGeo = new THREE.SphereGeometry(0.24, 8, 8);
          const faceDirs = [
            [0, 0, 1.48], [0, 0, -1.48], [1.48, 0, 0],
            [-1.48, 0, 0], [0, 1.48, 0], [0, -1.48, 0]
          ];
          faceDirs.forEach(([fx, fy, fz]) => {
            const p = new THREE.Mesh(pipGeo, pipMat);
            p.position.set(fx, fy, fz);
            dieGroup.add(p);
          });
          root.add(dieGroup);

          // Ground Trigger Ring & Towering Crimson-Violet Sky Beacon
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(5.6, 0.24, 8, 32),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.42;
          ring.name = 'gambitRing';
          root.add(ring);

          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 1.6, 40, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
          );
          beam.position.y = 20;
          root.add(beam);

          const lbl = this.createEmoteBubbleSprite('🎲', 'CURSED GAMBIT DIE', '#f472b6');
          lbl.position.set(0, 8.6, 0);
          root.add(lbl);

          scene.add(root);
          return root;
        },

        updateGambitDie(dt, timeSec) {
          const gd = this.gambitDie;
          const banner = document.getElementById('coop-gambit-banner');

          if (gd.bannerTimer > 0) {
            gd.bannerTimer = Math.max(0, gd.bannerTimer - dt);
            if (gd.bannerTimer <= 0 && banner) banner.classList.add('hidden');
          }

          if (!this.isCoop || !this.runLaunched || this.matchEnded || (typeof gameState !== 'undefined' && (!gameState.started || gameState.gameOver || gameState.victory))) {
            if (gd.mesh) gd.mesh.visible = false;
            if (banner) banner.classList.add('hidden');
            return;
          }

          if (this.isHost) {
            if (!gd.active) {
              gd.cooldown -= dt;
              if (gd.cooldown <= 0) {
                const ang = Math.random() * Math.PI * 2;
                const dist = 28 + Math.random() * Math.max(24, (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 160) * 0.45);
                gd.x = Math.round(Math.cos(ang) * dist);
                gd.z = Math.round(Math.sin(ang) * dist);
                gd.active = true;
                if (typeof sound !== 'undefined' && typeof sound.playStoryThunder === 'function') sound.playStoryThunder();
                if (typeof showToast === 'function') {
                  showToast('🎲✨ A CURSED GAMBIT DIE MATERIALIZED! Touch it to roll a wild Squad Fate (1–6)!', 'warn', true);
                }
                this.broadcastWorldSnapshot();
              }
            } else {
              // Check if ANY living player touches the 6.5m trigger circle!
              const living = this.getAllLivingPlayers();
              const roller = living.find((p) => Math.hypot(p.x - gd.x, p.z - gd.z) <= 6.5);
              if (roller) {
                const roll = 1 + Math.floor(Math.random() * 6);
                const rInfo = this.players[roller.peerId];
                const rName = rInfo ? rInfo.name : 'Squadmate';
                const rSt = this.ensurePeerStats(roller.peerId);
                if (rSt) rSt.gambitsRolled = (rSt.gambitsRolled || 0) + 1;

                // Pre-compute Position Swap map if roll === 3!
                let swapTargets = null;
                if (roll === 3 && living.length >= 2) {
                  swapTargets = {};
                  for (let idx = 0; idx < living.length; idx++) {
                    const nextP = living[(idx + 1) % living.length];
                    swapTargets[living[idx].peerId] = { x: Number(nextP.x.toFixed(2)), z: Number(nextP.z.toFixed(2)) };
                  }
                }

                // Host-authoritative world spawns for specific rolls (clamped safely inside arena!)
                const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(gd.x, gd.z) : 0;
                const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 160) - 6;
                const clampB = (v) => Math.max(-bound, Math.min(bound, v));
                if (roll === 4 && typeof spawnCoin === 'function') {
                  for (let b = 0; b < 6; b++) {
                    const a = (b / 6) * Math.PI * 2;
                    spawnCoin(true, { x: clampB(gd.x + Math.cos(a) * (4 + Math.random() * 7)), z: clampB(gd.z + Math.sin(a) * (4 + Math.random() * 7)) });
                  }
                  for (let c = 0; c < 16; c++) {
                    const a = (c / 16) * Math.PI * 2;
                    spawnCoin(false, { x: gd.x, y: gy + 2.6, z: gd.z }, { vx: Math.cos(a) * 9, vy: 12, vz: Math.sin(a) * 9 });
                  }
                } else if (roll === 5) {
                  if (typeof getActiveFinalBossTargets === 'function' && typeof applyDamageToFinalBoss === 'function') {
                    for (const fb of getActiveFinalBossTargets()) {
                      applyDamageToFinalBoss(fb.key, Math.round(fb.ref.maxHp * 0.045), { fromPlayer: true, isUltimate: true, _isReaction: true, _coopCreditPeerId: roller.peerId, label: '🎲 WRATH', color: '#fde047', fxColor: 0x38bdf8 });
                    }
                  }
                  if (typeof enemiesList !== 'undefined' && typeof damageEnemy === 'function') {
                    for (let k = enemiesList.length - 1; k >= 0; k--) {
                      const ae = enemiesList[k];
                      if (ae && Math.hypot(ae.x - gd.x, ae.z - gd.z) <= 26) {
                        ae.stunnedTimer = Math.max(ae.stunnedTimer || 0, 2.5);
                        damageEnemy(ae, k, Math.max(12, Math.round(ae.maxHp * 0.35)), 0, 0, { fromPlayer: true, isDot: true, _isReaction: true });
                      }
                    }
                  }
                } else if (roll === 1 && typeof spawnEnemy === 'function') {
                  const lv = typeof rollEnemySpawnLevel === 'function' ? rollEnemySpawnLevel(true) : 5;
                  const s1 = spawnEnemy('salamander', { x: clampB(gd.x + 8), z: clampB(gd.z + 4) }, lv, true, false, false);
                  const s2 = spawnEnemy('crimson', { x: clampB(gd.x - 8), z: clampB(gd.z - 4) }, lv, true, false, false);
                  if (s1) this.broadcast({ type: 'coop_enemy_spawn', enemy: this.packEnemyForSpawn(s1) });
                  if (s2) this.broadcast({ type: 'coop_enemy_spawn', enemy: this.packEnemyForSpawn(s2) });
                }

                const resultMsg = {
                  type: 'coop_gambit_result',
                  roll,
                  rollerName: rName,
                  x: gd.x,
                  z: gd.z,
                  swapTargets
                };
                gd.active = false;
                gd.cooldown = 62.0; // Respawns ~62s later!
                this.broadcast(resultMsg);
                this.applyGambitDieOutcome(resultMsg);
                this.broadcastWorldSnapshot();
              }
            }
          }

          // Animate 3D Cursed Gambit Die on Host & Clients
          if (gd.active) {
            if (!gd.mesh) gd.mesh = this.buildGambitDieMesh();
            if (gd.mesh) {
              gd.mesh.visible = true;
              const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(gd.x, gd.z) : 0;
              gd.mesh.position.set(gd.x, gy, gd.z);
              const cube = gd.mesh.getObjectByName('gambitCube');
              if (cube) {
                cube.position.y = 4.6 + Math.sin(timeSec * 3.8) * 0.7;
                cube.rotation.x = timeSec * 1.9;
                cube.rotation.y = timeSec * 2.5;
              }
              const ring = gd.mesh.getObjectByName('gambitRing');
              if (ring) {
                const s = 0.94 + Math.sin(timeSec * 6.5) * 0.08;
                ring.scale.set(s, s, 1);
              }
            }
          } else if (gd.mesh) {
            gd.mesh.visible = false;
          }
        },

        applyGambitDieOutcome(msg) {
          if (!msg) return;
          const roll = Number(msg.roll) || 6;
          const rName = msg.rollerName || 'A teammate';
          const rx = Number(msg.x) || 0;
          const rz = Number(msg.z) || 0;
          const ry = (typeof getTerrainHeight === 'function' ? getTerrainHeight(rx, rz) : 0) + 2.5;

          const outcomes = {
            6: { title: '🎲 ROLL 6 — ROYAL JACKPOT!!', desc: '+40 🪙, +8 💎 & 12s Double Coins/XP for the ENTIRE Squad!', hex: 0xfde047, tone: 'success' },
            5: { title: '🎲 ROLL 5 — TITAN’S WRATH!!', desc: '14s Electric Overcharge (2× DMG) for ALL + Lightning blasts Bosses!', hex: 0x38bdf8, tone: 'success' },
            4: { title: '🎲 ROLL 4 — GOLDEN RAIN!!', desc: 'Coin Shower erupted + +55 Dragon HP healed for every teammate!', hex: 0x34d399, tone: 'success' },
            3: { title: '🎲 ROLL 3 — SWAPPING SHADOWS!!', desc: 'CHAOS! All living squadmates SWAPPED POSITIONS + +18 🪙 & 6s Turbo!', hex: 0xc084fc, tone: 'info' },
            2: { title: '🎲 ROLL 2 — WITCH’S TAX!!', desc: 'Witch stole -12 🪙... but clumsily dropped +12 Blue Gems 💎 for everyone!', hex: 0xf472b6, tone: 'warn' },
            1: { title: '🎲 ROLL 1 — CURSED SNAKE EYES!!', desc: '2 Elite Special Invaders ambushed the squad! (+5 💎 & 15s 2× Luck to fight back!)', hex: 0xf43f5e, tone: 'warn' }
          };
          const meta = outcomes[roll] || outcomes[6];

          if (typeof createShockwaveRing === 'function') createShockwaveRing(rx, ry - 2.0, rz, meta.hex, 22);
          if (typeof createParticleBurst === 'function') createParticleBurst(rx, ry, rz, meta.hex, 30, 2.2);

          if (typeof sound !== 'undefined') {
            if (roll === 1 && typeof sound.playJokerLaugh === 'function') sound.playJokerLaugh();
            else if (roll >= 4 && typeof sound.playAscension === 'function') sound.playAscension();
            else if (typeof sound.playPowerup === 'function') sound.playPowerup();
          }

          // Apply Local Squadmate Effects!
          if (!this.myDowned && typeof player !== 'undefined') {
            if (roll === 6) {
              if (typeof modifyCoins === 'function') modifyCoins(40);
              if (typeof modifyGems === 'function') modifyGems(8);
              player.luckyTimer = Math.max(player.luckyTimer || 0, 12.0);
            } else if (roll === 5) {
              player.lightningTimer = Math.max(player.lightningTimer || 0, 14.0);
            } else if (roll === 4) {
              if (typeof healDragonHp === 'function' && typeof gameState !== 'undefined' && gameState.isDragon) {
                healDragonHp(55, { ignoreGrievous: true });
              } else if (typeof modifyCoins === 'function') {
                modifyCoins(20);
              }
            } else if (roll === 3) {
              if (msg.swapTargets && msg.swapTargets[this.myId]) {
                const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 160) - 5;
                player.x = Math.max(-bound, Math.min(bound, msg.swapTargets[this.myId].x));
                player.z = Math.max(-bound, Math.min(bound, msg.swapTargets[this.myId].z));
                player.vx = 0;
                player.vz = 0;
                player.y = typeof getTerrainHeight === 'function' ? getTerrainHeight(player.x, player.z) : 0;
                if (typeof createShockwaveRing === 'function') createShockwaveRing(player.x, player.y + 0.6, player.z, 0xc084fc, 10);
              }
              if (typeof modifyCoins === 'function') modifyCoins(18);
              player.turboTimer = Math.max(player.turboTimer || 0, 6.0);
            } else if (roll === 2) {
              if (typeof modifyCoins === 'function') modifyCoins(-12);
              if (typeof modifyGems === 'function') modifyGems(12);
            } else if (roll === 1) {
              if (typeof modifyGems === 'function') modifyGems(5);
              player.luckyTimer = Math.max(player.luckyTimer || 0, 15.0);
            }
          }

          // Show Sleek Top-Center Gambit Fate Banner for 6 seconds!
          const banner = document.getElementById('coop-gambit-banner');
          const bTitle = document.getElementById('coop-gambit-title');
          const bDesc = document.getElementById('coop-gambit-desc');
          if (banner && bTitle && bDesc) {
            bTitle.textContent = `${meta.title} (Rolled by ${rName})`;
            bDesc.textContent = meta.desc;
            banner.classList.remove('hidden');
            this.gambitDie.bannerTimer = 6.2;
          }
          if (typeof showToast === 'function') {
            showToast(`${meta.title} — ${meta.desc}`, meta.tone, true);
          }
        },

        syncTeammateDragonForm(av, dragonKey = 'default') {
          if (!av || !av.group || typeof createFierceDragonModel !== 'function') return;
          const key = (typeof DRAGON_ELEMENT_THEMES !== 'undefined' && DRAGON_ELEMENT_THEMES[dragonKey]) ? dragonKey : 'default';
          if (!av.dragonModels) av.dragonModels = {};
          if (av.activeDragonKey === key && av.dragonMesh) {
            av.dragonMesh.visible = Boolean(av.isDragon);
            return;
          }
          Object.values(av.dragonModels).forEach((entry) => {
            if (entry && entry.group) entry.group.visible = false;
          });
          if (!av.dragonModels[key]) {
            const built = createFierceDragonModel(key);
            built.group.visible = false;
            av.group.add(built.group);
            av.dragonModels[key] = built;
          }
          const active = av.dragonModels[key];
          av.activeDragonKey = key;
          av.dragonMesh = active.group;
          av.dragonWings = active.wings || [];
          av.dragonJaw = active.jaw || null;
          av.dragonTailSegments = active.tailSegments || [];
          av.dragonElementRig = active.elementRig || null;
          av.dragonMesh.visible = Boolean(av.isDragon);
          if (av._lastCosObj && window.RubyMetaSystem && typeof window.RubyMetaSystem.syncRemoteTeammateCosmetics === 'function') {
            window.RubyMetaSystem.syncRemoteTeammateCosmetics(av, av._lastCosObj, true);
          }
        },

        buildTeammateAvatar(pInfo) {
          if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return null;
          const col = SQUAD_COLORS[pInfo.colorIdx || 0] || SQUAD_COLORS[1];
          const root = new THREE.Group();

          // AUTHENTIC 6-SEGMENT CUTE PINK WORM (100% identical to local player's Worm!)
          let wormG, wormSegments, sproutGroup;
          if (typeof createCuteWormModel === 'function') {
            const builtWorm = createCuteWormModel();
            wormG = builtWorm.group;
            wormSegments = builtWorm.segments;
            sproutGroup = builtWorm.sproutGroup;
          } else {
            wormG = new THREE.Group();
            wormSegments = [];
            sproutGroup = null;
          }
          // Subtle Squad-Color Ground Ring beneath the Worm so P1-P4 stay easy to spot!
          const squadRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.48, 0.075, 6, 24),
            new THREE.MeshBasicMaterial({ color: col.hex, transparent: true, opacity: 0.72 })
          );
          squadRing.rotation.x = Math.PI / 2;
          squadRing.position.set(0, 0.14, -1.6);
          wormG.add(squadRing);
          root.add(wormG);

          // Towering Glowing Green Revive Circle & Sky Beacon (visible from across the giant map when Downed!)
          const reviveRing = new THREE.Group();
          const revTorus = new THREE.Mesh(
            new THREE.TorusGeometry(6.8, 0.24, 8, 36),
            new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 })
          );
          revTorus.rotation.x = Math.PI / 2;
          revTorus.position.y = 0.42;
          reviveRing.add(revTorus);

          const revFloor = new THREE.Mesh(
            new THREE.CircleGeometry(6.6, 32),
            new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
          );
          revFloor.rotation.x = -Math.PI / 2;
          revFloor.position.y = 0.30;
          reviveRing.add(revFloor);

          const revBeam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 1.35, 34, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
          );
          revBeam.position.y = 17.0;
          reviveRing.add(revBeam);

          reviveRing.visible = false;
          root.add(reviveRing);

          const slotTag = this.getPlayerSlotTag(pInfo.id);
          const labelSprite = this.createPlayerBadgeSprite(slotTag, pInfo.name, col.hex, Boolean(pInfo.downed));
          labelSprite.position.set(0, 4.1, 0);
          root.add(labelSprite);

          scene.add(root);
          const av = {
            id: pInfo.id,
            name: pInfo.name,
            colorHex: col.hex,
            group: root,
            wormMesh: wormG,
            wormSegments,
            sproutGroup,
            dragonModels: {},
            activeDragonKey: null,
            dragonMesh: null,
            dragonWings: [],
            dragonJaw: null,
            dragonTailSegments: [],
            dragonElementRig: null,
            reviveRing,
            labelSprite,
            x: 0, y: 0, z: 0, yaw: 0,
            targetX: 0, targetY: 0, targetZ: 0, targetYaw: 0,
            moveDist: 0,
            isDragon: false,
            hopTimer: 0,
            hitFlash: 0
          };
          // Build the authentic Fierce 3D Dragon (lazy-swaps to Fire/Water/Wind/Earth/Lightning/Darkness/Light/Galaxy when equipped!)
          this.syncTeammateDragonForm(av, 'default');
          return av;
        },

        ensureRemoteAvatarsExist() {
          if (!this.isCoop || typeof scene === 'undefined' || !scene) return;
          this.playerOrder.forEach((pid) => {
            if (!pid || pid === this.myId) return;
            const pInfo = this.players[pid];
            if (!pInfo) return;
            if (!this.remoteAvatars[pid]) {
              const av = this.buildTeammateAvatar(pInfo);
              if (av) this.remoteAvatars[pid] = av;
            }
          });
        },

        clearAllRemoteAvatars() {
          Object.values(this.remoteAvatars).forEach((av) => {
            if (av && av.group && typeof removeAndDispose === 'function') {
              removeAndDispose(av.group);
            }
          });
          this.remoteAvatars = {};
          this.remoteProjectiles.forEach((rp) => {
            if (rp && rp.mesh && typeof removeAndDispose === 'function') {
              removeAndDispose(rp.mesh);
            }
          });
          this.remoteProjectiles = [];
          if (this.localBadgeSprite && typeof removeAndDispose === 'function') {
            removeAndDispose(this.localBadgeSprite);
          }
          this.localBadgeSprite = null;
          this.worldPings.forEach((wp) => {
            if (wp && wp.mesh && typeof removeAndDispose === 'function') removeAndDispose(wp.mesh);
          });
          this.worldPings = [];
          Object.values(this.activeEmotes).forEach((em) => {
            if (em && em.sprite && typeof removeAndDispose === 'function') removeAndDispose(em.sprite);
          });
          this.activeEmotes = {};
          if (this.centerChest && this.centerChest.mesh && typeof removeAndDispose === 'function') {
            removeAndDispose(this.centerChest.mesh);
            this.centerChest.mesh = null;
          }
          this.centerChest.active = false;
          if (this.gambitDie && this.gambitDie.mesh && typeof removeAndDispose === 'function') {
            removeAndDispose(this.gambitDie.mesh);
            this.gambitDie.mesh = null;
          }
          this.gambitDie.active = false;
          this.elementMarks = {};
        },

        applyRemotePlayerState(fromId, st) {
          if (!fromId || fromId === this.myId || !st) return;
          this.ensureRemoteAvatarsExist();
          const av = this.remoteAvatars[fromId];
          if (!av) return;
          av.targetX = Number(st.x) || 0;
          av.targetY = Number(st.y) || 0;
          av.targetZ = Number(st.z) || 0;
          av.targetYaw = Number(st.yaw) || 0;
          if (!av.initializedPos) {
            av.x = av.targetX;
            av.y = av.targetY;
            av.z = av.targetZ;
            av.yaw = av.targetYaw;
            av.initializedPos = true;
          }
          const becameDragon = Boolean(st.isDragon) && !av.isDragon;
          av.isDragon = Boolean(st.isDragon);
          av.orbTier = Number(st.orbTier) || 0;
          const dKey = st.dragonKey || 'default';
          if (av.isDragon || av.activeDragonKey !== dKey) {
            this.syncTeammateDragonForm(av, dKey);
          }
          if (av.wormMesh) av.wormMesh.visible = !av.isDragon;
          if (av.dragonMesh) av.dragonMesh.visible = av.isDragon;
          if (st.cos && window.RubyMetaSystem && typeof window.RubyMetaSystem.syncRemoteTeammateCosmetics === 'function') {
            av._lastCosObj = st.cos;
            window.RubyMetaSystem.syncRemoteTeammateCosmetics(av, st.cos);
          }
          if (av.labelSprite) av.labelSprite.position.y = av.isDragon ? 7.6 : 4.2;
          if (becameDragon && typeof createShockwaveRing === 'function') {
            createShockwaveRing(av.x, av.y + 0.6, av.z, 0xfde047, 14);
            if (typeof showToast === 'function') {
              showToast(`🐉 ${av.name} awakened as a Dragon!`, 'success');
            }
          }
        },

        applyRemotePlayerAction(fromId, act) {
          if (!fromId || fromId === this.myId || !act || typeof scene === 'undefined' || !scene) return;
          this.ensureRemoteAvatarsExist();
          const av = this.remoteAvatars[fromId];
          if (act.kind === 'hop' && av) {
            av.hopTimer = 0.42;
            if (typeof createParticleBurst === 'function') {
              createParticleBurst(av.x, av.y + 0.5, av.z, 0x86efac, 6, 0.75);
            }
          } else if (act.kind === 'shot' && typeof THREE !== 'undefined') {
            if (this.remoteProjectiles.length >= 45) {
              const oldest = this.remoteProjectiles.shift();
              if (oldest && oldest.mesh && typeof removeAndDispose === 'function') removeAndDispose(oldest.mesh);
            }
            const isFire = Boolean(act.isFire);
            const mesh = new THREE.Mesh(
              new THREE.SphereGeometry(isFire ? 0.85 : 0.35, 8, 8),
              new THREE.MeshBasicMaterial({ color: isFire ? 0xf97316 : 0x38bdf8 })
            );
            const ox = Number(act.x) || 0;
            const oy = Number(act.y) || 1;
            const oz = Number(act.z) || 0;
            mesh.position.set(ox, oy, oz);
            scene.add(mesh);
            this.remoteProjectiles.push({
              mesh,
              isFire,
              x: ox, y: oy, z: oz,
              vx: Number(act.vx) || 0,
              vy: 0,
              vz: Number(act.vz) || 0,
              life: 1.35
            });
          } else if (act.kind === 'ult' && typeof createShockwaveRing === 'function') {
            const ax = Number(act.x) || (av ? av.x : 0);
            const ay = Number(act.y) || (av ? av.y + 1.0 : 1);
            const az = Number(act.z) || (av ? av.z : 0);
            createShockwaveRing(ax, ay, az, act.colorHex || 0xfde047, act.radius || 18);
          }
        },

        sendLocalAction(action) {
          if (!this.isCoop || !this.runLaunched) return;
          if (this.isHost) {
            this.broadcast({ type: 'coop_p_action', fromId: this.myId, action });
          } else {
            this.sendToHost({ type: 'coop_p_action', action });
          }
        },

        updateTeammates3D(dt, timeSec) {
          if (!this.isCoop || !this.runLaunched || this.matchEnded || (typeof gameState !== 'undefined' && (!gameState.started || gameState.gameOver || gameState.victory))) return;
          this.ensureRemoteAvatarsExist();

          // Broadcast local player transform ~20Hz
          const nowMs = performance.now();
          if (nowMs - this._lastLocalBroadcastMs >= 50 && typeof player !== 'undefined') {
            this._lastLocalBroadcastMs = nowMs;
            const myEqOrb = typeof getActiveElementalOrb === 'function' ? getActiveElementalOrb() : null;
            const myOrbTier = myEqOrb ? (myEqOrb.isCosmic ? 3 : (myEqOrb.dragonOnly ? 2 : 1)) : 0;
            const myDragonKey = (myEqOrb && myEqOrb.element) ? myEqOrb.element : 'default';
            const myCosEq = (window.RubyMetaSystem && window.RubyMetaSystem.data && window.RubyMetaSystem.data.equipped)
              ? {
                  hat: window.RubyMetaSystem.data.equipped.hat || null,
                  glasses: window.RubyMetaSystem.data.equipped.glasses || null,
                  aura: window.RubyMetaSystem.data.equipped.aura || null,
                  trail: window.RubyMetaSystem.data.equipped.trail || null
                }
              : null;
            const statePayload = {
              x: Number(player.x.toFixed(2)),
              y: Number(player.y.toFixed(2)),
              z: Number(player.z.toFixed(2)),
              yaw: Number(player.yaw.toFixed(3)),
              isDragon: Boolean(typeof gameState !== 'undefined' && gameState.isDragon),
              downed: Boolean(this.myDowned),
              orbTier: myOrbTier,
              dragonKey: myDragonKey,
              cos: myCosEq,
              hidden: Boolean(document.hidden),
              inactiveSec: Number(((nowMs - (this._lastLocalInputMs || nowMs)) / 1000).toFixed(1))
            };
            if (this.isHost) {
              this.broadcast({ type: 'coop_p_state', fromId: this.myId, state: statePayload });
            } else {
              this.sendToHost({ type: 'coop_p_state', state: statePayload });
            }
          }

          // Smoothly interpolate & animate remote teammates
          Object.entries(this.remoteAvatars).forEach(([pid, av]) => {
            if (!this.players[pid]) {
              if (av.group && typeof removeAndDispose === 'function') removeAndDispose(av.group);
              delete this.remoteAvatars[pid];
              return;
            }
            const lerpK = Math.min(1, dt * 14);
            const prevAvX = av.x;
            const prevAvZ = av.z;
            av.x = THREE.MathUtils.lerp(av.x, av.targetX, lerpK);
            av.y = THREE.MathUtils.lerp(av.y, av.targetY, lerpK);
            av.z = THREE.MathUtils.lerp(av.z, av.targetZ, lerpK);
            const stepMove = Math.hypot(av.x - prevAvX, av.z - prevAvZ);
            av.moveDist = (av.moveDist || 0) + stepMove;

            let diff = av.targetYaw - av.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            av.yaw += diff * lerpK;

            if (av.hopTimer > 0) av.hopTimer = Math.max(0, av.hopTimer - dt);
            const hopY = av.hopTimer > 0 ? Math.sin((av.hopTimer / 0.42) * Math.PI) * 2.5 : 0;
            const hoverY = av.isDragon ? (1.65 + Math.sin(timeSec * 4.5) * 0.45) : 0;

            av.group.position.set(av.x, av.y + hopY + hoverY, av.z);
            av.group.rotation.y = av.yaw;
            if (av.hitFlash > 0) {
              av.hitFlash = Math.max(0, av.hitFlash - dt);
              av.group.scale.setScalar(1.13);
            } else {
              av.group.scale.setScalar(1.0);
            }
            if (av.labelSprite && this.players[pid]) {
              const tag = this.getPlayerSlotTag(pid);
              this.updatePlayerBadgeSprite(av.labelSprite, tag, this.players[pid].name, av.colorHex, Boolean(this.players[pid].downed));
              av.labelSprite.position.y = av.isDragon ? 7.6 : 4.2;
            }

            if (!av.isDragon) {
              // Authentic Worm segment wiggle & bobbing leaf sprout!
              const movingNow = stepMove > 0.02;
              if (av.wormSegments && av.wormSegments.length > 0) {
                for (let si = 0; si < av.wormSegments.length; si++) {
                  const seg = av.wormSegments[si];
                  const wiggle = movingNow ? Math.sin(av.moveDist * 1.45 - si * 0.85) * 0.28 : Math.sin(timeSec * 3 - si * 0.6) * 0.05;
                  const bob = movingNow ? Math.abs(Math.sin(av.moveDist * 1.45 - si * 0.7)) * 0.18 : 0;
                  seg.position.x = wiggle * (si === 0 ? 0.35 : 1);
                  seg.position.y = (0.85 - si * 0.075) + bob;
                }
              }
              if (av.sproutGroup) {
                av.sproutGroup.rotation.z = Math.sin(timeSec * 6 + av.moveDist) * 0.22;
              }
            } else {
              // Authentic Fierce Dragon dual-jointed bat wings, roaring jaw, sinuous tail & elemental rig!
              const wingSpeed = 10.2;
              const wingAmp = 0.56;
              if (av.dragonWings && av.dragonWings.length > 0) {
                const flap = Math.sin(timeSec * wingSpeed);
                av.dragonWings.forEach((w) => {
                  w.pivot.rotation.z = w.side * (0.20 + flap * wingAmp);
                  if (w.outerPivot) {
                    w.outerPivot.rotation.z = w.side * (-0.18 + Math.sin(timeSec * wingSpeed - 0.85) * (wingAmp * 0.55));
                  }
                });
              }
              if (av.dragonJaw) {
                av.dragonJaw.rotation.x = 0.16 + Math.sin(timeSec * 3.8) * 0.05;
              }
              if (av.dragonTailSegments && av.dragonTailSegments.length > 0) {
                for (let ti = 0; ti < av.dragonTailSegments.length; ti++) {
                  const seg = av.dragonTailSegments[ti];
                  seg.position.x = Math.sin(timeSec * 5.2 - ti * 0.65) * (0.14 + ti * 0.08);
                  seg.rotation.y = Math.cos(timeSec * 5.2 - ti * 0.65) * 0.18;
                }
              }
              if (av.dragonElementRig) {
                const animA = av.dragonElementRig.getObjectByName('elAnimA');
                const animB = av.dragonElementRig.getObjectByName('elAnimB');
                const animC = av.dragonElementRig.getObjectByName('elAnimC');
                const dk = av.activeDragonKey;
                if (dk === 'fire') { if (animA) animA.scale.y = 0.92 + Math.sin(timeSec * 14) * 0.18; if (animB) animB.rotation.y = timeSec * 2.8; }
                else if (dk === 'water') { if (animA) animA.rotation.y = -timeSec * 2.4; if (animB) animB.rotation.z = timeSec * 2.2; }
                else if (dk === 'wind') { if (animA) animA.rotation.z = timeSec * 5.8; if (animB) animB.rotation.z = -timeSec * 4.4; }
                else if (dk === 'earth') { if (animA) animA.rotation.y = timeSec * 1.45; }
                else if (dk === 'lightning') { if (animA) animA.rotation.z = timeSec * 7.5; if (animB) animB.rotation.z = -timeSec * 6.5; }
                else if (dk === 'darkness') { if (animA) { animA.rotation.z = timeSec * 3.8; animA.rotation.y = Math.sin(timeSec * 2.4) * 0.35; } if (animB) animB.rotation.y = -timeSec * 3.2; }
                else if (dk === 'light') { if (animA) animA.rotation.z = timeSec * 2.2; if (animB) animB.rotation.y = timeSec * 2.6; if (animC) animC.rotation.y = Math.sin(timeSec * 6.8) * 0.16; }
                else if (dk === 'galaxy') { if (animA) { animA.rotation.z = timeSec * 3.2; animA.rotation.y = Math.sin(timeSec * 1.8) * 0.25; } if (animB) { animB.rotation.y = -timeSec * 2.4; animB.rotation.z = Math.sin(timeSec * 2.1) * 0.18; } if (animC) animC.rotation.y = Math.sin(timeSec * 7.2) * 0.20; }
              }
            }
            if (window.RubyMetaSystem && typeof window.RubyMetaSystem.updateRemoteTeammateCosmetics === 'function') {
              window.RubyMetaSystem.updateRemoteTeammateCosmetics(av, dt, timeSec);
            }
          });

          // Update Local Player's own P1-P4 overhead badge!
          this.ensureLocalBadgeExists();
          if (this.localBadgeSprite && typeof player !== 'undefined') {
            const localH = (typeof gameState !== 'undefined' && gameState.isDragon) ? 6.8 : 4.2;
            this.localBadgeSprite.position.set(player.x, player.y + localH, player.z);
          }

          // Tick floating 3D Emote Bubbles above players' heads!
          Object.entries(this.activeEmotes).forEach(([pid, em]) => {
            em.life -= dt;
            if (em.life <= 0) {
              if (em.sprite && typeof removeAndDispose === 'function') removeAndDispose(em.sprite);
              delete this.activeEmotes[pid];
              return;
            }
            const bob = Math.sin(timeSec * 7.5) * 0.35;
            if (pid === this.myId && typeof player !== 'undefined') {
              const yH = (typeof gameState !== 'undefined' && gameState.isDragon) ? 8.8 : 6.1;
              em.sprite.position.set(player.x, player.y + yH + bob, player.z);
            } else if (this.remoteAvatars[pid]) {
              const av = this.remoteAvatars[pid];
              const yH = av.isDragon ? 8.4 : 6.0;
              em.sprite.position.set(av.x, av.y + yH + bob, av.z);
            }
            if (em.sprite.material) {
              em.sprite.material.opacity = em.life < 0.6 ? Math.max(0, em.life / 0.6) : 1.0;
            }
          });

          // Tick 3D World Ping Beacons!
          for (let i = this.worldPings.length - 1; i >= 0; i--) {
            const wp = this.worldPings[i];
            wp.life -= dt;
            const ring = wp.mesh.getObjectByName('pingRing');
            if (ring) {
              const pulse = 0.85 + Math.sin(timeSec * 8) * 0.25;
              ring.scale.set(pulse, pulse, 1);
            }
            if (wp.life <= 0) {
              if (typeof removeAndDispose === 'function') removeAndDispose(wp.mesh);
              this.worldPings.splice(i, 1);
            }
          }

          // Tick Giant Center Map Vault Chest (10s Shared Capture Circle!) & Cursed Gambit Die!
          this.updateCenterChest(dt, timeSec);
          this.updateGambitDie(dt, timeSec);

          // Tick remote visual projectiles (follow terrain & stop cleanly on enemies/bosses!)
          for (let i = this.remoteProjectiles.length - 1; i >= 0; i--) {
            const rp = this.remoteProjectiles[i];
            rp.life -= dt;
            rp.x += rp.vx * dt;
            rp.z += rp.vz * dt;
            rp.y = (typeof getTerrainHeight === 'function' ? getTerrainHeight(rp.x, rp.z) : 0) + (rp.isFire ? 3.4 : 1.05);
            rp.mesh.position.set(rp.x, rp.y, rp.z);

            let hit = false;
            if (typeof enemiesList !== 'undefined') {
              for (let j = 0; j < enemiesList.length; j++) {
                const en = enemiesList[j];
                if (Math.hypot(rp.x - en.x, rp.z - en.z) < (rp.isFire ? 2.2 : 1.1) + 1.2 * (en.baseScale || 1.3)) {
                  hit = true;
                  if (typeof createParticleBurst === 'function') createParticleBurst(rp.x, rp.y, rp.z, rp.isFire ? 0xf97316 : 0x38bdf8, 6, 0.9);
                  break;
                }
              }
            }
            if (!hit && typeof getActiveFinalBossTargets === 'function') {
              for (const fb of getActiveFinalBossTargets()) {
                if (Math.hypot(rp.x - fb.x, rp.z - fb.z) < fb.hitR + 0.8) {
                  hit = true;
                  if (typeof createParticleBurst === 'function') createParticleBurst(rp.x, rp.y, rp.z, rp.isFire ? 0xf97316 : 0x38bdf8, 8, 1.1);
                  break;
                }
              }
            }
            if (hit || rp.life <= 0) {
              if (typeof removeAndDispose === 'function') removeAndDispose(rp.mesh);
              this.remoteProjectiles.splice(i, 1);
            }
          }

          // Host broadcasts steady ~12.5Hz world snapshot (enemies + 3 Final Bosses)
          if (this.isHost && nowMs - this._lastWorldSyncMs >= 80) {
            this._lastWorldSyncMs = nowMs;
            this.broadcastWorldSnapshot();
          }

          this.tickDownedAndRevive(dt, timeSec);
          if (nowMs - this._lastSquadHudMs >= 250) {
            this._lastSquadHudMs = nowMs;
            this.renderSquadHud();
          }
        },

        getAllLivingPlayers() {
          const list = [];
          if (typeof player !== 'undefined' && !this.myDowned) {
            list.push({ x: player.x, y: player.y, z: player.z, yaw: player.yaw || 0, peerId: this.myId });
          }
          Object.entries(this.remoteAvatars).forEach(([pid, av]) => {
            const pInfo = this.players[pid];
            if (pInfo && !pInfo.downed && av && av.initializedPos) {
              list.push({ x: av.x, y: av.y, z: av.z, yaw: av.yaw || 0, peerId: pid });
            }
          });
          if (list.length === 0 && typeof player !== 'undefined') list.push(player);
          return list;
        },

        renderSquadHud() {
          const box = document.getElementById('coop-squad-hud');
          const listEl = document.getElementById('coop-squad-hud-list');
          const roomTag = document.getElementById('coop-squad-room-tag');
          if (!box || !listEl) return;
          if (!this.isCoop || !this.runLaunched || (typeof gameState !== 'undefined' && !gameState.started)) {
            box.classList.add('hidden');
            return;
          }
          box.classList.remove('hidden');
          if (roomTag) roomTag.textContent = this.roomCode || 'CO-OP';
          listEl.innerHTML = this.playerOrder.map((pid) => {
            const p = this.players[pid];
            if (!p) return '';
            const col = SQUAD_COLORS[p.colorIdx] || SQUAD_COLORS[0];
            const isMe = pid === this.myId;
            const isDragon = isMe ? Boolean(typeof gameState !== 'undefined' && gameState.isDragon) : Boolean(this.remoteAvatars[pid] && this.remoteAvatars[pid].isDragon);
            const isDowned = isMe ? Boolean(this.myDowned) : Boolean(p.downed);
            const formIcon = isDragon ? '🐉' : '🪱';
            const statusHtml = isDowned
              ? '<span class="text-rose-300 animate-pulse">💀 DOWN</span>'
              : '<span class="text-emerald-300">✅ OK</span>';
            return `
              <div class="flex items-center justify-between gap-1.5 rounded-lg bg-slate-900/75 px-2 py-1 border ${isDowned ? 'border-rose-400/80' : 'border-white/10'}">
                <span class="flex items-center gap-1.5 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${col.hex}"></span>
                  <span class="px-1 rounded text-[9px] font-black text-slate-950 shrink-0" style="background:${col.hex}">${this.getPlayerSlotTag(pid)}</span>
                  <span class="truncate text-white">${formIcon} ${escapeHtml(p.name)}${isMe ? ' (You)' : ''}</span>
                </span>
                <span class="shrink-0 text-[10px]">${statusHtml}</span>
              </div>
            `;
          }).join('');
        },

        getNearestLivingPlayer(wx, wz) {
          let best = null;
          let bestD = Infinity;
          if (typeof player !== 'undefined' && !this.myDowned) {
            const d0 = Math.hypot(player.x - wx, player.z - wz);
            best = {
              x: player.x,
              y: player.y,
              z: player.z,
              yaw: player.yaw || 0,
              isDragon: Boolean(typeof gameState !== 'undefined' && gameState.isDragon),
              isLocal: true,
              peerId: this.myId
            };
            bestD = d0;
          }
          Object.entries(this.remoteAvatars).forEach(([pid, av]) => {
            const pInfo = this.players[pid];
            if (!pInfo || pInfo.downed || !av || !av.initializedPos) return;
            const d = Math.hypot(av.x - wx, av.z - wz);
            if (d < bestD) {
              bestD = d;
              best = {
                x: av.x,
                y: av.y,
                z: av.z,
                yaw: av.yaw || 0,
                isDragon: Boolean(av.isDragon),
                isLocal: false,
                peerId: pid
              };
            }
          });
          if (best) return best;
          return (typeof player !== 'undefined') ? player : { x: 0, y: 0, z: 0, yaw: 0, isDragon: false };
        },

        recordMyStat(key, delta) {
          if (!this.isCoop || !this.runLaunched || !delta) return;
          const st = this.ensurePeerStats(this.myId);
          if (st) st[key] = (Number(st[key]) || 0) + Number(delta);
          if (!this.isHost) {
            this.sendToHost({ type: 'coop_stat_add', key, delta: Number(delta) });
          }
        },

        activateDragonResonance(byName) {
          if (this.dragonResonanceActive) return;
          this.dragonResonanceActive = true;
          if (typeof showToast === 'function') {
            showToast(`🐉 DRAGON RESONANCE! ${byName || 'A teammate'} awakened — +2× Gems & +3× Dragon Odds for the squad!`, 'success', true);
          }
          if (typeof updateHUD === 'function') updateHUD();
        },

        updateDownedBannerUI() {
          const banner = document.getElementById('coop-downed-banner');
          const sub = document.getElementById('coop-downed-sub');
          if (!banner) return;
          if (!this.isCoop || !this.runLaunched || !this.myDowned || (typeof gameState !== 'undefined' && (gameState.gameOver || gameState.victory))) {
            banner.classList.add('hidden');
            return;
          }
          const aliveCount = this.playerOrder.filter((id) => this.players[id] && !this.players[id].downed).length;
          banner.classList.remove('hidden');
          if (sub) {
            sub.textContent = `Alive Squadmates: ${aliveCount}/${this.playerOrder.length} — Wait for a teammate to stand in your glowing green Revive Circle (7.5s, or 5.5s holding [F]/[E]/[R])!`;
          }
        },

        enterDownedState(reasonText) {
          if (!this.isCoop || !this.runLaunched) return false;
          if (!this.arenaLaunched || (typeof gameState !== 'undefined' && !gameState.started)) return true; // Cannot go downed before arena starts!
          if (this.myDowned) return true; // ALREADY DOWNED — NEVER fall through to Game Over!

          this.myDowned = true;
          if (typeof cancelAllGachaSpins === 'function') cancelAllGachaSpins();
          if (typeof gameState !== 'undefined') {
            gameState.modalOpen = false;
            const effBkC = typeof getEffectiveBankruptcyCoins === 'function' ? getEffectiveBankruptcyCoins() : INSTANT_BANKRUPTCY_COINS;
            const effDebtC = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : MINUS_COIN_LIMIT;
            if (gameState.coins <= effBkC) gameState.coins = effBkC + 5;
            gameState.debtTimer = effDebtC;
          }
          if (typeof input !== 'undefined') input.attackHeld = false;
          [
            'gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal',
            'craft-modal', 'codex-modal', 'help-modal', 'leaderboard-modal',
            'quick-gacha-results-modal', 'coin-gacha-help-modal', 'gem-gacha-help-modal',
            'chest-cutscene-overlay'
          ].forEach((mid) => {
            const el = document.getElementById(mid);
            if (el) el.classList.add('hidden');
          });
          if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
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
            if (gameState.isDragon) player.dragonHp = 1;
          }
          const status = { downed: true, reason: reasonText || 'Downed' };
          if (this.players[this.myId]) this.players[this.myId].downed = true;
          this.updateDownedBannerUI();
          this.renderSquadHud();

          if (this.isHost) {
            this.handleHostPlayerStatus(this.myId, status);
          } else {
            this.sendToHost({ type: 'coop_p_status', status });
          }
          if (typeof showToast === 'function') {
            showToast(`💀 YOU ARE DOWNED! A living teammate can enter your green Revive Circle to rescue you!`, 'warn', true);
          }
          return true;
        },

        handleHostPlayerStatus(pid, status) {
          if (!this.isHost) return;
          const p = this.players[pid];
          const wasDowned = Boolean(p && p.downed);
          if (p) {
            p.downed = Boolean(status && status.downed);
            if (p.downed && !wasDowned) {
              const st = this.ensurePeerStats(pid);
              if (st) st.timesDowned = (st.timesDowned || 0) + 1;
            }
          }
          this.syncRosterToAll();
          this.updateDownedBannerUI();
          this.renderSquadHud();

          if (p && p.downed && !wasDowned && pid !== this.myId && typeof showToast === 'function') {
            showToast(`🚨 ${p.name} IS DOWNED! Fly/run to their glowing green Revive Beacon to rescue them!`, 'warn', true);
          }

          const allDowned = this.playerOrder.length > 0 && this.playerOrder.every((id) => this.players[id] && this.players[id].downed);
          if (allDowned && !gameState.gameOver && !gameState.victory) {
            const stats = this.buildSortedMvpList();
            const reason = '💀 ALL SQUADMATES DOWNED — Team Wipe in Co-op!';
            this.broadcast({ type: 'coop_team_wipe', stats, reason });
            this.handleTeamWipeSignal(stats, reason);
          }
        },

        handleTeamWipeSignal(stats, reasonText) {
          if (this.matchEnded || gameState.gameOver || gameState.victory) return;
          this.matchEnded = true;
          this.myDowned = false;
          if (typeof gameState !== 'undefined') gameState.modalOpen = true;
          this.updateDownedBannerUI();
          ['coop-revive-progress-banner', 'coop-center-chest-banner', 'coop-gambit-banner', 'coop-ping-emote-bar'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          if (typeof this._origTriggerGameOver === 'function') {
            this._pendingAfterMvpCb = () => this._origTriggerGameOver(reasonText || '💀 ALL SQUADMATES DOWNED — Team Wipe!', '💀👥');
          }
          this.openSquadMvpModal(stats, false, false);
        },

        handleHostReviveRequest(reviverId, targetId) {
          if (!this.isHost) return;
          const reviver = this.players[reviverId];
          const target = this.players[targetId];
          if (!target || !target.downed) return;
          target.downed = false;
          this._reviveGraceUntilByPeer[targetId] = performance.now() + 2000;
          const rStat = this.ensurePeerStats(reviverId);
          if (rStat) rStat.revives = (rStat.revives || 0) + 1;

          const doneMsg = {
            type: 'coop_revive_done',
            reviverId,
            targetId,
            reviverName: reviver ? reviver.name : 'Teammate',
            targetName: target ? target.name : 'Ally'
          };
          this.broadcast(doneMsg);
          this.applyReviveDone(reviverId, targetId, doneMsg.reviverName, doneMsg.targetName);
          this.syncRosterToAll();
        },

        applyReviveDone(reviverId, targetId, reviverName, targetName) {
          if (this.players[targetId]) this.players[targetId].downed = false;
          this._reviveTargetId = null;
          this._reviveProgress = 0;
          const revBanner = document.getElementById('coop-revive-progress-banner');
          if (revBanner) revBanner.classList.add('hidden');

          if (targetId === this.myId) {
            this.myDowned = false;
            this.updateDownedBannerUI();
            if (typeof player !== 'undefined') {
              player.stunTimer = 0;
              player.paralyzeTimer = 0;
              player.poisonTimer = 0;
              player.burnTimer = 0;
              player.invulnTimer = 2.6;
              if (gameState.isDragon) {
                player.dragonHp = Math.max(Math.round(player.dragonMaxHp * 0.55), 220);
              }
            }
            if (gameState.coins < 0) {
              gameState.coins = 0;
            }
            gameState.debtTimer = typeof getEffectiveMinusCoinLimit === 'function' ? getEffectiveMinusCoinLimit() : MINUS_COIN_LIMIT;
            if (typeof updateBossHUD === 'function') updateBossHUD();
            if (typeof updateHUD === 'function') updateHUD();
            if (typeof createShockwaveRing === 'function') createShockwaveRing(player.x, player.y + 0.6, player.z, 0x34d399, 14);
          }
          if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
          const resolvedReviver = reviverName || (this.players[reviverId] && this.players[reviverId].name) || 'A teammate';
          const resolvedTarget = targetName || (this.players[targetId] && this.players[targetId].name) || 'an ally';
          if (typeof showToast === 'function') {
            showToast(`💚 REVIVED! ${resolvedReviver} rescued ${resolvedTarget}!`, 'success', true);
          }
          this.renderSquadHud();
        },

        tickDownedAndRevive(dt, timeSec) {
          if (!this.isCoop || !gameState.started) return;
          this.updateDownedBannerUI();
          let nearDownedId = null;
          let nearDownedName = '';

          Object.entries(this.remoteAvatars).forEach(([pid, av]) => {
            const pInfo = this.players[pid];
            const isD = Boolean(pInfo && pInfo.downed);
            if (av.reviveRing) {
              av.reviveRing.visible = isD;
              if (isD) {
                const s = 0.94 + Math.sin(timeSec * 5.5) * 0.08;
                av.reviveRing.scale.set(s, 1, s);
              }
            }
            if (isD && av.group) {
              av.group.rotation.z = Math.sin(timeSec * 7) * 0.30;
              if (!this.myDowned && typeof player !== 'undefined') {
                if (Math.hypot(av.x - player.x, av.z - player.z) < 7.5) {
                  nearDownedId = pid;
                  nearDownedName = pInfo.name || 'Ally';
                }
              }
            } else if (av.group) {
              av.group.rotation.z = 0;
            }
          });

          const revBanner = document.getElementById('coop-revive-progress-banner');
          const revLabel = document.getElementById('coop-revive-progress-label');
          const revBar = document.getElementById('coop-revive-progress-bar');

          if (nearDownedId && !this.myDowned) {
            if (this._reviveTargetId !== nearDownedId) {
              this._reviveTargetId = nearDownedId;
              this._reviveProgress = 0;
            }
            const holdingBoost = typeof input !== 'undefined' && input.keys && (input.keys['KeyF'] || input.keys['KeyE'] || input.keys['KeyR']);
            const totalReviveSec = holdingBoost ? 5.5 : 7.5; // High-stakes 7.5s revive (5.5s holding F/E/R)!
            this._reviveProgress = Math.min(1, this._reviveProgress + dt / totalReviveSec);
            const pct = Math.round(this._reviveProgress * 100);
            const remSec = Math.max(0, (1 - this._reviveProgress) * totalReviveSec).toFixed(1);
            const tag = this.getPlayerSlotTag(nearDownedId);
            if (revBanner) revBanner.classList.remove('hidden');
            if (revLabel) revLabel.textContent = `💚 REVIVING ${tag} ${nearDownedName.toUpperCase()}... ${pct}% (${remSec}s${holdingBoost ? ' ⚡' : ''})`;
            if (revBar) revBar.style.width = `${pct}%`;

            if (this._reviveProgress >= 1 && this._reviveCd <= 0) {
              this._reviveCd = 1.2;
              this._reviveProgress = 0;
              this._reviveTargetId = null;
              if (revBanner) revBanner.classList.add('hidden');
              if (this.isHost) this.handleHostReviveRequest(this.myId, nearDownedId);
              else this.sendToHost({ type: 'coop_revive_req', targetId: nearDownedId });
            }
          } else {
            // Gentle decay if stepping out briefly to dodge a Boss slam
            this._reviveProgress = Math.max(0, this._reviveProgress - dt * 0.25);
            if (this._reviveProgress <= 0) this._reviveTargetId = null;
            if (revBanner) revBanner.classList.add('hidden');
          }
          if (this._reviveCd > 0) this._reviveCd = Math.max(0, this._reviveCd - dt);
        },

        buildSortedMvpList() {
          const list = this.playerOrder.map((pid, orderIdx) => {
            const p = this.players[pid] || {};
            const st = this.statsByPeer[pid] || {};
            const bossDmg = Number(st.bossDmg) || 0;
            const kills = Number(st.kills) || 0;
            const revives = Number(st.revives) || 0;
            const coinsEarned = Number(st.coinsEarned) || 0;
            const damageTaken = Number(st.damageTaken) || 0;
            const timesDowned = Number(st.timesDowned) || 0;
            const chestsCaptured = Number(st.chestsCaptured) || 0;
            const dragonsAwakened = Number(st.dragonsAwakened) || 0;
            const reactions = Number(st.reactions) || 0;
            const gambitsRolled = Number(st.gambitsRolled) || 0;
            const mvpScore = bossDmg + kills * 280 + revives * 2200 + coinsEarned * 14 + chestsCaptured * 1200 + dragonsAwakened * 1500 + reactions * 600 + gambitsRolled * 700 - timesDowned * 450;
            return {
              id: pid,
              slotTag: `P${orderIdx + 1}`,
              name: p.name || st.name || 'Squadmate',
              colorIdx: p.colorIdx || 0,
              isMe: pid === this.myId,
              bossDmg,
              kills,
              revives,
              coinsEarned,
              damageTaken,
              timesDowned,
              chestsCaptured,
              dragonsAwakened,
              reactions,
              gambitsRolled,
              mvpScore
            };
          });
          list.sort((a, b) => b.mvpScore - a.mvpScore);
          return list;
        },

        assignSquadTitles(items) {
          const topBoss = [...items].sort((a, b) => b.bossDmg - a.bossDmg)[0];
          const topKills = [...items].sort((a, b) => b.kills - a.kills)[0];
          const topRev = [...items].sort((a, b) => b.revives - a.revives)[0];
          const topCoin = [...items].sort((a, b) => b.coinsEarned - a.coinsEarned)[0];
          const topTank = [...items].sort((a, b) => b.damageTaken - a.damageTaken)[0];
          const topDown = [...items].sort((a, b) => b.timesDowned - a.timesDowned)[0];
          const topChest = [...items].sort((a, b) => b.chestsCaptured - a.chestsCaptured)[0];
          const topReact = [...items].sort((a, b) => (b.reactions || 0) - (a.reactions || 0))[0];
          const topGambit = [...items].sort((a, b) => (b.gambitsRolled || 0) - (a.gambitsRolled || 0))[0];

          const usedTitles = new Set();
          return items.map((it, idx) => {
            let mainTitle = null;
            const pick = (t) => {
              if (!mainTitle && !usedTitles.has(t.name)) {
                mainTitle = t;
                usedTitles.add(t.name);
              }
            };
            if (idx === 0) pick({ name: '👑 GRAND SOVEREIGN MVP', cls: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950' });
            if (topDown && topDown.id === it.id && it.timesDowned >= 2) pick({ name: '🪦 FLOOR INSPECTOR', cls: 'bg-fuchsia-500/35 border border-fuchsia-300 text-fuchsia-100' });
            if (topRev && topRev.id === it.id && it.revives > 0) pick({ name: '💚 GUARDIAN ANGEL', cls: 'bg-emerald-500/35 border border-emerald-300 text-emerald-100' });
            if (topBoss && topBoss.id === it.id && it.bossDmg > 0) pick({ name: '🐉 TITAN SLAYER', cls: 'bg-rose-500/35 border border-rose-300 text-rose-100' });
            if (topKills && topKills.id === it.id && it.kills > 0) pick({ name: '⚔️ HORDE REAPER', cls: 'bg-red-500/35 border border-red-300 text-red-100' });
            if (topCoin && topCoin.id === it.id && it.coinsEarned > 0) pick({ name: '🤑 ROYAL GREEDLORD', cls: 'bg-yellow-500/35 border border-yellow-300 text-yellow-100' });
            if (topTank && topTank.id === it.id && it.damageTaken > 0) pick({ name: '🛡️ UNBREAKABLE WALL', cls: 'bg-sky-500/35 border border-sky-300 text-sky-100' });
            if (topReact && topReact.id === it.id && (it.reactions || 0) >= 2) pick({ name: '⚗️ ELEMENTAL ALCHEMIST', cls: 'bg-fuchsia-500/35 border border-cyan-300 text-cyan-100' });
            if (topGambit && topGambit.id === it.id && (it.gambitsRolled || 0) > 0) pick({ name: '🎲 FATE GAMBLER', cls: 'bg-purple-500/35 border border-amber-300 text-amber-100' });
            if (topChest && topChest.id === it.id && it.chestsCaptured > 0) pick({ name: '🧰 VAULT RAIDER', cls: 'bg-cyan-500/35 border border-cyan-300 text-cyan-100' });
            if (!mainTitle) {
              const funFallbacks = [
                { name: '🍀 LUCKY GAMBLER', cls: 'bg-indigo-500/35 border border-indigo-300 text-indigo-100' },
                { name: '✨ CHAOS SURVIVOR', cls: 'bg-violet-500/35 border border-violet-300 text-violet-100' },
                { name: '🪱 EMOTIONAL SUPPORT WORM', cls: 'bg-pink-500/35 border border-pink-300 text-pink-100' }
              ];
              mainTitle = funFallbacks[idx % funFallbacks.length];
            }
            return Object.assign({}, it, { mainTitle });
          });
        },

        sendPostGameEmote(kind) {
          if (!POSTGAME_EMOTES[kind]) return;
          this.showPostGameEmote(this.myId, kind);
          if (this.isHost) {
            this.broadcast({ type: 'coop_postgame_emote', fromId: this.myId, kind });
          } else {
            this.sendToHost({ type: 'coop_postgame_emote', kind });
          }
        },

        showPostGameEmote(fromId, kind) {
          const feed = document.getElementById('coop-postgame-emote-feed');
          const em = POSTGAME_EMOTES[kind];
          if (!feed || !em) return;
          const p = this.players[fromId];
          const tag = this.getPlayerSlotTag(fromId);
          const name = p ? p.name : 'Ally';
          // Clear placeholder prompt if present
          if (feed.children.length === 1 && feed.firstElementChild.tagName === 'SPAN' && feed.firstElementChild.classList.contains('text-slate-400')) {
            feed.innerHTML = '';
          }
          const chip = document.createElement('span');
          chip.className = `px-2.5 py-1 rounded-full border text-xs font-black animate-bounce ${em.cls}`;
          chip.textContent = `${em.icon} [${tag} ${name}]: ${em.text}`;
          feed.appendChild(chip);
          while (feed.children.length > 5) feed.firstElementChild.remove();
          if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
          setTimeout(() => chip.classList.remove('animate-bounce'), 1200);
        },

        openSquadMvpModal(statsList, isWin, fromNetwork = false) {
          if (typeof cancelAllGachaSpins === 'function') cancelAllGachaSpins();
          this.matchEnded = true;
          if (typeof gameState !== 'undefined') gameState.modalOpen = true;
          if (typeof input !== 'undefined') input.attackHeld = false;
          if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
          [
            'coop-downed-banner', 'coop-revive-progress-banner', 'coop-center-chest-banner',
            'coop-gambit-banner', 'coop-ping-emote-bar', 'gacha-modal', 'gem-gacha-modal',
            'gear-modal', 'gear-index-modal', 'craft-modal', 'codex-modal', 'help-modal',
            'leaderboard-modal', 'quick-gacha-results-modal', 'coin-gacha-help-modal',
            'gem-gacha-help-modal', 'chest-cutscene-overlay'
          ].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
          const modal = document.getElementById('coop-mvp-modal');
          const titleEl = document.getElementById('coop-mvp-title');
          const cardsEl = document.getElementById('coop-mvp-cards');
          const bonusBanner = document.getElementById('coop-mvp-bonus-banner');
          const bonusText = document.getElementById('coop-mvp-bonus-text');
          const feed = document.getElementById('coop-postgame-emote-feed');
          if (!modal || !cardsEl) return;

          if (feed) {
            feed.innerHTML = '<span class="text-slate-400 text-[11px] font-bold">Tap an emote below to cheer or roast your squad!</span>';
          }

          if (fromNetwork && !this._pendingAfterMvpCb) {
            if (isWin && typeof this._origTriggerVictory === 'function') {
              this._pendingAfterMvpCb = () => this._origTriggerVictory();
            } else if (!isWin && typeof this._origTriggerGameOver === 'function') {
              this._pendingAfterMvpCb = () => this._origTriggerGameOver('💀 ALL SQUADMATES DOWNED — Team Wipe in Co-op!', '💀👥');
            }
          }

          const rawItems = (Array.isArray(statsList) && statsList.length > 0) ? statsList : this.buildSortedMvpList();
          const items = this.assignSquadTitles(rawItems);
          const mvpWinner = items[0] || null;
          this.amIMvp = Boolean(isWin && mvpWinner && mvpWinner.id === this.myId);

          if (titleEl) {
            titleEl.textContent = isWin ? '👑 Co-op Victory — Grand Sovereign MVP!' : '🛡️ Squad Battle Report & Honors';
          }
          if (bonusBanner && bonusText) {
            if (isWin && mvpWinner) {
              bonusBanner.classList.remove('hidden');
              bonusText.textContent = this.amIMvp
                ? `👑 YOU ARE THE GRAND MVP!! YOU WON 2× MYSTERY TROPHY GEM GACHA ROLLS!`
                : `👑 ${mvpWinner.slotTag || 'P1'} ${mvpWinner.name} claimed MVP & won 2× Mystery Trophy Gem Gacha Rolls!`;
            } else {
              bonusBanner.classList.add('hidden');
            }
          }

          cardsEl.innerHTML = items.map((it, idx) => {
            const col = SQUAD_COLORS[it.colorIdx] || SQUAD_COLORS[0];
            const isMe = it.id === this.myId;
            const slotLabel = it.slotTag || this.getPlayerSlotTag(it.id);
            const titlePill = it.mainTitle
              ? `<span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${it.mainTitle.cls}">${it.mainTitle.name}</span>`
              : '';
            const mvpGemTag = (isWin && idx === 0)
              ? '<span class="px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-black">💎 2× TROPHY GEM</span>'
              : '';

            return `
              <div class="rounded-2xl bg-slate-900/92 border-2 ${idx === 0 ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.28)]' : 'border-white/15'} p-3.5 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="flex items-center gap-2 font-display font-bold text-base text-white truncate">
                    <span class="px-1.5 py-0.5 rounded-md text-[10px] font-black text-slate-950 shrink-0" style="background:${col.hex}">${slotLabel}</span>
                    <span class="truncate">${escapeHtml(it.name)} ${isMe ? '<span class="text-xs text-amber-300">(YOU)</span>' : ''}</span>
                  </span>
                  <span class="text-xs font-black text-amber-300 tabular-nums shrink-0">#${idx + 1}</span>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">${titlePill}${mvpGemTag}</div>
                <div class="grid grid-cols-3 gap-1.5 text-[10px] sm:text-[11px] font-extrabold text-slate-200 pt-1">
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Boss DMG<br/><span class="text-rose-300 tabular-nums">${Math.round(it.bossDmg).toLocaleString()}</span></div>
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Kills<br/><span class="text-orange-300 tabular-nums">${it.kills || 0}</span></div>
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Revives<br/><span class="text-emerald-300 tabular-nums">${it.revives}</span></div>
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Coins<br/><span class="text-amber-300 tabular-nums">${Math.round(it.coinsEarned)}</span></div>
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Downed<br/><span class="text-fuchsia-300 tabular-nums">${it.timesDowned || 0}</span></div>
                  <div class="rounded-lg bg-slate-950/80 p-1.5">Score<br/><span class="text-cyan-300 tabular-nums">${Math.max(0, Math.round(it.mvpScore)).toLocaleString()}</span></div>
                </div>
              </div>
            `;
          }).join('');

          modal.classList.remove('hidden');
        },

        closeSquadMvpModalAndContinue() {
          const modal = document.getElementById('coop-mvp-modal');
          if (modal) modal.classList.add('hidden');
          const cb = this._pendingAfterMvpCb;
          this._pendingAfterMvpCb = null;
          if (typeof cb === 'function') cb();
        },

        broadcastWorldSnapshot() {
          if (!this.isHost || typeof enemiesList === 'undefined') return;
          const eList = enemiesList.map((e) => ({
            netId: e.netId,
            type: e.type,
            level: e.level,
            scale: Number((e.baseScale || 1.4).toFixed(2)),
            hasArmor: Boolean(e.hasArmor),
            eliteId: e.eliteId || null,
            isOverleveled: Boolean(e.isOverleveled),
            hp: Math.max(0, Math.ceil(e.hp)),
            maxHp: e.maxHp,
            x: Number(e.x.toFixed(2)),
            z: Number(e.z.toFixed(2)),
            yaw: Number((e.yaw || 0).toFixed(3)),
            stunned: e.stunnedTimer > 0,
            invis: e.invisibleTimer > 0,
            sk: e.skillState || 'none'
          }));
          const packBoss = (b, kind) => b ? ({
            active: Boolean(b.active),
            defeated: Boolean(b.defeated),
            awakened: Boolean(b.awakened),
            hp: Math.max(0, Math.ceil(b.hp)),
            maxHp: b.maxHp,
            phase: b.phase || 1,
            state: b.state || '',
            shield: Math.max(0, Math.ceil(b.shield || 0)),
            maxShield: b.maxShield || 0,
            x: Number((b.x || 0).toFixed(2)),
            z: Number((b.z || 0).toFixed(2)),
            yaw: Number((b.yaw || 0).toFixed(3)),
            stateTimer: Number((b.stateTimer || 0).toFixed(2)),
            ultInterruptHp: kind === 'godzilla' ? Math.max(0, Math.ceil(b.ultInterruptHp || 0)) : 0,
            ultInterruptMax: kind === 'godzilla' ? Math.max(1, Math.ceil(b.ultInterruptMax || 1200)) : 0,
            adaptiveArmorTimer: Number((b.adaptiveArmorTimer || 0).toFixed(2)),
            stunnedTimer: kind === 'witch' ? Number((b.stunnedTimer || 0).toFixed(2)) : 0,
            beamVis: kind === 'godzilla'
              ? Boolean(b.beamMesh && b.beamMesh.visible)
              : (kind === 'ghidorah' ? Boolean(b.beams && b.beams[0] && b.beams[0].visible) : false),
            ultVis: kind === 'godzilla' ? Boolean(b.ultDomeMesh && b.ultDomeMesh.visible) : false,
            stunVis: kind === 'godzilla' ? Boolean(b.stunVisualGroup && b.stunVisualGroup.visible) : false,
            leapArcH: kind === 'godzilla' ? Number((b._leapArcH || 0).toFixed(2)) : 0,
            leapTargetX: (kind === 'godzilla' && (b.state === 'leap_air' || b.state === 'leap_charge')) ? Number((b.leapTargetX || 0).toFixed(1)) : null,
            leapTargetZ: (kind === 'godzilla' && (b.state === 'leap_air' || b.state === 'leap_charge')) ? Number((b.leapTargetZ || 0).toFixed(1)) : null,
            leapBlastR: (kind === 'godzilla' && (b.state === 'leap_air' || b.state === 'leap_charge')) ? Number((b.leapBlastRadius || 26).toFixed(1)) : 0,
            el: kind === 'ghidorah' ? (b.activeElement || null) : null
          }) : null;

          const bmSnap = (typeof bossMechanics !== 'undefined')
            ? {
                hexExposedTimer: Number((bossMechanics.hexExposedTimer || 0).toFixed(2)),
                hexTotems: (bossMechanics.hexTotems || []).map((t) => ({
                  id: t.id,
                  x: Number((t.x || 0).toFixed(1)),
                  z: Number((t.z || 0).toFixed(1)),
                  hp: Math.max(0, Math.ceil(t.hp || 0)),
                  maxHp: Math.max(1, Math.ceil(t.maxHp || 1))
                })),
                sanctuaryDome: bossMechanics.sanctuaryDome
                  ? {
                      x: Number((bossMechanics.sanctuaryDome.x || 0).toFixed(1)),
                      z: Number((bossMechanics.sanctuaryDome.z || 0).toFixed(1)),
                      radius: Number((bossMechanics.sanctuaryDome.radius || 8.5).toFixed(1))
                    }
                  : null,
                stormConduit: bossMechanics.stormConduit
                  ? {
                      timer: Number((bossMechanics.stormConduit.timer || 0).toFixed(2)),
                      maxTimer: Number((bossMechanics.stormConduit.maxTimer || 6.0).toFixed(2)),
                      cleared: bossMechanics.stormConduit.cleared || 0,
                      runes: (bossMechanics.stormConduit.runes || []).map((r) => ({
                        x: Number((r.x || 0).toFixed(1)),
                        z: Number((r.z || 0).toFixed(1)),
                        active: Boolean(r.active)
                      }))
                    }
                  : null
              }
            : null;

          this._worldSnapSeq = (this._worldSnapSeq || 0) + 1;
          const curCoinCount = typeof coinsList !== 'undefined' ? coinsList.length : 0;
          const curDmCount = typeof mapDiamondsList !== 'undefined' ? mapDiamondsList.length : 0;
          const curPuCount = typeof powerupsList !== 'undefined' ? powerupsList.length : 0;
          const sendCoinsNow = (this._worldSnapSeq % 3 === 1) || (curCoinCount !== this._lastCoinSyncCount);
          const sendDmsNow = (this._worldSnapSeq % 3 === 1) || (curDmCount !== this._lastDmSyncCount);
          const sendPusNow = (this._worldSnapSeq % 3 === 1) || (curPuCount !== this._lastPuSyncCount);
          if (sendCoinsNow) this._lastCoinSyncCount = curCoinCount;
          if (sendDmsNow) this._lastDmSyncCount = curDmCount;
          if (sendPusNow) this._lastPuSyncCount = curPuCount;

          const cList = (sendCoinsNow && typeof coinsList !== 'undefined')
            ? coinsList.map((c) => ({
                netId: c.netId,
                x: Number(c.x.toFixed(1)),
                z: Number(c.z.toFixed(1)),
                isBig: Boolean(c.isBig)
              }))
            : null;
          const dmList = (sendDmsNow && typeof mapDiamondsList !== 'undefined')
            ? mapDiamondsList.map((d) => ({
                netId: d.netId,
                x: Number(d.x.toFixed(1)),
                z: Number(d.z.toFixed(1))
              }))
            : null;
          const puList = (sendPusNow && typeof powerupsList !== 'undefined')
            ? powerupsList.map((p) => ({
                netId: p.netId,
                type: p.type,
                x: Number(p.x.toFixed(1)),
                z: Number(p.z.toFixed(1))
              }))
            : null;
          const weSnap = (typeof worldEventState !== 'undefined')
            ? {
                id: worldEventState.activeEvent ? worldEventState.activeEvent.id : null,
                remaining: Number((worldEventState.remaining || 0).toFixed(1)),
                timeUntilNext: Number((worldEventState.timeUntilNext || 0).toFixed(1))
              }
            : null;

          const chestSnap = {
            active: Boolean(this.centerChest.active),
            isAncient: Boolean(this.centerChest.isAncient),
            maxProgress: Number(this.centerChest.maxProgress) || 10.0,
            radius: Number(this.centerChest.radius) || 15.0,
            progress: Number((this.centerChest.progress || 0).toFixed(2)),
            playersInside: this.centerChest.playersInside || 0,
            requiredInside: this.centerChest.requiredInside || 2
          };
          const gambitSnap = {
            active: Boolean(this.gambitDie.active),
            x: Number((this.gambitDie.x || 0).toFixed(1)),
            z: Number((this.gambitDie.z || 0).toFixed(1))
          };
          const downedByPeer = {};
          this.playerOrder.forEach((id) => {
            if (this.players[id]) downedByPeer[id] = Boolean(this.players[id].downed);
          });
          const hostTs = typeof getTimeDifficultyScale === 'function' ? getTimeDifficultyScale() : null;
          const threatSnap = hostTs ? {
            elapsedSec: Number((hostTs.elapsedSec || 0).toFixed(2)),
            fullMinutes: hostTs.fullMinutes || 0,
            effectiveMins: Number((hostTs.effectiveMins || 0).toFixed(3)),
            threatTier: hostTs.threatTier || 0,
            hasOrbResonance: Boolean(hostTs.hasOrbResonance),
            hpMult: Number((hostTs.hpMult || 1).toFixed(3)),
            dmgMult: Number((hostTs.dmgMult || 1).toFixed(3)),
            speedMult: Number((hostTs.speedMult || 1).toFixed(3)),
            skillTempoMult: Number((hostTs.skillTempoMult || 1).toFixed(3)),
            aggroBonus: Number((hostTs.aggroBonus || 0).toFixed(2)),
            levelBonus: hostTs.levelBonus || 0,
            armorChance: Number((hostTs.armorChance || 0.38).toFixed(3)),
            eliteChance: Number((hostTs.eliteChance || 0.22).toFixed(3)),
            bossFortitudeMult: Number((hostTs.bossFortitudeMult || 1).toFixed(3))
          } : null;
          this.broadcast({
            type: 'coop_world_snap',
            snap: {
              extremeMode: Boolean(typeof gameState !== 'undefined' && gameState.extremeMode),
              threat: threatSnap,
              downedByPeer,
              elapsedMs: Math.round((typeof gameState !== 'undefined' ? gameState.elapsedMs : 0) || 0),
              worldEvent: weSnap,
              centerChest: chestSnap,
              gambitDie: gambitSnap,
              enemies: eList,
              coins: cList,
              diamonds: dmList,
              powerups: puList,
              witch: typeof witchBoss !== 'undefined' ? packBoss(witchBoss, 'witch') : null,
              godzilla: typeof boss !== 'undefined' ? packBoss(boss, 'godzilla') : null,
              ghidorah: typeof ghidorahBoss !== 'undefined' ? packBoss(ghidorahBoss, 'ghidorah') : null,
              bossMechanics: bmSnap,
              mimicTrader: (window.MimicTraderSystem && typeof window.MimicTraderSystem.getCoopSnapshot === 'function')
                ? window.MimicTraderSystem.getCoopSnapshot() : null
            }
          });
        },

        applyRemoteEnemySpawn(info) {
          if (this.isHost || !info || !info.netId) return null;
          if (typeof enemiesList === 'undefined' || typeof buildEnemyMesh !== 'function' || typeof scene === 'undefined' || !scene) return null;
          const existing = enemiesList.find((e) => e.netId === info.netId);
          if (existing) return existing;

          const mesh = buildEnemyMesh(info.type, Boolean(info.hasArmor));
          const sc = Number(info.scale) || 1.4;
          const ix = Number(info.x) || 0;
          const iz = Number(info.z) || 0;
          const iyaw = Number(info.yaw) || 0;
          const ey = typeof getTerrainHeight === 'function' ? getTerrainHeight(ix, iz) : 0;
          mesh.scale.setScalar(sc);
          mesh.position.set(ix, ey, iz);
          mesh.rotation.y = iyaw;

          const labelSprite = typeof createEnemyLabelSprite === 'function' ? createEnemyLabelSprite() : null;
          if (labelSprite) {
            labelSprite.position.set(0, 3.85, 0);
            mesh.add(labelSprite);
          }

          const enemy = {
            netId: info.netId,
            type: info.type,
            tier: typeof getEnemyTier === 'function' ? getEnemyTier(info.type) : 'basic',
            hasArmor: Boolean(info.hasArmor),
            isClone: Boolean(info.isClone),
            isBossSummon: Boolean(info.isBossSummon),
            isOverleveled: Boolean(info.isOverleveled),
            eliteId: info.eliteId || null,
            mirrorHits: 0,
            blinkCooldown: 999,
            bastionMaxShield: 0,
            bastionShield: 0,
            bastionRegenDelay: 0,
            enragedNotified: false,
            cloneCooldown: 999,
            mesh,
            labelSprite,
            x: ix,
            z: iz,
            yaw: iyaw,
            netTargetX: ix,
            netTargetZ: iz,
            netTargetYaw: iyaw,
            netStunned: Boolean(info.stunned),
            level: info.level || 1,
            exp: 0,
            expToNext: 20,
            hp: info.hp || info.maxHp || 10,
            maxHp: info.maxHp || 10,
            speed: 0,
            aggroRange: 0,
            baseScale: sc,
            vx: 0,
            vz: 0,
            phase: Math.random() * Math.PI * 2,
            wanderTimer: 99,
            wanderYaw: iyaw,
            freeMoveTimer: 99,
            freeStrafeSign: 1,
            skillCooldown: 99,
            skillState: info.sk || 'none',
            skillTimer: 0,
            burstLeft: 0,
            burstTimer: 0,
            regenAccum: 0,
            meleeSwingTimer: 0,
            pendingDoubleHitTimer: 0,
            slashAnimTimer: 0,
            invisibleTimer: info.invis ? 2 : 0,
            invisCooldown: 999,
            slowTimer: 0,
            poisonTimer: 0,
            poisonDps: 0,
            poisonAccum: 0,
            burnTimer: 0,
            burnDps: 0,
            burnAccum: 0,
            stunnedTimer: 0,
            dragonColCd: 0,
            earthStaggerCd: 0,
            burnInterval: 1.0,
            waterFanMesh: null,
            hitFlash: 0,
            _lastLabelHp: -1
          };
          if (labelSprite && typeof updateEnemyLabel === 'function') {
            updateEnemyLabel(enemy);
            enemy._lastLabelHp = enemy.hp;
          }
          if (typeof ensureEnemyEliteAura3D === 'function') ensureEnemyEliteAura3D(enemy);
          scene.add(mesh);
          enemiesList.push(enemy);
          return enemy;
        },

        applyRemoteEnemyHit(msg) {
          if (this.isHost || !msg || !msg.netId || typeof enemiesList === 'undefined') return;
          const localE = enemiesList.find((e) => e.netId === msg.netId);
          if (!localE) return;
          if (typeof msg.maxHp === 'number' && msg.maxHp > 0) localE.maxHp = msg.maxHp;
          if (typeof msg.hp === 'number') localE.hp = msg.hp;
          localE.hitFlash = 0.14;
          if (localE.labelSprite && localE._lastLabelHp !== localE.hp && typeof updateEnemyLabel === 'function') {
            updateEnemyLabel(localE);
            localE._lastLabelHp = localE.hp;
          }
        },

        applyRemoteWorldSnapshot(snap) {
          if (this.isHost || !snap || !this.runLaunched || !this.arenaLaunched || this.matchEnded || typeof enemiesList === 'undefined') return;
          if (typeof gameState !== 'undefined' && (!gameState.started || gameState.victory || gameState.gameOver)) return;
          // Continuous Authoritative Extreme Mode & World Threat Lock from Host!
          if (typeof snap.extremeMode === 'boolean') {
            if (this.syncedExtremeMode !== snap.extremeMode || (typeof gameState !== 'undefined' && Boolean(gameState.extremeMode) !== Boolean(snap.extremeMode))) {
              this.applySyncedExtremeFromHost(snap.extremeMode, false);
            }
          }
          if (snap.threat && typeof snap.threat === 'object') {
            this.syncedThreat = snap.threat;
          }
          // Continuous Authoritative Downed State Sync for Teammates!
          if (snap.downedByPeer && typeof snap.downedByPeer === 'object') {
            Object.entries(snap.downedByPeer).forEach(([pid, isD]) => {
              if (pid !== this.myId && this.players[pid]) {
                this.players[pid].downed = Boolean(isD);
              }
            });
          }
          const byId = new Map();
          (snap.enemies || []).forEach((e) => byId.set(e.netId, e));

          // Remove enemies no longer alive on Host
          for (let i = enemiesList.length - 1; i >= 0; i--) {
            const localE = enemiesList[i];
            if (!byId.has(localE.netId)) {
              if (localE.mesh && typeof removeAndDispose === 'function') removeAndDispose(localE.mesh);
              enemiesList.splice(i, 1);
            }
          }

          // Update target interpolation state for existing enemies & self-heal any missed spawns!
          const localById = new Map();
          enemiesList.forEach((e) => localById.set(e.netId, e));

          (snap.enemies || []).forEach((remoteE) => {
            let localE = localById.get(remoteE.netId);
            if (!localE) {
              localE = this.applyRemoteEnemySpawn(remoteE);
              if (!localE) return;
            }
            // Store smooth interpolation targets — NEVER snap mesh inside the 12Hz callback!
            localE.netTargetX = remoteE.x;
            localE.netTargetZ = remoteE.z;
            localE.netTargetYaw = remoteE.yaw;
            localE.netStunned = Boolean(remoteE.stunned);
            localE.invisibleTimer = remoteE.invis ? 1.0 : 0;
            localE.skillState = remoteE.sk || 'none';
            if (remoteE.level && localE.level !== remoteE.level) {
              localE.level = remoteE.level;
              localE._lastLabelHp = -1;
            }
            if (remoteE.maxHp) localE.maxHp = remoteE.maxHp;
            if (typeof remoteE.hp === 'number') localE.hp = remoteE.hp;
            if (localE.labelSprite && localE._lastLabelHp !== localE.hp && typeof updateEnemyLabel === 'function') {
              updateEnemyLabel(localE);
              localE._lastLabelHp = localE.hp;
            }
          });

          const syncBoss = (bRef, bSnap, kind) => {
            if (!bRef || !bSnap) return;
            const justAwakened = Boolean(bSnap.active) && !bRef.active;
            const justDefeated = Boolean(bSnap.defeated) && !bRef.defeated;
            const prevPhase = bRef.phase || 1;
            const prevEl = bRef.activeElement || null;
            bRef.active = Boolean(bSnap.active);
            bRef.defeated = Boolean(bSnap.defeated);
            bRef.awakened = Boolean(bSnap.awakened);
            if (bSnap.maxHp) bRef.maxHp = bSnap.maxHp;
            if (typeof bSnap.hp === 'number') bRef.hp = bSnap.hp;
            if (bSnap.phase) bRef.phase = bSnap.phase;
            const prevState = bRef.state;
            bRef.state = bSnap.state || bRef.state;
            if (typeof bSnap.stateTimer === 'number') bRef.stateTimer = bSnap.stateTimer;
            if (typeof bSnap.adaptiveArmorTimer === 'number') bRef.adaptiveArmorTimer = bSnap.adaptiveArmorTimer;
            if (kind === 'witch' && typeof bSnap.stunnedTimer === 'number') bRef.stunnedTimer = bSnap.stunnedTimer;
            if (kind === 'godzilla') {
              if (typeof bSnap.ultInterruptHp === 'number') bRef.ultInterruptHp = bSnap.ultInterruptHp;
              if (typeof bSnap.ultInterruptMax === 'number' && bSnap.ultInterruptMax > 0) bRef.ultInterruptMax = bSnap.ultInterruptMax;
              bRef._leapArcH = Number(bSnap.leapArcH) || 0;
              if (typeof bSnap.leapTargetX === 'number' && typeof bSnap.leapTargetZ === 'number') {
                const radL = Number(bSnap.leapBlastR) || 26;
                if (!bRef.leapVisualMesh && typeof THREE !== 'undefined' && typeof scene !== 'undefined' && scene) {
                  const lvG = new THREE.Group();
                  const lvOuter = new THREE.Mesh(
                    new THREE.RingGeometry(radL - 0.9, radL, 36),
                    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
                  );
                  lvOuter.rotation.x = -Math.PI / 2;
                  lvOuter.position.y = 0.32;
                  lvG.add(lvOuter);
                  const lvFill = new THREE.Mesh(
                    new THREE.CircleGeometry(radL - 0.8, 36),
                    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
                  );
                  lvFill.rotation.x = -Math.PI / 2;
                  lvFill.position.y = 0.25;
                  lvFill.name = 'leapBlastFill';
                  lvG.add(lvFill);
                  lvG.position.set(bSnap.leapTargetX, typeof getTerrainHeight === 'function' ? getTerrainHeight(bSnap.leapTargetX, bSnap.leapTargetZ) : 0, bSnap.leapTargetZ);
                  scene.add(lvG);
                  bRef.leapVisualMesh = lvG;
                }
              } else if (bRef.leapVisualMesh) {
                if (typeof removeAndDispose === 'function') removeAndDispose(bRef.leapVisualMesh);
                bRef.leapVisualMesh = null;
              }
              if (bRef.state === 'ult_charge' && prevState !== 'ult_charge') {
                if (typeof sound !== 'undefined' && typeof sound.playBossUltCharge === 'function') sound.playBossUltCharge();
                if (typeof showBossCenterWarning === 'function') {
                  showBossCenterWarning('☢️', 'GODZILLA: ATOMIC EXTINCTION!!', 'INTERRUPT WITH [Q]/[E] OR FLY INTO THE 🟢 GOLDEN SANCTUARY DOME!', 'text-yellow-300', 3.6);
                }
                if (typeof showToast === 'function') showToast('☢️ GODZILLA ATOMIC EXTINCTION!! INTERRUPT [Q]/[E] OR ENTER THE GOLDEN DOME!', 'warn', true);
              }
            }
            if (typeof bSnap.shield === 'number') bRef.shield = bSnap.shield;
            if (typeof bSnap.maxShield === 'number') bRef.maxShield = bSnap.maxShield;
            if (typeof bSnap.x === 'number') bRef.netTargetX = bSnap.x;
            if (typeof bSnap.z === 'number') bRef.netTargetZ = bSnap.z;
            if (typeof bSnap.yaw === 'number') bRef.netTargetYaw = bSnap.yaw;
            if (justAwakened || bRef._netInit !== true) {
              bRef.x = bRef.netTargetX !== undefined ? bRef.netTargetX : bRef.x;
              bRef.z = bRef.netTargetZ !== undefined ? bRef.netTargetZ : bRef.z;
              bRef.yaw = bRef.netTargetYaw !== undefined ? bRef.netTargetYaw : bRef.yaw;
              bRef._netInit = true;
            }

            if (bRef.group) bRef.group.visible = bRef.active;
            if (kind === 'witch' && (justAwakened || bRef.phase !== prevPhase) && typeof updateWitchVisualPhase === 'function') {
              updateWitchVisualPhase(bRef.phase);
            }
            if (kind === 'ghidorah') {
              bRef.activeElement = bSnap.el || null;
              if ((justAwakened || bRef.phase !== prevPhase || bRef.activeElement !== prevEl) && typeof updateGhidorahVisualState === 'function') {
                updateGhidorahVisualState(bRef.phase, bRef.activeElement);
              }
              if (bRef.beams) bRef.beams.forEach((bm) => { if (bm) bm.visible = Boolean(bSnap.beamVis); });
            }
            if (kind === 'godzilla') {
              if (bRef.beamMesh) bRef.beamMesh.visible = Boolean(bSnap.beamVis);
              if (bRef.ultDomeMesh) bRef.ultDomeMesh.visible = Boolean(bSnap.ultVis);
              if (bRef.stunVisualGroup) bRef.stunVisualGroup.visible = Boolean(bSnap.stunVis);
              if ((bRef.phase !== prevPhase || justDefeated) && typeof applyWorldEventAtmosphere === 'function') {
                applyWorldEventAtmosphere(worldEventState.activeEvent);
              }
            }
            if (justAwakened && typeof showToast === 'function') {
              const title = kind === 'witch' ? '🧙‍♀️ CRIMSON WITCH' : (kind === 'ghidorah' ? '🐲 KING GHIDORAH' : '🦖 GODZILLA');
              showToast(`⚡ ${title} AWAKENED IN CO-OP (${(bRef.maxHp || 0).toLocaleString()} HP)!`, 'warn', true);
            }
            if (justDefeated) {
              if (typeof sound !== 'undefined' && typeof sound.playBossDefeat === 'function') sound.playBossDefeat();
              if (typeof createParticleBurst === 'function') {
                createParticleBurst(bRef.x || 0, (bRef.y || 0) + 7, bRef.z || 0, kind === 'witch' ? 0xf472b6 : (kind === 'ghidorah' ? 0xfacc15 : 0x38bdf8), 42, 2.4);
              }
              if (typeof createShockwaveRing === 'function') {
                createShockwaveRing(bRef.x || 0, (bRef.y || 0) + 1, bRef.z || 0, kind === 'witch' ? 0xf43f5e : (kind === 'ghidorah' ? 0xfde047 : 0x38bdf8), 24);
              }
              if (typeof showToast === 'function') {
                const title = kind === 'witch' ? '🧙‍♀️ CRIMSON WITCH' : (kind === 'ghidorah' ? '🐲 KING GHIDORAH' : '🦖 GODZILLA');
                showToast(`💥 FINAL BOSS ${title} DEFEATED!!`, 'success', true);
              }
            }
          };

          if (typeof witchBoss !== 'undefined') syncBoss(witchBoss, snap.witch, 'witch');
          if (typeof boss !== 'undefined') syncBoss(boss, snap.godzilla, 'godzilla');
          if (typeof ghidorahBoss !== 'undefined') syncBoss(ghidorahBoss, snap.ghidorah, 'ghidorah');
          if (snap.bossMechanics) this.syncClientBossMechanics(snap.bossMechanics);
          if (snap.mimicTrader && window.MimicTraderSystem && typeof window.MimicTraderSystem.applyCoopSnapshot === 'function') {
            window.MimicTraderSystem.applyCoopSnapshot(snap.mimicTrader);
          }
          if (typeof updateBossHUD === 'function') updateBossHUD();
          if (typeof updateBossObjectiveUI === 'function') updateBossObjectiveUI();

          // Sync Cursed Gambit Die state from Host!
          if (snap.gambitDie) {
            const wasDie = this.gambitDie.active;
            this.gambitDie.active = Boolean(snap.gambitDie.active);
            this.gambitDie.x = Number(snap.gambitDie.x) || 0;
            this.gambitDie.z = Number(snap.gambitDie.z) || 0;
            if (this.gambitDie.active && !wasDie) {
              if (typeof sound !== 'undefined' && typeof sound.playStoryThunder === 'function') sound.playStoryThunder();
              if (typeof showToast === 'function') {
                showToast('🎲✨ A CURSED GAMBIT DIE MATERIALIZED! Touch it to roll a wild Squad Fate (1–6)!', 'warn', true);
              }
            }
          }

          // Sync Giant Center Map Vault Chest state from Host!
          if (snap.centerChest) {
            const wasActive = this.centerChest.active;
            this.centerChest.active = Boolean(snap.centerChest.active);
            this.centerChest.isAncient = Boolean(snap.centerChest.isAncient);
            this.centerChest.maxProgress = Number(snap.centerChest.maxProgress) || (this.centerChest.isAncient ? 20.0 : 10.0);
            this.centerChest.radius = Number(snap.centerChest.radius) || (this.centerChest.isAncient ? 24.0 : 15.0);
            this.centerChest.progress = Number(snap.centerChest.progress) || 0;
            this.centerChest.playersInside = Number(snap.centerChest.playersInside) || 0;
            this.centerChest.requiredInside = Number(snap.centerChest.requiredInside) || 2;
            if (this.centerChest.active && !wasActive) {
              if (this.centerChest.isAncient) {
                if (typeof sound !== 'undefined' && typeof sound.playAncientChestSpawn === 'function') sound.playAncientChestSpawn();
                else if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                if (typeof showBossCenterWarning === 'function') {
                  showBossCenterWarning('🏛️👑', 'COLOSSAL ANCIENT CHEST DESCENDED AT CENTER!!', '5× ROYAL VAULT VALUE • 20s CAPTURE • 3× GIANT MONOLITH — GATHER YOUR SQUAD!', 'text-fuchsia-300', 4.0);
                }
              } else {
                if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                if (typeof showBossCenterWarning === 'function') {
                  showBossCenterWarning('🧰💎', 'ROYAL VAULT CHEST SPAWNED AT CENTER!', 'Gather inside the golden circle for 10s for massive Coins & Gems!', 'text-amber-300', 3.2);
                }
              }
            }
          }

          // Sync Shared Elapsed Clock from Host so World Threat & Speedrun clock stay locked!
          if (typeof snap.elapsedMs === 'number' && typeof gameState !== 'undefined' && gameState.started) {
            gameState.startTimeMs = performance.now() - snap.elapsedMs;
            gameState.elapsedMs = snap.elapsedMs;
          }

          // Sync Shared World Event State continuously (timer, active event, sky & ending!)
          if (snap.worldEvent && typeof worldEventState !== 'undefined' && typeof WORLD_EVENTS !== 'undefined') {
            const we = snap.worldEvent;
            const prevId = worldEventState.activeEvent ? worldEventState.activeEvent.id : null;
            worldEventState.timeUntilNext = Number(we.timeUntilNext) || 0;
            worldEventState.remaining = Number(we.remaining) || 0;
            if (we.id && we.id !== prevId) {
              const found = WORLD_EVENTS.find((ev) => ev.id === we.id);
              if (found) {
                worldEventState.activeEvent = found;
                worldEventState.lastEventId = found.id;
                if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(found);
                if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                if (typeof showBossCenterWarning === 'function') {
                  showBossCenterWarning(found.icon, `WORLD EVENT: ${found.name.toUpperCase()}!`, `${found.dangerText}  •  ${found.blessingText}`, 'text-amber-300', 3.8);
                } else if (typeof showToast === 'function') {
                  showToast(`${found.icon} WORLD EVENT: ${found.name.toUpperCase()} — ${found.blessingText}`, 'warn', true);
                }
                if (typeof updateHUD === 'function') updateHUD();
              }
            } else if (!we.id && prevId) {
              const endedName = worldEventState.activeEvent ? worldEventState.activeEvent.name : 'World Event';
              worldEventState.activeEvent = null;
              if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(null);
              const nextWeSec = Math.round(typeof getEffectiveWorldEventInterval === 'function' ? getEffectiveWorldEventInterval() : 90);
              if (typeof showToast === 'function') showToast(`🌤️ ${endedName} ended! Next World Event in ${nextWeSec}s.`, 'info');
              if (typeof updateHUD === 'function') updateHUD();
            }
            if (typeof updateWorldEventUI === 'function') updateWorldEventUI();
          }

          // Sync Shared Coins & Big Coins across the Giant Co-op Map!
          if (Array.isArray(snap.coins) && typeof coinsList !== 'undefined' && typeof spawnCoin === 'function') {
            const coinById = new Map();
            snap.coins.forEach((c) => { if (c && c.netId) coinById.set(c.netId, c); });
            for (let i = coinsList.length - 1; i >= 0; i--) {
              if (!coinById.has(coinsList[i].netId)) {
                if (coinsList[i].mesh && typeof scene !== 'undefined') scene.remove(coinsList[i].mesh);
                coinsList.splice(i, 1);
              }
            }
            const localCoinMap = new Map();
            coinsList.forEach((c) => { if (c && c.netId) localCoinMap.set(c.netId, c); });
            snap.coins.forEach((rc) => {
              if (!rc || !rc.netId) return;
              const existing = localCoinMap.get(rc.netId);
              if (!existing) {
                spawnCoin(Boolean(rc.isBig), { x: rc.x, z: rc.z }, null, rc.netId);
              } else if (Math.hypot(existing.x - rc.x, existing.z - rc.z) > 1.25) {
                existing.x = rc.x;
                existing.z = rc.z;
              }
            });
          }

          // Sync Shared Spawnable Map Blue Diamonds across the Giant Co-op Map!
          if (Array.isArray(snap.diamonds) && typeof mapDiamondsList !== 'undefined' && typeof spawnMapDiamond === 'function') {
            const dmById = new Map();
            snap.diamonds.forEach((d) => { if (d && d.netId) dmById.set(d.netId, d); });
            for (let i = mapDiamondsList.length - 1; i >= 0; i--) {
              if (!dmById.has(mapDiamondsList[i].netId)) {
                if (mapDiamondsList[i].mesh && typeof scene !== 'undefined') scene.remove(mapDiamondsList[i].mesh);
                mapDiamondsList.splice(i, 1);
              }
            }
            const localDmMap = new Map();
            mapDiamondsList.forEach((d) => { if (d && d.netId) localDmMap.set(d.netId, d); });
            snap.diamonds.forEach((rd) => {
              if (!rd || !rd.netId) return;
              const existing = localDmMap.get(rd.netId);
              if (!existing) {
                spawnMapDiamond({ x: rd.x, z: rd.z }, null, rd.netId);
              } else if (Math.hypot(existing.x - rd.x, existing.z - rd.z) > 1.25) {
                existing.x = rd.x;
                existing.z = rd.z;
                if (typeof getTerrainHeight === 'function') existing.baseGroundY = getTerrainHeight(rd.x, rd.z);
              }
            });
          }

          // Sync Shared Power-Ups across the Giant Co-op Map!
          if (Array.isArray(snap.powerups) && typeof powerupsList !== 'undefined' && typeof spawnPowerup === 'function') {
            const puById = new Map();
            snap.powerups.forEach((p) => { if (p && p.netId) puById.set(p.netId, p); });
            for (let i = powerupsList.length - 1; i >= 0; i--) {
              if (!puById.has(powerupsList[i].netId)) {
                if (powerupsList[i].mesh && typeof removeAndDispose === 'function') removeAndDispose(powerupsList[i].mesh);
                powerupsList.splice(i, 1);
              }
            }
            const localPuIds = new Set(powerupsList.map((p) => p.netId));
            snap.powerups.forEach((rp) => {
              if (rp && rp.netId && !localPuIds.has(rp.netId)) {
                spawnPowerup(rp.type, { x: rp.x, z: rp.z }, rp.netId);
              }
            });
          }
        },

        // Smooth 60 FPS Client Enemy & 3-Boss Interpolation, Animation & Local Collision!
        syncClientBossMechanics(bmSnap) {
          if (this.isHost || !bmSnap || typeof bossMechanics === 'undefined' || typeof scene === 'undefined' || !scene) return;
          bossMechanics.hexExposedTimer = Number(bmSnap.hexExposedTimer) || 0;

          // 1. Sync Witch Blood Hex Totems (add / update HP / remove shattered!)
          const snapTotems = Array.isArray(bmSnap.hexTotems) ? bmSnap.hexTotems : [];
          const snapIds = new Set(snapTotems.map((t) => t.id));
          const hadTotems = bossMechanics.hexTotems.length;
          for (let i = bossMechanics.hexTotems.length - 1; i >= 0; i--) {
            const tm = bossMechanics.hexTotems[i];
            if (!snapIds.has(tm.id)) {
              if (tm.mesh && typeof removeAndDispose === 'function') removeAndDispose(tm.mesh);
              if (tm.beams && typeof removeAndDispose === 'function') tm.beams.forEach((b) => removeAndDispose(b));
              bossMechanics.hexTotems.splice(i, 1);
            }
          }
          snapTotems.forEach((st) => {
            const existing = bossMechanics.hexTotems.find((t) => t.id === st.id);
            if (existing) {
              if (existing.hp !== st.hp || existing.maxHp !== st.maxHp) {
                existing.hp = st.hp;
                existing.maxHp = st.maxHp;
                if (typeof updateTotemLabel === 'function' && existing.label) {
                  updateTotemLabel(existing.label, existing.hp, existing.maxHp);
                }
              }
            } else if (typeof createHexTotemEntity === 'function') {
              bossMechanics.hexTotems.push(createHexTotemEntity(st.id, st.x, st.z, st.hp, st.maxHp));
            }
          });
          if (hadTotems === 0 && snapTotems.length > 0) {
            if (typeof sound !== 'undefined' && typeof sound.playHexTotemSpawn === 'function') sound.playHexTotemSpawn();
            if (typeof showBossCenterWarning === 'function') {
              showBossCenterWarning('🔮', `WITCH: ${snapTotems.length} BLOOD HEX TOTEMS!`, '75% Boss Shield active! Break the Magenta Crystals (◆ on Radar)!', 'text-fuchsia-300', 3.8);
            }
            if (typeof showToast === 'function') {
              showToast(`🔮 WITCH SUMMONED ${snapTotems.length} BLOOD HEX TOTEMS! ALL BOSSES HAVE 75% SHIELD — DESTROY THE MAGENTA CRYSTALS (◆ ON RADAR)!`, 'warn', true);
            }
          }

          // 2. Sync Godzilla Golden Sanctuary Dome!
          if (bmSnap.sanctuaryDome) {
            const sd = bmSnap.sanctuaryDome;
            const cur = bossMechanics.sanctuaryDome;
            if (!cur || Math.hypot(cur.x - sd.x, cur.z - sd.z) > 1.0) {
              if (typeof spawnSanctuaryDome === 'function') spawnSanctuaryDome(sd);
            }
          } else if (bossMechanics.sanctuaryDome) {
            if (typeof clearSanctuaryDome === 'function') clearSanctuaryDome();
          }

          // 3. Sync Ghidorah Storm Conduit Runes!
          if (bmSnap.stormConduit) {
            const scSnap = bmSnap.stormConduit;
            if (!bossMechanics.stormConduit) {
              if (typeof spawnGhidorahStormConduit === 'function') spawnGhidorahStormConduit(scSnap);
            } else {
              const curSc = bossMechanics.stormConduit;
              curSc.timer = Number(scSnap.timer) || 0;
              curSc.maxTimer = Number(scSnap.maxTimer) || curSc.maxTimer;
              curSc.cleared = Number(scSnap.cleared) || 0;
              (scSnap.runes || []).forEach((sr, idx) => {
                const lr = curSc.runes[idx];
                if (!lr) return;
                if (lr.active && !sr.active) {
                  lr.active = false;
                  if (lr.mesh && typeof removeAndDispose === 'function') {
                    removeAndDispose(lr.mesh);
                    lr.mesh = null;
                  }
                  if (typeof createShockwaveRing === 'function') createShockwaveRing(lr.x, lr.y + 0.5, lr.z, 0x38bdf8, 8.5);
                }
              });
            }
          } else if (bossMechanics.stormConduit) {
            if (typeof clearStormConduit === 'function') clearStormConduit();
          }
        },

        updateClientEnemiesAndBosses(dt, timeSec) {
          if (this.isHost || this.matchEnded || typeof enemiesList === 'undefined') return;
          if (typeof gameState !== 'undefined' && (!gameState.started || gameState.victory || gameState.gameOver)) return;
          const lerpPos = Math.min(1, dt * 11.5);
          const lerpYaw = Math.min(1, dt * 13.0);

          for (let i = enemiesList.length - 1; i >= 0; i--) {
            const e = enemiesList[i];
            if (e.dragonColCd > 0) e.dragonColCd = Math.max(0, e.dragonColCd - dt);
            if (e.meleeSwingTimer > 0) e.meleeSwingTimer = Math.max(0, e.meleeSwingTimer - dt);

            const prevX = e.x;
            const prevZ = e.z;
            if (typeof e.netTargetX === 'number') {
              const jumpDist = Math.hypot(e.netTargetX - e.x, e.netTargetZ - e.z);
              if (jumpDist > 18) {
                // Blinker teleport snap cleanly
                e.x = e.netTargetX;
                e.z = e.netTargetZ;
              } else {
                e.x = THREE.MathUtils.lerp(e.x, e.netTargetX, lerpPos);
                e.z = THREE.MathUtils.lerp(e.z, e.netTargetZ, lerpPos);
              }
            }
            if (typeof e.netTargetYaw === 'number') {
              let diff = e.netTargetYaw - e.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              e.yaw += diff * lerpYaw;
            }

            const moveSpd = dt > 0.001 ? Math.hypot(e.x - prevX, e.z - prevZ) / dt : 0;
            const isMoving = moveSpd > 0.45 && !e.netStunned;
            const groundY = typeof getTerrainHeight === 'function' ? getTerrainHeight(e.x, e.z) : 0;
            const isFloatMage = typeof isPureSpiritEnemyType === 'function' ? isPureSpiritEnemyType(e.type) : (e.type === 'spirit_fire' || e.type === 'spirit_water' || e.type === 'spirit_lightning');
            const hop = e.netStunned
              ? 0.12
              : (isFloatMage
                ? 0.36 + Math.sin(timeSec * 5.5 + e.phase) * 0.22
                : (isMoving ? Math.abs(Math.sin(timeSec * (e.type === 'orange' ? 5.2 : 8.2) + e.phase)) * 0.14 : 0));

            if (e.mesh) {
              e.mesh.visible = !(e.invisibleTimer > 0);
              e.mesh.position.set(e.x, groundY + hop, e.z);
              e.mesh.rotation.y = e.yaw;

              // Animate legs ONLY when moving (never marching in place!)
              const legL = e.mesh.getObjectByName('legL');
              const legR = e.mesh.getObjectByName('legR');
              const strideAmp = isMoving ? (isFloatMage ? 0.12 : 0.50) : 0;
              if (legL) legL.rotation.x = Math.sin(timeSec * 9 + e.phase) * strideAmp;
              if (legR) legR.rotation.x = -Math.sin(timeSec * 9 + e.phase) * strideAmp;

              const cape = e.mesh.getObjectByName('enemyCape');
              if (cape) cape.rotation.x = 0.18 + Math.sin(timeSec * 6.5 + e.phase) * (isMoving ? 0.12 : 0.04);

              const elRing = e.mesh.getObjectByName('eliteAuraRing');
              if (elRing) elRing.rotation.z = timeSec * 4.5;
              if (typeof animateEnemySpiritAndEliteAura === 'function') animateEnemySpiritAndEliteAura(e, timeSec);

              // Full weapon-arm & elite ring animations on Clients (mirrors Host visuals!)
              const stdArmL = e.mesh.getObjectByName('armL');
              const stdArmR = e.mesh.getObjectByName('armR');
              if (stdArmL && stdArmR) {
                if (e.type === 'chocolate' || e.type === 'spirit_wind') {
                  stdArmL.rotation.x = (e.skillState === 'telegraph' || e.skillState === 'burst') ? -0.42 : -0.16;
                  stdArmR.rotation.x = (e.skillState === 'telegraph' || e.skillState === 'burst') ? -0.35 : (isMoving ? Math.sin(timeSec * 5 + e.phase) * 0.18 : 0);
                } else if (e.type === 'beetle') {
                  stdArmR.rotation.x = e.skillState === 'active' ? -0.52 : (isMoving ? Math.sin(timeSec * 7 + e.phase) * 0.24 : 0);
                  stdArmL.rotation.x = -0.14;
                } else if (isFloatMage || e.type === 'salamander' || e.type === 'spirit_earth') {
                  stdArmR.rotation.x = e.skillState === 'telegraph' ? -0.62 : Math.sin(timeSec * 4.5 + e.phase) * 0.22;
                  stdArmL.rotation.x = e.skillState === 'telegraph' ? -0.45 : -Math.sin(timeSec * 4.5 + e.phase) * 0.20;
                } else {
                  const wSpd = (e.skillState === 'active' || e.skillState === 'burst') ? 18 : 8.5;
                  const wAmp = isMoving ? 0.34 : 0.08;
                  stdArmR.rotation.x = Math.sin(timeSec * wSpd + e.phase) * wAmp;
                  stdArmL.rotation.x = -Math.sin(timeSec * wSpd + e.phase) * (wAmp * 0.65);
                }
              }
              if (e.type === 'phantom') {
                const ring = e.mesh.getObjectByName('phantomRing');
                if (ring) ring.rotation.z = timeSec * 5.4;
              } else if (e.type === 'black') {
                const ring = e.mesh.getObjectByName('blackRing');
                if (ring) ring.rotation.z = -timeSec * 7.5;
              } else if (e.type === 'orange') {
                const armL = e.mesh.getObjectByName('orangeArmL');
                const armR = e.mesh.getObjectByName('orangeArmR');
                const swingAmp = isMoving ? 0.42 : 0.12;
                if (armL) armL.rotation.x = Math.sin(timeSec * 8 + e.phase) * swingAmp;
                if (armR) armR.rotation.x = -Math.sin(timeSec * 8 + e.phase) * swingAmp;
              } else if (e.type === 'crimson') {
                const ring = e.mesh.getObjectByName('crimsonRing');
                if (ring) ring.rotation.z = timeSec * 6.5;
                const swL = e.mesh.getObjectByName('crimsonSwordL');
                const swR = e.mesh.getObjectByName('crimsonSwordR');
                const slAmp = isMoving ? 0.45 : 0.14;
                if (swL) swL.rotation.x = Math.sin(timeSec * 10 + e.phase) * slAmp;
                if (swR) swR.rotation.x = -Math.sin(timeSec * 10 + e.phase) * slAmp;
              }

              if (e.hitFlash > 0) {
                e.hitFlash -= dt;
                e.mesh.scale.setScalar(e.baseScale * 1.14);
              } else {
                e.mesh.scale.setScalar(e.baseScale);
              }
            }

            // Local Client Collision with Host-Synced Enemy (Dragon Slam + Taking Melee Damage!)
            if (typeof player !== 'undefined' && !gameState.gameOver && !gameState.victory && !this.myDowned) {
              const ldx = player.x - e.x;
              const ldz = player.z - e.z;
              const ldist = Math.hypot(ldx, ldz);
              const baseHitR = e.type === 'orange' ? 2.15 : (e.type === 'crimson' ? 2.0 : 1.7);
              const hitRadius = (gameState.isDragon ? 3.3 : baseHitR) * Math.min(1.50, e.baseScale);

              if (ldist < hitRadius && !e.netStunned) {
                if (gameState.isDragon && e.dragonColCd <= 0 && typeof getDragonCollisionDamage === 'function') {
                  e.dragonColCd = 0.50;
                  const colDmg = getDragonCollisionDamage();
                  const rnx = -ldx / (ldist || 1);
                  const rnz = -ldz / (ldist || 1);
                  if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
                  if (typeof createParticleBurst === 'function') createParticleBurst(e.x, groundY + 1.4, e.z, 0xf97316, 10, 1.1);
                  if (typeof damageEnemy === 'function') damageEnemy(e, i, colDmg, rnx * 1.5, rnz * 1.5, { fromPlayer: true, isCollision: true });
                }

                const canStrike = e.type === 'orange'
                  ? (e.meleeSwingTimer <= 0 && player.invulnTimer <= 0.35)
                  : (player.invulnTimer <= 0);
                if (canStrike) {
                  const nx = ldx / (ldist || 1);
                  const nz = ldz / (ldist || 1);
                  if (e.type === 'orange') e.meleeSwingTimer = 0.37;
                  if (gameState.isDragon && typeof hurtDragonByEnemy === 'function') {
                    hurtDragonByEnemy(e.type, false, e, nx, nz, { invulnSec: 0.75, knockForce: 9 });
                  } else if (typeof getEnemyCoinDamage === 'function' && typeof modifyCoins === 'function') {
                    const bHit = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : { invulnBonus: 0, basicDmgRed: 0, strongDmgRed: 0 };
                    const dmgInfo = getEnemyCoinDamage(e.type, false, e);
                    let tierRed = 0;
                    if (e.tier === 'basic' && bHit.basicDmgRed > 0) tierRed = bHit.basicDmgRed;
                    else if (e.tier === 'strong' && bHit.strongDmgRed > 0) tierRed = bHit.strongDmgRed;
                    let coinLoss = tierRed > 0 ? Math.max(1, Math.round(dmgInfo.total * (1 - tierRed))) : dmgInfo.total;
                    coinLoss = typeof tryTriggerIronAegis === 'function' ? tryTriggerIronAegis(coinLoss).amount : coinLoss;
                    if (typeof recordClassProgress === 'function') recordClassProgress('damage_taken', coinLoss);
                    this.recordMyStat('damageTaken', coinLoss);
                    player.invulnTimer = 1.05 + (bHit.invulnBonus || 0);
                    player.vx += nx * 13;
                    player.vz += nz * 13;
                    if (typeof triggerScreenShake === 'function') triggerScreenShake(0.65, true);
                    if (typeof sound.playPlayerHurt === 'function') sound.playPlayerHurt();
                    modifyCoins(-coinLoss);
                    if (typeof spawnFloatingPopup === 'function') {
                      spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.0, player.z), `-${coinLoss} 🪙 OUCH!`, '#fb7185');
                    }
                  }
                  if (e.type === 'salamander' && !gameState.gameOver && typeof applyPoison === 'function') {
                    applyPoison(gameState.isDragon ? 6.0 : 9.0);
                  }
                }
              }
            }
          }

          // Smooth 60 FPS Boss Interpolation, Animations & Local Beam/Contact Collision on Clients!
          const smoothBoss = (bRef, yOff) => {
            if (!bRef || !bRef.active || !bRef.group) return;
            if (typeof bRef.netTargetX === 'number') {
              bRef.x = THREE.MathUtils.lerp(bRef.x, bRef.netTargetX, lerpPos);
              bRef.z = THREE.MathUtils.lerp(bRef.z, bRef.netTargetZ, lerpPos);
            }
            if (typeof bRef.netTargetYaw === 'number') {
              let d = bRef.netTargetYaw - bRef.yaw;
              while (d > Math.PI) d -= Math.PI * 2;
              while (d < -Math.PI) d += Math.PI * 2;
              bRef.yaw += d * lerpYaw;
            }
            const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(bRef.x, bRef.z) : 0;
            bRef.y = gy + yOff;
            bRef.group.position.set(bRef.x, bRef.y, bRef.z);
            bRef.group.rotation.y = bRef.yaw;
            if (bRef.hitFlash > 0) bRef.hitFlash = Math.max(0, bRef.hitFlash - dt);
            if (bRef.stateTimer > 0 && (bRef.state === 'ult_charge' || bRef.state === 'stunned' || bRef.state === 'leap_charge')) {
              bRef.stateTimer = Math.max(0, bRef.stateTimer - dt);
            }
          };

          if (typeof witchBoss !== 'undefined' && witchBoss.active) {
            smoothBoss(witchBoss, 1.6 + Math.sin(timeSec * 5.2) * 0.55);
            if (witchBoss.auraRing) witchBoss.auraRing.rotation.z = timeSec * 4.5;
            if (witchBoss.runesGroup && witchBoss.runesGroup.visible) witchBoss.runesGroup.rotation.y = -timeSec * 3.2;
            if (witchBoss.staffGroup) witchBoss.staffGroup.rotation.y = timeSec * 2.2;
            if (witchBoss.dragonColCd > 0) witchBoss.dragonColCd = Math.max(0, witchBoss.dragonColCd - dt);
            if (typeof player !== 'undefined' && !this.myDowned && gameState.isDragon && Math.hypot(player.x - witchBoss.x, player.z - witchBoss.z) < 5.6 && witchBoss.dragonColCd <= 0) {
              witchBoss.dragonColCd = 0.75;
              if (typeof getDragonCollisionDamage === 'function' && typeof applyDamageToFinalBoss === 'function') {
                if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
                applyDamageToFinalBoss('witch', getDragonCollisionDamage(), { label: '🐉 SLAM', color: '#f472b6', fxColor: 0xf472b6, fromPlayer: true });
              }
            }
          }
          if (typeof boss !== 'undefined' && boss.active) {
            smoothBoss(boss, boss.state === 'leap_air' ? (boss._leapArcH || 0) : 0);
            if (boss.legs && boss.legs.length >= 2) {
              boss.legs[0].rotation.x = Math.sin(timeSec * 8) * 0.35;
              boss.legs[1].rotation.x = -Math.sin(timeSec * 8) * 0.35;
            }
            if (boss.tail) boss.tail.rotation.y = Math.sin(timeSec * 5.5) * 0.42;
            if (boss.state === 'ult_charge' && boss.ultDomeMesh && boss.ultDomeMesh.visible) {
              const isExtC = typeof isExtremeMode === 'function' && isExtremeMode();
              const baseUltC = boss.phase === 3 ? 3.1 : (boss.phase === 2 ? 4.0 : 4.5);
              const ultDurC = Math.max(2.6, baseUltC - (isExtC ? 0.5 : 0));
              const progC = Math.max(0, Math.min(1, 1 - (boss.stateTimer || 0) / ultDurC));
              boss.group.rotation.x = -0.18 + Math.sin(timeSec * 26) * 0.035;
              boss.group.rotation.z = Math.sin(timeSec * 34) * 0.045;
              const fillC = boss.ultDomeMesh.getObjectByName('ultFillCircle');
              const coreC = boss.ultDomeMesh.getObjectByName('ultCoreSphere');
              if (fillC) { fillC.scale.setScalar(0.15 + progC * 0.85); fillC.material.opacity = 0.18 + progC * 0.38; }
              if (coreC) { coreC.rotation.y = timeSec * 6.5; coreC.rotation.x = timeSec * 4.5; coreC.scale.setScalar(0.9 + progC * 1.6); }
            } else if (boss.state === 'stunned' && boss.stunVisualGroup && boss.stunVisualGroup.visible) {
              boss.group.rotation.x = 0.28 + Math.sin(timeSec * 36) * 0.035;
              boss.group.rotation.z = Math.sin(timeSec * 46) * 0.085;
              boss.stunVisualGroup.rotation.y = timeSec * 5.8;
            } else if (boss.group) {
              boss.group.rotation.x = 0;
              boss.group.rotation.z = 0;
            }
            if (boss.beamHitCooldown > 0) boss.beamHitCooldown -= dt;
            if (boss.dragonColCd > 0) boss.dragonColCd = Math.max(0, boss.dragonColCd - dt);
            if (typeof player !== 'undefined' && !this.myDowned && !gameState.gameOver && !gameState.victory) {
              const ldx = player.x - boss.x, ldz = player.z - boss.z;
              const ldist = Math.hypot(ldx, ldz) || 1;
              if (boss.beamMesh && boss.beamMesh.visible) {
                const bx = Math.sin(boss.yaw), bz = Math.cos(boss.yaw);
                const proj = ldx * bx + ldz * bz;
                if (proj > 2 && proj < 76 && Math.abs(ldx * bz - ldz * bx) < 5.2 && boss.beamHitCooldown <= 0) {
                  boss.beamHitCooldown = 0.44;
                  if (typeof hurtDragonByBoss === 'function') hurtDragonByBoss(boss.phase === 3 ? 52 : 34, bx, bz, "Incinerated by Godzilla's Atomic Breath!");
                }
              }
              if (ldist < 7.2) {
                const nx = ldx / ldist, nz = ldz / ldist;
                if (gameState.isDragon && boss.dragonColCd <= 0 && typeof getDragonCollisionDamage === 'function' && typeof applyDamageToFinalBoss === 'function') {
                  boss.dragonColCd = 0.75;
                  if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
                  applyDamageToFinalBoss('godzilla', getDragonCollisionDamage(), { label: '🐉 SLAM', color: '#fb923c', fxColor: 0xf97316, fromPlayer: true });
                }
                if (boss.state !== 'stunned' && typeof hurtDragonByBoss === 'function') {
                  hurtDragonByBoss(boss.phase === 3 ? 42 : (boss.phase === 2 ? 30 : 22), nx, nz, 'Trampled by Final Boss Godzilla!');
                }
              }
            }
          }
          if (typeof ghidorahBoss !== 'undefined' && ghidorahBoss.active) {
            smoothBoss(ghidorahBoss, 2.6 + Math.sin(timeSec * 3.5) * 0.8);
            if (ghidorahBoss.wings) {
              const wf = Math.sin(timeSec * 7.5);
              ghidorahBoss.wings.forEach((w) => {
                if (w && w.pivot) w.pivot.rotation.z = w.side * (0.28 + wf * 0.48);
              });
            }
            if (ghidorahBoss.elementRig && ghidorahBoss.elementRig.visible) ghidorahBoss.elementRig.rotation.y = timeSec * 2.2;
            if (ghidorahBoss.beamHitCooldown > 0) ghidorahBoss.beamHitCooldown -= dt;
            if (ghidorahBoss.dragonColCd > 0) ghidorahBoss.dragonColCd = Math.max(0, ghidorahBoss.dragonColCd - dt);
            if (typeof player !== 'undefined' && !this.myDowned && !gameState.gameOver && !gameState.victory) {
              const ldx = player.x - ghidorahBoss.x, ldz = player.z - ghidorahBoss.z;
              const ldist = Math.hypot(ldx, ldz) || 1;
              if (ghidorahBoss.beams && ghidorahBoss.beams[0] && ghidorahBoss.beams[0].visible) {
                const bx = Math.sin(ghidorahBoss.yaw), bz = Math.cos(ghidorahBoss.yaw);
                const proj = ldx * bx + ldz * bz;
                if (proj > 2 && proj < 74 && Math.abs(ldx * bz - ldz * bx) < 6.4 && ghidorahBoss.beamHitCooldown <= 0) {
                  ghidorahBoss.beamHitCooldown = 0.48;
                  if (typeof applyGhidorahAttackEffects === 'function') applyGhidorahAttackEffects(30, bx, bz, "Vaporized by King Ghidorah's Triple Gravity Lasers!");
                }
              }
              if (ldist < 8.4) {
                const nx = ldx / ldist, nz = ldz / ldist;
                if (gameState.isDragon && ghidorahBoss.dragonColCd <= 0 && typeof getDragonCollisionDamage === 'function' && typeof applyDamageToFinalBoss === 'function') {
                  ghidorahBoss.dragonColCd = 0.75;
                  if (typeof sound.playDragonSlam === 'function') sound.playDragonSlam();
                  applyDamageToFinalBoss('ghidorah', getDragonCollisionDamage(), { label: '🐉 SLAM', color: '#fde047', fxColor: 0xfacc15, fromPlayer: true });
                }
                if (typeof applyGhidorahAttackEffects === 'function') {
                  applyGhidorahAttackEffects(ghidorahBoss.phase === 3 ? 34 : 24, nx, nz, 'Crushed by King Ghidorah in Mid-Air Collision!');
                }
              }
            }
          }
        },

        applyRemoteEnemyProjectile(p) {
          if (this.isHost || !p || typeof window.spawnEnemyProjectile !== 'function') return;
          window.spawnEnemyProjectile(p.kind, p.x, p.y, p.z, p.dirX, p.dirZ, p.speed, { elementId: p.elementId || null, _fromNetwork: true });
        },

        applyRemoteGroundHazard(hz) {
          if (this.isHost || !hz || typeof window.spawnGroundHazard !== 'function') return;
          window.spawnGroundHazard(Object.assign({}, hz, { _fromNetwork: true }));
        },

        handleHostPickupCoin(netId) {
          if (!this.isHost || !netId || typeof coinsList === 'undefined') return;
          const idx = coinsList.findIndex((c) => c.netId === netId);
          if (idx >= 0) {
            if (coinsList[idx].mesh && typeof scene !== 'undefined') scene.remove(coinsList[idx].mesh);
            coinsList.splice(idx, 1);
          }
        },

        handleHostPickupDiamond(netId) {
          if (!this.isHost || !netId || typeof mapDiamondsList === 'undefined') return;
          const idx = mapDiamondsList.findIndex((d) => d.netId === netId);
          if (idx >= 0) {
            if (mapDiamondsList[idx].mesh && typeof scene !== 'undefined') scene.remove(mapDiamondsList[idx].mesh);
            mapDiamondsList.splice(idx, 1);
          }
        },

        handleHostPickupPowerup(netId) {
          if (!this.isHost || !netId || typeof powerupsList === 'undefined') return;
          const idx = powerupsList.findIndex((p) => p.netId === netId);
          if (idx >= 0) {
            if (powerupsList[idx].mesh && typeof removeAndDispose === 'function') removeAndDispose(powerupsList[idx].mesh);
            powerupsList.splice(idx, 1);
          }
        },

        handleHostCursePortalsRequest(pid, msg) {
          if (!this.isHost || !msg || !Array.isArray(msg.portals) || typeof spawnGroundHazard !== 'function') return;
          if (this.matchEnded || (typeof gameState !== 'undefined' && (!gameState.started || gameState.gameOver || gameState.victory))) return;
          const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 8;
          const safeList = msg.portals.slice(0, 40);
          safeList.forEach((pCfg) => {
            if (!pCfg || typeof pCfg !== 'object') return;
            const sType = pCfg.summonType === 'crimson' ? 'crimson' : 'salamander';
            const px = Math.max(-bound, Math.min(bound, Number(pCfg.x) || 0));
            const pz = Math.max(-bound, Math.min(bound, Number(pCfg.z) || 0));
            const dur = Math.max(1.5, Math.min(6.0, Number(pCfg.duration) || 2.5));
            spawnGroundHazard({
              kind: 'curse_portal',
              x: px,
              z: pz,
              radius: 3.4,
              duration: dur,
              colorHex: sType === 'crimson' ? 0xdc2626 : 0xa3e635,
              summonType: sType
            });
          });
          const pName = (this.players[pid] && this.players[pid].name) ? this.players[pid].name : 'A teammate';
          if (safeList.length > 0 && typeof showToast === 'function') {
            showToast(`⚠️ ${pName}'s Cursed Gacha Rift opened (${safeList.length} portal${safeList.length > 1 ? 's' : ''})!`, 'warn');
          }
        },

        handleHostGachaSummon(pid, msg) {
          if (!this.isHost || !msg) return;
          const t = msg.enemyType === 'crimson' ? 'crimson' : 'salamander';
          const bound = (typeof WORLD_HALF !== 'undefined' ? WORLD_HALF : 98) - 8;
          let sx, sz;
          if (msg.exactPos) {
            sx = Math.max(-bound, Math.min(bound, Number(msg.x) || 0));
            sz = Math.max(-bound, Math.min(bound, Number(msg.z) || 0));
          } else {
            const ang = Math.random() * Math.PI * 2;
            sx = Math.max(-bound, Math.min(bound, (Number(msg.x) || 0) + Math.cos(ang) * 24));
            sz = Math.max(-bound, Math.min(bound, (Number(msg.z) || 0) + Math.sin(ang) * 24));
          }
          if (typeof forceSpawnGachaSpecialEnemy === 'function') {
            forceSpawnGachaSpecialEnemy(t, sx, sz);
          } else if (typeof spawnEnemy === 'function') {
            const lvl = (typeof rollEnemySpawnLevel === 'function') ? rollEnemySpawnLevel(true) : 3;
            const spawned = spawnEnemy(t, { x: sx, z: sz }, lvl, true, false, false);
            if (spawned) spawned.skillCooldown = Math.max(spawned.skillCooldown || 1.6, 1.6);
          }
          this.broadcastWorldSnapshot();
        },

        applyRemoteAoeFx(msg) {
          if (this.isHost || !msg) return;
          const gx = Number(msg.x) || 0;
          const gz = Number(msg.z) || 0;
          const gy = typeof getTerrainHeight === 'function' ? getTerrainHeight(gx, gz) : 0;
          if (msg.kind === 'water_fan') {
            const yaw = Number(msg.yaw) || 0;
            const rad = Number(msg.radius) || 13.5;
            if (typeof sound !== 'undefined' && typeof sound.playWaterWave === 'function') sound.playWaterWave();
            if (typeof createShockwaveRing === 'function') {
              createShockwaveRing(gx + Math.sin(yaw) * 5.5, gy + 0.4, gz + Math.cos(yaw) * 5.5, 0x0ea5e9, 7.5);
            }
            if (typeof player !== 'undefined' && !this.myDowned && !gameState.gameOver && !gameState.victory) {
              const ldx = player.x - gx, ldz = player.z - gz;
              const ldist = Math.hypot(ldx, ldz);
              let diff = Math.atan2(ldx, ldz) - yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (ldist <= rad + 1.5 && (ldist < 3.2 || Math.abs(diff) <= 0.70) && player.invulnTimer <= 0) {
                const nx = ldx / (ldist || 1), nz = ldz / (ldist || 1);
                if (gameState.isDragon && typeof hurtDragonByEnemy === 'function') {
                  hurtDragonByEnemy('spirit_water', true, null, nx, nz, { label: '💧 TIDAL FAN!' });
                } else if (typeof getEnemyCoinDamage === 'function' && typeof modifyCoins === 'function') {
                  const bW = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : { invulnBonus: 0 };
                  player.invulnTimer = 0.85 + (bW.invulnBonus || 0);
                  const rawLoss = getEnemyCoinDamage('spirit_water', true, null).total;
                  const loss = typeof tryTriggerIronAegis === 'function' ? tryTriggerIronAegis(rawLoss).amount : rawLoss;
                  if (typeof recordClassProgress === 'function') recordClassProgress('damage_taken', loss);
                  this.recordMyStat('damageTaken', loss);
                  modifyCoins(-loss);
                  player.vx += nx * 13;
                  player.vz += nz * 13;
                  if (typeof triggerScreenShake === 'function') triggerScreenShake(0.65, true);
                  if (typeof sound.playPlayerHurt === 'function') sound.playPlayerHurt();
                  if (typeof spawnFloatingPopup === 'function') {
                    spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 2.0, player.z), `💧 -${loss} 🪙 TIDAL WAVE!`, '#7dd3fc');
                  }
                }
              }
            }
          } else if (msg.kind === 'boss_blast') {
            const rad = Number(msg.radius) || 28;
            if (typeof createShockwaveRing === 'function') createShockwaveRing(gx, gy + 0.6, gz, msg.colorHex || 0xf43f5e, rad);
            if (typeof createParticleBurst === 'function') createParticleBurst(gx, gy + 2.0, gz, msg.colorHex || 0xf97316, 28, 2.2);
            if (typeof sound !== 'undefined' && typeof sound.playBossRoar === 'function') sound.playBossRoar();
            if (typeof player !== 'undefined' && !this.myDowned && !gameState.gameOver && !gameState.victory) {
              const sheltered = Boolean(
                msg.isAtomicExtinction &&
                typeof bossMechanics !== 'undefined' &&
                bossMechanics.sanctuaryDome &&
                Math.hypot(player.x - bossMechanics.sanctuaryDome.x, player.z - bossMechanics.sanctuaryDome.z) <= bossMechanics.sanctuaryDome.radius + 1.5
              );
              if (sheltered) {
                if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
                player.counterSurgeTimer = Math.max(player.counterSurgeTimer || 0, 5.0);
                const bonusHeal = (gameState.isDragon && typeof healDragonHp === 'function') ? healDragonHp(10, { ignoreGrievous: true }) : 0;
                if (typeof createShockwaveRing === 'function') createShockwaveRing(player.x, player.y + 0.6, player.z, 0xfde047, 15);
                if (typeof spawnFloatingPopup === 'function') {
                  spawnFloatingPopup(new THREE.Vector3(player.x, player.y + (gameState.isDragon ? 5.8 : 2.6), player.z), bonusHeal > 0 ? `🛡️ SANCTUARY SAVED! ⚡ +40% DMG (+${Math.round(bonusHeal)} HP)!` : '🛡️ SANCTUARY SAVED! ⚡ +40% DMG!', '#fde047');
                }
                if (typeof showToast === 'function') showToast('🛡️ SANCTUARY DOME BLOCKED ATOMIC EXTINCTION! ⚡ 5s COUNTER-SURGE (+40% DMG)!', 'success', true);
              } else {
                const ldx = player.x - gx, ldz = player.z - gz;
                const ldist = Math.hypot(ldx, ldz);
                if (ldist < rad) {
                  const nx = ldx / (ldist || 1), nz = ldz / (ldist || 1);
                  if (typeof hurtDragonByBoss === 'function') {
                    hurtDragonByBoss(Number(msg.dmgDragon) || 40, nx, nz, msg.reason || 'Hit by Boss AoE!', { ignoreInvuln: Boolean(msg.ignoreInvuln) });
                  }
                }
              }
            }
            if (msg.isAtomicExtinction && typeof clearSanctuaryDome === 'function') clearSanctuaryDome();
          }
        },

        applyRemoteWorldEvent(msg) {
          if (this.isHost || !msg || typeof worldEventState === 'undefined' || typeof WORLD_EVENTS === 'undefined') return;
          const ev = WORLD_EVENTS.find((e) => e.id === msg.eventId);
          if (!ev) return;
          worldEventState.activeEvent = ev;
          worldEventState.lastEventId = ev.id;
          worldEventState.remaining = Number(msg.duration) || WORLD_EVENT_DURATION;
          worldEventState.strikeAccum = 1.6;
          if (typeof applyWorldEventAtmosphere === 'function') applyWorldEventAtmosphere(ev);
          if (typeof sound !== 'undefined' && typeof sound.playAscension === 'function') sound.playAscension();
          if (typeof showToast === 'function') {
            showToast(`${ev.icon} WORLD EVENT: ${ev.name.toUpperCase()} (${WORLD_EVENT_DURATION}s) — ${ev.blessingText}`, 'warn', true);
          }
          if (typeof updateWorldEventUI === 'function') updateWorldEventUI();
          if (typeof updateHUD === 'function') updateHUD();
        },

        buildEnemyKillRewardPayload(en, killerId) {
          const tier = typeof getEnemyTier === 'function' ? getEnemyTier(en.type) : 'basic';
          const expTable = {
            slime: 16, chocolate: 22, beetle: 28, phantom: 48, orange: 62, black: 54,
            spirit_fire: 46, spirit_water: 48, spirit_wind: 44, spirit_earth: 52, spirit_lightning: 46,
            salamander: 58, crimson: 74
          };
          const expReward = Math.round(((expTable[en.type] || 20) + (en.level || 1) * 8) * (en.isOverleveled ? 1.65 : 1.0) * (en.eliteId ? 1.25 : 1.0));
          return {
            type: 'coop_enemy_dead',
            netId: en.netId,
            enemyType: en.type,
            tier,
            killerId,
            coins: 0, // Physical ground coins already spawn & sync on the map (prevents coin double-dipping!)
            gems: 0,  // Strictly 1 physical collectible Gem spawns & syncs on the map per enemy kill!
            exp: expReward
          };
        },

        applyRemoteEnemyDead(deadMsg) {
          if (!deadMsg || !deadMsg.netId || !this.runLaunched || this.matchEnded || typeof enemiesList === 'undefined') return;
          const idx = enemiesList.findIndex((e) => e.netId === deadMsg.netId);
          if (idx >= 0) {
            const en = enemiesList[idx];
            if (typeof createParticleBurst === 'function') {
              createParticleBurst(en.x, (typeof getTerrainHeight === 'function' ? getTerrainHeight(en.x, en.z) : 0) + 1.2, en.z, 0xfde047, 14, 1.2);
            }
            if (en.mesh && typeof removeAndDispose === 'function') removeAndDispose(en.mesh);
            enemiesList.splice(idx, 1);
          }
          if (deadMsg.killerId === this.myId) {
            const b = typeof getEquipmentBonuses === 'function' ? getEquipmentBonuses() : {};
            const tier = deadMsg.tier || (deadMsg.enemyType && typeof getEnemyTier === 'function' ? getEnemyTier(deadMsg.enemyType) : 'basic');
            let gemGain = Number(deadMsg.gems) || 0;
            if (b.killBonusGem > 0) gemGain += b.killBonusGem;
            if (b.killBonusGemChance > 0 && Math.random() < b.killBonusGemChance) gemGain += 1;
            if ((tier === 'strong' || tier === 'special') && b.strongKillBonusBigCoin > 0) gemGain += 1;
            if (gemGain > 0 && typeof modifyGems === 'function') modifyGems(gemGain);

            let bonusCoins = Number(deadMsg.coins) || 0;
            if (b.hadesKillCoins > 0) bonusCoins += b.hadesKillCoins;
            if (tier === 'basic' && b.basicKillBonusCoins > 0) bonusCoins += b.basicKillBonusCoins;
            if (bonusCoins > 0 && typeof modifyCoins === 'function') modifyCoins(bonusCoins);

            if (typeof player !== 'undefined') {
              if (b.frenzyOnKillSec > 0) player.frenzyTimer = Math.max(player.frenzyTimer || 0, b.frenzyOnKillSec);
              if (tier === 'basic' && b.killSpeedBurst > 0) player.killSpeedTimer = Math.max(player.killSpeedTimer || 0, b.killSpeedBurst);
            }

            if (deadMsg.exp && typeof gainPlayerExp === 'function') gainPlayerExp(deadMsg.exp);
            if (typeof recordClassProgress === 'function') recordClassProgress('kills', 1);
            if (deadMsg.enemyType && typeof grantEnemyKillMaterials === 'function') {
              const matDrop = grantEnemyKillMaterials(deadMsg.enemyType, b.doubleMatChance || 0);
              if (matDrop && typeof spawnFloatingPopup === 'function' && typeof player !== 'undefined') {
                spawnFloatingPopup(
                  new THREE.Vector3(player.x, player.y + 2.4, player.z),
                  `+${matDrop.qty} ${matDrop.mat.icon} ${matDrop.mat.shortName} • +${matDrop.qty} ${matDrop.orb.icon}`,
                  '#fdba74'
                );
              }
            }
          }
        },

        handleHostEnemyDamageRequest(clientPid, msg) {
          if (!this.isHost || !msg || !msg.netId || typeof enemiesList === 'undefined') return;
          const idx = enemiesList.findIndex((e) => e.netId === msg.netId);
          if (idx < 0) return;
          const en = enemiesList[idx];
          const prevLen = enemiesList.length;
          if (typeof damageEnemy === 'function') {
            damageEnemy(en, idx, Number(msg.dmg) || 1, Number(msg.knockX) || 0, Number(msg.knockZ) || 0, {
              fromPlayer: true,
              isDot: Boolean(msg.isDot),
              isCrit: Boolean(msg.isCrit),
              isDragonAttack: Boolean(msg.isDragonAttack),
              elementId: msg.elementId || null,
              preScaled: Boolean(msg.preScaled),
              stunSec: Number(msg.stunSec) || 0,
              slowSec: Number(msg.slowSec) || 0,
              poisonDps: Number(msg.poisonDps) || 0,
              burnDps: Number(msg.burnDps) || 0,
              executePct: Number(msg.executePct) || 0,
              _fromNetwork: true,
              _coopCreditPeerId: clientPid
            });
          }
          if (enemiesList.length < prevLen) {
            const kStat = this.ensurePeerStats(clientPid);
            if (kStat) kStat.kills = (kStat.kills || 0) + 1;
            const deadPayload = this.buildEnemyKillRewardPayload(en, clientPid);
            this.broadcast(deadPayload);
            this.applyRemoteEnemyDead(deadPayload);
          }
          else {
            // Send lightweight single-enemy HP update instead of full-map snapshot (ZERO whole-map twitching!)
            this.broadcast({
              type: 'coop_enemy_hit',
              netId: en.netId,
              hp: Math.max(0, Math.ceil(en.hp)),
              maxHp: en.maxHp
            });
          }
        },

        handleHostBossDamageRequest(clientPid, msg) {
          if (!this.isHost || !msg || typeof applyDamageToFinalBoss !== 'function') return;
          // Client already applied its own Class/Gear/Pantheon boss multipliers — pass 1:1 raw damage fairly!
          const fairRaw = Math.max(1, Number(msg.rawDmg) || 1);
          const dealt = applyDamageToFinalBoss(msg.bossKey || 'godzilla', fairRaw, {
            fromPlayer: true,
            isUltimate: Boolean(msg.isUltimate),
            isDot: Boolean(msg.isDot),
            ignoreHexShield: Boolean(msg.ignoreHexShield),
            hexPiercePct: Number(msg.hexPiercePct) || 0,
            label: msg.label || '',
            elementId: msg.elementId || null,
            _fromNetwork: true,
            _coopCreditPeerId: clientPid
          });
          const st = this.ensurePeerStats(clientPid);
          if (st) st.bossDmg = (st.bossDmg || 0) + (Number(dealt) || Number(msg.rawDmg) || 0);
          this.broadcastWorldSnapshot();
        },

        drawTeammatesOnRadar(ctx, cx, cy, maxR, toRadar) {
          if (!this.isCoop) return;
          const nowT = performance.now() * 0.001;
          const rs = Math.max(1, ((ctx && ctx.canvas && ctx.canvas.width) ? ctx.canvas.width : 128) / 128) * 0.85;

          // 1. Giant Center Map Royal Vault Chest marker (pulsing gold square, clamped to edge if far!)
          if (this.centerChest && this.centerChest.active) {
            const cp = toRadar(this.centerChest.x, this.centerChest.z);
            const cs = cp.dist > maxR ? maxR / cp.dist : 1;
            const bx = cx + cp.rx * cs;
            const by = cy + cp.ry * cs;
            const isAncR = Boolean(this.centerChest.isAncient);
            const pulse = (isAncR ? 7.8 : 5.2) + Math.sin(nowT * (isAncR ? 11 : 8)) * (isAncR ? 2.0 : 1.4);
            ctx.fillStyle = isAncR ? '#e879f9' : '#facc15';
            ctx.strokeStyle = isAncR ? '#fde047' : '#ffffff';
            ctx.lineWidth = isAncR ? 2.8 : 2;
            ctx.fillRect(bx - pulse, by - pulse, pulse * 2, pulse * 2);
            ctx.strokeRect(bx - pulse, by - pulse, pulse * 2, pulse * 2);
          }

          // 1B. Cursed Gambit Die Marker on Minimap (pulsing magenta-gold diamond!)
          if (this.gambitDie && this.gambitDie.active) {
            const gp = toRadar(this.gambitDie.x, this.gambitDie.z);
            const gs = gp.dist > maxR ? maxR / gp.dist : 1;
            const gx = cx + gp.rx * gs;
            const gy = cy + gp.ry * gs;
            const sz = 5.4 + Math.sin(nowT * 10) * 1.4;
            ctx.fillStyle = '#e879f9';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx, gy - sz);
            ctx.lineTo(gx + sz, gy);
            ctx.lineTo(gx, gy + sz);
            ctx.lineTo(gx - sz, gy);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // 2. Active World Ping Beacons on Minimap (pulsing rings!)
          for (const wp of this.worldPings) {
            const pp = toRadar(wp.x, wp.z);
            const ps = pp.dist > maxR ? maxR / pp.dist : 1;
            const px = cx + pp.rx * ps;
            const py = cy + pp.ry * ps;
            const pr = 4.5 + ((nowT * 14) % 7);
            ctx.strokeStyle = wp.color || '#fde047';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 3. Remote Teammates with crisp P1-P4 Badges (clamped to rim if far!)
          Object.entries(this.remoteAvatars).forEach(([pid, av]) => {
            const pInfo = this.players[pid];
            if (!pInfo) return;
            const tag = this.getPlayerSlotTag(pid);
            const p = toRadar(av.x, av.z);
            const clamped = p.dist > maxR;
            const s = clamped ? maxR / p.dist : 1;
            const tx = cx + p.rx * s;
            const ty = cy + p.ry * s;
            const isD = Boolean(pInfo.downed);

            if (isD) {
              ctx.fillStyle = '#10b981';
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2.2 * rs;
              ctx.beginPath();
              ctx.arc(tx, ty, 6.0 * rs, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.9 * rs;
              ctx.beginPath();
              ctx.moveTo(tx - 3.2 * rs, ty); ctx.lineTo(tx + 3.2 * rs, ty);
              ctx.moveTo(tx, ty - 3.2 * rs); ctx.lineTo(tx, ty + 3.2 * rs);
              ctx.stroke();
            } else {
              ctx.fillStyle = av.colorHex || '#38bdf8';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.9 * rs;
              ctx.beginPath();
              ctx.arc(tx, ty, 5.0 * rs, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }

            // Crisp P1-P4 label nudged slightly inward so rim tags never clip
            const nudge = clamped ? 0.78 : 1.0;
            const lx = cx + p.rx * s * nudge;
            const ly = (cy + p.ry * s * nudge) - 10.5 * rs;
            const fSz = Math.round(9.5 * rs);
            ctx.font = `900 ${fSz}px Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.fillRect(lx - 11 * rs, ly - 6 * rs, 22 * rs, 12 * rs);
            ctx.fillStyle = isD ? '#4ade80' : (av.colorHex || '#ffffff');
            ctx.fillText(isD ? `+${tag}` : tag, lx, ly + 0.5);
          });

          // 4. Local Player's own P1-P4 tag right beneath center arrow!
          if (this.myId && this.players[this.myId]) {
            const myTag = this.getPlayerSlotTag(this.myId);
            const myCol = (SQUAD_COLORS[this.players[this.myId].colorIdx || 0] || SQUAD_COLORS[0]).hex;
            const fSz = Math.round(9.5 * rs);
            ctx.font = `900 ${fSz}px Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.fillRect(cx - 11 * rs, cy + 8.5 * rs, 22 * rs, 12 * rs);
            ctx.fillStyle = myCol;
            ctx.fillText(myTag, cx, cy + 14.5 * rs);
          }
        },

        renderChatLog() {
          const box = document.getElementById('coop-chat-log');
          if (!box) return;
          box.innerHTML = this.chatLog.map((m) => {
            if (m.sys) {
              return `<div class="text-[11px] text-amber-300/90 italic">${escapeHtml(m.text)}</div>`;
            }
            const col = (SQUAD_COLORS[m.colorIdx] || SQUAD_COLORS[0]).hex;
            return `<div><span style="color:${col}" class="font-black">${escapeHtml(m.name)}:</span> <span>${escapeHtml(m.text)}</span></div>`;
          }).join('');
          box.scrollTop = box.scrollHeight;
        },

        renderPreRunWaitUI() {
          const listEl = document.getElementById('coop-prerun-wait-list');
          const syncEl = document.getElementById('coop-prerun-sync-status');
          if (!listEl) return;
          const stageLabelMap = {
            story: '📜 Reading Story...',
            class: '⚔️ Picking Class...',
            pantheon: '🏛️ Picking Pantheon...',
            ready: '✅ READY!'
          };
          let readyCount = 0;
          listEl.innerHTML = this.playerOrder.map((pid) => {
            const p = this.players[pid];
            if (!p) return '';
            if (p.preRunReady) readyCount++;
            const col = (SQUAD_COLORS[p.colorIdx] || SQUAD_COLORS[0]).hex;
            const stText = p.preRunReady ? '✅ READY!' : (stageLabelMap[p.preRunStage] || '⏳ Choosing Build...');
            return `
              <div class="rounded-xl bg-slate-900/85 border ${p.preRunReady ? 'border-emerald-400/50' : 'border-white/15'} px-3 py-2 flex items-center justify-between text-xs font-extrabold">
                <span class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full" style="background:${col}"></span>
                  <span>${p.isHost ? '👑 ' : ''}${escapeHtml(p.name)}</span>
                </span>
                <span class="${p.preRunReady ? 'text-emerald-300' : 'text-amber-300 animate-pulse'}">
                  ${stText}
                </span>
              </div>
            `;
          }).join('');
          if (syncEl) {
            const total = this.playerOrder.length;
            syncEl.textContent = readyCount >= total && total > 0
              ? '🚀 All squadmates ready! Launching synchronized arena...'
              : `🔒 Waiting for all teammates (${readyCount}/${total} Ready) — Auto-launches together!`;
          }
        },

        renderLobbyUI() {
          const entryView = document.getElementById('coop-entry-view');
          const roomView = document.getElementById('coop-room-view');
          const codeEl = document.getElementById('coop-room-code-display');
          const countEl = document.getElementById('coop-player-count-badge');
          const rosterEl = document.getElementById('coop-roster-list');
          const scaleEl = document.getElementById('coop-scale-preview');
          const readyBtn = document.getElementById('btn-coop-ready');
          const startBtn = document.getElementById('btn-coop-start-run');

          const inRoom = this.isCoop && this.playerOrder.length > 0;
          if (entryView) entryView.classList.toggle('hidden', inRoom);
          if (roomView) roomView.classList.toggle('hidden', !inRoom);
          if (!inRoom) return;

          if (codeEl) codeEl.textContent = this.roomCode;
          const count = this.playerOrder.length;
          if (countEl) countEl.textContent = `${count} / 4 Players`;

          // Render Synchronized Room Difficulty Lock Bar (Host can toggle; Clients are auto-locked to Host!)
          const diffBar = document.getElementById('coop-difficulty-bar');
          const modeIcon = document.getElementById('coop-room-mode-icon');
          const modeTitle = document.getElementById('coop-room-mode-title');
          const modeSub = document.getElementById('coop-room-mode-sub');
          const hostExtBtn = document.getElementById('btn-coop-host-toggle-extreme');
          const isExtRoom = Boolean(typeof gameState !== 'undefined' && gameState.extremeMode);
          if (diffBar) {
            diffBar.className = isExtRoom
              ? 'rounded-2xl bg-gradient-to-r from-red-950/90 via-rose-950/85 to-amber-950/80 border-2 border-rose-400/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md shadow-lg'
              : 'rounded-2xl bg-slate-950/75 border-2 border-cyan-400/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md';
          }
          if (modeIcon) modeIcon.textContent = isExtRoom ? '💀🔥' : '⚔️';
          if (modeTitle) {
            modeTitle.textContent = isExtRoom
              ? 'ROOM DIFFICULTY: 💀 EXTREME MODE (ZERO SAFETY NET • 2× TROPHY GEMS)'
              : 'ROOM DIFFICULTY: NORMAL CO-OP (+45% RAID CHALLENGE)';
            modeTitle.className = isExtRoom
              ? 'font-display font-bold text-xs sm:text-sm text-amber-200'
              : 'font-display font-bold text-xs sm:text-sm text-cyan-200';
          }
          if (modeSub) {
            modeSub.textContent = this.isHost
              ? 'You control the room difficulty — all teammates automatically match your mode!'
              : (isExtRoom
                ? 'Locked to Host: EXTREME MODE active for everyone (No Bailout, -25 🪙, 15s Debt, Apex Bosses)!'
                : 'Locked to Host: NORMAL CO-OP active for everyone in this room.');
          }
          if (hostExtBtn) {
            hostExtBtn.classList.toggle('hidden', !this.isHost);
            hostExtBtn.textContent = isExtRoom ? '⚔️ Switch to Normal' : '💀 Switch to Extreme';
            hostExtBtn.className = isExtRoom
              ? 'px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-400 font-display font-bold text-xs text-white shadow transition'
              : 'px-3.5 py-1.5 rounded-full bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 border border-yellow-200/90 font-display font-bold text-xs text-white shadow transition';
          }

          // Render 4 Squad Slots
          if (rosterEl) {
            let html = '';
            for (let i = 0; i < 4; i++) {
              const pid = this.playerOrder[i];
              const p = pid ? this.players[pid] : null;
              if (p) {
                const col = SQUAD_COLORS[p.colorIdx] || SQUAD_COLORS[0];
                const isMe = pid === this.myId;
                const kickHtml = (this.isHost && !isMe)
                  ? `<button type="button" data-coop-kick="${pid}" class="px-2 py-0.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 text-rose-200 text-[10px] font-black">Kick</button>`
                  : '';
                html += `
                  <div class="rounded-2xl bg-slate-950/65 border ${p.ready ? 'border-emerald-400/65 shadow-[0_0_16px_rgba(52,211,153,0.16)]' : 'border-white/15'} px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md transition">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-black text-slate-950 shrink-0" style="background:${col.hex}; box-shadow:0 0 10px ${col.hex}">P${i + 1}</span>
                      <span class="font-display font-bold text-sm sm:text-base text-white truncate">
                        ${p.isHost ? '👑 ' : ''}${escapeHtml(p.name)} ${isMe ? '<span class="text-[10px] text-amber-300">(YOU)</span>' : ''}
                      </span>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      <span class="px-3 py-0.5 rounded-full text-[10px] font-black ${p.ready ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50' : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'}">
                        ${p.ready ? '✅ READY' : '⏳ NOT READY'}
                      </span>
                      ${kickHtml}
                    </div>
                  </div>
                `;
              } else {
                html += `
                  <div class="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-400/75">
                    <span>P${i + 1} — Open Squad Slot</span>
                    <span class="text-[10px] text-cyan-200/70">Share ${this.roomCode}</span>
                  </div>
                `;
              }
            }
            rosterEl.innerHTML = html;
            rosterEl.querySelectorAll('[data-coop-kick]').forEach((b) => {
              b.addEventListener('click', () => this.kickPlayer(b.dataset.coopKick));
            });
          }

          // Render Scaled Co-op Arena Stats
          if (scaleEl && typeof getCoopScaleConfig === 'function') {
            const cfg = getCoopScaleConfig(Math.max(2, count));
            const isExtL = typeof isExtremeMode === 'function' && isExtremeMode();
            const effectiveBossMult = (cfg.bossHpMult * 1.77 * 0.76 * (isExtL ? 1.58 : 1.0)).toFixed(2);
            const bossTag = isExtL ? '💀 EXTREME!' : 'RAID';
            scaleEl.innerHTML = `
              <div class="rounded-xl bg-slate-950/55 border border-white/10 p-2.5">🗺️ Map Area<br/><span class="text-amber-300">${cfg.areaLabel}</span></div>
              <div class="rounded-xl bg-slate-950/55 border border-white/10 p-2.5">⚔️ Max Enemies<br/><span class="text-rose-300">${cfg.maxEnemies} (+${cfg.maxSpirits} Spirits)</span></div>
              <div class="rounded-xl bg-slate-950/55 border border-white/10 p-2.5">🪙 Meadow Coins<br/><span class="text-yellow-300">${cfg.targetCoins} + ${cfg.targetBigCoins} Big</span></div>
              <div class="rounded-xl bg-slate-950/55 border ${isExtL ? 'border-rose-400/70' : 'border-white/10'} p-2.5">🔥 Raid Boss HP<br/><span class="${isExtL ? 'text-rose-300' : 'text-cyan-300'}">${effectiveBossMult}× (${bossTag})</span></div>
            `;
          }

          // Ready Button & Host Start Button
          const me = this.players[this.myId];
          if (readyBtn && me) {
            readyBtn.textContent = me.ready ? '⏳ CANCEL READY' : '✅ READY UP';
            readyBtn.className = me.ready
              ? 'btn-cartoon rounded-full bg-slate-700 hover:bg-slate-600 border-2 border-slate-400 px-7 py-3 font-display font-bold text-sm sm:text-base text-white'
              : 'btn-cartoon rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 border-2 border-emerald-100 px-7 py-3 font-display font-bold text-sm sm:text-base text-slate-950';
          }
          if (startBtn) {
            startBtn.classList.toggle('hidden', !this.isHost);
            const allReady = count >= 2 && this.playerOrder.every((id) => this.players[id] && this.players[id].ready);
            startBtn.disabled = !allReady;
          }
          this.renderChatLog();
        },

        bindLobbyUI() {
          const bind = (id, fn) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', fn);
          };
          bind('btn-close-coop-lobby', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.exitLobbyToMainMenu();
          });
          bind('btn-coop-host', () => {
            if (typeof sound !== 'undefined') sound.unlock();
            this.hostRoom();
          });
          bind('btn-coop-join', () => {
            if (typeof sound !== 'undefined') sound.unlock();
            const inp = document.getElementById('coop-join-code-input');
            this.joinRoom(inp ? inp.value : '');
          });
          bind('btn-coop-leave', () => this.leaveRoom(false));
          bind('btn-coop-ready', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.toggleReady();
          });
          bind('btn-coop-start-run', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.hostStartSaga();
          });
          bind('btn-coop-host-toggle-extreme', () => {
            if (typeof sound !== 'undefined') sound.unlock();
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.toggleRoomExtremeMode();
          });
          bind('btn-coop-copy-code', () => {
            if (!this.roomCode) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(this.roomCode).catch(() => {});
            }
            const btn = document.getElementById('btn-coop-copy-code');
            if (btn) {
              btn.textContent = '✓ Copied!';
              setTimeout(() => { btn.textContent = '📋 Copy'; }, 1400);
            }
          });
          bind('btn-coop-chat-send', () => {
            const inp = document.getElementById('coop-chat-input');
            if (inp && inp.value.trim()) {
              this.sendChatMessage(inp.value);
              inp.value = '';
            }
          });
          bind('btn-coop-mvp-continue', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.closeSquadMvpModalAndContinue();
          });
          document.querySelectorAll('[data-coop-emote]').forEach((btn) => {
            btn.addEventListener('click', () => {
              this.triggerQuickPingEmote(btn.dataset.coopEmote);
            });
          });
          document.querySelectorAll('[data-postgame-emote]').forEach((btn) => {
            btn.addEventListener('click', () => {
              this.sendPostGameEmote(btn.dataset.postgameEmote);
            });
          });
          const chatInp = document.getElementById('coop-chat-input');
          if (chatInp) {
            chatInp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' && chatInp.value.trim()) {
                e.preventDefault();
                this.sendChatMessage(chatInp.value);
                chatInp.value = '';
              }
            });
          }
          const joinInp = document.getElementById('coop-join-code-input');
          if (joinInp) {
            joinInp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                this.joinRoom(joinInp.value);
              }
            });
          }
        },

        hookCombatAndRunFunctions() {
          // 1. Hook Pre-Run Class & Pantheon Launch Gate (actual function in 07-classes-pantheon.js!)
          if (typeof window.finalizePreRunAndStart === 'function' && !this._origFinalizePreRun) {
            this._origFinalizePreRun = window.finalizePreRunAndStart;
            window.finalizePreRunAndStart = (classId, pantheonId) => {
              if (this.isCoop && this.runLaunched) {
                this.notifyPreRunReady(classId, pantheonId);
              } else {
                this._origFinalizePreRun(classId, pantheonId);
              }
            };
          }

          // 2. Hook Hop-Dash visual sync
          if (typeof window.triggerHopDash === 'function' && !window.triggerHopDash._coopHooked) {
            const origHop = window.triggerHopDash;
            const wrappedHop = function () {
              const prevCd = typeof player !== 'undefined' ? player.hopCooldown : 1;
              const res = origHop.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && typeof player !== 'undefined' && prevCd <= 0 && player.hopCooldown > 0) {
                CoopMultiplayer.sendLocalAction({ kind: 'hop' });
              }
              return res;
            };
            wrappedHop._coopHooked = true;
            window.triggerHopDash = wrappedHop;
          }

          // 3. Hook Attack Projectile visual sync
          if (typeof window.performPlayerAttack === 'function' && !window.performPlayerAttack._coopHooked) {
            const origAtk = window.performPlayerAttack;
            const wrappedAtk = function () {
              const prevLen = typeof playerProjectiles !== 'undefined' ? playerProjectiles.length : 0;
              const res = origAtk.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && typeof playerProjectiles !== 'undefined' && playerProjectiles.length > prevLen) {
                for (let pi = prevLen; pi < playerProjectiles.length; pi++) {
                  const shotP = playerProjectiles[pi];
                  if (shotP) {
                    CoopMultiplayer.sendLocalAction({
                      kind: 'shot',
                      isFire: Boolean(shotP.isFire),
                      x: Number(shotP.x.toFixed(2)),
                      y: Number(shotP.y.toFixed(2)),
                      z: Number(shotP.z.toFixed(2)),
                      vx: Number(shotP.vx.toFixed(2)),
                      vz: Number(shotP.vz.toFixed(2))
                    });
                  }
                }
              }
              return res;
            };
            wrappedAtk._coopHooked = true;
            window.performPlayerAttack = wrappedAtk;
          }

          // 4. Hook Dragon [Q]/[E]/[R] Skill shockwave sync
          ['castDragonCataclysmBreath', 'castDragonSovereignRoar', 'castDragonElementSkill'].forEach((fnName) => {
            if (typeof window[fnName] === 'function' && !window[fnName]._coopUltHooked) {
              const origFn = window[fnName];
              const wrappedFn = function () {
                const res = origFn.apply(this, arguments);
                if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && typeof player !== 'undefined') {
                  CoopMultiplayer.sendLocalAction({
                    kind: 'ult',
                    skill: fnName,
                    x: Number(player.x.toFixed(2)),
                    y: Number((player.y + 1.2).toFixed(2)),
                    z: Number(player.z.toFixed(2)),
                    colorHex: fnName === 'castDragonCataclysmBreath' ? 0xf97316 : (fnName === 'castDragonSovereignRoar' ? 0x34d399 : 0x38bdf8),
                    radius: fnName === 'castDragonSovereignRoar' ? 21 : 18
                  });
                }
                return res;
              };
              wrappedFn._coopUltHooked = true;
              window[fnName] = wrappedFn;
            }
          });

          // 5. Prevent Client from spawning local unsynced enemies or running duplicate Boss AI
          if (typeof window.spawnEnemy === 'function' && !window.spawnEnemy._coopHooked) {
            const origSpawn = window.spawnEnemy;
            const wrappedSpawn = function () {
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && !CoopMultiplayer.isHost) {
                return null;
              }
              return origSpawn.apply(this, arguments);
            };
            wrappedSpawn._coopHooked = true;
            window.spawnEnemy = wrappedSpawn;
          }

          ['updateWitchBoss', 'updateGodzilla', 'updateGhidorahBoss'].forEach((fnName) => {
            if (typeof window[fnName] === 'function' && !window[fnName]._coopClientGuard) {
              const origUp = window[fnName];
              const wrappedUp = function () {
                if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && !CoopMultiplayer.isHost) return;
                return origUp.apply(this, arguments);
              };
              wrappedUp._coopClientGuard = true;
              window[fnName] = wrappedUp;
            }
          });

          // 6. Scale Final Boss HP when awakened mid-run in Co-op (1.75x / 2.45x / 3.15x!)
          const bossAwakenMap = [
            { fn: 'awakenWitchBoss',    getRef: () => (typeof witchBoss !== 'undefined' ? witchBoss : null) },
            { fn: 'awakenGodzilla',     getRef: () => (typeof boss !== 'undefined' ? boss : null) },
            { fn: 'awakenGhidorahBoss', getRef: () => (typeof ghidorahBoss !== 'undefined' ? ghidorahBoss : null) }
          ];
          bossAwakenMap.forEach(({ fn, getRef }) => {
            if (typeof window[fn] === 'function' && !window[fn]._coopScaleHooked) {
              const origAw = window[fn];
              const wrappedAw = function () {
                if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && !CoopMultiplayer.isHost) return;
                const refBefore = getRef();
                const wasAwakened = Boolean(refBefore && refBefore.awakened);
                const res = origAw.apply(this, arguments);
                if (!wasAwakened && CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && CoopMultiplayer.isHost) {
                  const ref = getRef();
                  const count = Math.max(2, CoopMultiplayer.playerOrder.length);
                  const mult = (typeof getCoopScaleConfig === 'function') ? getCoopScaleConfig(count).bossHpMult : 1.75;
                  if (ref && mult > 1.0) {
                    ref.maxHp = Math.round(ref.maxHp * mult);
                    ref.hp = ref.maxHp;
                    if (fn === 'awakenGodzilla' && ref.ultInterruptMax) {
                      ref.ultInterruptMax = Math.round(ref.ultInterruptMax * mult);
                    }
                    if (typeof updateBossHUD === 'function') updateBossHUD();
                    if (typeof showToast === 'function') {
                      const bName = fn === 'awakenWitchBoss' ? '🧙‍♀️ CRIMSON WITCH' : (fn === 'awakenGhidorahBoss' ? '🐲 KING GHIDORAH' : '🦖 GODZILLA');
                      showToast(`🔥 CO-OP RAID SCALED: ${bName} — ${ref.maxHp.toLocaleString()} HP!`, 'warn', true);
                    }
                  }
                  CoopMultiplayer.broadcastWorldSnapshot();
                }
                return res;
              };
              wrappedAw._coopScaleHooked = true;
              window[fn] = wrappedAw;
            }
          });

          // 7. Hook Dragon Transformation -> Co-op Dragon Resonance (+2x Gems & +3x Dragon Odds!)
          if (typeof window.triggerDragonTransformation === 'function' && !window.triggerDragonTransformation._coopHooked) {
            const origTransform = window.triggerDragonTransformation;
            const wrappedTransform = function () {
              const res = origTransform.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched) {
                CoopMultiplayer.recordMyStat('dragonsAwakened', 1);
                const myName = (typeof gameState !== 'undefined' && gameState.username) ? gameState.username : 'A teammate';
                if (CoopMultiplayer.isHost) {
                  CoopMultiplayer.broadcast({ type: 'coop_dragon_resonance', byName: myName });
                } else {
                  CoopMultiplayer.sendToHost({ type: 'coop_dragon_resonance', byName: myName });
                }
                CoopMultiplayer.activateDragonResonance(myName);
              }
              return res;
            };
            wrappedTransform._coopHooked = true;
            window.triggerDragonTransformation = wrappedTransform;
          }

          if (typeof window.getDragonChance === 'function' && !window.getDragonChance._coopHooked) {
            const origChance = window.getDragonChance;
            const wrappedChance = function () {
              const base = origChance.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.dragonResonanceActive && typeof gameState !== 'undefined' && !gameState.isDragon) {
                return Math.min(1.0, base * 3.0);
              }
              return base;
            };
            wrappedChance._coopHooked = true;
            window.getDragonChance = wrappedChance;
          }

          if (typeof window.modifyGems === 'function' && !window.modifyGems._coopHooked) {
            const origGems = window.modifyGems;
            const wrappedGems = function (delta) {
              let amt = delta;
              if (CoopMultiplayer.isCoop && CoopMultiplayer.dragonResonanceActive && delta > 0 && typeof gameState !== 'undefined' && !gameState.isDragon) {
                amt = delta * 2;
              }
              return origGems.call(this, amt);
            };
            wrappedGems._coopHooked = true;
            window.modifyGems = wrappedGems;
          }

          // 8. Track Coins Earned & Host Boss Damage for Squad MVP
          if (typeof window.modifyCoins === 'function' && !window.modifyCoins._coopHooked) {
            const origCoins = window.modifyCoins;
            const wrappedCoins = function (delta) {
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && delta > 0) {
                CoopMultiplayer.recordMyStat('coinsEarned', delta);
              }
              return origCoins.apply(this, arguments);
            };
            wrappedCoins._coopHooked = true;
            window.modifyCoins = wrappedCoins;
          }

          if (typeof window.applyDamageToFinalBoss === 'function' && !window.applyDamageToFinalBoss._coopMvpHooked) {
            const origBossDmg = window.applyDamageToFinalBoss;
            const wrappedBossDmg = function (bossKey, rawDmg, opts) {
              const dealt = origBossDmg.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && CoopMultiplayer.isHost && dealt > 0) {
                if (!opts || !opts._coopCreditPeerId) {
                  CoopMultiplayer.recordMyStat('bossDmg', dealt);
                }
              }
              return dealt;
            };
            wrappedBossDmg._coopMvpHooked = true;
            window.applyDamageToFinalBoss = wrappedBossDmg;
          }

          // 9. Hook Game Over (Downed -> Revive -> Host-Only Team Wipe -> Squad MVP) & Victory (Squad MVP)
          if (typeof window.triggerGameOver === 'function' && !window.triggerGameOver._coopHooked) {
            const origGo = window.triggerGameOver;
            this._origTriggerGameOver = origGo;
            const wrappedGo = function (reasonText, emoji) {
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched) {
                if (CoopMultiplayer.matchEnded || gameState.gameOver || gameState.victory) return;
                // ALWAYS enter Downed first! Only Host triggers Team Wipe inside handleHostPlayerStatus when 100% are Downed!
                if (!CoopMultiplayer.myDowned) {
                  CoopMultiplayer.enterDownedState(reasonText);
                }
                return;
              }
              return origGo.apply(this, arguments);
            };
            wrappedGo._coopHooked = true;
            window.triggerGameOver = wrappedGo;
          }

          if (typeof window.triggerVictory === 'function' && !window.triggerVictory._coopHooked) {
            const origVic = window.triggerVictory;
            this._origTriggerVictory = origVic;
            const wrappedVic = function () {
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched) {
                if (CoopMultiplayer.matchEnded || gameState.victory || gameState.gameOver) return;
                CoopMultiplayer.matchEnded = true;
                const stats = CoopMultiplayer.buildSortedMvpList();
                if (CoopMultiplayer.isHost) {
                  CoopMultiplayer.broadcast({ type: 'coop_mvp_show', stats, isWin: true });
                }
                CoopMultiplayer._pendingAfterMvpCb = () => origVic.apply(this, arguments);
                CoopMultiplayer.openSquadMvpModal(stats, true, false);
                return;
              }
              return origVic.apply(this, arguments);
            };
            wrappedVic._coopHooked = true;
            window.triggerVictory = wrappedVic;
          }

          // 9B. Sync Enemy/Boss Projectiles, Ground Hazards & World Events from Host -> Clients!
          if (typeof window.spawnEnemyProjectile === 'function' && !window.spawnEnemyProjectile._coopHooked) {
            const origEProj = window.spawnEnemyProjectile;
            const wrappedEProj = function (kind, x, y, z, dirX, dirZ, speed, extra) {
              const res = origEProj.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && CoopMultiplayer.isHost && !(extra && extra._fromNetwork)) {
                CoopMultiplayer.broadcast({
                  type: 'coop_e_proj',
                  proj: {
                    kind,
                    x: Number(x.toFixed(2)),
                    y: Number(y.toFixed(2)),
                    z: Number(z.toFixed(2)),
                    dirX: Number(dirX.toFixed(3)),
                    dirZ: Number(dirZ.toFixed(3)),
                    speed: Number(speed),
                    elementId: extra && extra.elementId ? extra.elementId : null
                  }
                });
              }
              return res;
            };
            wrappedEProj._coopHooked = true;
            window.spawnEnemyProjectile = wrappedEProj;
          }

          if (typeof window.spawnGroundHazard === 'function' && !window.spawnGroundHazard._coopHooked) {
            const origHz = window.spawnGroundHazard;
            const wrappedHz = function (cfgObj) {
              const res = origHz.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && CoopMultiplayer.isHost && cfgObj && !cfgObj._fromNetwork) {
                CoopMultiplayer.broadcast({
                  type: 'coop_hazard_spawn',
                  hazard: {
                    kind: cfgObj.kind,
                    x: Number((cfgObj.x || 0).toFixed(2)),
                    z: Number((cfgObj.z || 0).toFixed(2)),
                    radius: cfgObj.radius,
                    duration: cfgObj.duration,
                    colorHex: cfgObj.colorHex,
                    dmgDragon: cfgObj.dmgDragon,
                    coinFlat: cfgObj.coinFlat,
                    coinPct: cfgObj.coinPct,
                    applyStunSec: cfgObj.applyStunSec || 0,
                    summonType: cfgObj.summonType || null
                  }
                });
              }
              return res;
            };
            wrappedHz._coopHooked = true;
            window.spawnGroundHazard = wrappedHz;
          }

          if (typeof window.triggerRandomWorldEvent === 'function' && !window.triggerRandomWorldEvent._coopHooked) {
            const origWe = window.triggerRandomWorldEvent;
            const wrappedWe = function () {
              const res = origWe.apply(this, arguments);
              if (CoopMultiplayer.isCoop && CoopMultiplayer.runLaunched && CoopMultiplayer.isHost && typeof worldEventState !== 'undefined' && worldEventState.activeEvent) {
                CoopMultiplayer.broadcast({
                  type: 'coop_world_event',
                  eventId: worldEventState.activeEvent.id,
                  duration: worldEventState.remaining
                });
              }
              return res;
            };
            wrappedWe._coopHooked = true;
            window.triggerRandomWorldEvent = wrappedWe;
          }

          // 10. Clean up Co-op avatars & arena scale when returning to Main Menu
          if (typeof window.returnToMainMenu === 'function' && !window.returnToMainMenu._coopHooked) {
            const origMenu = window.returnToMainMenu;
            const wrappedMenu = function () {
              if (CoopMultiplayer.isCoop) {
                CoopMultiplayer.leaveRoom(true);
              }
              if (typeof applyArenaScaleConfig === 'function') applyArenaScaleConfig(1);
              if (typeof rebuildArenaWorldForCurrentScale === 'function') rebuildArenaWorldForCurrentScale();
              return origMenu.apply(this, arguments);
            };
            wrappedMenu._coopHooked = true;
            window.returnToMainMenu = wrappedMenu;
          }
        },

        tickConnectionAndAfkWatchdog() {
          if (!this.isCoop) return;
          const now = performance.now();

          if (this.isHost) {
            // Host checks every connected Client for 12s silent disconnect OR 25s AFK inactivity!
            const peerIds = Object.keys(this.players).filter((pid) => pid !== this.myId);
            for (const pid of peerIds) {
              const p = this.players[pid];
              if (!p) continue;
              const lastHeard = this._peerLastHeardMs[pid] || now;
              const silentMs = now - lastHeard;

              // 1. Silent Disconnect / Closed Tab / Frozen Browser (12s without ANY packet!)
              if (silentMs >= 12000) {
                this.handleClientDisconnect(pid, 'lost connection (12s timeout)');
                continue;
              }

              // 2. Live Arena AFK Timeout (15s warning -> 25s auto-kick so an inactive player can NEVER block Team Wipe!)
              if (this.runLaunched && this.arenaLaunched && !this.matchEnded && !p.downed) {
                const lastAct = this._peerLastActiveMs[pid] || now;
                const inactiveMs = now - lastAct;
                const conn = this.clientConns[pid];
                if (inactiveMs >= 25000) {
                  if (conn && conn.open) {
                    try { conn.send({ type: 'coop_kick', reason: 'Removed for being AFK / inactive (25s).' }); } catch (e) {}
                  }
                  this.handleClientDisconnect(pid, 'was removed for AFK (25s inactive)');
                } else if (inactiveMs >= 15000 && !this._peerAfkWarned[pid]) {
                  this._peerAfkWarned[pid] = true;
                  if (conn && conn.open) {
                    try { conn.send({ type: 'coop_afk_warn', secsLeft: 10 }); } catch (e) {}
                  }
                }
              }
            }
          } else {
            // Client sends 2s keep-alive heartbeat & checks Host 12s silent disconnect watchdog!
            if (now - this._lastHeartbeatMs >= 2000) {
              this._lastHeartbeatMs = now;
              this.sendToHost({
                type: 'coop_heartbeat',
                hidden: Boolean(document.hidden),
                inactiveSec: Number(((now - (this._lastLocalInputMs || now)) / 1000).toFixed(1))
              });
            }
            if (this.hostConn && this.hostConn.open && (now - (this._lastHostMsgMs || now)) >= 12000) {
              const wasInRun = Boolean(this.runLaunched);
              this.setStatus('🔌 Lost connection to Host (12s timeout).', 'error');
              this.leaveRoom(wasInRun);
              if (wasInRun && typeof returnToMainMenu === 'function') {
                returnToMainMenu();
                if (typeof showToast === 'function') showToast('🔌 Host disconnected (timeout) — returned to Main Menu.', 'warn', true);
              } else {
                this.renderLobbyUI();
              }
            }
          }
        },

        init() {
          if (this._initialized) return;
          this._initialized = true;
          this.bindLobbyUI();
          this.hookCombatAndRunFunctions();

          const markActive = () => { this._lastLocalInputMs = performance.now(); };
          ['keydown', 'mousedown', 'pointerdown', 'touchstart', 'mousemove'].forEach((ev) => {
            window.addEventListener(ev, markActive, { passive: true });
          });

          const notifyLeaving = () => {
            if (!this.isCoop) return;
            try {
              if (this.isHost) this.broadcast({ type: 'coop_host_left' });
              else this.sendToHost({ type: 'coop_leave' });
            } catch (e) {}
          };
          window.addEventListener('beforeunload', notifyLeaving);
          window.addEventListener('pagehide', notifyLeaving);

          if (!this._watchdogIntervalId) {
            this._watchdogIntervalId = setInterval(() => this.tickConnectionAndAfkWatchdog(), 1000);
          }
        }
      };

      window.CoopMultiplayer = CoopMultiplayer;

      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', () => CoopMultiplayer.init(), { once: true });
      } else {
        CoopMultiplayer.init();
      }
    })();
