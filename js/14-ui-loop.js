    'use strict';

    /* =========================================================================
       14. CIRCULAR COIN RADAR MINIMAP (ROTATES WITH CAMERA HEADING)
       ========================================================================= */
    function drawRadar(timeSec) {
      const canvas = document.getElementById('radar-canvas');
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radarRange = 68;
      const scale = (w * 0.45) / radarRange;
      const ds = Math.max(1, w / 128);

      ctx.clearRect(0, 0, w, h);

      // Background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.49, 0, Math.PI * 2);
      ctx.fill();

      // Grid Rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      for (const r of [0.22, 0.44]) {
        ctx.beginPath();
        ctx.arc(cx, cy, w * r, 0, Math.PI * 2);
        ctx.stroke();
      }

      const cosC = Math.cos(cameraState.yaw);
      const sinC = Math.sin(cameraState.yaw);

      const toRadar = (wx, wz) => {
        const dx = wx - player.x;
        const dz = wz - player.z;
        const rx = (dx * cosC - dz * sinC) * scale;
        const ry = (dx * sinC + dz * cosC) * scale;
        return { rx, ry, dist: Math.hypot(rx, ry) };
      };

      // Regular Coins (Yellow) & Big Coins (Pulsing Gold)
      for (const c of coinsList) {
        const p = toRadar(c.x, c.z);
        if (p.dist > w * 0.45) continue;
        if (c.isBig) {
          const pulse = (3.8 + Math.sin(timeSec * 8) * 1.1) * ds * 0.88;
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.4 * ds;
          ctx.beginPath();
          ctx.arc(cx + p.rx, cy + p.ry, pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(cx + p.rx, cy + p.ry, 2.1 * ds * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Spawnable Map Blue Diamonds (Glowing Diamond Polygons on Radar!)
      if (typeof mapDiamondsList !== 'undefined') {
        for (const dm of mapDiamondsList) {
          const p = toRadar(dm.x, dm.z);
          if (p.dist > w * 0.45) continue;
          const sz = (4.2 + Math.sin(timeSec * 9 + (dm.phase || 0)) * 0.9) * ds * 0.85;
          const dxr = cx + p.rx;
          const dyr = cy + p.ry;
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6 * ds * 0.85;
          ctx.beginPath();
          ctx.moveTo(dxr, dyr - sz);
          ctx.lineTo(dxr + sz * 0.8, dyr);
          ctx.lineTo(dxr, dyr + sz);
          ctx.lineTo(dxr - sz * 0.8, dyr);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Power-ups (Cyan)
      for (const pu of powerupsList) {
        const p = toRadar(pu.x, pu.z);
        if (p.dist > w * 0.45) continue;
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2 * ds;
        ctx.beginPath();
        ctx.arc(cx + p.rx, cy + p.ry, 3.3 * ds * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 7 Enemy Types on Radar (Invisible Salamanders stay hidden!)
      for (const e of enemiesList) {
        if (e.invisibleTimer > 0) continue;
        const p = toRadar(e.x, e.z);
        if (p.dist > w * 0.45) continue;
        const dotMap = {
          slime:            { fill: '#ef4444', stroke: '#ffffff', r: 3.2, lw: 1.0 },
          chocolate:        { fill: '#86efac', stroke: '#15803d', r: 3.3, lw: 1.2 },
          beetle:           { fill: '#a855f7', stroke: '#ffffff', r: 3.4, lw: 1.1 },
          phantom:          { fill: '#2563eb', stroke: '#38bdf8', r: 4.2, lw: 1.8 },
          orange:           { fill: '#f97316', stroke: '#fef08a', r: 4.8, lw: 1.8 },
          black:            { fill: '#09090b', stroke: '#f43f5e', r: 4.2, lw: 1.8 },
          spirit_fire:      { fill: '#f97316', stroke: '#fde047', r: 4.4, lw: 1.8 },
          spirit_water:     { fill: '#0ea5e9', stroke: '#e0f2fe', r: 4.4, lw: 1.8 },
          spirit_wind:      { fill: '#10b981', stroke: '#d1fae5', r: 4.4, lw: 1.8 },
          spirit_earth:     { fill: '#a16207', stroke: '#fde68a', r: 4.6, lw: 1.8 },
          spirit_lightning: { fill: '#4f46e5', stroke: '#facc15', r: 4.4, lw: 1.8 },
          salamander:       { fill: '#a3e635', stroke: '#9333ea', r: 5.2, lw: 2.0 },
          crimson:          { fill: '#dc2626', stroke: '#fef08a', r: 5.3, lw: 2.0 }
        };
        const dm = dotMap[e.type] || dotMap.slime;
        ctx.fillStyle = dm.fill;
        ctx.strokeStyle = e.isOverleveled ? '#fde047' : (e.eliteId ? getEliteMeta(e.eliteId).hex : (e.hasArmor ? '#e2e8f0' : dm.stroke));
        ctx.lineWidth = ((e.isOverleveled || e.eliteId) ? 2.2 : dm.lw) * ds * 0.85;
        ctx.beginPath();
        ctx.arc(cx + p.rx, cy + p.ry, dm.r * ds * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 3 Final Bosses on Radar (Clamped to edge if far)
      const drawBossDot = (bxWorld, bzWorld, c1, c2, rad) => {
        const p = toRadar(bxWorld, bzWorld);
        const maxR = w * 0.43;
        const clampScale = p.dist > maxR ? maxR / p.dist : 1;
        const bx = cx + p.rx * clampScale;
        const by = cy + p.ry * clampScale;
        ctx.fillStyle = Math.floor(timeSec * 8) % 2 === 0 ? c1 : c2;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * ds * 0.85;
        ctx.beginPath();
        ctx.arc(bx, by, rad * ds * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      if (witchBoss.active) drawBossDot(witchBoss.x, witchBoss.z, '#f472b6', '#be185d', 5.8);
      if (boss.active) drawBossDot(boss.x, boss.z, '#ef4444', '#38bdf8', 6.2);
      if (ghidorahBoss.active) drawBossDot(ghidorahBoss.x, ghidorahBoss.z, '#facc15', ghidorahBoss.phase === 3 ? '#f43f5e' : '#f97316', 6.5);

      // Interactive Final Boss Mechanic Objectives on Radar (Always clamped to edge so you can find them instantly!)
      if (typeof bossMechanics !== 'undefined') {
        const clampToRadar = (wx, wz) => {
          const p = toRadar(wx, wz);
          const maxR = w * 0.43;
          const s = p.dist > maxR ? maxR / p.dist : 1;
          return { x: cx + p.rx * s, y: cy + p.ry * s };
        };

        // 1. Witch Blood Hex Totems (Pulsing Magenta Diamonds)
        for (const tm of bossMechanics.hexTotems) {
          const pos = clampToRadar(tm.x, tm.z);
          const sz = 4.6 + Math.sin(timeSec * 10) * 1.1;
          ctx.fillStyle = '#e879f9';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y - sz);
          ctx.lineTo(pos.x + sz, pos.y);
          ctx.lineTo(pos.x, pos.y + sz);
          ctx.lineTo(pos.x - sz, pos.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // 2. Godzilla Golden Sanctuary Dome (Glowing Emerald-Gold Refuge Circle)
        if (bossMechanics.sanctuaryDome) {
          const sd = bossMechanics.sanctuaryDome;
          const pos = clampToRadar(sd.x, sd.z);
          const pulseR = 6.2 + Math.sin(timeSec * 12) * 1.3;
          ctx.fillStyle = 'rgba(52, 211, 153, 0.42)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // 3. Ghidorah Golden Storm Conduit Runes (Pulsing Cyan-Gold Rings)
        if (bossMechanics.stormConduit) {
          for (const r of bossMechanics.stormConduit.runes) {
            if (!r.active) continue;
            const pos = clampToRadar(r.x, r.z);
            const pr = 4.4 + Math.sin(timeSec * 11) * 1.0;
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, pr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // Active Companion Pet Worms (Pink-White Rings on Radar)
      for (const ap of activePetsList) {
        const p = toRadar(ap.x, ap.z);
        if (p.dist > w * 0.45) continue;
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5 * ds * 0.85;
        ctx.beginPath();
        ctx.arc(cx + p.rx, cy + p.ry, 3.5 * ds * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Co-op Teammate Markers on Radar (Clamped to edge if far on the Giant Co-op Map!)
      if (window.CoopMultiplayer && typeof window.CoopMultiplayer.drawTeammatesOnRadar === 'function') {
        window.CoopMultiplayer.drawTeammatesOnRadar(ctx, cx, cy, w * 0.43, toRadar);
      }
      if (window.SecretBossSystem && typeof window.SecretBossSystem.drawOnRadar === 'function') {
        window.SecretBossSystem.drawOnRadar(ctx, cx, cy, w * 0.43, toRadar);
      }
      if (window.MimicTraderSystem && typeof window.MimicTraderSystem.drawOnRadar === 'function') {
        window.MimicTraderSystem.drawOnRadar(ctx, cx, cy, w * 0.43, toRadar);
      }

      // Player Center Arrow
      const relYaw = player.yaw - cameraState.yaw;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-relYaw + Math.PI);
      ctx.fillStyle = gameState.isDragon ? '#34d399' : '#f472b6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 * ds * 0.88;
      ctx.beginPath();
      ctx.moveTo(0, -6.8 * ds * 0.88);
      ctx.lineTo(5.0 * ds * 0.88, 5.2 * ds * 0.88);
      ctx.lineTo(-5.0 * ds * 0.88, 5.2 * ds * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    /* =========================================================================
       15. LEADERBOARD ENGINE (LOCALSTORAGE + LIVE CLOUD SYNC) & UI BINDINGS
       ========================================================================= */
    const LB_STORAGE_KEY = 'cacing_naga_leaderboard_v1';
    // Real players only — zero fake/bot entries! Stores and ranks up to Top 100 real victories.
    const LB_MAX_ENTRIES = 100;

    function sanitizeLbBuild(rawBuild) {
      if (!rawBuild || typeof rawBuild !== 'object') return null;
      const cleanItem = (it, keepSlot = false) => {
        if (!it || typeof it !== 'object' || !it.name) return null;
        const out = {
          id: String(it.id || '').slice(0, 40),
          name: String(it.name).slice(0, 36),
          icon: String(it.icon || '✨').slice(0, 6),
          rarity: String(it.rarity || 'common').slice(0, 16),
          level: Math.max(1, Math.floor(Number(it.level) || 1))
        };
        if (keepSlot) out.slot = String(it.slot || 'weapon').slice(0, 12);
        return out;
      };
      const cls = rawBuild.classInfo && typeof rawBuild.classInfo === 'object' && rawBuild.classInfo.name
        ? {
            id: String(rawBuild.classInfo.id || '').slice(0, 24),
            name: String(rawBuild.classInfo.name).slice(0, 32),
            icon: String(rawBuild.classInfo.icon || '⚔️').slice(0, 6),
            ascended: Boolean(rawBuild.classInfo.ascended)
          }
        : null;
      const god = rawBuild.pantheon && typeof rawBuild.pantheon === 'object' && rawBuild.pantheon.name
        ? {
            id: String(rawBuild.pantheon.id || '').slice(0, 24),
            name: String(rawBuild.pantheon.name).slice(0, 32),
            icon: String(rawBuild.pantheon.icon || '🏛️').slice(0, 6)
          }
        : null;
      const orb = rawBuild.orb && typeof rawBuild.orb === 'object' && rawBuild.orb.name
        ? {
            id: String(rawBuild.orb.id || '').slice(0, 32),
            name: String(rawBuild.orb.name).slice(0, 36),
            icon: String(rawBuild.orb.icon || '🔮').slice(0, 6),
            level: Math.max(1, Math.floor(Number(rawBuild.orb.level) || 1)),
            dragonOnly: Boolean(rawBuild.orb.dragonOnly)
          }
        : null;
      const equipment = Array.isArray(rawBuild.equipment)
        ? rawBuild.equipment.map((x) => cleanItem(x, true)).filter(Boolean).slice(0, 4)
        : [];
      const artifacts = Array.isArray(rawBuild.artifacts)
        ? rawBuild.artifacts.map((x) => cleanItem(x, false)).filter(Boolean).slice(0, 2)
        : [];
      const pets = Array.isArray(rawBuild.pets)
        ? rawBuild.pets.map((x) => cleanItem(x, false)).filter(Boolean).slice(0, 2)
        : [];
      if (!cls && !god && !orb && equipment.length === 0 && artifacts.length === 0 && pets.length === 0) return null;
      return { classInfo: cls, pantheon: god, orb, equipment, artifacts, pets };
    }

    function sanitizeLbEntry(raw, fallbackId = '') {
      if (!raw || typeof raw !== 'object') return null;
      const t = Number(raw.timeMs);
      if (!Number.isFinite(t) || t <= 0) return null;
      const uname = String(raw.username || 'WormHero').trim().slice(0, 18) || 'WormHero';
      return {
        id: String(raw.id || fallbackId || ('lb-' + Math.round(t) + '-' + uname)),
        clientRunId: raw.clientRunId ? String(raw.clientRunId) : '',
        username: uname,
        timeMs: Math.round(t),
        level: Math.max(1, Math.floor(Number(raw.level) || 1)),
        attempts: Math.max(0, Math.floor(Number(raw.attempts) || 0)),
        extreme: Boolean(raw.extreme),
        secretBoss: Boolean(raw.secretBoss),
        createdAt: Number(raw.createdAt) || 0,
        isSeed: Boolean(raw.isSeed),
        build: sanitizeLbBuild(raw.build)
      };
    }

    function loadLocalLbEntries() {
      const merged = [];
      try {
        const savedRaw = localStorage.getItem(LB_STORAGE_KEY);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw);
          if (Array.isArray(parsed)) {
            parsed.forEach((item, i) => {
              const clean = sanitizeLbEntry(item, 'local-' + i);
              if (clean && !clean.isSeed && !merged.some((m) => m.id === clean.id || (clean.clientRunId && m.clientRunId === clean.clientRunId))) {
                merged.push(clean);
              }
            });
          }
        }
      } catch (e) {}
      return merged;
    }

    function saveLocalLbEntries(entries) {
      try {
        const toSave = entries
          .filter((e) => e && !e.isSeed && Number.isFinite(e.timeMs) && e.timeMs > 0)
          .sort((a, b) => a.timeMs - b.timeMs)
          .slice(0, LB_MAX_ENTRIES);
        localStorage.setItem(LB_STORAGE_KEY, JSON.stringify(toSave));
      } catch (e) {}
    }

    function isSameLbEntry(a, b) {
      if (!a || !b) return false;
      if (a.clientRunId && b.clientRunId && a.clientRunId === b.clientRunId) return true;
      if (a.id && b.id && a.id === b.id) return true;
      return (
        String(a.username || '').toLowerCase() === String(b.username || '').toLowerCase() &&
        a.timeMs === b.timeMs &&
        Math.abs((a.createdAt || 0) - (b.createdAt || 0)) < 15000
      );
    }

    function getLbDedupKey(e) {
      if (!e) return '';
      if (e.clientRunId) return 'cid:' + e.clientRunId;
      return `u:${String(e.username || '').toLowerCase()}|t:${e.timeMs}|c:${Math.floor((e.createdAt || 0) / 15000)}`;
    }

    const LeaderboardService = {
      entries: loadLocalLbEntries(),
      mode: 'local', // 'local' | 'cloud'
      db: null,
      auth: null,
      user: null,
      appId: 'default-app-id',
      pendingCloudRecords: [],
      lastSubmittedRunId: null,
      listeners: [],
      _cloudSetupHook: null,
      _cloudDisconnectFn: null,
      _unsubSnapshot: null,
      _firebaseApp: null,
      _uploadedRunKeys: new Set(),
      _initialized: false,

      onChange(fn) {
        if (typeof fn === 'function' && !this.listeners.includes(fn)) {
          this.listeners.push(fn);
        }
        fn(this.getSorted(), this.mode);
      },

      notify() {
        const sorted = this.getSorted();
        this.listeners.forEach((fn) => {
          try { fn(sorted, this.mode); } catch (e) {}
        });
      },

      getSorted() {
        const valid = this.entries
          .map((e, i) => sanitizeLbEntry(e, 'e-' + i))
          .filter((e) => e && !e.isSeed);
        valid.sort((a, b) => {
          if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
          return (a.createdAt || 0) - (b.createdAt || 0);
        });
        return valid.slice(0, LB_MAX_ENTRIES);
      },

      registerCloudConnector(hookFn) {
        this._cloudSetupHook = hookFn;
        if (this._initialized && typeof hookFn === 'function') {
          hookFn(this);
        }
      },

      async init() {
        this._initialized = true;
        this.entries = loadLocalLbEntries();
        this.notify();
        if (typeof this._cloudSetupHook === 'function') {
          await this._cloudSetupHook(this);
        }
      },

      async disconnectCloud() {
        if (typeof this._cloudDisconnectFn === 'function') {
          try { await this._cloudDisconnectFn(this); } catch (e) {}
        }
        if (typeof this._unsubSnapshot === 'function') {
          try { this._unsubSnapshot(); } catch (e) {}
          this._unsubSnapshot = null;
        }
        if (typeof this._unsubAccounts === 'function') {
          try { this._unsubAccounts(); } catch (e) {}
          this._unsubAccounts = null;
        }
        this.mode = 'local';
        this.db = null;
        this.auth = null;
        this.user = null;
        this._cloudWriteFn = null;
        this._cloudSaveAccountFn = null;
        this._cloudLoadAccountFn = null;
        this._uploadedRunKeys.clear();
        this.notify();
      },

      mergeExternalEntries(externalList, opts = {}) {
        if (!Array.isArray(externalList) || externalList.length === 0) return 0;
        let added = 0;
        const newlyAdded = [];
        externalList.forEach((raw, idx) => {
          const clean = sanitizeLbEntry(raw, 'sync-' + Date.now() + '-' + idx);
          if (!clean || clean.isSeed) return;
          if (!this.entries.some((ex) => isSameLbEntry(ex, clean))) {
            this.entries.push(clean);
            newlyAdded.push(clean);
            added++;
          }
        });
        if (added > 0) {
          this.entries = this.getSorted();
          saveLocalLbEntries(this.entries);
          // If connected to Cloud DB, preserve & push unique merged runs to Cloud too!
          if (!opts.skipCloudPush && this.mode === 'cloud' && this.db && typeof this._cloudWriteFn === 'function') {
            newlyAdded.slice(0, 20).forEach((rec) => {
              const key = getLbDedupKey(rec);
              if (this._uploadedRunKeys.has(key)) return;
              this._uploadedRunKeys.add(key);
              if (!this.pendingCloudRecords.some((p) => isSameLbEntry(p, rec))) {
                this.pendingCloudRecords.push(rec);
              }
              try { Promise.resolve(this._cloudWriteFn(this, rec)).catch(() => {}); } catch (e) {}
            });
          }
          this.notify();
        }
        return added;
      },

      applyCloudSnapshot(cloudDocs) {
        const cleanCloud = [];
        (Array.isArray(cloudDocs) ? cloudDocs : []).forEach((d, i) => {
          const c = sanitizeLbEntry(d, 'cloud-' + i);
          if (!c || c.isSeed) return;
          if (!cleanCloud.some((ex) => isSameLbEntry(ex, c))) {
            cleanCloud.push(c);
            this._uploadedRunKeys.add(getLbDedupKey(c));
          }
        });

        // Keep any just-submitted pending record until Firestore snapshot reflects it
        const stillPending = this.pendingCloudRecords.filter((pend) => !cleanCloud.some((cd) => isSameLbEntry(cd, pend)));
        this.pendingCloudRecords = stillPending;

        // Non-destructive union: NEVER wipe existing local or Peer/Co-op merged records!
        const combined = [...cleanCloud];
        const addIfNew = (item) => {
          if (!item || item.isSeed) return false;
          if (!combined.some((ex) => isSameLbEntry(ex, item))) {
            combined.push(item);
            return true;
          }
          return false;
        };
        stillPending.forEach(addIfNew);
        const localOnlyToBackfill = [];
        const existingLocal = [...this.entries, ...loadLocalLbEntries()];
        existingLocal.forEach((loc) => {
          const cleanLoc = sanitizeLbEntry(loc, loc && loc.id ? loc.id : 'loc');
          if (cleanLoc && addIfNew(cleanLoc)) {
            localOnlyToBackfill.push(cleanLoc);
          }
        });

        combined.sort((a, b) => (a.timeMs !== b.timeMs ? a.timeMs - b.timeMs : (a.createdAt || 0) - (b.createdAt || 0)));
        this.entries = combined.slice(0, LB_MAX_ENTRIES);
        saveLocalLbEntries(this.entries);

        // One-time safe backfill of local-only records up to Cloud DB (prevents losing pre-cloud runs!)
        if (this.mode === 'cloud' && this.db && typeof this._cloudWriteFn === 'function' && localOnlyToBackfill.length > 0) {
          let pushed = 0;
          for (const rec of localOnlyToBackfill) {
            if (pushed >= 15) break;
            const key = getLbDedupKey(rec);
            if (this._uploadedRunKeys.has(key)) continue;
            this._uploadedRunKeys.add(key);
            if (!rec.clientRunId) rec.clientRunId = 'run-bf-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
            if (!this.pendingCloudRecords.some((p) => isSameLbEntry(p, rec))) {
              this.pendingCloudRecords.push(rec);
            }
            pushed++;
            try { Promise.resolve(this._cloudWriteFn(this, rec)).catch(() => {}); } catch (e) {}
          }
        }
        this.notify();
      },

      async submitScore(username, timeMs, level, attempts, build = null, isExtreme = false, isSecretBoss = false) {
        const safeTime = Math.max(100, Math.round(Number(timeMs) || 0));
        const clientRunId = 'run-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
        const record = sanitizeLbEntry({
          id: clientRunId,
          clientRunId,
          username: String(username || 'WormHero').trim().slice(0, 16) || 'WormHero',
          timeMs: safeTime,
          level: Math.max(1, Math.floor(Number(level) || 1)),
          attempts: Math.max(0, Math.floor(Number(attempts) || 0)),
          extreme: Boolean(isExtreme),
          secretBoss: Boolean(isSecretBoss),
          createdAt: Date.now(),
          isSeed: false,
          build
        });

        this.lastSubmittedRunId = clientRunId;
        this.entries.push(record);
        saveLocalLbEntries(this.entries);

        if (this.mode === 'cloud' && this.db && typeof this._cloudWriteFn === 'function') {
          this.pendingCloudRecords.push(record);
          this.notify();
          try {
            await this._cloudWriteFn(this, record);
          } catch (err) {
            // Keep locally persisted record seamlessly if cloud write fails
          }
        } else {
          this.notify();
        }

        const sorted = this.getSorted();
        let rankIdx = sorted.findIndex((r) =>
          r.id === clientRunId ||
          r.clientRunId === clientRunId ||
          (r.username === record.username && r.timeMs === record.timeMs && Math.abs((r.createdAt || 0) - record.createdAt) < 15000)
        );
        if (rankIdx < 0) {
          // Fallback: count how many entries have a strictly faster time
          rankIdx = sorted.filter((r) => r.timeMs < record.timeMs).length;
        }
        return { rank: rankIdx + 1, total: Math.max(1, sorted.length) };
      }
    };

    window.CloudLeaderboard = LeaderboardService;

    let lbExpandedEntryId = null;
    const lbFilterState = { range: 'all', search: '' }; // range: 'all' | 'top10' | '11_50' | '51_100'

    function getLbRarityChipStyle(rarity) {
      const map = {
        legendary: 'border-amber-400 bg-amber-50 text-amber-900',
        epic:      'border-fuchsia-400 bg-fuchsia-50 text-fuchsia-900',
        rare:      'border-sky-400 bg-sky-50 text-sky-900',
        common:    'border-emerald-300 bg-emerald-50 text-emerald-900',
        apex:      'border-fuchsia-500 bg-purple-100 text-purple-950'
      };
      return map[rarity] || 'border-slate-300 bg-slate-50 text-slate-800';
    }

    function renderLbBuildMiniStrip(build) {
      if (!build) return '<span class="text-[10px] font-bold text-slate-400">Legacy run (no build saved)</span>';
      const chips = [];
      if (build.classInfo) {
        const asc = build.classInfo.ascended ? ' ✨' : '';
        chips.push(`<span class="px-1.5 py-0.5 rounded-md bg-indigo-100 border border-indigo-300 text-indigo-900 text-[10px] font-black" title="Class: ${escapeHtml(build.classInfo.name)}${asc}">${build.classInfo.icon} ${escapeHtml(build.classInfo.name.split(' ')[0])}${asc}</span>`);
      }
      if (build.pantheon) {
        chips.push(`<span class="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black" title="Pantheon: ${escapeHtml(build.pantheon.name)}">${build.pantheon.icon} ${escapeHtml(build.pantheon.name)}</span>`);
      }
      if (build.orb) {
        const isGalOrb = build.orb.id === 'orb_el_galaxy';
        const orbCls = isGalOrb
          ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 text-slate-950 border-cyan-200'
          : (build.orb.dragonOnly
            ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white border-fuchsia-400'
            : 'bg-cyan-100 text-cyan-900 border-cyan-300');
        chips.push(`<span class="px-1.5 py-0.5 rounded-md border text-[10px] font-black ${orbCls}" title="Orb: ${escapeHtml(build.orb.name)} Lv.${build.orb.level}">${build.orb.icon} Lv.${build.orb.level}</span>`);
      }
      (build.equipment || []).forEach((eq) => {
        chips.push(`<span class="lb-mini-chip ${getLbRarityChipStyle(eq.rarity)}" title="${escapeHtml(eq.name)} (Lv.${eq.level})">${eq.icon}</span>`);
      });
      (build.artifacts || []).forEach((ar) => {
        chips.push(`<span class="lb-mini-chip ${getLbRarityChipStyle(ar.rarity)}" title="Artifact: ${escapeHtml(ar.name)} (Lv.${ar.level})">${ar.icon}</span>`);
      });
      (build.pets || []).forEach((pt) => {
        chips.push(`<span class="lb-mini-chip border-pink-400 bg-pink-50" title="Pet: ${escapeHtml(pt.name)} (Lv.${pt.level})">${pt.icon}</span>`);
      });
      return chips.length > 0
        ? `<div class="flex flex-wrap items-center gap-1 mt-1">${chips.join('')}</div>`
        : '<span class="text-[10px] font-bold text-slate-400">No gear equipped</span>';
    }

    function renderLbFullBuildDrawer(build) {
      if (!build) {
        return '<div class="text-xs font-bold text-slate-400 text-center py-2">No detailed loadout recorded for this run.</div>';
      }
      const clsHtml = build.classInfo
        ? `<div class="rounded-xl bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 flex items-center gap-2">
            <span class="text-xl">${build.classInfo.icon}</span>
            <div class="min-w-0">
              <div class="text-[9px] font-black uppercase text-indigo-500">Hero Class</div>
              <div class="text-xs font-black text-indigo-950 truncate">${escapeHtml(build.classInfo.name)} ${build.classInfo.ascended ? '<span class="px-1 rounded bg-amber-400 text-slate-950 text-[9px]">ASCENDED</span>' : ''}</div>
            </div>
          </div>`
        : '';
      const godHtml = build.pantheon
        ? `<div class="rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 flex items-center gap-2">
            <span class="text-xl">${build.pantheon.icon}</span>
            <div class="min-w-0">
              <div class="text-[9px] font-black uppercase text-amber-600">Pantheon Blessing</div>
              <div class="text-xs font-black text-amber-950 truncate">Blessing of ${escapeHtml(build.pantheon.name)}</div>
            </div>
          </div>`
        : '';
      const isGalBuildOrb = Boolean(build.orb && build.orb.id === 'orb_el_galaxy');
      const orbHtml = build.orb
        ? `<div class="rounded-xl ${isGalBuildOrb ? 'bg-gradient-to-r from-slate-950 via-indigo-900 to-fuchsia-900 text-white border-cyan-300' : (build.orb.dragonOnly ? 'bg-gradient-to-r from-purple-900 via-fuchsia-900 to-amber-900 text-white border-fuchsia-400' : 'bg-cyan-50 text-cyan-950 border-cyan-300')} border px-2.5 py-1.5 flex items-center gap-2">
            <span class="text-xl">${build.orb.icon}</span>
            <div class="min-w-0">
              <div class="text-[9px] font-black uppercase ${isGalBuildOrb ? 'text-cyan-300' : (build.orb.dragonOnly ? 'text-amber-300' : 'text-cyan-600')}">${isGalBuildOrb ? 'Transcendent Galaxy Orb' : (build.orb.dragonOnly ? 'Mythic Dragon Orb' : 'Elemental Orb')}</div>
              <div class="text-xs font-black truncate">${escapeHtml(build.orb.name)} <span class="opacity-80">Lv.${build.orb.level}</span></div>
            </div>
          </div>`
        : `<div class="rounded-xl bg-slate-100 border border-slate-200 px-2.5 py-1.5 flex items-center gap-2 text-slate-500">
            <span class="text-lg">🐉</span>
            <div><div class="text-[9px] font-black uppercase">Dragon Form</div><div class="text-xs font-bold">Standard Dragon (No Orb)</div></div>
          </div>`;

      const slotOrder = [
        { key: 'weapon', label: 'Weapon', icon: '⚔️' },
        { key: 'head',   label: 'Head',   icon: '👑' },
        { key: 'armor',  label: 'Armor',  icon: '🛡️' },
        { key: 'boots',  label: 'Boots',  icon: '🪽' }
      ];
      const eqBySlot = {};
      (build.equipment || []).forEach((e) => { eqBySlot[e.slot] = e; });
      const eqCards = slotOrder.map((s) => {
        const it = eqBySlot[s.key];
        if (!it) {
          return `<div class="rounded-xl border border-dashed border-slate-300 bg-white/60 px-2 py-1.5 text-[10px] font-bold text-slate-400">${s.icon} ${s.label}: Empty</div>`;
        }
        return `<div class="rounded-xl border-2 ${getLbRarityChipStyle(it.rarity)} px-2 py-1.5 flex items-center gap-1.5">
          <span class="text-lg shrink-0">${it.icon}</span>
          <div class="min-w-0">
            <div class="text-[9px] font-black uppercase opacity-70">${s.label} • ${escapeHtml(it.rarity)}</div>
            <div class="text-[11px] font-black truncate">${escapeHtml(it.name)} <span class="opacity-75">Lv.${it.level}</span></div>
          </div>
        </div>`;
      }).join('');

      const artCards = (build.artifacts || []).length > 0
        ? build.artifacts.map((a) => `
          <div class="rounded-xl border-2 ${getLbRarityChipStyle(a.rarity)} px-2.5 py-1.5 flex items-center gap-2">
            <span class="text-lg shrink-0">${a.icon}</span>
            <div class="min-w-0">
              <div class="text-[9px] font-black uppercase opacity-70">🏺 Artifact • ${escapeHtml(a.rarity)}</div>
              <div class="text-[11px] font-black truncate">${escapeHtml(a.name)} Lv.${a.level}</div>
            </div>
          </div>`).join('')
        : '<div class="rounded-xl border border-dashed border-orange-200 bg-white/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-400">🏺 No Artifacts Equipped</div>';

      const petCards = (build.pets || []).length > 0
        ? build.pets.map((p) => `
          <div class="rounded-xl border-2 border-pink-300 bg-pink-50 text-pink-950 px-2.5 py-1.5 flex items-center gap-2">
            <span class="text-lg shrink-0">${p.icon}</span>
            <div class="min-w-0">
              <div class="text-[9px] font-black uppercase text-pink-600">🐾 Pet Companion</div>
              <div class="text-[11px] font-black truncate">${escapeHtml(p.name)} Lv.${p.level}</div>
            </div>
          </div>`).join('')
        : '<div class="rounded-xl border border-dashed border-pink-200 bg-white/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-400">🐾 No Pets Equipped</div>';

      return `
        <div class="lb-build-drawer bg-slate-50/95 rounded-2xl border-2 border-slate-200 p-3 space-y-2.5 text-left">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${clsHtml}${godHtml}${orbHtml}</div>
          <div>
            <div class="text-[10px] font-black uppercase text-slate-500 mb-1">⚔️ Equipped Gear (4 Slots)</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">${eqCards}</div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <div class="text-[10px] font-black uppercase text-orange-600 mb-1">🏺 Equipped Artifacts</div>
              <div class="grid grid-cols-1 gap-1.5">${artCards}</div>
            </div>
            <div>
              <div class="text-[10px] font-black uppercase text-pink-600 mb-1">🐾 Companion Pet Worms</div>
              <div class="grid grid-cols-1 gap-1.5">${petCards}</div>
            </div>
          </div>
        </div>
      `;
    }

    function renderLeaderboard(entries, mode) {
      const tbody = document.getElementById('lb-rows');
      const statusEl = document.getElementById('lb-status');
      const myRankEl = document.getElementById('lb-my-rank');
      const jumpBtn = document.getElementById('btn-lb-jump-me');
      if (!tbody || !statusEl || !myRankEl) return;

      const list = Array.isArray(entries) ? entries : LeaderboardService.getSorted();
      const top100 = list.slice(0, 100);
      const activeMode = mode || LeaderboardService.mode;

      statusEl.textContent = activeMode === 'cloud'
        ? `🌐 Live Global Top 100 (${top100.length}/100 Real Runs) — Click any slayer to inspect their Build!`
        : `🏆 Top 100 Leaderboard (${top100.length}/100 Real Runs) — Click any slayer to inspect their Build!`;

      // Highlight active range tab
      document.querySelectorAll('[data-lb-range]').forEach((btn) => {
        const isExtTab = btn.dataset.lbRange === 'extreme';
        const isSecTab = btn.dataset.lbRange === 'secret';
        const isActive = btn.dataset.lbRange === lbFilterState.range;
        if (isSecTab) {
          btn.className = isActive
            ? 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-yellow-300 bg-gradient-to-r from-amber-500 via-yellow-400 to-rose-500 text-slate-950 shadow-sm'
            : 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100';
        } else if (isExtTab) {
          btn.className = isActive
            ? 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-yellow-400 bg-gradient-to-r from-red-600 to-amber-500 text-white shadow-sm'
            : 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100';
        } else {
          btn.className = isActive
            ? 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-amber-500 bg-amber-400 text-slate-950 shadow-sm'
            : 'px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100';
        }
      });

      const inputNameEl = document.getElementById('username-input');
      const typedName = inputNameEl ? inputNameEl.value.trim() : '';
      const activeUser = (gameState.started ? gameState.username : (typedName || gameState.username || 'WormHero')).toLowerCase();

      if (!lbExpandedEntryId && LeaderboardService.lastSubmittedRunId) {
        lbExpandedEntryId = LeaderboardService.lastSubmittedRunId;
      }

      tbody.innerHTML = '';
      let myBestRank = -1;
      let myBestTime = 0;
      let myBestEntryId = null;

      list.forEach((entry, idx) => {
        if (myBestRank === -1 && entry.username.toLowerCase() === activeUser) {
          myBestRank = idx + 1;
          myBestTime = entry.timeMs;
          myBestEntryId = entry.id;
        }
      });

      const query = (lbFilterState.search || '').trim().toLowerCase();
      const visibleItems = top100
        .map((entry, idx) => ({ entry, rank: idx + 1 }))
        .filter(({ entry, rank }) => {
          if (lbFilterState.range === 'top10' && rank > 10) return false;
          if (lbFilterState.range === '11_50' && (rank < 11 || rank > 50)) return false;
          if (lbFilterState.range === '51_100' && rank < 51) return false;
          if (lbFilterState.range === 'extreme' && !entry.extreme) return false;
          if (lbFilterState.range === 'secret' && !entry.secretBoss) return false;
          if (query && !entry.username.toLowerCase().includes(query) && !(`#${rank}`).includes(query)) return false;
          return true;
        });

      if (top100.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="3" class="py-8 px-4 text-center text-xs font-bold text-slate-400">
              No real speedrun records yet — slay all 3 Final Bosses to claim #1! (Holds up to Top 100 runs)
            </td>
          </tr>
        `;
      } else if (visibleItems.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="3" class="py-6 px-4 text-center text-xs font-bold text-slate-400">
              No matching slayers in this range — clear search or switch tabs!
            </td>
          </tr>
        `;
      } else {
        visibleItems.forEach(({ entry, rank }) => {
          const isMe = entry.username.toLowerCase() === activeUser;
          const isLatest = LeaderboardService.lastSubmittedRunId &&
            (entry.id === LeaderboardService.lastSubmittedRunId || entry.clientRunId === LeaderboardService.lastSubmittedRunId);
          const isExpanded = lbExpandedEntryId === entry.id;
          const medal = rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`));
          const tr = document.createElement('tr');
          tr.dataset.lbEntryId = entry.id;
          tr.className = `lb-row-clickable cursor-pointer ${isLatest
            ? 'bg-amber-100/95'
            : (isMe ? 'bg-emerald-50/90' : '')}`;
          const subMeta = `Lv.${entry.level || 1} • ${entry.attempts || 0} spins`;
          const latestPill = isLatest
            ? '<span class="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-black uppercase">NEW</span>'
            : '';
          const youPill = isMe && !isLatest
            ? '<span class="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase">YOU</span>'
            : '';
          const extPill = (entry.extreme
            ? '<span class="lb-extreme-badge ml-1" title="Cleared on Extreme Mode!">💀 EXTREME</span>'
            : '') + (entry.secretBoss
            ? '<span class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-500 text-slate-950 border border-amber-600 text-[9px] font-black uppercase shadow-sm" title="Defeated 4th Secret Boss Sovereign Valdris 1v1!">👑 GREED SLAYER</span>'
            : '');
          tr.innerHTML = `
            <td class="py-2.5 px-3 font-display align-top whitespace-nowrap">${medal}</td>
            <td class="py-2.5 px-3 align-top">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="truncate max-w-[180px] font-extrabold text-slate-800">${escapeHtml(entry.username)}${latestPill}${youPill}</span>${extPill}
                <span class="text-[10px] font-bold text-slate-400">${subMeta}</span>
                <span class="ml-auto px-2 py-0.5 rounded-full text-[10px] font-black ${isExpanded ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'}">
                  ${isExpanded ? 'Hide Build ▴' : 'Build ▾'}
                </span>
              </div>
              ${renderLbBuildMiniStrip(entry.build)}
            </td>
            <td class="py-2.5 px-3 text-right font-display tabular-nums text-emerald-700 align-top whitespace-nowrap">${formatTime(entry.timeMs)}</td>
          `;
          tr.addEventListener('click', () => {
            if (typeof sound.playUiClick === 'function') sound.playUiClick();
            lbExpandedEntryId = isExpanded ? null : entry.id;
            renderLeaderboard(list, activeMode);
          });
          tbody.appendChild(tr);

          if (isExpanded) {
            const detailTr = document.createElement('tr');
            detailTr.className = 'bg-white';
            detailTr.innerHTML = `<td colspan="3" class="px-3 pb-3 pt-1">${renderLbFullBuildDrawer(entry.build)}</td>`;
            tbody.appendChild(detailTr);
          }
        });
      }

      if (myBestRank > 0) {
        myRankEl.classList.remove('hidden');
        myRankEl.textContent = `Your Best Rank (${gameState.started ? gameState.username : (typedName || gameState.username)}): #${myBestRank} of ${list.length} • ${formatTime(myBestTime)}`;
        if (jumpBtn) {
          jumpBtn.classList.remove('hidden');
          jumpBtn.dataset.targetId = myBestEntryId || '';
        }
      } else {
        myRankEl.classList.add('hidden');
        if (jumpBtn) jumpBtn.classList.add('hidden');
      }
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[ch]));
    }


    /* =========================================================================
       15B. VICTORY TROPHY GEM COLLECTION, VAULT & MYSTERY REVEAL CEREMONY
       ========================================================================= */
    const TROPHY_STORAGE_KEY = 'cacing_naga_trophy_gems_v1';

    const TrophyGemService = {
      data: { counts: {}, totalCollected: 0 },
      activeStorageKey: TROPHY_STORAGE_KEY,

      setStorageKey(key) {
        this.activeStorageKey = key || TROPHY_STORAGE_KEY;
        this.load();
        if (typeof renderStartTrophyPreview === 'function') renderStartTrophyPreview();
        if (typeof refreshMainMenuStats === 'function') refreshMainMenuStats();
        const vm = document.getElementById('trophy-vault-modal');
        if (vm && !vm.classList.contains('hidden') && typeof renderTrophyVaultModal === 'function') renderTrophyVaultModal();
      },

      load() {
        try {
          const raw = localStorage.getItem(this.activeStorageKey || TROPHY_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
              const counts = {};
              if (parsed.counts && typeof parsed.counts === 'object') {
                Object.keys(parsed.counts).forEach((k) => {
                  const v = Math.max(0, Math.floor(Number(parsed.counts[k]) || 0));
                  if (v > 0) counts[k] = v;
                });
              }
              const sum = Object.values(counts).reduce((a, b) => a + b, 0);
              this.data = { counts, totalCollected: Math.max(sum, Math.floor(Number(parsed.totalCollected) || 0)) };
              return this.data;
            }
          }
        } catch (e) {}
        this.data = { counts: {}, totalCollected: 0 };
        return this.data;
      },

      mergeCounts(incomingCounts, skipCloudSync = false) {
        if (!incomingCounts || typeof incomingCounts !== 'object') return;
        let changed = false;
        Object.keys(incomingCounts).forEach((k) => {
          const v = Math.max(0, Math.floor(Number(incomingCounts[k]) || 0));
          if (v > (this.data.counts[k] || 0)) {
            this.data.counts[k] = v;
            changed = true;
          }
        });
        if (changed) {
          this.data.totalCollected = this.getTotalCollected();
          this.save(skipCloudSync);
          if (typeof renderStartTrophyPreview === 'function') renderStartTrophyPreview();
          if (typeof refreshMainMenuStats === 'function') refreshMainMenuStats();
          const vm = document.getElementById('trophy-vault-modal');
          if (vm && !vm.classList.contains('hidden') && typeof renderTrophyVaultModal === 'function') renderTrophyVaultModal();
        }
      },

      save(skipCloudSync = false) {
        try {
          localStorage.setItem(this.activeStorageKey || TROPHY_STORAGE_KEY, JSON.stringify(this.data));
        } catch (e) {}
        if (!skipCloudSync && typeof RoyalAccountService !== 'undefined' && typeof RoyalAccountService.syncActiveVaultToCloud === 'function') {
          RoyalAccountService.syncActiveVaultToCloud();
        }
      },

      getCount(gemId) {
        return Math.max(0, Math.floor(Number(this.data.counts[gemId]) || 0));
      },

      getDiscoveredCount() {
        if (typeof VICTORY_TROPHY_GEMS === 'undefined') return 0;
        return VICTORY_TROPHY_GEMS.filter((g) => this.getCount(g.id) > 0).length;
      },

      getTotalCollected() {
        return Object.values(this.data.counts).reduce((a, b) => a + b, 0);
      },

      recordGem(gem) {
        if (!gem || !gem.id) return { isNew: false, count: 0, totalCollected: this.getTotalCollected(), discovered: this.getDiscoveredCount() };
        const prev = this.getCount(gem.id);
        const next = prev + 1;
        this.data.counts[gem.id] = next;
        this.data.totalCollected = this.getTotalCollected();
        this.save();
        if (typeof renderStartTrophyPreview === 'function') renderStartTrophyPreview();
        return {
          isNew: prev === 0,
          count: next,
          totalCollected: this.data.totalCollected,
          discovered: this.getDiscoveredCount()
        };
      }
    };
    TrophyGemService.load();
    // ---- ROYAL ACCOUNT, PEERJS LIVE SYNC & CLOUD DB SERVICE ----
    const ACCOUNT_STORE_KEY = 'cacing_naga_accounts_v1';
    const ACCOUNT_ACTIVE_KEY = 'cacing_naga_active_acc_v1';
    const FIREBASE_CFG_KEY = 'cacing_naga_firebase_cfg_v1';

    function hashPinSimple(pin) {
      let h = 2166136261;
      const s = String(pin || '');
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(36);
    }

    function legacyAccountId(username) {
      return String(username || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    }

    function normalizeAccountId(username) {
      const lower = String(username || '').trim().toLowerCase();
      if (/^[a-z0-9_]+$/.test(lower)) return lower;
      const slug = lower.replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 12) || 'acc';
      return `${slug}_${hashPinSimple(lower)}`;
    }

    function parseFirebaseConfigFlexible(rawText) {
      const s = String(rawText || '').trim();
      if (!s) throw new Error('Empty config');
      // 1. Direct JSON parse
      try {
        const direct = JSON.parse(s);
        if (direct && typeof direct === 'object') return direct;
      } catch (e) {}
      // 2. Extract object literal from Firebase Console JS snippet (e.g. const firebaseConfig = { apiKey: "..." };)
      const firstBrace = s.indexOf('{');
      const lastBrace = s.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        let objStr = s.slice(firstBrace, lastBrace + 1);
        objStr = objStr.replace(/\/\/[^\n]*/g, '');
        objStr = objStr.replace(/\/\*[\s\S]*?\*\//g, '');
        objStr = objStr.replace(/,\s*}/g, '}');
        objStr = objStr.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)/g, '$1"$2"$3');
        objStr = objStr.replace(/:\s*'([^']*)'/g, ': "$1"');
        const parsed = JSON.parse(objStr);
        if (parsed && typeof parsed === 'object') return parsed;
      }
      throw new Error('Could not parse Firebase config');
    }

    const RoyalAccountService = {
      accounts: {},
      activeId: null,
      _syncPeer: null,
      _syncTimeoutId: null,
      _syncMode: 'lb',
      _currentTab: 'profile',
      _cloudVaultSyncedOnce: false,

      init() {
        try {
          const raw = localStorage.getItem(ACCOUNT_STORE_KEY);
          if (raw) this.accounts = JSON.parse(raw) || {};
        } catch (e) { this.accounts = {}; }
        // Backwards-compatible migration: accounts created/signed-in locally before this update stay unlocked on this device
        let migrated = false;
        Object.values(this.accounts).forEach((acc) => {
          if (acc && typeof acc.verifiedOnDevice !== 'boolean') {
            acc.verifiedOnDevice = !acc.fromCloud;
            migrated = true;
          }
        });
        try {
          const act = localStorage.getItem(ACCOUNT_ACTIVE_KEY);
          if (act && this.accounts[act]) {
            this.activeId = act;
            if (!this.accounts[act].verifiedOnDevice) {
              this.accounts[act].verifiedOnDevice = true;
              migrated = true;
            }
          }
        } catch (e) {}
        if (migrated) this.saveAccounts();
        this.applyActiveAccount(false);
      },

      saveAccounts() {
        try { localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(this.accounts)); } catch (e) {}
        try {
          if (this.activeId) localStorage.setItem(ACCOUNT_ACTIVE_KEY, this.activeId);
          else localStorage.removeItem(ACCOUNT_ACTIVE_KEY);
        } catch (e) {}
      },

      getActiveAccount() {
        return (this.activeId && this.accounts[this.activeId]) ? this.accounts[this.activeId] : null;
      },

      getAccountVaultKey(accId) {
        return accId ? `${TROPHY_STORAGE_KEY}_acc_${accId}` : TROPHY_STORAGE_KEY;
      },

      getGuestVaultCounts() {
        try {
          const raw = localStorage.getItem(TROPHY_STORAGE_KEY);
          if (raw) {
            const p = JSON.parse(raw);
            if (p && p.counts && typeof p.counts === 'object') return p.counts;
          }
        } catch (e) {}
        return {};
      },

      countVaultStats(countsObj) {
        if (!countsObj || typeof countsObj !== 'object') return { discovered: 0, total: 0 };
        let discovered = 0;
        let total = 0;
        Object.values(countsObj).forEach((v) => {
          const n = Math.max(0, Math.floor(Number(v) || 0));
          if (n > 0) {
            discovered++;
            total += n;
          }
        });
        return { discovered, total };
      },

      clearGuestVault() {
        try { localStorage.removeItem(TROPHY_STORAGE_KEY); } catch (e) {}
      },

      async claimGuestGemsIntoActiveAccount() {
        const acc = this.getActiveAccount();
        if (!acc) {
          this.setStatus('⚠️ Sign In or Create a Royal Account first to claim your Guest Vault & Rubies!', 'error');
          return;
        }
        const guestCounts = this.getGuestVaultCounts();
        const stats = this.countVaultStats(guestCounts);
        const hasGuestRubies = Boolean(window.RubyMetaSystem && typeof window.RubyMetaSystem.hasGuestData === 'function' && window.RubyMetaSystem.hasGuestData());
        if (stats.total <= 0 && !hasGuestRubies) {
          this.setStatus('No unclaimed Guest Trophy Gems or Rubies found on this device.', 'info');
          this.renderModal();
          return;
        }
        if (stats.total > 0) {
          TrophyGemService.mergeCounts(guestCounts, true);
          this.clearGuestVault();
        }
        if (hasGuestRubies) {
          window.RubyMetaSystem.claimGuestRubyMetaIntoActive();
        }
        await this.syncActiveVaultToCloud();
        this.updateMenuPill();
        this.renderModal();
        const parts = [];
        if (stats.total > 0) parts.push(`${stats.total} Trophy Gem${stats.total === 1 ? '' : 's'}`);
        if (hasGuestRubies) parts.push('Rubies, Ancient Goods & Cosmetics');
        this.setStatus(`✅ Imported Guest ${parts.join(' + ')} into "${acc.username}" & synced to Cloud!`, 'success');
      },

      setStatus(msg, tone = 'info') {
        const el = document.getElementById('account-status-msg');
        if (!el) return;
        el.textContent = msg;
        el.className = tone === 'error'
          ? 'text-xs sm:text-sm font-extrabold text-rose-300 mt-1'
          : (tone === 'success'
            ? 'text-xs sm:text-sm font-extrabold text-emerald-300 mt-1'
            : 'text-xs sm:text-sm font-bold text-sky-200/85 mt-1');
      },

      applyActiveAccount(pullCloud = true) {
        const acc = this.getActiveAccount();
        const key = acc ? this.getAccountVaultKey(acc.id) : TROPHY_STORAGE_KEY;
        TrophyGemService.setStorageKey(key);
        if (window.RubyMetaSystem && typeof window.RubyMetaSystem.setStorageKey === 'function') {
          window.RubyMetaSystem.setStorageKey(window.RubyMetaSystem.getStorageKeyForAccount(acc ? acc.id : null));
        }
        if (acc) {
          gameState.username = acc.username;
          const inp = document.getElementById('username-input');
          if (inp) inp.value = acc.username;
          if (pullCloud) this.pullActiveVaultFromCloud();
        }
        this.updateMenuPill();
        this.renderModal();
      },

      switchToVerifiedAccount(accId) {
        const acc = accId ? this.accounts[accId] : null;
        if (!acc) return;
        if (!acc.verifiedOnDevice) {
          const uInp = document.getElementById('acc-input-username');
          const pInp = document.getElementById('acc-input-pin');
          if (uInp) uInp.value = acc.username;
          if (pInp) { pInp.value = ''; pInp.focus(); }
          this.setStatus(`🔑 Enter the PIN for "${acc.username}" and click Sign In to unlock it on this device!`, 'info');
          return;
        }
        this.activeId = acc.id;
        this.saveAccounts();
        this.applyActiveAccount(true);
        this.syncActiveVaultToCloud();
        this.setStatus(`👑 Switched active account to "${acc.username}" (${TrophyGemService.getDiscoveredCount()}/30 Trophy Gems)!`, 'success');
      },

      lockAccountOnDevice(accId) {
        const acc = accId ? this.accounts[accId] : null;
        if (!acc) return;
        acc.verifiedOnDevice = false;
        acc.fromCloud = true;
        if (this.activeId === accId) {
          this.activeId = null;
          if (!gameState.started) {
            gameState.username = 'WormHero';
            const inp = document.getElementById('username-input');
            if (inp) inp.value = '';
          }
        }
        // If not connected to Cloud, remove local entry; if Cloud is active, keep as locked Cloud account
        if (!window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') {
          delete this.accounts[accId];
        }
        this.saveAccounts();
        this.applyActiveAccount(false);
        this.setStatus(`🔒 Locked "${acc.username}" on this device (PIN required to sign back in; Cloud data stays safe!).`, 'info');
      },

      getVaultCountsForAccountId(accId) {
        try {
          const raw = localStorage.getItem(this.getAccountVaultKey(accId));
          if (raw) {
            const p = JSON.parse(raw);
            if (p && p.counts && typeof p.counts === 'object') return p.counts;
          }
        } catch (e) {}
        return {};
      },

      mergeVaultCountsForAccountId(accId, incomingCounts) {
        if (!accId || !incomingCounts || typeof incomingCounts !== 'object') return false;
        const key = this.getAccountVaultKey(accId);
        let cur = { counts: {}, totalCollected: 0 };
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.counts && typeof parsed.counts === 'object') cur.counts = Object.assign({}, parsed.counts);
          }
        } catch (e) {}
        let changed = false;
        Object.keys(incomingCounts).forEach((k) => {
          const v = Math.max(0, Math.floor(Number(incomingCounts[k]) || 0));
          if (v > (cur.counts[k] || 0)) {
            cur.counts[k] = v;
            changed = true;
          }
        });
        if (changed) {
          cur.totalCollected = Object.values(cur.counts).reduce((a, b) => a + b, 0);
          try { localStorage.setItem(key, JSON.stringify(cur)); } catch (e) {}
        }
        return changed;
      },

      applyCloudAccountsSnapshot(cloudAccounts) {
        if (!Array.isArray(cloudAccounts)) return;
        let accListChanged = false;
        cloudAccounts.forEach((remote) => {
          if (!remote || !remote.id || !remote.username) return;
          const rid = String(remote.id).slice(0, 48);
          const localAcc = this.accounts[rid];
          if (!localAcc) {
            this.accounts[rid] = {
              id: rid,
              username: String(remote.username).slice(0, 16),
              pinHash: String(remote.pinHash || ''),
              createdAt: Number(remote.createdAt) || Date.now(),
              fromCloud: true,
              verifiedOnDevice: false
            };
            accListChanged = true;
          } else if (remote.pinHash && !localAcc.pinHash) {
            localAcc.pinHash = String(remote.pinHash);
            accListChanged = true;
          }
          // Merge remote Trophy Gem counts non-destructively (Math.max per gem!)
          if (remote.trophyCounts && typeof remote.trophyCounts === 'object') {
            if (rid === this.activeId) {
              TrophyGemService.mergeCounts(remote.trophyCounts, true);
            } else {
              this.mergeVaultCountsForAccountId(rid, remote.trophyCounts);
            }
          }
          if (remote.rubyMeta && typeof remote.rubyMeta === 'object' && window.RubyMetaSystem && typeof window.RubyMetaSystem.mergeIncomingForAccountId === 'function') {
            window.RubyMetaSystem.mergeIncomingForAccountId(rid, remote.rubyMeta);
          }
        });
        if (accListChanged) this.saveAccounts();
        this.updateMenuPill();
        this.renderModal();
      },

      async pushAllLocalAccountsToCloud() {
        if (!window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') return 0;
        if (typeof window.CloudLeaderboard._cloudSaveAccountFn !== 'function') return 0;
        let pushed = 0;
        for (const acc of Object.values(this.accounts)) {
          // Only push accounts actually created/unlocked on THIS device!
          if (!acc || !acc.id || !acc.pinHash || !acc.verifiedOnDevice) continue;
          try {
            const localCounts = acc.id === this.activeId
              ? Object.assign({}, TrophyGemService.data.counts || {})
              : Object.assign({}, this.getVaultCountsForAccountId(acc.id));
            const mergedCounts = Object.assign({}, localCounts);
            let mergedRuby = (window.RubyMetaSystem && typeof window.RubyMetaSystem.getDataForAccountId === 'function')
              ? window.RubyMetaSystem.getDataForAccountId(acc.id) : null;
            if (typeof window.CloudLeaderboard._cloudLoadAccountFn === 'function') {
              const remote = await window.CloudLeaderboard._cloudLoadAccountFn(acc.id);
              if (remote) {
                if (remote.pinHash && remote.pinHash !== acc.pinHash) continue;
                if (remote.trophyCounts && typeof remote.trophyCounts === 'object') {
                  Object.keys(remote.trophyCounts).forEach((k) => {
                    const rv = Math.max(0, Math.floor(Number(remote.trophyCounts[k]) || 0));
                    if (rv > (mergedCounts[k] || 0)) mergedCounts[k] = rv;
                  });
                }
                if (mergedRuby && remote.rubyMeta && typeof remote.rubyMeta === 'object') {
                  mergedRuby = window.RubyMetaSystem.mergeRubyMetaObjects(mergedRuby, remote.rubyMeta);
                }
              }
            }
            if (acc.id === this.activeId) TrophyGemService.mergeCounts(mergedCounts, true);
            else this.mergeVaultCountsForAccountId(acc.id, mergedCounts);
            if (mergedRuby && window.RubyMetaSystem) {
              window.RubyMetaSystem.mergeIncomingForAccountId(acc.id, mergedRuby);
            }
            const pushPayload = {
              id: acc.id,
              username: acc.username,
              pinHash: acc.pinHash,
              trophyCounts: mergedCounts,
              updatedAt: Date.now()
            };
            if (mergedRuby) pushPayload.rubyMeta = mergedRuby;
            await window.CloudLeaderboard._cloudSaveAccountFn(acc.id, pushPayload);
            pushed++;
          } catch (e) {
            if (window.CloudLeaderboard) {
              window.CloudLeaderboard._cloudLastError = (e && (e.code || e.message)) || 'Account upload failed';
            }
          }
        }
        return pushed;
      },

      async onCloudConnected() {
        if (!window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') return;
        this._cloudVaultSyncedOnce = true;
        await this.pullActiveVaultFromCloud();
        await this.pushAllLocalAccountsToCloud();
        this.updateMenuPill();
        this.renderModal();
      },

      async forceSyncAllNow() {
        if (!window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') {
          this.setStatus('⚠️ Connect Global Cloud DB first (or use Live Device Sync tab)!', 'error');
          return;
        }
        this.setStatus('⏳ Syncing Leaderboard, Accounts & Trophy Vaults with Cloud...', 'info');
        try {
          if (typeof window.CloudLeaderboard._cloudFetchAllNowFn === 'function') {
            await window.CloudLeaderboard._cloudFetchAllNowFn();
          }
          const pushedAccs = await this.pushAllLocalAccountsToCloud();
          let pushedLb = 0;
          if (typeof window.CloudLeaderboard._cloudWriteFn === 'function') {
            for (const rec of window.CloudLeaderboard.getSorted().slice(0, 40)) {
              try { await window.CloudLeaderboard._cloudWriteFn(window.CloudLeaderboard, rec); pushedLb++; } catch (e) {}
            }
          }
          if (typeof window.CloudLeaderboard._cloudFetchAllNowFn === 'function') {
            const st = await window.CloudLeaderboard._cloudFetchAllNowFn();
            const guestHint = !this.activeId ? ' (Sign into a Royal Account in Tab 1 to load your synced Gem Vault!)' : '';
            this.setStatus(`✅ Cloud Sync complete! (${st.lbCount} Leaderboard runs • ${st.accCount} Royal Accounts synced!)${guestHint}`, 'success');
          } else {
            this.setStatus(`✅ Cloud Sync complete! (Pushed ${pushedLb} runs & ${pushedAccs} accounts)`, 'success');
          }
          this.updateMenuPill();
          this.renderModal();
        } catch (err) {
          const msg = (err && (err.code || err.message)) || 'Sync failed';
          this.setStatus(`❌ Cloud Sync error: ${msg}`, 'error');
        }
      },

      async syncActiveVaultToCloud() {
        const acc = this.getActiveAccount();
        if (!acc || !window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') return;
        if (typeof window.CloudLeaderboard._cloudSaveAccountFn !== 'function') return;
        try {
          const mergedCounts = Object.assign({}, TrophyGemService.data.counts || {});
          let mergedRuby = (window.RubyMetaSystem && typeof window.RubyMetaSystem.sanitizeData === 'function')
            ? window.RubyMetaSystem.sanitizeData(window.RubyMetaSystem.data) : null;
          if (typeof window.CloudLeaderboard._cloudLoadAccountFn === 'function') {
            const remote = await window.CloudLeaderboard._cloudLoadAccountFn(acc.id);
            if (remote) {
              if (remote.pinHash && remote.pinHash !== acc.pinHash) return;
              if (remote.trophyCounts && typeof remote.trophyCounts === 'object') {
                Object.keys(remote.trophyCounts).forEach((k) => {
                  const rv = Math.max(0, Math.floor(Number(remote.trophyCounts[k]) || 0));
                  if (rv > (mergedCounts[k] || 0)) mergedCounts[k] = rv;
                });
                TrophyGemService.mergeCounts(mergedCounts, true);
              }
              if (mergedRuby && remote.rubyMeta && typeof remote.rubyMeta === 'object') {
                mergedRuby = window.RubyMetaSystem.mergeRubyMetaObjects(mergedRuby, remote.rubyMeta);
                window.RubyMetaSystem.mergeIncomingData(mergedRuby, true);
              }
            }
          }
          const savePayload = {
            id: acc.id,
            username: acc.username,
            pinHash: acc.pinHash,
            trophyCounts: mergedCounts,
            updatedAt: Date.now()
          };
          if (mergedRuby) savePayload.rubyMeta = mergedRuby;
          await window.CloudLeaderboard._cloudSaveAccountFn(acc.id, savePayload);
        } catch (e) {
          if (window.CloudLeaderboard) {
            window.CloudLeaderboard._cloudLastError = (e && (e.code || e.message)) || 'Vault cloud write failed';
          }
        }
      },

      async pullActiveVaultFromCloud() {
        const acc = this.getActiveAccount();
        if (!acc || !window.CloudLeaderboard || window.CloudLeaderboard.mode !== 'cloud') return;
        if (typeof window.CloudLeaderboard._cloudLoadAccountFn === 'function') {
          try {
            const remote = await window.CloudLeaderboard._cloudLoadAccountFn(acc.id);
            if (remote && remote.pinHash === acc.pinHash) {
              if (remote.trophyCounts) TrophyGemService.mergeCounts(remote.trophyCounts, true);
              if (remote.rubyMeta && window.RubyMetaSystem && typeof window.RubyMetaSystem.mergeIncomingData === 'function') {
                window.RubyMetaSystem.mergeIncomingData(remote.rubyMeta, true);
              }
              this.renderModal();
            }
          } catch (e) {}
        }
      },

      async createAccount(rawName, rawPin) {
        const username = String(rawName || '').trim().slice(0, 16);
        const pin = String(rawPin || '').trim();
        if (username.length < 2) { this.setStatus('⚠️ Enter an account username (2–16 chars)!', 'error'); return; }
        if (pin.length < 4) { this.setStatus('⚠️ Enter a Passcode / PIN (at least 4 characters)!', 'error'); return; }
        const id = normalizeAccountId(username);
        const legId = legacyAccountId(username);
        if (this.accounts[id] || (legId !== id && this.accounts[legId] && String(this.accounts[legId].username || '').toLowerCase() === username.toLowerCase())) {
          this.setStatus('⚠️ That username already exists — enter its PIN and click Sign In instead!', 'error');
          return;
        }
        if (window.CloudLeaderboard && window.CloudLeaderboard.mode === 'cloud' && typeof window.CloudLeaderboard._cloudLoadAccountFn === 'function') {
          try {
            const existingCloud = await window.CloudLeaderboard._cloudLoadAccountFn(id);
            if (existingCloud && existingCloud.pinHash) {
              this.setStatus('⚠️ That username is already registered in Global Cloud DB — click Sign In instead!', 'error');
              return;
            }
          } catch (e) {}
        }
        const pinHash = hashPinSimple(pin);
        const guestCounts = !this.activeId ? this.getGuestVaultCounts() : {};
        const guestStats = this.countVaultStats(guestCounts);
        this.accounts[id] = { id, username, pinHash, createdAt: Date.now(), fromCloud: false, verifiedOnDevice: true };
        this.activeId = id;
        this.saveAccounts();
        this.applyActiveAccount(false);
        if (guestStats.total > 0) {
          TrophyGemService.mergeCounts(guestCounts, true);
          this.clearGuestVault();
        }
        if (window.RubyMetaSystem && typeof window.RubyMetaSystem.claimGuestRubyMetaIntoActive === 'function') {
          window.RubyMetaSystem.claimGuestRubyMetaIntoActive();
        }
        await this.syncActiveVaultToCloud();
        const pinEl = document.getElementById('acc-input-pin');
        if (pinEl) pinEl.value = '';
        this.renderModal();
        const extra = guestStats.total > 0 ? ` (+${guestStats.total} Guest Trophy Gems imported!)` : '';
        this.setStatus(`✅ Royal Account "${username}" created, signed in & synced!${extra}`, 'success');
      },

      async signIn(rawName, rawPin) {
        const username = String(rawName || '').trim().slice(0, 16);
        const pin = String(rawPin || '').trim();
        if (username.length < 2 || pin.length < 4) {
          this.setStatus('⚠️ Enter your Username and 4+ character Passcode!', 'error');
          return;
        }
        const id = normalizeAccountId(username);
        const legId = legacyAccountId(username);
        const pinHash = hashPinSimple(pin);
        const localMatchId = this.accounts[id] ? id : ((legId !== id && this.accounts[legId] && String(this.accounts[legId].username || '').toLowerCase() === username.toLowerCase()) ? legId : null);
        if (localMatchId) {
          if (this.accounts[localMatchId].pinHash !== pinHash) {
            this.setStatus('❌ Wrong passcode for this Royal Account!', 'error');
            return;
          }
          this.accounts[localMatchId].verifiedOnDevice = true;
          this.activeId = localMatchId;
          this.saveAccounts();
          this.applyActiveAccount(true);
          await this.syncActiveVaultToCloud();
          const pinEl = document.getElementById('acc-input-pin');
          if (pinEl) pinEl.value = '';
          this.renderModal();
          this.setStatus(`✅ Welcome back, ${this.accounts[localMatchId].username}! (${TrophyGemService.getDiscoveredCount()}/30 Trophy Gems loaded!)`, 'success');
          return;
        }
        if (window.CloudLeaderboard && window.CloudLeaderboard.mode === 'cloud' && typeof window.CloudLeaderboard._cloudLoadAccountFn === 'function') {
          try {
            let remoteId = id;
            let remote = await window.CloudLeaderboard._cloudLoadAccountFn(id);
            if (!remote && legId !== id) {
              const legRemote = await window.CloudLeaderboard._cloudLoadAccountFn(legId);
              if (legRemote && String(legRemote.username || '').toLowerCase() === username.toLowerCase()) {
                remote = legRemote;
                remoteId = legId;
              }
            }
            if (remote) {
              if (remote.pinHash !== pinHash) {
                this.setStatus('❌ Wrong passcode for Cloud Royal Account!', 'error');
                return;
              }
              this.accounts[remoteId] = { id: remoteId, username: remote.username || username, pinHash, createdAt: Number(remote.createdAt) || Date.now(), fromCloud: false, verifiedOnDevice: true };
              this.activeId = remoteId;
              this.saveAccounts();
              this.applyActiveAccount(false);
              if (remote.trophyCounts) TrophyGemService.mergeCounts(remote.trophyCounts, true);
              if (remote.rubyMeta && window.RubyMetaSystem && typeof window.RubyMetaSystem.mergeIncomingData === 'function') {
                window.RubyMetaSystem.mergeIncomingData(remote.rubyMeta, true);
              }
              const pinEl = document.getElementById('acc-input-pin');
              if (pinEl) pinEl.value = '';
              this.renderModal();
              this.setStatus(`☁️ Signed into "${this.accounts[remoteId].username}" & loaded ${TrophyGemService.getDiscoveredCount()}/30 Trophy Gems!`, 'success');
              return;
            }
          } catch (e) {}
        }
        this.setStatus('⚠️ Account not found — click Create New to register it on this Cloud DB!', 'error');
      },

      signOut() {
        this.activeId = null;
        this._cloudVaultSyncedOnce = false;
        this.saveAccounts();
        if (!gameState.started) {
          gameState.username = 'WormHero';
          const inp = document.getElementById('username-input');
          if (inp) inp.value = '';
        }
        this.applyActiveAccount(false);
        this.setStatus('Signed out to Guest profile (your Royal Accounts remain safely saved & synced).', 'info');
      },

      buildTransferPayload(includeAccount = true) {
        const acc = this.getActiveAccount();
        const lb = (window.CloudLeaderboard && typeof window.CloudLeaderboard.getSorted === 'function')
          ? window.CloudLeaderboard.getSorted() : [];
        const allAccs = includeAccount
          ? Object.values(this.accounts).map((a) => ({
              id: a.id,
              username: a.username,
              pinHash: a.pinHash,
              trophyCounts: a.id === this.activeId
                ? Object.assign({}, TrophyGemService.data.counts || {})
                : Object.assign({}, this.getVaultCountsForAccountId(a.id)),
              rubyMeta: (window.RubyMetaSystem && typeof window.RubyMetaSystem.getDataForAccountId === 'function')
                ? window.RubyMetaSystem.getDataForAccountId(a.id) : null
            }))
          : [];
        return {
          v: 1,
          lb,
          allAccounts: allAccs,
          account: includeAccount ? {
            id: acc ? acc.id : null,
            username: acc ? acc.username : (gameState.username || 'WormHero'),
            pinHash: acc ? acc.pinHash : null,
            trophyCounts: Object.assign({}, TrophyGemService.data.counts || {}),
            rubyMeta: (window.RubyMetaSystem && typeof window.RubyMetaSystem.sanitizeData === 'function')
              ? window.RubyMetaSystem.sanitizeData(window.RubyMetaSystem.data) : null
          } : null
        };
      },

      applyTransferPayload(payload, allowAccountImport = true) {
        if (!payload || typeof payload !== 'object' || payload.v !== 1 || (!Array.isArray(payload.lb) && (!payload.account || typeof payload.account !== 'object') && !Array.isArray(payload.allAccounts))) {
          this.setStatus('❌ Invalid sync payload — expected a valid Royal Sync code!', 'error');
          return false;
        }
        let lbAdded = 0;
        if (Array.isArray(payload.lb) && window.CloudLeaderboard && typeof window.CloudLeaderboard.mergeExternalEntries === 'function') {
          lbAdded = window.CloudLeaderboard.mergeExternalEntries(payload.lb);
        }
        let vaultImported = false;
        if (allowAccountImport) {
          if (Array.isArray(payload.allAccounts) && payload.allAccounts.length > 0) {
            this.applyCloudAccountsSnapshot(payload.allAccounts);
            vaultImported = true;
          }
          if (payload.account && typeof payload.account === 'object') {
            const a = payload.account;
            if (a.id && a.username && a.pinHash) {
              const safeId = String(a.id).slice(0, 48);
              this.accounts[safeId] = { id: safeId, username: String(a.username).slice(0, 16), pinHash: String(a.pinHash), createdAt: Date.now(), fromCloud: false, verifiedOnDevice: true };
              this.activeId = safeId;
              this.saveAccounts();
              this.applyActiveAccount(false);
            }
            if (a.trophyCounts && typeof a.trophyCounts === 'object') {
              TrophyGemService.mergeCounts(a.trophyCounts);
              vaultImported = true;
            }
            if (a.rubyMeta && typeof a.rubyMeta === 'object' && window.RubyMetaSystem && typeof window.RubyMetaSystem.mergeIncomingData === 'function') {
              window.RubyMetaSystem.mergeIncomingData(a.rubyMeta);
              vaultImported = true;
            }
          }
        }
        this.updateMenuPill();
        this.renderModal();
        const msg = vaultImported
          ? `✅ Synced Account + Trophy Vault (${TrophyGemService.getDiscoveredCount()}/30 Gems) & merged +${lbAdded} Leaderboard runs!`
          : `✅ Leaderboard synced! Merged +${lbAdded} new runs across devices!`;
        this.setStatus(msg, 'success');
        if (typeof showToast === 'function') showToast(msg, 'success', true);
        return true;
      },

      startLiveBeamHost(mode = 'lb') {
        if (typeof window.Peer === 'undefined') {
          this.setStatus('⚠️ PeerJS not available — use the Portable Copy/Paste Code below!', 'error');
          return;
        }
        this.stopSyncPeer();
        this._syncMode = mode;
        const code = `SYNC-${Math.floor(1000 + Math.random() * 9000)}`;
        const peer = new window.Peer('ccnn-sync-v1-' + code);
        this._syncPeer = peer;
        const box = document.getElementById('acc-beam-code-box');
        const disp = document.getElementById('acc-beam-code-display');
        if (disp) disp.textContent = code;
        if (box) box.classList.remove('hidden');
        this.setStatus(`⏳ Opening Live Sync Channel ${code}...`, 'info');

        peer.on('open', () => {
          this.setStatus(
            mode === 'full'
              ? `📡 Ready! Enter ${code} on your other device to transfer Account + Vault + Leaderboard!`
              : `📡 Ready! Enter ${code} on your friend's device to merge both Leaderboards!`,
            'success'
          );
        });
        peer.on('connection', (conn) => {
          let sentToReceiver = false;
          const sendHostData = () => {
            if (sentToReceiver || !conn.open) return;
            sentToReceiver = true;
            try { conn.send({ type: 'sync_payload', mode, payload: this.buildTransferPayload(mode === 'full') }); } catch (e) {}
          };
          conn.on('data', (msg) => {
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'sync_hello' || msg.type === 'sync_return_lb') {
              let added = 0;
              if (Array.isArray(msg.lb) && window.CloudLeaderboard) {
                added = window.CloudLeaderboard.mergeExternalEntries(msg.lb);
              }
              if (mode === 'full' && Array.isArray(msg.allAccounts)) {
                this.applyCloudAccountsSnapshot(msg.allAccounts);
              }
              sendHostData();
              if (msg.type === 'sync_return_lb') {
                try { conn.send({ type: 'sync_ack', added }); } catch (e) {}
                this.setStatus(`✅ Two-way Live Sync complete! Merged +${added} Leaderboard runs from the other device!`, 'success');
                if (typeof showToast === 'function') showToast(`🏆 Live Sync complete (+${added} runs merged)!`, 'success', true);
                if (this._syncTimeoutId) clearTimeout(this._syncTimeoutId);
                this._syncTimeoutId = setTimeout(() => this.stopSyncPeer(), 1200);
              }
            } else if (msg.type === 'sync_done') {
              this.setStatus('✅ Two-way Live Sync complete across both devices!', 'success');
              if (typeof showToast === 'function') showToast('🏆 Two-way Live Sync complete!', 'success', true);
              if (this._syncTimeoutId) clearTimeout(this._syncTimeoutId);
              this._syncTimeoutId = setTimeout(() => this.stopSyncPeer(), 900);
            }
          });
          conn.on('open', () => {
            // Fallback in case older client doesn't send sync_hello within 400ms
            setTimeout(sendHostData, 400);
          });
        });
        peer.on('error', () => {
          this.setStatus('⚠️ Could not open Live Sync channel — try again or use Portable Code!', 'error');
          this.stopSyncPeer();
        });
      },

      receiveLiveBeam(rawCode) {
        if (typeof window.Peer === 'undefined') {
          this.setStatus('⚠️ PeerJS not available — use Portable Copy/Paste Code!', 'error');
          return;
        }
        const clean = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
        if (!clean) { this.setStatus('⚠️ Enter a valid SYNC-XXXX code!', 'error'); return; }
        const code = clean.startsWith('SYNC-') ? clean : `SYNC-${clean}`;
        this.stopSyncPeer();
        this.setStatus(`⏳ Connecting to ${code}...`, 'info');
        const peer = new window.Peer();
        this._syncPeer = peer;
        let receivedPayload = false;

        this._syncTimeoutId = setTimeout(() => {
          if (!receivedPayload) {
            this.setStatus(`⚠️ Timed out connecting to ${code}. Make sure the other device is still hosting the code!`, 'error');
            this.stopSyncPeer();
          }
        }, 12000);

        peer.on('open', () => {
          const conn = peer.connect('ccnn-sync-v1-' + code, { reliable: true });
          conn.on('open', () => {
            // Receiver initiates handshake once channel is guaranteed open!
            const myPayload = this.buildTransferPayload(true);
            try { conn.send({ type: 'sync_hello', lb: myPayload.lb, allAccounts: myPayload.allAccounts }); } catch (e) {}
          });
          conn.on('data', (msg) => {
            if (msg && msg.type === 'sync_payload' && msg.payload && !receivedPayload) {
              receivedPayload = true;
              this.applyTransferPayload(msg.payload, msg.mode === 'full');
              try { conn.send({ type: 'sync_done' }); } catch (e) {}
              if (this._syncTimeoutId) clearTimeout(this._syncTimeoutId);
              this._syncTimeoutId = setTimeout(() => this.stopSyncPeer(), 1200);
            }
          });
          conn.on('error', () => {
            this.setStatus(`⚠️ Could not connect to ${code}. Check the code!`, 'error');
            this.stopSyncPeer();
          });
        });
        peer.on('error', () => {
          this.setStatus(`⚠️ Sync channel ${code} not found!`, 'error');
          this.stopSyncPeer();
        });
      },

      stopSyncPeer() {
        if (this._syncTimeoutId) {
          clearTimeout(this._syncTimeoutId);
          this._syncTimeoutId = null;
        }
        if (this._syncPeer) {
          try { this._syncPeer.destroy(); } catch (e) {}
          this._syncPeer = null;
        }
        const box = document.getElementById('acc-beam-code-box');
        if (box) box.classList.add('hidden');
      },

      exportPortableCode() {
        try {
          const json = JSON.stringify(this.buildTransferPayload(true));
          const b64 = btoa(unescape(encodeURIComponent(json)));
          const code = 'NAGA-ACC-' + b64;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).catch(() => {});
          }
          const inp = document.getElementById('acc-portable-input');
          if (inp) inp.value = code;
          this.setStatus('📋 Portable Sync Code copied! Paste it on any other device to sync Account, Vault & Leaderboard.', 'success');
        } catch (e) {
          this.setStatus('⚠️ Could not export sync code.', 'error');
        }
      },

      importPortableCode(rawCode) {
        try {
          const str = String(rawCode || '').trim();
          const b64 = str.startsWith('NAGA-ACC-') ? str.slice(9) : str;
          const json = decodeURIComponent(escape(atob(b64)));
          const payload = JSON.parse(json);
          this.applyTransferPayload(payload, true);
        } catch (e) {
          this.setStatus('❌ Invalid Portable Sync Code! Make sure you copied the full NAGA-ACC-... string.', 'error');
        }
      },

      setTab(tab) {
        this._currentTab = tab;
        ['profile', 'sync', 'cloud'].forEach((t) => {
          const p = document.getElementById(`acc-panel-${t}`);
          if (p) p.classList.toggle('hidden', t !== tab);
        });
        document.querySelectorAll('[data-acc-tab]').forEach((b) => {
          const on = b.dataset.accTab === tab;
          b.className = on
            ? 'px-4 py-1.5 rounded-full text-xs font-black bg-emerald-400 text-slate-950 border-2 border-emerald-100 shadow'
            : 'px-4 py-1.5 rounded-full text-xs font-black bg-white/10 text-sky-100 border border-white/20 hover:bg-white/20';
        });
      },

      updateMenuPill() {
        const acc = this.getActiveAccount();
        const lbl = document.getElementById('menu-account-label');
        const badge = document.getElementById('menu-account-badge');
        const isCloud = Boolean(window.CloudLeaderboard && window.CloudLeaderboard.mode === 'cloud');
        if (lbl) lbl.textContent = acc ? `Account: ${acc.username}` : 'Royal Account & Sync';
        if (badge) {
          badge.textContent = acc
            ? (isCloud ? '☁️ CLOUD SYNCED' : '✓ SIGNED IN • SYNC')
            : (isCloud ? '☁️ CLOUD • GUEST' : 'GUEST • SYNC ▸');
        }
      },

      renderModal() {
        const acc = this.getActiveAccount();
        const nameEl = document.getElementById('acc-current-name');
        const metaEl = document.getElementById('acc-current-meta');
        const logoutBtn = document.getElementById('btn-acc-logout');
        const listEl = document.getElementById('acc-saved-list');
        const cntBadge = document.getElementById('acc-switcher-count');
        const cloudPill = document.getElementById('acc-cloud-mode-pill');
        const fbArea = document.getElementById('acc-firebase-json');
        const guestNotice = document.getElementById('acc-guest-notice');
        const guestNoticeTxt = document.getElementById('acc-guest-notice-text');
        const claimGuestBtn = document.getElementById('btn-acc-claim-guest');
        const isCloud = Boolean(window.CloudLeaderboard && window.CloudLeaderboard.mode === 'cloud');

        if (nameEl) nameEl.textContent = acc ? `👑 ${acc.username}` : 'Guest Sovereign (Local Only)';
        const curRubies = (window.RubyMetaSystem && window.RubyMetaSystem.data) ? (window.RubyMetaSystem.data.rubies || 0) : 0;
        if (metaEl) {
          metaEl.textContent = `♦️ ${curRubies.toLocaleString()} Rubies • ${TrophyGemService.getDiscoveredCount()}/30 Trophy Gems • ${acc ? (isCloud ? '☁️ Cloud Synced' : '💾 Local Vault') : '⚠️ Guest Mode (Local Only)'}`;
        }
        if (logoutBtn) logoutBtn.classList.toggle('hidden', !acc);

        // Smart Guest Reminder & One-Click Unclaimed Guest Trophy Gems + Rubies Migration!
        const guestStats = this.countVaultStats(this.getGuestVaultCounts());
        const hasGuestRubies = Boolean(window.RubyMetaSystem && typeof window.RubyMetaSystem.hasGuestData === 'function' && window.RubyMetaSystem.hasGuestData());
        if (guestNotice && guestNoticeTxt && claimGuestBtn) {
          if (acc && (guestStats.total > 0 || hasGuestRubies)) {
            guestNotice.classList.remove('hidden');
            guestNoticeTxt.textContent = `🎁 Found unclaimed Guest progress (${guestStats.total} Trophy Gems${hasGuestRubies ? ' + Rubies/Ancient/Cosmetics' : ''}) on this device!`;
            claimGuestBtn.classList.remove('hidden');
            claimGuestBtn.textContent = `📥 Import into ${acc.username}`;
          } else if (!acc && isCloud) {
            guestNotice.classList.remove('hidden');
            guestNoticeTxt.textContent = (guestStats.total > 0 || hasGuestRubies)
              ? `⚠️ You have Guest progress stored locally! Create a New Account (or Sign In & Import) to sync your Gems & Rubies across devices.`
              : '☁️ Cloud DB connected! Sign into a Royal Account (or Create New) so your Trophy Vault, Rubies & Cosmetics sync across devices.';
            claimGuestBtn.classList.add('hidden');
          } else {
            guestNotice.classList.add('hidden');
            claimGuestBtn.classList.add('hidden');
          }
        }

        if (cloudPill) {
          cloudPill.textContent = isCloud ? '☁️ CLOUD CONNECTED' : 'LOCAL + CO-OP SYNC';
          cloudPill.className = isCloud
            ? 'px-3 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300 text-[10px] font-black text-emerald-200'
            : 'px-3 py-0.5 rounded-full bg-slate-800 border border-slate-500 text-[10px] font-black text-slate-300';
        }
        const diagEl = document.getElementById('acc-cloud-diag');
        if (diagEl) {
          const lbRef = window.CloudLeaderboard;
          if (isCloud && lbRef && lbRef._cloudStats) {
            const st = lbRef._cloudStats;
            diagEl.className = 'rounded-xl bg-emerald-950/75 border border-emerald-400/60 px-3.5 py-2 text-[11px] font-bold text-emerald-200';
            diagEl.textContent = `☁️ Connected to "${st.projectId || 'Firebase'}" (${st.authMode}) • ${st.lbCount} Leaderboard runs & ${st.accCount} Royal Accounts live-synced!`;
          } else if (lbRef && lbRef._cloudLastError) {
            diagEl.className = 'rounded-xl bg-rose-950/80 border border-rose-400/70 px-3.5 py-2 text-[11px] font-bold text-rose-200';
            diagEl.textContent = `⚠️ Cloud Error: ${lbRef._cloudLastError} — Check Firestore Rules: allow read, write: if true;`;
          } else {
            diagEl.className = 'rounded-xl bg-slate-950/80 border border-white/15 px-3.5 py-2 text-[11px] font-bold text-sky-200/90';
            diagEl.textContent = 'Status: Local + Live Peer Sync mode. Paste Firebase config above to connect 24/7 Cloud DB.';
          }
        }
        if (fbArea && !fbArea.value) {
          try { fbArea.value = localStorage.getItem(FIREBASE_CFG_KEY) || ''; } catch (e) {}
        }

        if (listEl) {
          const all = Object.values(this.accounts).sort((a, b) => (a.username || '').localeCompare(b.username || ''));
          const unlocked = all.filter((a) => a.verifiedOnDevice);
          const lockedCloud = all.filter((a) => !a.verifiedOnDevice);
          if (cntBadge) cntBadge.textContent = `${unlocked.length} Unlocked • ${all.length} Total`;

          if (all.length === 0) {
            listEl.innerHTML = '<div class="text-slate-400 italic py-2">No Royal Accounts yet — create one on the left!</div>';
          } else {
            const renderRow = (a, isUnlocked) => {
              const isCur = a.id === this.activeId;
              const vCounts = isCur ? (TrophyGemService.data.counts || {}) : this.getVaultCountsForAccountId(a.id);
              const vs = this.countVaultStats(vCounts);
              const accRubyData = (window.RubyMetaSystem && typeof window.RubyMetaSystem.getDataForAccountId === 'function')
                ? window.RubyMetaSystem.getDataForAccountId(a.id) : null;
              const accRubies = accRubyData ? (accRubyData.rubies || 0) : 0;
              return `
                <div class="rounded-xl bg-slate-900/90 border ${isCur ? 'border-emerald-400 bg-emerald-950/35' : (isUnlocked ? 'border-cyan-400/40' : 'border-white/10')} px-2.5 py-2 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-display font-bold text-white truncate text-xs sm:text-sm">${isUnlocked ? '👑' : '☁️'} ${escapeHtml(a.username)}</div>
                    <div class="text-[10px] font-extrabold text-amber-300/90">♦️ ${accRubies.toLocaleString()} • 💎 ${vs.discovered}/30 Gems</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    ${isCur
                      ? '<span class="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black">✓ ACTIVE</span>'
                      : (isUnlocked
                        ? `<button type="button" data-acc-switch="${a.id}" class="px-2.5 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[10px] font-black">⚡ Switch</button>`
                        : `<button type="button" data-acc-fill="${a.id}" class="px-2.5 py-1 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 border border-amber-300/60 text-amber-200 text-[10px] font-black">🔑 Sign In</button>`
                      )
                    }
                    ${isUnlocked
                      ? `<button type="button" data-acc-lock="${a.id}" title="Lock on this device (requires PIN next time)" class="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-[10px] font-black">🔒</button>`
                      : ''
                    }
                  </div>
                </div>
              `;
            };

            let html = '';
            if (unlocked.length > 0) {
              html += '<div class="text-[10px] font-black uppercase tracking-wider text-emerald-300 mb-1">🔓 My Unlocked Accounts (1-Click Switch)</div>';
              html += unlocked.map((a) => renderRow(a, true)).join('');
            }
            if (lockedCloud.length > 0) {
              html += `<div class="text-[10px] font-black uppercase tracking-wider text-sky-300 ${unlocked.length > 0 ? 'mt-2.5' : ''} mb-1">☁️ Other Cloud Accounts (PIN Required)</div>`;
              html += lockedCloud.map((a) => renderRow(a, false)).join('');
            }
            listEl.innerHTML = html;

            listEl.querySelectorAll('[data-acc-switch]').forEach((btn) => {
              btn.addEventListener('click', () => this.switchToVerifiedAccount(btn.dataset.accSwitch));
            });
            listEl.querySelectorAll('[data-acc-fill]').forEach((btn) => {
              btn.addEventListener('click', () => this.switchToVerifiedAccount(btn.dataset.accFill));
            });
            listEl.querySelectorAll('[data-acc-lock]').forEach((btn) => {
              btn.addEventListener('click', () => this.lockAccountOnDevice(btn.dataset.accLock));
            });
          }
        }
      },

      openModal() {
        this.renderModal();
        const m = document.getElementById('account-modal');
        if (m) m.classList.remove('hidden');
      },

      closeModal() {
        this.stopSyncPeer();
        const box = document.getElementById('acc-beam-code-box');
        if (box) box.classList.add('hidden');
        const m = document.getElementById('account-modal');
        if (m) m.classList.add('hidden');
      }
    };
    window.RoyalAccountService = RoyalAccountService;


    // Shared 22-Cut Sculpted Gem Silhouette Generator (Normalized around 0,0 with radius R)
    function getTrophyGemOuterPoints(shape, R) {
      if (shape === 'pear' || shape === 'teardrop') {
        return [[0, -R * 1.18], [R * 0.54, -R * 0.25], [R * 0.78, R * 0.42], [R * 0.44, R * 0.96], [0, R * 1.12], [-R * 0.44, R * 0.96], [-R * 0.78, R * 0.42], [-R * 0.54, -R * 0.25]];
      }
      if (shape === 'pebble') {
        return [[-R * 0.45, -R * 0.88], [R * 0.52, -R * 0.82], [R * 0.92, -R * 0.18], [R * 0.78, R * 0.68], [0, R * 0.96], [-R * 0.76, R * 0.72], [-R * 0.94, -R * 0.12]];
      }
      if (shape === 'oval') {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          pts.push([Math.cos(a) * R * 0.80, Math.sin(a) * R * 1.08]);
        }
        return pts;
      }
      if (shape === 'hex') {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          pts.push([Math.cos(a) * R * 1.04, Math.sin(a) * R * 1.04]);
        }
        return pts;
      }
      if (shape === 'shield') {
        return [[-R * 0.84, -R * 0.88], [0, -R * 1.06], [R * 0.84, -R * 0.88], [R * 0.78, R * 0.18], [0, R * 1.16], [-R * 0.78, R * 0.18]];
      }
      if (shape === 'kite') {
        return [[0, -R * 1.20], [R * 0.86, -R * 0.24], [0, R * 1.18], [-R * 0.86, -R * 0.24]];
      }
      if (shape === 'trillion') {
        return [[0, -R * 1.14], [R * 0.62, -R * 0.18], [R * 1.04, R * 0.78], [0, R * 0.92], [-R * 1.04, R * 0.78], [-R * 0.62, -R * 0.18]];
      }
      if (shape === 'diamond') {
        return [[0, -R * 1.18], [R * 0.92, 0], [0, R * 1.18], [-R * 0.92, 0]];
      }
      if (shape === 'radiant') {
        return [[-R * 0.68, -R * 1.02], [R * 0.68, -R * 1.02], [R * 0.96, -R * 0.72], [R * 0.96, R * 0.72], [R * 0.68, R * 1.02], [-R * 0.68, R * 1.02], [-R * 0.96, R * 0.72], [-R * 0.96, -R * 0.72]];
      }
      if (shape === 'crescent') {
        return [[R * 0.35, -R * 1.10], [R * 0.88, -R * 0.45], [R * 0.88, R * 0.45], [R * 0.35, R * 1.10], [-R * 0.55, R * 0.88], [-R * 0.96, 0], [-R * 0.55, -R * 0.88]];
      }
      if (shape === 'cushion') {
        return [[-R * 0.56, -R * 0.92], [R * 0.56, -R * 0.92], [R * 0.92, -R * 0.56], [R * 0.92, R * 0.56], [R * 0.56, R * 0.92], [-R * 0.56, R * 0.92], [-R * 0.92, R * 0.56], [-R * 0.92, -R * 0.56]];
      }
      if (shape === 'marquise') {
        return [[0, -R * 1.22], [R * 0.58, -R * 0.50], [R * 0.74, 0], [R * 0.58, R * 0.50], [0, R * 1.22], [-R * 0.58, R * 0.50], [-R * 0.74, 0], [-R * 0.58, -R * 0.50]];
      }
      if (shape === 'heart') {
        return [[0, -R * 0.46], [R * 0.46, -R * 0.98], [R * 0.96, -R * 0.56], [R * 0.86, R * 0.12], [0, R * 1.12], [-R * 0.86, R * 0.12], [-R * 0.96, -R * 0.56], [-R * 0.46, -R * 0.98]];
      }
      if (shape === 'emerald') {
        return [[-R * 0.52, -R * 1.08], [R * 0.52, -R * 1.08], [R * 0.86, -R * 0.72], [R * 0.86, R * 0.72], [R * 0.52, R * 1.08], [-R * 0.52, R * 1.08], [-R * 0.86, R * 0.72], [-R * 0.86, -R * 0.72]];
      }
      if (shape === 'octagon') {
        const pts = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
          pts.push([Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02]);
        }
        return pts;
      }
      if (shape === 'prism') {
        return [[0, -R * 1.22], [R * 0.72, -R * 0.56], [R * 0.92, R * 0.25], [R * 0.42, R * 1.04], [-R * 0.42, R * 1.04], [-R * 0.92, R * 0.25], [-R * 0.72, -R * 0.56]];
      }
      if (shape === 'lotus') {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const rad = i % 2 === 0 ? R * 1.16 : R * 0.68;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        return pts;
      }
      if (shape === 'star') {
        const pts = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const rad = i % 2 === 0 ? R * 1.18 : R * 0.56;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        return pts;
      }
      if (shape === 'nova') {
        const pts = [];
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
          const rad = i % 2 === 0 ? R * 1.20 : R * 0.62;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        return pts;
      }
      if (shape === 'eclipse') {
        const pts = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const rad = i % 3 === 0 ? R * 1.20 : R * 0.78;
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        return pts;
      }
      if (shape === 'crown') {
        return [[0, -R * 1.18], [R * 0.44, -R * 0.62], [R * 0.94, -R * 0.86], [R * 0.84, R * 0.12], [R * 0.48, R * 0.78], [0, R * 1.16], [-R * 0.48, R * 0.78], [-R * 0.84, R * 0.12], [-R * 0.94, -R * 0.86], [-R * 0.44, -R * 0.62]];
      }
      if (shape === 'infinity') {
        const pts = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
          const rad = i % 5 === 0 ? R * 1.26 : (i % 2 === 0 ? R * 1.00 : R * 0.66);
          pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
        }
        return pts;
      }
      // Sovereign Singularity Prism: Radiant 16-Point Celestial Star-Diamond
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 4 === 0 ? R * 1.24 : (i % 2 === 0 ? R * 0.96 : R * 0.66);
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      return pts;
    }

    function buildTrophyGemSVG(gem, size = 48, blackened = false) {
      const uid = `tg_${gem.id}_${size}_${blackened ? 'b' : 'c'}_${Math.floor(Math.random() * 99999)}`;
      const cx = 50;
      const cy = 50;
      const outer = getTrophyGemOuterPoints(gem.shape, 36);
      const inner = outer.map(([x, y]) => [x * 0.52, y * 0.52]);
      const toStr = (pts) => pts.map(([x, y]) => `${(cx + x).toFixed(1)},${(cy + y).toFixed(1)}`).join(' ');

      let facetLines = '';
      for (let i = 0; i < outer.length; i++) {
        const ox = (cx + outer[i][0]).toFixed(1);
        const oy = (cy + outer[i][1]).toFixed(1);
        const ix = (cx + inner[i][0]).toFixed(1);
        const iy = (cy + inner[i][1]).toFixed(1);
        facetLines += `<line x1="${ox}" y1="${oy}" x2="${ix}" y2="${iy}" stroke="${blackened ? 'rgba(148,163,184,0.22)' : 'rgba(255,255,255,0.52)'}" stroke-width="1.4" />`;
      }

      if (blackened) {
        return `
          <svg width="${size}" height="${size}" viewBox="0 0 100 100" class="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="${uid}_bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#1e293b"/>
                <stop offset="55%" stop-color="#09090b"/>
                <stop offset="100%" stop-color="#020617"/>
              </linearGradient>
            </defs>
            <polygon points="${toStr(outer)}" fill="url(#${uid}_bg)" stroke="#475569" stroke-width="2.4" stroke-linejoin="round"/>
            ${facetLines}
            <polygon points="${toStr(inner)}" fill="rgba(30,41,59,0.55)" stroke="rgba(148,163,184,0.28)" stroke-width="1.2"/>
            <text x="50" y="57" text-anchor="middle" fill="rgba(226,232,240,0.65)" font-family="Fredoka, sans-serif" font-weight="700" font-size="24">?</text>
          </svg>
        `;
      }

      const gradStops = gem.prismatic
        ? `<stop offset="0%" stop-color="#fef08a"/><stop offset="32%" stop-color="#f472b6"/><stop offset="66%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#4c1d95"/>`
        : `<stop offset="0%" stop-color="${gem.colorLight}"/><stop offset="48%" stop-color="${gem.colorMain}"/><stop offset="100%" stop-color="${gem.colorDark}"/>`;

      const innerFill = gem.prismatic ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.28)';
      const sparkleDot = gem.tier >= 7
        ? `<circle cx="38" cy="34" r="3.4" fill="#ffffff" opacity="0.92"/><circle cx="64" cy="40" r="2.0" fill="#fef08a" opacity="0.88"/>`
        : `<circle cx="40" cy="36" r="2.6" fill="#ffffff" opacity="0.85"/>`;

      return `
        <svg width="${size}" height="${size}" viewBox="0 0 100 100" class="shrink-0" style="filter: drop-shadow(0 0 7px ${gem.glowHex});">
          <defs>
            <linearGradient id="${uid}_g" x1="0" y1="0" x2="1" y2="1">${gradStops}</linearGradient>
          </defs>
          <polygon points="${toStr(outer)}" fill="url(#${uid}_g)" stroke="${gem.colorLight}" stroke-width="2.4" stroke-linejoin="round"/>
          ${facetLines}
          <polygon points="${toStr(inner)}" fill="${innerFill}" stroke="rgba(255,255,255,0.65)" stroke-width="1.5" stroke-linejoin="round"/>
          ${sparkleDot}
        </svg>
      `;
    }

    function drawCanvasTrophyGem(ctx, cx, cy, R, gem, opts = {}) {
      const blackened = Boolean(opts.blackened);
      const timeSec = opts.timeSec || 0;
      const crackAmt = opts.crackAmt || 0;
      const rimColor = opts.rimColor || (blackened ? '#94a3b8' : gem.colorLight);
      const outer = getTrophyGemOuterPoints(gem.shape, R);
      const inner = outer.map(([x, y]) => [x * 0.50, y * 0.50]);

      ctx.save();
      ctx.translate(cx, cy);
      if (opts.rotation) ctx.rotate(opts.rotation);

      // Outer polygon fill
      ctx.beginPath();
      outer.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();

      if (blackened) {
        const bg = ctx.createLinearGradient(-R, -R, R, R);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(0.45, '#09090b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.shadowColor = rimColor;
        ctx.shadowBlur = opts.shadowBlur !== undefined ? opts.shadowBlur : 18;
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Subtle obsidian dark facets
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.20)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < outer.length; i++) {
          ctx.beginPath();
          ctx.moveTo(outer[i][0], outer[i][1]);
          ctx.lineTo(inner[i][0], inner[i][1]);
          ctx.stroke();
        }
        ctx.beginPath();
        inner.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.stroke();

        // Glowing mystery fissures when cracking open!
        if (crackAmt > 0) {
          ctx.save();
          ctx.strokeStyle = rimColor;
          ctx.shadowColor = rimColor;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 1.6 + crackAmt * 2.2;
          const cracks = [
            [[0, 0], [-R * 0.25, -R * 0.35], [-R * 0.58, -R * 0.42]],
            [[0, 0], [R * 0.32, -R * 0.24], [R * 0.66, -R * 0.52]],
            [[0, 0], [R * 0.22, R * 0.38], [R * 0.48, R * 0.72]],
            [[0, 0], [-R * 0.30, R * 0.26], [-R * 0.62, R * 0.58]],
            [[0, 0], [0, -R * 0.44], [R * 0.14, -R * 0.86]]
          ];
          const visibleCracks = Math.max(1, Math.ceil(crackAmt * cracks.length));
          for (let c = 0; c < visibleCracks; c++) {
            const segs = cracks[c];
            ctx.beginPath();
            ctx.moveTo(segs[0][0], segs[0][1]);
            for (let s = 1; s < segs.length; s++) {
              const frac = Math.min(1, crackAmt * 1.4);
              ctx.lineTo(segs[s][0] * frac, segs[s][1] * frac);
            }
            ctx.stroke();
          }
          ctx.restore();
        }

        if (opts.showQuestionMark) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
          ctx.font = `700 ${Math.round(R * 0.78)}px Fredoka, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = rimColor;
          ctx.shadowBlur = 12;
          ctx.fillText('?', 0, 2);
          ctx.shadowBlur = 0;
        }
      } else {
        // FULL COLOR / PRISMATIC REVEALED GEM!
        const g = ctx.createLinearGradient(-R, -R, R, R);
        if (gem.prismatic) {
          const shift = (timeSec * 0.45) % 1;
          const colors = ['#fef08a', '#f472b6', '#38bdf8', '#a855f7', '#34d399', '#fef08a'];
          for (let i = 0; i <= 4; i++) {
            const idx = Math.floor((i + shift * 5) % 5);
            g.addColorStop(i / 4, colors[idx]);
          }
        } else {
          g.addColorStop(0, gem.colorLight);
          g.addColorStop(0.45, gem.colorMain);
          g.addColorStop(1, gem.colorDark);
        }
        ctx.fillStyle = g;
        ctx.shadowColor = gem.glowHex;
        ctx.shadowBlur = 28;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Per-facet shading for rich jewel depth
        for (let i = 0; i < outer.length; i++) {
          const nxt = (i + 1) % outer.length;
          ctx.beginPath();
          ctx.moveTo(outer[i][0], outer[i][1]);
          ctx.lineTo(outer[nxt][0], outer[nxt][1]);
          ctx.lineTo(inner[nxt][0], inner[nxt][1]);
          ctx.lineTo(inner[i][0], inner[i][1]);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.48)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Inner Table Facet
        ctx.beginPath();
        inner.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        const ig = ctx.createLinearGradient(-R * 0.5, -R * 0.5, R * 0.5, R * 0.5);
        ig.addColorStop(0, 'rgba(255,255,255,0.62)');
        ig.addColorStop(0.5, 'rgba(255,255,255,0.16)');
        ig.addColorStop(1, 'rgba(255,255,255,0.04)');
        ctx.fillStyle = ig;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Outer Crisp Rim
        ctx.beginPath();
        outer.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.strokeStyle = gem.colorLight;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Sweeping Specular Light Sheen
        ctx.save();
        ctx.clip();
        const sheenPos = ((timeSec * 1.4) % 2.4) - 1.2;
        ctx.rotate(-0.48);
        const sg = ctx.createLinearGradient(sheenPos * R * 2 - 22, 0, sheenPos * R * 2 + 22, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.58)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4);
        ctx.restore();
      }
      ctx.restore();
    }

    // ---- START SCREEN TROPHY COLLECTION PREVIEW (Visible while choosing your name!) ----
    function renderStartTrophyPreview() {
      const grid = document.getElementById('start-trophy-grid');
      const countEl = document.getElementById('start-trophy-count');
      if (!grid || !countEl || typeof VICTORY_TROPHY_GEMS === 'undefined') return;

      const totalCatalog = VICTORY_TROPHY_GEMS.length;
      const discovered = TrophyGemService.getDiscoveredCount();
      const total = TrophyGemService.getTotalCollected();
      countEl.textContent = `${discovered}/${totalCatalog} Discovered • ${total} Total`;

      grid.innerHTML = VICTORY_TROPHY_GEMS.map((gem) => {
        const cnt = TrophyGemService.getCount(gem.id);
        const owned = cnt > 0;
        const tip = owned
          ? `${gem.rarity}: ${gem.name} (Owned ×${cnt} • ${gem.chance}%)`
          : `??? (${gem.rarity} • ${gem.chance}% — Win runs to discover!)`;
        return `
          <button type="button" data-open-vault-gem="${gem.id}" title="${escapeHtml(tip)}" class="trophy-slot-chip p-1.5 border-2 ${owned ? `${gem.cardBorder} bg-white shadow-sm` : 'border-slate-300 bg-slate-900/90'}">
            ${buildTrophyGemSVG(gem, 34, !owned)}
            <span class="mt-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-black tabular-nums leading-tight ${owned ? 'bg-slate-800 text-amber-300' : 'bg-slate-700 text-slate-300'}">
              ${owned ? `×${cnt}` : '?'}
            </span>
          </button>
        `;
      }).join('');

      grid.querySelectorAll('[data-open-vault-gem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          openTrophyVaultModal();
        });
      });
    }

    // ---- FULL 30-GEM TROPHY VAULT MODAL WITH FILTER TABS ----
    let trophyVaultFilter = 'all'; // 'all' | 'owned' | 'locked' | 'ultra'

    function renderTrophyVaultModal() {
      const grid = document.getElementById('trophy-vault-grid');
      const progEl = document.getElementById('trophy-vault-progress');
      const barEl = document.getElementById('trophy-vault-bar');
      if (!grid || !progEl || typeof VICTORY_TROPHY_GEMS === 'undefined') return;

      const totalCatalog = VICTORY_TROPHY_GEMS.length;
      const discovered = TrophyGemService.getDiscoveredCount();
      const total = TrophyGemService.getTotalCollected();
      progEl.textContent = `${discovered} / ${totalCatalog} Trophy Gems Discovered • ${total} Total Collected`;
      if (barEl) barEl.style.width = `${(discovered / Math.max(1, totalCatalog)) * 100}%`;

      document.querySelectorAll('[data-vault-filter]').forEach((btn) => {
        const active = btn.dataset.vaultFilter === trophyVaultFilter;
        btn.className = active
          ? 'px-3 py-1 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 border-2 border-amber-500 shadow-sm'
          : 'px-3 py-1 rounded-full text-[11px] font-black bg-white text-slate-600 border-2 border-slate-200 hover:bg-slate-100';
      });

      const visibleGems = VICTORY_TROPHY_GEMS.map((gem, idx) => ({ gem, num: idx + 1 })).filter(({ gem }) => {
        const owned = TrophyGemService.getCount(gem.id) > 0;
        if (trophyVaultFilter === 'owned') return owned;
        if (trophyVaultFilter === 'locked') return !owned;
        if (trophyVaultFilter === 'ultra') return gem.tier >= 8;
        return true;
      });

      if (visibleGems.length === 0) {
        grid.innerHTML = '<div class="col-span-full py-10 text-center text-sm font-bold text-slate-400">No Trophy Gems match this filter yet — keep conquering the 3-Boss Gauntlet!</div>';
        return;
      }

      grid.innerHTML = visibleGems.map(({ gem, num }) => {
        const cnt = TrophyGemService.getCount(gem.id);
        const owned = cnt > 0;
        const sovCls = (owned && gem.tier >= 10) ? 'trophy-sovereign-glow' : '';
        const oddsLabel = gem.chance < 0.5 ? `${gem.chance}% (1 in ${Math.round(100 / gem.chance).toLocaleString()})` : `${gem.chance}%`;
        return `
          <div class="rounded-2xl border-2 p-3 flex items-center gap-3 text-left transition ${owned ? `${gem.cardBorder} bg-white shadow-sm ${sovCls}` : 'border-slate-700 bg-slate-900/90 text-slate-300'}">
            <div class="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${owned ? 'bg-slate-950/90 border border-slate-700' : 'bg-slate-950 border border-slate-800'}">
              ${buildTrophyGemSVG(gem, 54, !owned)}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                <span class="px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${gem.badgeCls}">#${num} ${gem.rarity}</span>
                <span class="text-[10px] font-extrabold ${owned ? 'text-slate-500' : 'text-slate-400'} tabular-nums">${oddsLabel}</span>
                <span class="ml-auto px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums ${owned ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}">
                  ${owned ? `Owned ×${cnt}` : 'Locked'}
                </span>
              </div>
              <div class="font-display font-bold text-sm sm:text-base truncate ${owned ? 'text-slate-800' : 'text-slate-200'}">
                ${owned ? escapeHtml(gem.name) : '??? Mystery Trophy Gem'}
              </div>
              <div class="text-[11px] font-bold leading-snug mt-0.5 ${owned ? 'text-slate-500' : 'text-slate-400 italic'}">
                ${owned ? escapeHtml(gem.lore) : 'Defeat all 3 Final Bosses to roll & unveil this blackened trophy gem!'}
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function openTrophyVaultModal() {
      renderTrophyVaultModal();
      const modal = document.getElementById('trophy-vault-modal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeTrophyVaultModal() {
      const modal = document.getElementById('trophy-vault-modal');
      if (modal) modal.classList.add('hidden');
    }

    // ---- VICTORY MODAL PINNED TROPHY BADGE ----
    function renderVictoryTrophySummary(gem, meta) {
      const box = document.getElementById('victory-trophy-card');
      if (!box || !gem) return;
      box.classList.remove('hidden');
      const newTag = meta && meta.isNew
        ? '<span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase animate-pulse">NEW!</span>'
        : `<span class="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 text-[10px] font-black tabular-nums">×${meta ? meta.count : TrophyGemService.getCount(gem.id)}</span>`;
      box.innerHTML = `
        <div class="flex items-center gap-3 text-left">
          <div class="w-14 h-14 rounded-2xl bg-slate-950 flex items-center justify-center shrink-0 border-2 ${gem.cardBorder}">
            ${buildTrophyGemSVG(gem, 46, false)}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${gem.badgeCls}">${gem.rarity}</span>
              ${newTag}
              <span class="text-[10px] font-bold text-slate-400 ml-auto">${gem.chance}%</span>
            </div>
            <div class="font-display font-bold text-base text-slate-800 truncate">${escapeHtml(gem.name)}</div>
            <div class="text-[10px] font-extrabold text-slate-500">🏆 Pure Victory Trophy • ${TrophyGemService.getDiscoveredCount()}/${VICTORY_TROPHY_GEMS.length} Discovered</div>
          </div>
        </div>
      `;
    }

    // ---- SURPRISE INTERACTIVE VICTORY TROPHY GEM CEREMONY (TAP -> BLACKENED MYSTERY -> CRACK & ESCALATE -> REVEAL!) ----
    const trophyCeremony = {
      active: false,
      stage: 'idle', // 'waiting_tap' | 'blackout_cycle' | 'crack_escalate' | 'revealed'
      gem: null,
      meta: null,
      rafId: null,
      stageStart: 0,
      lastTickIdx: -1,
      lastUpgradeStep: -1,
      lastCrackStep: -1,
      cycleGemIdx: 0,
      shards: [],
      sparkles: [],
      flashAlpha: 0,
      nextBonusRoll: null
    };

    function openVictoryTrophyCeremony(gem, meta, opts = {}) {
      if (!gem) return;
      if (trophyCeremony.rafId) cancelAnimationFrame(trophyCeremony.rafId);

      trophyCeremony.active = true;
      trophyCeremony.stage = 'waiting_tap';
      trophyCeremony.gem = gem;
      trophyCeremony.meta = meta || { isNew: false, count: TrophyGemService.getCount(gem.id) };
      trophyCeremony.nextBonusRoll = (opts && opts.nextBonusRoll) ? opts.nextBonusRoll : null;
      trophyCeremony.stageStart = performance.now();
      trophyCeremony.lastTickIdx = -1;
      trophyCeremony.lastUpgradeStep = -1;
      trophyCeremony.lastCrackStep = -1;
      trophyCeremony.cycleGemIdx = 0;
      trophyCeremony.shards = [];
      trophyCeremony.sparkles = [];
      trophyCeremony.flashAlpha = 0;

      // Ambient floating star particles
      for (let i = 0; i < 42; i++) {
        trophyCeremony.sparkles.push({
          x: Math.random() * 460,
          y: Math.random() * 290,
          r: 1.0 + Math.random() * 2.2,
          vy: -(10 + Math.random() * 24),
          phase: Math.random() * Math.PI * 2
        });
      }

      const modal = document.getElementById('trophy-reveal-modal');
      const card = document.getElementById('trophy-reveal-card');
      const subtitle = document.getElementById('trophy-reveal-subtitle');
      const tapBtn = document.getElementById('btn-trophy-tap');
      const skipBtn = document.getElementById('btn-trophy-skip');
      const infoWrap = document.getElementById('trophy-revealed-info');

      if (card) card.classList.remove('trophy-sovereign-glow');
      if (subtitle) {
        subtitle.textContent = (opts && opts.customSubtitle)
          ? opts.customSubtitle
          : 'A sealed blackened Trophy Gem dropped from the fallen Final Bosses!';
      }
      if (tapBtn) tapBtn.classList.remove('hidden');
      if (skipBtn) skipBtn.classList.add('hidden');
      if (infoWrap) infoWrap.classList.add('hidden');
      if (modal) modal.classList.remove('hidden');

      trophyCeremony.rafId = requestAnimationFrame(renderTrophyCeremonyFrame);
    }

    function triggerTrophyTapStart() {
      if (!trophyCeremony.active || trophyCeremony.stage !== 'waiting_tap') return;
      sound.unlock();
      if (typeof sound.playTrophyTap === 'function') sound.playTrophyTap();
      trophyCeremony.stage = 'blackout_cycle';
      trophyCeremony.stageStart = performance.now();
      trophyCeremony.lastTickIdx = -1;

      const tapBtn = document.getElementById('btn-trophy-tap');
      const skipBtn = document.getElementById('btn-trophy-skip');
      const subtitle = document.getElementById('trophy-reveal-subtitle');
      if (tapBtn) tapBtn.classList.add('hidden');
      if (skipBtn) skipBtn.classList.remove('hidden');
      if (subtitle) subtitle.textContent = 'Analyzing blackened mystery silhouette... What rarity hides inside?!';
    }

    function finishTrophyRevealImmediate() {
      if (!trophyCeremony.active || trophyCeremony.stage === 'revealed') return;
      const gem = trophyCeremony.gem;
      const meta = trophyCeremony.meta;
      trophyCeremony.stage = 'revealed';
      trophyCeremony.stageStart = performance.now();
      trophyCeremony.flashAlpha = 1.0;

      // Burst dark obsidian shell shards outward!
      trophyCeremony.shards = [];
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const spd = 110 + Math.random() * 240;
        trophyCeremony.shards.push({
          x: 230, y: 145,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 5 + Math.random() * 9,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 14,
          color: i % 3 === 0 ? gem.glowHex : (i % 3 === 1 ? '#0f172a' : gem.colorLight),
          life: 1.0
        });
      }

      if (typeof sound.playTrophyReveal === 'function') sound.playTrophyReveal(gem.tier);

      const tapBtn = document.getElementById('btn-trophy-tap');
      const skipBtn = document.getElementById('btn-trophy-skip');
      const subtitle = document.getElementById('trophy-reveal-subtitle');
      const infoWrap = document.getElementById('trophy-revealed-info');
      const card = document.getElementById('trophy-reveal-card');

      if (tapBtn) tapBtn.classList.add('hidden');
      if (skipBtn) skipBtn.classList.add('hidden');
      if (subtitle) subtitle.textContent = gem.tier >= 8 ? '✨ EXTRAORDINARY DISCOVERY!! ✨' : 'Victory Trophy Gem Unveiled!';
      if (card && gem.tier >= 9) card.classList.add('trophy-sovereign-glow');

      if (infoWrap) {
        const isNewBadge = meta && meta.isNew
          ? '<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs uppercase animate-pulse">✨ NEW TROPHY!</span>'
          : `<span class="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-amber-200 font-black text-xs tabular-nums">Collected ×${meta ? meta.count : 1}</span>`;
        const oddsStr = gem.chance < 1 ? `${gem.chance}% (1 in ${Math.round(100 / gem.chance).toLocaleString()})` : `${gem.chance}% Drop Rate`;

        infoWrap.innerHTML = `
          <div class="animate-trophy-reveal rounded-2xl bg-slate-950/75 border-2 ${gem.cardBorder} p-3.5 text-center mb-3">
            <div class="flex flex-wrap items-center justify-center gap-2 mb-1.5">
              <span class="px-3 py-0.5 rounded-full border text-xs font-black uppercase ${gem.badgeCls}">Tier ${gem.tier}/12 • ${gem.rarity}</span>
              ${isNewBadge}
            </div>
            <div class="font-display font-bold text-2xl sm:text-3xl text-white mb-0.5">${escapeHtml(gem.name)}</div>
            <div class="text-xs font-extrabold text-amber-300 mb-1.5">${oddsStr} • Pure Cosmetic Trophy</div>
            <p class="text-xs font-bold text-sky-100/85 max-w-md mx-auto">${escapeHtml(gem.lore)}</p>
          </div>
          ${trophyCeremony.nextBonusRoll ? `
            <div class="mb-2.5">
              <button id="btn-trophy-mvp-bonus-roll" type="button" class="trophy-tap-pulse btn-cartoon w-full rounded-2xl bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 border-2 border-white px-5 py-3 font-display font-bold text-sm sm:text-base text-slate-950 shadow-xl">
                ${escapeHtml(trophyCeremony.nextBonusRoll.btnLabel || '👑 OPEN BONUS TROPHY GEM!! →')}
              </button>
            </div>
          ` : ''}
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button id="btn-trophy-reveal-vault" type="button" class="btn-cartoon rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-2 border-indigo-200 px-4 py-2.5 font-display font-bold text-xs sm:text-sm text-white">
              💎 Vault (${TrophyGemService.getDiscoveredCount()}/${VICTORY_TROPHY_GEMS.length})
            </button>
            <button id="btn-trophy-claim" type="button" class="btn-cartoon rounded-2xl bg-emerald-600 hover:bg-emerald-500 border-2 border-emerald-200 px-4 py-2.5 font-display font-bold text-xs sm:text-sm text-white">
              🏆 Victory Stats
            </button>
            <button id="btn-trophy-back-menu" type="button" class="btn-cartoon rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 border-2 border-yellow-100 px-5 py-2.5 font-display font-bold text-xs sm:text-sm text-slate-950">
              🏠 Claim &amp; Main Menu
            </button>
          </div>
        `;
        infoWrap.classList.remove('hidden');

        const mvpRollBtn = document.getElementById('btn-trophy-mvp-bonus-roll');
        if (mvpRollBtn && trophyCeremony.nextBonusRoll) {
          const bonusData = trophyCeremony.nextBonusRoll;
          mvpRollBtn.addEventListener('click', () => {
            if (typeof sound.playUiClick === 'function') sound.playUiClick();
            trophyCeremony.nextBonusRoll = null;
            openVictoryTrophyCeremony(bonusData.gem, bonusData.meta, {
              customSubtitle: bonusData.title || '👑 BONUS TROPHY GEM!!',
              nextBonusRoll: bonusData.nextBonusRoll || null
            });
          });
        }

        const claimBtn = document.getElementById('btn-trophy-claim');
        const vaultBtn = document.getElementById('btn-trophy-reveal-vault');
        const menuBtn = document.getElementById('btn-trophy-back-menu');
        if (claimBtn) claimBtn.addEventListener('click', closeVictoryTrophyCeremony);
        if (vaultBtn) vaultBtn.addEventListener('click', openTrophyVaultModal);
        if (menuBtn) {
          menuBtn.addEventListener('click', () => {
            if (typeof sound.playUiClick === 'function') sound.playUiClick();
            closeVictoryTrophyCeremony();
            if (typeof returnToMainMenu === 'function') returnToMainMenu();
          });
        }
      }
    }

    function closeVictoryTrophyCeremony() {
      trophyCeremony.active = false;
      trophyCeremony.stage = 'idle';
      if (trophyCeremony.rafId) {
        cancelAnimationFrame(trophyCeremony.rafId);
        trophyCeremony.rafId = null;
      }
      const modal = document.getElementById('trophy-reveal-modal');
      if (modal) modal.classList.add('hidden');
    }

    function renderTrophyCeremonyFrame(now) {
      if (!trophyCeremony.active) return;
      const canvas = document.getElementById('trophy-reveal-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;
      const timeSec = now / 1000;
      const elapsed = (now - trophyCeremony.stageStart) / 1000;
      const gem = trophyCeremony.gem;

      // Cosmic Night Backdrop
      const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, W * 0.65);
      if (trophyCeremony.stage === 'revealed') {
        bg.addColorStop(0, gem.prismatic ? '#4c1d95' : gem.colorDark);
        bg.addColorStop(0.55, '#0f172a');
        bg.addColorStop(1, '#020617');
      } else {
        bg.addColorStop(0, '#1e1b4b');
        bg.addColorStop(0.65, '#09090b');
        bg.addColorStop(1, '#020617');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Ambient drifting star motes
      for (const sp of trophyCeremony.sparkles) {
        sp.y += sp.vy * 0.016;
        if (sp.y < -6) { sp.y = H + 6; sp.x = Math.random() * W; }
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 3.5 + sp.phase));
        ctx.fillStyle = trophyCeremony.stage === 'revealed' ? gem.glowHex : `rgba(226, 232, 240, ${a.toFixed(2)})`;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (trophyCeremony.stage === 'waiting_tap') {
        // Stage 1: Mysterious Blackened Relic Sealed in Orbiting Golden Rings
        const bob = Math.sin(timeSec * 3.2) * 7;
        const pulse = 1 + Math.sin(timeSec * 4.5) * 0.05;

        // Soft pulsing mystery aura
        const aura = ctx.createRadialGradient(cx, cy + bob, 14, cx, cy + bob, 108);
        aura.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
        aura.addColorStop(0.55, 'rgba(129, 140, 248, 0.16)');
        aura.addColorStop(1, 'rgba(2, 6, 23, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy + bob, 108, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting Sealed Rune Rings
        ctx.save();
        ctx.translate(cx, cy + bob);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.rotate(timeSec * 0.9);
        ctx.beginPath();
        ctx.arc(0, 0, 74, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-timeSec * 2.1);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Completely Blackened Mystery Gem Silhouette
        drawCanvasTrophyGem(ctx, cx, cy + bob, 54 * pulse, VICTORY_TROPHY_GEMS[6], {
          blackened: true,
          rimColor: '#fde047',
          shadowBlur: 24,
          showQuestionMark: true
        });
      } else if (trophyCeremony.stage === 'blackout_cycle') {
        // Stage 2: Rapidly morphing through ALL 30 BLACKENED mystery silhouettes!
        const dur = 2.05;
        const p = Math.min(1, elapsed / dur);
        // Smooth deceleration curve sampling across all 30 tiers (including Crown, Singularity & Infinity!)
        const totalSteps = 24;
        const easedSteps = Math.floor((1 - Math.pow(1 - p, 2.7)) * totalSteps);
        if (easedSteps !== trophyCeremony.lastTickIdx) {
          trophyCeremony.lastTickIdx = easedSteps;
          trophyCeremony.cycleGemIdx = easedSteps >= totalSteps - 1
            ? VICTORY_TROPHY_GEMS.indexOf(gem)
            : ((easedSteps * 7) % VICTORY_TROPHY_GEMS.length);
          if (typeof sound.playTrophyTick === 'function') sound.playTrophyTick(p);
        }

        const nGems = VICTORY_TROPHY_GEMS.length;
        const curGem = VICTORY_TROPHY_GEMS[Math.max(0, trophyCeremony.cycleGemIdx)] || gem;
        const ghostLeft = VICTORY_TROPHY_GEMS[(trophyCeremony.cycleGemIdx + nGems - 1) % nGems];
        const ghostRight = VICTORY_TROPHY_GEMS[(trophyCeremony.cycleGemIdx + 1) % nGems];

        // Side blackened silhouette echoes (carousel feel!)
        ctx.globalAlpha = 0.28 * (1 - p * 0.75);
        drawCanvasTrophyGem(ctx, cx - 120, cy, 32, ghostLeft, { blackened: true, rimColor: '#64748b', shadowBlur: 6 });
        drawCanvasTrophyGem(ctx, cx + 120, cy, 32, ghostRight, { blackened: true, rimColor: '#64748b', shadowBlur: 6 });
        ctx.globalAlpha = 1;

        // Rotating spotlight ring
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 74 + Math.sin(timeSec * 14) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Center Blackened Mystery Silhouette (NO color leaked yet!)
        const sc = 0.92 + Math.sin(p * Math.PI) * 0.14;
        drawCanvasTrophyGem(ctx, cx, cy, 56 * sc, curGem, {
          blackened: true,
          rimColor: '#e2e8f0',
          shadowBlur: 22,
          showQuestionMark: true
        });

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('??? MYSTERY SILHOUETTE LOCKING IN ???', cx, H - 20);

        if (p >= 1) {
          trophyCeremony.stage = 'crack_escalate';
          trophyCeremony.stageStart = now;
          trophyCeremony.lastUpgradeStep = -1;
          trophyCeremony.lastCrackStep = -1;
          const subtitle = document.getElementById('trophy-reveal-subtitle');
          if (subtitle) subtitle.textContent = 'The blackened obsidian shell is cracking open...!';
        }
      } else if (trophyCeremony.stage === 'crack_escalate') {
        // Stage 3: Surprise Rarity Escalation + Obsidian Cracking on the Locked Blackened Silhouette!
        const escalationColors = [
          '#4ade80', '#f59e0b', '#38bdf8', '#c084fc', '#fb7185', '#2dd4bf',
          '#fde047', '#e879f9', '#fef08a', '#f472b6', '#fbbf24', '#67e8f9'
        ];
        // Higher-tier gems get a longer, extra-dramatic rarity escalation climb!
        const stepsCount = Math.min(gem.tier, gem.tier >= 10 ? 6 : (gem.tier >= 7 ? 5 : (gem.tier >= 4 ? 3 : 2)));
        const dur = gem.tier >= 10 ? 2.75 : (gem.tier >= 8 ? 2.35 : (gem.tier >= 5 ? 1.85 : 1.45));
        const p = Math.min(1, elapsed / dur);

        const stepIdx = Math.min(stepsCount - 1, Math.floor(p * stepsCount));
        const mappedTier = Math.max(1, Math.min(gem.tier, Math.round(((stepIdx + 1) / stepsCount) * gem.tier)));
        const curAuraHex = (stepIdx === stepsCount - 1) ? gem.glowHex : escalationColors[mappedTier - 1];

        if (stepIdx > trophyCeremony.lastUpgradeStep) {
          trophyCeremony.lastUpgradeStep = stepIdx;
          if (stepIdx === 0) {
            if (typeof sound.playTrophyCrack === 'function') sound.playTrophyCrack(1);
          } else {
            if (typeof sound.playTrophyUpgrade === 'function') sound.playTrophyUpgrade(stepIdx + 1);
            trophyCeremony.flashAlpha = 0.42;
          }
        }

        const crackPulse = Math.floor(p * 4);
        if (crackPulse > trophyCeremony.lastCrackStep) {
          trophyCeremony.lastCrackStep = crackPulse;
          if (typeof sound.playTrophyCrack === 'function') sound.playTrophyCrack(crackPulse + 1);
        }

        // Intense Trembling Shake
        const shake = (3 + p * 12);
        const sx = (Math.random() - 0.5) * shake;
        const sy = (Math.random() - 0.5) * shake;

        // Expanding Rarity Breakthrough Beams behind the Blackened Silhouette
        ctx.save();
        ctx.translate(cx + sx, cy + sy);
        const rayCount = 12 + mappedTier * 2;
        for (let r = 0; r < rayCount; r++) {
          const ang = (r / rayCount) * Math.PI * 2 + timeSec * (1.2 + p * 2.5);
          ctx.fillStyle = curAuraHex;
          ctx.globalAlpha = 0.08 + p * 0.22;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang - 0.08) * 240, Math.sin(ang - 0.08) * 240);
          ctx.lineTo(Math.cos(ang + 0.08) * 240, Math.sin(ang + 0.08) * 240);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        // Shockwave Ring Pulse
        const ringR = 55 + ((elapsed * 180) % 130);
        ctx.strokeStyle = curAuraHex;
        ctx.globalAlpha = Math.max(0, 1 - (ringR - 55) / 130);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Still BLACKENED Gem Silhouette with Blazing Fissure Cracks!
        drawCanvasTrophyGem(ctx, cx + sx, cy + sy, 58 + p * 10, gem, {
          blackened: true,
          rimColor: curAuraHex,
          shadowBlur: 28 + p * 22,
          crackAmt: p,
          showQuestionMark: p < 0.72
        });

        // Escalation Hype Banner at bottom of canvas
        if (gem.tier >= 5 && stepIdx > 0) {
          ctx.fillStyle = curAuraHex;
          ctx.font = '700 14px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(gem.tier >= 9 ? '⚡ COSMIC RARITY BREAKTHROUGH!! ⚡' : '✨ RARITY SURGING HIGHER!! ✨', cx, H - 18);
        }

        if (p >= 1) {
          finishTrophyRevealImmediate();
        }
      } else if (trophyCeremony.stage === 'revealed') {
        // Stage 4: FULL PRISMATIC TROPHY GEM REVEAL!
        const bob = Math.sin(timeSec * 2.8) * 6;

        // Rotating Radiant God-Rays
        ctx.save();
        ctx.translate(cx, cy + bob);
        const rays = gem.tier >= 8 ? 20 : 12;
        for (let r = 0; r < rays; r++) {
          const ang = (r / rays) * Math.PI * 2 + timeSec * 0.55;
          ctx.fillStyle = gem.prismatic ? `hsl(${(r * 32 + timeSec * 120) % 360}, 90%, 70%)` : gem.glowHex;
          ctx.globalAlpha = gem.tier >= 8 ? 0.22 : 0.14;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang - 0.09) * 260, Math.sin(ang - 0.09) * 260);
          ctx.lineTo(Math.cos(ang + 0.09) * 260, Math.sin(ang + 0.09) * 260);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        // Mythic / Sovereign Orbiting Celestial Ring
        if (gem.tier >= 8) {
          ctx.save();
          ctx.translate(cx, cy + bob);
          ctx.strokeStyle = gem.prismatic ? `hsl(${(timeSec * 140) % 360}, 95%, 72%)` : gem.glowHex;
          ctx.lineWidth = 2.6;
          ctx.scale(1.0, 0.36);
          ctx.rotate(timeSec * 1.6);
          ctx.beginPath();
          ctx.arc(0, 0, 96, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // True Faceted Trophy Gem!
        const popScale = elapsed < 0.35 ? (0.55 + Math.sin((elapsed / 0.35) * (Math.PI / 2)) * 0.50) : 1.02;
        drawCanvasTrophyGem(ctx, cx, cy + bob, 66 * popScale, gem, {
          blackened: false,
          timeSec
        });

        // Orbiting Four-Point Star Sparkles around the revealed jewel
        const sparkCount = gem.tier >= 7 ? 8 : 5;
        for (let s = 0; s < sparkCount; s++) {
          const a = timeSec * 1.4 + (s / sparkCount) * Math.PI * 2;
          const dist = 78 + Math.sin(timeSec * 3.5 + s) * 10;
          const px = cx + Math.cos(a) * dist;
          const py = cy + bob + Math.sin(a) * dist * 0.72;
          const sr = 3.5 + Math.sin(timeSec * 6 + s * 2) * 2.2;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(px, py - sr * 1.6);
          ctx.lineTo(px + sr * 0.45, py - sr * 0.45);
          ctx.lineTo(px + sr * 1.6, py);
          ctx.lineTo(px + sr * 0.45, py + sr * 0.45);
          ctx.lineTo(px, py + sr * 1.6);
          ctx.lineTo(px - sr * 0.45, py + sr * 0.45);
          ctx.lineTo(px - sr * 1.6, py);
          ctx.lineTo(px - sr * 0.45, py - sr * 0.45);
          ctx.closePath();
          ctx.fill();
        }

        // Flying Shattered Obsidian Shards
        for (let i = trophyCeremony.shards.length - 1; i >= 0; i--) {
          const sh = trophyCeremony.shards[i];
          sh.x += sh.vx * 0.016;
          sh.y += sh.vy * 0.016;
          sh.vy += 260 * 0.016;
          sh.rot += sh.vrot * 0.016;
          sh.life -= 0.018;
          if (sh.life <= 0) {
            trophyCeremony.shards.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.globalAlpha = Math.max(0, sh.life);
          ctx.fillStyle = sh.color;
          ctx.beginPath();
          ctx.moveTo(0, -sh.size);
          ctx.lineTo(sh.size * 0.7, sh.size * 0.6);
          ctx.lineTo(-sh.size * 0.7, sh.size * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // White Breakthrough Flash Overlay
      if (trophyCeremony.flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${trophyCeremony.flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        trophyCeremony.flashAlpha = Math.max(0, trophyCeremony.flashAlpha - 0.045);
      }

      trophyCeremony.rafId = requestAnimationFrame(renderTrophyCeremonyFrame);
    }


    /* =========================================================================
       15C. DRAMATIC ROYAL STORY SLIDESHOW ENGINE & ANIMATED MAIN MENU SHOWCASE
       ========================================================================= */
    function getStoryDeck(kind) {
      const hero = (gameState.username && gameState.username.trim()) ? gameState.username.trim() : 'King Aurelius';
      const defeatedByDebt = Boolean(
        gameState.lastDefeatReason &&
        (gameState.lastDefeatReason.toLowerCase().includes('bankrupt') || gameState.lastDefeatReason.toLowerCase().includes('minus coins'))
      );

      if (kind === 'intro') {
        return {
          bannerTitle: 'PROLOGUE — GAMBIT OF THE CURSED',
          bannerSub: 'A tale of greed, betrayal, and a fallen monarch...',
          bannerGrad: 'from-amber-950 via-purple-950 to-slate-950',
          finishLabel: '⚔️ Choose Your Class & Begin →',
          slides: [
            {
              scene: 'palace_greed',
              chapter: 'CHAPTER I • THE SOVEREIGN OF GOLD',
              title: 'A Throne Built on Wagers',
              mood: 'royal',
              text: `Once upon a gilded age, ${hero} ruled the wealthiest kingdom beneath the sun — yet no vault of gold was ever enough. Night after night, the King gambled his treasury away at golden roulette tables, laughing as fortunes rose and vanished.`
            },
            {
              scene: 'witch_wager',
              chapter: 'CHAPTER II • THE MIDNIGHT VISITOR',
              title: 'One Final Bet with the Crimson Witch',
              mood: 'royal',
              text: `On the night of a crimson eclipse, a mysterious Witch stepped before the throne. Her violet eyes gleamed as she set a cursed die upon the velvet table: "You love to gamble, Your Majesty... then wager your crown against fate itself."`
            },
            {
              scene: 'curse_strike',
              chapter: 'CHAPTER III • THE BETRAYAL',
              title: 'Shattered Crown, Stolen Kingdom',
              mood: 'curse',
              thunder: true,
              text: `The die stopped on a wicked crescent. Before the King could cry out, crimson lightning tore the palace apart! "A greedy ruler deserves to crawl in the dirt!" the Witch cackled, seizing the throne and summoning Titans to guard her reign.`
            },
            {
              scene: 'worm_fall',
              chapter: 'CHAPTER IV • CAST INTO THE GRASS',
              title: 'From Majesty to a Tiny Worm',
              mood: 'curse',
              text: `A blinding hex swallowed the King whole. His velvet robes dissolved, his mighty voice shrank to a whisper, and he tumbled from the sky into a wild meadow — reborn as a helpless little pink worm with nothing left to his name.`
            },
            {
              scene: 'meadow_tears',
              chapter: 'CHAPTER V • TEARS IN THE DEW',
              title: 'Looking Up at a Stolen Sky',
              mood: 'resolve',
              text: `Raindrops fell softly across the grass as the tiny worm gazed at the distant silhouette of his ruined palace. For the first time in his life, ${hero} wept — not for his lost gold, but for the kingdom he had failed.`
            },
            {
              scene: 'oath_dragon',
              chapter: 'CHAPTER VI • THE OATH OF REDEMPTION',
              title: 'Rise, Little Worm... Awaken the Dragon!',
              mood: 'resolve',
              text: `A tiny green sprout unfurled atop the worm's head as dawn broke. "I will claw back every coin, master the elements, awaken the Dragon within, and shatter the Witch's curse... I will earn back my crown!"`
            }
          ]
        };
      }

      if (kind === 'secret_victory') {
        return {
          bannerTitle: 'TRUE ENDING — BEYOND THE CURSE OF GREED',
          bannerSub: 'You defeated Sovereign Valdris 1v1 and proved yourself uncorrupted...',
          bannerGrad: 'from-amber-900 via-rose-900 to-indigo-950',
          finishLabel: '🎬 Roll True Credits & Claim Sovereign Rewards →',
          slides: [
            {
              scene: 'secret_win_sunset',
              chapter: 'TRUE FINALE I • THE SHATTERED PHANTOM',
              title: 'The Former King Finds Peace',
              mood: 'victory',
              text: `Beneath the blazing amber sunset, Sovereign Valdris’s gilded blade dissolved into warm golden dust. For the first time in a century, the former King smiled — freed from the hunger that chained him to the altar.`
            },
            {
              scene: 'secret_win_uncorrupted',
              chapter: 'TRUE FINALE II • MASTER OF THE CROWN',
              title: 'Greed Could Not Consume You',
              mood: 'victory',
              text: `The cursed coins scattered into the wind, yet ${hero} did not reach for a single one. You resisted every temptation, shattered every trial, and proved that a true monarch commands gold — never kneels to it.`
            },
            {
              scene: 'win_coronation',
              chapter: 'TRUE FINALE III • THE GOLDEN DAWN',
              title: 'A Kingdom Reborn in Honor',
              mood: 'victory',
              text: `The tense crimson dusk broke into radiant sunrise over the restored palace. Across the realm, banners of the Greed Slayer rose high — heralding a reign built on courage, wisdom, and discipline.`
            },
            {
              scene: 'win_trophy_birth',
              chapter: 'TRUE FINALE IV • SOVEREIGN VALDRIS’S BLESSING',
              title: 'Bonus Rubies, Shards & Extra Trophy Gems!',
              mood: 'victory',
              text: `From Valdris’s purified crown fell a shower of Rubies, Ruby Shards, +2 Extra Trophy Gem Rolls, and the eternal 👑 GREED SLAYER crest for your legend!`
            }
          ]
        };
      }

      if (kind === 'secret_defeat') {
        return {
          bannerTitle: 'TRAGIC ENDING — CONSUMED BY GREED',
          bannerSub: 'Sovereign Valdris’s warning came true beneath the crimson sunset...',
          bannerGrad: 'from-rose-950 via-amber-950 to-slate-950',
          finishLabel: '🎬 Roll Epilogue Credits →',
          slides: [
            {
              scene: 'secret_lose_chains',
              chapter: 'ECLIPSE I • WEIGHT OF THE GILDED CROWN',
              title: 'The Hunger Returns',
              mood: 'defeat',
              thunder: true,
              text: `As ${hero} fell beneath Valdris’s greatsword, shimmering chains of molten gold coiled around the fallen Dragon’s heart. Every coin ever chased weighed heavier than iron.`
            },
            {
              scene: 'secret_lose_mirror',
              chapter: 'ECLIPSE II • TWO MONARCHS IN THE SUNSET',
              title: 'Consumed by the Same Curse',
              mood: 'curse',
              text: `Staring into a shattered golden shield, ${hero} saw the terrifying truth: the reflection staring back wore the exact dark helm and burning crimson eyes of the Former King.`
            },
            {
              scene: 'lose_rain_worm',
              chapter: 'ECLIPSE III • SEALED UNTIL DAWN',
              title: 'A Merciful Warning',
              mood: 'defeat',
              text: `"Better to fall here than rule as a monster of greed," Valdris whispered as the sunset froze over the silent altar. The throne awaited a stronger heart.`
            },
            {
              scene: 'lose_spark',
              chapter: 'ECLIPSE IV • ONE MORE CHANCE',
              title: 'Will You Master Your Greed Next Time?',
              mood: 'resolve',
              text: `Yet beneath the ashes, a single emerald spark refused to fade. Next time you shatter the Forgotten Altar, interrupt his wrath, spare the Royal Guards — and break the cycle forever.`
            }
          ]
        };
      }

      if (kind === 'victory') {
        return {
          bannerTitle: 'FINALE — THE KING’S REDEMPTION',
          bannerSub: 'The Witch, Godzilla & King Ghidorah have fallen...',
          bannerGrad: 'from-emerald-950 via-amber-900 to-indigo-950',
          finishLabel: '🎬 Roll Credits & Claim Trophy →',
          slides: [
            {
              scene: 'win_aftermath',
              chapter: 'FINALE I • SILENCE OVER THE MEADOW',
              title: 'The Three Nightmares Vanish',
              mood: 'resolve',
              text: `With one final, earth-shaking roar, the last Titan collapsed into stardust. The Crimson Witch's hex staff shattered in the wind, and the blood-red skies finally parted above the battered meadow.`
            },
            {
              scene: 'win_curse_break',
              chapter: 'FINALE II • CHAINS OF GOLD BROKEN',
              title: 'Sunlight Pierces the Curse',
              mood: 'victory',
              text: `Warm golden dawn poured down from the heavens, wrapping around the victorious Dragon. The dark hex chains snapped one by one — freeing ${hero} from the Witch's cruel spell forever.`
            },
            {
              scene: 'win_coronation',
              chapter: 'FINALE III • RETURN OF THE SOVEREIGN',
              title: 'A Crown Truly Earned',
              mood: 'victory',
              text: `The palace gates swung open to cheering crowds beneath drifting golden petals. As the restored crown settled upon ${hero}'s brow, it shone brighter than any casino jackpot ever could.`
            },
            {
              scene: 'win_reflection',
              chapter: 'FINALE IV • WHAT GOLD COULD NEVER BUY',
              title: 'The Heart of a Little Worm',
              mood: 'victory',
              text: `Looking down at a still pool of morning dew, the King smiled through quiet tears at the faint reflection of a brave little pink worm. "Greed cost me my throne... but courage taught me how to be a true King."`
            },
            {
              scene: 'win_trophy_birth',
              chapter: 'FINALE V • THE SACRED KEEPSAKE',
              title: 'A Mystery Trophy Gem Descends',
              mood: 'victory',
              text: `From the fading echoes of the fallen Final Bosses, a blackened relic crystallized in the sky and drifted into ${hero}'s hand — a pure Trophy Gem forged from your legend. Tap ahead to unveil its rarity!`
            }
          ]
        };
      }

      // Defeat / Losing Story (Dynamically reacts to Bankruptcy vs Boss Defeat!)
      return {
        bannerTitle: 'EPILOGUE — THE CROWN REMAINS LOST',
        bannerSub: defeatedByDebt ? 'Swallowed once more by the abyss of debt...' : 'Overwhelmed beneath the Titans’ shadow...',
        bannerGrad: 'from-slate-950 via-rose-950 to-slate-950',
        finishLabel: '🎬 Roll Credits →',
        slides: [
          {
            scene: defeatedByDebt ? 'lose_debt' : 'lose_battle',
            chapter: defeatedByDebt ? 'FALL I • THE CURSE OF GREED' : 'FALL I • BROKEN WINGS',
            title: defeatedByDebt ? 'Sinking Beneath Hollow Gold' : 'The Sky Turns Crimson',
            mood: 'defeat',
            thunder: true,
            text: defeatedByDebt
              ? `The last coin slipped away into the dark abyss of debt. Just like that fateful night in the palace, reckless fortune turned cold — leaving ${hero} trapped beneath the weight of minus gold.`
              : `The combined fury of the Witch and her monstrous Titans proved too overwhelming. Exhausted and bruised, ${hero} tumbled from the storm clouds back onto the cold, rain-soaked grass.`
          },
          {
            scene: 'lose_witch_throne',
            chapter: 'FALL II • THE WITCH’S LAUGHTER',
            title: 'A Stolen Kingdom in Shadow',
            mood: 'curse',
            text: `Far above the stormy horizon, the Crimson Witch spun the King's stolen crown upon her fingertip. "Did you truly believe a lowly worm could rewrite destiny? Crawl back to the mud!"`
          },
          {
            scene: 'lose_rain_worm',
            chapter: 'FALL III • ALONE IN THE RAIN',
            title: 'Silence in the Meadow',
            mood: 'defeat',
            text: `Cold rain tapped against the grass as the tired little worm curled beside a single dim gold coin. The palace towers seemed impossibly far away, veiled in weeping mist.`
          },
          {
            scene: 'lose_spark',
            chapter: 'FALL IV • YET ONE SPARK REMAINS',
            title: 'A True King Never Stays Down',
            mood: 'resolve',
            text: `Then — a single golden beam pierced the storm clouds, warming the tiny green leaf sprout atop ${hero}'s head. Even in defeat, the ember did not die. "Next time... I will reclaim everything."`
          }
        ]
      };
    }

    const storyPlayer = {
      active: false,
      kind: 'intro',
      deck: null,
      idx: 0,
      onComplete: null,
      rafId: null,
      slideStartMs: 0,
      typedChars: 0,
      fullText: '',
      typingDone: false,
      autoPlay: false,
      autoTimer: null,
      curtainTimer: null
    };

    function playStoryTransitionAndOpen(kind, onComplete) {
      const deck = getStoryDeck(kind);
      const curtain = document.getElementById('story-curtain-overlay');
      const cTitle = document.getElementById('story-curtain-title');
      const cSub = document.getElementById('story-curtain-sub');

      if (typeof sound.playStoryTransition === 'function') sound.playStoryTransition(kind);

      if (!curtain || !cTitle || !cSub) {
        openStorySlideshow(kind, onComplete);
        return;
      }

      if (storyPlayer.curtainTimer) clearTimeout(storyPlayer.curtainTimer);
      if (storyPlayer.curtainHideTimer) clearTimeout(storyPlayer.curtainHideTimer);
      curtain.className = `fixed inset-0 z-[94] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b ${deck.bannerGrad} animate-story-curtain`;
      cTitle.textContent = deck.bannerTitle;
      cSub.textContent = deck.bannerSub;
      curtain.classList.remove('hidden');

      // Open the slideshow smoothly right behind the peak of the curtain fade
      storyPlayer.curtainTimer = setTimeout(() => {
        openStorySlideshow(kind, onComplete);
        storyPlayer.curtainHideTimer = setTimeout(() => {
          curtain.classList.add('hidden');
        }, 520);
      }, 1150);
    }

    function openStorySlideshow(kind, onComplete) {
      const deck = getStoryDeck(kind);
      storyPlayer.active = true;
      storyPlayer.kind = kind;
      storyPlayer.deck = deck;
      storyPlayer.idx = 0;
      storyPlayer.onComplete = typeof onComplete === 'function' ? onComplete : null;
      storyPlayer.autoPlay = false;
      gameState.storyActive = true;
      if (kind === 'intro' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && typeof window.CoopMultiplayer.reportPreRunStage === 'function') {
        window.CoopMultiplayer.reportPreRunStage('story');
      }

      const modal = document.getElementById('story-slideshow-modal');
      if (modal) modal.classList.remove('hidden');

      const autoBtn = document.getElementById('btn-story-auto');
      if (autoBtn) {
        autoBtn.textContent = '▶ Auto: OFF';
        autoBtn.className = 'px-4 py-2 rounded-full bg-slate-950/55 hover:bg-slate-900/80 border border-white/20 backdrop-blur-md font-display font-bold text-xs sm:text-sm text-sky-100 transition';
      }

      renderStorySlide(0);
      if (storyPlayer.rafId) cancelAnimationFrame(storyPlayer.rafId);
      storyPlayer.rafId = requestAnimationFrame(renderStoryCanvasLoop);
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function renderStorySlide(index) {
      if (!storyPlayer.deck) return;
      const slides = storyPlayer.deck.slides;
      storyPlayer.idx = Math.max(0, Math.min(slides.length - 1, index));
      const slide = slides[storyPlayer.idx];
      storyPlayer.slideStartMs = performance.now();
      storyPlayer.fullText = slide.text;
      storyPlayer.typedChars = 0;
      storyPlayer.typingDone = false;

      if (storyPlayer.autoTimer) {
        clearTimeout(storyPlayer.autoTimer);
        storyPlayer.autoTimer = null;
      }

      // Dramatic mood-matched procedural backsound & optional thunder sting!
      if (typeof sound.setStoryMusicMood === 'function') {
        sound.setStoryMusicMood(slide.mood || 'royal');
      }
      if (slide.thunder && typeof sound.playStoryThunder === 'function') {
        setTimeout(() => {
          if (storyPlayer.active) sound.playStoryThunder();
        }, 120);
      }

      const chapEl = document.getElementById('story-chapter-badge');
      const titleEl = document.getElementById('story-slide-title');
      const textEl = document.getElementById('story-slide-text');
      const prevBtn = document.getElementById('btn-story-prev');
      const nextLbl = document.getElementById('story-next-label');

      if (chapEl) chapEl.textContent = slide.chapter;
      if (titleEl) {
        titleEl.textContent = slide.title;
        titleEl.classList.remove('animate-slide-caption');
        void titleEl.offsetWidth;
        titleEl.classList.add('animate-slide-caption');
      }
      if (textEl) textEl.innerHTML = '<span class="story-caret"></span>';
      if (prevBtn) prevBtn.disabled = storyPlayer.idx === 0;
      if (nextLbl) {
        nextLbl.textContent = storyPlayer.idx === slides.length - 1
          ? storyPlayer.deck.finishLabel
          : 'Forward →';
      }
      const dotsWrap = document.getElementById('story-progress-dots');
      if (dotsWrap) {
        dotsWrap.innerHTML = slides.map((_, dIdx) => `<span class="story-dot ${dIdx === storyPlayer.idx ? 'story-dot-active' : ''}"></span>`).join('');
      }
    }

    function advanceStorySlide() {
      if (!storyPlayer.active || !storyPlayer.deck) return;
      // First click finishes typewriter smoothly if still typing
      if (!storyPlayer.typingDone) {
        storyPlayer.typedChars = storyPlayer.fullText.length;
        storyPlayer.typingDone = true;
        const textEl = document.getElementById('story-slide-text');
        if (textEl) textEl.textContent = storyPlayer.fullText;
        scheduleStoryAutoAdvance();
        return;
      }
      if (storyPlayer.idx < storyPlayer.deck.slides.length - 1) {
        if (typeof sound.playStoryNext === 'function') sound.playStoryNext();
        renderStorySlide(storyPlayer.idx + 1);
      } else {
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        closeStorySlideshow(false);
      }
    }

    function prevStorySlide() {
      if (!storyPlayer.active || storyPlayer.idx <= 0) return;
      if (typeof sound.playStoryNext === 'function') sound.playStoryNext();
      renderStorySlide(storyPlayer.idx - 1);
    }

    function scheduleStoryAutoAdvance() {
      if (storyPlayer.autoTimer) clearTimeout(storyPlayer.autoTimer);
      if (!storyPlayer.active || !storyPlayer.autoPlay || !storyPlayer.typingDone) return;
      storyPlayer.autoTimer = setTimeout(() => {
        if (storyPlayer.active && storyPlayer.autoPlay) advanceStorySlide();
      }, 2800);
    }

    function closeStorySlideshow(silentAbort = false) {
      const cb = storyPlayer.onComplete;
      storyPlayer.active = false;
      storyPlayer.onComplete = null;
      gameState.storyActive = false;
      if (storyPlayer.autoTimer) {
        clearTimeout(storyPlayer.autoTimer);
        storyPlayer.autoTimer = null;
      }
      if (storyPlayer.rafId) {
        cancelAnimationFrame(storyPlayer.rafId);
        storyPlayer.rafId = null;
      }
      if (typeof sound.stopStoryMusic === 'function') sound.stopStoryMusic();
      const modal = document.getElementById('story-slideshow-modal');
      if (modal) modal.classList.add('hidden');
      if (!silentAbort && typeof cb === 'function') {
        cb();
      }
    }

    // ---- BESPOKE 60 FPS ILLUSTRATED CANVAS ARTWORK FOR EVERY STORY SLIDE ----
    function drawIllustratedCrown(ctx, x, y, sc, cracked = false) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      const grad = ctx.createLinearGradient(0, -28, 0, 20);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-36, 18);
      ctx.lineTo(-42, -18);
      ctx.lineTo(-18, -2);
      ctx.lineTo(0, -30);
      ctx.lineTo(18, -2);
      ctx.lineTo(42, -18);
      ctx.lineTo(36, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown jewels
      const jewels = [[-22, 4, '#ef4444'], [0, -2, '#38bdf8'], [22, 4, '#22c55e']];
      jewels.forEach(([jx, jy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(jx, jy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      if (cracked) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-2, -26);
        ctx.lineTo(6, -8);
        ctx.lineTo(-5, 4);
        ctx.lineTo(4, 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawIllustratedWorm(ctx, x, y, sc, sad = false, t = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      const segs = [
        [-48, 8, 12, '#fda4af'],
        [-32, 4, 14, '#fb7185'],
        [-14, 2, 16, '#f472b6'],
        [6, 0, 18, '#fb7185'],
        [28, -4, 22, '#f472b6']
      ];
      segs.forEach(([sx, sy, sr, col], i) => {
        const w = Math.sin(t * 3.5 + i * 0.9) * 2.5;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy + w, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });

      // Head eyes, sprout & emotion
      const hy = -4 + Math.sin(t * 3.5 + 3.6) * 2.5;
      // Green leaf sprout
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(28, hy - 22);
      ctx.quadraticCurveTo(32, hy - 34, 34, hy - 36);
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(26, hy - 35, 8, 4, -0.45, 0, Math.PI * 2);
      ctx.ellipse(40, hy - 34, 8, 4, 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Big expressive eyes
      [22, 36].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, hy - 3, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(ex + 1.5, hy - 3, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 0.5, hy - 4.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });

      if (sad) {
        // Tear drop
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(38, hy + 6 + ((t * 14) % 10), 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(29, hy + 5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawIllustratedWitchSilhouette(ctx, x, y, sc, t = 0) {
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 2.8) * 6);
      ctx.scale(sc, sc);
      // Glowing magenta aura
      const aura = ctx.createRadialGradient(0, -10, 8, 0, -10, 85);
      aura.addColorStop(0, 'rgba(232, 121, 249, 0.52)');
      aura.addColorStop(0.55, 'rgba(244, 63, 94, 0.22)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -10, 85, 0, Math.PI * 2);
      ctx.fill();

      // Cloak body
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(36, 56);
      ctx.lineTo(-36, 56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head & glowing violet eyes
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(0, -34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e879f9';
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(-5.5, -34, 3.2, 0, Math.PI * 2);
      ctx.arc(5.5, -34, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Iconic Pointed Witch Hat
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -45, 36, 8, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-20, -46);
      ctx.lineTo(6, -98);
      ctx.lineTo(22, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crescent Moon Staff
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(42, 54);
      ctx.lineTo(48, -56);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(48, -68, 12, 0.4, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();
    }

    function drawIllustratedDragonShadow(ctx, x, y, sc, color = '#34d399', t = 0) {
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 2.4) * 5);
      ctx.scale(sc, sc);
      const wingFlap = Math.sin(t * 4.2) * 14;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 24;
      // Left & Right swept dragon wings
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * 96, -54 + wingFlap);
        ctx.lineTo(side * 124, -6 + wingFlap * 0.6);
        ctx.lineTo(side * 78, 16);
        ctx.lineTo(side * 42, 6);
        ctx.closePath();
        ctx.fill();
      }
      // Body & Neck & Horned Head
      ctx.beginPath();
      ctx.ellipse(0, 12, 18, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.lineTo(-4, -56);
      ctx.lineTo(4, -56);
      ctx.lineTo(10, -18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -60, 14, 0, Math.PI * 2);
      ctx.fill();
      // Glowing dragon eyes
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-5, -62, 2.8, 0, Math.PI * 2);
      ctx.arc(5, -62, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawStorySceneArt(ctx, W, H, sceneId, timeSec, slideAge) {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H / 2;

      if (sceneId === 'palace_greed') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#451a03');
        bg.addColorStop(0.55, '#78350f');
        bg.addColorStop(1, '#1c1917');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Spinning golden roulette halo behind throne
        ctx.save();
        ctx.translate(cx, cy - 10);
        ctx.rotate(timeSec * 0.6);
        for (let i = 0; i < 16; i++) {
          const a1 = (i / 16) * Math.PI * 2;
          const a2 = ((i + 1) / 16) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.16)' : 'rgba(220, 38, 38, 0.14)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 148, a1, a2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Piles of sparkling gold coins on floor
        for (let c = 0; c < 36; c++) {
          const px = 40 + ((c * 73) % (W - 80));
          const py = H - 24 - ((c * 29) % 52) + Math.sin(timeSec * 3 + c) * 2;
          ctx.fillStyle = c % 3 === 0 ? '#fef08a' : '#f59e0b';
          ctx.beginPath();
          ctx.ellipse(px, py, 14, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Royal Throne Silhouette & Floating Crown
        ctx.fillStyle = '#7f1d1d';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 56, cy - 52, 112, 130);
        ctx.strokeRect(cx - 56, cy - 52, 112, 130);
        drawIllustratedCrown(ctx, cx, cy - 36 + Math.sin(timeSec * 2.6) * 5, 1.25, false);

        // Floating tumbling dice
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(cx + side * 165, cy - 15 + Math.sin(timeSec * 3 + side) * 14);
          ctx.rotate(timeSec * side * 1.1);
          ctx.fillStyle = '#fffbeb';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-18, -18, 36, 36);
          ctx.strokeRect(-18, -18, 36, 36);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (sceneId === 'witch_wager') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#312e81');
        bg.addColorStop(0.5, '#1e1b4b');
        bg.addColorStop(1, '#4c0519');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Eclipse moon through palace window
        ctx.fillStyle = '#09090b';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.arc(cx, 88, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3;
        ctx.stroke();

        // King's Crown on the Left, Crimson Witch on the Right
        drawIllustratedCrown(ctx, cx - 175, cy + 12 + Math.sin(timeSec * 2.4) * 5, 1.1, false);
        drawIllustratedWitchSilhouette(ctx, cx + 170, cy + 16, 1.05, timeSec);

        // Glowing Cursed Die levitating between them!
        ctx.save();
        ctx.translate(cx, cy + 28 + Math.sin(timeSec * 4) * 8);
        ctx.rotate(timeSec * 1.4);
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = '#e879f9';
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 3;
        ctx.fillRect(-24, -24, 48, 48);
        ctx.strokeRect(-24, -24, 48, 48);
        ctx.fillStyle = '#fde047';
        ctx.font = '700 22px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('☾', 0, 2);
        ctx.restore();
      } else if (sceneId === 'curse_strike') {
        const flash = slideAge < 0.35 ? (1 - slideAge / 0.35) * 0.75 : 0;
        const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, W * 0.65);
        bg.addColorStop(0, '#881337');
        bg.addColorStop(0.5, '#3b0764');
        bg.addColorStop(1, '#09090b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Jagged Crimson-Violet Lightning Bolts
        ctx.strokeStyle = '#fde047';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 20;
        ctx.lineWidth = 5;
        for (let b = 0; b < 3; b++) {
          const bx = cx + (b - 1) * 165;
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx - 22, H * 0.32);
          ctx.lineTo(bx + 18, H * 0.56);
          ctx.lineTo(cx, cy + 20);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;

        // Cracked Crown shattering in center + Witch towering above
        const shake = Math.sin(timeSec * 42) * 5;
        drawIllustratedWitchSilhouette(ctx, cx, cy - 38, 0.85, timeSec);
        drawIllustratedCrown(ctx, cx + shake, cy + 72, 1.25, true);

        if (flash > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flash.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }
      } else if (sceneId === 'worm_fall') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#3b0764');
        bg.addColorStop(0.65, '#1e3a8a');
        bg.addColorStop(1, '#15803d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Swirling Hex Vortex at top
        ctx.save();
        ctx.translate(cx, 54);
        ctx.rotate(timeSec * 3.2);
        for (let r = 1; r <= 4; r++) {
          ctx.strokeStyle = r % 2 === 0 ? '#e879f9' : '#f43f5e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 36, r * 11, 0, 0, Math.PI * 1.6);
          ctx.stroke();
        }
        ctx.restore();

        // Falling pink worm tumbling down toward grassy hills
        const fallY = 128 + Math.sin(timeSec * 3.5) * 14;
        ctx.save();
        ctx.translate(cx, fallY);
        ctx.rotate(Math.sin(timeSec * 3) * 0.25);
        drawIllustratedWorm(ctx, 0, 0, 1.15, true, timeSec);
        ctx.restore();

        // Soft Green Meadow Hills below
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(cx, H + 30, W * 0.65, 85, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (sceneId === 'meadow_tears' || sceneId === 'lose_rain_worm') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.55, '#1e293b');
        bg.addColorStop(1, '#14532d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Distant Silhouette of the Stolen Palace on a hill
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(W - 195, 78, 120, 110);
        ctx.beginPath();
        ctx.moveTo(W - 205, 78); ctx.lineTo(W - 180, 32); ctx.lineTo(W - 155, 78);
        ctx.moveTo(W - 155, 78); ctx.lineTo(W - 135, 20); ctx.lineTo(W - 115, 78);
        ctx.moveTo(W - 115, 78); ctx.lineTo(W - 90, 38); ctx.lineTo(W - 65, 78);
        ctx.fill();

        // Grassy Foreground
        ctx.fillStyle = '#166534';
        ctx.fillRect(0, H - 72, W, 72);

        // Lonely Worm on the left looking toward the palace
        drawIllustratedWorm(ctx, 185, H - 78, 1.3, true, timeSec);

        // Single Dim Gold Coin in the grass
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(275, H - 56, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Soft Diagonal Raindrops
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 46; r++) {
          const rx = ((r * 37 + timeSec * 120) % (W + 40)) - 20;
          const ry = ((r * 53 + timeSec * 280) % (H + 40)) - 20;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 6, ry + 16);
          ctx.stroke();
        }
      } else if (sceneId === 'oath_dragon') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0284c7');
        bg.addColorStop(0.55, '#fb923c');
        bg.addColorStop(1, '#15803d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Rising Sun Disc
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 45;
        ctx.beginPath();
        ctx.arc(cx, H - 68, 74, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Majestic Luminous Dragon Shadow rising behind the little worm!
        ctx.globalAlpha = 0.72;
        drawIllustratedDragonShadow(ctx, cx, cy - 22, 1.35, '#10b981', timeSec);
        ctx.globalAlpha = 1;

        // 5 Orbiting Elemental Sparks
        const elCols = ['#f97316', '#38bdf8', '#d97706', '#34d399', '#facc15'];
        elCols.forEach((col, i) => {
          const a = timeSec * 1.8 + (i / 5) * Math.PI * 2;
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 145, cy - 10 + Math.sin(a) * 52, 8, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.shadowBlur = 0;

        // Determined Little Worm in Foreground
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(0, H - 54, W, 54);
        drawIllustratedWorm(ctx, cx - 10, H - 62, 1.25, false, timeSec);
      } else if (sceneId === 'win_aftermath') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1e1b4b');
        bg.addColorStop(0.55, '#0369a1');
        bg.addColorStop(1, '#14532d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Rising Golden & Cyan Embers of the 3 defeated Bosses
        for (let p = 0; p < 55; p++) {
          const px = (p * 59 + Math.sin(timeSec + p) * 24) % W;
          const py = H - ((timeSec * 42 + p * 31) % H);
          ctx.fillStyle = p % 3 === 0 ? '#f472b6' : (p % 3 === 1 ? '#38bdf8' : '#fde047');
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + (p % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawIllustratedDragonShadow(ctx, cx, cy, 1.35, '#34d399', timeSec);
      } else if (sceneId === 'win_curse_break') {
        const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, W * 0.65);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.4, '#f59e0b');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Radiant Pillar of Dawn Light
        ctx.fillStyle = 'rgba(254, 249, 195, 0.45)';
        ctx.fillRect(cx - 72, 0, 144, H);

        // Snapping violet hex rings expanding & fading
        for (let r = 0; r < 3; r++) {
          const rad = 40 + ((timeSec * 90 + r * 65) % 190);
          ctx.strokeStyle = `rgba(232, 121, 249, ${(1 - rad / 230).toFixed(2)})`;
          ctx.lineWidth = 4;
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        drawIllustratedCrown(ctx, cx, cy + Math.sin(timeSec * 3) * 6, 1.45, false);
      } else if (sceneId === 'win_coronation') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0284c7');
        bg.addColorStop(0.5, '#38bdf8');
        bg.addColorStop(1, '#fef08a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Gleaming Restored Palace
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 110, 118, 220, 165);
        ctx.strokeRect(cx - 110, 118, 220, 165);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(cx - 125, 118); ctx.lineTo(cx - 85, 58); ctx.lineTo(cx - 45, 118);
        ctx.moveTo(cx - 45, 118); ctx.lineTo(cx, 38); ctx.lineTo(cx + 45, 118);
        ctx.moveTo(cx + 45, 118); ctx.lineTo(cx + 85, 58); ctx.lineTo(cx + 125, 118);
        ctx.fill();

        // Floating Golden Petals & Crown
        for (let p = 0; p < 34; p++) {
          const px = (p * 47 + timeSec * 45) % W;
          const py = (p * 39 + timeSec * 55) % H;
          ctx.fillStyle = p % 2 === 0 ? '#fde047' : '#f472b6';
          ctx.beginPath();
          ctx.ellipse(px, py, 5, 3, timeSec + p, 0, Math.PI * 2);
          ctx.fill();
        }
        drawIllustratedCrown(ctx, cx, cy + 28 + Math.sin(timeSec * 3) * 5, 1.35, false);
      } else if (sceneId === 'win_reflection') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1e3a8a');
        bg.addColorStop(0.55, '#fb923c');
        bg.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Glowing Crown above, shimmering Dew Pond reflection of the Cute Worm below!
        drawIllustratedCrown(ctx, cx, 92 + Math.sin(timeSec * 2.5) * 4, 1.25, false);

        ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, H - 82, 180, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.globalAlpha = 0.85;
        drawIllustratedWorm(ctx, cx - 10, H - 82, 1.15, false, timeSec);
        ctx.globalAlpha = 1;
      } else if (sceneId === 'win_trophy_birth') {
        const bg = ctx.createRadialGradient(cx, cy, 14, cx, cy, W * 0.65);
        bg.addColorStop(0, '#312e81');
        bg.addColorStop(0.6, '#0f172a');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Mysterious Blackened Victory Trophy Gem descending in golden stardust!
        if (typeof drawCanvasTrophyGem === 'function' && typeof VICTORY_TROPHY_GEMS !== 'undefined') {
          const demoGem = VICTORY_TROPHY_GEMS[Math.floor(timeSec * 2.2) % VICTORY_TROPHY_GEMS.length];
          drawCanvasTrophyGem(ctx, cx, cy + Math.sin(timeSec * 3) * 8, 66, demoGem, {
            blackened: true,
            rimColor: '#fde047',
            shadowBlur: 28,
            showQuestionMark: true
          });
        }
      } else if (sceneId === 'lose_debt' || sceneId === 'lose_battle') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#09090b');
        bg.addColorStop(0.55, '#450a0a');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (sceneId === 'lose_debt') {
          // Sinking coins & ominous red minus numbers
          for (let c = 0; c < 18; c++) {
            const px = 60 + ((c * 83) % (W - 120));
            const py = ((c * 47 + timeSec * 65) % (H + 30)) - 15;
            ctx.fillStyle = 'rgba(244, 63, 94, 0.78)';
            ctx.font = '800 18px Fredoka, sans-serif';
            ctx.fillText('-🪙', px, py);
          }
          drawIllustratedCrown(ctx, cx, cy + 16, 1.35, true);
        } else {
          // Silhouetted Titans looming over fallen dragon shadow
          drawIllustratedDragonShadow(ctx, cx, cy + 42, 1.15, '#64748b', timeSec * 0.4);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
          ctx.fillRect(0, 0, W, H);
        }
      } else if (sceneId === 'lose_witch_throne') {
        const bg = ctx.createRadialGradient(cx, cy, 16, cx, cy, W * 0.65);
        bg.addColorStop(0, '#581c87');
        bg.addColorStop(0.6, '#18181b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        drawIllustratedWitchSilhouette(ctx, cx, cy + 10, 1.35, timeSec);
        drawIllustratedCrown(ctx, cx - 78, cy - 38 + Math.sin(timeSec * 3.5) * 6, 0.82, true);
      } else if (sceneId === 'secret_win_sunset' || sceneId === 'secret_win_uncorrupted') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#7c2d12');
        bg.addColorStop(0.5, '#ea580c');
        bg.addColorStop(1, '#fde047');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        // Blazing Setting Sun turning into Golden Dawn
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 50;
        ctx.beginPath();
        ctx.arc(cx, H - 70, 96, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Rising purified golden embers
        for (let p = 0; p < 48; p++) {
          const px = (p * 67 + Math.sin(timeSec * 1.5 + p) * 28) % W;
          const py = H - ((timeSec * 48 + p * 29) % H);
          ctx.fillStyle = p % 2 === 0 ? '#fef08a' : '#ffffff';
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(px, py, 2.5 + (p % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawIllustratedDragonShadow(ctx, cx, cy - 10, 1.35, '#10b981', timeSec);
        drawIllustratedCrown(ctx, cx, cy - 105 + Math.sin(timeSec * 2.5) * 5, 1.15, false);
      } else if (sceneId === 'secret_lose_chains' || sceneId === 'secret_lose_mirror') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#450a0a');
        bg.addColorStop(0.55, '#7c2d12');
        bg.addColorStop(1, '#09090b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        // Crimson Eclipse Sun + Golden Chains of Greed
        ctx.fillStyle = '#dc2626';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.arc(cx, 120, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 8]);
        for (let r = 0; r < 3; r++) {
          ctx.beginPath();
          ctx.arc(cx, cy + 16, 65 + r * 36, timeSec * (r % 2 === 0 ? 0.6 : -0.5), timeSec * (r % 2 === 0 ? 0.6 : -0.5) + Math.PI * 1.6);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        drawIllustratedCrown(ctx, cx, cy + 16 + Math.sin(timeSec * 3) * 4, 1.45, true);
      } else {
        // lose_spark: One ray of warm dawn touching the little worm's green sprout!
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.65, '#1e293b');
        bg.addColorStop(1, '#14532d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Single warm shaft of golden light from upper right onto the worm
        const ray = ctx.createLinearGradient(cx + 120, 0, cx, H - 55);
        ray.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
        ray.addColorStop(1, 'rgba(250, 204, 21, 0.08)');
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(cx + 85, 0);
        ctx.lineTo(cx + 195, 0);
        ctx.lineTo(cx + 75, H);
        ctx.lineTo(cx - 85, H);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#166534';
        ctx.fillRect(0, H - 54, W, 54);
        drawIllustratedWorm(ctx, cx - 10, H - 62, 1.35, false, timeSec);
      }

      // Soft cinematic letterbox vignette
      const vig = ctx.createRadialGradient(cx, cy, H * 0.25, cx, cy, W * 0.62);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,6,23,0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    function renderStoryCanvasLoop(now) {
      if (!storyPlayer.active || !storyPlayer.deck) return;
      const canvas = document.getElementById('story-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const slide = storyPlayer.deck.slides[storyPlayer.idx];
        const ageSec = (now - storyPlayer.slideStartMs) / 1000;
        const tNow = now / 1000;
        const kenZoom = 1.0 + Math.min(0.055, ageSec * 0.008);
        ctx.save();
        ctx.translate(canvas.width * 0.5, canvas.height * 0.5);
        ctx.scale(kenZoom, kenZoom);
        ctx.translate(-canvas.width * 0.5, -canvas.height * 0.5);
        ctx.scale(canvas.width / 720, canvas.height / 340);
        drawStorySceneArt(ctx, 720, 340, slide.scene, tNow, ageSec);

        // Dreamy floating golden cinematic dust motes across every story scene!
        for (let m = 0; m < 22; m++) {
          const mx = ((m * 97 + tNow * (12 + (m % 5) * 4)) % 760) - 20;
          const my = 340 - (((m * 61 + tNow * (14 + (m % 4) * 5)) % 360));
          const ma = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(tNow * 2.4 + m));
          ctx.fillStyle = m % 3 === 0 ? `rgba(254, 240, 138, ${ma.toFixed(2)})` : `rgba(244, 114, 182, ${(ma * 0.8).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(mx, my, 1.2 + (m % 3) * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Smooth silky fade-in veil on every new slide transition!
        if (ageSec < 0.45) {
          const fadeA = (1 - ageSec / 0.45) * 0.72;
          ctx.fillStyle = `rgba(2, 6, 23, ${fadeA.toFixed(3)})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Smooth typewriter narration (48 chars/sec)
        if (!storyPlayer.typingDone) {
          const targetChars = Math.min(storyPlayer.fullText.length, Math.floor(ageSec * 48));
          if (targetChars !== storyPlayer.typedChars) {
            storyPlayer.typedChars = targetChars;
            const textEl = document.getElementById('story-slide-text');
            if (textEl) {
              const shown = escapeHtml(storyPlayer.fullText.slice(0, targetChars));
              textEl.innerHTML = targetChars >= storyPlayer.fullText.length
                ? shown
                : `${shown}<span class="story-caret"></span>`;
            }
          }
          if (storyPlayer.typedChars >= storyPlayer.fullText.length) {
            storyPlayer.typingDone = true;
            scheduleStoryAutoAdvance();
          }
        }
      }
      storyPlayer.rafId = requestAnimationFrame(renderStoryCanvasLoop);
    }


    /* =========================================================================
       15D. CINEMATIC END CREDITS SCENE ENGINE
            (Developed by Vincent Halim, Gavin Anggreas, Michael El Roy;
             Special Thanks to Endo Tanriki)
       ========================================================================= */
    const CREDITS_BEATS = [
      { id: 'credits-beat-0', dur: 3.2 },
      { id: 'credits-beat-1', dur: 5.8 },
      { id: 'credits-beat-2', dur: 4.4 },
      { id: 'credits-beat-3', dur: 3.0 }
    ];
    const CREDITS_TOTAL_DUR = CREDITS_BEATS.reduce((acc, b) => acc + b.dur, 0);

    const creditsPlayer = {
      active: false,
      kind: 'victory', // 'victory' | 'defeat' | 'menu'
      beatIdx: 0,
      elapsed: 0,
      lastFrameMs: 0,
      speedMult: 1,
      rafId: null,
      onComplete: null,
      particles: []
    };

    function initCreditsParticles(kind) {
      const isWin = kind !== 'defeat';
      creditsPlayer.particles = [];
      for (let i = 0; i < 68; i++) {
        creditsPlayer.particles.push({
          x: Math.random() * 1280,
          y: Math.random() * 720,
          r: 1.2 + Math.random() * 3.0,
          vx: isWin ? (Math.random() - 0.5) * 24 : -26 - Math.random() * 20,
          vy: isWin ? -(16 + Math.random() * 32) : (18 + Math.random() * 44),
          phase: Math.random() * Math.PI * 2,
          kind: i % 3 === 0 ? 'gold' : (i % 3 === 1 ? 'accent' : 'star')
        });
      }
    }

    function showCreditsBeat(idx) {
      creditsPlayer.beatIdx = Math.max(0, Math.min(CREDITS_BEATS.length - 1, idx));
      CREDITS_BEATS.forEach((b, bIdx) => {
        const el = document.getElementById(b.id);
        if (!el) return;
        if (bIdx === creditsPlayer.beatIdx) {
          el.classList.remove('hidden', 'credits-beat-enter');
          void el.offsetWidth;
          el.classList.add('credits-beat-enter');
          if (bIdx === 1) {
            el.querySelectorAll('.credits-dev-card').forEach((card) => {
              const cls = [...card.classList].find((c) => c.startsWith('credits-stagger-'));
              if (cls) {
                card.classList.remove(cls);
                void card.offsetWidth;
                card.classList.add(cls);
              }
            });
          }
        } else {
          el.classList.add('hidden');
        }
      });

      const dotsEl = document.getElementById('credits-beat-dots');
      if (dotsEl) {
        dotsEl.innerHTML = CREDITS_BEATS.map((_, dIdx) =>
          `<span class="story-dot ${dIdx === creditsPlayer.beatIdx ? 'story-dot-active' : ''}"></span>`
        ).join('');
      }

      const nextLbl = document.getElementById('credits-next-label');
      if (nextLbl) {
        if (creditsPlayer.beatIdx === CREDITS_BEATS.length - 1) {
          nextLbl.textContent = creditsPlayer.kind === 'victory'
            ? 'Claim Rewards →'
            : (creditsPlayer.kind === 'defeat' ? 'Run Summary →' : 'Back to Menu →');
        } else {
          nextLbl.textContent = 'Next →';
        }
      }
    }

    function renderCreditsCanvas(now) {
      if (!creditsPlayer.active) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - creditsPlayer.lastFrameMs) / 1000 || 0.016));
      creditsPlayer.lastFrameMs = now;
      creditsPlayer.elapsed += dt * creditsPlayer.speedMult;

      const tSec = now / 1000;
      const isWin = creditsPlayer.kind !== 'defeat';

      let acc = 0;
      let desiredBeat = CREDITS_BEATS.length - 1;
      for (let i = 0; i < CREDITS_BEATS.length; i++) {
        acc += CREDITS_BEATS[i].dur;
        if (creditsPlayer.elapsed < acc) {
          desiredBeat = i;
          break;
        }
      }
      if (desiredBeat !== creditsPlayer.beatIdx) {
        if (typeof sound.playStoryNext === 'function') sound.playStoryNext();
        showCreditsBeat(desiredBeat);
      }

      const progBar = document.getElementById('credits-progress-bar');
      if (progBar) {
        const pct = Math.min(100, (creditsPlayer.elapsed / CREDITS_TOTAL_DUR) * 100);
        progBar.style.width = `${pct.toFixed(1)}%`;
      }

      const canvas = document.getElementById('credits-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;

        const bg = ctx.createRadialGradient(cx, cy * 0.88, 30, cx, cy, W * 0.68);
        if (isWin) {
          bg.addColorStop(0, '#312e81');
          bg.addColorStop(0.42, '#1e1b4b');
          bg.addColorStop(0.78, '#0f172a');
          bg.addColorStop(1, '#020617');
        } else {
          bg.addColorStop(0, '#4c0519');
          bg.addColorStop(0.45, '#1e1b4b');
          bg.addColorStop(0.80, '#0f172a');
          bg.addColorStop(1, '#020617');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Soft rotating celestial halo rays behind center stage
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tSec * (isWin ? 0.18 : 0.08));
        const rayCount = 16;
        for (let r = 0; r < rayCount; r++) {
          const ang = (r / rayCount) * Math.PI * 2;
          ctx.fillStyle = isWin
            ? (r % 2 === 0 ? 'rgba(250, 204, 21, 0.055)' : 'rgba(56, 189, 248, 0.045)')
            : (r % 2 === 0 ? 'rgba(244, 63, 94, 0.05)' : 'rgba(129, 140, 248, 0.04)');
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang - 0.07) * W * 0.72, Math.sin(ang - 0.07) * W * 0.72);
          ctx.lineTo(Math.cos(ang + 0.07) * W * 0.72, Math.sin(ang + 0.07) * W * 0.72);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Subtle animated dragon silhouette in the distant background
        ctx.save();
        ctx.globalAlpha = isWin ? 0.14 : 0.10;
        if (typeof drawIllustratedDragonShadow === 'function') {
          drawIllustratedDragonShadow(ctx, cx, cy + 120, 2.35, isWin ? '#34d399' : '#fb7185', tSec * 0.65);
        }
        ctx.restore();

        // Drifting golden petals / embers / rain starlight
        for (const p of creditsPlayer.particles) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
          if (p.x < -20) p.x = W + 20;
          if (p.x > W + 20) p.x = -20;

          const twinkle = 0.35 + 0.60 * (0.5 + 0.5 * Math.sin(tSec * 2.8 + p.phase));
          ctx.save();
          ctx.globalAlpha = twinkle;
          if (!isWin && p.kind === 'accent') {
            ctx.strokeStyle = '#93c5fd';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 4, p.y + 12);
            ctx.stroke();
          } else {
            ctx.fillStyle = p.kind === 'gold'
              ? '#fde047'
              : (p.kind === 'accent' ? (isWin ? '#f472b6' : '#fb7185') : '#e0f2fe');
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Smooth cinema fade-in (first 0.55s) and gentle fade-out (last 0.65s)
        if (creditsPlayer.elapsed < 0.55) {
          const a = (1 - creditsPlayer.elapsed / 0.55) * 0.92;
          ctx.fillStyle = `rgba(2, 6, 23, ${a.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        } else if (creditsPlayer.elapsed > CREDITS_TOTAL_DUR - 0.65) {
          const a = Math.min(1, (creditsPlayer.elapsed - (CREDITS_TOTAL_DUR - 0.65)) / 0.65) * 0.92;
          ctx.fillStyle = `rgba(2, 6, 23, ${a.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      if (creditsPlayer.elapsed >= CREDITS_TOTAL_DUR) {
        closeCreditsScene(false);
        return;
      }
      creditsPlayer.rafId = requestAnimationFrame(renderCreditsCanvas);
    }

    function openCreditsScene(kind = 'victory', onComplete = null) {
      if (creditsPlayer.rafId) {
        cancelAnimationFrame(creditsPlayer.rafId);
        creditsPlayer.rafId = null;
      }
      const isWin = kind !== 'defeat';
      creditsPlayer.active = true;
      creditsPlayer.kind = kind;
      creditsPlayer.beatIdx = 0;
      creditsPlayer.elapsed = 0;
      creditsPlayer.speedMult = 1;
      creditsPlayer.lastFrameMs = performance.now();
      creditsPlayer.onComplete = typeof onComplete === 'function' ? onComplete : null;
      gameState.creditsActive = true;

      initCreditsParticles(kind);

      const modal = document.getElementById('credits-scene-modal');
      const badge = document.getElementById('credits-mode-badge');
      const emblem = document.getElementById('credits-title-emblem');
      const eyebrow = document.getElementById('credits-title-eyebrow');
      const tagline = document.getElementById('credits-mood-tagline');
      const finIcon = document.getElementById('credits-finale-icon');
      const salute = document.getElementById('credits-player-salute');
      const nextHint = document.getElementById('credits-next-hint');
      const speedBtn = document.getElementById('btn-credits-speed');
      const muteBtn = document.getElementById('btn-credits-mute');

      const heroName = (gameState.username && gameState.username.trim()) ? gameState.username.trim() : 'Brave Sovereign';
      if (badge) {
        badge.textContent = kind === 'victory' ? '🏆 VICTORY CREDITS' : (kind === 'defeat' ? '🕯️ EPILOGUE CREDITS' : '🎬 GAME CREDITS');
      }
      if (emblem) emblem.textContent = isWin ? '👑🐉' : '🪱🌙';
      if (eyebrow) eyebrow.textContent = kind === 'victory' ? 'THE CROWN IS RECLAIMED' : (kind === 'defeat' ? 'THE SAGA CONTINUES' : 'A ROYAL GAMBIT CHRONICLE');
      if (tagline) {
        tagline.textContent = kind === 'victory'
          ? 'A Legend Reclaimed in Gold & Flame'
          : (kind === 'defeat' ? 'Even in Shadow, a True King Rises Again' : 'From Humble Worm to Elemental Dragon');
      }
      if (finIcon) finIcon.textContent = kind === 'victory' ? '🏆' : (kind === 'defeat' ? '✨' : '👑');
      if (salute) {
        salute.textContent = kind === 'victory'
          ? `Long live ${heroName}, Slayer of Titans!`
          : (kind === 'defeat' ? `Rise again soon, ${heroName}!` : `See you in the meadow, ${heroName}!`);
      }
      if (nextHint) {
        nextHint.textContent = kind === 'victory'
          ? 'Proceeding to Victory Trophy Gem Ceremony...'
          : (kind === 'defeat' ? 'Proceeding to Run Summary...' : 'Returning to Main Menu...');
      }
      if (speedBtn) speedBtn.textContent = '⏩ 1×';
      if (muteBtn) muteBtn.textContent = sound.muted ? '🔇' : '🔊';

      showCreditsBeat(0);
      if (modal) modal.classList.remove('hidden');

      if (typeof sound.startStoryMusic === 'function') {
        sound.startStoryMusic(isWin ? 'victory' : 'resolve');
      }
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      creditsPlayer.rafId = requestAnimationFrame(renderCreditsCanvas);
    }

    function advanceCreditsBeat() {
      if (!creditsPlayer.active) return;
      if (creditsPlayer.beatIdx < CREDITS_BEATS.length - 1) {
        let targetElapsed = 0;
        for (let i = 0; i <= creditsPlayer.beatIdx; i++) {
          targetElapsed += CREDITS_BEATS[i].dur;
        }
        creditsPlayer.elapsed = targetElapsed + 0.02;
        if (typeof sound.playStoryNext === 'function') sound.playStoryNext();
        showCreditsBeat(creditsPlayer.beatIdx + 1);
      } else {
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        closeCreditsScene(false);
      }
    }

    function closeCreditsScene(silentAbort = false) {
      const cb = creditsPlayer.onComplete;
      creditsPlayer.active = false;
      creditsPlayer.onComplete = null;
      gameState.creditsActive = false;
      if (creditsPlayer.rafId) {
        cancelAnimationFrame(creditsPlayer.rafId);
        creditsPlayer.rafId = null;
      }
      if (typeof sound.stopStoryMusic === 'function') sound.stopStoryMusic();
      const modal = document.getElementById('credits-scene-modal');
      if (modal) modal.classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
      if (!silentAbort && typeof cb === 'function') {
        cb();
      }
    }

    // ---- ANIMATED MAIN MENU RIGHT-SIDE PREVIEW & LIVE STATS ----
    const MENU_PREVIEW_SCENES = [
      { scene: 'palace_greed',  tag: 'GAMBIT OF THE CURSED • CHAPTER I', desc: 'A greedy monarch bets his crown against the Crimson Witch — and wakes up as a tiny pink worm!' },
      { scene: 'oath_dragon',   tag: 'AWAKEN THE ELEMENTAL DRAGON',         desc: 'Farm coins, spin 3 Gacha machines, forge 7 Elemental/Mythic Orbs & rise from Worm to Dragon!' },
      { scene: 'win_coronation',tag: 'SLAY 3 FINAL BOSSES & CLAIM TROPHIES',desc: 'Conquer the Witch, Godzilla & King Ghidorah to reclaim the throne and unlock 30 rare Trophy Gems!' }
    ];
    let menuPreviewTab = 'preview'; // 'preview' | 'story'

    function syncExtremeModeUI() {
      const on = Boolean(gameState.extremeMode);
      const toggleBtn = document.getElementById('btn-toggle-extreme');
      const togglePill = document.getElementById('extreme-toggle-pill');
      const toggleIcon = document.getElementById('extreme-toggle-icon');
      const startBtn = document.getElementById('btn-start-game');
      const startIcon = document.getElementById('btn-start-icon');
      const startTitle = document.getElementById('btn-start-title');
      const startSub = document.getElementById('btn-start-sub');
      const startChip = document.getElementById('btn-start-extreme-chip');
      const coopChip = document.getElementById('btn-coop-extreme-chip');
      const edBadge = document.getElementById('menu-edition-badge');
      const hudBadge = document.getElementById('hud-extreme-badge');

      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        toggleBtn.classList.toggle('extreme-toggle-on', on);
      }
      if (togglePill) {
        togglePill.textContent = on ? '🔥 ON' : 'OFF';
        togglePill.className = on
          ? 'px-3 py-0.5 rounded-full bg-amber-300 border border-yellow-100 text-slate-950 font-display font-bold text-[11px] tracking-wider shadow'
          : 'px-3 py-0.5 rounded-full bg-slate-800 border border-slate-500 text-slate-300 font-display font-bold text-[11px] tracking-wider';
      }
      if (toggleIcon) toggleIcon.textContent = on ? '🔥💀' : '💀';

      if (startBtn) {
        startBtn.className = on
          ? 'cta-sheen btn-worm-extreme btn-cartoon w-full rounded-[1.75rem] bg-gradient-to-r from-red-700 via-rose-700 to-amber-600 border-2 border-yellow-300 py-3.5 px-6 font-display font-bold text-white flex items-center justify-center gap-3.5 relative'
          : 'cta-sheen btn-worm-cta btn-cartoon w-full rounded-[1.75rem] bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 border-2 border-yellow-200/90 py-3.5 px-6 font-display font-bold text-white flex items-center justify-center gap-3.5 relative';
      }
      if (startIcon) startIcon.textContent = on ? '💀' : '🪱';
      if (startTitle) startTitle.textContent = on ? 'PLAY EXTREME WORM' : 'CLICK TO BE A WORM';
      if (startSub) {
        startSub.textContent = on
          ? '🔥 ZERO SAFETY NET • APEX BOSSES • 2× BOOSTED TROPHY GEMS & BADGE'
          : '▶ Solo Saga (+25% Challenge) • Reclaim Your Crown';
      }
      if (startChip) startChip.classList.toggle('hidden', !on);
      if (coopChip) coopChip.classList.toggle('hidden', !on);
      if (edBadge) {
        edBadge.innerHTML = on ? '<span>💀</span><span>EXTREME MODE ARMED</span>' : '<span>🔥</span><span>Hardened Edition</span>';
        edBadge.className = on
          ? 'inline-flex items-center gap-1 bg-red-600/45 border border-yellow-300 text-yellow-200 font-display font-bold text-[11px] px-3 py-1 rounded-full backdrop-blur-md shadow-lg animate-pulse'
          : 'inline-flex items-center gap-1 bg-rose-500/20 border border-rose-300/40 text-rose-200 font-display font-bold text-[11px] px-3 py-1 rounded-full backdrop-blur-md transition-all';
      }
      if (hudBadge) hudBadge.classList.toggle('hidden', !on);
      const healHintEl = document.getElementById('dragon-hp-heal-hint');
      if (healHintEl) {
        const heals = typeof getEffectiveDragonCoinHeals === 'function'
          ? getEffectiveDragonCoinHeals()
          : { small: on ? 0.5 : 1.25, big: on ? 2.5 : 5.0 };
        const fmt = (v) => (v % 1 === 0 ? String(Math.round(v)) : String(Number(v.toFixed(2))));
        healHintEl.textContent = `(🪙+${fmt(heals.small)} • 🌟+${fmt(heals.big)} • 🌿[Z])`;
      }
    }

    function refreshMainMenuStats() {
      const lbCountEl = document.getElementById('menu-lb-count');
      if (lbCountEl && typeof LeaderboardService !== 'undefined') {
        const n = LeaderboardService.getSorted().length;
        lbCountEl.textContent = `${n}/100`;
      }
      const vCountEl = document.getElementById('menu-vault-count');
      if (vCountEl && typeof TrophyGemService !== 'undefined') {
        vCountEl.textContent = `${TrophyGemService.getDiscoveredCount()}/${typeof VICTORY_TROPHY_GEMS !== 'undefined' ? VICTORY_TROPHY_GEMS.length : 30}`;
      }
      syncExtremeModeUI();
    }

    function setMainMenuRightTab(tab) {
      menuPreviewTab = tab === 'story' ? 'story' : 'preview';
      const pPanel = document.getElementById('menu-panel-preview');
      const sPanel = document.getElementById('menu-panel-story');
      const pBtn = document.getElementById('btn-menu-tab-preview');
      const sBtn = document.getElementById('btn-menu-tab-story');
      if (pPanel) pPanel.classList.toggle('hidden', menuPreviewTab !== 'preview');
      if (sPanel) sPanel.classList.toggle('hidden', menuPreviewTab !== 'story');
      if (pBtn) {
        pBtn.className = menuPreviewTab === 'preview'
          ? 'px-4 py-1.5 rounded-full text-xs sm:text-sm font-black bg-amber-400 text-slate-950 shadow transition'
          : 'px-4 py-1.5 rounded-full text-xs sm:text-sm font-black text-sky-100/85 hover:text-white transition';
      }
      if (sBtn) {
        sBtn.className = menuPreviewTab === 'story'
          ? 'px-4 py-1.5 rounded-full text-xs sm:text-sm font-black bg-amber-400 text-slate-950 shadow transition'
          : 'px-4 py-1.5 rounded-full text-xs sm:text-sm font-black text-sky-100/85 hover:text-white transition';
      }
    }

    function updateMainMenuPreviewCanvas(timeSec) {
      const startModal = document.getElementById('start-modal');
      if (!startModal || startModal.classList.contains('hidden')) return;
      if (menuPreviewTab !== 'preview') return;
      const canvas = document.getElementById('menu-preview-canvas');
      if (!canvas) return;

      const sceneIdx = Math.floor(timeSec / 5.5) % MENU_PREVIEW_SCENES.length;
      const item = MENU_PREVIEW_SCENES[sceneIdx];
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(canvas.width / 720, canvas.height / 340);
      drawStorySceneArt(ctx, 720, 340, item.scene, timeSec, (timeSec % 5.5));
      ctx.restore();

      const tagEl = document.getElementById('menu-preview-tag');
      const descEl = document.getElementById('menu-preview-desc');
      if (tagEl && tagEl.textContent !== item.tag) tagEl.textContent = item.tag;
      if (descEl && descEl.textContent !== item.desc) descEl.textContent = item.desc;
    }

    // Frameless Transparent Center-Screen Boss Skill Warning (2-4s, ZERO blocking background!)
    let _bossWarnTimerId = null;
    function showBossCenterWarning(icon, title, counterTip, colorClass = 'text-amber-300', durationSec = 3.0) {
      const box = document.getElementById('boss-center-warning');
      const icEl = document.getElementById('boss-center-warn-icon');
      const tiEl = document.getElementById('boss-center-warn-title');
      const sbEl = document.getElementById('boss-center-warn-sub');
      if (!box || !icEl || !tiEl || !sbEl) return;

      icEl.textContent = icon || '⚠️';
      tiEl.textContent = title || 'BOSS SKILL!';
      tiEl.className = `font-display font-bold text-2xl sm:text-4xl tracking-wide uppercase leading-tight ${colorClass || 'text-amber-300'}`;
      sbEl.textContent = counterTip || '';

      box.classList.remove('hidden', 'opacity-0');
      box.classList.add('opacity-100');
      if (typeof sound !== 'undefined' && typeof sound.playBossWarning === 'function') {
        sound.playBossWarning();
      }
      if (_bossWarnTimerId) clearTimeout(_bossWarnTimerId);
      const durMs = Math.max(1800, Math.min(4500, Math.round((Number(durationSec) || 3.0) * 1000)));
      _bossWarnTimerId = setTimeout(() => {
        box.classList.remove('opacity-100');
        box.classList.add('opacity-0');
        setTimeout(() => {
          if (box.classList.contains('opacity-0')) box.classList.add('hidden');
        }, 300);
      }, durMs);
    }
    window.showBossCenterWarning = showBossCenterWarning;

    // Medium-Sized Notification Pill directly below the Boss HP Bar (for Level Up, Witch Totems & secondary updates!)
    function showBelowBossNotice(icon, text, theme = 'indigo', durationSec = 2.8) {
      const wrap = document.getElementById('center-toast-container');
      if (!wrap) {
        if (typeof showToast === 'function') showToast(`${icon} ${text}`, 'info');
        return;
      }
      const themeMap = {
        indigo:  'bg-indigo-950/92 border-indigo-400 text-indigo-100',
        fuchsia: 'bg-fuchsia-950/92 border-pink-400 text-pink-100',
        emerald: 'bg-emerald-950/92 border-emerald-400 text-emerald-100',
        amber:   'bg-amber-950/92 border-amber-400 text-amber-100'
      };
      const cls = themeMap[theme] || themeMap.indigo;
      const el = document.createElement('div');
      el.className = `pointer-events-none max-w-lg w-auto rounded-xl border-2 px-3.5 py-1.5 font-display font-bold text-xs sm:text-sm shadow-lg backdrop-blur-sm flex items-center justify-center gap-2 transition-all duration-300 ${cls}`;
      el.innerHTML = `<span class="text-base shrink-0">${icon || '✨'}</span><span>${escapeHtml(text || '')}</span>`;
      wrap.appendChild(el);
      while (wrap.children.length > 3) {
        wrap.removeChild(wrap.firstChild);
      }
      const ms = Math.max(1600, Math.min(4200, Math.round((Number(durationSec) || 2.8) * 1000)));
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
      }, ms);
    }
    window.showBelowBossNotice = showBelowBossNotice;

    function updateShiftLockUI() {
      const locked = Boolean(cameraState.shiftLock);
      const pill = document.getElementById('btn-shift-lock-pill');
      const reticle = document.getElementById('shift-lock-reticle');
      const coopPause = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.matchEnded || window.CoopMultiplayer.myDowned));
      const activeGameplay = gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory && !gameState.storyActive && !gameState.creditsActive && !coopPause && !input.altHeld;

      if (pill) {
        pill.textContent = locked ? '🔒 Shift Lock: ON [Shift]' : '🔓 Shift Lock: OFF [Shift]';
        pill.className = locked
          ? 'px-2.5 py-1 rounded-full bg-cyan-500/90 hover:bg-cyan-400 border-2 border-white text-[11px] font-black text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.8)] transition'
          : 'px-2.5 py-1 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-cyan-300/60 text-[11px] font-black text-cyan-200 shadow transition';
      }
      if (reticle) {
        reticle.classList.toggle('hidden', !(locked && activeGameplay));
      }
    }

    function setShiftLock(enabled, showMsg = true) {
      const next = Boolean(enabled);
      cameraState.shiftLock = next;
      const canvas = document.getElementById('game-canvas');
      if (next) {
        if (canvas && !input.altHeld && !gameState.modalOpen && gameState.started && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
          try { canvas.requestPointerLock(); } catch (err) {}
        }
        if (showMsg && typeof showToast === 'function') showToast('🔒 Shift Lock ON — Mouse locked cleanly to center (Press Shift or Alt to unlock)', 'info');
      } else {
        if (canvas && document.pointerLockElement === canvas && document.exitPointerLock) {
          try { document.exitPointerLock(); } catch (err) {}
        }
        if (showMsg && typeof showToast === 'function') showToast('🔓 Shift Lock OFF', 'info');
      }
      if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
      syncCursorVisibility();
    }

    let _lastCursorShouldHide = null;
    function syncCursorVisibility() {
      const coopPauseCursor = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.matchEnded || window.CoopMultiplayer.myDowned));
      const activeGameplay = gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory && !gameState.storyActive && !gameState.creditsActive && !coopPauseCursor;
      const shouldHide = activeGameplay && !input.altHeld;
      _lastCursorShouldHide = shouldHide;
      document.body.classList.toggle('cursor-hidden', shouldHide);

      const canvas = document.getElementById('game-canvas');
      if (!shouldHide && canvas && document.pointerLockElement === canvas && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (err) {}
      }
      updateShiftLockUI();
    }

    function setupUIEvents() {
      const canvas = document.getElementById('game-canvas');

      // Keyboard Controls (Hold Alt = Show Cursor, Q/E = Dragon Ultimates, G = Coin Gacha, X = Quick Gacha All, Esc = Close Modal)
      window.addEventListener('keydown', (e) => {
        if (e.code === 'AltLeft' || e.code === 'AltRight') {
          if (gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory) {
            e.preventDefault();
          }
          if (!input.altHeld) {
            input.altHeld = true;
            cameraState.hoverLastX = null;
            cameraState.hoverLastY = null;
            syncCursorVisibility();
          }
          return;
        }
        if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
        input.keys[e.code] = true;

        // Story Slideshow Keyboard Shortcuts (→ / D / Space / Enter = Forward, ← / A = Previous, Esc = Skip)
        if (storyPlayer.active && !e.repeat) {
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            advanceStorySlide();
            return;
          }
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            e.preventDefault();
            prevStorySlide();
            return;
          }
          if (e.code === 'Escape') {
            e.preventDefault();
            closeStorySlideshow(false);
            return;
          }
          return;
        }
        // End Credits Keyboard Shortcuts (Space / Enter / → = Next Beat, Esc = Skip to Victory/Game Over)
        if (creditsPlayer.active && !e.repeat) {
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            advanceCreditsBeat();
            return;
          }
          if (e.code === 'Escape') {
            e.preventDefault();
            closeCreditsScene(false);
            return;
          }
          return;
        }
        // Universal Escape key close for Extreme Briefing, Vault, Leaderboard, Help & Co-op Lobby across ALL screens!
        if (e.code === 'Escape' && !e.repeat) {
          const rubyPullOv = document.getElementById('ruby-pull-overlay');
          if (rubyPullOv && !rubyPullOv.classList.contains('hidden')) {
            e.preventDefault();
            if (window.RubyMetaSystem && window.RubyMetaSystem.altarCutscene && window.RubyMetaSystem.altarCutscene.active && window.RubyMetaSystem.altarCutscene.stage !== 'revealed') {
              window.RubyMetaSystem.finishAltarCutsceneReveal();
            } else if (window.RubyMetaSystem && typeof window.RubyMetaSystem.closeAltarCutscene === 'function') {
              window.RubyMetaSystem.closeAltarCutscene();
            } else {
              rubyPullOv.classList.add('hidden');
            }
            return;
          }
          const rubyModalEl = document.getElementById('ruby-gacha-modal');
          if (rubyModalEl && !rubyModalEl.classList.contains('hidden')) {
            e.preventDefault();
            if (window.RubyMetaSystem && typeof window.RubyMetaSystem.closeModal === 'function') window.RubyMetaSystem.closeModal();
            else rubyModalEl.classList.add('hidden');
            return;
          }
          const accModalEl = document.getElementById('account-modal');
          if (accModalEl && !accModalEl.classList.contains('hidden')) {
            e.preventDefault();
            RoyalAccountService.closeModal();
            return;
          }
          const extConfirmEl = document.getElementById('extreme-confirm-modal');
          if (extConfirmEl && !extConfirmEl.classList.contains('hidden')) {
            e.preventDefault();
            extConfirmEl.classList.add('hidden');
            return;
          }
          const vaultEl = document.getElementById('trophy-vault-modal');
          if (vaultEl && !vaultEl.classList.contains('hidden')) {
            e.preventDefault();
            closeTrophyVaultModal();
            return;
          }
          const lbEl = document.getElementById('leaderboard-modal');
          if (lbEl && !lbEl.classList.contains('hidden')) {
            e.preventDefault();
            lbEl.classList.add('hidden');
            if (gameState.started && !gameState.victory && !gameState.gameOver) gameState.modalOpen = false;
            syncCursorVisibility();
            return;
          }
          const helpEl = document.getElementById('help-modal');
          if (helpEl && !helpEl.classList.contains('hidden')) {
            e.preventDefault();
            helpEl.classList.add('hidden');
            if (gameState.started && !gameState.victory && !gameState.gameOver) gameState.modalOpen = false;
            syncCursorVisibility();
            return;
          }
          const coopLobbyEl = document.getElementById('coop-lobby-modal');
          if (coopLobbyEl && !coopLobbyEl.classList.contains('hidden') && (!window.CoopMultiplayer || !window.CoopMultiplayer.runLaunched)) {
            e.preventDefault();
            if (window.CoopMultiplayer && typeof window.CoopMultiplayer.exitLobbyToMainMenu === 'function') {
              window.CoopMultiplayer.exitLobbyToMainMenu();
            } else {
              coopLobbyEl.classList.add('hidden');
              if (typeof returnToMainMenu === 'function') returnToMainMenu();
            }
            return;
          }
        }
        if (!gameState.started || gameState.gameOver || gameState.victory) return;

        // While Downed or after Match End in Co-op, block ALL menu/combat hotkeys (allow ONLY 1-6 Squad Pings!)
        const isCoopLocked = Boolean(window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
        if (isCoopLocked) {
          if (!e.repeat && window.CoopMultiplayer.myDowned && !window.CoopMultiplayer.matchEnded && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)) {
            if (typeof window.CoopMultiplayer.triggerQuickPingEmote === 'function') {
              const map = { Digit1: 'help', Digit2: 'attack', Digit3: 'chest', Digit4: 'nice', Digit5: 'lol', Digit6: 'hype' };
              window.CoopMultiplayer.triggerQuickPingEmote(map[e.code]);
            }
          }
          return;
        }

        const gachaOpen = !document.getElementById('gacha-modal').classList.contains('hidden');
        const quickResOpen = !document.getElementById('quick-gacha-results-modal').classList.contains('hidden');
        const gemOpen = !document.getElementById('gem-gacha-modal').classList.contains('hidden');
        const gearOpen = !document.getElementById('gear-modal').classList.contains('hidden');
        const craftOpen = !document.getElementById('craft-modal').classList.contains('hidden');
        const codexOpen = !document.getElementById('codex-modal').classList.contains('hidden');

        // [X] Quick Gacha Blitz — ONLY works inside the Coin Gacha menu (prevents accidental WASD misclicks!)
        if (e.code === 'KeyX' && !e.repeat) {
          if (chestCutscene.active) return;
          if (quickResOpen) {
            e.preventDefault();
            closeQuickGachaResultsModal();
            return;
          }
          if (gachaOpen) {
            e.preventDefault();
            if (!isAnyGachaSpinning()) {
              const minQuickCost = typeof getEffectiveCoinGachaCost === 'function' ? getEffectiveCoinGachaCost('classic') : GACHA_COSTS.classic;
              if (gameState.coins >= minQuickCost) startQuickGachaAll();
              else {
                sound.playFail();
                showToast(`🪙 Need at least ${minQuickCost} Coins for Quick Gacha [X]!`, 'warn');
              }
            }
          }
          return;
        }

        // [G] Open or Toggle Coin Gacha Menu
        if (e.code === 'KeyG' && !e.repeat) {
          e.preventDefault();
          if (chestCutscene.active) return;
          if (quickResOpen) {
            closeQuickGachaResultsModal();
            return;
          }
          if (gachaOpen) {
            closeGachaModal();
          } else if (!isAnyGachaSpinning()) {
            document.getElementById('codex-modal').classList.add('hidden');
            document.getElementById('gear-index-modal').classList.add('hidden');
            openGachaModal();
          }
          return;
        }

        // [Escape] Skip Gem Gacha cutscene OR Skip active Coin Gacha spins OR close ANY open menu cleanly!
        if (e.code === 'Escape' && !e.repeat) {
          if (chestCutscene.active) {
            e.preventDefault();
            const skipBtn = document.getElementById('btn-skip-cutscene');
            if (skipBtn && !skipBtn.classList.contains('hidden')) {
              finishChestCutsceneReveal();
            } else {
              closeChestCutsceneOverlay();
            }
            return;
          }
          if (isAnyGachaSpinning() && typeof skipActiveCoinGachaSpins === 'function') {
            e.preventDefault();
            skipActiveCoinGachaSpins();
            return;
          }
          if (quickResOpen) { e.preventDefault(); closeQuickGachaResultsModal(); return; }
          const gIdxEl = document.getElementById('gear-index-modal');
          if (gIdxEl && !gIdxEl.classList.contains('hidden')) { e.preventDefault(); closeGearIndexModal(); return; }
          const cgHelpEl = document.getElementById('coin-gacha-help-modal');
          if (cgHelpEl && !cgHelpEl.classList.contains('hidden')) { e.preventDefault(); closeCoinGachaHelpModal(); return; }
          const ggHelpEl = document.getElementById('gem-gacha-help-modal');
          if (ggHelpEl && !ggHelpEl.classList.contains('hidden')) { e.preventDefault(); closeGemGachaHelpModal(); return; }
          if (gachaOpen) { e.preventDefault(); closeGachaModal(); return; }
          if (gemOpen) { e.preventDefault(); closeGemGachaModal(); return; }
          if (gearOpen) { e.preventDefault(); closeGearModal(); return; }
          if (craftOpen) { e.preventDefault(); closeCraftModal(); return; }
          if (codexOpen) { e.preventDefault(); closeCodexModal(); return; }
          if (window.MimicTraderSystem && typeof window.MimicTraderSystem.isShopOpen === 'function' && window.MimicTraderSystem.isShopOpen()) {
            e.preventDefault();
            window.MimicTraderSystem.closeShop();
            return;
          }
          if (gameState.modalOpen) {
            e.preventDefault();
            gameState.modalOpen = false;
            syncCursorVisibility();
            return;
          }
        }

        // Toggle other major menus cleanly
        if (e.code === 'KeyB' && !e.repeat && gearOpen) { closeGearModal(); return; }
        if (e.code === 'KeyC' && !e.repeat && craftOpen) { closeCraftModal(); return; }
        if (e.code === 'KeyP' && !e.repeat && codexOpen) { closeCodexModal(); return; }
        if (e.code === 'KeyT' && !e.repeat && window.MimicTraderSystem && typeof window.MimicTraderSystem.isShopOpen === 'function' && window.MimicTraderSystem.isShopOpen()) {
          e.preventDefault();
          window.MimicTraderSystem.closeShop();
          return;
        }
        if (e.code === 'KeyH' && !e.repeat && gemOpen && !chestCutscene.active) { closeGemGachaModal(); return; }

        if (gameState.modalOpen) return;
        if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
          e.preventDefault();
          setShiftLock(!cameraState.shiftLock, true);
          return;
        }
        if (e.code === 'Space') {
          e.preventDefault();
          triggerHopDash();
        } else if (e.code === 'KeyF' || e.code === 'KeyJ') {
          performPlayerAttack();
        } else if (e.code === 'KeyQ' && !e.repeat) {
          castDragonCataclysmBreath();
        } else if (e.code === 'KeyE' && !e.repeat) {
          castDragonSovereignRoar();
        } else if (e.code === 'KeyR' && !e.repeat) {
          castDragonElementSkill();
        } else if (e.code === 'KeyZ' && !e.repeat) {
          if (typeof startDragonNatureRest === 'function') startDragonNatureRest();
        } else if (e.code === 'KeyH') {
          openGemGachaModal();
        } else if (e.code === 'KeyB') {
          openGearModal();
        } else if (e.code === 'KeyC') {
          openCraftModal();
        } else if (e.code === 'KeyP') {
          openCodexModal();
        } else if (e.code === 'KeyT' && !e.repeat) {
          if (window.MimicTraderSystem && typeof window.MimicTraderSystem.tryInteractWithTrader === 'function') {
            window.MimicTraderSystem.tryInteractWithTrader();
          }
        } else if (!e.repeat && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)) {
          if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && typeof window.CoopMultiplayer.triggerQuickPingEmote === 'function') {
            const map = { Digit1: 'help', Digit2: 'attack', Digit3: 'chest', Digit4: 'nice', Digit5: 'lol', Digit6: 'hype' };
            window.CoopMultiplayer.triggerQuickPingEmote(map[e.code]);
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        input.keys[e.code] = false;
        if (e.code === 'KeyZ' && typeof stopDragonNatureRest === 'function') {
          stopDragonNatureRest(true);
        }
        if (e.code === 'AltLeft' || e.code === 'AltRight') {
          if (gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory) {
            e.preventDefault();
          }
          input.altHeld = false;
          cameraState.hoverLastX = null;
          cameraState.hoverLastY = null;
          syncCursorVisibility();
        }
      });

      // Prevent browser context menu on right-click camera orbit
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Hidden-Cursor Mouse-Follow Camera (+ Pointer Lock on click for 360° look, Hold Alt to show cursor & click HUD, Right-Drag kept!)
      canvas.addEventListener('mousedown', (e) => {
        const activeGameplay = gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory;
        if (e.button === 2) {
          e.preventDefault();
          cameraState.dragging = true;
          cameraState.lastX = e.clientX;
          cameraState.lastY = e.clientY;
          cameraState.hoverLastX = e.clientX;
          cameraState.hoverLastY = e.clientY;
          cameraState.dragDist = 0;
          if (input.altHeld) canvas.style.cursor = 'grabbing';
        } else if (e.button === 0) {
          if (activeGameplay) {
            if (!input.altHeld && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
              try { canvas.requestPointerLock(); } catch (err) {}
            }
            input.attackHeld = true;
            performPlayerAttack();
          }
        }
      });

      canvas.addEventListener('mouseleave', () => {
        cameraState.hoverLastX = null;
        cameraState.hoverLastY = null;
      });

      document.addEventListener('pointerlockchange', () => {
        cameraState.hoverLastX = null;
        cameraState.hoverLastY = null;
        syncCursorVisibility();
      });

      window.addEventListener('mousemove', (e) => {
        // Recover cleanly if Alt was released while window focus shifted
        if (input.altHeld && !e.altKey) {
          input.altHeld = false;
          cameraState.hoverLastX = e.clientX;
          cameraState.hoverLastY = e.clientY;
          syncCursorVisibility();
        }

        const activeGameplay = gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory;

        // Pointer-Locked Mode (Shift Lock / Click-Lock): Seamless infinite 360° camera look — NEVER hits screen edge!
        if (document.pointerLockElement === canvas) {
          if (!activeGameplay || input.altHeld) return;
          const dx = e.movementX || 0;
          const dy = e.movementY || 0;
          if (Math.hypot(dx, dy) > 220) return;
          const sensX = cameraState.shiftLock ? 0.0052 : 0.0055;
          const sensY = cameraState.shiftLock ? 0.0036 : 0.0038;
          cameraState.yaw -= dx * sensX;
          cameraState.pitch = THREE.MathUtils.clamp(cameraState.pitch + dy * sensY, 0.14, 0.92);
          return;
        }

        if (cameraState.dragging) {
          // Comfort Mode A: Right-Click Drag Orbit (works anywhere across window)
          const dx = e.clientX - cameraState.lastX;
          const dy = e.clientY - cameraState.lastY;
          cameraState.lastX = e.clientX;
          cameraState.lastY = e.clientY;
          cameraState.hoverLastX = e.clientX;
          cameraState.hoverLastY = e.clientY;
          cameraState.dragDist += Math.hypot(dx, dy);
          cameraState.yaw -= dx * 0.0065;
          cameraState.pitch = THREE.MathUtils.clamp(cameraState.pitch + dy * 0.0045, 0.14, 0.92);
          return;
        }

        // While holding Alt (cursor visible to click HUD) or in menus, pause free mouse-follow camera
        if (!activeGameplay || input.altHeld) {
          cameraState.hoverLastX = null;
          cameraState.hoverLastY = null;
          return;
        }

        // Comfort Mode B: Free Mouse-Follow Camera (works immediately without clicking!)
        if (cameraState.hoverLastX === null || cameraState.hoverLastY === null) {
          cameraState.hoverLastX = e.clientX;
          cameraState.hoverLastY = e.clientY;
          return;
        }
        const dx = e.clientX - cameraState.hoverLastX;
        const dy = e.clientY - cameraState.hoverLastY;
        cameraState.hoverLastX = e.clientX;
        cameraState.hoverLastY = e.clientY;
        // Ignore sudden jumps (e.g. returning from another tab or modal)
        if (Math.hypot(dx, dy) > 140) return;
        cameraState.yaw -= dx * 0.0055;
        cameraState.pitch = THREE.MathUtils.clamp(cameraState.pitch + dy * 0.0038, 0.14, 0.92);
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 2 || cameraState.dragging) {
          cameraState.dragging = false;
          canvas.style.cursor = '';
        }
        if (e.button === 0) {
          input.attackHeld = false;
        }
      });

      // Touch Camera Drag on Canvas
      let camTouchId = null;
      let camLastX = 0;
      let camLastY = 0;
      canvas.addEventListener('touchstart', (e) => {
        for (const t of e.changedTouches) {
          if (camTouchId === null) {
            camTouchId = t.identifier;
            camLastX = t.clientX;
            camLastY = t.clientY;
          }
        }
      }, { passive: true });

      canvas.addEventListener('touchmove', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === camTouchId) {
            const dx = t.clientX - camLastX;
            const dy = t.clientY - camLastY;
            camLastX = t.clientX;
            camLastY = t.clientY;
            cameraState.yaw -= dx * 0.007;
            cameraState.pitch = THREE.MathUtils.clamp(cameraState.pitch + dy * 0.005, 0.14, 0.92);
          }
        }
      }, { passive: true });

      canvas.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === camTouchId) camTouchId = null;
        }
      });

      // Random Royal Username Generator (Dice 🎲) + Required Name Validation!
      const ROYAL_NAME_PREFIXES = [
        'King', 'Queen', 'Lord', 'Duke', 'Baron', 'Prince', 'Sir', 'Rex',
        'Emperor', 'Monarch', 'Count', 'Crown', 'Royal', 'Aegis', 'Draco', 'Naga'
      ];
      const ROYAL_NAME_SUFFIXES = [
        'Aurelius', 'Solaris', 'Naga', 'Cacing', 'Ember', 'Volt', 'Tempest', 'Eclipse',
        'Midas', 'Gale', 'Kaiju', 'Titan', 'Nova', 'Crimson', 'Frost', 'Shadow',
        'Blade', 'Fury', 'Jade', 'Zenith', 'Draco', 'Seraph', 'Lucky', 'Prime'
      ];

      const generateRandomRoyalName = (avoidName = '') => {
        const avoid = String(avoidName || '').trim().toLowerCase();
        for (let tries = 0; tries < 20; tries++) {
          const p = ROYAL_NAME_PREFIXES[Math.floor(Math.random() * ROYAL_NAME_PREFIXES.length)];
          const s = ROYAL_NAME_SUFFIXES[Math.floor(Math.random() * ROYAL_NAME_SUFFIXES.length)];
          if (p.toLowerCase() === s.toLowerCase()) continue;
          const cand = (p + s).slice(0, 16);
          if (cand.toLowerCase() !== avoid) return cand;
        }
        return 'KingAurelius';
      };

      const usernameInputEl = document.getElementById('username-input');
      const usernameShellEl = document.getElementById('username-input-shell') || usernameInputEl;
      const usernameErrEl = document.getElementById('username-error-msg');
      const randomNameBtn = document.getElementById('btn-random-username');
      const diceSpanEl = document.getElementById('dice-icon-span');

      const clearUsernameError = () => {
        if (usernameErrEl) usernameErrEl.classList.add('hidden');
        if (usernameShellEl) {
          usernameShellEl.classList.remove('border-rose-500', 'ring-2', 'ring-rose-400/70', 'animate-input-shake');
          usernameShellEl.classList.add('border-amber-300/45');
        }
      };

      const showUsernameRequiredError = () => {
        sound.unlock();
        sound.playFail();
        if (usernameErrEl) usernameErrEl.classList.remove('hidden');
        if (usernameShellEl) {
          usernameShellEl.classList.remove('border-amber-300/45', 'animate-input-shake');
          void usernameShellEl.offsetWidth;
          usernameShellEl.classList.add('border-rose-500', 'ring-2', 'ring-rose-400/70', 'animate-input-shake');
        }
        if (usernameInputEl) usernameInputEl.focus();
      };

      if (usernameInputEl) {
        usernameInputEl.addEventListener('input', () => {
          if (usernameInputEl.value.trim().length > 0) clearUsernameError();
        });
        usernameInputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('btn-start-game').click();
          }
        });
      }

      if (randomNameBtn && usernameInputEl) {
        randomNameBtn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          const rolled = generateRandomRoyalName(usernameInputEl.value);
          usernameInputEl.value = rolled;
          gameState.username = rolled;
          clearUsernameError();
          if (diceSpanEl) {
            diceSpanEl.classList.remove('animate-dice-roll');
            void diceSpanEl.offsetWidth;
            diceSpanEl.classList.add('animate-dice-roll');
          }
        });
      }

      const launchSoloRunNow = (rawName) => {
        clearUsernameError();
        if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop) {
          window.CoopMultiplayer.leaveRoom(true);
        }
        if (typeof applyArenaScaleConfig === 'function') applyArenaScaleConfig(1);
        gameState.username = rawName;
        document.getElementById('hud-username').textContent = gameState.username;
        sound.unlock();
        const startModal = document.getElementById('start-modal');
        if (startModal) startModal.classList.add('hidden');
        const extModal = document.getElementById('extreme-confirm-modal');
        if (extModal) extModal.classList.add('hidden');
        const skipIntroChk = document.getElementById('chk-skip-intro-story');
        if (skipIntroChk && skipIntroChk.checked) {
          openClassSelectionModal();
        } else {
          playStoryTransitionAndOpen('intro', () => {
            openClassSelectionModal();
          });
        }
      };

      // Main Menu Extreme Mode Toggle Button
      const toggleExtremeBtn = document.getElementById('btn-toggle-extreme');
      if (toggleExtremeBtn) {
        toggleExtremeBtn.addEventListener('click', () => {
          sound.unlock();
          gameState.extremeMode = !gameState.extremeMode;
          if (gameState.extremeMode) {
            if (typeof sound.playBossPhaseShift === 'function') sound.playBossPhaseShift();
          } else if (typeof sound.playUiClick === 'function') {
            sound.playUiClick();
          }
          syncExtremeModeUI();
        });
      }

      // Extreme Mode Briefing & Confirmation Modal Buttons
      const extModalEl = document.getElementById('extreme-confirm-modal');
      const closeExtremeConfirm = () => {
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        if (extModalEl) extModalEl.classList.add('hidden');
      };
      const extCancelBtn = document.getElementById('btn-extreme-cancel');
      const extCloseX = document.getElementById('btn-close-extreme-modal');
      const extProceedBtn = document.getElementById('btn-extreme-proceed');
      if (extCancelBtn) extCancelBtn.addEventListener('click', closeExtremeConfirm);
      if (extCloseX) extCloseX.addEventListener('click', closeExtremeConfirm);
      if (extModalEl) {
        extModalEl.addEventListener('click', (e) => {
          if (e.target && e.target.id === 'extreme-confirm-modal') closeExtremeConfirm();
        });
      }
      if (extProceedBtn) {
        extProceedBtn.addEventListener('click', () => {
          const rawName = usernameInputEl ? usernameInputEl.value.trim() : '';
          if (!rawName) {
            closeExtremeConfirm();
            showUsernameRequiredError();
            return;
          }
          if (typeof sound.playBossRoar === 'function') sound.playBossRoar();
          launchSoloRunNow(rawName);
        });
      }

      // Main Menu -> "Click to Be a Worm" (If Extreme Mode is ON, opens Extreme Briefing Pop-up first!)
      document.getElementById('btn-start-game').addEventListener('click', () => {
        const rawName = usernameInputEl ? usernameInputEl.value.trim() : '';
        if (!rawName) {
          showUsernameRequiredError();
          return;
        }
        clearUsernameError();
        sound.unlock();
        if (gameState.extremeMode && extModalEl) {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          extModalEl.classList.remove('hidden');
          return;
        }
        launchSoloRunNow(rawName);
      });

      // Main Menu -> "Co-op Multiplayer (2-4 Players)" (Requires Username!)
      const openCoopBtn = document.getElementById('btn-open-coop-menu');
      if (openCoopBtn) {
        openCoopBtn.addEventListener('click', () => {
          const rawName = usernameInputEl ? usernameInputEl.value.trim() : '';
          if (!rawName) {
            showUsernameRequiredError();
            return;
          }
          clearUsernameError();
          gameState.username = rawName;
          document.getElementById('hud-username').textContent = gameState.username;
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          if (window.CoopMultiplayer && typeof window.CoopMultiplayer.openLobbyModal === 'function') {
            window.CoopMultiplayer.openLobbyModal();
          }
        });
      }

      // Shift Lock HUD Toggle Pill
      const shiftLockBtn = document.getElementById('btn-shift-lock-pill');
      if (shiftLockBtn) {
        shiftLockBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          setShiftLock(!cameraState.shiftLock, true);
        });
      }

      // Main Menu Royal Account & Sync Controls
      RoyalAccountService.init();
      const menuAccBtn = document.getElementById('btn-menu-account');
      if (menuAccBtn) {
        menuAccBtn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          RoyalAccountService.openModal();
        });
      }
      const closeAccBtn = document.getElementById('btn-close-account-modal');
      if (closeAccBtn) closeAccBtn.addEventListener('click', () => RoyalAccountService.closeModal());
      const accModalOuter = document.getElementById('account-modal');
      if (accModalOuter) {
        accModalOuter.addEventListener('click', (e) => {
          if (e.target && e.target.id === 'account-modal') RoyalAccountService.closeModal();
        });
      }
      document.querySelectorAll('[data-acc-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          RoyalAccountService.setTab(btn.dataset.accTab || 'profile');
        });
      });
      const accLoginBtn = document.getElementById('btn-acc-login');
      const accRegBtn = document.getElementById('btn-acc-register');
      const accLogoutBtn = document.getElementById('btn-acc-logout');
      if (accLoginBtn) accLoginBtn.addEventListener('click', () => RoyalAccountService.signIn(document.getElementById('acc-input-username').value, document.getElementById('acc-input-pin').value));
      if (accRegBtn) accRegBtn.addEventListener('click', () => RoyalAccountService.createAccount(document.getElementById('acc-input-username').value, document.getElementById('acc-input-pin').value));
      if (accLogoutBtn) accLogoutBtn.addEventListener('click', () => RoyalAccountService.signOut());
      const accClaimGuestBtn = document.getElementById('btn-acc-claim-guest');
      if (accClaimGuestBtn) accClaimGuestBtn.addEventListener('click', () => RoyalAccountService.claimGuestGemsIntoActiveAccount());
      const accBeamLb = document.getElementById('btn-acc-beam-lb');
      const accBeamFull = document.getElementById('btn-acc-beam-full');
      const accRecvBtn = document.getElementById('btn-acc-receive-sync');
      if (accBeamLb) accBeamLb.addEventListener('click', () => RoyalAccountService.startLiveBeamHost('lb'));
      if (accBeamFull) accBeamFull.addEventListener('click', () => RoyalAccountService.startLiveBeamHost('full'));
      if (accRecvBtn) accRecvBtn.addEventListener('click', () => RoyalAccountService.receiveLiveBeam(document.getElementById('acc-receive-code-input').value));
      const accExpBtn = document.getElementById('btn-acc-export-code');
      const accImpBtn = document.getElementById('btn-acc-import-code');
      if (accExpBtn) accExpBtn.addEventListener('click', () => RoyalAccountService.exportPortableCode());
      if (accImpBtn) accImpBtn.addEventListener('click', () => RoyalAccountService.importPortableCode(document.getElementById('acc-portable-input').value));
      const accSaveFb = document.getElementById('btn-acc-save-firebase');
      const accClearFb = document.getElementById('btn-acc-clear-firebase');
      const accForceSync = document.getElementById('btn-acc-force-sync');
      if (accForceSync) {
        accForceSync.addEventListener('click', () => RoyalAccountService.forceSyncAllNow());
      }
      if (accSaveFb) {
        accSaveFb.addEventListener('click', async () => {
          try {
            const raw = (document.getElementById('acc-firebase-json').value || '').trim();
            const parsed = parseFirebaseConfigFlexible(raw);
            if (!parsed || !parsed.apiKey || !parsed.projectId) throw new Error('missing keys');
            localStorage.setItem(FIREBASE_CFG_KEY, JSON.stringify(parsed));
            document.getElementById('acc-firebase-json').value = JSON.stringify(parsed, null, 2);
            RoyalAccountService.setStatus('⏳ Connecting to Cloud Firebase Database...', 'info');
            if (window.CloudLeaderboard && typeof window.CloudLeaderboard._cloudSetupHook === 'function') {
              await window.CloudLeaderboard._cloudSetupHook(window.CloudLeaderboard);
            }
            if (window.CloudLeaderboard && window.CloudLeaderboard.mode === 'cloud') {
              await RoyalAccountService.onCloudConnected();
              await RoyalAccountService.forceSyncAllNow();
            } else {
              RoyalAccountService.updateMenuPill();
              RoyalAccountService.renderModal();
              const errTxt = (window.CloudLeaderboard && window.CloudLeaderboard._cloudLastError)
                ? window.CloudLeaderboard._cloudLastError
                : 'Check Firestore Rules (allow read, write: if true;)';
              RoyalAccountService.setStatus(`⚠️ Cloud connection failed: ${errTxt}`, 'error');
            }
          } catch (e) {
            RoyalAccountService.setStatus('❌ Invalid Firebase Config! Paste JSON or Firebase Console firebaseConfig containing apiKey & projectId.', 'error');
          }
        });
      }
      if (accClearFb) {
        accClearFb.addEventListener('click', async () => {
          try { localStorage.removeItem(FIREBASE_CFG_KEY); } catch (e) {}
          const ta = document.getElementById('acc-firebase-json');
          if (ta) ta.value = '';
          RoyalAccountService._cloudVaultSyncedOnce = false;
          if (window.CloudLeaderboard && typeof window.CloudLeaderboard.disconnectCloud === 'function') {
            await window.CloudLeaderboard.disconnectCloud();
          }
          RoyalAccountService.updateMenuPill();
          RoyalAccountService.renderModal();
          RoyalAccountService.setStatus('🗑️ Cloud DB disconnected immediately. Returned to Local + Live Peer Sync mode.', 'info');
        });
      }

      // Main Menu Secondary Controls (Leaderboard, Help, Mute, Preview/Story Tabs & Watch Story)
      const menuLbBtn = document.getElementById('btn-menu-leaderboard');
      if (menuLbBtn) {
        menuLbBtn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          if (window.CloudLeaderboard) {
            renderLeaderboard(window.CloudLeaderboard.getSorted(), window.CloudLeaderboard.mode);
          }
          document.getElementById('leaderboard-modal').classList.remove('hidden');
        });
      }
      const menuHelpBtn = document.getElementById('btn-menu-help');
      if (menuHelpBtn) {
        menuHelpBtn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          if (typeof setHelpModalTab === 'function') setHelpModalTab('all');
          document.getElementById('help-modal').classList.remove('hidden');
        });
      }
      const menuMuteBtn = document.getElementById('btn-menu-mute');
      if (menuMuteBtn) {
        menuMuteBtn.addEventListener('click', () => {
          sound.unlock();
          sound.toggleMute();
          menuMuteBtn.blur();
        });
      }
      const menuCreditsBtn = document.getElementById('btn-menu-credits');
      if (menuCreditsBtn) {
        menuCreditsBtn.addEventListener('click', () => {
          const rawName = document.getElementById('username-input').value.trim();
          gameState.username = rawName || 'WormHero';
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          document.getElementById('start-modal').classList.add('hidden');
          openCreditsScene('menu', () => {
            document.getElementById('start-modal').classList.remove('hidden');
          });
        });
      }
      const tabPrevBtn = document.getElementById('btn-menu-tab-preview');
      const tabStoryBtn = document.getElementById('btn-menu-tab-story');
      if (tabPrevBtn) tabPrevBtn.addEventListener('click', () => { if (typeof sound.playUiClick === 'function') sound.playUiClick(); setMainMenuRightTab('preview'); });
      if (tabStoryBtn) tabStoryBtn.addEventListener('click', () => { if (typeof sound.playUiClick === 'function') sound.playUiClick(); setMainMenuRightTab('story'); });
      const watchStoryBtn = document.getElementById('btn-menu-watch-story');
      if (watchStoryBtn) {
        watchStoryBtn.addEventListener('click', () => {
          const rawName = document.getElementById('username-input').value.trim();
          gameState.username = rawName || 'WormHero';
          sound.unlock();
          document.getElementById('start-modal').classList.add('hidden');
          playStoryTransitionAndOpen('intro', () => {
            document.getElementById('start-modal').classList.remove('hidden');
          });
        });
      }

      // Story Slideshow Theatre Controls
      const stNext = document.getElementById('btn-story-next');
      const stPrev = document.getElementById('btn-story-prev');
      const stSkip = document.getElementById('btn-story-skip');
      const stAuto = document.getElementById('btn-story-auto');
      const stMute = document.getElementById('btn-story-mute');
      const stCanvas = document.getElementById('story-canvas');
      if (stNext) stNext.addEventListener('click', advanceStorySlide);
      if (stPrev) stPrev.addEventListener('click', prevStorySlide);
      if (stSkip) stSkip.addEventListener('click', () => closeStorySlideshow(false));
      if (stCanvas) stCanvas.addEventListener('click', advanceStorySlide);
      if (stMute) stMute.addEventListener('click', () => { sound.unlock(); sound.toggleMute(); });
      if (stAuto) {
        stAuto.addEventListener('click', () => {
          storyPlayer.autoPlay = !storyPlayer.autoPlay;
          stAuto.textContent = storyPlayer.autoPlay ? '⏸ Auto: ON' : '▶ Auto: OFF';
          stAuto.className = storyPlayer.autoPlay
            ? 'px-4 py-2 rounded-full bg-amber-400 text-slate-950 border border-yellow-200 font-display font-bold text-xs sm:text-sm shadow transition'
            : 'px-4 py-2 rounded-full bg-slate-950/55 hover:bg-slate-900/80 border border-white/20 backdrop-blur-md font-display font-bold text-xs sm:text-sm text-sky-100 transition';
          scheduleStoryAutoAdvance();
        });
      }

      // End Credits Scene Controls
      const crNext = document.getElementById('btn-credits-next');
      const crSkip = document.getElementById('btn-credits-skip');
      const crMute = document.getElementById('btn-credits-mute');
      const crSpeed = document.getElementById('btn-credits-speed');
      const crCanvas = document.getElementById('credits-canvas');
      if (crNext) crNext.addEventListener('click', advanceCreditsBeat);
      if (crSkip) crSkip.addEventListener('click', () => { if (typeof sound.playUiClick === 'function') sound.playUiClick(); closeCreditsScene(false); });
      if (crCanvas) crCanvas.addEventListener('click', advanceCreditsBeat);
      if (crMute) crMute.addEventListener('click', () => { sound.unlock(); sound.toggleMute(); });
      if (crSpeed) {
        crSpeed.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          creditsPlayer.speedMult = creditsPlayer.speedMult === 1 ? 2 : 1;
          crSpeed.textContent = creditsPlayer.speedMult === 2 ? '⏩ 2×' : '⏩ 1×';
        });
      }

      // Class Selection, Sovereign Pantheon & Codex Controls
      const classDescToggleBtn = document.getElementById('btn-toggle-class-desc');
      if (classDescToggleBtn && typeof toggleClassDescriptionMode === 'function') {
        classDescToggleBtn.addEventListener('click', toggleClassDescriptionMode);
      }
      document.getElementById('btn-confirm-class').addEventListener('click', openPantheonSelectionModal);
      document.getElementById('btn-pantheon-back-class').addEventListener('click', openClassSelectionModal);
      document.getElementById('btn-hud-build-codex').addEventListener('click', openCodexModal);
      document.getElementById('btn-close-codex').addEventListener('click', closeCodexModal);
      document.getElementById('btn-codex-tab-classes').addEventListener('click', () => {
        runBuildState.codexTab = 'classes';
        renderCodexModal();
      });
      document.getElementById('btn-codex-tab-pantheon').addEventListener('click', () => {
        runBuildState.codexTab = 'pantheon';
        renderCodexModal();
      });

      // HUD & Modal Buttons
      document.getElementById('btn-hop').addEventListener('click', triggerHopDash);
      document.getElementById('btn-dragon-breath').addEventListener('click', castDragonCataclysmBreath);
      document.getElementById('btn-dragon-roar').addEventListener('click', castDragonSovereignRoar);
      document.getElementById('btn-dragon-element-skill').addEventListener('click', castDragonElementSkill);
      const restBtnEl = document.getElementById('btn-dragon-rest');
      if (restBtnEl) {
        const startHoldRest = (e) => {
          if (e.type === 'touchstart') e.preventDefault();
          input.restHeld = true;
          if (typeof startDragonNatureRest === 'function') startDragonNatureRest();
        };
        const stopHoldRest = () => {
          if (!input.restHeld) return;
          input.restHeld = false;
          if (typeof stopDragonNatureRest === 'function') stopDragonNatureRest(true);
        };
        restBtnEl.addEventListener('mousedown', startHoldRest);
        restBtnEl.addEventListener('mouseup', stopHoldRest);
        restBtnEl.addEventListener('mouseleave', stopHoldRest);
        restBtnEl.addEventListener('touchstart', startHoldRest, { passive: false });
        restBtnEl.addEventListener('touchend', stopHoldRest);
        restBtnEl.addEventListener('touchcancel', stopHoldRest);
      }

      // Hold-to-fire support on Attack / Fire Breath button (mouse & touch)
      const atkBtn = document.getElementById('btn-attack');
      const startHoldAttack = (e) => {
        if (e.type === 'touchstart') e.preventDefault();
        input.attackHeld = true;
        performPlayerAttack();
      };
      const stopHoldAttack = () => {
        input.attackHeld = false;
      };
      atkBtn.addEventListener('mousedown', startHoldAttack);
      atkBtn.addEventListener('mouseup', stopHoldAttack);
      atkBtn.addEventListener('mouseleave', stopHoldAttack);
      atkBtn.addEventListener('touchstart', startHoldAttack, { passive: false });
      atkBtn.addEventListener('touchend', stopHoldAttack);
      atkBtn.addEventListener('touchcancel', stopHoldAttack);
      window.addEventListener('blur', () => {
        stopHoldAttack();
        input.restHeld = false;
        if (typeof stopDragonNatureRest === 'function') stopDragonNatureRest(true);
        input.altHeld = false;
        input.keys = {};
        cameraState.dragging = false;
        cameraState.hoverLastX = null;
        cameraState.hoverLastY = null;
        syncCursorVisibility();
      });

      document.getElementById('btn-open-gacha').addEventListener('click', openGachaModal);
      document.getElementById('btn-close-gacha').addEventListener('click', closeGachaModal);
      document.getElementById('btn-spin-classic').addEventListener('click', () => spinSlotMachine('classic'));
      document.getElementById('btn-spin-mega').addEventListener('click', () => spinSlotMachine('mega'));
      document.getElementById('btn-spin-roulette').addEventListener('click', spinRouletteMachine);
      document.getElementById('btn-quick-gacha').addEventListener('click', startQuickGachaAll);
      document.getElementById('btn-close-quick-results').addEventListener('click', closeQuickGachaResultsModal);
      document.getElementById('btn-quick-results-gem-gacha').addEventListener('click', () => {
        closeQuickGachaResultsModal();
        openGemGachaModal();
      });
      document.getElementById('btn-switch-to-gem-gacha').addEventListener('click', openGemGachaModal);

      // Premium Gem Gacha & Chest Cutscene Controls
      document.getElementById('btn-open-gem-gacha').addEventListener('click', openGemGachaModal);
      document.getElementById('btn-close-gem-gacha').addEventListener('click', closeGemGachaModal);
      document.getElementById('btn-switch-to-coin-gacha').addEventListener('click', openGachaModal);
      document.getElementById('btn-gem-open-gear').addEventListener('click', openGearModal);
      document.getElementById('btn-gem-pull-1').addEventListener('click', () => performGemGachaPull(1));
      document.getElementById('btn-gem-pull-10').addEventListener('click', () => performGemGachaPull(10));

      document.getElementById('btn-skip-cutscene').addEventListener('click', finishChestCutsceneReveal);
      document.getElementById('btn-cutscene-done').addEventListener('click', closeChestCutsceneOverlay);
      document.getElementById('btn-cutscene-awaken-dragon').addEventListener('click', closeChestCutsceneOverlay);
      document.getElementById('btn-cutscene-auto-equip').addEventListener('click', () => {
        autoEquipBestGear();
        document.querySelectorAll('#cutscene-rewards-grid button').forEach((b) => {
          b.textContent = '✓ Updated';
        });
      });

      // Coin Gacha & Gem Gacha Help Modals
      document.getElementById('btn-coin-gacha-help').addEventListener('click', openCoinGachaHelpModal);
      document.getElementById('btn-close-coin-gacha-help').addEventListener('click', closeCoinGachaHelpModal);
      document.getElementById('btn-coin-gacha-help-ok').addEventListener('click', closeCoinGachaHelpModal);
      document.getElementById('btn-gem-gacha-help').addEventListener('click', openGemGachaHelpModal);
      document.getElementById('btn-close-gem-gacha-help').addEventListener('click', closeGemGachaHelpModal);
      document.getElementById('btn-gem-gacha-help-ok').addEventListener('click', closeGemGachaHelpModal);

      // Artifact Crafting Forge Controls
      document.getElementById('btn-open-craft').addEventListener('click', openCraftModal);
      document.getElementById('btn-close-craft').addEventListener('click', closeCraftModal);
      document.getElementById('btn-gear-open-craft').addEventListener('click', openCraftModal);
      document.getElementById('btn-gear-open-craft-inline').addEventListener('click', openCraftModal);
      document.getElementById('btn-craft-open-gear').addEventListener('click', openGearModal);
      document.getElementById('btn-craft-only-ready').addEventListener('click', () => {
        craftFilter.onlyReady = !craftFilter.onlyReady;
        renderCraftModal();
      });
      document.querySelectorAll('[data-craft-tier]').forEach((btn) => {
        btn.addEventListener('click', () => {
          craftFilter.tier = btn.dataset.craftTier;
          renderCraftModal();
        });
      });

      // Equipment, Gear & Gear Index Modal Controls
      document.getElementById('btn-open-gear').addEventListener('click', openGearModal);
      document.getElementById('btn-close-gear').addEventListener('click', closeGearModal);
      document.getElementById('btn-gear-open-index').addEventListener('click', openGearIndexModal);
      document.getElementById('btn-close-gear-index').addEventListener('click', closeGearIndexModal);
      document.querySelectorAll('[data-gear-tab]').forEach((btn) => {
        btn.addEventListener('click', () => setGearTab(btn.dataset.gearTab));
      });
      document.getElementById('btn-gear-auto-equip').addEventListener('click', autoEquipBestGear);
      document.getElementById('btn-gear-open-gem').addEventListener('click', openGemGachaModal);

      document.querySelectorAll('[data-index-rarity]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gearIndexFilter.rarity = btn.dataset.indexRarity;
          renderGearIndexModal();
        });
      });
      document.querySelectorAll('[data-index-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gearIndexFilter.slot = btn.dataset.indexSlot;
          renderGearIndexModal();
        });
      });
      document.querySelectorAll('[data-index-owned]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gearIndexFilter.owned = btn.dataset.indexOwned;
          renderGearIndexModal();
        });
      });
      const idxSetSel = document.getElementById('gear-index-set-filter');
      if (idxSetSel) {
        idxSetSel.addEventListener('change', () => {
          gearIndexFilter.set = idxSetSel.value || 'all';
          renderGearIndexModal();
        });
      }

      document.getElementById('btn-bailout').addEventListener('click', () => {
        if (typeof isExtremeMode === 'function' && isExtremeMode()) {
          sound.playFail();
          showToast('🚫 EXTREME MODE: Zero Safety Net — Emergency Bailout is DISABLED!', 'warn');
          return;
        }
        if (gameState.bailoutCooldown > 0 || gameState.coins > 0) return;
        gameState.bailoutCooldown = BAILOUT_COOLDOWN;
        modifyCoins(5);
        sound.playBigCoin();
        showToast('🙏 Emergency Bailout received! +5 🪙 (20s cooldown)', 'success');
      });

      const hudMuteBtn = document.getElementById('btn-mute');
      hudMuteBtn.addEventListener('click', () => {
        sound.unlock();
        sound.toggleMute();
        hudMuteBtn.blur();
      });

      const closeLeaderboardOverlay = () => {
        const lbModal = document.getElementById('leaderboard-modal');
        if (lbModal) lbModal.classList.add('hidden');
        if (!gameState.victory && !gameState.gameOver) {
          gameState.modalOpen = false;
        }
        syncCursorVisibility();
      };

      const openLeaderboardOverlay = () => {
        if (gameState.started && !gameState.victory && !gameState.gameOver && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
        if (isAnyGachaSpinning() || chestCutscene.active) return;
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        // Close any other non-endgame modals cleanly so they never stack or desync modalOpen
        ['gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal', 'craft-modal', 'codex-modal', 'help-modal', 'coin-gacha-help-modal', 'gem-gacha-help-modal'].forEach((mid) => {
          const el = document.getElementById(mid);
          if (el) el.classList.add('hidden');
        });
        input.attackHeld = false;
        if (window.CloudLeaderboard) {
          renderLeaderboard(window.CloudLeaderboard.getSorted(), window.CloudLeaderboard.mode);
        }
        if (!gameState.victory && !gameState.gameOver) gameState.modalOpen = true;
        document.getElementById('leaderboard-modal').classList.remove('hidden');
        syncCursorVisibility();
      };
      document.getElementById('btn-open-leaderboard').addEventListener('click', openLeaderboardOverlay);
      document.getElementById('btn-close-leaderboard').addEventListener('click', closeLeaderboardOverlay);
      document.getElementById('leaderboard-modal').addEventListener('click', (e) => {
        if (e.target && e.target.id === 'leaderboard-modal') closeLeaderboardOverlay();
      });
      document.querySelectorAll('[data-lb-range]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          lbFilterState.range = btn.dataset.lbRange || 'all';
          renderLeaderboard(LeaderboardService.getSorted(), LeaderboardService.mode);
        });
      });
      const lbSearchEl = document.getElementById('lb-search-input');
      if (lbSearchEl) {
        lbSearchEl.addEventListener('input', () => {
          lbFilterState.search = lbSearchEl.value || '';
          renderLeaderboard(LeaderboardService.getSorted(), LeaderboardService.mode);
        });
      }
      const lbJumpMeBtn = document.getElementById('btn-lb-jump-me');
      if (lbJumpMeBtn) {
        lbJumpMeBtn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          lbFilterState.range = 'all';
          lbFilterState.search = '';
          if (lbSearchEl) lbSearchEl.value = '';
          const targetId = lbJumpMeBtn.dataset.targetId;
          if (targetId) lbExpandedEntryId = targetId;
          renderLeaderboard(LeaderboardService.getSorted(), LeaderboardService.mode);
          if (targetId) {
            const row = Array.from(document.querySelectorAll('#lb-rows tr')).find((r) => r.dataset.lbEntryId === targetId);
            if (row && typeof row.scrollIntoView === 'function') {
              row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        });
      }

      const closeHelpModalSafe = () => {
        const hm = document.getElementById('help-modal');
        if (hm) hm.classList.add('hidden');
        if (gameState.started && !gameState.victory && !gameState.gameOver) gameState.modalOpen = false;
        syncCursorVisibility();
      };
      const setHelpModalTab = (tabKey = 'all') => {
        document.querySelectorAll('[data-help-tab]').forEach((btn) => {
          const active = btn.dataset.helpTab === tabKey;
          btn.className = active
            ? 'help-tab-btn px-3 py-1.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 border-2 border-yellow-100 shadow'
            : 'help-tab-btn px-3 py-1.5 rounded-full text-xs font-black bg-white/10 text-sky-100 border border-white/20 hover:bg-white/20';
        });
        document.querySelectorAll('[data-help-section]').forEach((sec) => {
          const show = tabKey === 'all' || sec.dataset.helpSection === tabKey;
          sec.classList.toggle('hidden', !show);
        });
        const bodyEl = document.getElementById('help-scroll-body');
        if (bodyEl) bodyEl.scrollTop = 0;
      };
      document.querySelectorAll('[data-help-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          setHelpModalTab(btn.dataset.helpTab || 'all');
        });
      });
      const jumpBabyBtn = document.getElementById('btn-help-jump-baby');
      if (jumpBabyBtn) {
        jumpBabyBtn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          const babyZone = document.getElementById('help-baby-zone');
          if (babyZone && typeof babyZone.scrollIntoView === 'function') {
            babyZone.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }
      const babyTipTextEl = document.getElementById('help-baby-tip-text');
      const babyCards = document.querySelectorAll('.baby-step-card');
      babyCards.forEach((card) => {
        const activateCard = (playSfx) => {
          babyCards.forEach((c) => c.classList.remove('baby-card-active'));
          card.classList.add('baby-card-active');
          if (babyTipTextEl && card.dataset.babyTip) {
            babyTipTextEl.textContent = card.dataset.babyTip;
          }
          if (playSfx && typeof sound.playUiClick === 'function') sound.playUiClick();
        };
        card.addEventListener('mouseenter', () => activateCard(false));
        card.addEventListener('click', () => activateCard(true));
      });
      document.getElementById('btn-open-help').addEventListener('click', () => {
        if (gameState.started && !gameState.victory && !gameState.gameOver && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
        if (isAnyGachaSpinning() || chestCutscene.active) return;
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        ['gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal', 'craft-modal', 'codex-modal', 'leaderboard-modal', 'coin-gacha-help-modal', 'gem-gacha-help-modal'].forEach((mid) => {
          const el = document.getElementById(mid);
          if (el) el.classList.add('hidden');
        });
        input.attackHeld = false;
        setHelpModalTab('all');
        if (gameState.started && !gameState.victory && !gameState.gameOver) gameState.modalOpen = true;
        document.getElementById('help-modal').classList.remove('hidden');
        syncCursorVisibility();
      });
      document.getElementById('btn-close-help').addEventListener('click', closeHelpModalSafe);
      const helpGotItBtn = document.getElementById('btn-help-got-it');
      if (helpGotItBtn) helpGotItBtn.addEventListener('click', () => {
        if (typeof sound.playUiClick === 'function') sound.playUiClick();
        closeHelpModalSafe();
      });
      document.getElementById('help-modal').addEventListener('click', (e) => {
        if (e.target && e.target.id === 'help-modal') closeHelpModalSafe();
      });

      document.getElementById('btn-victory-lb').addEventListener('click', openLeaderboardOverlay);
      const vVaultBtn = document.getElementById('btn-victory-open-vault');
      if (vVaultBtn) vVaultBtn.addEventListener('click', openTrophyVaultModal);
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        sound.unlock();
        if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop && typeof window.CoopMultiplayer.returnToLobbyForRematch === 'function') {
          window.CoopMultiplayer.returnToLobbyForRematch();
          return;
        }
        openClassSelectionModal();
      });

      // Trophy Gem Vault & Victory Mystery Ceremony Controls
      const startVaultBtn = document.getElementById('btn-start-open-vault');
      if (startVaultBtn) {
        startVaultBtn.addEventListener('click', () => {
          sound.unlock();
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          openTrophyVaultModal();
        });
      }
      document.querySelectorAll('[data-vault-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          trophyVaultFilter = btn.dataset.vaultFilter || 'all';
          renderTrophyVaultModal();
        });
      });
      const closeVaultBtn = document.getElementById('btn-close-trophy-vault');
      if (closeVaultBtn) closeVaultBtn.addEventListener('click', closeTrophyVaultModal);
      const vaultModalEl = document.getElementById('trophy-vault-modal');
      if (vaultModalEl) {
        vaultModalEl.addEventListener('click', (e) => {
          if (e.target && e.target.id === 'trophy-vault-modal') closeTrophyVaultModal();
        });
      }
      const tapTrophyBtn = document.getElementById('btn-trophy-tap');
      if (tapTrophyBtn) tapTrophyBtn.addEventListener('click', triggerTrophyTapStart);
      const trophyCanvasEl = document.getElementById('trophy-reveal-canvas');
      if (trophyCanvasEl) {
        trophyCanvasEl.addEventListener('click', () => {
          if (trophyCeremony.stage === 'waiting_tap') triggerTrophyTapStart();
        });
      }
      const skipTrophyBtn = document.getElementById('btn-trophy-skip');
      if (skipTrophyBtn) skipTrophyBtn.addEventListener('click', finishTrophyRevealImmediate);
      document.getElementById('btn-gameover-replay').addEventListener('click', () => {
        sound.unlock();
        if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop && typeof window.CoopMultiplayer.returnToLobbyForRematch === 'function') {
          window.CoopMultiplayer.returnToLobbyForRematch();
          return;
        }
        openClassSelectionModal();
      });
      const vicMenuBtn = document.getElementById('btn-victory-menu');
      if (vicMenuBtn) {
        vicMenuBtn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          if (typeof returnToMainMenu === 'function') returnToMainMenu();
        });
      }
      const goMenuBtn = document.getElementById('btn-gameover-menu');
      if (goMenuBtn) {
        goMenuBtn.addEventListener('click', () => {
          if (typeof sound.playUiClick === 'function') sound.playUiClick();
          if (typeof returnToMainMenu === 'function') returnToMainMenu();
        });
      }

      // Bind Cloud Leaderboard
      if (window.CloudLeaderboard) {
        window.CloudLeaderboard.onChange((entries, mode) => {
          renderLeaderboard(entries, mode);
          refreshMainMenuStats();
          if (typeof RoyalAccountService !== 'undefined') {
            RoyalAccountService.updateMenuPill();
            if (mode === 'cloud' && !RoyalAccountService._cloudVaultSyncedOnce) {
              RoyalAccountService.onCloudConnected();
            }
          }
        });
        window.CloudLeaderboard.init();
      }

      // Render Persistent Trophy Gem Collection & Live Stats on the Main Menu!
      renderStartTrophyPreview();
      refreshMainMenuStats();
    }

    /* =========================================================================
       16. MAIN GAME LOOP
       ========================================================================= */
    let _lastNextStepKey = '';
    function updateNextStepGuidanceUI() {
      const pill = document.getElementById('hud-next-step-pill');
      const iconEl = document.getElementById('hud-next-step-icon');
      const textEl = document.getElementById('hud-next-step-text');
      if (!pill || !iconEl || !textEl || !gameState.started || gameState.victory || gameState.gameOver) return;

      const coop = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      const anyAllyDowned = Boolean(coop && coop.playerOrder.some((pid) => pid !== coop.myId && coop.players[pid] && coop.players[pid].downed));
      const readyCrafts = typeof countCraftableNewArtifacts === 'function' ? countCraftableNewArtifacts() : 0;
      const hasOrb = Boolean(typeof getActiveElementalOrb === 'function' && getActiveElementalOrb());

      let icon = '🎯';
      let text = 'Collect 5+ 🪙 Coins → Press [G] Coin Gacha to farm Blue Gems 💎!';
      let borderCls = 'border-cyan-300/75 bg-slate-950/80 text-sky-100';

      if (coop && coop.myDowned) {
        icon = '💀';
        text = 'YOU ARE DOWN! Wait for an ally to enter your green Revive Beacon!';
        borderCls = 'border-rose-400 bg-rose-950/92 text-rose-100';
      } else if (anyAllyDowned) {
        icon = '💚';
        text = 'ALLY DOWN! Follow the green +P marker on Radar & stand inside to Revive!';
        borderCls = 'border-emerald-400 bg-emerald-950/92 text-emerald-100';
      } else if (gameState.coins < 0) {
        icon = '🚨';
        const extDebt = typeof isExtremeMode === 'function' && isExtremeMode();
        text = extDebt
          ? 'EXTREME DEBT! Grab 🪙 NOW! NO BAILOUT — -25 🪙 or 15s = INSTANT LOSE!'
          : 'IN DEBT! Grab 🪙 fast or press [G] → Emergency Bailout! (-50 🪙 = Lose!)';
        borderCls = 'border-rose-400 bg-rose-950/92 text-rose-100';
      } else if (window.SecretBossSystem && window.SecretBossSystem.stage === 'altar') {
        icon = '🏛️';
        text = 'SHATTER THE 10,000 HP GILDED ALTAR at center meadow to awaken Sovereign Valdris!';
        borderCls = 'border-amber-300 bg-amber-950/92 text-amber-100';
      } else if (window.SecretBossSystem && window.SecretBossSystem.stage === 'fight' && window.SecretBossSystem.valdris && window.SecretBossSystem.valdris.active) {
        icon = '👑';
        text = window.SecretBossSystem.valdris.phase >= 3
          ? '1v1 VALDRIS P3! Interrupt Charges — ⚠️ DO NOT KILL ROYAL GUARDS (heals boss +5% HP)!'
          : '1v1 SOVEREIGN VALDRIS! Match [Q] / [E] / [R] interrupts to break his gilded charges!';
        borderCls = 'border-amber-400 bg-rose-950/92 text-amber-100';
      } else if (window.MimicTraderSystem && window.MimicTraderSystem.isPlayerNearTrader && window.MimicTraderSystem.isPlayerNearTrader()) {
        icon = '🧙‍♂️';
        text = 'WANDERING TRADER RIGHT HERE! Press [T] to browse 8 rare Coin & Gem items!';
        borderCls = 'border-teal-300 bg-teal-950/92 text-teal-100';
      } else if (gameState.isDragon) {
        if (typeof bossMechanics !== 'undefined' && bossMechanics.hexTotems && bossMechanics.hexTotems.length > 0) {
          icon = '🔮';
          text = 'SHATTER MAGENTA HEX TOTEMS (◆ on Radar) to break the 75% Boss Shield!';
          borderCls = 'border-pink-400 bg-fuchsia-950/92 text-pink-100';
        } else if (typeof boss !== 'undefined' && boss.active && boss.state === 'ult_charge') {
          icon = '☢️';
          text = 'INTERRUPT GODZILLA WITH [Q]/[E] OR FLY INTO THE 🟢 GOLDEN DOME!';
          borderCls = 'border-yellow-300 bg-red-950/92 text-yellow-100';
        } else if (typeof bossMechanics !== 'undefined' && bossMechanics.stormConduit) {
          icon = '⚡';
          text = 'FLY THROUGH ALL 3 GOLDEN STORM RUNES (🔵 on Radar) to blast Ghidorah!';
          borderCls = 'border-cyan-300 bg-indigo-950/92 text-cyan-100';
        } else {
          icon = '🐉';
          text = hasOrb
            ? 'Slay all 3 Final Bosses! Use [Q] Breath, [E] Roar & [R] Element • Grab 🪙 to heal!'
            : 'Slay all 3 Bosses! Use [Q] Breath & [E] Roar • Forge an Orb [C] for [R] skill!';
          borderCls = 'border-emerald-400/80 bg-emerald-950/88 text-emerald-100';
        }
      } else if (coop && coop.centerChest && coop.centerChest.active) {
        icon = '🧰';
        text = 'ROYAL VAULT AT MAP CENTER (🟨 on Radar)! Gather inside for 10s for big Gems!';
        borderCls = 'border-yellow-300 bg-amber-950/90 text-yellow-100';
      } else if (gameState.gems >= GEM_PULL_1_COST) {
        icon = '💎';
        text = `Press [H] Gem Gacha (${gameState.gems} 💎) to dig chests for Gear, Pets & Dragon!`;
        borderCls = 'border-sky-400 bg-indigo-950/90 text-sky-100';
      } else if (readyCrafts > 0) {
        icon = '🔨';
        text = `Press [C] Craft Forge! ${readyCrafts} new Elemental Orb / Artifact ready to craft!`;
        borderCls = 'border-orange-400 bg-orange-950/90 text-amber-100';
      } else if (gameState.coins >= 5) {
        icon = '🎰';
        text = `Press [G] Coin Gacha (or [X] inside) with ${gameState.coins} 🪙 to farm Blue Gems 💎!`;
        borderCls = 'border-amber-400 bg-amber-950/88 text-amber-100';
      }

      const key = `${icon}|${text}|${borderCls}`;
      if (key === _lastNextStepKey) return;
      _lastNextStepKey = key;
      iconEl.textContent = icon;
      textEl.textContent = text;
      pill.className = `pointer-events-none w-full rounded-2xl px-3 py-1.5 border-2 font-display font-bold text-[11px] sm:text-xs shadow-lg backdrop-blur-sm flex items-center gap-2 leading-snug ${borderCls}`;
    }

    let lastTime = 0;
    let radarAccum = 0;
    let timerUiAccum = 0;

    function stepCoopBackgroundTick() {
      const coop = window.CoopMultiplayer;
      if (!coop || !coop.isCoop || !coop.runLaunched || coop.matchEnded || !gameState.started || gameState.victory || gameState.gameOver) return;
      if (!document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.016, (now - lastTime) / 1000 || 0.05));
      lastTime = now;
      const timeSec = now / 1000;
      if (typeof perfFrameId !== 'undefined') perfFrameId++;
      gameState.elapsedMs = (gameState.elapsedMs || 0) + dt * 1000;

      try {
        updatePlayer(dt, timeSec);
        if (typeof coop.updateTeammates3D === 'function') coop.updateTeammates3D(dt, timeSec);
        updatePets(dt, timeSec);
        updateCoinsAndPowerups(dt, timeSec);
        updateEnemies(dt, timeSec);
        updateWorldEvents(dt);
        updateGroundHazards(dt);
        updateFireTrails(dt);
        updateEnemyFireTrails(dt);
        updateSkillVfx(dt);
        updateElementSkills(dt, timeSec);
        updateWitchBoss(dt, timeSec);
        updateGodzilla(dt, timeSec);
        updateGhidorahBoss(dt, timeSec);
        updateProjectilesAndFX(dt);
      } catch (err) {
        console.error('[Co-op Background Tick Error]', err);
      }
    }

    setInterval(stepCoopBackgroundTick, 50);

    function gameLoop(now) {
      requestAnimationFrame(gameLoop);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      if (typeof perfFrameId !== 'undefined') perfFrameId++;
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;
      const timeSec = now / 1000;

      // Zero-bug automatic pointer-lock & cursor guard whenever modal/endgame state transitions!
      const coopEndFlag = Boolean(window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
      const coopDownedFlag = Boolean(window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned);
      const wantHideCursor = Boolean(gameState.started && !gameState.modalOpen && !gameState.gameOver && !gameState.victory && !gameState.storyActive && !gameState.creditsActive && !coopEndFlag && !coopDownedFlag && !input.altHeld);
      if (wantHideCursor !== _lastCursorShouldHide) {
        syncCursorVisibility();
      }

      const coopLiveTick = Boolean(window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !coopEndFlag);
      if (gameState.started && !gameState.victory && !gameState.gameOver && !coopEndFlag) {
        if (coopLiveTick || !gameState.modalOpen) {
          gameState.elapsedMs = (gameState.elapsedMs || 0) + dt * 1000;
        }
        timerUiAccum += dt;
        if (timerUiAccum >= 0.05) {
          timerUiAccum = 0;
          const timerEl = document.getElementById('hud-timer');
          if (timerEl) timerEl.textContent = formatTime(gameState.elapsedMs);
        }
        // Release any queued Coin Gacha Cursed Summons via 2.5s safe portals once the player exits menus!
        if (!gameState.modalOpen && !coopDownedFlag && typeof releasePendingGachaSummons === 'function') {
          releasePendingGachaSummons();
        }
      }

      // Safety cleanup: ensure no boss arena mechanics linger when NO Final Bosses are active (supports Co-op Worm + Dragon mixed squads!)
      if (!gameState.isDragon && !isAnyFinalBossActive() && typeof bossMechanics !== 'undefined' && typeof clearBossMechanics === 'function') {
        if (bossMechanics.hexTotems.length > 0 || bossMechanics.sanctuaryDome || bossMechanics.stormConduit || bossMechanics.hexExposedTimer > 0) {
          clearBossMechanics();
        }
      }

      const safeStep = (label, fn) => {
        try { fn(); } catch (err) { console.error(`[Loop ${label} Error]`, err); }
      };
      safeStep('Player', () => updatePlayer(dt, timeSec));
      if (window.RubyMetaSystem && typeof window.RubyMetaSystem.updateCosmetics3D === 'function') {
        safeStep('Cosmetics', () => window.RubyMetaSystem.updateCosmetics3D(dt, timeSec));
      }
      if (window.ComboMeterSystem && typeof window.ComboMeterSystem.update === 'function') {
        safeStep('Combo', () => window.ComboMeterSystem.update(dt, timeSec));
      }
      if (window.SecretBossSystem && typeof window.SecretBossSystem.update === 'function') {
        safeStep('SecretBoss', () => window.SecretBossSystem.update(dt, timeSec));
      }
      if (window.MimicTraderSystem && typeof window.MimicTraderSystem.update === 'function') {
        safeStep('MimicTrader', () => window.MimicTraderSystem.update(dt, timeSec));
      }
      if (window.CoopMultiplayer && typeof window.CoopMultiplayer.updateTeammates3D === 'function') {
        safeStep('Coop', () => window.CoopMultiplayer.updateTeammates3D(dt, timeSec));
      }
      safeStep('Pets', () => updatePets(dt, timeSec));
      safeStep('Coins', () => updateCoinsAndPowerups(dt, timeSec));
      safeStep('Enemies', () => updateEnemies(dt, timeSec));
      safeStep('WorldEvents', () => updateWorldEvents(dt));
      safeStep('Hazards', () => updateGroundHazards(dt));
      safeStep('Trails', () => { updateFireTrails(dt); updateEnemyFireTrails(dt); });
      safeStep('Vfx', () => { updateSkillVfx(dt); updateElementSkills(dt, timeSec); });
      safeStep('Bosses', () => {
        updateWitchBoss(dt, timeSec);
        updateGodzilla(dt, timeSec);
        updateGhidorahBoss(dt, timeSec);
      });
      safeStep('Projectiles', () => updateProjectilesAndFX(dt));
      if (!gameState.started) {
        cameraState.yaw += dt * 0.18;
        updateMainMenuPreviewCanvas(timeSec);
      }
      updateCamera(dt);

      renderer.render(scene, camera);

      // Throttled ~20 FPS Radar redraw to save CPU during intense 3-Boss battles!
      if (gameState.started) {
        radarAccum += dt;
        if (radarAccum >= 0.066) {
          radarAccum = 0;
          drawRadar(timeSec);
          updateNextStepGuidanceUI();
        }
      }
    }

    window.onload = function () {
      initThreeWorld();
      initSlotReels();
      setupUIEvents();
      if (window.RubyMetaSystem && typeof window.RubyMetaSystem.syncCosmetics3D === 'function') {
        window.RubyMetaSystem.syncCosmetics3D(true);
      }

      // Pre-populate scenic background coins for title screen
      for (let i = 0; i < 25; i++) spawnCoin(false);
      for (let i = 0; i < 3; i++) spawnCoin(true);

      // Start Main Menu Backsound automatically when opened (plus instant fallback on any micro-interaction if browser suspends autoplay!)
      const audioWakeEvents = ['pointerdown', 'pointermove', 'mousemove', 'wheel', 'keydown', 'touchstart', 'click', 'focus'];
      const tryStartMenuAudio = () => {
        try {
          sound.unlock();
          if (typeof sound.startMenuMusic === 'function') sound.startMenuMusic();
          if (sound.ctx && sound.ctx.state === 'suspended') {
            sound.ctx.resume().catch(() => {});
          }
          if (sound.ctx && sound.ctx.state === 'running') {
            audioWakeEvents.forEach((ev) => window.removeEventListener(ev, tryStartMenuAudio));
          }
        } catch (err) {}
      };
      tryStartMenuAudio();
      setTimeout(tryStartMenuAudio, 150);
      setTimeout(tryStartMenuAudio, 600);
      audioWakeEvents.forEach((ev) => window.addEventListener(ev, tryStartMenuAudio, { passive: true }));
      // Persistent lightweight audio health guard: if browser ever suspends/interrupts AudioContext mid-game, next click/key resumes it instantly!
      const keepAudioAlive = () => {
        if (sound && typeof sound.resumeIfNeeded === 'function' && (!sound.ctx || sound.ctx.state !== 'running')) {
          sound.resumeIfNeeded();
        }
      };
      ['pointerdown', 'keydown', 'touchstart', 'focus'].forEach((ev) => window.addEventListener(ev, keepAudioAlive, { passive: true }));
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          tryStartMenuAudio();
          keepAudioAlive();
        }
      });

      lastTime = performance.now();
      requestAnimationFrame(gameLoop);
    };
