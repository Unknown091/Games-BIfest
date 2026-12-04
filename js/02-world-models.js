    'use strict';

    /* =========================================================================
       4. TERRAIN & PROCEDURAL 3D WORLD BUILDER
       ========================================================================= */
    function getTerrainHeight(x, z) {
      return (
        Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.15 +
        Math.sin(x * 0.09 + 1.2) * 0.35 +
        Math.cos(z * 0.085 - 0.7) * 0.35
      );
    }

    function createGrassTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, 0, 256, 256);

      // Soft grass color patches
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 4 + Math.random() * 14;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(34, 197, 94, 0.35)' : 'rgba(134, 239, 172, 0.35)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Warm sunlit grass highlights & soft moss variation
      for (let i = 0; i < 160; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        ctx.fillStyle = Math.random() > 0.4 ? 'rgba(187, 247, 208, 0.28)' : 'rgba(21, 128, 61, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, 2 + Math.random() * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle grass blades
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.30)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 240; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (Math.random() - 0.5) * 5, y - 7);
        ctx.stroke();
      }
      // Tiny meadow clover & sunlit daisy micro-specks
      for (let i = 0; i < 42; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.52)' : 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(32, 32);
      return tex;
    }

    function initThreeWorld() {
      const canvas = document.getElementById('game-canvas');
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x7dd3fc);
      scene.fog = new THREE.Fog(0x93c5fd, 135, 430);

      camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 580);

      const dpr = window.devicePixelRatio || 1;
      renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr <= 1.25, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(dpr, 1.2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      // Bright Cartoon Lighting
      const hemi = new THREE.HemisphereLight(0xfef9c3, 0x15803d, 0.78);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfffbeb, 1.05);
      sun.position.set(48, 72, 36);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 768;
      sun.shadow.mapSize.height = 768;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 270;
      const d = 112;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0006;
      scene.add(sun);

      buildArenaTerrainAndProps();
      buildSharedCoinAssets();
      buildPlayerModels();
      buildGodzillaModel();
      buildWitchModel();
      buildGhidorahModel();

      // Golden Light Beam for Dragon Transformation
      const beamGeo = new THREE.CylinderGeometry(2.6, 4.2, 48, 20, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide
      });
      transformBeamMesh = new THREE.Mesh(beamGeo, beamMat);
      transformBeamMesh.visible = false;
      scene.add(transformBeamMesh);

      window.addEventListener('resize', onWindowResize);
    }

    function onWindowResize() {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }

    let _arenaTerrainGroup = null;
    let _arenaPropsGroup = null;
    let _builtArenaHalf = null;

    function buildArenaTerrainAndProps() {
      if (!scene) return;
      if (_arenaTerrainGroup) {
        removeAndDispose(_arenaTerrainGroup);
        _arenaTerrainGroup = null;
      }
      if (_arenaPropsGroup) {
        removeAndDispose(_arenaPropsGroup);
        _arenaPropsGroup = null;
      }

      const half = WORLD_HALF;
      _builtArenaHalf = half;
      const span = half * 2;
      const groundSpan = Math.max(360, span + 180);

      const tGroup = new THREE.Group();
      tGroup.name = 'arenaTerrainGroup';
      const groundGeo = new THREE.PlaneGeometry(groundSpan, groundSpan, 64, 64);
      groundGeo.rotateX(-Math.PI / 2);
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        pos.setY(i, getTerrainHeight(vx, vz));
      }
      groundGeo.computeVertexNormals();

      const grassTex = createGrassTexture();
      const repeatTiles = Math.max(32, Math.round(groundSpan / 7.8));
      grassTex.repeat.set(repeatTiles, repeatTiles);
      const groundMat = new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.9,
        metalness: 0.02
      });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.receiveShadow = true;
      tGroup.add(ground);
      scene.add(tGroup);
      _arenaTerrainGroup = tGroup;

      buildEnvironmentProps();
    }

    function rebuildArenaWorldForCurrentScale() {
      if (!scene) return;
      if (_builtArenaHalf === WORLD_HALF && _arenaPropsGroup) return;
      buildArenaTerrainAndProps();
    }

    function buildEnvironmentProps() {
      const pGroup = new THREE.Group();
      pGroup.name = 'arenaPropsGroup';
      const half = WORLD_HALF;
      const propSpan = half * 2.18;
      const densityScale = Math.min(1.55, Math.pow(half / 98, 0.65));

      // 1. GOLDEN SKY SUN DISC & SOFT HALO (Scenic focal point above the meadow!)
      const sunGroup = new THREE.Group();
      const sunCore = new THREE.Mesh(
        new THREE.SphereGeometry(9.5, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      sunGroup.add(sunCore);
      const sunHalo = new THREE.Mesh(
        new THREE.SphereGeometry(14.5, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.24 })
      );
      sunGroup.add(sunHalo);
      sunGroup.position.set(115, 92, -135);
      pGroup.add(sunGroup);

      // 2. DISTANT SCENIC MOUNTAIN & HILL HORIZON RING (Outside playable fence, zero gameplay change!)
      const mountainMats = [
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.95, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.95, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92, flatShading: true })
      ];
      const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, flatShading: true });
      const peakGeo = new THREE.ConeGeometry(1.0, 1.0, 6);
      const capGeoPeak = new THREE.ConeGeometry(0.42, 0.36, 6);
      for (let m = 0; m < 28; m++) {
        const ang = (m / 28) * Math.PI * 2 + (m % 2) * 0.06;
        const h = 24 + (m % 5) * 11;
        const rad = 22 + (m % 4) * 7;
        // Exact ray distance to the SQUARE fence perimeter so ZERO mountains ever poke inside corners!
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const boxEdgeDist = half / Math.max(0.001, Math.max(Math.abs(cosA), Math.abs(sinA)));
        const dist = boxEdgeDist + rad + 30 + (m % 3) * 20;
        const mx = cosA * dist;
        const mz = sinA * dist;
        const mGroup = new THREE.Group();
        const peak = new THREE.Mesh(peakGeo, mountainMats[m % mountainMats.length]);
        peak.scale.set(rad, h, rad);
        peak.position.y = h * 0.44;
        mGroup.add(peak);
        if (h >= 44) {
          const cap = new THREE.Mesh(capGeoPeak, snowCapMat);
          cap.scale.set(rad, h, rad);
          cap.position.y = h * 0.77;
          mGroup.add(cap);
        }
        mGroup.position.set(mx, -2.5, mz);
        mGroup.rotation.y = m * 0.9;
        pGroup.add(mGroup);
      }

      // 3. COZY CENTER MEADOW FLAGSTONE STEPPING-STONE PLAZA (Ground-flush scenic landmark at spawn!)
      const stonePlazaMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88, flatShading: true });
      const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.90, flatShading: true });
      const centerMedallion = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.14, 16), stonePlazaMat);
      centerMedallion.position.set(0, getTerrainHeight(0, 0) + 0.03, 0);
      centerMedallion.receiveShadow = true;
      pGroup.add(centerMedallion);
      const centerRing = new THREE.Mesh(
        new THREE.RingGeometry(3.6, 4.1, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.set(0, getTerrainHeight(0, 0) + 0.11, 0);
      pGroup.add(centerRing);
      const stepStoneGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.12, 7);
      for (let dir = 0; dir < 4; dir++) {
        const a = dir * (Math.PI / 2);
        for (let st = 1; st <= 5; st++) {
          const sx = Math.cos(a) * (4.2 + st * 2.45) + (st % 2 === 0 ? 0.25 : -0.25) * Math.sin(a);
          const sz = Math.sin(a) * (4.2 + st * 2.45) + (st % 2 === 0 ? 0.25 : -0.25) * Math.cos(a);
          const stone = new THREE.Mesh(stepStoneGeo, st % 2 === 0 ? stonePlazaMat : stoneTrimMat);
          stone.scale.set(0.95, 1, 0.82);
          stone.position.set(sx, getTerrainHeight(sx, sz) + 0.02, sz);
          stone.rotation.y = st * 0.8 + dir;
          stone.receiveShadow = true;
          pGroup.add(stone);
        }
      }

      // 4. POLISHED WOODEN PERIMETER FENCES WITH POST CAPS & WARM GLOWING LANTERNS!
      const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
      const postCapMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
      const railMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });
      const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const lanternHaloMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35 });
      const postGeo = new THREE.BoxGeometry(0.68, 2.65, 0.68);
      const postCapGeo = new THREE.BoxGeometry(0.84, 0.20, 0.84);
      const lanternBodyGeo = new THREE.CylinderGeometry(0.24, 0.20, 0.46, 6);
      const lanternHaloGeo = new THREE.SphereGeometry(0.55, 8, 6);
      const railGeoX = new THREE.BoxGeometry(7.2, 0.34, 0.26);
      const railGeoZ = new THREE.BoxGeometry(0.26, 0.34, 7.2);

      for (let s = -half; s <= half; s += 7) {
        const isLanternPost = (Math.abs(s) === half) || (s % 28 === 0);
        const sides = [
          { x: s, z: -half, horiz: true },
          { x: s, z: half, horiz: true },
          { x: -half, z: s, horiz: false },
          { x: half, z: s, horiz: false }
        ];
        for (const p of sides) {
          const y = getTerrainHeight(p.x, p.z);
          const post = new THREE.Mesh(postGeo, postMat);
          post.position.set(p.x, y + 1.22, p.z);
          pGroup.add(post);

          const cap = new THREE.Mesh(postCapGeo, postCapMat);
          cap.position.set(p.x, y + 2.58, p.z);
          pGroup.add(cap);

          if (isLanternPost) {
            const lCore = new THREE.Mesh(lanternBodyGeo, lanternGlowMat);
            lCore.position.set(p.x, y + 2.94, p.z);
            pGroup.add(lCore);
            const lHalo = new THREE.Mesh(lanternHaloGeo, lanternHaloMat);
            lHalo.position.set(p.x, y + 2.94, p.z);
            pGroup.add(lHalo);
            const lRoof = new THREE.Mesh(postCapGeo, postCapMat);
            lRoof.scale.set(0.75, 0.7, 0.75);
            lRoof.position.set(p.x, y + 3.22, p.z);
            pGroup.add(lRoof);
          }

          if (s < half) {
            const rx = p.horiz ? p.x + 3.5 : p.x;
            const rz = p.horiz ? p.z : p.z + 3.5;
            const ry = getTerrainHeight(rx, rz);
            const rail1 = new THREE.Mesh(p.horiz ? railGeoX : railGeoZ, railMat);
            rail1.position.set(rx, ry + 1.88, rz);
            pGroup.add(rail1);
            const rail2 = new THREE.Mesh(p.horiz ? railGeoX : railGeoZ, railMat);
            rail2.position.set(rx, ry + 0.96, rz);
            pGroup.add(rail2);
          }
        }
      }

      // 5. POLISHED 3-TIER LOW-POLY TREES WITH ROOT FLARES (Scales with arena size!)
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
      const rootMat = new THREE.MeshStandardMaterial({ color: 0x5c2a0d, roughness: 0.92 });
      const trunkGeo = new THREE.CylinderGeometry(0.42, 0.74, 3.3, 7);
      const rootGeo = new THREE.ConeGeometry(1.15, 1.0, 6);
      const cone1Geo = new THREE.ConeGeometry(2.65, 3.4, 7);
      const cone2Geo = new THREE.ConeGeometry(2.05, 2.9, 7);
      const cone3Geo = new THREE.ConeGeometry(1.35, 2.3, 7);
      const leafMats = [
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 })
      ];
      const topLeafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.68 });
      const treeCount = Math.round(60 * densityScale);
      for (let i = 0; i < treeCount; i++) {
        let tx = (Math.random() - 0.5) * propSpan;
        let tz = (Math.random() - 0.5) * propSpan;
        if (Math.hypot(tx, tz) < 17) continue;
        if (Math.abs(tx) > half - 4 && Math.abs(tx) < half + 3) tx += Math.sign(tx) * 5;
        if (Math.abs(tz) > half - 4 && Math.abs(tz) < half + 3) tz += Math.sign(tz) * 5;

        const tree = new THREE.Group();
        const scale = 0.85 + Math.random() * 0.72;
        const root = new THREE.Mesh(rootGeo, rootMat);
        root.position.y = 0.45;
        tree.add(root);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.65;
        tree.add(trunk);

        const lMat = leafMats[i % leafMats.length];
        const cone1 = new THREE.Mesh(cone1Geo, lMat);
        cone1.position.y = 3.9;
        if (half <= 110) cone1.castShadow = true;
        tree.add(cone1);

        const cone2 = new THREE.Mesh(cone2Geo, lMat);
        cone2.position.y = 5.6;
        cone2.rotation.y = 0.45;
        tree.add(cone2);

        const cone3 = new THREE.Mesh(cone3Geo, i % 2 === 0 ? topLeafMat : lMat);
        cone3.position.y = 7.1;
        cone3.rotation.y = 0.9;
        tree.add(cone3);

        tree.scale.setScalar(scale);
        tree.position.set(tx, getTerrainHeight(tx, tz) - 0.15, tz);
        pGroup.add(tree);
      }

      // 6. LUSH MEADOW BUSHES (Soft organic shrub clusters!)
      const bushGeo = new THREE.DodecahedronGeometry(0.95, 0);
      const berryGeo = new THREE.SphereGeometry(0.14, 5, 5);
      const berryMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.25, roughness: 0.35 });
      const bushCount = Math.round(34 * densityScale);
      for (let i = 0; i < bushCount; i++) {
        const bx = (Math.random() - 0.5) * (half * 1.88);
        const bz = (Math.random() - 0.5) * (half * 1.88);
        if (Math.hypot(bx, bz) < 14) continue;
        const bush = new THREE.Group();
        const bMat = leafMats[i % leafMats.length];
        for (let p = 0; p < 3; p++) {
          const puff = new THREE.Mesh(bushGeo, p === 2 ? topLeafMat : bMat);
          const sc = p === 0 ? 1.0 : (0.72 + (p % 2) * 0.15);
          puff.scale.set(sc * 1.15, sc * 0.78, sc);
          puff.position.set((p - 1) * 0.65, 0.45 + (p === 1 ? 0.15 : 0), (p % 2 === 0 ? 0.22 : -0.22));
          bush.add(puff);
        }
        if (i % 3 === 0) {
          for (let br = 0; br < 3; br++) {
            const berry = new THREE.Mesh(berryGeo, berryMat);
            berry.position.set((br - 1) * 0.48, 0.78 + (br % 2) * 0.16, 0.62);
            bush.add(berry);
          }
        }
        bush.scale.setScalar(0.75 + Math.random() * 0.55);
        bush.position.set(bx, getTerrainHeight(bx, bz) - 0.05, bz);
        bush.rotation.y = Math.random() * Math.PI * 2;
        pGroup.add(bush);
      }

      // 7. COLORFUL SPOTTED 3D MUSHROOMS WITH GILL RING
      const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.62 });
      const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
      const stemGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.92, 8);
      const capGeo = new THREE.SphereGeometry(0.78, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
      const spotGeo = new THREE.SphereGeometry(0.13, 5, 5);
      const capMats = [0xef4444, 0xec4899, 0xa855f7, 0xf97316, 0x3b82f6].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42 })
      );
      const mushCount = Math.round(42 * densityScale);
      for (let i = 0; i < mushCount; i++) {
        const mx = (Math.random() - 0.5) * (half * 1.85);
        const mz = (Math.random() - 0.5) * (half * 1.85);
        if (Math.hypot(mx, mz) < 10) continue;

        const mush = new THREE.Group();
        const sc = 0.65 + Math.random() * 0.75;
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.y = 0.45;
        mush.add(stem);

        const cap = new THREE.Mesh(capGeo, capMats[i % capMats.length]);
        cap.position.y = 0.82;
        mush.add(cap);

        for (let s = 0; s < 5; s++) {
          const ang = (s / 5) * Math.PI * 2 + 0.3;
          const spot = new THREE.Mesh(spotGeo, spotMat);
          spot.position.set(Math.cos(ang) * 0.54, 1.20, Math.sin(ang) * 0.54);
          mush.add(spot);
        }

        mush.scale.setScalar(sc);
        mush.position.set(mx, getTerrainHeight(mx, mz) - 0.05, mz);
        pGroup.add(mush);
      }

      // 8. DETAILED 3D WILDFLOWERS (Stems + Blossom Petals + Sunny Golden Centers!)
      const flStemGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.52, 5);
      const flStemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
      const flCenterGeo = new THREE.SphereGeometry(0.14, 6, 6);
      const flCenterMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.3 });
      const flPetalGeo = new THREE.SphereGeometry(0.16, 6, 5);
      const flowerMats = [0xf472b6, 0xfacc15, 0x60a5fa, 0xfb923c, 0xffffff, 0xc084fc].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })
      );
      const flCount = Math.round(76 * densityScale);
      for (let i = 0; i < flCount; i++) {
        const fx = (Math.random() - 0.5) * (half * 1.9);
        const fz = (Math.random() - 0.5) * (half * 1.9);
        if (Math.hypot(fx, fz) < 6) continue;
        const fy = getTerrainHeight(fx, fz);

        const fl = new THREE.Group();
        const st = new THREE.Mesh(flStemGeo, flStemMat);
        st.position.y = 0.25;
        fl.add(st);
        const ctr = new THREE.Mesh(flCenterGeo, flCenterMat);
        ctr.position.y = 0.52;
        fl.add(ctr);
        const pMat = flowerMats[i % flowerMats.length];
        for (let p = 0; p < 4; p++) {
          const pa = (p / 4) * Math.PI * 2;
          const pet = new THREE.Mesh(flPetalGeo, pMat);
          pet.scale.set(1.2, 0.5, 0.9);
          pet.position.set(Math.cos(pa) * 0.19, 0.50, Math.sin(pa) * 0.19);
          fl.add(pet);
        }
        fl.position.set(fx, fy, fz);
        fl.rotation.y = Math.random() * Math.PI;
        pGroup.add(fl);
      }

      // 9. MOSS-ACCENTED SCENIC BOULDERS
      const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.90, flatShading: true });
      const rockDarkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, flatShading: true });
      const mossCapGeo = new THREE.SphereGeometry(0.72, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.45);
      const rockCount = Math.round(30 * densityScale);
      for (let i = 0; i < rockCount; i++) {
        const rx = (Math.random() - 0.5) * (half * 1.85);
        const rz = (Math.random() - 0.5) * (half * 1.85);
        if (Math.hypot(rx, rz) < 13) continue;
        const rSc = 0.72 + Math.random() * 0.95;
        const rGroup = new THREE.Group();
        const rock = new THREE.Mesh(rockGeo, i % 2 === 0 ? rockMat : rockDarkMat);
        rock.scale.set(1.25 * rSc, 0.74 * rSc, 1.02 * rSc);
        rock.rotation.set(Math.random() * 0.4, Math.random(), Math.random() * 0.4);
        rock.receiveShadow = true;
        rGroup.add(rock);
        if (i % 2 === 0) {
          const moss = new THREE.Mesh(mossCapGeo, leafMats[1]);
          moss.scale.set(1.25 * rSc, 0.42 * rSc, 1.05 * rSc);
          moss.position.y = 0.46 * rSc;
          rGroup.add(moss);
        }
        rGroup.position.set(rx, getTerrainHeight(rx, rz) + 0.32 * rSc, rz);
        pGroup.add(rGroup);
      }

      // 10. FLUFFY DRIFTING CLOUDS (Shared Sphere Geometry!)
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
      const cloudPuffGeo = new THREE.SphereGeometry(2.8, 8, 6);
      cloudsList.length = 0;
      for (let i = 0; i < 20; i++) {
        const cloud = new THREE.Group();
        const puffs = 3 + (i % 3);
        for (let p = 0; p < puffs; p++) {
          const sphere = new THREE.Mesh(cloudPuffGeo, cloudMat);
          sphere.scale.setScalar(0.85 + (p % 2) * 0.35);
          sphere.position.set((p - puffs / 2) * 2.5, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.6);
          cloud.add(sphere);
        }
        cloud.position.set((Math.random() - 0.5) * (propSpan + 60), 29 + Math.random() * 14, (Math.random() - 0.5) * (propSpan + 60));
        cloud.userData.speed = 0.8 + Math.random() * 1.2;
        pGroup.add(cloud);
        cloudsList.push(cloud);
      }

      // 11. SCENIC DRIFTING MEADOW FIREFLIES / SUN-MOTES (Pure atmospheric polish!)
      const fireflyGeo = new THREE.SphereGeometry(0.14, 6, 5);
      const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.82 });
      ambientFirefliesList.length = 0;
      const ffCount = Math.round(32 * densityScale);
      for (let f = 0; f < ffCount; f++) {
        const fx = (Math.random() - 0.5) * (half * 1.7);
        const fz = (Math.random() - 0.5) * (half * 1.7);
        const fy = getTerrainHeight(fx, fz) + 1.6 + Math.random() * 4.2;
        const mote = new THREE.Mesh(fireflyGeo, fireflyMat);
        mote.position.set(fx, fy, fz);
        pGroup.add(mote);
        ambientFirefliesList.push({
          mesh: mote,
          baseX: fx,
          baseY: fy,
          baseZ: fz,
          phase: Math.random() * Math.PI * 2,
          orbitR: 1.4 + Math.random() * 2.6,
          speed: 0.55 + Math.random() * 0.75
        });
      }

      scene.add(pGroup);
      _arenaPropsGroup = pGroup;
    }

    function buildSharedCoinAssets() {
      coinGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.2, 18);
      coinGeo.rotateX(Math.PI / 2);
      coinMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        metalness: 0.65,
        roughness: 0.2
      });
      coinInnerGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.23, 12);
      coinInnerGeo.rotateX(Math.PI / 2);
      coinInnerMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.25
      });

      bigCoinGeo = new THREE.CylinderGeometry(1.45, 1.45, 0.36, 22);
      bigCoinGeo.rotateX(Math.PI / 2);
      bigCoinMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xea580c,
        emissiveIntensity: 0.48,
        metalness: 0.78,
        roughness: 0.16
      });
      bigCoinCoreGeo = new THREE.OctahedronGeometry(0.62, 0);
      bigCoinCoreMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        metalness: 0.4,
        roughness: 0.12
      });
      bigCoinHaloGeo = new THREE.RingGeometry(1.5, 2.05, 18);
      bigCoinHaloMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      });
      // Shared Spawnable Map Blue Diamond Assets (Faceted Sapphire-Cyan Crystal + Glowing Halo)
      mapDiamondGeo = new THREE.OctahedronGeometry(1.12, 0);
      mapDiamondGeo.scale(0.86, 1.38, 0.86);
      mapDiamondMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.72,
        metalness: 0.55,
        roughness: 0.10
      });
      mapDiamondHaloGeo = new THREE.RingGeometry(1.25, 1.75, 16);
      mapDiamondHaloMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
      });

      // Tag shared assets so disposeObject3D() never disposes reusable GPU buffers!
      [
        coinGeo, coinMat, coinInnerGeo, coinInnerMat,
        bigCoinGeo, bigCoinMat, bigCoinCoreGeo, bigCoinCoreMat, bigCoinHaloGeo, bigCoinHaloMat,
        mapDiamondGeo, mapDiamondMat, mapDiamondHaloGeo, mapDiamondHaloMat
      ].forEach((a) => {
        if (a) a.userData = Object.assign(a.userData || {}, { shared: true });
      });
    }

    /* =========================================================================
       5. PLAYER MODELS: CUTE WORM (WITH LEAF SPROUT) & MIGHTY 3D DRAGON
       ========================================================================= */
    function createCuteWormModel() {
      // Reusable authentic 6-segment cute pink Worm (shared identically by Solo & Co-op Teammates!)
      const worm = new THREE.Group();
      const segColors = [0xf472b6, 0xfb7185, 0xfda4af, 0xf472b6, 0xfb7185, 0xfda4af];
      const segRadii = [0.85, 0.76, 0.70, 0.63, 0.55, 0.44];
      const segments = [];

      for (let i = 0; i < segRadii.length; i++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(segRadii[i], 16, 14),
          new THREE.MeshStandardMaterial({ color: segColors[i], roughness: 0.38, metalness: 0.05 })
        );
        seg.castShadow = true;
        seg.position.set(0, segRadii[i], -i * 0.92);
        worm.add(seg);
        segments.push(seg);
      }

      // Cute Eyes, Pupils & Rosy Cheeks attached to Head Segment
      const head = segments[0];
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 });

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), whiteMat);
        eye.position.set(side * 0.36, 0.24, 0.68);
        head.add(eye);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), darkMat);
        pupil.position.set(side * 0.38, 0.25, 0.86);
        head.add(pupil);

        // Sparkling Anime Eye Catchlight!
        const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        sparkle.position.set(side * 0.34, 0.31, 0.96);
        head.add(sparkle);

        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), cheekMat);
        cheek.scale.set(1.25, 0.68, 0.6);
        cheek.position.set(side * 0.52, -0.04, 0.64);
        head.add(cheek);
      }

      // Cute Happy Smiling Curve on Worm Face
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.032, 6, 12, Math.PI),
        darkMat
      );
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.01, 0.82);
      head.add(smile);

      // Subtle Glossy Dorsal Spots along Worm Body Segments
      const spotDotMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, emissive: 0xf472b6, emissiveIntensity: 0.18, roughness: 0.3 });
      for (let i = 1; i < segments.length; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(segRadii[i] * 0.28, 8, 8), spotDotMat);
        dot.scale.set(1.1, 0.45, 1.2);
        dot.position.set(0, segRadii[i] * 0.92, 0);
        segments[i].add(dot);
      }

      // Bobbing Green Leaf Sprout on Head + Glowing Morning Dewdrop!
      const sprout = new THREE.Group();
      sprout.position.set(0, 0.78, 0.05);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.07, 0.58, 8),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
      );
      stem.position.y = 0.26;
      sprout.add(stem);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x15803d, emissiveIntensity: 0.24, roughness: 0.35 });
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), leafMat);
        leaf.scale.set(1.4, 0.32, 0.75);
        leaf.position.set(side * 0.28, 0.54, 0);
        leaf.rotation.z = side * 0.42;
        sprout.add(leaf);
      }
      const dewdrop = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
      );
      dewdrop.position.set(0.36, 0.64, 0.08);
      sprout.add(dewdrop);
      head.add(sprout);

      // Ground Contact Shadow Disc beneath the Worm
      const wormShadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.55, 18),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false })
      );
      wormShadow.rotation.x = -Math.PI / 2;
      wormShadow.scale.set(1.0, 2.35, 1.0);
      wormShadow.position.set(0, 0.06, -2.1);
      wormShadow.name = 'wormShadow';
      worm.add(wormShadow);

      // Electric Overcharge Aura Ring (visible during ⚡ buff)
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(1.85, 0.12, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = 0.75;
      aura.visible = false;
      worm.add(aura);

      return { group: worm, segments, sproutGroup: sprout, electricAura: aura };
    }

    function buildPlayerModels() {
      // --- CUTE SEGMENTED WORM ---
      const builtWorm = createCuteWormModel();
      player.wormSegments = builtWorm.segments;
      player.sproutGroup = builtWorm.sproutGroup;
      player.electricAura = builtWorm.electricAura;
      player.wormGroup = builtWorm.group;
      scene.add(builtWorm.group);

      // --- FIERCE 3D DRAGON + 5 ELEMENTAL DRAGON FORMS (LAZY-CACHED) ---
      player.dragonModels = {};
      player.activeDragonKey = null;
      syncDragonElementModel(null);
    }

    const DRAGON_ELEMENT_THEMES = {
      default: {
        scale: 0x059669, scaleEmissive: 0x064e3b, scaleDark: 0x047857,
        belly: 0xfde047, horn: 0xf59e0b, claw: 0x1e293b,
        wingMembrane: 0xea580c, wingEmissive: 0x9a3412,
        eye: 0xfef08a, accent: 0xfacc15, particleHex: 0x34d399
      },
      fire: {
        scale: 0x1c1917, scaleEmissive: 0x7f1d1d, scaleDark: 0x450a0a,
        belly: 0xf97316, horn: 0xef4444, claw: 0x0c0a09,
        wingMembrane: 0xdc2626, wingEmissive: 0xf97316,
        eye: 0xfef08a, accent: 0xfb923c, particleHex: 0xf97316
      },
      water: {
        scale: 0x0369a1, scaleEmissive: 0x0c4a6e, scaleDark: 0x075985,
        belly: 0xbae6fd, horn: 0x7dd3fc, claw: 0x082f49,
        wingMembrane: 0x0ea5e9, wingEmissive: 0x0284c7,
        eye: 0xe0f2fe, accent: 0x38bdf8, particleHex: 0x38bdf8
      },
      wind: {
        scale: 0x047857, scaleEmissive: 0x065f46, scaleDark: 0x0f766e,
        belly: 0xd1fae5, horn: 0xe2e8f0, claw: 0x134e4a,
        wingMembrane: 0x34d399, wingEmissive: 0x059669,
        eye: 0xecfdf5, accent: 0xa7f3d0, particleHex: 0x34d399
      },
      earth: {
        scale: 0x57534e, scaleEmissive: 0x292524, scaleDark: 0x44403c,
        belly: 0xd97706, horn: 0xf59e0b, claw: 0x1c1917,
        wingMembrane: 0x92400e, wingEmissive: 0x78350f,
        eye: 0xfde68a, accent: 0xfbbf24, particleHex: 0xf59e0b
      },
      lightning: {
        scale: 0x312e81, scaleEmissive: 0x1e1b4b, scaleDark: 0x1e1b4b,
        belly: 0xfde047, horn: 0xfacc15, claw: 0x0f172a,
        wingMembrane: 0x6366f1, wingEmissive: 0x4f46e5,
        eye: 0xfef9c3, accent: 0xfacc15, particleHex: 0xfacc15
      },
      darkness: {
        scale: 0x09090b, scaleEmissive: 0x3b0764, scaleDark: 0x18181b,
        belly: 0x9333ea, horn: 0xe11d48, claw: 0x020617,
        wingMembrane: 0x581c87, wingEmissive: 0xbe123c,
        eye: 0xf43f5e, accent: 0xc084fc, particleHex: 0xa855f7
      },
      light: {
        scale: 0xf8fafc, scaleEmissive: 0xfde047, scaleDark: 0xe0f2fe,
        belly: 0xfef08a, horn: 0xf59e0b, claw: 0x7dd3fc,
        wingMembrane: 0xfde047, wingEmissive: 0xf59e0b,
        eye: 0x38bdf8, accent: 0xfef08a, particleHex: 0xfef08a
      },
      galaxy: {
        scale: 0x1e1b4b, scaleEmissive: 0x6d28d9, scaleDark: 0x0f172a,
        belly: 0x67e8f9, horn: 0xfde047, claw: 0xe879f9,
        wingMembrane: 0xa21caf, wingEmissive: 0x06b6d4,
        eye: 0xfef08a, accent: 0x38bdf8, particleHex: 0xe879f9
      }
    };

    function createFierceDragonModel(elementKey = 'default') {
      const th = DRAGON_ELEMENT_THEMES[elementKey] || DRAGON_ELEMENT_THEMES.default;
      const dragon = new THREE.Group();

      const scaleMat = new THREE.MeshStandardMaterial({
        color: th.scale, emissive: th.scaleEmissive, emissiveIntensity: 0.28,
        roughness: elementKey === 'earth' ? 0.72 : 0.30,
        metalness: elementKey === 'water' ? 0.32 : 0.28,
        flatShading: elementKey === 'earth'
      });
      const darkScaleMat = new THREE.MeshStandardMaterial({
        color: th.scaleDark, emissive: th.scaleEmissive, emissiveIntensity: 0.22,
        roughness: 0.35, metalness: 0.35
      });
      const bellyMat = new THREE.MeshStandardMaterial({
        color: th.belly, emissive: th.belly,
        emissiveIntensity: ['fire', 'lightning', 'darkness', 'light', 'galaxy'].includes(elementKey) ? 0.60 : 0.16,
        roughness: 0.26, metalness: (elementKey === 'light' || elementKey === 'galaxy') ? 0.48 : 0.22
      });
      const hornMat = new THREE.MeshStandardMaterial({
        color: th.horn, emissive: th.horn,
        emissiveIntensity: ['fire', 'lightning', 'darkness', 'light', 'galaxy'].includes(elementKey) ? 0.68 : 0.18,
        metalness: 0.64, roughness: 0.18
      });
      const clawMat = new THREE.MeshStandardMaterial({ color: th.claw, metalness: 0.65, roughness: 0.25 });
      const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15, metalness: 0.1 });
      const eyeGlowMat = new THREE.MeshBasicMaterial({ color: th.eye });
      const accentGlowMat = new THREE.MeshStandardMaterial({
        color: th.accent, emissive: th.accent, emissiveIntensity: 0.85, roughness: 0.18
      });
      const wingMemMat = new THREE.MeshStandardMaterial({
        color: th.wingMembrane, emissive: th.wingEmissive, emissiveIntensity: 0.38,
        side: THREE.DoubleSide, roughness: 0.28,
        transparent: elementKey === 'water' || elementKey === 'wind',
        opacity: elementKey === 'water' ? 0.82 : (elementKey === 'wind' ? 0.88 : 1.0)
      });

      // 1. MUSCULAR SCULPTED CHEST, TAPERED ABDOMEN & SEGMENTED BELLY PLATES
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 2.8, 8), scaleMat);
      chest.rotation.x = Math.PI / 2;
      chest.scale.set(1.06, 1.0, 0.92);
      chest.position.set(0, 2.55, 0.65);
      chest.castShadow = true;
      dragon.add(chest);

      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.15, 2.2, 8), scaleMat);
      waist.rotation.x = Math.PI / 2;
      waist.position.set(0, 2.38, -1.35);
      waist.castShadow = true;
      dragon.add(waist);

      // Shoulder Armor Plates
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), darkScaleMat);
        shoulder.scale.set(1.0, 0.85, 1.25);
        shoulder.position.set(side * 1.15, 2.85, 1.15);
        shoulder.castShadow = true;
        dragon.add(shoulder);
      }

      // Armored Belly Ribs + Glowing Elemental Heart Core Gem on Upper Chest!
      for (let b = 0; b < 5; b++) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(1.55 - b * 0.12, 0.28, 0.72), bellyMat);
        plate.position.set(0, 1.56 - b * 0.03, 1.45 - b * 0.82);
        plate.rotation.x = 0.08;
        dragon.add(plate);
      }
      const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), accentGlowMat);
      chestGem.scale.set(0.95, 1.25, 0.55);
      chestGem.position.set(0, 2.28, 2.02);
      dragon.add(chestGem);

      // Soft Aerial Ground Shadow Projection under the Dragon
      const dragonShadow = new THREE.Mesh(
        new THREE.CircleGeometry(3.2, 20),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })
      );
      dragonShadow.rotation.x = -Math.PI / 2;
      dragonShadow.position.set(0, -1.45, -0.35);
      dragonShadow.name = 'dragonShadow';
      dragon.add(dragonShadow);

      // Dorsal Back Ridge Spines
      for (let s = 0; s < 6; s++) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.24 - s * 0.015, 1.05 - s * 0.05, 5), hornMat);
        spine.position.set(0, 3.68 - s * 0.08, 1.45 - s * 0.72);
        spine.rotation.x = -0.58;
        spine.castShadow = true;
        dragon.add(spine);
      }

      // 2. S-CURVED MUSCULAR NECK
      const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.94, 1.9, 8), scaleMat);
      neckLower.position.set(0, 3.35, 2.25);
      neckLower.rotation.x = 0.68;
      neckLower.castShadow = true;
      dragon.add(neckLower);

      const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 1.5, 8), scaleMat);
      neckUpper.position.set(0, 4.18, 2.95);
      neckUpper.rotation.x = 1.05;
      neckUpper.castShadow = true;
      dragon.add(neckUpper);

      for (let ns = 0; ns < 3; ns++) {
        const nSpine = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 5), hornMat);
        nSpine.position.set(0, 3.75 + ns * 0.36, 1.92 + ns * 0.42);
        nSpine.rotation.x = -0.82;
        dragon.add(nSpine);
      }

      // 3. FIERCE ANGULAR DRAGON SKULL, BROW RIDGES, FANGS & ARTICULATED LOWER JAW
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 4.35, 3.65);

      const cranium = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.08, 1.65), scaleMat);
      cranium.castShadow = true;
      headGroup.add(cranium);

      const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.62, 1.52), scaleMat);
      upperSnout.position.set(0, -0.08, 1.38);
      upperSnout.castShadow = true;
      headGroup.add(upperSnout);

      const snoutBridge = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.45, 4), darkScaleMat);
      snoutBridge.rotation.x = Math.PI / 2;
      snoutBridge.rotation.y = Math.PI / 4;
      snoutBridge.position.set(0, 0.28, 1.32);
      headGroup.add(snoutBridge);

      // Glowing Nostril Ember Vents on Snout Tip
      for (const side of [-1, 1]) {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.10, 6, 6), eyeGlowMat);
        nostril.position.set(side * 0.34, 0.12, 2.08);
        headGroup.add(nostril);
      }

      for (const side of [-1, 1]) {
        const fangFront = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 5), fangMat);
        fangFront.rotation.x = Math.PI;
        fangFront.position.set(side * 0.42, -0.50, 1.92);
        headGroup.add(fangFront);

        const fangMid = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 5), fangMat);
        fangMid.rotation.x = Math.PI;
        fangMid.position.set(side * 0.46, -0.45, 1.35);
        headGroup.add(fangMid);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.20, 0.72), darkScaleMat);
        brow.position.set(side * 0.66, 0.44, 0.45);
        brow.rotation.z = -side * 0.36;
        brow.rotation.y = side * 0.22;
        headGroup.add(brow);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), eyeGlowMat);
        eye.scale.set(0.65, 0.58, 1.25);
        eye.position.set(side * 0.74, 0.24, 0.48);
        headGroup.add(eye);

        const hornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 6), hornMat);
        hornBase.position.set(side * 0.58, 0.78, -0.48);
        hornBase.rotation.x = -0.92;
        hornBase.rotation.z = -side * 0.28;
        headGroup.add(hornBase);

        const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.25, 6), hornMat);
        hornTip.position.set(side * 0.82, 1.26, -1.42);
        hornTip.rotation.x = -1.25;
        hornTip.rotation.z = -side * 0.22;
        headGroup.add(hornTip);

        const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 5), hornMat);
        cheekSpike.position.set(side * 0.86, -0.18, -0.45);
        cheekSpike.rotation.x = -1.35;
        cheekSpike.rotation.z = -side * 0.52;
        headGroup.add(cheekSpike);
      }

      // Articulated Roaring Lower Jaw
      const jawPivot = new THREE.Group();
      jawPivot.position.set(0, -0.36, 0.35);
      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.34, 1.62), bellyMat);
      lowerJaw.position.set(0, -0.10, 0.82);
      jawPivot.add(lowerJaw);

      const chinSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 5), hornMat);
      chinSpike.rotation.x = Math.PI - 0.45;
      chinSpike.position.set(0, -0.32, 1.25);
      jawPivot.add(chinSpike);

      for (const side of [-1, 1]) {
        const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 5), fangMat);
        lFang.position.set(side * 0.36, 0.16, 1.38);
        jawPivot.add(lFang);
      }
      jawPivot.rotation.x = 0.16;
      headGroup.add(jawPivot);

      // Glowing Mouth Charge Orb (animates during [Q], [E] & [R] skills!)
      const mouthOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 12, 12),
        new THREE.MeshBasicMaterial({ color: th.eye, transparent: true, opacity: 0.92 })
      );
      mouthOrb.position.set(0, -0.22, 1.95);
      mouthOrb.visible = false;
      headGroup.add(mouthOrb);

      dragon.add(headGroup);

      // 4. CLAWED FORELIMBS & HIND LEGS (TUCKED IN FLIGHT)
      for (const side of [-1, 1]) {
        const foreArm = new THREE.Group();
        foreArm.position.set(side * 1.18, 2.05, 1.25);
        const upperF = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.35, 7), scaleMat);
        upperF.rotation.x = 0.55;
        upperF.position.set(0, -0.45, 0.28);
        foreArm.add(upperF);
        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.58, 5), clawMat);
          claw.rotation.x = Math.PI - 0.55;
          claw.position.set(c * 0.18, -1.08, 0.72);
          foreArm.add(claw);
        }
        dragon.add(foreArm);

        const hindLeg = new THREE.Group();
        hindLeg.position.set(side * 1.05, 1.95, -1.55);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.55, 7), scaleMat);
        thigh.rotation.x = -0.48;
        thigh.position.set(0, -0.52, -0.25);
        hindLeg.add(thigh);
        for (let c = -1; c <= 1; c++) {
          const hClaw = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.60, 5), clawMat);
          hClaw.rotation.x = Math.PI - 0.25;
          hClaw.position.set(c * 0.18, -1.22, -0.52);
          hindLeg.add(hClaw);
        }
        dragon.add(hindLeg);
      }

      // 5. DUAL-JOINTED BAT-LIKE DRAGON WINGS (WING BONES, ELBOW TALONS & SWEPT MEMBRANES)
      const wings = [];
      for (const side of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(side * 1.12, 3.12, 0.75);

        const armBone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 3.1, 7), darkScaleMat);
        armBone.rotation.z = side * Math.PI / 2;
        armBone.position.set(side * 1.5, 0.08, 0.35);
        armBone.castShadow = true;
        wingPivot.add(armBone);

        const elbowClaw = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.85, 5), hornMat);
        elbowClaw.rotation.x = Math.PI / 2 - 0.35;
        elbowClaw.position.set(side * 2.95, 0.16, 0.78);
        wingPivot.add(elbowClaw);

        const innerMem = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.10, 2.75), wingMemMat);
        innerMem.position.set(side * 1.52, 0, -0.82);
        innerMem.castShadow = true;
        wingPivot.add(innerMem);

        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 2.95, 0.06, 0.32);

        const outerMem = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.15, 3), wingMemMat);
        outerMem.scale.set(0.14, 1.0, 1.15);
        outerMem.rotation.z = -side * Math.PI / 2;
        outerMem.position.set(side * 2.02, 0, -1.05);
        outerMem.castShadow = true;
        outerPivot.add(outerMem);

        for (let r = 0; r < 3; r++) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 3.85 - r * 0.45, 5), darkScaleMat);
          rib.rotation.z = side * Math.PI / 2;
          rib.rotation.y = side * (0.14 + r * 0.36);
          rib.position.set(side * (1.75 - r * 0.32), 0.04, -0.35 - r * 0.85);
          outerPivot.add(rib);
        }

        if (elementKey === 'wind') {
          const aeroBlade = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.75), accentGlowMat);
          aeroBlade.position.set(side * 1.75, 0.12, 0.35);
          aeroBlade.rotation.y = -side * 0.18;
          outerPivot.add(aeroBlade);
        }

        wingPivot.add(outerPivot);
        dragon.add(wingPivot);
        wings.push({ pivot: wingPivot, outerPivot, side });
      }

      // 6. MULTI-SEGMENT WHIP TAIL WITH ELEMENTAL TAIL WEAPON
      const tailSegments = [];
      for (let t = 0; t < 6; t++) {
        const segGroup = new THREE.Group();
        const radius = 0.72 - t * 0.095;
        const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius, 1.15, 8), scaleMat);
        segMesh.rotation.x = Math.PI / 2;
        segMesh.castShadow = true;
        segGroup.add(segMesh);

        const tSpine = new THREE.Mesh(new THREE.ConeGeometry(0.18 - t * 0.018, 0.72 - t * 0.06, 5), hornMat);
        tSpine.position.set(0, radius + 0.16, 0);
        tSpine.rotation.x = -0.5;
        segGroup.add(tSpine);

        if (t === 5) {
          if (elementKey === 'earth') {
            const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), accentGlowMat);
            mace.position.set(0, 0, -0.78);
            segGroup.add(mace);
          } else if (elementKey === 'water') {
            const finC = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65, 4), accentGlowMat);
            finC.rotation.x = -Math.PI / 2;
            finC.scale.set(1.8, 1.0, 0.25);
            finC.position.set(0, 0, -1.05);
            segGroup.add(finC);
          } else if (elementKey === 'lightning') {
            for (const side of [-1, 1]) {
              const prong = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.55, 4), accentGlowMat);
              prong.rotation.x = -Math.PI / 2;
              prong.rotation.z = side * 0.35;
              prong.position.set(side * 0.36, 0, -1.05);
              segGroup.add(prong);
            }
          } else if (elementKey === 'darkness') {
            // Abyssal Scythe Blade + Mini Void Core at tail tip
            const scythe = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.14, 6, 14, Math.PI * 1.15), hornMat);
            scythe.rotation.y = Math.PI / 2;
            scythe.position.set(0, 0.15, -1.05);
            segGroup.add(scythe);
            const vCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshBasicMaterial({ color: 0x020617 }));
            vCore.position.set(0, 0.15, -1.05);
            segGroup.add(vCore);
          } else if (elementKey === 'light') {
            // Radiant Solar Star-Spear Tail Fin
            const starTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), accentGlowMat);
            starTip.scale.set(0.75, 0.75, 2.2);
            starTip.position.set(0, 0, -1.25);
            segGroup.add(starTip);
            const tHalo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 6, 18), hornMat);
            tHalo.position.set(0, 0, -1.15);
            segGroup.add(tHalo);
          } else if (elementKey === 'galaxy') {
            // Transcendent Cosmic Comet-Star Tail Fin with Twin Orbital Rings!
            const cometCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            cometCore.scale.set(0.85, 0.85, 2.4);
            cometCore.position.set(0, 0, -1.35);
            segGroup.add(cometCore);
            const ringG1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 6, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            ringG1.position.set(0, 0, -1.20);
            ringG1.rotation.x = Math.PI / 4;
            segGroup.add(ringG1);
            const ringG2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 6, 20), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
            ringG2.position.set(0, 0, -1.20);
            ringG2.rotation.y = Math.PI / 3;
            segGroup.add(ringG2);
          } else {
            const spade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.55, 4), hornMat);
            spade.rotation.x = -Math.PI / 2;
            spade.scale.set(1.35, 1.0, 0.25);
            spade.position.set(0, 0, -1.02);
            segGroup.add(spade);
          }
        }

        segGroup.position.set(0, 2.28 - t * 0.08, -2.55 - t * 0.98);
        dragon.add(segGroup);
        tailSegments.push(segGroup);
      }

      // 7. DISTINCT ELEMENTAL 3D SILHOUETTE & ANIMATED VFX RIGS
      const elementRig = new THREE.Group();
      elementRig.name = 'dragonElementRig';

      if (elementKey === 'fire') {
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 });
        const coreFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
        const crown = new THREE.Group();
        crown.name = 'elAnimA';
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 5), f % 2 === 0 ? flameMat : coreFlameMat);
          tongue.position.set(Math.cos(ang) * 0.55, 5.45 + (f % 2) * 0.22, 3.35 + Math.sin(ang) * 0.55);
          crown.add(tongue);
        }
        elementRig.add(crown);

        const emberRing = new THREE.Group();
        emberRing.position.set(0, 2.75, 0.2);
        emberRing.name = 'elAnimB';
        for (let e = 0; e < 6; e++) {
          const a = (e / 6) * Math.PI * 2;
          const emb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), e % 2 === 0 ? coreFlameMat : flameMat);
          emb.position.set(Math.cos(a) * 3.2, Math.sin(a * 2) * 0.45, Math.sin(a) * 3.2);
          emberRing.add(emb);
        }
        elementRig.add(emberRing);
      } else if (elementKey === 'water') {
        const finMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.78,
          transparent: true, opacity: 0.82, side: THREE.DoubleSide
        });
        for (const side of [-1, 1]) {
          const frill = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.85, 4), finMat);
          frill.scale.set(0.18, 1.0, 1.2);
          frill.position.set(side * 1.15, 4.35, 3.10);
          frill.rotation.z = -side * 0.95;
          frill.rotation.x = -0.55;
          elementRig.add(frill);
        }

        const pearlOrbit = new THREE.Group();
        pearlOrbit.position.set(0, 2.7, 0.3);
        pearlOrbit.name = 'elAnimA';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), accentGlowMat);
          pearl.position.set(Math.cos(a) * 3.15, Math.sin(a * 2) * 0.5, Math.sin(a) * 3.15);
          pearlOrbit.add(pearl);
        }
        elementRig.add(pearlOrbit);

        const hydroHalo = new THREE.Mesh(
          new THREE.TorusGeometry(2.65, 0.11, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 })
        );
        hydroHalo.rotation.x = Math.PI / 2;
        hydroHalo.position.set(0, 2.1, 0.1);
        hydroHalo.name = 'elAnimB';
        elementRig.add(hydroHalo);
      } else if (elementKey === 'wind') {
        for (const side of [-1, 1]) {
          const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 2.35), accentGlowMat);
          crest.position.set(side * 0.92, 4.95, 2.55);
          crest.rotation.y = side * 0.25;
          crest.rotation.x = 0.28;
          elementRig.add(crest);
        }

        const ring1 = new THREE.Mesh(
          new THREE.TorusGeometry(2.85, 0.10, 8, 30),
          new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.78 })
        );
        ring1.position.set(0, 2.65, 0.1);
        ring1.rotation.set(Math.PI / 2 + 0.32, 0.25, 0);
        ring1.name = 'elAnimA';
        elementRig.add(ring1);

        const ring2 = new THREE.Mesh(
          new THREE.TorusGeometry(3.45, 0.08, 8, 30),
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 })
        );
        ring2.position.set(0, 2.65, -0.6);
        ring2.rotation.set(Math.PI / 2 - 0.35, -0.25, 0);
        ring2.name = 'elAnimB';
        elementRig.add(ring2);
      } else if (elementKey === 'earth') {
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.88, flatShading: true });
        for (const side of [-1, 1]) {
          for (let c = 0; c < 3; c++) {
            const crys = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.45 - c * 0.22, 5), accentGlowMat);
            crys.position.set(side * (1.28 + c * 0.16), 3.65 - c * 0.15, 1.35 - c * 0.55);
            crys.rotation.z = -side * (0.42 + c * 0.18);
            crys.rotation.x = -0.35;
            elementRig.add(crys);
          }
        }

        const rockOrbit = new THREE.Group();
        rockOrbit.position.set(0, 2.65, 0.2);
        rockOrbit.name = 'elAnimA';
        for (let r = 0; r < 5; r++) {
          const a = (r / 5) * Math.PI * 2;
          const bld = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), r % 2 === 0 ? rockMat : accentGlowMat);
          bld.position.set(Math.cos(a) * 3.35, Math.sin(a * 3) * 0.38, Math.sin(a) * 3.35);
          rockOrbit.add(bld);
        }
        elementRig.add(rockOrbit);
      } else if (elementKey === 'lightning') {
        for (const side of [-1, 1]) {
          const pylon = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.65, 4), accentGlowMat);
          pylon.position.set(side * 1.38, 3.88, 1.12);
          pylon.rotation.z = -side * 0.52;
          elementRig.add(pylon);
        }

        const pRing1 = new THREE.Mesh(
          new THREE.TorusGeometry(2.95, 0.11, 6, 22),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.86 })
        );
        pRing1.position.set(0, 2.75, 0.2);
        pRing1.rotation.set(Math.PI / 2 + 0.42, 0, 0);
        pRing1.name = 'elAnimA';
        elementRig.add(pRing1);

        const pRing2 = new THREE.Mesh(
          new THREE.TorusGeometry(3.35, 0.09, 6, 22),
          new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.82 })
        );
        pRing2.position.set(0, 2.75, 0.2);
        pRing2.rotation.set(Math.PI / 2 - 0.42, 0.5, 0);
        pRing2.name = 'elAnimB';
        elementRig.add(pRing2);
      } else if (elementKey === 'darkness') {
        // ABYSSAL SHADOW DRAGON RIG: Pitch-Black Eclipse Singularity Crown + Spinning Accretion Ring + 4 Orbiting Void Scythes!
        const voidCoreMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
        const crimsonRimMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92 });
        const violetRingMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.85 });

        // Floating Eclipse Black-Hole Halo behind the Dragon's Horned Head
        const eclipseCrown = new THREE.Group();
        eclipseCrown.position.set(0, 5.55, 2.15);
        eclipseCrown.name = 'elAnimA';
        const bhSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 14), voidCoreMat);
        eclipseCrown.add(bhSphere);
        const bhRim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.11, 8, 28), crimsonRimMat);
        eclipseCrown.add(bhRim);
        const bhOuter = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.07, 8, 28), violetRingMat);
        bhOuter.rotation.x = Math.PI / 3;
        eclipseCrown.add(bhOuter);
        elementRig.add(eclipseCrown);

        // Orbiting Abyssal Void Blades & Torso Accretion Ring
        const voidOrbit = new THREE.Group();
        voidOrbit.position.set(0, 2.65, 0.15);
        voidOrbit.name = 'elAnimB';
        const accRing = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.13, 8, 32), violetRingMat);
        accRing.rotation.x = Math.PI / 2 + 0.28;
        voidOrbit.add(accRing);
        for (let b = 0; b < 4; b++) {
          const ang = (b / 4) * Math.PI * 2;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 4), b % 2 === 0 ? crimsonRimMat : violetRingMat);
          blade.scale.set(0.45, 1.0, 1.0);
          blade.position.set(Math.cos(ang) * 3.65, Math.sin(ang * 2) * 0.55, Math.sin(ang) * 3.65);
          blade.rotation.z = ang + Math.PI / 2;
          voidOrbit.add(blade);
        }
        elementRig.add(voidOrbit);
      } else if (elementKey === 'light') {
        // SERAPHIM LIGHT DRAGON RIG: 4 Extra Angelic Golden Halo Wings (6-Winged Apex!) + Rotating Sun Crown + Orbiting Prismatic Crystals!
        const goldHaloMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
        const pureLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
        const prismMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 });

        // 2 Extra Pairs of Floating Seraphim Energy Wings behind main Dragon Wings
        const seraphWings = new THREE.Group();
        seraphWings.position.set(0, 3.35, -0.35);
        seraphWings.name = 'elAnimC';
        for (const side of [-1, 1]) {
          const upperSeraph = new THREE.Mesh(new THREE.ConeGeometry(1.18, 4.6, 3), goldHaloMat);
          upperSeraph.scale.set(0.14, 1.0, 1.15);
          upperSeraph.position.set(side * 2.85, 1.55, -0.45);
          upperSeraph.rotation.z = -side * (Math.PI / 2 - 0.45);
          seraphWings.add(upperSeraph);

          const lowerSeraph = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 3), pureLightMat);
          lowerSeraph.scale.set(0.14, 1.0, 1.05);
          lowerSeraph.position.set(side * 2.35, -0.45, -0.65);
          lowerSeraph.rotation.z = -side * (Math.PI / 2 + 0.35);
          seraphWings.add(lowerSeraph);
        }
        elementRig.add(seraphWings);

        // Rotating Radiant Sun-Halo Crown behind & above Head
        const sunCrown = new THREE.Group();
        sunCrown.position.set(0, 5.75, 2.35);
        sunCrown.name = 'elAnimA';
        const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.12, 8, 32), goldHaloMat);
        sunCrown.add(haloRing);
        for (let r = 0; r < 8; r++) {
          const a = (r / 8) * Math.PI * 2;
          const ray = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.92, 4), r % 2 === 0 ? pureLightMat : goldHaloMat);
          ray.position.set(Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0);
          ray.rotation.z = a - Math.PI / 2;
          sunCrown.add(ray);
        }
        elementRig.add(sunCrown);

        // Orbiting Prismatic Light Crystals & Golden Sanctum Ring
        const lightOrbit = new THREE.Group();
        lightOrbit.position.set(0, 2.75, 0.2);
        lightOrbit.name = 'elAnimB';
        const sanctumRing = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.11, 8, 32), goldHaloMat);
        sanctumRing.rotation.x = Math.PI / 2 - 0.25;
        lightOrbit.add(sanctumRing);
        for (let p = 0; p < 6; p++) {
          const a = (p / 6) * Math.PI * 2;
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), p % 2 === 0 ? prismMat : pureLightMat);
          crystal.scale.set(0.75, 1.55, 0.75);
          crystal.position.set(Math.cos(a) * 3.55, Math.sin(a * 2) * 0.55, Math.sin(a) * 3.55);
          lightOrbit.add(crystal);
        }
        elementRig.add(lightOrbit);
      } else if (elementKey === 'galaxy') {
        // TRANSCENDENT GALAXY DRAGON RIG:
        // 1. 4 Extra Shimmering Nebula-Starlight Astral Wings (6-Winged Cosmic Monarch!)
        // 2. Rotating Spiral Galaxy Crown with Glowing White-Gold Core & 4 Orbiting Planets!
        // 3. Double Tilted Saturn Planetary Rings + 8 Sparkling Cosmic Star-Shards!
        const nebulaCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const nebulaMagMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
        const starWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
        const astralGoldMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });

        const galaxyWings = new THREE.Group();
        galaxyWings.position.set(0, 3.55, -0.35);
        galaxyWings.name = 'elAnimC';
        for (const side of [-1, 1]) {
          const upperGal = new THREE.Mesh(new THREE.ConeGeometry(1.38, 5.2, 3), nebulaCyanMat);
          upperGal.scale.set(0.14, 1.0, 1.25);
          upperGal.position.set(side * 3.15, 1.85, -0.55);
          upperGal.rotation.z = -side * (Math.PI / 2 - 0.48);
          galaxyWings.add(upperGal);

          const lowerGal = new THREE.Mesh(new THREE.ConeGeometry(1.02, 3.9, 3), nebulaMagMat);
          lowerGal.scale.set(0.14, 1.0, 1.12);
          lowerGal.position.set(side * 2.55, -0.45, -0.75);
          lowerGal.rotation.z = -side * (Math.PI / 2 + 0.35);
          galaxyWings.add(lowerGal);
        }
        elementRig.add(galaxyWings);

        // Rotating 3D Spiral Galaxy Halo Crown + Mini Orbiting Planets behind Head
        const galCrown = new THREE.Group();
        galCrown.position.set(0, 5.95, 2.05);
        galCrown.name = 'elAnimA';
        const starNucleus = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 14), starWhiteMat);
        galCrown.add(starNucleus);
        const innerSpiral = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.12, 8, 32), nebulaCyanMat);
        galCrown.add(innerSpiral);
        const outerSpiral = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.09, 8, 36), nebulaMagMat);
        outerSpiral.rotation.x = 0.25;
        galCrown.add(outerSpiral);
        const crownPlanets = [
          { r: 1.55, sz: 0.26, col: 0x38bdf8, a: 0 },
          { r: 2.10, sz: 0.30, col: 0xfde047, a: Math.PI * 0.5 },
          { r: 1.70, sz: 0.24, col: 0xf43f5e, a: Math.PI },
          { r: 2.25, sz: 0.28, col: 0x34d399, a: Math.PI * 1.5 }
        ];
        crownPlanets.forEach((pl) => {
          const pm = new THREE.Mesh(new THREE.SphereGeometry(pl.sz, 10, 10), new THREE.MeshBasicMaterial({ color: pl.col }));
          pm.position.set(Math.cos(pl.a) * pl.r, Math.sin(pl.a) * pl.r, 0);
          galCrown.add(pm);
        });
        elementRig.add(galCrown);

        // Double Tilted Saturn Planetary Rings + 8 Orbiting Diamond Stars around Torso!
        const saturnOrbit = new THREE.Group();
        saturnOrbit.position.set(0, 2.75, 0.15);
        saturnOrbit.name = 'elAnimB';
        const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.16, 8, 40), nebulaCyanMat);
        ringA.rotation.x = Math.PI / 2 + 0.30;
        saturnOrbit.add(ringA);
        const ringB = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.11, 8, 40), astralGoldMat);
        ringB.rotation.x = Math.PI / 2 - 0.34;
        saturnOrbit.add(ringB);
        for (let s = 0; s < 8; s++) {
          const a = (s / 8) * Math.PI * 2;
          const shard = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.42, 0),
            s % 3 === 0 ? starWhiteMat : (s % 3 === 1 ? nebulaMagMat : astralGoldMat)
          );
          shard.scale.set(0.8, 1.5, 0.8);
          shard.position.set(Math.cos(a) * 4.25, Math.sin(a * 2) * 0.85, Math.sin(a) * 4.25);
          saturnOrbit.add(shard);
        }
        elementRig.add(saturnOrbit);
      }

      dragon.add(elementRig);
      dragon.visible = false;

      return {
        group: dragon,
        wings,
        mouthOrb,
        jaw: jawPivot,
        tailSegments,
        elementRig,
        particleHex: th.particleHex
      };
    }

    function syncDragonElementModel(orb) {
      if (!scene) return;
      if (!player.dragonModels) player.dragonModels = {};
      const key = orb ? orb.element : 'default';

      if (player.activeDragonKey === key && player.dragonGroup) {
        return;
      }

      const prevGroup = player.dragonGroup;
      const wasVisible = prevGroup ? prevGroup.visible : Boolean(gameState.isDragon);
      const prevPos = prevGroup ? prevGroup.position.clone() : new THREE.Vector3(player.x, player.y + 1.65, player.z);
      const prevRot = prevGroup ? prevGroup.rotation.clone() : new THREE.Euler(0, player.yaw, 0);

      Object.values(player.dragonModels).forEach((entry) => {
        if (entry && entry.group) entry.group.visible = false;
      });

      if (!player.dragonModels[key]) {
        const built = createFierceDragonModel(key);
        scene.add(built.group);
        player.dragonModels[key] = built;
      }

      const active = player.dragonModels[key];
      player.activeDragonKey = key;
      player.dragonGroup = active.group;
      player.dragonWings = active.wings;
      player.dragonMouthOrb = active.mouthOrb;
      player.dragonJaw = active.jaw;
      player.dragonTailSegments = active.tailSegments;
      player.dragonElementRig = active.elementRig;
      player.dragonParticleHex = active.particleHex;

      player.dragonGroup.position.copy(prevPos);
      player.dragonGroup.rotation.copy(prevRot);
      player.dragonGroup.visible = wasVisible;

      if (wasVisible && gameState.isDragon) {
        cameraState.shake = Math.max(cameraState.shake, 0.65);
        createShockwaveRing(player.x, player.y + 0.6, player.z, active.particleHex, 13.5);
        createParticleBurst(player.x, player.y + 3.4, player.z, active.particleHex, 30, 1.85);
      }
    }

    /* =========================================================================
       6. FINAL BOSS: TOWERING 3D GODZILLA (AWAKENS ONLY IN DRAGON FORM)
       ========================================================================= */
    function buildGodzillaModel() {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.25, flatShading: true });
      const armorScaleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.34, flatShading: true });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.2 });
      const clawMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.5 });
      const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15, metalness: 0.1 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const slitMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const throatGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

      // 1. MASSIVE DIGITIGRADE KAIJU LEGS WITH CLAWED FEET
      boss.legs = [];
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 2.75, 4.6, 0.25);

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.95, 3.6, 8), skinMat);
        thigh.position.set(0, -1.1, 0.2);
        thigh.rotation.x = 0.22;
        thigh.castShadow = true;
        legPivot.add(thigh);

        const shin = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.65, 3.1, 8), armorScaleMat);
        shin.position.set(0, -3.15, -0.2);
        shin.rotation.x = -0.18;
        shin.castShadow = true;
        legPivot.add(shin);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 3.3), skinMat);
        foot.position.set(0, -4.15, 0.75);
        foot.castShadow = true;
        legPivot.add(foot);

        // 3 Heavy Obsidian Toe Claws
        for (let c = -1; c <= 1; c++) {
          const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 5), clawMat);
          toeClaw.rotation.x = Math.PI / 2 - 0.15;
          toeClaw.position.set(c * 0.75, -4.25, 2.55);
          legPivot.add(toeClaw);
        }

        // Knee Spur
        const kneeSpike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 5), armorScaleMat);
        kneeSpike.rotation.x = Math.PI / 2 - 0.3;
        kneeSpike.position.set(0, -2.1, 1.55);
        legPivot.add(kneeSpike);

        g.add(legPivot);
        boss.legs.push(legPivot);
      }

      // 2. BROAD HUNCHED ARMORED TORSO, RIBBED CHEST PLATES & SPIKED SHOULDERS
      const lowerTorso = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.25, 5.2, 10), skinMat);
      lowerTorso.position.set(0, 6.2, -0.15);
      lowerTorso.castShadow = true;
      g.add(lowerTorso);

      const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.55, 4.6, 10), armorScaleMat);
      upperTorso.position.set(0, 9.5, 0.55);
      upperTorso.rotation.x = 0.24;
      upperTorso.castShadow = true;
      g.add(upperTorso);

      // Layered Ribbed Armored Chest & Belly Plates
      for (let r = 0; r < 6; r++) {
        const w = 3.55 - Math.abs(r - 2) * 0.22;
        const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.88, 1.15), bellyMat);
        plate.position.set(0, 5.2 + r * 1.08, 3.05 - r * 0.05);
        plate.rotation.x = 0.16;
        g.add(plate);
      }

      // Heavy Muscular Spiked Shoulders & Clawed Kaiju Forearms
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 0), armorScaleMat);
        shoulder.scale.set(1.05, 0.95, 1.2);
        shoulder.position.set(side * 3.35, 10.35, 1.0);
        shoulder.castShadow = true;
        g.add(shoulder);

        for (let sp = 0; sp < 2; sp++) {
          const sSpike = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.55 - sp * 0.25, 5), skinMat);
          sSpike.position.set(side * (4.15 + sp * 0.2), 11.2 - sp * 0.55, 0.65 - sp * 0.45);
          sSpike.rotation.z = -side * (0.65 + sp * 0.25);
          g.add(sSpike);
        }

        const armGroup = new THREE.Group();
        armGroup.position.set(side * 3.55, 9.6, 1.45);

        const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 2.5, 8), skinMat);
        bicep.rotation.x = -0.68;
        bicep.position.set(0, -0.75, 0.85);
        bicep.castShadow = true;
        armGroup.add(bicep);

        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 2.4, 8), armorScaleMat);
        forearm.rotation.x = -1.25;
        forearm.position.set(-side * 0.15, -1.65, 2.35);
        forearm.castShadow = true;
        armGroup.add(forearm);

        // 3 Splayed Razor Claws on each hand
        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.35, 5), clawMat);
          claw.rotation.x = Math.PI / 2 + 0.35;
          claw.rotation.z = c * 0.18;
          claw.position.set(-side * 0.15 + c * 0.44, -2.05, 3.65);
          armGroup.add(claw);
        }

        g.add(armGroup);
      }

      // 3. THICK ARMORED NECK & FIERCE PREDATORY KAIJU SKULL
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 2.6, 9), skinMat);
      neck.position.set(0, 11.75, 1.45);
      neck.rotation.x = 0.35;
      neck.castShadow = true;
      g.add(neck);

      // Neck throat ridges
      for (let nr = 0; nr < 3; nr++) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.1 - nr * 0.15, 0.42, 0.7), bellyMat);
        ridge.position.set(0, 11.1 + nr * 0.58, 2.68 + nr * 0.24);
        g.add(ridge);
      }

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 13.35, 2.55);

      // Angular Cranium + Tapered Predatory Snout
      const cranium = new THREE.Mesh(new THREE.BoxGeometry(3.05, 2.15, 2.95), armorScaleMat);
      cranium.castShadow = true;
      headGroup.add(cranium);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.35, 2.55), skinMat);
      snout.position.set(0, -0.18, 2.15);
      snout.castShadow = true;
      headGroup.add(snout);

      const snoutRidge = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 4), armorScaleMat);
      snoutRidge.rotation.x = Math.PI / 2;
      snoutRidge.rotation.y = Math.PI / 4;
      snoutRidge.position.set(0, 0.55, 1.95);
      headGroup.add(snoutRidge);

      // Inner Atomic Throat Glow
      const throatCore = new THREE.Mesh(new THREE.SphereGeometry(0.88, 10, 10), throatGlowMat);
      throatCore.position.set(0, -0.82, 1.55);
      headGroup.add(throatCore);

      // Slanted Armored Brows, Glowing Crimson Predator Eyes, Cheek Spikes & Upper Fangs
      for (const side of [-1, 1]) {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.48, 1.75), armorScaleMat);
        brow.position.set(side * 1.18, 0.72, 0.72);
        brow.rotation.z = -side * 0.34;
        brow.rotation.y = side * 0.18;
        headGroup.add(brow);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), eyeMat);
        eye.scale.set(0.75, 0.65, 1.15);
        eye.position.set(side * 1.28, 0.32, 0.92);
        headGroup.add(eye);

        const slit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), slitMat);
        slit.scale.set(0.5, 0.9, 0.6);
        slit.position.set(side * 1.52, 0.32, 1.15);
        headGroup.add(slit);

        // Swept Kaiju Crown Horns / Ear Crests
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.85, 5), armorScaleMat);
        crest.position.set(side * 1.32, 1.05, -0.95);
        crest.rotation.x = -0.95;
        crest.rotation.z = -side * 0.35;
        headGroup.add(crest);

        const cheekHorn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.25, 5), skinMat);
        cheekHorn.position.set(side * 1.52, -0.35, -0.45);
        cheekHorn.rotation.x = -1.2;
        cheekHorn.rotation.z = -side * 0.55;
        headGroup.add(cheekHorn);

        // 3 Upper Razor Fangs per side
        for (let f = 0; f < 3; f++) {
          const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.15 - f * 0.015, 0.72 - f * 0.08, 5), fangMat);
          uFang.rotation.x = Math.PI;
          uFang.position.set(side * (0.95 - f * 0.06), -0.98, 2.95 - f * 0.72);
          headGroup.add(uFang);
        }
      }

      // Snarling Open Lower Jaw with Lower Fangs
      const jawGroup = new THREE.Group();
      jawGroup.position.set(0, -1.15, 0.55);
      jawGroup.rotation.x = 0.32;

      const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.78, 3.25), skinMat);
      jaw.position.set(0, -0.25, 1.25);
      jawGroup.add(jaw);

      const chinArmor = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 4), armorScaleMat);
      chinArmor.rotation.x = Math.PI - 0.55;
      chinArmor.position.set(0, -0.68, 2.35);
      jawGroup.add(chinArmor);

      for (const side of [-1, 1]) {
        for (let f = 0; f < 3; f++) {
          const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62 - f * 0.06, 5), fangMat);
          lFang.position.set(side * (0.82 - f * 0.04), 0.32, 2.45 - f * 0.68);
          jawGroup.add(lFang);
        }
      }
      headGroup.add(jawGroup);
      g.add(headGroup);

      // 4. MASSIVE SEGMENTED SPIKED WHIP TAIL
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 4.4, -3.1);
      for (let t = 0; t < 6; t++) {
        const rTop = Math.max(0.28, 1.85 - t * 0.28);
        const rBot = Math.max(0.42, 2.15 - t * 0.28);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 3.1, 8), t % 2 === 0 ? skinMat : armorScaleMat);
        seg.rotation.x = Math.PI / 2 - 0.12;
        seg.position.set(0, -t * 0.34, -t * 2.55);
        seg.castShadow = true;
        tailGroup.add(seg);

        // Tail Dorsal Spikes
        const tSpk = new THREE.Mesh(new THREE.ConeGeometry(0.45 - t * 0.05, 1.45 - t * 0.14, 4), armorScaleMat);
        tSpk.position.set(0, -t * 0.34 + rTop + 0.35, -t * 2.55);
        tSpk.rotation.x = -0.55;
        tailGroup.add(tSpk);
      }
      // Serrated Tail Fin Tip
      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.35, 4), armorScaleMat);
      tailTip.rotation.x = -Math.PI / 2;
      tailTip.scale.set(0.55, 1.0, 1.45);
      tailTip.position.set(0, -2.05, -16.1);
      tailGroup.add(tailTip);
      g.add(tailGroup);
      boss.tail = tailGroup;

      // 5. MULTI-ROW JAGGED ATOMIC DORSAL PLATES (ALL WIRED TO boss.dorsalFins FOR PHASE 1/2/3 GLOW!)
      boss.dorsalFins = [];
      const addAtomicPlate = (x, y, z, radius, height, rotX, rotZ) => {
        const finMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.95,
          roughness: 0.18,
          metalness: 0.25,
          flatShading: true
        });
        const fin = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 4), finMat);
        fin.scale.set(0.58, 1.0, 1.38);
        fin.position.set(x, y, z);
        fin.rotation.set(rotX, 0, rotZ);
        fin.castShadow = true;
        g.add(fin);
        boss.dorsalFins.push(fin);
      };

      // Central towering maple-leaf / jagged crystal spine row
      for (let f = 0; f < 8; f++) {
        const finH = 3.6 - Math.abs(f - 3.0) * 0.42;
        const finR = 1.22 - Math.abs(f - 3.0) * 0.11;
        addAtomicPlate(0, 12.6 - f * 1.15, -0.8 - f * 0.62, finR, finH, -0.82 - f * 0.04, 0);
      }
      // Flanking twin jagged side rows
      for (let f = 1; f < 7; f++) {
        const sideH = 2.35 - Math.abs(f - 3.2) * 0.28;
        const sideR = 0.78 - Math.abs(f - 3.2) * 0.06;
        for (const side of [-1, 1]) {
          addAtomicPlate(side * 1.25, 12.2 - f * 1.12, -1.1 - f * 0.60, sideR, sideH, -0.86, -side * 0.34);
        }
      }

      // Massive Threatening Atomic Breath Laser Beam (76m range, wider & deadlier!)
      const laserGeo = new THREE.CylinderGeometry(1.55, 2.35, 76, 16, 1, true);
      laserGeo.rotateX(Math.PI / 2);
      laserGeo.translate(0, 0, 38);
      const laserMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
      });
      const laser = new THREE.Mesh(laserGeo, laserMat);
      laser.position.set(0, 12.4, 4.4);
      laser.visible = false;
      g.add(laser);
      boss.beamMesh = laser;

      // 3D Stun & Paralyze Visual Rig above Godzilla's Head (Orbiting Stars + Crackling Electric Rings!)
      const stunGroup = new THREE.Group();
      stunGroup.position.set(0, 16.2, 2.2);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const paraRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      const paraRing2Mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 });
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), starMat);
        star.position.set(Math.cos(ang) * 3.1, Math.sin(ang * 2) * 0.45, Math.sin(ang) * 3.1);
        stunGroup.add(star);
      }
      const pRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 8, 28), paraRingMat);
      pRing1.rotation.x = Math.PI / 2;
      pRing1.name = 'bossParaRing1';
      stunGroup.add(pRing1);
      const pRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.12, 8, 28), paraRing2Mat);
      pRing2.rotation.x = Math.PI / 2 + 0.35;
      pRing2.name = 'bossParaRing2';
      stunGroup.add(pRing2);
      stunGroup.visible = false;
      g.add(stunGroup);
      boss.stunVisualGroup = stunGroup;

      // Huge 44m Telegraph Ring & Core Dome for Interruptible Godzilla Ultimate (Atomic Extinction!)
      const ultGroup = new THREE.Group();
      const ultOuter = new THREE.Mesh(
        new THREE.RingGeometry(42.0, 44.5, 56),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
      );
      ultOuter.rotation.x = -Math.PI / 2;
      ultOuter.position.y = 0.35;
      ultGroup.add(ultOuter);

      const ultInner = new THREE.Mesh(
        new THREE.CircleGeometry(43.0, 56),
        new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      ultInner.rotation.x = -Math.PI / 2;
      ultInner.position.y = 0.28;
      ultInner.name = 'ultFillCircle';
      ultGroup.add(ultInner);

      const ultCore = new THREE.Mesh(
        new THREE.SphereGeometry(5.2, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.45, wireframe: true })
      );
      ultCore.position.y = 9.0;
      ultCore.name = 'ultCoreSphere';
      ultGroup.add(ultCore);

      ultGroup.visible = false;
      g.add(ultGroup);
      boss.ultDomeMesh = ultGroup;

      g.visible = false;
      boss.group = g;
      scene.add(g);
    }

    /* =========================================================================
       6B. FINAL BOSS I: CRIMSON DOUYIN WITCH (ULTRA-AGILE 3-PHASE KITER)
       ========================================================================= */
    function buildWitchModel() {
      const g = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4e6, roughness: 0.38, metalness: 0.04 });
      const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.2 });
      const dressMat = new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: 0x581c87, emissiveIntensity: 0.28, roughness: 0.35, metalness: 0.25 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.55, roughness: 0.25 });
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.65, roughness: 0.25 });
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25, metalness: 0.45 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.2 });
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      // Ornate Flying Witch Broomstick (Witch sits gracefully sidesaddle!)
      const broomGroup = new THREE.Group();
      broomGroup.position.set(0, 2.08, 0.05);
      broomGroup.rotation.x = -0.10; // Dynamic nose-up flight pitch

      const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65, metalness: 0.18 });
      const bristleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.28, roughness: 0.78 });
      const bristleTipMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.45 });

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 6.2, 10), woodMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(0, 0, 0.35);
      shaft.castShadow = true;
      broomGroup.add(shaft);

      // Carved Gold Front Finial & Glowing Gem Tip on Broom Nose
      const frontRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 8, 16), goldMat);
      frontRing.position.set(0, 0, 3.05);
      broomGroup.add(frontRing);
      const frontTip = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.65, 8), goldMat);
      frontTip.rotation.x = Math.PI / 2;
      frontTip.position.set(0, 0, 3.68);
      broomGroup.add(frontTip);
      const broomNoseGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      broomNoseGem.position.set(0, 0.18, 3.25);
      broomNoseGem.name = 'broomGem';
      broomGroup.add(broomNoseGem);

      // Silk Ribbon Collar & Fluttering Bow around Broom Neck
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.45, 12), ribbonMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0, -1.75);
      broomGroup.add(collar);
      const bowKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), ribbonMat);
      bowKnot.scale.set(1.5, 0.85, 0.6);
      bowKnot.position.set(0, 0.30, -1.78);
      broomGroup.add(bowKnot);

      // Flared Layered Broom Bristles (Core + 10 Angled Straw Tufts)
      const bristleCore = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.35, 12), bristleMat);
      bristleCore.rotation.x = Math.PI / 2;
      bristleCore.position.set(0, 0, -2.95);
      bristleCore.castShadow = true;
      broomGroup.add(bristleCore);

      for (let bt = 0; bt < 10; bt++) {
        const ang = (bt / 10) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.95, 6), bt % 2 === 0 ? bristleMat : bristleTipMat);
        tuft.rotation.x = Math.PI / 2 + Math.sin(ang) * 0.22;
        tuft.rotation.z = -Math.cos(ang) * 0.22;
        tuft.position.set(Math.cos(ang) * 0.44, Math.sin(ang) * 0.44, -3.10);
        broomGroup.add(tuft);
      }

      // Arcane Flight Ring around Broom Tail
      const tailRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.075, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.78 })
      );
      tailRing.position.set(0, 0, -2.65);
      tailRing.name = 'broomTailRing';
      broomGroup.add(tailRing);

      g.add(broomGroup);
      witchBoss.broomGroup = broomGroup;

      // Chic Sidesaddle Seated Legs & Sleek Boots dangling over the Flying Broom!
      const legConfigs = [
        { tx: -0.34, ty: 2.28, tz: 0.36, bx: -0.68, by: 1.42, bz: 0.66, rx: 0.24, rz: 0.26 },
        { tx: -0.18, ty: 2.22, tz: 0.02, bx: -0.46, by: 1.32, bz: 0.36, rx: 0.34, rz: 0.14 }
      ];
      for (const lc of legConfigs) {
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.92, 10), skinMat);
        thigh.position.set(lc.tx, lc.ty, lc.tz);
        thigh.rotation.set(1.08, 0, 0.42);
        thigh.castShadow = true;
        g.add(thigh);

        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 1.45, 10), bootMat);
        boot.position.set(lc.bx, lc.by, lc.bz);
        boot.rotation.set(lc.rx, 0, lc.rz);
        boot.castShadow = true;
        g.add(boot);

        const sockTrim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 14), trimMat);
        sockTrim.rotation.x = Math.PI / 2;
        sockTrim.position.set(lc.bx + 0.12, lc.by + 0.64, lc.bz - 0.12);
        g.add(sockTrim);
      }

      // Layered Pleated Gothic-Cute Douyin Skirt
      const skirtLower = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.45, 16), dressMat);
      skirtLower.position.y = 2.85;
      skirtLower.castShadow = true;
      g.add(skirtLower);
      const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 26), trimMat);
      skirtTrim.rotation.x = Math.PI / 2;
      skirtTrim.position.y = 2.18;
      g.add(skirtTrim);
      const skirtUpper = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.05, 14), trimMat);
      skirtUpper.position.y = 3.25;
      g.add(skirtUpper);

      // Fitted Corset Bodice & Cute Collar Bow
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 1.38, 12), dressMat);
      bodice.position.y = 4.18;
      bodice.castShadow = true;
      g.add(bodice);
      const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), ribbonMat);
      bow.scale.set(1.5, 0.75, 0.5);
      bow.position.set(0, 4.68, 0.56);
      g.add(bow);

      // Arms with Puffed Sleeves (Left hand grips the broom handle forward, right hand commands the crescent staff!)
      for (const side of [-1, 1]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), trimMat);
        puff.position.set(side * 0.78, 4.62, 0);
        g.add(puff);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.32, 8), skinMat);
        if (side < 0) {
          arm.position.set(-0.56, 3.85, 0.72);
          arm.rotation.set(-0.78, 0, -0.35);
        } else {
          arm.position.set(0.98, 4.08, 0.32);
          arm.rotation.set(-0.52, 0, 0.34);
        }
        g.add(arm);
      }

      // Sculpted Douyin Girl Face: Porcelain Skin, Luminous Anime Eyes, Lashes & Rosy Blush!
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.42, 10), skinMat);
      neck.position.y = 5.02;
      g.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 16), skinMat);
      head.scale.set(0.98, 1.04, 0.96);
      head.position.y = 5.68;
      head.castShadow = true;
      g.add(head);

      witchBoss.eyeMeshes = [];
      for (const side of [-1, 1]) {
        // Big Expressive Glossy Eyes
        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), whiteMat);
        sclera.scale.set(0.95, 1.15, 0.55);
        sclera.position.set(side * 0.28, 5.68, 0.64);
        g.add(sclera);

        const irisMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), irisMat);
        iris.scale.set(0.9, 1.1, 0.5);
        iris.position.set(side * 0.28, 5.67, 0.71);
        g.add(iris);
        witchBoss.eyeMeshes.push(iris);

        const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), whiteMat);
        sparkle.position.set(side * 0.24, 5.75, 0.77);
        g.add(sparkle);

        const lash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.08), darkMat);
        lash.position.set(side * 0.30, 5.87, 0.70);
        lash.rotation.z = -side * 0.16;
        g.add(lash);

        // Rosy Douyin Blush
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), blushMat);
        blush.scale.set(1.25, 0.55, 0.35);
        blush.position.set(side * 0.44, 5.46, 0.61);
        g.add(blush);
      }

      // Hair Cap, Chic Bangs & Flowing Long Twin-Tails with Ribbons!
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
      hairCap.position.set(0, 5.75, -0.06);
      g.add(hairCap);

      for (let b = -2; b <= 2; b++) {
        const bang = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.58, 5), hairMat);
        bang.rotation.x = Math.PI - 0.18;
        bang.position.set(b * 0.21, 5.95, 0.66 - Math.abs(b) * 0.08);
        g.add(bang);
      }

      witchBoss.twinTails = [];
      for (const side of [-1, 1]) {
        const tailPivot = new THREE.Group();
        tailPivot.position.set(side * 0.76, 5.95, -0.25);
        const tie = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ribbonMat);
        tie.scale.set(1.3, 0.8, 0.6);
        tailPivot.add(tie);
        for (let seg = 0; seg < 4; seg++) {
          const lock = new THREE.Mesh(new THREE.ConeGeometry(0.32 - seg * 0.055, 1.15, 8), hairMat);
          lock.rotation.x = Math.PI;
          lock.position.set(side * (0.28 + seg * 0.14), -0.52 - seg * 0.75, -0.18 - seg * 0.15);
          lock.rotation.z = side * 0.16;
          lock.castShadow = true;
          tailPivot.add(lock);
        }
        g.add(tailPivot);
        witchBoss.twinTails.push({ pivot: tailPivot, side });
      }

      // Chic Tilted Witch Hat with Pink Ribbon & Glowing Gem
      const hatGroup = new THREE.Group();
      hatGroup.position.set(0.08, 6.38, -0.04);
      hatGroup.rotation.z = -0.16;
      hatGroup.rotation.x = -0.08;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.58, 0.12, 20), dressMat);
      brim.castShadow = true;
      hatGroup.add(brim);
      const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 8, 20), ribbonMat);
      hatBand.rotation.x = Math.PI / 2;
      hatBand.position.y = 0.16;
      hatGroup.add(hatBand);
      const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 2.05, 14), dressMat);
      hatCone.position.set(-0.08, 1.05, -0.05);
      hatCone.rotation.z = 0.18;
      hatCone.castShadow = true;
      hatGroup.add(hatCone);
      const hatGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
      hatGem.position.set(0, 0.25, 0.80);
      hatGroup.add(hatGem);
      g.add(hatGroup);

      // Floating Crescent Moon Magic Staff
      const staffGroup = new THREE.Group();
      staffGroup.position.set(1.55, 3.85, 0.55);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 4.6, 8), goldMat);
      staffGroup.add(rod);
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 8, 18, Math.PI * 1.45), goldMat);
      crescent.position.y = 2.65;
      crescent.rotation.z = 0.6;
      staffGroup.add(crescent);
      const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      staffOrb.position.y = 2.65;
      staffOrb.name = 'witchStaffOrb';
      staffGroup.add(staffOrb);
      g.add(staffGroup);
      witchBoss.staffGroup = staffGroup;

      // Arcane Aura Ring (Visible & intensifies each phase!)
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.45, 0.12, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.72 })
      );
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.y = 0.45;
      g.add(auraRing);
      witchBoss.auraRing = auraRing;

      // Phase 2+ Orbiting Arcane Runes
      const runesGroup = new THREE.Group();
      runesGroup.position.y = 3.8;
      for (let r = 0; r < 6; r++) {
        const ang = (r / 6) * Math.PI * 2;
        const rune = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? 0xf43f5e : 0xfde047 })
        );
        rune.position.set(Math.cos(ang) * 2.55, Math.sin(ang * 2) * 0.4, Math.sin(ang) * 2.55);
        runesGroup.add(rune);
      }
      runesGroup.visible = false;
      g.add(runesGroup);
      witchBoss.runesGroup = runesGroup;

      // Phase 3 Blazing Dark-Crimson Arcane Wings!
      const wingsGroup = new THREE.Group();
      wingsGroup.position.set(0, 4.35, -0.55);
      const wingMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
      const wingInnerMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      for (const side of [-1, 1]) {
        const wOuter = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.8, 3), wingMat);
        wOuter.scale.set(0.16, 1.0, 1.1);
        wOuter.rotation.z = -side * (Math.PI / 2 - 0.32);
        wOuter.position.set(side * 2.15, 0.75, -0.25);
        wingsGroup.add(wOuter);
        const wInner = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.4, 3), wingInnerMat);
        wInner.scale.set(0.14, 1.0, 1.0);
        wInner.rotation.z = -side * (Math.PI / 2 + 0.15);
        wInner.position.set(side * 1.45, -0.25, -0.20);
        wingsGroup.add(wInner);
      }
      wingsGroup.visible = false;
      g.add(wingsGroup);
      witchBoss.wingsGroup = wingsGroup;

      g.scale.setScalar(1.38);
      g.visible = false;
      witchBoss.group = g;
      scene.add(g);
    }

    function updateWitchVisualPhase(phase) {
      if (!witchBoss.group) return;
      const orb = witchBoss.staffGroup ? witchBoss.staffGroup.getObjectByName('witchStaffOrb') : null;
      const broomGem = witchBoss.broomGroup ? witchBoss.broomGroup.getObjectByName('broomGem') : null;
      const broomRing = witchBoss.broomGroup ? witchBoss.broomGroup.getObjectByName('broomTailRing') : null;
      if (phase === 1) {
        witchBoss.eyeMeshes.forEach((m) => m.material.color.setHex(0xe879f9));
        if (witchBoss.auraRing) witchBoss.auraRing.material.color.setHex(0xe879f9);
        if (orb) orb.material.color.setHex(0xf472b6);
        if (broomGem) broomGem.material.color.setHex(0xf472b6);
        if (broomRing) broomRing.material.color.setHex(0xf472b6);
        if (witchBoss.runesGroup) witchBoss.runesGroup.visible = false;
        if (witchBoss.wingsGroup) witchBoss.wingsGroup.visible = false;
        witchBoss.group.scale.setScalar(1.38);
      } else if (phase === 2) {
        witchBoss.eyeMeshes.forEach((m) => m.material.color.setHex(0xf43f5e));
        if (witchBoss.auraRing) witchBoss.auraRing.material.color.setHex(0xf43f5e);
        if (orb) orb.material.color.setHex(0xf43f5e);
        if (broomGem) broomGem.material.color.setHex(0xf43f5e);
        if (broomRing) broomRing.material.color.setHex(0xf43f5e);
        if (witchBoss.runesGroup) witchBoss.runesGroup.visible = true;
        if (witchBoss.wingsGroup) witchBoss.wingsGroup.visible = false;
        witchBoss.group.scale.setScalar(1.48);
      } else {
        witchBoss.eyeMeshes.forEach((m) => m.material.color.setHex(0xfde047));
        if (witchBoss.auraRing) witchBoss.auraRing.material.color.setHex(0xf97316);
        if (orb) orb.material.color.setHex(0xfde047);
        if (broomGem) broomGem.material.color.setHex(0xfde047);
        if (broomRing) broomRing.material.color.setHex(0xf97316);
        if (witchBoss.runesGroup) witchBoss.runesGroup.visible = true;
        if (witchBoss.wingsGroup) witchBoss.wingsGroup.visible = true;
        witchBoss.group.scale.setScalar(1.58);
        // Refresh all map enemy nameplates immediately so the 🔮 20% DMG Reduction Ward appears!
        if (typeof updateEnemyLabel === 'function') {
          enemiesList.forEach((en) => updateEnemyLabel(en));
        }
      }
    }

    function awakenWitchBoss() {
      if (witchBoss.awakened) return;
      witchBoss.active = true;
      witchBoss.defeated = false;
      witchBoss.awakened = true;
      const fortW = (typeof getTimeDifficultyScale === 'function') ? getTimeDifficultyScale().bossFortitudeMult : 1.0;
      witchBoss.maxHp = Math.round((34000 + Math.max(0, gameState.level - 1) * 1350) * fortW);
      witchBoss.hp = witchBoss.maxHp;
      witchBoss.rapidHitCount = 0;
      witchBoss.rapidHitWindow = 0;
      witchBoss.adaptiveArmorTimer = 0;
      witchBoss.phase = 1;
      witchBoss.orbitSign = Math.random() < 0.5 ? -1 : 1;
      witchBoss.orbitSwitchTimer = 3.5;
      witchBoss.dashTimer = 0;
      witchBoss.attackCooldown = 1.6;
      witchBoss.summonCooldown = 4.5;
      witchBoss.bossHealCooldown = 9.0;
      witchBoss.fireballCooldown = 5.5;
      witchBoss.hexTotemCooldown = 11.0;
      witchBoss.hexNovaCooldown = 6.8;
      witchBoss.stunnedTimer = 0;
      witchBoss.regenAccum = 0;
      clearBossMechanics();
      witchBoss.hitFlash = 0;
      witchBoss.poisonTimer = 0;
      witchBoss.burnTimer = 0;
      witchBoss.dragonColCd = 0;

      const spawnAng = player.yaw;
      witchBoss.x = THREE.MathUtils.clamp(player.x + Math.sin(spawnAng) * 32, -(WORLD_HALF - 10), WORLD_HALF - 10);
      witchBoss.z = THREE.MathUtils.clamp(player.z + Math.cos(spawnAng) * 32, -(WORLD_HALF - 10), WORLD_HALF - 10);
      witchBoss.y = getTerrainHeight(witchBoss.x, witchBoss.z) + 1.5;
      witchBoss.yaw = Math.atan2(player.x - witchBoss.x, player.z - witchBoss.z);

      updateWitchVisualPhase(1);
      witchBoss.group.position.set(witchBoss.x, witchBoss.y, witchBoss.z);
      witchBoss.group.rotation.y = witchBoss.yaw;
      witchBoss.group.visible = true;

      document.getElementById('witch-boss-hud').classList.remove('hidden');
      updateBossHUD();

      sound.playWitchCast();
      sound.playAscension();
      cameraState.shake = 0.95;
      createShockwaveRing(witchBoss.x, getTerrainHeight(witchBoss.x, witchBoss.z) + 0.5, witchBoss.z, 0xe879f9, 16);
      createParticleBurst(witchBoss.x, witchBoss.y + 4, witchBoss.z, 0xf472b6, 32, 2.0);
      showToast(`🧙‍♀️ FINAL BOSS I: CRIMSON WITCH AWAKENED (${witchBoss.maxHp.toLocaleString()} HP)!`, 'warn');
    }

    /* =========================================================================
       6C. FINAL BOSS III: FIERCE 3-HEADED KING GHIDORAH (LIVE ELEMENTAL APEX)
       ========================================================================= */
    function buildGhidorahModel() {
      const g = new THREE.Group();
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.62, flatShading: true });
      const darkGoldMat = new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0x451a03, emissiveIntensity: 0.28, roughness: 0.42, metalness: 0.58, flatShading: true });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.32, roughness: 0.35, metalness: 0.45 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.68, roughness: 0.2 });
      const wingMemMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.40, side: THREE.DoubleSide, roughness: 0.28 });
      const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15 });
      const clawMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 });

      // 1. TOWERING ARMORED GOLDEN KAIJU LEGS WITH TALONS
      ghidorahBoss.legs = [];
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 2.55, 4.4, 0.2);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 3.6, 8), goldMat);
        thigh.position.set(0, -1.1, 0.2);
        thigh.castShadow = true;
        legPivot.add(thigh);
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 2.9, 8), darkGoldMat);
        shin.position.set(0, -3.1, -0.15);
        legPivot.add(shin);
        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.4, 5), clawMat);
          claw.rotation.x = Math.PI / 2 - 0.15;
          claw.position.set(c * 0.68, -4.1, 1.85);
          legPivot.add(claw);
        }
        g.add(legPivot);
        ghidorahBoss.legs.push(legPivot);
      }

      // 2. BROAD MUSCULAR GOLDEN CHEST & RIBBED BELLY ARMOR
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 7.6, 10), goldMat);
      torso.position.set(0, 7.6, 0);
      torso.rotation.x = 0.22;
      torso.castShadow = true;
      g.add(torso);

      for (let r = 0; r < 6; r++) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(3.5 - Math.abs(r - 2) * 0.25, 0.78, 1.1), bellyMat);
        plate.position.set(0, 5.2 + r * 0.98, 2.95 + r * 0.08);
        plate.rotation.x = 0.22;
        g.add(plate);
      }

      // 3. MASSIVE DUAL-JOINTED GOLDEN STORM WINGS
      ghidorahBoss.wings = [];
      for (const side of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(side * 2.85, 9.5, -0.45);
        const bone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 7.8, 7), darkGoldMat);
        bone1.rotation.z = side * Math.PI / 2;
        bone1.position.set(side * 3.8, 0.45, 0.4);
        bone1.castShadow = true;
        wingPivot.add(bone1);
        const mem1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 6.4), wingMemMat);
        mem1.position.set(side * 3.8, -0.1, -2.0);
        mem1.castShadow = true;
        wingPivot.add(mem1);

        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 7.5, 0.4, 0.3);
        const mem2 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9.6, 3), wingMemMat);
        mem2.scale.set(0.14, 1.0, 1.18);
        mem2.rotation.z = -side * Math.PI / 2;
        mem2.position.set(side * 4.6, 0, -2.2);
        mem2.castShadow = true;
        outerPivot.add(mem2);
        for (let r = 0; r < 3; r++) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 8.8 - r * 1.1, 5), darkGoldMat);
          rib.rotation.z = side * Math.PI / 2;
          rib.rotation.y = side * (0.14 + r * 0.34);
          rib.position.set(side * (4.0 - r * 0.65), 0.1, -0.8 - r * 1.9);
          outerPivot.add(rib);
        }
        wingPivot.add(outerPivot);
        g.add(wingPivot);
        ghidorahBoss.wings.push({ pivot: wingPivot, outerPivot, side });
      }

      // 4. THREE SINUOUS NECKS + THREE FIERCE HORNED DRAGON HEADS + TRIPLE GRAVITY LASERS!
      ghidorahBoss.necks = [];
      ghidorahBoss.beams = [];
      ghidorahBoss.eyeMeshes = [];
      const headConfigs = [
        { x: -2.45, y: 10.6, z: 1.5, yaw: 0.24, scale: 0.94, len: 5.4 },
        { x:  0.00, y: 11.2, z: 2.0, yaw: 0.00, scale: 1.12, len: 6.4 }, // Alpha Center Head!
        { x:  2.45, y: 10.6, z: 1.5, yaw: -0.24, scale: 0.94, len: 5.4 }
      ];
      headConfigs.forEach((hc, idx) => {
        const neckPivot = new THREE.Group();
        neckPivot.position.set(hc.x, hc.y, hc.z);
        neckPivot.rotation.y = hc.yaw;

        // Segmented Muscular Neck
        const segCount = 4;
        for (let s = 0; s < segCount; s++) {
          const t = s / segCount;
          const nSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.95 - t * 0.16, 1.12 - t * 0.16, hc.len / segCount + 0.35, 8), s % 2 === 0 ? goldMat : darkGoldMat);
          nSeg.position.set(0, t * hc.len * 0.82, t * 2.45);
          nSeg.rotation.x = 0.45 - t * 0.12;
          nSeg.castShadow = true;
          neckPivot.add(nSeg);
          const nSp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 4), hornMat);
          nSp.position.set(0, t * hc.len * 0.82 + 0.45, t * 2.45 - 0.82);
          nSp.rotation.x = -0.85;
          neckPivot.add(nSp);
        }

        // Fierce Sculpted Dragon Head at top of neck
        const hGroup = new THREE.Group();
        hGroup.position.set(0, hc.len * 0.88 + 0.3, 2.75);
        hGroup.scale.setScalar(hc.scale);

        const skull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.48, 2.35), goldMat);
        skull.castShadow = true;
        hGroup.add(skull);
        const snout = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.88, 2.05), darkGoldMat);
        snout.position.set(0, -0.12, 1.72);
        hGroup.add(snout);
        const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 2.15), bellyMat);
        jaw.position.set(0, -0.88, 1.35);
        jaw.rotation.x = 0.28;
        hGroup.add(jaw);

        for (const side of [-1, 1]) {
          const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), eyeMat);
          eye.position.set(side * 0.92, 0.28, 0.72);
          hGroup.add(eye);
          ghidorahBoss.eyeMeshes.push(eye);

          // Twin Swept Golden Crown Horns per Head
          const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.35, 5), hornMat);
          horn1.position.set(side * 0.78, 1.15, -0.85);
          horn1.rotation.x = -1.05;
          horn1.rotation.z = -side * 0.35;
          hGroup.add(horn1);

          const horn2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.65, 5), hornMat);
          horn2.position.set(side * 1.05, 0.25, -0.75);
          horn2.rotation.x = -1.25;
          horn2.rotation.z = -side * 0.55;
          hGroup.add(horn2);

          for (let f = 0; f < 2; f++) {
            const fang = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 4), fangMat);
            fang.rotation.x = Math.PI;
            fang.position.set(side * 0.62, -0.68, 2.35 - f * 0.65);
            hGroup.add(fang);
          }
        }

        // Sweeping Gravity Laser Beam attached to each of the 3 mouths!
        const beamGeo = new THREE.CylinderGeometry(0.95, 1.45, 72, 12, 1, true);
        beamGeo.rotateX(Math.PI / 2);
        beamGeo.translate(0, 0, 36);
        const beamMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(0, -0.35, 2.45);
        beam.visible = false;
        hGroup.add(beam);
        ghidorahBoss.beams.push(beam);

        neckPivot.add(hGroup);
        g.add(neckPivot);
        ghidorahBoss.necks.push({ pivot: neckPivot, baseYaw: hc.yaw, idx });
      });

      // 5. TWIN SPIKED GOLDEN WHIP TAILS
      ghidorahBoss.tails = [];
      for (const side of [-1, 1]) {
        const tailGroup = new THREE.Group();
        tailGroup.position.set(side * 1.45, 4.6, -2.8);
        for (let t = 0; t < 6; t++) {
          const r = Math.max(0.28, 1.35 - t * 0.19);
          const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, 2.7, 7), t % 2 === 0 ? goldMat : darkGoldMat);
          seg.rotation.x = Math.PI / 2 - 0.1;
          seg.position.set(side * t * 0.45, -t * 0.22, -t * 2.35);
          tailGroup.add(seg);
        }
        const mace = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 4), hornMat);
        mace.rotation.x = -Math.PI / 2;
        mace.position.set(side * 2.8, -1.3, -14.6);
        tailGroup.add(mace);
        g.add(tailGroup);
        ghidorahBoss.tails.push({ group: tailGroup, side });
      }

      // 6. PHASE 2 ELEMENTAL MIRROR & PHASE 3 5-ELEMENT OMNI-AURA RIG!
      const elRig = new THREE.Group();
      elRig.position.set(0, 8.2, 0);
      const elColors = [0xef4444, 0x0ea5e9, 0xd97706, 0x10b981, 0xfacc15];
      const elRingMain = new THREE.Mesh(
        new THREE.TorusGeometry(6.8, 0.24, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.82 })
      );
      elRingMain.rotation.x = Math.PI / 2;
      elRingMain.name = 'ghidMainRing';
      elRig.add(elRingMain);

      const omniOrbs = new THREE.Group();
      omniOrbs.name = 'ghidOmniOrbs';
      elColors.forEach((hex, idx) => {
        const ang = (idx / 5) * Math.PI * 2;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: hex }));
        orb.position.set(Math.cos(ang) * 7.8, Math.sin(ang * 2) * 1.4, Math.sin(ang) * 7.8);
        omniOrbs.add(orb);
      });
      omniOrbs.visible = false;
      elRig.add(omniOrbs);
      elRig.visible = false;
      g.add(elRig);
      ghidorahBoss.elementRig = elRig;

      g.visible = false;
      ghidorahBoss.group = g;
      scene.add(g);
    }

    function updateGhidorahVisualState(phase, elementKey) {
      if (!ghidorahBoss.group) return;
      const elHexMap = {
        fire: 0xf97316,
        water: 0x0ea5e9,
        earth: 0xd97706,
        wind: 0x10b981,
        lightning: 0xfacc15,
        darkness: 0xa855f7,
        light: 0xfef08a,
        galaxy: 0x38bdf8,
        omni: 0xf43f5e
      };
      const mainHex = elementKey ? (elHexMap[elementKey] || 0xfacc15) : (phase >= 2 ? 0xf59e0b : 0xfacc15);
      ghidorahBoss.beams.forEach((b) => {
        if (b && b.material) b.material.color.setHex(mainHex);
      });
      ghidorahBoss.eyeMeshes.forEach((em) => {
        if (em && em.material) em.material.color.setHex(elementKey === 'omni' ? 0xfef08a : (elementKey ? mainHex : 0xef4444));
      });
      if (ghidorahBoss.elementRig) {
        const mainRing = ghidorahBoss.elementRig.getObjectByName('ghidMainRing');
        const omniOrbs = ghidorahBoss.elementRig.getObjectByName('ghidOmniOrbs');
        if (elementKey === 'omni') {
          ghidorahBoss.elementRig.visible = true;
          if (mainRing) mainRing.material.color.setHex(0xfde047);
          if (omniOrbs) omniOrbs.visible = true;
        } else if (elementKey) {
          ghidorahBoss.elementRig.visible = true;
          if (mainRing) mainRing.material.color.setHex(mainHex);
          if (omniOrbs) omniOrbs.visible = false;
        } else {
          ghidorahBoss.elementRig.visible = false;
        }
      }
    }

    function awakenGhidorahBoss() {
      if (ghidorahBoss.awakened) return;
      ghidorahBoss.active = true;
      ghidorahBoss.defeated = false;
      ghidorahBoss.awakened = true;
      const fortGh = (typeof getTimeDifficultyScale === 'function') ? getTimeDifficultyScale().bossFortitudeMult : 1.0;
      ghidorahBoss.maxHp = Math.round((48300 + Math.max(0, gameState.level - 1) * 1800) * fortGh);
      ghidorahBoss.hp = ghidorahBoss.maxHp;
      ghidorahBoss.shield = 0;
      ghidorahBoss.maxShield = 0;
      ghidorahBoss.rapidHitCount = 0;
      ghidorahBoss.rapidHitWindow = 0;
      ghidorahBoss.adaptiveArmorTimer = 0;
      ghidorahBoss.phase = 1;
      ghidorahBoss.activeElement = null;
      ghidorahBoss.state = 'hover';
      ghidorahBoss.stateTimer = 0;
      ghidorahBoss.attackCooldown = 1.8;
      ghidorahBoss.regenCooldown = 10.0;
      ghidorahBoss.stormConduitCooldown = 11.5;
      ghidorahBoss.barrageLeft = 0;
      ghidorahBoss.barrageTimer = 0;
      ghidorahBoss.pursuitBoltAccum = 0;
      ghidorahBoss.beamHitCooldown = 0;
      ghidorahBoss.flyAltitude = 2.6;
      ghidorahBoss.hitFlash = 0;
      ghidorahBoss.poisonTimer = 0;
      ghidorahBoss.burnTimer = 0;
      ghidorahBoss.dragonColCd = 0;
      ghidorahBoss.beams.forEach((b) => { b.visible = false; });

      const spawnAng = player.yaw + Math.PI * 0.65;
      ghidorahBoss.x = THREE.MathUtils.clamp(player.x + Math.sin(spawnAng) * 42, -(WORLD_HALF - 12), WORLD_HALF - 12);
      ghidorahBoss.z = THREE.MathUtils.clamp(player.z + Math.cos(spawnAng) * 42, -(WORLD_HALF - 12), WORLD_HALF - 12);
      ghidorahBoss.y = getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + ghidorahBoss.flyAltitude;
      ghidorahBoss.yaw = Math.atan2(player.x - ghidorahBoss.x, player.z - ghidorahBoss.z);

      updateGhidorahVisualState(1, null);
      ghidorahBoss.group.position.set(ghidorahBoss.x, ghidorahBoss.y, ghidorahBoss.z);
      ghidorahBoss.group.rotation.y = ghidorahBoss.yaw;
      ghidorahBoss.group.visible = true;

      document.getElementById('ghidorah-boss-hud').classList.remove('hidden');
      updateBossHUD();

      sound.playGhidorahRoar();
      sound.playLightning();
      cameraState.shake = 1.45;
      createShockwaveRing(ghidorahBoss.x, getTerrainHeight(ghidorahBoss.x, ghidorahBoss.z) + 0.8, ghidorahBoss.z, 0xfacc15, 24);
      createParticleBurst(ghidorahBoss.x, ghidorahBoss.y + 8, ghidorahBoss.z, 0xfacc15, 42, 2.5);
      showToast(`🐲 FINAL BOSS III: KING GHIDORAH DESCENDED (${ghidorahBoss.maxHp.toLocaleString()} HP)!`, 'warn');
    }

    function awakenGodzilla() {
      if (boss.awakened) return;
      boss.active = true;
      boss.defeated = false;
      boss.awakened = true;
      // Raid-Boss HP scales with player level: epic 3-phase battle (~45-75s) fitting under-10-min runs!
      const fortGz = (typeof getTimeDifficultyScale === 'function') ? getTimeDifficultyScale().bossFortitudeMult : 1.0;
      boss.maxHp = Math.round((39100 + Math.max(0, gameState.level - 1) * 1560) * fortGz);
      boss.hp = boss.maxHp;
      boss.rapidHitCount = 0;
      boss.rapidHitWindow = 0;
      boss.adaptiveArmorTimer = 0;
      boss.shield = 0;
      boss.maxShield = 0;
      boss.phase = 1;
      boss.enraged = false;
      boss.state = 'chase';
      boss.stateTimer = 0;
      boss.attackCooldown = 1.65;
      boss.ultCooldown = 14.0;
      boss.ultInterruptHp = 0;
      boss.ultInterruptMax = 1200 + Math.max(0, gameState.level - 1) * 75;
      boss.specialSummonAccum = 0;
      boss.bigCoinSpawnAccum = 0;
      boss.group.rotation.set(0, 0, 0);
      if (boss.stunVisualGroup) boss.stunVisualGroup.visible = false;
      if (boss.ultDomeMesh) boss.ultDomeMesh.visible = false;
      if (boss.leapVisualMesh) { removeAndDispose(boss.leapVisualMesh); boss.leapVisualMesh = null; }
      boss.poisonTimer = 0;
      boss.poisonDps = 0;
      boss.poisonAccum = 0;
      boss.burnTimer = 0;
      boss.burnDps = 0;
      boss.burnAccum = 0;
      boss.dragonColCd = 0;
      boss.beamMesh.visible = false;

      // Reset dorsal fin colors to Atomic Blue
      boss.dorsalFins.forEach((fin) => {
        fin.material.color.setHex(0x38bdf8);
        fin.material.emissive.setHex(0x0ea5e9);
      });

      // Spawn Godzilla across the meadow facing the newly transformed Dragon
      const spawnAng = player.yaw;
      boss.x = THREE.MathUtils.clamp(player.x + Math.sin(spawnAng) * 38, -(WORLD_HALF - 12), WORLD_HALF - 12);
      boss.z = THREE.MathUtils.clamp(player.z + Math.cos(spawnAng) * 38, -(WORLD_HALF - 12), WORLD_HALF - 12);
      boss.y = getTerrainHeight(boss.x, boss.z);
      boss.yaw = Math.atan2(player.x - boss.x, player.z - boss.z);

      boss.group.position.set(boss.x, boss.y, boss.z);
      boss.group.rotation.y = boss.yaw;
      boss.group.visible = true;

      updateBossHUD();
      document.getElementById('boss-hud').classList.remove('hidden');

      sound.playBossRoar();
      cameraState.shake = 1.1;
      createShockwaveRing(boss.x, boss.y + 0.6, boss.z, 0x38bdf8, 18);
      createParticleBurst(boss.x, boss.y + 8, boss.z, 0x38bdf8, 34, 2.3);
      showToast(`🦖 RAID BOSS GODZILLA AWAKENED (${boss.maxHp.toLocaleString()} HP • 3 PHASES)!`, 'warn');
    }

    function clearBossMechanics() {
      const disposeMesh = (m) => {
        if (!m) return;
        if (typeof removeAndDispose === 'function') removeAndDispose(m);
        else if (scene) scene.remove(m);
      };
      if (bossMechanics.hexTotems && bossMechanics.hexTotems.length > 0) {
        bossMechanics.hexTotems.forEach((t) => {
          disposeMesh(t.mesh);
          if (t.beams) t.beams.forEach((b) => disposeMesh(b));
        });
        bossMechanics.hexTotems.length = 0;
      }
      bossMechanics.hexExposedTimer = 0;
      if (bossMechanics.sanctuaryDome) {
        disposeMesh(bossMechanics.sanctuaryDome.mesh);
        bossMechanics.sanctuaryDome = null;
      }
      if (bossMechanics.stormConduit) {
        if (bossMechanics.stormConduit.runes) {
          bossMechanics.stormConduit.runes.forEach((r) => disposeMesh(r.mesh));
        }
        bossMechanics.stormConduit = null;
      }
      const objBar = document.getElementById('boss-objective-banner');
      if (objBar) objBar.classList.add('hidden');
      if (typeof _lastBossObjKey !== 'undefined') _lastBossObjKey = 'hidden';
    }

    function updateBossHUD() {
      const activeBossCount = (witchBoss.active ? 1 : 0) + (boss.active ? 1 : 0) + (ghidorahBoss.active ? 1 : 0);
      const resTag = activeBossCount >= 2 ? ' 🔗LINK' : '';

      // 1. Witch Boss HUD
      const wHud = document.getElementById('witch-boss-hud');
      if (wHud) {
        if (witchBoss.active) {
          wHud.classList.remove('hidden');
          wHud.classList.toggle('witch-enrage-glow', witchBoss.phase >= 2);
          const wpct = Math.max(0, (witchBoss.hp / witchBoss.maxHp) * 100);
          document.getElementById('witch-hp-bar').style.width = `${wpct}%`;
          document.getElementById('witch-hp-text').textContent = `${Math.ceil(Math.max(0, witchBoss.hp)).toLocaleString()} / ${witchBoss.maxHp.toLocaleString()}`;
          const hexTag = bossMechanics.hexTotems.length > 0 ? ' 🛡️75%' : (bossMechanics.hexExposedTimer > 0 ? ' 💥+35%' : '');
          const adaptW = witchBoss.adaptiveArmorTimer > 0 ? ' 🔰ADAPT' : '';
          document.getElementById('witch-name-label').textContent = (witchBoss.phase === 3
            ? '🔥 WITCH P3 (45% WARD)'
            : (witchBoss.phase === 2 ? '💜 WITCH P2 (35% WARD)' : '🧙‍♀️ WITCH P1 (25% WARD)')) + hexTag + adaptW + resTag;
          const wStatus = document.getElementById('witch-status-text');
          if (wStatus) {
            if (witchBoss.phase >= 2) {
              wStatus.classList.remove('hidden');
              const extHud = typeof isExtremeMode === 'function' && isExtremeMode();
              wStatus.textContent = witchBoss.phase === 3
                ? (extHud
                  ? '🔮 ENEMIES -28% DMG • 2.5%/s REGEN • 11% HEAL • 4 HEX TOTEMS'
                  : '🔮 ENEMIES -28% DMG • 2.0%/s REGEN • 9% HEAL • 3 HEX TOTEMS')
                : (extHud
                  ? '✨ 1.9%/s REGEN • 8% BOSS HEAL • 3 HEX TOTEMS • 5-FAN'
                  : '✨ 1.5%/s REGEN • 6% BOSS HEAL • 2 HEX TOTEMS • 5-FAN');
            } else {
              wStatus.classList.add('hidden');
            }
          }
        } else {
          wHud.classList.add('hidden');
        }
      }

      // 2. Godzilla Boss HUD
      const gHud = document.getElementById('boss-hud');
      if (gHud) gHud.classList.toggle('hidden', !boss.active);
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      document.getElementById('boss-hp-bar').style.width = `${pct}%`;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(Math.max(0, boss.hp)).toLocaleString()} / ${boss.maxHp.toLocaleString()}`;
      const gHexTag = bossMechanics.hexTotems.length > 0 ? ' 🛡️75%' : (bossMechanics.hexExposedTimer > 0 ? ' 💥+35%' : '');
      const adaptG = boss.adaptiveArmorTimer > 0 ? ' 🔰ADAPT' : '';
      document.getElementById('boss-name-label').textContent = (boss.phase === 3
        ? '🩸 GODZILLA P3'
        : (boss.phase === 2 ? '🔥 GODZILLA P2' : '🦖 GODZILLA P1')) + gHexTag + adaptG + resTag;

      const shWrap = document.getElementById('boss-shield-wrap');
      const shBar = document.getElementById('boss-shield-bar');
      const shTxt = document.getElementById('boss-shield-text');
      if (shWrap && shBar && shTxt) {
        if (boss.shield > 0 && boss.maxShield > 0) {
          shWrap.classList.remove('hidden');
          shBar.style.width = `${Math.min(100, (boss.shield / boss.maxShield) * 100)}%`;
          shTxt.textContent = `${Math.ceil(boss.shield).toLocaleString()} / ${boss.maxShield.toLocaleString()}`;
        } else {
          shWrap.classList.add('hidden');
        }
      }

      const ultWrap = document.getElementById('boss-ult-wrap');
      const ultLbl = document.getElementById('boss-ult-label');
      const ultTime = document.getElementById('boss-ult-time');
      const ultBar = document.getElementById('boss-ult-bar');
      if (ultWrap && ultLbl && ultTime && ultBar) {
        if (boss.state === 'ult_charge') {
          ultWrap.classList.remove('hidden', 'bg-sky-950/90', 'border-sky-300');
          ultWrap.classList.add('bg-rose-950/90', 'border-yellow-300');
          ultLbl.textContent = '☢️ ATOMIC EXTINCTION! HIT [Q] BREATH, [E] ROAR, OR BURST TO INTERRUPT!';
          ultTime.textContent = `${Math.max(0, boss.stateTimer).toFixed(1)}s`;
          const ipct = boss.ultInterruptMax > 0 ? Math.max(0, (boss.ultInterruptHp / boss.ultInterruptMax) * 100) : 0;
          ultBar.style.width = `${ipct}%`;
          ultBar.className = 'h-full bg-gradient-to-r from-yellow-300 via-orange-500 to-rose-600 transition-all duration-75';
        } else if (boss.state === 'stunned') {
          ultWrap.classList.remove('hidden', 'bg-rose-950/90', 'border-yellow-300');
          ultWrap.classList.add('bg-sky-950/90', 'border-sky-300');
          ultLbl.textContent = '⚡ GODZILLA STUNNED & PARALYZED (+35% EXPOSED DMG!!)';
          ultTime.textContent = `${Math.max(0, boss.stateTimer).toFixed(1)}s`;
          ultBar.style.width = `${Math.min(100, (boss.stateTimer / 3.0) * 100)}%`;
          ultBar.className = 'h-full bg-gradient-to-r from-yellow-300 via-sky-400 to-cyan-300 transition-all duration-75';
        } else {
          ultWrap.classList.add('hidden');
        }
      }

      // 3. King Ghidorah Boss HUD
      const ghHud = document.getElementById('ghidorah-boss-hud');
      if (ghHud) {
        if (ghidorahBoss.active) {
          ghHud.classList.remove('hidden');
          const ghpct = Math.max(0, (ghidorahBoss.hp / ghidorahBoss.maxHp) * 100);
          const ghBar = document.getElementById('ghidorah-hp-bar');
          ghBar.style.width = `${ghpct}%`;
          ghBar.classList.toggle('ghidorah-omni-bar', ghidorahBoss.phase === 3);
          document.getElementById('ghidorah-hp-text').textContent = `${Math.ceil(Math.max(0, ghidorahBoss.hp)).toLocaleString()} / ${ghidorahBoss.maxHp.toLocaleString()}`;
          const ghHexTag = bossMechanics.hexTotems.length > 0 ? ' 🛡️75%' : (bossMechanics.hexExposedTimer > 0 ? ' 💥+35%' : '');
          const adaptGh = ghidorahBoss.adaptiveArmorTimer > 0 ? ' 🔰ADAPT' : '';
          document.getElementById('ghidorah-name-label').textContent = (ghidorahBoss.phase === 3
            ? '🌈 GHIDORAH P3'
            : (ghidorahBoss.phase === 2 ? '⚡ GHIDORAH P2' : '🐲 GHIDORAH P1')) + ghHexTag + adaptGh + resTag;
          const ghShWrap = document.getElementById('ghidorah-shield-wrap');
          const ghShBar = document.getElementById('ghidorah-shield-bar');
          const ghShTxt = document.getElementById('ghidorah-shield-text');
          if (ghShWrap && ghShBar && ghShTxt) {
            if (ghidorahBoss.shield > 0 && ghidorahBoss.maxShield > 0) {
              ghShWrap.classList.remove('hidden');
              ghShBar.style.width = `${Math.min(100, (ghidorahBoss.shield / ghidorahBoss.maxShield) * 100)}%`;
              ghShTxt.textContent = `${Math.ceil(ghidorahBoss.shield).toLocaleString()} / ${ghidorahBoss.maxShield.toLocaleString()}`;
            } else {
              ghShWrap.classList.add('hidden');
            }
          }
          const elBadge = document.getElementById('ghidorah-element-badge');
          const rgBadge = document.getElementById('ghidorah-regen-badge');
          if (elBadge) {
            const elNames = {
              fire: '🔥 MIRROR: FIRE',
              water: '💧 MIRROR: WATER',
              earth: '🪨 MIRROR: EARTH',
              wind: '🌪️ MIRROR: WIND',
              lightning: '⚡ MIRROR: LIGHTNING',
              darkness: '🌑 MIRROR: DARKNESS',
              light: '✨ MIRROR: LIGHT',
              galaxy: '🌌 MIRROR: GALAXY',
              omni: '🌈 ALL 5 ELEMENTS ACTIVE!'
            };
            elBadge.textContent = ghidorahBoss.activeElement
              ? (elNames[ghidorahBoss.activeElement] || '⚡ ELEMENTAL')
              : (ghidorahBoss.phase === 2 ? '⚪ MIRROR: NONE' : '☠️🔥 POISON + BURN');
          }
          if (rgBadge) {
            const extGhHud = typeof isExtremeMode === 'function' && isExtremeMode();
            const baseRg = ghidorahBoss.phase === 3 ? 4 : (ghidorahBoss.phase === 2 ? 3 : 2);
            rgBadge.textContent = `💚${baseRg + (extGhHud ? 1 : 0)}%`;
          }
        } else {
          ghHud.classList.add('hidden');
        }
      }

      const dpct = Math.max(0, (player.dragonHp / player.dragonMaxHp) * 100);
      const hpBarEl = document.getElementById('dragon-hp-bar');
      const hpHudEl = document.getElementById('dragon-hp-hud');
      const hpPctEl = document.getElementById('dragon-hp-pct');
      const lowVigEl = document.getElementById('low-hp-vignette');
      if (hpBarEl) {
        hpBarEl.style.width = `${dpct}%`;
        if (dpct <= 35) {
          hpBarEl.className = 'h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-150';
        } else if (dpct <= 60) {
          hpBarEl.className = 'h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-lime-300 transition-all duration-150';
        } else {
          hpBarEl.className = 'h-full bg-gradient-to-r from-emerald-400 via-lime-300 to-emerald-300 transition-all duration-150';
        }
      }
      if (hpHudEl) {
        const showDragonHp = Boolean(gameState.started && gameState.isDragon && !gameState.gameOver && !gameState.victory);
        hpHudEl.classList.toggle('hidden', !showDragonHp);
        hpHudEl.classList.toggle('dragon-low-hp-pulse', showDragonHp && dpct <= 35 && player.dragonHp > 0);
      }
      if (lowVigEl) {
        lowVigEl.classList.toggle('hidden', !(gameState.isDragon && !gameState.gameOver && !gameState.victory && dpct <= 35 && player.dragonHp > 0));
      }
      document.getElementById('dragon-hp-text').textContent = `${Math.ceil(Math.max(0, player.dragonHp))} / ${player.dragonMaxHp}`;
      if (hpPctEl) hpPctEl.textContent = `${Math.ceil(dpct)}%`;

      const phaseBuffEl = document.getElementById('dragon-phase-buff-text');
      if (phaseBuffEl) {
        const maxPhase = Math.max(
          boss.active ? boss.phase : 0,
          witchBoss.active ? witchBoss.phase : 0,
          ghidorahBoss.active ? ghidorahBoss.phase : 0
        );
        if (maxPhase >= 2) {
          phaseBuffEl.classList.remove('hidden');
          phaseBuffEl.textContent = maxPhase === 3
            ? '🩸 P3 OVERDRIVE: -38% ULT CD!'
            : '🔥 P2 AWAKENING: -20% ULT CD!';
        } else {
          phaseBuffEl.classList.add('hidden');
        }
      }
    }

