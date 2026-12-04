    'use strict';

    /* =========================================================================
       7. 7-TYPE ENEMY BUILDER, 3D IRON ARMOR, FLOATING HP/LV/EXP BARS & SKILLS
       ========================================================================= */
    // Zero-Leak GPU Resource Disposal Helper (Safely skips assets tagged userData.shared = true)
    function disposeObject3D(root) {
      if (!root) return;
      if (typeof root.traverse === 'function') {
        root.traverse((obj) => {
          if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
            obj.geometry.dispose();
          }
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (let m = 0; m < mats.length; m++) {
              const mat = mats[m];
              if (!mat || (mat.userData && mat.userData.shared)) continue;
              if (mat.map && !(mat.map.userData && mat.map.userData.shared)) {
                mat.map.dispose();
              }
              mat.dispose();
            }
          }
        });
      }
    }

    function removeAndDispose(obj) {
      if (!obj) return;
      if (scene && obj.parent === scene) scene.remove(obj);
      else if (obj.parent) obj.parent.remove(obj);
      disposeObject3D(obj);
    }

    function getEliteMeta(eliteId) {
      return eliteId ? (ELITE_MODIFIERS.find((m) => m.id === eliteId) || null) : null;
    }

    function createEnemyLabelSprite() {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 118;
      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(4.25, 1.39, 1);
      sprite.userData = { canvas, tex };
      return sprite;
    }

    function updateEnemyLabel(enemy) {
      const { canvas, tex } = enemy.labelSprite.userData;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const styles = {
        slime:            { name: 'Crimson Squire',   bg: 'rgba(153, 27, 27, 0.93)',  border: '#fecaca', text: '#fef08a', icon: '🗡️', bar: '#fb7185' },
        chocolate:        { name: 'Bog Archer',       bg: 'rgba(20, 83, 45, 0.94)',   border: '#86efac', text: '#dcfce7', icon: '🏹', bar: '#86efac' },
        beetle:           { name: 'Violet Lancer',    bg: 'rgba(88, 28, 135, 0.93)',  border: '#e9d5ff', text: '#f3e8ff', icon: '🛡️', bar: '#c084fc' },
        phantom:          { name: 'Mirage Duelist',   bg: 'rgba(23, 37, 84, 0.95)',   border: '#38bdf8', text: '#bae6fd', icon: '🤺', bar: '#38bdf8' },
        orange:           { name: 'Sun Paladin',      bg: 'rgba(124, 45, 18, 0.95)',  border: '#fb923c', text: '#ffedd5', icon: '🔨', bar: '#f97316' },
        black:            { name: 'Nightblade',       bg: 'rgba(15, 23, 42, 0.96)',   border: '#f43f5e', text: '#f1f5f9', icon: '🥷', bar: '#94a3b8' },
        spirit_fire:      { name: 'Pyromancer',       bg: 'rgba(154, 52, 18, 0.95)',  border: '#fb923c', text: '#fef08a', icon: '🔥', bar: '#f97316' },
        spirit_water:     { name: 'Tidecaller',       bg: 'rgba(12, 74, 110, 0.95)',  border: '#38bdf8', text: '#e0f2fe', icon: '🔱', bar: '#0ea5e9' },
        spirit_wind:      { name: 'Gale Archer',      bg: 'rgba(6, 78, 59, 0.95)',    border: '#34d399', text: '#d1fae5', icon: '🏹', bar: '#10b981' },
        spirit_earth:     { name: 'Geomancer',        bg: 'rgba(68, 64, 60, 0.96)',   border: '#f59e0b', text: '#fef3c7', icon: '🪨', bar: '#d97706' },
        spirit_lightning: { name: 'Storm Inquisitor', bg: 'rgba(49, 46, 129, 0.96)',  border: '#facc15', text: '#fef08a', icon: '⚡', bar: '#eab308' },
        salamander:       { name: 'Plague Doctor',    bg: 'rgba(20, 83, 45, 0.95)',   border: '#a3e635', text: '#d9f99d', icon: '🧪', bar: '#a3e635' },
        crimson:          { name: 'Dread-Knight',     bg: 'rgba(127, 29, 29, 0.96)',  border: '#fda4af', text: '#fecdd3', icon: '⚔️', bar: '#f43f5e' }
      };
      const st = styles[enemy.type] || styles.slime;
      const eliteMeta = getEliteMeta(enemy.eliteId);
      const hasSubTag = Boolean(eliteMeta || enemy.isOverleveled);

      ctx.fillStyle = enemy.isOverleveled ? 'rgba(69, 10, 10, 0.96)' : st.bg;
      ctx.beginPath();
      const boxH = hasSubTag ? 108 : 88;
      if (ctx.roundRect) ctx.roundRect(6, 4, 348, boxH, 16);
      else ctx.rect(6, 4, 348, boxH);
      ctx.fill();
      ctx.strokeStyle = enemy.isOverleveled ? '#fde047' : (eliteMeta ? eliteMeta.hex : (enemy.hasArmor ? '#cbd5e1' : st.border));
      ctx.lineWidth = (enemy.isOverleveled || eliteMeta || enemy.hasArmor) ? 4.5 : 3.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const armorTag = enemy.hasArmor ? ' 🛡️' : '';
      const witchWardTag = (typeof witchBoss !== 'undefined' && witchBoss.active && witchBoss.phase >= 3) ? ' 🔮' : '';
      const ovTag = enemy.isOverleveled ? '⚠️ ' : '';
      const cloneTag = enemy.isClone ? ' (Decoy)' : '';

      // Subtle top glass sheen inside nameplate
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(10, 7, 340, 24, 12);
      else ctx.rect(10, 7, 340, 24);
      ctx.fill();

      // Row 1: Enemy Name prominently above the HP bar with crisp shadow!
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.font = 'bold 21px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${ovTag}${st.icon} ${st.name}${cloneTag}${armorTag}${witchWardTag}`, 180, 24);

      // Row 2: Level & HP numbers
      ctx.font = '800 17px Nunito, sans-serif';
      ctx.fillStyle = enemy.isOverleveled ? '#fde047' : st.text;
      ctx.fillText(`Lv.${enemy.level}  •  HP ${Math.ceil(enemy.hp)} / ${enemy.maxHp}`, 180, 47);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Row 3: Rounded HP bar with top highlight gloss (+ Bastion Cyan Shield overlay if active)
      const hpRatio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(22, 59, 316, 14, 7);
      else ctx.rect(22, 59, 316, 14);
      ctx.fill();
      if (hpRatio > 0) {
        ctx.fillStyle = st.bar;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(22, 59, Math.max(8, 316 * hpRatio), 14, 7);
        else ctx.rect(22, 59, 316 * hpRatio, 14);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(25, 61, Math.max(4, 310 * hpRatio), 4);
      }
      if (enemy.bastionShield > 0 && enemy.bastionMaxShield > 0) {
        const shRatio = Math.max(0, Math.min(1, enemy.bastionShield / enemy.bastionMaxShield));
        ctx.fillStyle = 'rgba(34, 211, 238, 0.90)';
        ctx.fillRect(22, 59, 316 * shRatio, 5);
      }

      // Row 4: Sleek Rounded EXP bar
      const expRatio = Math.max(0, Math.min(1, enemy.exp / enemy.expToNext));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(22, 76, 316, 6, 3);
      else ctx.rect(22, 76, 316, 6);
      ctx.fill();
      if (expRatio > 0) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(22, 76, Math.max(4, 316 * expRatio), 6, 3);
        else ctx.rect(22, 76, 316 * expRatio, 6);
        ctx.fill();
      }

      // Row 5: Elite Modifier & Overleveled Apex Subtitle
      if (hasSubTag) {
        ctx.font = '900 15px Nunito, sans-serif';
        const parts = [];
        if (enemy.isOverleveled) parts.push('☠️ APEX +10 LV');
        if (eliteMeta) {
          const mirrorCount = enemy.eliteId === 'mirror' ? ` (${enemy.mirrorHits || 0}/4)` : '';
          parts.push(`${eliteMeta.icon} ${eliteMeta.name.toUpperCase()}${mirrorCount}`);
        }
        ctx.fillStyle = eliteMeta ? eliteMeta.hex : '#fde047';
        ctx.fillText(parts.join(' • '), 180, 96);
      }

      tex.needsUpdate = true;
    }

    // Visual 3D Iron Armor Attachment (-20% damage taken) — Fitted for Upright Medieval Units!
    function attachIronArmorMesh(group, type) {
      const armorGroup = new THREE.Group();
      armorGroup.name = 'ironArmor';

      const ironMat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.24,
        metalness: 0.88
      });
      const darkIronMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.32,
        metalness: 0.85
      });

      const cfg = {
        slime:            { helmY: 2.38, helmR: 0.56, chestY: 1.40, chestR: 0.72, pauldronX: 0.82, pauldronY: 1.72 },
        chocolate:        { helmY: 2.38, helmR: 0.56, chestY: 1.40, chestR: 0.70, pauldronX: 0.80, pauldronY: 1.72 },
        beetle:           { helmY: 2.48, helmR: 0.60, chestY: 1.45, chestR: 0.78, pauldronX: 0.88, pauldronY: 1.78 },
        phantom:          { helmY: 2.52, helmR: 0.58, chestY: 1.46, chestR: 0.76, pauldronX: 0.86, pauldronY: 1.80 },
        orange:           { helmY: 2.86, helmR: 0.68, chestY: 1.65, chestR: 1.06, pauldronX: 1.24, pauldronY: 2.12 },
        black:            { helmY: 2.45, helmR: 0.56, chestY: 1.42, chestR: 0.72, pauldronX: 0.82, pauldronY: 1.74 },
        spirit_fire:      { helmY: 2.56, helmR: 0.56, chestY: 1.50, chestR: 0.76, pauldronX: 0.86, pauldronY: 1.80 },
        spirit_water:     { helmY: 2.56, helmR: 0.56, chestY: 1.50, chestR: 0.76, pauldronX: 0.86, pauldronY: 1.80 },
        spirit_wind:      { helmY: 2.48, helmR: 0.56, chestY: 1.44, chestR: 0.72, pauldronX: 0.82, pauldronY: 1.76 },
        spirit_earth:     { helmY: 2.74, helmR: 0.64, chestY: 1.58, chestR: 0.96, pauldronX: 1.12, pauldronY: 1.98 },
        spirit_lightning: { helmY: 2.58, helmR: 0.56, chestY: 1.50, chestR: 0.76, pauldronX: 0.86, pauldronY: 1.80 },
        salamander:       { helmY: 2.68, helmR: 0.60, chestY: 1.54, chestR: 0.80, pauldronX: 0.92, pauldronY: 1.88 },
        crimson:          { helmY: 2.74, helmR: 0.62, chestY: 1.58, chestR: 0.90, pauldronX: 1.04, pauldronY: 1.96 }
      }[type] || { helmY: 2.45, helmR: 0.58, chestY: 1.45, chestR: 0.76, pauldronX: 0.86, pauldronY: 1.78 };

      // Steel Gorget / Chestplate Rim + Front Crest Plate
      const cuirass = new THREE.Mesh(
        new THREE.CylinderGeometry(cfg.chestR, cfg.chestR * 1.05, 0.36, 14, 1, true),
        ironMat
      );
      cuirass.position.set(0, cfg.chestY, 0);
      armorGroup.add(cuirass);

      const breastplate = new THREE.Mesh(new THREE.BoxGeometry(cfg.chestR * 0.92, 0.48, 0.16), darkIronMat);
      breastplate.position.set(0, cfg.chestY + 0.08, cfg.chestR * 0.92);
      armorGroup.add(breastplate);

      // Steel Helmet Brow Rim + Knight Crest Fin
      const browRim = new THREE.Mesh(new THREE.TorusGeometry(cfg.helmR * 0.96, 0.075, 8, 18), ironMat);
      browRim.rotation.x = Math.PI / 2;
      browRim.position.set(0, cfg.helmY - 0.08, 0);
      armorGroup.add(browRim);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, cfg.helmR * 1.15), ironMat);
      crest.position.set(0, cfg.helmY + cfg.helmR * 0.85, 0);
      armorGroup.add(crest);

      // Heavy Riveted Steel Shoulder Pauldrons
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(
          new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
          ironMat
        );
        pauldron.position.set(side * cfg.pauldronX, cfg.pauldronY, 0);
        pauldron.rotation.z = -side * 0.55;
        pauldron.castShadow = true;
        armorGroup.add(pauldron);

        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), darkIronMat);
        spike.position.set(side * (cfg.pauldronX + 0.18), cfg.pauldronY + 0.22, 0);
        spike.rotation.z = -side * 0.65;
        armorGroup.add(spike);
      }

      group.add(armorGroup);
    }

    let _sharedEnemyShadowGeo = null;
    let _sharedEnemyShadowMat = null;

    function buildEnemyMesh(type, hasArmor = false) {
      const group = new THREE.Group();

      // Shared soft ground contact shadow disc (zero extra GPU leaks, huge 3D depth polish!)
      if (!_sharedEnemyShadowGeo) {
        _sharedEnemyShadowGeo = new THREE.CircleGeometry(1.05, 16);
        _sharedEnemyShadowGeo.userData = { shared: true };
        _sharedEnemyShadowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.30, depthWrite: false });
        _sharedEnemyShadowMat.userData = { shared: true };
      }
      const groundShadow = new THREE.Mesh(_sharedEnemyShadowGeo, _sharedEnemyShadowMat);
      groundShadow.rotation.x = -Math.PI / 2;
      groundShadow.position.y = 0.05;
      groundShadow.name = 'enemyShadow';
      group.add(groundShadow);

      // Shared Medieval Craft Materials
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.82 });
      const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.78 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.22, roughness: 0.24, metalness: 0.78 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82, metalness: 0.06 });
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72, metalness: 0.12 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
      const shadowFaceMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });

      // Helper: Builds a sculpted medieval humanoid base (boots/legs, tunic/cuirass, belt, optional cape, head & arm pivots)
      const createHumanoidBase = ({
        tunicMat,
        legMat = darkSteelMat,
        trimMat = goldMat,
        capeMat = null,
        faceMat = shadowFaceMat,
        eyeColor = 0xfef08a,
        torsoW = 0.96,
        torsoH = 1.05,
        torsoD = 0.64,
        legH = 0.92,
        headR = 0.44,
        robeSkirt = false,
        armLName = 'armL',
        armRName = 'armR'
      }) => {
        const legTopY = legH;
        const torsoY = legTopY + torsoH * 0.5;
        const shoulderY = legTopY + torsoH * 0.82;
        const headY = legTopY + torsoH + headR * 0.88;

        // Articulated Legs (for Medieval Marching Stride!)
        for (const side of [-1, 1]) {
          const legPivot = new THREE.Group();
          legPivot.position.set(side * (torsoW * 0.26), legTopY, 0);
          legPivot.name = side < 0 ? 'legL' : 'legR';

          const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, legH * 0.72, 7), legMat);
          shin.position.y = -legH * 0.36;
          legPivot.add(shin);

          const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.42), leatherMat);
          boot.position.set(0, -legH + 0.13, 0.08);
          legPivot.add(boot);

          group.add(legPivot);
        }

        // Flowing Robe Skirt (for Mages/Clerics/Plague Doctor) or Tabard Skirt (for Knights/Archers)
        if (robeSkirt) {
          const robe = new THREE.Mesh(new THREE.ConeGeometry(torsoW * 0.78, legH * 1.12, 12), tunicMat);
          robe.position.y = legH * 0.56;
          robe.castShadow = true;
          group.add(robe);
          const hem = new THREE.Mesh(new THREE.TorusGeometry(torsoW * 0.74, 0.06, 6, 18), trimMat);
          hem.rotation.x = Math.PI / 2;
          hem.position.y = 0.14;
          group.add(hem);
        } else {
          const tabard = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.62, 0.52, torsoD * 0.92), tunicMat);
          tabard.position.set(0, legTopY - 0.14, 0);
          group.add(tabard);
        }

        // Torso & Belt
        const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, torsoH, torsoD), tunicMat);
        torso.position.y = torsoY;
        torso.castShadow = true;
        group.add(torso);

        const belt = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.08, 0.16, torsoD + 0.08), leatherMat);
        belt.position.y = legTopY + 0.12;
        group.add(belt);
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.10), trimMat);
        buckle.position.set(0, legTopY + 0.12, torsoD * 0.5 + 0.05);
        group.add(buckle);

        // Polished Collar Trim & Shoulder Guard Accents
        const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(torsoW * 0.38, 0.06, 6, 16), trimMat);
        collarTrim.rotation.x = Math.PI / 2;
        collarTrim.position.y = legTopY + torsoH - 0.02;
        group.add(collarTrim);

        // Flowing Cape (optional)
        if (capeMat) {
          const cape = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 1.05, torsoH + legH * 0.62, 0.10), capeMat);
          cape.position.set(0, torsoY - legH * 0.18, -(torsoD * 0.5 + 0.14));
          cape.rotation.x = 0.18;
          cape.castShadow = true;
          cape.name = 'enemyCape';
          group.add(cape);
        }

        // Head & Glowing Eyes
        const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 12, 12), faceMat);
        head.position.y = headY;
        head.castShadow = true;
        group.add(head);

        const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.21, 8, 8), eyeMat);
          eye.position.set(side * headR * 0.36, headY + 0.03, headR * 0.86);
          group.add(eye);
        }

        // Articulated Left & Right Arm Pivots
        const armL = new THREE.Group();
        armL.position.set(-(torsoW * 0.5 + 0.18), shoulderY, 0.04);
        armL.name = armLName;
        const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.76, 8), tunicMat);
        armLMesh.position.set(0, -0.30, 0.18);
        armLMesh.rotation.x = 0.65;
        armLMesh.castShadow = true;
        armL.add(armLMesh);
        group.add(armL);

        const armR = new THREE.Group();
        armR.position.set(torsoW * 0.5 + 0.18, shoulderY, 0.04);
        armR.name = armRName;
        const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.76, 8), tunicMat);
        armRMesh.position.set(0, -0.30, 0.18);
        armRMesh.rotation.x = 0.65;
        armRMesh.castShadow = true;
        armR.add(armRMesh);
        group.add(armR);

        return { headY, torsoY, shoulderY, legTopY, armL, armR, headR };
      };

      // Helper: Medieval Steel/Glowing Sword Mesh attached to an arm pivot
      const addSwordToArm = (armPivot, bladeMat, hiltMat, len = 1.45, thick = 0.10) => {
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 6), leatherMat);
        grip.position.set(0, -0.46, 0.52);
        armPivot.add(grip);
        const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), hiltMat);
        pommel.position.set(0, -0.46, 0.34);
        armPivot.add(pommel);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.12), hiltMat);
        guard.position.set(0, -0.46, 0.66);
        armPivot.add(guard);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.15, len), bladeMat);
        blade.position.set(0, -0.46, 0.68 + len * 0.5);
        blade.castShadow = true;
        armPivot.add(blade);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(thick * 0.9, 0.36, 4), bladeMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(0, -0.46, 0.68 + len + 0.16);
        armPivot.add(tip);
      };

      // Helper: Medieval Curved Bow attached to an arm pivot
      const addBowToArm = (armPivot, bowMat, arrowTipMat) => {
        const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.065, 6, 16, Math.PI * 1.15), bowMat);
        bowArc.rotation.y = Math.PI / 2;
        bowArc.rotation.z = -Math.PI * 0.58;
        bowArc.position.set(0.05, -0.38, 0.62);
        armPivot.add(bowArc);
        const stringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.32, 4), steelMat);
        stringMesh.position.set(0.05, -0.38, 0.50);
        armPivot.add(stringMesh);
        const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 6), woodMat);
        arrowShaft.rotation.x = Math.PI / 2;
        arrowShaft.position.set(0.05, -0.38, 0.88);
        armPivot.add(arrowShaft);
        const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 4), arrowTipMat);
        arrowTip.rotation.x = Math.PI / 2;
        arrowTip.position.set(0.05, -0.38, 1.56);
        armPivot.add(arrowTip);
      };

      if (type === 'crimson') {
        // 8. SPECIAL: CRIMSON DREAD-KNIGHT (Giant Armored Dark Knight with Horned Greathelm & Dual Flaming Greatswords!)
        const dreadPlateMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0x450a0a, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
        const bladeGlowMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.0, roughness: 0.12, metalness: 0.78 });

        const rig = createHumanoidBase({
          tunicMat: dreadPlateMat,
          legMat: darkSteelMat,
          trimMat: goldMat,
          capeMat,
          faceMat: darkSteelMat,
          eyeColor: 0xfef08a,
          torsoW: 1.32,
          torsoH: 1.25,
          torsoD: 0.84,
          legH: 1.02,
          headR: 0.50,
          armLName: 'crimsonSwordL',
          armRName: 'crimsonSwordR'
        });

        // Horned Royal Greathelm + Visor Slit + Crown Spikes
        const greatHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.82, 10), dreadPlateMat);
        greatHelm.position.y = rig.headY + 0.08;
        greatHelm.castShadow = true;
        group.add(greatHelm);
        const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.14), goldMat);
        visorBar.position.set(0, rig.headY + 0.04, 0.50);
        group.add(visorBar);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.86, 5), goldMat);
          horn.position.set(side * 0.50, rig.headY + 0.62, 0.02);
          horn.rotation.z = -side * 0.48;
          group.add(horn);
        }

        // Dual Flaming Crimson Greatswords!
        addSwordToArm(rig.armL, bladeGlowMat, goldMat, 2.05, 0.15);
        addSwordToArm(rig.armR, bladeGlowMat, goldMat, 2.05, 0.15);

        const aura = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.09, 8, 24), bladeGlowMat);
        aura.rotation.x = Math.PI / 2;
        aura.position.y = 0.26;
        aura.name = 'crimsonRing';
        group.add(aura);
      } else if (type === 'orange') {
        // 5. STRONG: SUN-FORGED PALADIN (Towering Bronze-Orange Plate Juggernaut + Emerald Healing Reliquary + Twin Warhammers!)
        const paladinMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.30, roughness: 0.32, metalness: 0.68 });
        const reliquaryMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.95, roughness: 0.18 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, side: THREE.DoubleSide, roughness: 0.65 });

        const rig = createHumanoidBase({
          tunicMat: paladinMat,
          legMat: paladinMat,
          trimMat: goldMat,
          capeMat,
          faceMat: darkSteelMat,
          eyeColor: 0xfef08a,
          torsoW: 1.56,
          torsoH: 1.38,
          torsoD: 1.05,
          legH: 1.02,
          headR: 0.54,
          armLName: 'orangeArmL',
          armRName: 'orangeArmR'
        });

        // Crowned Paladin Greathelm
        const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 0.95), paladinMat);
        helm.position.y = rig.headY + 0.04;
        helm.castShadow = true;
        group.add(helm);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.12), goldMat);
        cross.position.set(0, rig.headY + 0.04, 0.50);
        group.add(cross);

        // Glowing Emerald Healing Reliquary on Chest (5%/s Regen!)
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), reliquaryMat);
        core.position.set(0, rig.torsoY + 0.06, 0.60);
        group.add(core);

        // Twin Massive Siege Warhammers!
        for (const arm of [rig.armL, rig.armR]) {
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.55, 7), woodMat);
          handle.rotation.x = Math.PI / 2;
          handle.position.set(0, -0.45, 0.98);
          arm.add(handle);
          const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.82), paladinMat);
          headBox.position.set(0, -0.45, 1.72);
          headBox.castShadow = true;
          arm.add(headBox);
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.66, 0.18), goldMat);
          band.position.set(0, -0.45, 1.72);
          arm.add(band);
        }
      } else if (type === 'black') {
        // 6. STRONG: NIGHTBLADE CROSSBOWMAN (Obsidian Hooded Assassin + Crimson Scarf + Twin Wrist Crossbows!)
        const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x09090b, emissive: 0x18181b, emissiveIntensity: 0.32, roughness: 0.35, metalness: 0.45 });
        const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.72, side: THREE.DoubleSide, roughness: 0.4 });

        const rig = createHumanoidBase({
          tunicMat: obsidianMat,
          legMat: obsidianMat,
          trimMat: scarfMat,
          capeMat: scarfMat,
          faceMat: shadowFaceMat,
          eyeColor: 0xf43f5e,
          torsoW: 0.92,
          torsoH: 1.02,
          torsoD: 0.58,
          legH: 0.92,
          headR: 0.42
        });

        // Assassin Pointed Cowl Hood & Crimson Neck Scarf
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.92, 8), obsidianMat);
        hood.position.set(0, rig.headY + 0.32, -0.08);
        hood.rotation.x = -0.25;
        hood.castShadow = true;
        group.add(hood);
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 6, 16), scarfMat);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = rig.headY - 0.36;
        group.add(scarf);

        // Dual Wrist-Mounted Repeating Crossbows!
        for (const arm of [rig.armL, rig.armR]) {
          const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.92), woodMat);
          stock.position.set(0, -0.42, 0.78);
          arm.add(stock);
          const prod = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.12), steelMat);
          prod.position.set(0, -0.42, 1.15);
          arm.add(prod);
          const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), scarfMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(0, -0.42, 1.32);
          arm.add(bolt);
        }

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.07, 8, 20), scarfMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.26;
        ring.name = 'blackRing';
        group.add(ring);
      } else if (type === 'phantom') {
        // 4. STRONG: SAPPHIRE MIRAGE DUELIST (Cobalt Cloaked Templar Fencer with Twin Glowing Cyan Rapiers!)
        const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e3a8a, emissiveIntensity: 0.48, roughness: 0.28, metalness: 0.58 });
        const cyanGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.15 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.35 });

        const rig = createHumanoidBase({
          tunicMat: blueMat,
          legMat: darkSteelMat,
          trimMat: cyanGlowMat,
          capeMat,
          faceMat: steelMat,
          eyeColor: 0x38bdf8,
          torsoW: 1.00,
          torsoH: 1.08,
          torsoD: 0.64,
          legH: 0.96,
          headR: 0.44
        });

        // Silver Fencer Mask & Swept Cyan Feather Plume
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.98, 6), cyanGlowMat);
        crest.position.set(0, rig.headY + 0.55, -0.24);
        crest.rotation.x = -0.68;
        group.add(crest);

        // Twin Glowing Cyan Duelist Rapiers!
        addSwordToArm(rig.armL, cyanGlowMat, steelMat, 1.75, 0.07);
        addSwordToArm(rig.armR, cyanGlowMat, steelMat, 1.75, 0.07);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.09, 8, 24), cyanGlowMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.30;
        ring.name = 'phantomRing';
        group.add(ring);
      } else if (type === 'chocolate') {
        // 2. BASIC: BOG ARCHER (Pale-Green Hooded Ranger with Longbow, Quiver & Sticky Mire Arrows!)
        const paleGreenMat = new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x4ade80, emissiveIntensity: 0.22, roughness: 0.42 });
        const mintTrimMat = new THREE.MeshStandardMaterial({ color: 0xbbf7d0, emissive: 0x4ade80, emissiveIntensity: 0.35, roughness: 0.3 });
        const cloakMat = new THREE.MeshStandardMaterial({ color: 0x166534, side: THREE.DoubleSide, roughness: 0.65 });

        const rig = createHumanoidBase({
          tunicMat: paleGreenMat,
          legMat: leatherMat,
          trimMat: mintTrimMat,
          capeMat: cloakMat,
          faceMat: skinMat,
          eyeColor: 0x15803d,
          torsoW: 0.90,
          torsoH: 0.98,
          torsoD: 0.58,
          legH: 0.90,
          headR: 0.42
        });

        // Ranger Hood + Quiver of Pale-Green Arrows on Back
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.85, 8), paleGreenMat);
        hood.position.set(0, rig.headY + 0.30, -0.06);
        hood.rotation.x = -0.22;
        hood.castShadow = true;
        group.add(hood);

        const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.85, 8), leatherMat);
        quiver.position.set(-0.28, rig.torsoY + 0.18, -0.44);
        quiver.rotation.z = 0.32;
        group.add(quiver);
        for (let a = -1; a <= 1; a++) {
          const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), mintTrimMat);
          fletch.position.set(-0.38 + a * 0.08, rig.torsoY + 0.65, -0.44);
          group.add(fletch);
        }

        // Longbow held in Left Arm with Glowing Pale-Green Mire Arrow!
        addBowToArm(rig.armL, woodMat, mintTrimMat);
      } else if (type === 'spirit_fire') {
        // SPIRIT 1: PYROMANCER WARLOCK (Flame-Robed Medieval Mage with Brazier Staff & Fire Crown!)
        const robeMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, emissive: 0x7c2d12, emissiveIntensity: 0.42, roughness: 0.45 });
        const flameMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.95, roughness: 0.2 });
        const glowYellow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

        const rig = createHumanoidBase({
          tunicMat: robeMat,
          legMat: robeMat,
          trimMat: flameMat,
          faceMat: shadowFaceMat,
          eyeColor: 0xfef08a,
          torsoW: 0.96,
          torsoH: 1.08,
          torsoD: 0.64,
          legH: 0.96,
          headR: 0.42,
          robeSkirt: true
        });

        // Tall Pointed Warlock Wizard Hat + Flame Crown
        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.80, 0.08, 14), robeMat);
        hatBrim.position.y = rig.headY + 0.24;
        group.add(hatBrim);
        const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.15, 10), flameMat);
        hatCone.position.set(0, rig.headY + 0.82, -0.05);
        hatCone.rotation.x = -0.18;
        group.add(hatCone);

        // Right Arm: Tall Obsidian Brazier Staff with Blazing Flame Orb
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.35, 7), darkSteelMat);
        staff.position.set(0, 0.15, 0.56);
        rig.armR.add(staff);
        const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), flameMat);
        brazier.position.set(0, 1.38, 0.56);
        rig.armR.add(brazier);
        const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), glowYellow);
        flameCore.position.set(0, 1.48, 0.56);
        rig.armR.add(flameCore);

        // Left Arm: Floating Fireball
        const handOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), flameMat);
        handOrb.position.set(0, -0.42, 0.68);
        rig.armL.add(handOrb);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.08, 8, 22), glowYellow);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.32;
        ring.name = 'spiritRing';
        group.add(ring);
      } else if (type === 'spirit_water') {
        // SPIRIT 2: TIDECALLER CLERIC (Sapphire Sea-Priest with Golden-Aqua Trident & Wave Halo!)
        const robeMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, emissive: 0x0c4a6e, emissiveIntensity: 0.48, roughness: 0.28 });
        const aquaMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.92, roughness: 0.15 });

        const rig = createHumanoidBase({
          tunicMat: robeMat,
          legMat: robeMat,
          trimMat: aquaMat,
          faceMat: shadowFaceMat,
          eyeColor: 0xe0f2fe,
          torsoW: 0.96,
          torsoH: 1.08,
          torsoD: 0.64,
          legH: 0.96,
          headR: 0.42,
          robeSkirt: true
        });

        // Cleric Coral-Crest Mitre Crown
        const mitre = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 6), aquaMat);
        mitre.scale.set(0.85, 1.0, 1.15);
        mitre.position.y = rig.headY + 0.58;
        group.add(mitre);

        // Right Arm: 3-Pronged Sea Trident!
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.35, 7), goldMat);
        pole.position.set(0, 0.18, 0.58);
        rig.armR.add(pole);
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.10, 0.10), goldMat);
        crossbar.position.set(0, 1.32, 0.58);
        rig.armR.add(crossbar);
        for (const pSide of [-1, 0, 1]) {
          const prong = new THREE.Mesh(new THREE.ConeGeometry(0.08, pSide === 0 ? 0.72 : 0.55, 5), aquaMat);
          prong.position.set(pSide * 0.32, 1.62 + (pSide === 0 ? 0.08 : 0), 0.58);
          rig.armR.add(prong);
        }

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.09, 8, 24), aquaMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.34;
        ring.name = 'spiritRing';
        group.add(ring);
      } else if (type === 'spirit_wind') {
        // SPIRIT 3: GALE LONGBOWMAN (Emerald Hooded Marksman with Winged Collar & Recurve Gale Bow!)
        const galeMat = new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x047857, emissiveIntensity: 0.45, roughness: 0.32 });
        const mistMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.88, roughness: 0.18 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, side: THREE.DoubleSide, roughness: 0.45 });

        const rig = createHumanoidBase({
          tunicMat: galeMat,
          legMat: darkSteelMat,
          trimMat: mistMat,
          capeMat,
          faceMat: shadowFaceMat,
          eyeColor: 0xecfdf5,
          torsoW: 0.92,
          torsoH: 1.02,
          torsoD: 0.58,
          legH: 0.94,
          headR: 0.42
        });

        // Feathered Hood & Wind-Winged Mantle
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.90, 8), galeMat);
        hood.position.set(0, rig.headY + 0.32, -0.08);
        hood.rotation.x = -0.25;
        group.add(hood);
        for (const side of [-1, 1]) {
          const featherWing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.34), mistMat);
          featherWing.position.set(side * 0.78, rig.shoulderY + 0.25, -0.22);
          featherWing.rotation.z = side * 0.45;
          group.add(featherWing);
        }

        // Recurve Gale Longbow in Left Arm!
        addBowToArm(rig.armL, mistMat, mistMat);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.08, 8, 22), mistMat);
        ring.rotation.x = Math.PI / 2 + 0.22;
        ring.position.y = 0.45;
        ring.name = 'spiritRing';
        group.add(ring);
      } else if (type === 'spirit_earth') {
        // SPIRIT 4: SIEGE GEOMANCER (Heavy Stone-Plated Warden with Rune Warhammer, Tower Buckler & Orbiting Rocks!)
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85, metalness: 0.22, flatShading: true });
        const runeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.92, roughness: 0.22 });

        const rig = createHumanoidBase({
          tunicMat: stoneMat,
          legMat: stoneMat,
          trimMat: runeMat,
          faceMat: darkSteelMat,
          eyeColor: 0xfbbf24,
          torsoW: 1.32,
          torsoH: 1.24,
          torsoD: 0.86,
          legH: 0.98,
          headR: 0.48
        });

        // Flat-Topped Bastion Siege Helm + Amber Chest Rune
        const bastionHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.72, 6), stoneMat);
        bastionHelm.position.y = rig.headY + 0.08;
        group.add(bastionHelm);
        const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), runeMat);
        chestRune.position.set(0, rig.torsoY + 0.05, 0.48);
        group.add(chestRune);

        // Right Arm: Colossal Stone-and-Amber Siege Maul
        const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.85, 6), woodMat);
        haft.rotation.x = Math.PI / 2;
        haft.position.set(0, -0.45, 1.05);
        rig.armR.add(haft);
        const maulHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), stoneMat);
        maulHead.position.set(0, -0.45, 1.95);
        rig.armR.add(maulHead);

        // Left Arm: Heavy Rune Stone Buckler
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.82), stoneMat);
        shield.position.set(-0.22, -0.35, 0.48);
        rig.armL.add(shield);

        // Orbiting Siege Boulders
        const ringGroup = new THREE.Group();
        ringGroup.position.y = 1.45;
        ringGroup.name = 'spiritRing';
        for (let r = 0; r < 4; r++) {
          const ang = (r / 4) * Math.PI * 2;
          const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), r % 2 === 0 ? stoneMat : runeMat);
          chunk.position.set(Math.cos(ang) * 1.65, 0, Math.sin(ang) * 1.65);
          ringGroup.add(chunk);
        }
        group.add(ringGroup);
      } else if (type === 'spirit_lightning') {
        // SPIRIT 5: STORMCALLER INQUISITOR (Indigo-and-Gold Thunder Archmage with Horned Miter & Lightning Scepter!)
        const stormMat = new THREE.MeshStandardMaterial({ color: 0x4338ca, emissive: 0x312e81, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.45 });
        const voltMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfde047, emissiveIntensity: 1.0, roughness: 0.15 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x312e81, side: THREE.DoubleSide, roughness: 0.45 });

        const rig = createHumanoidBase({
          tunicMat: stormMat,
          legMat: stormMat,
          trimMat: voltMat,
          capeMat,
          faceMat: shadowFaceMat,
          eyeColor: 0xfef08a,
          torsoW: 0.96,
          torsoH: 1.08,
          torsoD: 0.64,
          legH: 0.96,
          headR: 0.42,
          robeSkirt: true
        });

        // Horned Thunder Inquisitor Crown
        for (const side of [-1, 1]) {
          const prong = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.88, 5), voltMat);
          prong.position.set(side * 0.38, rig.headY + 0.55, 0);
          prong.rotation.z = -side * 0.36;
          group.add(prong);
        }

        // Right Arm: Voltaic Scepter
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.25, 6), goldMat);
        rod.position.set(0, 0.16, 0.56);
        rig.armR.add(rod);
        const coil = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), voltMat);
        coil.position.set(0, 1.38, 0.56);
        rig.armR.add(coil);

        // Left Arm: Floating Storm Grimoire
        const tome = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.52), stormMat);
        tome.position.set(0, -0.35, 0.68);
        tome.rotation.x = 0.35;
        rig.armL.add(tome);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.08, 6, 18), voltMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.36;
        ring.name = 'spiritRing';
        group.add(ring);
      } else if (type === 'salamander') {
        // 7. SPECIAL: PLAGUE DOCTOR PHANTOM (Towering Hooded Plague Doctor with Beaked Mask, Toxic Bandolier & Censer!)
        const coatMat = new THREE.MeshStandardMaterial({ color: 0x365314, emissive: 0x1a2e05, emissiveIntensity: 0.38, roughness: 0.45 });
        const purpleCapeMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x581c87, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.45 });
        const toxicMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x84cc16, emissiveIntensity: 0.95, roughness: 0.15 });
        const maskMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });

        const rig = createHumanoidBase({
          tunicMat: coatMat,
          legMat: leatherMat,
          trimMat: toxicMat,
          capeMat: purpleCapeMat,
          faceMat: maskMat,
          eyeColor: 0xa3e635,
          torsoW: 1.08,
          torsoH: 1.18,
          torsoD: 0.68,
          legH: 0.98,
          headR: 0.44,
          robeSkirt: true
        });

        // Iconic Curved Medieval Plague Doctor Beak Mask & Wide-Brimmed Hat!
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.98, 6), maskMat);
        beak.rotation.x = Math.PI / 2 + 0.16;
        beak.position.set(0, rig.headY - 0.08, 0.72);
        beak.castShadow = true;
        group.add(beak);

        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.09, 16), leatherMat);
        brim.position.y = rig.headY + 0.28;
        group.add(brim);
        const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.56, 12), leatherMat);
        hatTop.position.y = rig.headY + 0.56;
        group.add(hatTop);
        const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.07, 6, 16), toxicMat);
        hatBand.rotation.x = Math.PI / 2;
        hatBand.position.y = rig.headY + 0.34;
        group.add(hatBand);

        // Glowing Neon-Green Poison Vial Bandolier across Chest!
        for (let v = -1; v <= 1; v++) {
          const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.32, 8), toxicMat);
          vial.position.set(v * 0.28, rig.torsoY + v * 0.16, 0.38);
          vial.rotation.z = -0.38;
          group.add(vial);
        }

        // Right Arm: Plague Lantern Staff | Left Arm: Glowing Poison Flask
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.30, 7), leatherMat);
        staff.position.set(0, 0.16, 0.56);
        rig.armR.add(staff);
        const censer = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), toxicMat);
        censer.position.set(0, 1.32, 0.78);
        rig.armR.add(censer);

        const flask = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), toxicMat);
        flask.position.set(0, -0.44, 0.65);
        rig.armL.add(flask);
      } else if (type === 'beetle') {
        // 3. BASIC: VIOLET LANCER (Purple Knight with Visored Armet Helm, Kite Shield & Golden Jousting Lance!)
        const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x581c87, emissiveIntensity: 0.25, roughness: 0.30, metalness: 0.52 });
        const capeMat = new THREE.MeshStandardMaterial({ color: 0x581c87, side: THREE.DoubleSide, roughness: 0.55 });

        const rig = createHumanoidBase({
          tunicMat: purpleMat,
          legMat: steelMat,
          trimMat: goldMat,
          capeMat,
          faceMat: steelMat,
          eyeColor: 0xfacc15,
          torsoW: 1.02,
          torsoH: 1.06,
          torsoD: 0.66,
          legH: 0.92,
          headR: 0.44
        });

        // Knight Visor Bar & Flowing Plume
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.35), darkSteelMat);
        visor.position.set(0, rig.headY + 0.02, 0.32);
        group.add(visor);
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 6), goldMat);
        plume.position.set(0, rig.headY + 0.54, -0.18);
        plume.rotation.x = -0.62;
        group.add(plume);

        // Left Arm: Heraldic Purple-and-Gold Kite Shield
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.76), purpleMat);
        shield.position.set(-0.20, -0.35, 0.52);
        shield.castShadow = true;
        rig.armL.add(shield);
        const shieldCross = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 0.14), goldMat);
        shieldCross.position.set(-0.20, -0.35, 0.52);
        rig.armL.add(shieldCross);

        // Right Arm: Long Spiraling Golden Jousting Lance!
        const lanceGuard = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 8), purpleMat);
        lanceGuard.rotation.x = Math.PI / 2;
        lanceGuard.position.set(0, -0.44, 0.72);
        rig.armR.add(lanceGuard);
        const lance = new THREE.Mesh(new THREE.ConeGeometry(0.20, 2.35, 8), goldMat);
        lance.rotation.x = Math.PI / 2;
        lance.position.set(0, -0.44, 1.98);
        lance.castShadow = true;
        rig.armR.add(lance);
      } else {
        // 1. BASIC: CRIMSON SQUIRE (Red Tabard Footman with Kettle-Cap Helm, Wooden Buckler & Shortsword!)
        const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.20, roughness: 0.45 });

        const rig = createHumanoidBase({
          tunicMat: redMat,
          legMat: leatherMat,
          trimMat: steelMat,
          faceMat: skinMat,
          eyeColor: 0x0f172a,
          torsoW: 0.92,
          torsoH: 0.98,
          torsoD: 0.58,
          legH: 0.88,
          headR: 0.42
        });

        // Medieval Steel Kettle-Cap Helmet + Red Plume
        const kettleCap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), steelMat);
        kettleCap.position.y = rig.headY + 0.08;
        kettleCap.castShadow = true;
        group.add(kettleCap);
        const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 14), steelMat);
        capBrim.position.y = rig.headY + 0.14;
        group.add(capBrim);
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), redMat);
        plume.position.set(0, rig.headY + 0.62, -0.06);
        group.add(plume);

        // Left Arm: Round Wooden Buckler with Steel Boss
        const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 14), woodMat);
        buckler.rotation.z = Math.PI / 2;
        buckler.position.set(-0.22, -0.36, 0.48);
        buckler.castShadow = true;
        rig.armL.add(buckler);
        const bossCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), steelMat);
        bossCap.position.set(-0.28, -0.36, 0.48);
        rig.armL.add(bossCap);

        // Right Arm: Gleaming Steel Shortsword!
        addSwordToArm(rig.armR, steelMat, goldMat, 1.38, 0.10);
      }

      if (hasArmor) {
        attachIronArmorMesh(group, type);
      }

      return group;
    }

    function spawnEnemy(forcedType = null, customPos = null, forcedLevel = null, withFx = true, isClone = false, isBossSummon = false) {
      const isRequestedSpirit = forcedType ? isSpiritEnemyType(forcedType) : false;
      if (isRequestedSpirit && isBossSummon) {
        // Witch-summoned Spirits do NOT count toward the normal 4-Spirit map cap!
        const activeWitchSpirits = enemiesList.filter((en) => en.isBossSummon && isSpiritEnemyType(en.type)).length;
        if (activeWitchSpirits >= MAX_WITCH_SUMMON_SPIRITS) return null;
      } else if (isRequestedSpirit) {
        const activeNaturalSpirits = enemiesList.filter((en) => !en.isBossSummon && isSpiritEnemyType(en.type)).length;
        if (activeNaturalSpirits >= MAX_SPIRIT_ENEMIES) return null;
      } else if (isBossSummon) {
        const activeBossSummons = enemiesList.filter((en) => en.isBossSummon && !isSpiritEnemyType(en.type)).length;
        if (activeBossSummons >= MAX_BOSS_SUMMON_SPECIALS) return null;
      } else {
        const bp = gameState.isDragon ? Math.max(boss.active ? boss.phase : 1, witchBoss.active ? witchBoss.phase : 1, ghidorahBoss.active ? ghidorahBoss.phase : 1) : 1;
        const enemyCap = !gameState.isDragon ? MAX_ENEMIES : (bp === 3 ? 18 : (bp === 2 ? 16 : DRAGON_BATTLE_MAX_ENEMIES));
        const normalCount = enemiesList.filter((en) => !en.isBossSummon && !isSpiritEnemyType(en.type)).length;
        if (normalCount >= enemyCap) return null;
      }

      let type = forcedType;
      if (!type) {
        // During Final Boss Godzilla battle, Salamander & Crimson Warrior can spawn naturally!
        const activeSpecials = enemiesList.filter((en) => en.tier === 'special').length;
        const r = Math.random();
        if (gameState.isDragon && activeSpecials < 4 && r < 0.20) {
          type = r < 0.10 ? 'salamander' : 'crimson';
        } else {
          const r2 = Math.random();
          if (r2 < 0.24) type = 'slime';        // 1. Basic Red
          else if (r2 < 0.42) type = 'chocolate'; // 2. Basic Pale-Green Mire Ooze (30% Slow 3s)
          else if (r2 < 0.60) type = 'beetle';  // 3. Basic Purple
          else if (r2 < 0.74) type = 'phantom'; // 4. Strong Blue
          else if (r2 < 0.87) type = 'orange';  // 5. Strong Orange
          else type = 'black';                  // 6. Strong Black
        }
      }

      let ex = 0;
      let ez = 0;
      if (customPos) {
        ex = THREE.MathUtils.clamp(customPos.x, -(WORLD_HALF - 4), WORLD_HALF - 4);
        ez = THREE.MathUtils.clamp(customPos.z, -(WORLD_HALF - 4), WORLD_HALF - 4);
      } else {
        for (let tries = 0; tries < 14; tries++) {
          ex = (Math.random() - 0.5) * (WORLD_HALF * 1.8);
          ez = (Math.random() - 0.5) * (WORLD_HALF * 1.8);
          if (Math.hypot(ex - player.x, ez - player.z) > 18) break;
        }
      }

      const isSpecialType = getEnemyTier(type) === 'special';
      let startLevel, isOverleveled = false;
      if (forcedLevel !== null && typeof forcedLevel === 'object') {
        startLevel = Math.max(1, Math.floor(forcedLevel.level));
        isOverleveled = Boolean(forcedLevel.isOverleveled);
      } else if (forcedLevel !== null) {
        startLevel = Math.max(1, Math.floor(forcedLevel));
        isOverleveled = startLevel >= gameState.level + 10;
      } else {
        const rolled = rollEnemySpawnLevel(isSpecialType, !isClone);
        startLevel = rolled.level;
        isOverleveled = rolled.isOverleveled;
      }

      // Roll 1 of 8 Elite Modifiers — scales upward each minute via World Threat Level!
      const tsSpawn = (typeof getTimeDifficultyScale === 'function') ? getTimeDifficultyScale() : { eliteChance: ENEMY_ELITE_CHANCE, armorChance: ENEMY_ARMOR_CHANCE };
      const baseElite = tsSpawn.eliteChance;
      const eliteChance = (worldEventState.activeEvent && worldEventState.activeEvent.id === 'blood_moon')
        ? Math.min(0.75, baseElite * 1.55)
        : baseElite;
      const eliteMeta = (!isClone && (Math.random() < eliteChance || (isOverleveled && Math.random() < 0.45)))
        ? ELITE_MODIFIERS[Math.floor(Math.random() * ELITE_MODIFIERS.length)]
        : null;
      const eliteId = eliteMeta ? eliteMeta.id : null;

      const stats = getEnemyStats(type, startLevel, isClone);
      if (isOverleveled) {
        stats.scale *= 1.15;
        stats.aggro += 6;
      }
      const ey = getTerrainHeight(ex, ez);

      // Iron Armor chance scales with World Threat Level (38% early -> up to 80% late); Crimson Warrior ALWAYS spawns with armor!
      const hasArmor = type === 'crimson' ? true : (Math.random() < tsSpawn.armorChance);
      const mesh = buildEnemyMesh(type, hasArmor);

      // Attach Rotating 3D Elite Aura Ring so Elite Skills are instantly readable!
      if (eliteMeta) {
        const eliteRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.55, 0.11, 8, 24),
          new THREE.MeshBasicMaterial({ color: eliteMeta.color, transparent: true, opacity: 0.88 })
        );
        eliteRing.rotation.x = Math.PI / 2;
        eliteRing.position.y = 0.24;
        eliteRing.name = 'eliteAuraRing';
        mesh.add(eliteRing);
      }
      if (isOverleveled) {
        const ovCrown = new THREE.Mesh(
          new THREE.TorusGeometry(1.90, 0.08, 6, 20),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.78 })
        );
        ovCrown.rotation.x = Math.PI / 2;
        ovCrown.position.y = 0.36;
        ovCrown.name = 'overlevelRing';
        mesh.add(ovCrown);
      }

      mesh.scale.setScalar(stats.scale);
      mesh.position.set(ex, ey, ez);

      const labelY = {
        orange: 4.15,
        phantom: 3.75,
        black: 3.65,
        chocolate: 3.55,
        spirit_fire: 4.10,
        spirit_water: 3.95,
        spirit_wind: 3.75,
        spirit_earth: 3.95,
        spirit_lightning: 3.90,
        crimson: 4.20,
        salamander: 4.05,
        beetle: 3.70,
        slime: 3.55
      }[type] || 3.65;
      const labelSprite = createEnemyLabelSprite();
      labelSprite.position.set(0, labelY + 0.32, 0);
      mesh.add(labelSprite);

      const initialSkillCd = {
        slime: 3.2,
        chocolate: 2.8,
        beetle: 3.8,
        phantom: 3.8,
        orange: 1.0,
        black: 2.4,
        spirit_fire: 2.6,
        spirit_water: 2.8,
        spirit_wind: 2.4,
        spirit_earth: 3.0,
        spirit_lightning: 2.8,
        salamander: 3.0,
        crimson: 2.4
      }[type] || 3.5;

      if (isBossSummon) {
        const kaijuRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.15, 0.12, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
        );
        kaijuRing.rotation.x = Math.PI / 2;
        kaijuRing.position.y = 0.42;
        kaijuRing.name = 'overlevelRing';
        mesh.add(kaijuRing);
      }

      const netId = `en-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
      const enemy = {
        netId,
        type,
        tier: getEnemyTier(type),
        hasArmor,
        isClone,
        isBossSummon,
        isOverleveled,
        eliteId,
        mirrorHits: 0,
        blinkCooldown: eliteId === 'blinker' ? 5.0 : 999,
        bastionMaxShield: eliteId === 'bastion' ? Math.max(3, Math.round(stats.maxHp * 0.26)) : 0,
        bastionShield: eliteId === 'bastion' ? Math.max(3, Math.round(stats.maxHp * 0.26)) : 0,
        bastionRegenDelay: 0,
        enragedNotified: false,
        cloneCooldown: isClone ? 999 : 0,
        mesh,
        labelSprite,
        x: ex,
        z: ez,
        yaw: Math.atan2(player.x - ex, player.z - ez),
        level: startLevel,
        exp: 0,
        expToNext: 14 + startLevel * 8,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        speed: stats.speed,
        aggroRange: stats.aggro,
        baseScale: stats.scale,
        vx: 0,
        vz: 0,
        phase: Math.random() * Math.PI * 2,
        wanderTimer: 0.6 + Math.random() * 1.2,
        wanderYaw: Math.random() * Math.PI * 2,
        freeMoveTimer: 0.4 + Math.random() * 0.5,
        freeStrafeSign: Math.random() < 0.5 ? -1 : 1,
        skillCooldown: initialSkillCd + Math.random() * 1.2,
        skillState: 'none', // 'none' | 'telegraph' | 'active' | 'burst'
        skillTimer: 0,
        skillDirX: 0,
        skillDirZ: 1,
        burstLeft: 0,
        burstTimer: 0,
        regenAccum: 0,
        meleeSwingTimer: 0,
        pendingDoubleHitTimer: 0,
        slashAnimTimer: 0,
        invisibleTimer: 0,
        invisCooldown: type === 'salamander' ? 4.2 : 999,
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
        hitFlash: 0
      };
      updateEnemyLabel(enemy);

      if (withFx) {
        const fxColors = {
          slime: 0xef4444,
          chocolate: 0x86efac,
          beetle: 0xa855f7,
          phantom: 0x38bdf8,
          orange: 0xf97316,
          black: 0xf43f5e,
          spirit_fire: 0xf97316,
          spirit_water: 0x0ea5e9,
          spirit_wind: 0x10b981,
          spirit_earth: 0xd97706,
          spirit_lightning: 0xfacc15,
          salamander: 0xa3e635,
          crimson: 0xdc2626
        };
        createShockwaveRing(ex, ey + 0.35, ez, fxColors[type] || 0xfde047, 3.5);
      }

      scene.add(mesh);
      enemiesList.push(enemy);
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched && !window.CoopMultiplayer._suppressSpawnBroadcast) {
        window.CoopMultiplayer.broadcast({
          type: 'coop_enemy_spawn',
          enemy: {
            netId: enemy.netId,
            type: enemy.type,
            level: enemy.level,
            maxHp: enemy.maxHp,
            hp: enemy.hp,
            x: Number(enemy.x.toFixed(2)),
            z: Number(enemy.z.toFixed(2)),
            yaw: Number(enemy.yaw.toFixed(3)),
            scale: enemy.baseScale,
            hasArmor: enemy.hasArmor,
            eliteId: enemy.eliteId,
            isOverleveled: enemy.isOverleveled,
            isClone: enemy.isClone,
            isBossSummon: enemy.isBossSummon
          }
        });
      }
      return enemy;
    }

    function cloneShadowPhantom(source) {
      if (source.isClone || source.cloneCooldown > 0) return;
      const activeClones = enemiesList.filter((en) => en.type === 'phantom' && en.isClone).length;
      if (activeClones >= MAX_PHANTOM_CLONES || enemiesList.length >= MAX_ENEMIES) return;

      source.cloneCooldown = 6.0;
      const ang = Math.random() * Math.PI * 2;
      const cx = source.x + Math.cos(ang) * 3.8;
      const cz = source.z + Math.sin(ang) * 3.8;
      const clone = spawnEnemy('phantom', { x: cx, z: cz }, source.level, true, true);
      if (clone) {
        clone.vx = Math.cos(ang) * 8;
        clone.vz = Math.sin(ang) * 8;
      }
      sound.playClone();
      createParticleBurst(source.x, getTerrainHeight(source.x, source.z) + 1.5, source.z, 0x38bdf8, 16, 1.2);
      spawnFloatingPopup(new THREE.Vector3(source.x, getTerrainHeight(source.x, source.z) + 2.4, source.z), '🤺 MIRAGE DECOY!', '#7dd3fc');
      showToast('🤺 Sapphire Mirage Duelist summoned a spectral decoy!', 'warn');
    }

    function summonToxicSalamander() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        window.CoopMultiplayer.sendToHost({ type: 'coop_gacha_summon', enemyType: 'salamander', x: Number(player.x.toFixed(2)), z: Number(player.z.toFixed(2)) });
        return;
      }
      if (enemiesList.length >= MAX_ENEMIES) {
        const idx = enemiesList.findIndex((e) => e.type === 'slime');
        if (idx >= 0) {
          removeAndDispose(enemiesList[idx].mesh);
          enemiesList.splice(idx, 1);
        }
      }
      const ang = Math.random() * Math.PI * 2;
      const sx = player.x + Math.cos(ang) * 10;
      const sz = player.z + Math.sin(ang) * 10;
      const sal = spawnEnemy('salamander', { x: sx, z: sz }, rollEnemySpawnLevel(true), true);
      if (sal) {
        createParticleBurst(sal.x, getTerrainHeight(sal.x, sal.z) + 1.4, sal.z, 0xa3e635, 24, 1.5);
      }
    }

    function summonCrimsonWarrior() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        window.CoopMultiplayer.sendToHost({ type: 'coop_gacha_summon', enemyType: 'crimson', x: Number(player.x.toFixed(2)), z: Number(player.z.toFixed(2)) });
        return;
      }
      if (enemiesList.length >= MAX_ENEMIES) {
        const idx = enemiesList.findIndex((e) => e.tier === 'basic');
        if (idx >= 0) {
          removeAndDispose(enemiesList[idx].mesh);
          enemiesList.splice(idx, 1);
        }
      }
      const ang = Math.random() * Math.PI * 2;
      const cx = player.x + Math.cos(ang) * 12;
      const cz = player.z + Math.sin(ang) * 12;
      const cw = spawnEnemy('crimson', { x: cx, z: cz }, rollEnemySpawnLevel(true), true);
      if (cw) {
        createShockwaveRing(cw.x, getTerrainHeight(cw.x, cw.z) + 0.5, cw.z, 0xdc2626, 7.5);
        createParticleBurst(cw.x, getTerrainHeight(cw.x, cw.z) + 2.0, cw.z, 0xf43f5e, 30, 1.7);
      }
    }

    function syncEnemiesToPlayerLevelRange() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        return;
      }
      const { min, max } = getEnemyLevelRange(gameState.level);
      for (const enemy of enemiesList) {
        if (enemy.level < min) {
          // Promote outdated low-level enemies smoothly into the current balanced level window
          const hpRatio = enemy.maxHp > 0 ? Math.max(0.1, enemy.hp / enemy.maxHp) : 1;
          const promotedLv = min + Math.floor(Math.random() * Math.min(3, max - min + 1));
          enemy.level = promotedLv;
          enemy.exp = 0;
          enemy.expToNext = 14 + enemy.level * 8;
          const stats = getEnemyStats(enemy.type, enemy.level, enemy.isClone);
          enemy.maxHp = stats.maxHp;
          enemy.hp = Math.max(1, Math.ceil(enemy.maxHp * hpRatio));
          enemy.speed = stats.speed;
          enemy.baseScale = stats.scale;
          enemy.mesh.scale.setScalar(enemy.baseScale);
          updateEnemyLabel(enemy);
        }
      }
    }

    function giveEnemyExp(enemy, amount) {
      const { max: maxAllowedLv } = getEnemyLevelRange(gameState.level);
      if (enemy.level >= maxAllowedLv) {
        enemy.exp = Math.min(enemy.expToNext, enemy.exp + amount);
        updateEnemyLabel(enemy);
        return;
      }
      enemy.exp += amount;
      while (enemy.exp >= enemy.expToNext && enemy.level < maxAllowedLv) {
        enemy.exp -= enemy.expToNext;
        enemy.level += 1;
        enemy.expToNext = 14 + enemy.level * 8;
        const prevMax = enemy.maxHp;
        const stats = getEnemyStats(enemy.type, enemy.level, enemy.isClone);
        const hpGain = stats.maxHp - prevMax;
        enemy.maxHp = stats.maxHp;
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + hpGain + 1);
        enemy.speed = stats.speed;
        enemy.baseScale = stats.scale;
        const ey = getTerrainHeight(enemy.x, enemy.z) + 1.8;
        createParticleBurst(enemy.x, ey, enemy.z, 0xc084fc, 12, 1.0);
        spawnFloatingPopup(new THREE.Vector3(enemy.x, ey + 0.6, enemy.z), `⬆️ LV.${enemy.level} (+${hpGain} HP)`, '#e9d5ff');
      }
      if (enemy.level >= maxAllowedLv) {
        enemy.exp = enemy.expToNext;
      }
      updateEnemyLabel(enemy);
    }

    /* =========================================================================
       8. COINS, BIG COINS, POWER-UPS & VISUAL FX
       ========================================================================= */
    function spawnCoin(isBig = false, customPos = null, vel = null, forcedNetId = null) {
      if (!forcedNetId && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        return null;
      }
      const cx = customPos ? customPos.x : (Math.random() - 0.5) * (WORLD_HALF * 1.84);
      const cz = customPos ? customPos.z : (Math.random() - 0.5) * (WORLD_HALF * 1.84);
      const cy = customPos && customPos.y !== undefined ? customPos.y : getTerrainHeight(cx, cz) + (isBig ? 1.55 : 0.95);

      const group = new THREE.Group();
      if (isBig) {
        const disc = new THREE.Mesh(bigCoinGeo, bigCoinMat);
        disc.castShadow = true;
        group.add(disc);
        const core = new THREE.Mesh(bigCoinCoreGeo, bigCoinCoreMat);
        group.add(core);

        const halo = new THREE.Mesh(bigCoinHaloGeo, bigCoinHaloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = -1.25;
        group.add(halo);
      } else {
        const disc = new THREE.Mesh(coinGeo, coinMat);
        disc.castShadow = true;
        group.add(disc);
        const inner = new THREE.Mesh(coinInnerGeo, coinInnerMat);
        group.add(inner);
      }

      group.position.set(cx, cy, cz);
      scene.add(group);

      const cNetId = forcedNetId || `cn-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
      const coinObj = {
        netId: cNetId,
        mesh: group,
        isBig,
        value: isBig ? 5 : 1,
        x: cx,
        y: cy,
        z: cz,
        vx: vel ? vel.vx : 0,
        vy: vel ? vel.vy : 0,
        vz: vel ? vel.vz : 0,
        pickupDelay: vel ? (vel.pickupDelay || 0.25) : 0,
        phase: Math.random() * Math.PI * 2
      };
      coinsList.push(coinObj);

      if (!vel) {
        createShockwaveRing(cx, getTerrainHeight(cx, cz) + 0.2, cz, isBig ? 0xf59e0b : 0xfde047, isBig ? 3.2 : 1.7);
      }
    }

    function spawnPowerup(forcedType = null, customPos = null, forcedNetId = null) {
      if (!forcedNetId && typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && !window.CoopMultiplayer.isHost && window.CoopMultiplayer.runLaunched) {
        return null;
      }
      const type = forcedType || (Math.random() < 0.5 ? 'magnet' : 'turbo');
      const px = customPos ? customPos.x : (Math.random() - 0.5) * (WORLD_HALF * 1.75);
      const pz = customPos ? customPos.z : (Math.random() - 0.5) * (WORLD_HALF * 1.75);
      const py = getTerrainHeight(px, pz) + 1.45;

      const group = new THREE.Group();
      const color = type === 'magnet' ? 0x06b6d4 : 0xf97316;
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 16, 14),
        new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.42, roughness: 0.1 })
      );
      group.add(bubble);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.52, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 0.85, roughness: 0.2 })
      );
      group.add(core);

      group.position.set(px, py, pz);
      scene.add(group);

      const pNetId = forcedNetId || `pu-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
      powerupsList.push({
        netId: pNetId,
        type,
        mesh: group,
        x: px,
        y: py,
        z: pz,
        phase: Math.random() * Math.PI * 2
      });
    }

    let sharedParticleGeo = null;
    const particleMatCache = {};
    let sharedRingGeo = null;

    function createParticleBurst(x, y, z, colorHex, count = 12, speedScale = 1.0) {
      if (!scene) return;
      if (!sharedParticleGeo) {
        sharedParticleGeo = new THREE.SphereGeometry(0.18, 5, 5);
        sharedParticleGeo.userData = { shared: true };
      }
      let mat = particleMatCache[colorHex];
      if (!mat) {
        mat = new THREE.MeshBasicMaterial({ color: colorHex });
        mat.userData = { shared: true };
        particleMatCache[colorHex] = mat;
      }

      // Adaptive thinning when many particles are live so 3-Boss chaos stays silky smooth!
      const loadRatio = particlesList.length / MAX_PARTICLES;
      let spawnCount = loadRatio > 0.75 ? Math.max(1, Math.ceil(count * 0.35)) : (loadRatio > 0.45 ? Math.max(1, Math.ceil(count * 0.65)) : count);
      spawnCount = Math.min(spawnCount, 24);

      while (particlesList.length + spawnCount > MAX_PARTICLES && particlesList.length > 0) {
        const oldest = particlesList.shift();
        scene.remove(oldest.mesh);
      }

      for (let i = 0; i < spawnCount; i++) {
        const mesh = new THREE.Mesh(sharedParticleGeo, mat);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = (2.8 + Math.random() * 5.8) * speedScale;
        particlesList.push({
          mesh,
          vx: Math.cos(ang) * spd,
          vy: (3.2 + Math.random() * 5.2) * speedScale,
          vz: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.30,
          maxLife: 0.75
        });
      }
    }

    function createShockwaveRing(x, y, z, colorHex, maxRadius = 4.5) {
      if (!scene) return;
      if (!sharedRingGeo) {
        sharedRingGeo = new THREE.RingGeometry(0.45, 0.78, 18);
        sharedRingGeo.userData = { shared: true };
      }
      while (ringsList.length >= MAX_RINGS) {
        const old = ringsList.shift();
        scene.remove(old.mesh);
        if (old.mesh.material) old.mesh.material.dispose();
      }
      const ring = new THREE.Mesh(
        sharedRingGeo,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y, z);
      scene.add(ring);
      ringsList.push({ mesh: ring, age: 0, duration: 0.50, maxRadius });
    }

    const _popupProjVec = new THREE.Vector3();
    function spawnFloatingPopup(worldPos, text, color = '#fde047') {
      const container = document.getElementById('floating-container');
      if (!container || !camera) return;
      _popupProjVec.copy(worldPos).project(camera);
      const vec = _popupProjVec;
      if (vec.z > 1) return;
      const sx = (vec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-vec.y * 0.5 + 0.5) * window.innerHeight;

      while (container.children.length >= MAX_FLOATING_POPUPS) {
        container.firstElementChild.remove();
      }
      const el = document.createElement('div');
      el.className = 'floating-popup text-base sm:text-lg';
      el.style.left = `${sx}px`;
      el.style.top = `${sy}px`;
      el.style.color = color;
      el.textContent = text;
      container.appendChild(el);
      setTimeout(() => el.remove(), 980);
    }

    const CENTER_TOAST_KEYWORDS = [
      'WORLD EVENT', 'Next World Event', 'FINAL BOSS', 'RAID BOSS', 'AWAKENED', 'DESCENDED',
      'PHASE 2', 'PHASE 3', 'ATOMIC EXTINCTION', 'HEX TOTEM', 'SKY-STORM', 'SANCTUARY',
      'STORM REDIRECTED', 'INTERRUPTED', 'SHATTERED', 'DEFEATED', 'SLAIN', 'MIRRORED',
      'ALL 5 ELEMENTS', 'Level Up!', 'Dragon Awakening', 'BLESSING UNLOCKED',
      'healed allied Final Bosses'
    ];

    const URGENT_ALERT_KEYWORDS = [
      'WORLD EVENT', 'HEX TOTEM', 'ATOMIC EXTINCTION', 'SKY-STORM',
      'PHASE 2', 'PHASE 3', 'FINAL BOSS', 'RAID BOSS'
    ];

    function showToast(text, variant = 'info', forceCenter = false) {
      const msg = String(text || '');
      const isMajor = forceCenter || CENTER_TOAST_KEYWORDS.some((kw) => msg.includes(kw));
      const isUrgent = URGENT_ALERT_KEYWORDS.some((kw) => msg.includes(kw));
      const centerBox = document.getElementById('center-toast-container');

      if (isMajor && centerBox) {
        const el = document.createElement('div');
        const centerStyles = {
          info: 'bg-slate-900/95 text-sky-100 border-sky-400',
          success: 'bg-gradient-to-r from-emerald-900/96 via-teal-900/96 to-emerald-900/96 text-emerald-100 border-emerald-300',
          warn: 'bg-gradient-to-r from-rose-950/96 via-fuchsia-950/96 to-amber-950/96 text-yellow-100 border-yellow-300'
        };
        const glowCls = isUrgent ? 'toast-urgent-highlight px-5 py-3 text-sm sm:text-base border-[3px]' : 'px-4 py-2 text-xs sm:text-sm border-2';
        el.className = `toast-center ${glowCls} rounded-2xl font-display font-bold leading-snug text-center shadow-2xl max-w-full ${centerStyles[variant] || centerStyles.info}`;
        el.textContent = msg;
        centerBox.appendChild(el);
        while (centerBox.children.length > 2) centerBox.firstElementChild.remove();
        setTimeout(() => el.remove(), isUrgent ? 4400 : 3400);
        return;
      }

      const el = document.createElement('div');
      const styles = {
        info: 'bg-slate-900/82 text-white border-sky-400/90',
        success: 'bg-emerald-700/86 text-white border-emerald-200/90',
        warn: 'bg-rose-700/88 text-white border-amber-300/90'
      };
      el.className = `toast-compact px-2.5 py-1 rounded-xl border font-display font-bold text-[10.5px] sm:text-[11px] leading-snug text-right max-w-full ${styles[variant] || styles.info}`;
      el.textContent = msg;
      const container = document.getElementById('toast-container');
      container.appendChild(el);
      while (container.children.length > 2) container.firstElementChild.remove();
      setTimeout(() => el.remove(), 2350);
    }

