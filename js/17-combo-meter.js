    'use strict';

    /* =========================================================================
       17. STYLISH SPEEDOMETER COMBO METER (D -> C -> B -> A -> S -> SS -> SSS)
           - 5/6 Circle (300 deg) Speedometer Canvas with Animated Fire Aura (S+)
           - Scaling Difficulty: Higher ranks require more hits to climb
           - 5.0s Inactivity Hold -> Smooth Decay down to D
           - Taking a Hit Drops the Combo Meter
           - Live All-DMG, Move-Speed & Gold (Coin) Boosts wired into gameplay!
       ========================================================================= */
    const COMBO_RANKS = [
      {
        idx: 0, letter: 'D', title: 'DORMANT',
        color: '#94a3b8', ring: '#64748b', ringBright: '#cbd5e1',
        borderHex: 'rgba(148, 163, 184, 0.55)', bgTint: 'rgba(15, 23, 42, 0.84)',
        gainPerHit: 24.0, decayPerSec: 15.0,
        dmgPct: 0, spdPct: 0, goldPct: 0, ptsPct: 0,
        fireLevel: 0, fireColors: null
      },
      {
        idx: 1, letter: 'C', title: 'CHARGING',
        color: '#22c55e', ring: '#15803d', ringBright: '#4ade80',
        borderHex: 'rgba(21, 128, 61, 0.85)', bgTint: 'rgba(5, 36, 20, 0.88)',
        gainPerHit: 16.5, decayPerSec: 18.0,
        dmgPct: 5, spdPct: 3, goldPct: 5, ptsPct: 10,
        fireLevel: 0, fireColors: null
      },
      {
        idx: 2, letter: 'B', title: 'BRUTAL',
        color: '#3b82f6', ring: '#1d4ed8', ringBright: '#60a5fa',
        borderHex: 'rgba(29, 78, 216, 0.88)', bgTint: 'rgba(12, 24, 58, 0.88)',
        gainPerHit: 11.5, decayPerSec: 22.0,
        dmgPct: 10, spdPct: 6, goldPct: 10, ptsPct: 20,
        fireLevel: 0, fireColors: null
      },
      {
        idx: 3, letter: 'A', title: 'APEX',
        color: '#a855f7', ring: '#6b21a8', ringBright: '#c084fc',
        borderHex: 'rgba(107, 33, 168, 0.90)', bgTint: 'rgba(32, 12, 56, 0.88)',
        gainPerHit: 7.8, decayPerSec: 26.0,
        dmgPct: 18, spdPct: 10, goldPct: 18, ptsPct: 35,
        fireLevel: 0, fireColors: null
      },
      {
        idx: 4, letter: 'S', title: 'SAVAGE',
        color: '#ef4444', ring: '#991b1b', ringBright: '#f87171',
        borderHex: 'rgba(185, 28, 28, 0.94)', bgTint: 'rgba(52, 8, 14, 0.90)',
        gainPerHit: 5.2, decayPerSec: 31.0,
        dmgPct: 28, spdPct: 14, goldPct: 28, ptsPct: 55,
        fireLevel: 1,
        fireColors: ['#7f1d1d', '#b91c1c', '#ef4444', '#fca5a5']
      },
      {
        idx: 5, letter: 'SS', title: 'SUPREME',
        color: '#fb923c', ring: '#ea580c', ringBright: '#fdba74',
        borderHex: 'rgba(234, 88, 12, 0.96)', bgTint: 'rgba(58, 22, 6, 0.90)',
        gainPerHit: 3.4, decayPerSec: 36.0,
        dmgPct: 40, spdPct: 18, goldPct: 40, ptsPct: 80,
        fireLevel: 2,
        fireColors: ['#9a3412', '#ea580c', '#f97316', '#fde047']
      },
      {
        idx: 6, letter: 'SSS', title: 'SOVEREIGN',
        color: '#facc15', ring: '#ca8a04', ringBright: '#fef08a',
        borderHex: 'rgba(250, 204, 21, 0.98)', bgTint: 'rgba(54, 38, 4, 0.92)',
        gainPerHit: 2.4, decayPerSec: 42.0,
        dmgPct: 55, spdPct: 24, goldPct: 55, ptsPct: 120,
        fireLevel: 3,
        fireColors: ['#a16207', '#eab308', '#fef08a', '#ffffff']
      }
    ];

    const COMBO_MAX_METER = 700; // 7 tiers * 100 units (0..100=D, 100..200=C, ..., 600..700=SSS)
    const COMBO_HOLD_SECONDS = 5.0;
    const COMBO_HIT_PENALTY = 95; // ~1 rank drop when player gets hit

    const ComboMeterSystem = {
      meter: 0,
      displayMeter: 0,
      hits: 0,
      rankIdx: 0,
      idleTimer: 0,
      popScale: 1.0,
      hurtFlash: 0,
      rankFlash: 0,
      _lastHitMs: 0,
      _lastHurtMs: 0,
      _flames: [],
      _hooksInstalled: false,
      _lastDomKey: '',

      getRankForMeter(val) {
        const idx = Math.max(0, Math.min(COMBO_RANKS.length - 1, Math.floor(Math.max(0, val) / 100)));
        return COMBO_RANKS[idx];
      },

      getCurrentRank() {
        return COMBO_RANKS[this.rankIdx] || COMBO_RANKS[0];
      },

      getPointMultiplier() {
        const r = this.getCurrentRank();
        return 1 + ((r && r.ptsPct) ? r.ptsPct / 100 : 0);
      },

      reset() {
        const prevIdx = this.rankIdx;
        this.meter = 0;
        this.displayMeter = 0;
        this.hits = 0;
        this.rankIdx = 0;
        this.idleTimer = 0;
        this.popScale = 1.0;
        this.hurtFlash = 0;
        this.rankFlash = 0;
        this._flames.length = 0;
        this._lastDomKey = '';
        if (prevIdx !== 0 && typeof invalidateEquipmentBonusCache === 'function') {
          invalidateEquipmentBonusCache();
        }
        this.syncHudVisibilityAndDom(true);
        this.drawSpeedometer(0);
      },

      onPlayerAttackHit(opts = {}) {
        if (typeof gameState === 'undefined' || !gameState.started || gameState.gameOver || gameState.victory) return;
        if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned) return;

        const now = performance.now();
        // Smooth anti-burst pacing: simultaneous multi-target hits in the same 65ms still count at 35% so AoE feels great without skipping 2 ranks instantly!
        const isRapid = (now - this._lastHitMs) < 65;
        this._lastHitMs = now;

        const curRank = this.getRankForMeter(this.meter);
        let gain = curRank.gainPerHit;
        if (isRapid) gain *= 0.35;
        if (opts.isBoss) gain *= 1.15;
        if (opts.isCrit) gain *= 1.15;

        const prevIdx = this.rankIdx;
        this.meter = Math.min(COMBO_MAX_METER, this.meter + gain);
        this.hits += 1;
        this.idleTimer = 0;
        this.popScale = Math.min(1.26, Math.max(this.popScale, isRapid ? 1.08 : 1.16));

        const nextRank = this.getRankForMeter(this.meter);
        this.rankIdx = nextRank.idx;

        if (this.rankIdx !== prevIdx) {
          this.rankFlash = 1.0;
          this.popScale = 1.34;
          if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
          if (this.rankIdx > prevIdx && typeof sound !== 'undefined') {
            if (this.rankIdx >= 4 && typeof sound.playPowerup === 'function') sound.playPowerup();
            else if (typeof sound.playUiClick === 'function') sound.playUiClick();
          }
        }
        this.syncHudVisibilityAndDom(false);
      },

      onPlayerDamaged() {
        if (typeof gameState === 'undefined' || !gameState.started || gameState.gameOver || gameState.victory) return;
        const now = performance.now();
        if (now - this._lastHurtMs < 280) return;
        this._lastHurtMs = now;

        if (this.meter <= 0) return;
        const prevIdx = this.rankIdx;
        this.meter = Math.max(0, this.meter - COMBO_HIT_PENALTY);
        this.rankIdx = this.getRankForMeter(this.meter).idx;
        if (this.meter <= 0) this.hits = 0;
        this.hurtFlash = 1.0;
        this.popScale = 0.86;

        if (this.rankIdx !== prevIdx && typeof invalidateEquipmentBonusCache === 'function') {
          invalidateEquipmentBonusCache();
        }
        this.syncHudVisibilityAndDom(false);
      },

      applyBonusesToEquipment(res) {
        if (!res) return;
        const r = this.getCurrentRank();
        if (r.dmgPct > 0)  res.allDmgMult += r.dmgPct / 100;
        if (r.spdPct > 0)  res.speedMult += r.spdPct / 100;
        if (r.goldPct > 0) res.coinMult += r.goldPct / 100;
      },

      update(dt, timeSec) {
        const panel = document.getElementById('combo-meter-hud');
        if (!panel) return;

        const visibleNow = Boolean(
          typeof gameState !== 'undefined' &&
          gameState.started &&
          !gameState.gameOver &&
          !gameState.victory
        );
        panel.classList.toggle('hidden', !visibleNow);
        if (!visibleNow) return;

        // Co-op Downed drops combo cleanly to D
        if (window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.myDowned) {
          if (this.meter > 0) this.reset();
        }

        // Pause decay cleanly while a modal is open (e.g., Gacha/Gear/Help) so menus don't punish players
        const paused = Boolean(typeof gameState !== 'undefined' && gameState.modalOpen);
        if (!paused && this.meter > 0) {
          this.idleTimer += dt;
          if (this.idleTimer >= COMBO_HOLD_SECONDS) {
            const curRank = this.getRankForMeter(this.meter);
            const prevIdx = this.rankIdx;
            this.meter = Math.max(0, this.meter - curRank.decayPerSec * dt);
            this.rankIdx = this.getRankForMeter(this.meter).idx;
            if (this.meter <= 0) {
              this.hits = 0;
              this.idleTimer = 0;
            }
            if (this.rankIdx !== prevIdx && typeof invalidateEquipmentBonusCache === 'function') {
              invalidateEquipmentBonusCache();
            }
          }
        }

        // Smooth speedometer needle interpolation & spring animations
        const lerpSpd = Math.min(1, dt * 14);
        this.displayMeter += (this.meter - this.displayMeter) * lerpSpd;
        if (Math.abs(this.meter - this.displayMeter) < 0.05) this.displayMeter = this.meter;

        this.popScale += (1.0 - this.popScale) * Math.min(1, dt * 11);
        if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.8);
        if (this.rankFlash > 0) this.rankFlash = Math.max(0, this.rankFlash - dt * 2.2);

        this.updateFlameParticles(dt, timeSec);
        this.syncHudVisibilityAndDom(false);
        this.drawSpeedometer(timeSec);
      },

      updateFlameParticles(dt, timeSec) {
        const rank = this.getCurrentRank();
        // Spawn rising flame wisps along the 5/6 speedometer rim from S (dark red), SS (orange), SSS (gold)!
        if (rank.fireLevel > 0 && rank.fireColors) {
          const spawnCount = rank.fireLevel === 3 ? 4 : (rank.fireLevel === 2 ? 3 : 2);
          const maxParticles = rank.fireLevel === 3 ? 48 : (rank.fireLevel === 2 ? 34 : 22);
          const cx = 110, cy = 116, rad = 74;
          for (let s = 0; s < spawnCount; s++) {
            if (this._flames.length >= maxParticles) break;
            const ang = (Math.PI * 2 / 3) + Math.random() * (Math.PI * 5 / 3);
            const rJit = rad + (Math.random() - 0.5) * 14;
            const col = rank.fireColors[Math.floor(Math.random() * rank.fireColors.length)];
            this._flames.push({
              x: cx + Math.cos(ang) * rJit,
              y: cy + Math.sin(ang) * rJit,
              vx: (Math.random() - 0.5) * (rank.fireLevel >= 3 ? 34 : 22),
              vy: -(32 + Math.random() * (26 + rank.fireLevel * 18)),
              size: (rank.fireLevel === 3 ? 6.5 : 5.2) + Math.random() * (4.5 + rank.fireLevel * 1.5),
              life: 0.42 + Math.random() * 0.36,
              maxLife: 0.78,
              color: col,
              spark: rank.fireLevel === 3 && Math.random() < 0.32
            });
          }
        }

        for (let i = this._flames.length - 1; i >= 0; i--) {
          const p = this._flames[i];
          p.life -= dt;
          if (p.life <= 0) {
            this._flames.splice(i, 1);
            continue;
          }
          p.x += (p.vx + Math.sin(timeSec * 12 + i) * 10) * dt;
          p.y += p.vy * dt;
          p.size = Math.max(0.8, p.size * (1 - dt * 1.45));
        }
      },

      drawSpeedometer(timeSec) {
        const canvas = document.getElementById('combo-speedo-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;   // 220
        const H = canvas.height;  // 220
        const cx = W * 0.5;       // 110
        const cy = H * 0.53;      // 116 (slight downward shift gives headroom for rising flames!)
        const R = 74;

        // 5/6 Circle = 300 degrees: 120 deg (7 o'clock) -> 420 deg (5 o'clock)
        const startAng = (Math.PI * 2) / 3;
        const sweepAng = (Math.PI * 5) / 3;
        const endAng = startAng + sweepAng;

        const rank = this.getCurrentRank();
        const tierFrac = Math.max(0, Math.min(1, (this.displayMeter - rank.idx * 100) / 100));
        const fillAng = startAng + sweepAng * tierFrac;

        ctx.clearRect(0, 0, W, H);

        // 1. OUTER FIRE RADIANCE HALO (S = Dark Red, SS = Orange, SSS = Gold!)
        if (rank.fireLevel > 0) {
          const pulse = 1 + Math.sin(timeSec * (8 + rank.fireLevel * 3)) * 0.08;
          const auraR = (R + 24 + rank.fireLevel * 4) * pulse;
          const halo = ctx.createRadialGradient(cx, cy - 4, R * 0.52, cx, cy - 4, auraR);
          if (rank.fireLevel === 3) {
            halo.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
            halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
            halo.addColorStop(1, 'rgba(234, 179, 8, 0)');
          } else if (rank.fireLevel === 2) {
            halo.addColorStop(0, 'rgba(251, 146, 60, 0.44)');
            halo.addColorStop(0.55, 'rgba(234, 88, 12, 0.28)');
            halo.addColorStop(1, 'rgba(194, 65, 12, 0)');
          } else {
            halo.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
            halo.addColorStop(0.55, 'rgba(153, 27, 27, 0.26)');
            halo.addColorStop(1, 'rgba(127, 29, 29, 0)');
          }
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy - 4, auraR, 0, Math.PI * 2);
          ctx.fill();

          // Flickering Flame Tongues licking directly off the Speedometer Rim!
          const tongues = rank.fireLevel === 3 ? 16 : (rank.fireLevel === 2 ? 12 : 9);
          for (let f = 0; f < tongues; f++) {
            const frac = f / Math.max(1, tongues - 1);
            const ang = startAng + frac * sweepAng;
            const wave = Math.sin(timeSec * (11 + rank.fireLevel * 2) + f * 1.9);
            const len = (10 + rank.fireLevel * 5) + wave * (5 + rank.fireLevel * 2);
            const bx = cx + Math.cos(ang) * (R + 4);
            const by = cy + Math.sin(ang) * (R + 4);
            const tx = bx + Math.cos(ang) * len * 0.55 + Math.sin(timeSec * 9 + f) * 4;
            const ty = by + Math.sin(ang) * len * 0.55 - len * 0.85;

            ctx.save();
            ctx.globalAlpha = 0.55 + (wave * 0.2 + 0.2);
            ctx.fillStyle = rank.fireColors[f % rank.fireColors.length];
            ctx.beginPath();
            ctx.moveTo(bx - 6, by);
            ctx.quadraticCurveTo(bx + Math.cos(ang) * 4, by - len * 0.45, tx, ty);
            ctx.quadraticCurveTo(bx + 6, by - len * 0.35, bx + 6, by);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // 2. RISING ANIMATED FIRE PARTICLES (Behind & Around Dial)
        for (const p of this._flames) {
          const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
          ctx.save();
          ctx.globalAlpha = alpha * 0.88;
          ctx.fillStyle = p.color;
          if (p.spark) {
            ctx.translate(p.x, p.y);
            ctx.rotate(timeSec * 6);
            ctx.fillRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 3. DARK METALLIC SPEEDOMETER DIAL FACE
        const dialGrad = ctx.createRadialGradient(cx, cy - 12, 8, cx, cy, R + 8);
        dialGrad.addColorStop(0, this.hurtFlash > 0.1 ? 'rgba(127, 29, 29, 0.96)' : 'rgba(30, 41, 59, 0.96)');
        dialGrad.addColorStop(1, 'rgba(6, 10, 22, 0.96)');
        ctx.fillStyle = dialGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 6, 0, Math.PI * 2);
        ctx.fill();

        // Subtle Metallic Outer Rim Ring
        ctx.strokeStyle = this.hurtFlash > 0.1 ? '#fb7185' : rank.ring;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, R + 6, 0, Math.PI * 2);
        ctx.stroke();

        // 4. 5/6 SPEEDOMETER BACKGROUND TRACK (300 deg)
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cx, cy, R - 4, startAng, endAng);
        ctx.stroke();

        // 5. SPEEDOMETER TICK MARKS (13 Notches along 300 deg!)
        for (let t = 0; t <= 12; t++) {
          const tFrac = t / 12;
          const tAng = startAng + tFrac * sweepAng;
          const isMajor = (t % 3 === 0);
          const innerR = R - (isMajor ? 22 : 17);
          const outerR = R - 11;
          ctx.strokeStyle = tFrac <= tierFrac ? rank.ringBright : 'rgba(148, 163, 184, 0.38)';
          ctx.lineWidth = isMajor ? 3 : 1.8;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(tAng) * innerR, cy + Math.sin(tAng) * innerR);
          ctx.lineTo(cx + Math.cos(tAng) * outerR, cy + Math.sin(tAng) * outerR);
          ctx.stroke();
        }

        // 6. ACTIVE SPEEDOMETER PROGRESS ARC (Rank Color + Glow!)
        if (tierFrac > 0.005) {
          const arcGrad = ctx.createLinearGradient(cx - R, cy + R, cx + R, cy - R);
          arcGrad.addColorStop(0, rank.ring);
          arcGrad.addColorStop(0.65, rank.color);
          arcGrad.addColorStop(1, rank.ringBright);

          ctx.save();
          ctx.shadowColor = rank.fireLevel > 0 ? rank.color : rank.ringBright;
          ctx.shadowBlur = rank.fireLevel > 0 ? (14 + rank.fireLevel * 4) : 10;
          ctx.strokeStyle = arcGrad;
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(cx, cy, R - 4, startAng, fillAng);
          ctx.stroke();
          ctx.restore();
        }

        // 7. SPEEDOMETER NEEDLE TIP POINTER ON ACTIVE ANGLE
        const tipX = cx + Math.cos(fillAng) * (R - 4);
        const tipY = cy + Math.sin(fillAng) * (R - 4);
        const ptrInX = cx + Math.cos(fillAng) * (R - 25);
        const ptrInY = cy + Math.sin(fillAng) * (R - 25);
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ptrInX, ptrInY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = rank.ringBright;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 8. CENTER RANK LETTER (D / C / B / A / S / SS / SSS) WITH HIT BOUNCE!
        ctx.save();
        ctx.translate(cx, cy - 2);
        const shakeX = this.hurtFlash > 0.1 ? Math.sin(timeSec * 65) * 4 * this.hurtFlash : 0;
        ctx.translate(shakeX, 0);
        ctx.scale(this.popScale, this.popScale);

        const fontSize = rank.letter.length === 3 ? 48 : (rank.letter.length === 2 ? 58 : 74);
        ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const txtGrad = ctx.createLinearGradient(0, -34, 0, 34);
        txtGrad.addColorStop(0, '#ffffff');
        txtGrad.addColorStop(0.32, rank.ringBright);
        txtGrad.addColorStop(0.75, rank.color);
        txtGrad.addColorStop(1, rank.ring);

        ctx.lineWidth = 8;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
        ctx.strokeText(rank.letter, 0, 0);

        ctx.shadowColor = rank.fireLevel > 0 ? rank.color : rank.ring;
        ctx.shadowBlur = rank.fireLevel > 0 ? (18 + rank.fireLevel * 5) : 10;
        ctx.fillStyle = this.hurtFlash > 0.25 ? '#fb7185' : txtGrad;
        ctx.fillText(rank.letter, 0, 0);
        ctx.restore();

        // 9. BOTTOM-GAP HIT COUNTER (Fits neatly inside the open 60-degree mouth of the 5/6 circle!)
        ctx.save();
        ctx.font = '900 18px Fredoka, Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = this.hits > 0 ? '#f8fafc' : '#94a3b8';
        ctx.fillText(`${this.hits} HIT${this.hits === 1 ? '' : 'S'}`, cx, cy + R - 6);
        ctx.restore();

        // 10. RANK-UP FLASH BURST RING
        if (this.rankFlash > 0.02) {
          ctx.save();
          ctx.globalAlpha = this.rankFlash * 0.75;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5 * this.rankFlash;
          ctx.beginPath();
          ctx.arc(cx, cy, R + (1 - this.rankFlash) * 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      },

      syncHudVisibilityAndDom(force = false) {
        const rank = this.getCurrentRank();
        const isDecaying = this.meter > 0 && this.idleTimer >= COMBO_HOLD_SECONDS;
        const holdRem = this.meter > 0 ? Math.max(0, COMBO_HOLD_SECONDS - this.idleTimer) : COMBO_HOLD_SECONDS;
        const holdKey = isDecaying ? 'DEC' : holdRem.toFixed(1);
        const key = `${rank.idx}|${holdKey}|${this.meter > 0 ? 1 : 0}`;
        if (!force && key === this._lastDomKey) return;
        this._lastDomKey = key;

        const panel = document.getElementById('combo-meter-hud');
        if (panel) {
          panel.style.borderColor = rank.borderHex;
          panel.style.backgroundColor = rank.bgTint;
          panel.style.boxShadow = rank.fireLevel > 0
            ? `0 0 ${14 + rank.fireLevel * 6}px ${rank.color}55, 0 10px 24px rgba(0,0,0,0.45)`
            : '0 8px 20px rgba(0,0,0,0.38)';
        }

        const titleEl = document.getElementById('combo-rank-title');
        if (titleEl) {
          const fireIcons = rank.fireLevel === 3 ? ' 🔥🔥🔥' : (rank.fireLevel === 2 ? ' 🔥🔥' : (rank.fireLevel === 1 ? ' 🔥' : ''));
          titleEl.textContent = `${rank.letter} • ${rank.title}${fireIcons}`;
          titleEl.style.color = rank.ringBright;
        }

        const decayLbl = document.getElementById('combo-decay-label');
        const decayBar = document.getElementById('combo-decay-bar');
        if (decayLbl && decayBar) {
          if (this.meter <= 0) {
            decayLbl.textContent = 'HIT TO CHARGE';
            decayLbl.className = 'text-[10px] font-black text-slate-400 tabular-nums';
            decayBar.style.width = '0%';
            decayBar.style.backgroundColor = '#64748b';
          } else if (isDecaying) {
            decayLbl.textContent = '⚠️ DRAINING!';
            decayLbl.className = 'text-[10px] font-black text-rose-300 animate-pulse tabular-nums';
            decayBar.style.width = '100%';
            decayBar.style.backgroundColor = '#f43f5e';
          } else {
            decayLbl.textContent = `⏱️ ${holdRem.toFixed(1)}s`;
            decayLbl.className = 'text-[10px] font-black text-amber-200 tabular-nums';
            decayBar.style.width = `${Math.round((holdRem / COMBO_HOLD_SECONDS) * 100)}%`;
            decayBar.style.backgroundColor = rank.color;
          }
        }

        const dmgEl = document.getElementById('combo-boost-dmg');
        const spdEl = document.getElementById('combo-boost-spd');
        const goldEl = document.getElementById('combo-boost-gold');
        const ptsEl = document.getElementById('combo-boost-pts');
        if (dmgEl) dmgEl.textContent = `+${rank.dmgPct}%`;
        if (spdEl) spdEl.textContent = `+${rank.spdPct}%`;
        if (goldEl) goldEl.textContent = `+${rank.goldPct}%`;
        if (ptsEl) ptsEl.textContent = `+${rank.ptsPct || 0}%`;
      },

      installHooks() {
        if (this._hooksInstalled) return;
        this._hooksInstalled = true;

        // 1. Inject Combo Boosts (All DMG, Move Speed, Gold/Coin Gain) into getEquipmentBonuses()!
        if (typeof window.getEquipmentBonuses === 'function' && !window.getEquipmentBonuses._comboHooked) {
          const origGEB = window.getEquipmentBonuses;
          const wrappedGEB = function () {
            const res = origGEB.apply(this, arguments);
            if (res && !res._comboApplied) {
              ComboMeterSystem.applyBonusesToEquipment(res);
              res._comboApplied = true;
            }
            return res;
          };
          wrappedGEB._comboHooked = true;
          window.getEquipmentBonuses = wrappedGEB;
        }

        // 2. Increase Combo on every direct Player Enemy Hit (Solo, Co-op Host & Co-op Client!)
        if (typeof window.damageEnemy === 'function' && !window.damageEnemy._comboHooked) {
          const origDE = window.damageEnemy;
          const wrappedDE = function (enemy, index, dmg, knockX, knockZ, opts) {
            const isLocalDirectHit = Boolean(
              enemy &&
              !(opts && opts._fromNetwork) &&
              !(opts && opts._coopCreditPeerId) &&
              !(opts && opts.isDot) &&
              (!opts || opts.fromPlayer !== false)
            );
            const res = origDE.apply(this, arguments);
            if (isLocalDirectHit) {
              ComboMeterSystem.onPlayerAttackHit({ isBoss: false, isCrit: Boolean(opts && opts.isCrit) });
            }
            return res;
          };
          wrappedDE._comboHooked = true;
          window.damageEnemy = wrappedDE;
        }

        // 3. Increase Combo on every direct Player Boss Hit!
        if (typeof window.applyDamageToFinalBoss === 'function' && !window.applyDamageToFinalBoss._comboHooked) {
          const origDB = window.applyDamageToFinalBoss;
          const wrappedDB = function (bossKey, rawDmg, opts) {
            const isLocalBossHit = Boolean(
              !(opts && opts._fromNetwork) &&
              !(opts && opts._coopCreditPeerId) &&
              !(opts && opts.isDot) &&
              (!opts || opts.fromPlayer !== false)
            );
            const res = origDB.apply(this, arguments);
            if (isLocalBossHit && (res > 0 || (typeof res === 'undefined'))) {
              ComboMeterSystem.onPlayerAttackHit({ isBoss: true, isCrit: Boolean(opts && opts.isCrit) });
            }
            return res;
          };
          wrappedDB._comboHooked = true;
          window.applyDamageToFinalBoss = wrappedDB;
        }

        // 4. Increase Combo on hitting Witch Hex Totems!
        if (typeof window.damageHexTotem === 'function' && !window.damageHexTotem._comboHooked) {
          const origDT = window.damageHexTotem;
          const wrappedDT = function (totem, idx, rawDmg, opts) {
            const isLocalTotemHit = Boolean(totem && totem.hp > 0 && !(opts && opts._fromNetwork));
            const res = origDT.apply(this, arguments);
            if (isLocalTotemHit) {
              ComboMeterSystem.onPlayerAttackHit({ isBoss: false, isCrit: false });
            }
            return res;
          };
          wrappedDT._comboHooked = true;
          window.damageHexTotem = wrappedDT;
        }

        // 5. Decrease Combo whenever the Player takes a hit (covers ALL Worm & Dragon enemy/boss/hazard hits!)
        if (typeof sound !== 'undefined' && typeof sound.playPlayerHurt === 'function' && !sound.playPlayerHurt._comboHooked) {
          const origHurt = sound.playPlayerHurt.bind(sound);
          const wrappedHurt = function () {
            ComboMeterSystem.onPlayerDamaged();
            return origHurt.apply(sound, arguments);
          };
          wrappedHurt._comboHooked = true;
          sound.playPlayerHurt = wrappedHurt;
        }

        // 6. Clean reset on new run or returning to Main Menu
        if (typeof window.resetRunState === 'function' && !window.resetRunState._comboHooked) {
          const origRRS = window.resetRunState;
          const wrappedRRS = function () {
            const res = origRRS.apply(this, arguments);
            ComboMeterSystem.reset();
            return res;
          };
          wrappedRRS._comboHooked = true;
          window.resetRunState = wrappedRRS;
        }

        if (typeof window.returnToMainMenu === 'function' && !window.returnToMainMenu._comboHooked) {
          const origRMM = window.returnToMainMenu;
          const wrappedRMM = function () {
            ComboMeterSystem.reset();
            return origRMM.apply(this, arguments);
          };
          wrappedRMM._comboHooked = true;
          window.returnToMainMenu = wrappedRMM;
        }
      },

      init() {
        this.installHooks();
        this.reset();
      }
    };

    window.ComboMeterSystem = ComboMeterSystem;
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', () => ComboMeterSystem.init(), { once: true });
    } else {
      ComboMeterSystem.init();
    }
