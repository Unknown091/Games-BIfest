    'use strict';

    /* =========================================================================
       16. RUBY CURRENCY, IN-RUN POINT SYSTEM, 8-TIER ANCIENT GOODS (MAX Lv.999),
           8-TIER 3D COSMETICS (SOLO + CO-OP VISIBLE!), UNKNOWN MYSTERY INDEX
           & 60 FPS SACRED ALTAR OFFERING CUTSCENE
       ========================================================================= */
    const RUBY_STORAGE_KEY = 'cacing_naga_ruby_meta_v1';
    const ANCIENT_MAX_LEVEL = 999;
    const RUBY_GACHA_ITEM_CHANCE = 0.30; // 30% Ancient Good / Cosmetic | 70% Ruby Shards (1 .. 2x pull cost!)

    // 8 Escalating Tiers (Cosmetics cost is strictly 2x Ancient Goods cost!)
    const RUBY_TIERS = [
      { tier: 1, name: 'Bronze Relic',     icon: '🥉', ancientCost: 10,   cosmeticCost: 20,   color: '#cd7f32', glow: '#f59e0b', grad: 'from-amber-900/90 to-stone-900',   border: 'border-amber-600/80',   badge: 'bg-amber-700 text-amber-100' },
      { tier: 2, name: 'Silver Forge',     icon: '🥈', ancientCost: 25,   cosmeticCost: 50,   color: '#cbd5e1', glow: '#e2e8f0', grad: 'from-slate-700/90 to-slate-900',   border: 'border-slate-300/80',   badge: 'bg-slate-300 text-slate-950' },
      { tier: 3, name: 'Emerald Shrine',   icon: '💚', ancientCost: 60,   cosmeticCost: 120,  color: '#34d399', glow: '#10b981', grad: 'from-emerald-900/90 to-slate-950', border: 'border-emerald-400/85', badge: 'bg-emerald-400 text-slate-950' },
      { tier: 4, name: 'Sapphire Vault',   icon: '💙', ancientCost: 120,  cosmeticCost: 240,  color: '#38bdf8', glow: '#0ea5e9', grad: 'from-sky-900/90 to-slate-950',     border: 'border-sky-400/85',     badge: 'bg-sky-400 text-slate-950' },
      { tier: 5, name: 'Amethyst Sanctum', icon: '💜', ancientCost: 250,  cosmeticCost: 500,  color: '#c084fc', glow: '#a855f7', grad: 'from-purple-900/90 to-slate-950',  border: 'border-purple-400/85',  badge: 'bg-purple-400 text-slate-950' },
      { tier: 6, name: 'Crimson Dominion', icon: '❤️', ancientCost: 500,  cosmeticCost: 1000, color: '#fb7185', glow: '#f43f5e', grad: 'from-rose-900/90 to-slate-950',    border: 'border-rose-400/90',    badge: 'bg-rose-500 text-white' },
      { tier: 7, name: 'Solar Sovereign',  icon: '☀️', ancientCost: 1000, cosmeticCost: 2000, color: '#fde047', glow: '#facc15', grad: 'from-amber-700/90 to-slate-950',   border: 'border-yellow-300/90',  badge: 'bg-yellow-300 text-slate-950' },
      { tier: 8, name: 'Omniverse Apex',   icon: '🌌', ancientCost: 2000, cosmeticCost: 4000, color: '#67e8f9', glow: '#e879f9', grad: 'from-indigo-900/95 via-fuchsia-950 to-slate-950', border: 'border-cyan-300/95', badge: 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 text-slate-950' }
    ];

    // 32 Ancient Goods (4 per Tier x 8 Tiers) — Permanent Starting/Run Micro-Boosts up to Lv. 999!
    const ANCIENT_GOODS_CATALOG = [
      // TIER 1 (10 Rubies) — Classic +0.01% micro-boosts per level
      { id: 'ag_t1_coin',     tier: 1, name: 'Tarnished Penny',      icon: '🪙', stat: 'coinPct',     perLv: 0.01,  unit: '%', label: 'Coin Gain' },
      { id: 'ag_t1_dmg',      tier: 1, name: 'Cracked Fang',         icon: '🦷', stat: 'allDmgPct',   perLv: 0.01,  unit: '%', label: 'All DMG' },
      { id: 'ag_t1_exp',      tier: 1, name: 'Dusty Scroll',         icon: '📜', stat: 'expPct',      perLv: 0.01,  unit: '%', label: 'EXP Gain' },
      { id: 'ag_t1_spd',      tier: 1, name: 'Worn Sandals',         icon: '🩴', stat: 'speedPct',    perLv: 0.01,  unit: '%', label: 'Move Speed' },

      // TIER 2 (25 Rubies)
      { id: 'ag_t2_aspd',     tier: 2, name: 'Silver Metronome',     icon: '⏱️', stat: 'atkSpdPct',   perLv: 0.02,  unit: '%', label: 'Attack Speed' },
      { id: 'ag_t2_hp',       tier: 2, name: 'Ironscale Talisman',   icon: '🛡️', stat: 'dragonHp',    perLv: 0.50,  unit: '',  label: 'Dragon Max HP' },
      { id: 'ag_t2_coin',     tier: 2, name: 'Merchant Abacus',      icon: '🧮', stat: 'coinPct',     perLv: 0.02,  unit: '%', label: 'Coin Gain' },
      { id: 'ag_t2_dmg',      tier: 2, name: 'Tempered Edge',        icon: '🗡️', stat: 'allDmgPct',   perLv: 0.02,  unit: '%', label: 'All DMG' },

      // TIER 3 (60 Rubies)
      { id: 'ag_t3_fire',     tier: 3, name: 'Emerald Emberstone',   icon: '🔥', stat: 'firePct',     perLv: 0.04,  unit: '%', label: 'Dragon Fire' },
      { id: 'ag_t3_crit',     tier: 3, name: 'Jade Hawk Lens',       icon: '🎯', stat: 'critPct',     perLv: 0.02,  unit: '%', label: 'Crit Chance' },
      { id: 'ag_t3_mag',      tier: 3, name: 'Lodestone Shard',      icon: '🧲', stat: 'magnet',      perLv: 0.04,  unit: 'm', label: 'Magnet Range' },
      { id: 'ag_t3_rest',     tier: 3, name: 'Dewleaf Totem',        icon: '🌿', stat: 'restPct',     perLv: 0.05,  unit: '%', label: '[Z] Rest Heal' },

      // TIER 4 (120 Rubies)
      { id: 'ag_t4_boss',     tier: 4, name: 'Sapphire Lance',       icon: '🔱', stat: 'bossDmgPct',  perLv: 0.06,  unit: '%', label: 'Boss DMG' },
      { id: 'ag_t4_dr',       tier: 4, name: 'Glacier Ward',         icon: '🧊', stat: 'dmgRedPct',   perLv: 0.02,  unit: '%', label: 'DMG Reduction' },
      { id: 'ag_t4_startc',   tier: 4, name: 'Royal Stipend',        icon: '💰', stat: 'startCoins',  perLv: 0.25,  unit: '',  label: 'Starting Coins' },
      { id: 'ag_t4_exp',      tier: 4, name: 'Tome of Wisdom',       icon: '📘', stat: 'expPct',      perLv: 0.06,  unit: '%', label: 'EXP Gain' },

      // TIER 5 (250 Rubies)
      { id: 'ag_t5_dmg',      tier: 5, name: 'Amethyst Scepter',     icon: '🔮', stat: 'allDmgPct',   perLv: 0.10,  unit: '%', label: 'All DMG' },
      { id: 'ag_t5_mat',      tier: 5, name: 'Alchemist Alembic',    icon: '⚗️', stat: 'doubleMatPct',perLv: 0.05,  unit: '%', label: '2× Mat Drops' },
      { id: 'ag_t5_cdr',      tier: 5, name: 'Chrono Hourglass',     icon: '⏳', stat: 'ultCdrSec',   perLv: 0.005, unit: 's', label: 'Dragon Ult CDR' },
      { id: 'ag_t5_aspd',     tier: 5, name: 'Tempest Feather',      icon: '🪶', stat: 'atkSpdPct',   perLv: 0.08,  unit: '%', label: 'Attack Speed' },

      // TIER 6 (500 Rubies)
      { id: 'ag_t6_fire',     tier: 6, name: 'Crimson Dragonheart',  icon: '❤️‍🔥', stat: 'firePct',     perLv: 0.15,  unit: '%', label: 'Dragon Fire' },
      { id: 'ag_t6_hp',       tier: 6, name: 'Bloodstone Core',      icon: '♦️', stat: 'dragonHp',    perLv: 2.00,  unit: '',  label: 'Dragon Max HP' },
      { id: 'ag_t6_coin',     tier: 6, name: 'Imperial Treasury Key',icon: '🗝️', stat: 'coinPct',     perLv: 0.15,  unit: '%', label: 'Coin Gain' },
      { id: 'ag_t6_crit',     tier: 6, name: 'Executioner Monocle',  icon: '👁️', stat: 'critPct',     perLv: 0.04,  unit: '%', label: 'Crit Chance' },

      // TIER 7 (1,000 Rubies)
      { id: 'ag_t7_boss',     tier: 7, name: 'Solar Titanbane',      icon: '⚔️', stat: 'bossDmgPct',  perLv: 0.25,  unit: '%', label: 'Boss DMG' },
      { id: 'ag_t7_startg',   tier: 7, name: 'Starlight Gem Pouch',  icon: '💎', stat: 'startGems',   perLv: 0.25,  unit: '',  label: 'Starting Gems' },
      { id: 'ag_t7_spd',      tier: 7, name: 'Sunstrider Crest',     icon: '☀️', stat: 'speedPct',    perLv: 0.12,  unit: '%', label: 'Move Speed' },
      { id: 'ag_t7_dr',       tier: 7, name: 'Aurelian Aegis',       icon: '🌟', stat: 'dmgRedPct',   perLv: 0.04,  unit: '%', label: 'DMG Reduction' },

      // TIER 8 (2,000 Rubies)
      { id: 'ag_t8_dmg',      tier: 8, name: 'Omniverse Crown Shard',icon: '👑', stat: 'allDmgPct',   perLv: 0.40,  unit: '%', label: 'All DMG' },
      { id: 'ag_t8_coin',     tier: 8, name: 'Infinity Vault Ledger',icon: '🌌', stat: 'coinPct',     perLv: 0.40,  unit: '%', label: 'Coin Gain' },
      { id: 'ag_t8_fire',     tier: 8, name: 'Astral Singularity',   icon: '☄️', stat: 'firePct',     perLv: 0.45,  unit: '%', label: 'Dragon Fire' },
      { id: 'ag_t8_hp',       tier: 8, name: 'Eternal Worldheart',   icon: '💠', stat: 'dragonHp',    perLv: 5.00,  unit: '',  label: 'Dragon Max HP' }
    ];

    // 32 Purely Visual 3D Cosmetics (4 per Tier x 8 Tiers: Hat, Glasses, Aura/Back, Motion Trail — ZERO Stats!)
    const COSMETIC_SLOTS = [
      { key: 'hat',     label: 'Hat',     icon: '🎩' },
      { key: 'glasses', label: 'Glasses', icon: '🕶️' },
      { key: 'aura',    label: 'Aura',    icon: '🪽' },
      { key: 'trail',   label: 'Trail',   icon: '✨' }
    ];

    const COSMETICS_CATALOG = [
      // TIER 1 (20 Rubies)
      { id: 'cos_t1_hat',     tier: 1, slot: 'hat',     name: 'Straw Farmer Hat',       icon: '👒', style: 'straw',    primary: 0xfde047, accent: 0xef4444, desc: 'Wide golden straw brim with a crimson ribbon!' },
      { id: 'cos_t1_glasses', tier: 1, slot: 'glasses', name: 'Scholar Round Specs',    icon: '👓', style: 'round',    primary: 0x1e293b, accent: 0xe0f2fe, desc: 'Classic round scholar glasses over both eyes!' },
      { id: 'cos_t1_aura',    tier: 1, slot: 'aura',    name: 'Firefly Lantern Ring',   icon: '✨', style: 'firefly',  primary: 0xfef08a, accent: 0xf59e0b, desc: 'Warm golden fireflies orbiting around you!' },
      { id: 'cos_t1_trail',   tier: 1, slot: 'trail',   name: 'Daisy Petal Trail',      icon: '🌼', style: 'petal',    primary: 0xffffff, accent: 0xfde047, desc: 'Leaves bright floating meadow petals as you move!' },

      // TIER 2 (50 Rubies)
      { id: 'cos_t2_hat',     tier: 2, slot: 'hat',     name: 'Gentleman Top Hat',      icon: '🎩', style: 'tophat',   primary: 0x18181b, accent: 0xfacc15, desc: 'Tall royal silk top hat with a gleaming gold band!' },
      { id: 'cos_t2_glasses', tier: 2, slot: 'glasses', name: 'Midnight Aviators',      icon: '🕶️', style: 'shades',   primary: 0x09090b, accent: 0x94a3b8, desc: 'Sleek dark sunglasses with silver rims!' },
      { id: 'cos_t2_aura',    tier: 2, slot: 'aura',    name: 'Silver Orbit Halo',      icon: '💍', style: 'halo',     primary: 0xe2e8f0, accent: 0x38bdf8, desc: 'Gleaming tilted silver halo spinning behind you!' },
      { id: 'cos_t2_trail',   tier: 2, slot: 'trail',   name: 'Bubble Stream Trail',    icon: '🫧', style: 'bubble',   primary: 0x7dd3fc, accent: 0xffffff, desc: 'Floating iridescent bubbles popping in your wake!' },

      // TIER 3 (120 Rubies)
      { id: 'cos_t3_hat',     tier: 3, slot: 'hat',     name: 'Emerald Wizard Hat',     icon: '🧙', style: 'wizard',   primary: 0x059669, accent: 0xfde047, desc: 'Tall pointed sorcerer hat with star-gold trim!' },
      { id: 'cos_t3_glasses', tier: 3, slot: 'glasses', name: 'Emerald Cyber Visor',    icon: '🥽', style: 'visor',    primary: 0x34d399, accent: 0x064e3b, desc: 'Glowing neon-emerald futuristic wrap visor!' },
      { id: 'cos_t3_aura',    tier: 3, slot: 'aura',    name: 'Sylvan Fairy Wings',     icon: '🧚', style: 'fairy',    primary: 0x6ee7b7, accent: 0x10b981, desc: 'Translucent glowing fairy wings fluttering on your back!' },
      { id: 'cos_t3_trail',   tier: 3, slot: 'trail',   name: 'Emerald Leaf Vortex',    icon: '🍃', style: 'leaf',     primary: 0x34d399, accent: 0xa7f3d0, desc: 'Swirling glowing forest leaves trail every step!' },

      // TIER 4 (240 Rubies)
      { id: 'cos_t4_hat',     tier: 4, slot: 'hat',     name: 'Viking Horned Helm',     icon: '🪖', style: 'viking',   primary: 0x64748b, accent: 0xf8fafc, desc: 'Steel war helmet with sweeping ivory horns!' },
      { id: 'cos_t4_glasses', tier: 4, slot: 'glasses', name: 'Frost Star Shades',      icon: '⭐', style: 'star',     primary: 0x38bdf8, accent: 0xe0f2fe, desc: 'Glowing sapphire-cyan star-shaped frames!' },
      { id: 'cos_t4_aura',    tier: 4, slot: 'aura',    name: 'Glacier Crystal Crown',  icon: '❄️', style: 'crystals', primary: 0x38bdf8, accent: 0xbae6fd, desc: '6 floating ice crystals rotating behind your back!' },
      { id: 'cos_t4_trail',   tier: 4, slot: 'trail',   name: 'Blizzard Frost Trail',   icon: '🌨️', style: 'frost',    primary: 0x7dd3fc, accent: 0x0284c7, desc: 'Sparkling ice diamonds & frost mist behind you!' },

      // TIER 5 (500 Rubies)
      { id: 'cos_t5_hat',     tier: 5, slot: 'hat',     name: 'Phantom Jester Cap',     icon: '🃏', style: 'jester',   primary: 0x7e22ce, accent: 0xfacc15, desc: 'Twin curling violet & gold jester horns with bells!' },
      { id: 'cos_t5_glasses', tier: 5, slot: 'glasses', name: 'Neon Laser Shades',      icon: '🕶️', style: 'visor',    primary: 0xe879f9, accent: 0x22d3ee, desc: 'Blazing neon magenta-cyan synthwave visor!' },
      { id: 'cos_t5_aura',    tier: 5, slot: 'aura',    name: 'Arcane Sigil Wheel',     icon: '🔮', style: 'rune',     primary: 0xa855f7, accent: 0xe879f9, desc: 'Giant glowing violet arcane circle spinning behind you!' },
      { id: 'cos_t5_trail',   tier: 5, slot: 'trail',   name: 'Void Neon Orbs',         icon: '🟣', style: 'void',     primary: 0xc084fc, accent: 0x22d3ee, desc: 'Electric purple & cyan plasma orbs in your wake!' },

      // TIER 6 (1,000 Rubies)
      { id: 'cos_t6_hat',     tier: 6, slot: 'hat',     name: 'Demon Sovereign Horns',  icon: '😈', style: 'horns',    primary: 0x991b1b, accent: 0xf97316, desc: 'Curved blazing obsidian-crimson demon horns!' },
      { id: 'cos_t6_glasses', tier: 6, slot: 'glasses', name: 'Crimson Flame Visor',    icon: '🔥', style: 'visor',    primary: 0xef4444, accent: 0xfef08a, desc: 'Fierce glowing ruby-flame anime battle visor!' },
      { id: 'cos_t6_aura',    tier: 6, slot: 'aura',    name: 'Inferno Flame Wings',    icon: '🔥', style: 'flamewings',primary: 0xf97316, accent: 0xef4444, desc: 'Roaring crimson-gold flame wings blazing on your back!' },
      { id: 'cos_t6_trail',   tier: 6, slot: 'trail',   name: 'Magma Fire Trail',       icon: '🌋', style: 'flame',    primary: 0xf97316, accent: 0xfef08a, desc: 'Rising flaming embers & molten sparks behind you!' },

      // TIER 7 (2,000 Rubies)
      { id: 'cos_t7_hat',     tier: 7, slot: 'hat',     name: 'Imperial Monarch Crown', icon: '👑', style: 'crown',    primary: 0xfacc15, accent: 0xe11d48, desc: 'Gleaming solid-gold royal crown with ruby jewel!' },
      { id: 'cos_t7_glasses', tier: 7, slot: 'glasses', name: 'Golden Royal Monocle',   icon: '🧐', style: 'monocle',  primary: 0xfde047, accent: 0xffffff, desc: 'Ornate gold monocle with radiant chain & glint!' },
      { id: 'cos_t7_aura',    tier: 7, slot: 'aura',    name: 'Seraphim Angel Wings',   icon: '👼', style: 'angel',    primary: 0xfef08a, accent: 0xffffff, desc: 'Majestic golden-white feathered wings + floating halo!' },
      { id: 'cos_t7_trail',   tier: 7, slot: 'trail',   name: 'Golden Starlight Trail', icon: '🌟', style: 'starlight',primary: 0xfde047, accent: 0xffffff, desc: 'Radiant golden stars & sunbeams trailing behind you!' },

      // TIER 8 (4,000 Rubies)
      { id: 'cos_t8_hat',     tier: 8, slot: 'hat',     name: 'Cosmic Singularity Crown',icon: '🌌', style: 'cosmic',   primary: 0x38bdf8, accent: 0xe879f9, desc: 'Hovering miniature black hole encircled by galaxy rings!' },
      { id: 'cos_t8_glasses', tier: 8, slot: 'glasses', name: 'Prismatic Galaxy Shades',icon: '🌈', style: 'prism',    primary: 0x38bdf8, accent: 0xfde047, desc: 'Color-shifting prismatic rainbow cosmic shades!' },
      { id: 'cos_t8_aura',    tier: 8, slot: 'aura',    name: 'Omniverse Astral Wings', icon: '🌠', style: 'omniverse',primary: 0x67e8f9, accent: 0xe879f9, desc: 'Colossal prismatic galaxy wings + dual celestial rings!' },
      { id: 'cos_t8_trail',   tier: 8, slot: 'trail',   name: 'Prismatic Galaxy Trail', icon: '🌈', style: 'rainbow',  primary: 0x67e8f9, accent: 0xf472b6, desc: 'Rainbow-shifting nebula rings & starlight explosions!' }
    ];

    function getRubyTierMeta(tierNum) {
      return RUBY_TIERS.find((t) => t.tier === tierNum) || RUBY_TIERS[0];
    }
    function getAncientGoodById(id) {
      return ANCIENT_GOODS_CATALOG.find((x) => x.id === id) || null;
    }
    function getCosmeticById(id) {
      return COSMETICS_CATALOG.find((x) => x.id === id) || null;
    }

    function formatAncientValue(item, lv) {
      const val = item.perLv * Math.max(0, lv);
      if (item.stat === 'startCoins' || item.stat === 'startGems') {
        const whole = lv > 0 ? Math.max(1, Math.floor(val)) : 0;
        return `+${whole} ${item.label}`;
      }
      if (item.stat === 'dragonHp') {
        return `+${Math.round(val)} ${item.label}`;
      }
      if (item.stat === 'ultCdrSec') {
        return `-${val.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}s ${item.label}`;
      }
      const formatted = val >= 10 ? val.toFixed(1) : val.toFixed(2);
      return `+${formatted}${item.unit} ${item.label}`;
    }

    function formatAncientPerLv(item) {
      if (item.stat === 'ultCdrSec') return `-${item.perLv}s / Lv`;
      return `+${item.perLv}${item.unit} / Lv`;
    }

    function getAncientUpgradeShardCost(item, currentLv) {
      if (!item || currentLv >= ANCIENT_MAX_LEVEL) return 0;
      const tm = getRubyTierMeta(item.tier);
      const base = tm ? tm.ancientCost : 10;
      const lv = Math.max(1, Math.floor(Number(currentLv) || 1));
      return Math.max(1, Math.round(base * (1 + (lv - 1) * 0.15)));
    }

    function disposeRigCleanly(rig) {
      if (!rig) return;
      if (rig.parent) rig.parent.remove(rig);
      rig.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m && m.dispose && m.dispose());
          else if (typeof obj.material.dispose === 'function') obj.material.dispose();
        }
      });
    }

    const RubyMetaSystem = {
      activeStorageKey: RUBY_STORAGE_KEY,
      data: {
        rubies: 0,
        rubiesEarned: 0,
        rubiesSpent: 0,
        shards: 0,
        shardsEarned: 0,
        shardsSpent: 0,
        ancient: {},    // id -> level (1..999)
        cosmetics: {},  // id -> true
        equipped: { hat: null, glasses: null, aura: null, trail: null }
      },
      runPoints: 0,
      _runRewarded: false,
      _bossDefeatedAwarded: { witch: false, godzilla: false, ghidorah: false },
      _activeTab: 'ancient',   // 'ancient' | 'cosmetic' | 'index' | 'wardrobe'
      _indexFilter: 'all',     // 'all' | 'ancient' | 'cosmetic' | 'owned' | 'locked'
      _trailParticles: [],
      _trailAccum: 0,
      _lastTrailPos: null,
      _mountedWormRig: null,
      _mountedDragonGroup: null,
      _mountedDragonRig: null,
      _mountedKey: '',
      _hooksInstalled: false,
      _lastHudPoints: -1,

      // 60 FPS Sacred Altar Offering Cutscene State
      altarCutscene: {
        active: false,
        stage: 'idle', // 'offering' | 'shining' | 'revealed'
        rafId: null,
        startMs: 0,
        tierMeta: null,
        kind: 'ancient',
        results: [],
        totalCost: 0,
        totalRefund: 0,
        totalShards: 0,
        offerings: [],
        sparks: [],
        flashAlpha: 0,
        playedChimes: 0,
        playedRadiance: false
      },

      defaultData() {
        return {
          rubies: 0,
          rubiesEarned: 0,
          rubiesSpent: 0,
          shards: 0,
          shardsEarned: 0,
          shardsSpent: 0,
          ancient: {},
          cosmetics: {},
          equipped: { hat: null, glasses: null, aura: null, trail: null }
        };
      },

      getStorageKeyForAccount(accId) {
        return accId ? `${RUBY_STORAGE_KEY}_acc_${accId}` : RUBY_STORAGE_KEY;
      },

      setStorageKey(key) {
        this.activeStorageKey = key || RUBY_STORAGE_KEY;
        this.load();
        this.syncCosmetics3D(true);
        this.updateMenuRubyDisplay();
        this.renderModal();
        if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
      },

      sanitizeData(raw) {
        const out = this.defaultData();
        if (!raw || typeof raw !== 'object') return out;
        const rawBal = Math.max(0, Math.floor(Number(raw.rubies) || 0));
        const hasMonotonic = typeof raw.rubiesEarned === 'number' || typeof raw.rubiesSpent === 'number';
        if (hasMonotonic) {
          out.rubiesEarned = Math.max(0, Math.floor(Number(raw.rubiesEarned) || 0));
          out.rubiesSpent = Math.max(0, Math.floor(Number(raw.rubiesSpent) || 0));
          out.rubies = Math.max(0, out.rubiesEarned - out.rubiesSpent);
        } else {
          // Migrate legacy saves seamlessly without losing rubies
          out.rubies = rawBal;
          out.rubiesEarned = rawBal;
          out.rubiesSpent = 0;
        }
        const rawShards = Math.max(0, Math.floor(Number(raw.shards) || 0));
        const hasMonotonicShards = typeof raw.shardsEarned === 'number' || typeof raw.shardsSpent === 'number';
        if (hasMonotonicShards) {
          out.shardsEarned = Math.max(0, Math.floor(Number(raw.shardsEarned) || 0));
          out.shardsSpent = Math.max(0, Math.floor(Number(raw.shardsSpent) || 0));
          out.shards = Math.max(0, out.shardsEarned - out.shardsSpent);
        } else {
          out.shards = rawShards;
          out.shardsEarned = rawShards;
          out.shardsSpent = 0;
        }
        if (raw.ancient && typeof raw.ancient === 'object') {
          Object.keys(raw.ancient).forEach((k) => {
            if (!getAncientGoodById(k)) return;
            const lv = Math.max(0, Math.min(ANCIENT_MAX_LEVEL, Math.floor(Number(raw.ancient[k]) || 0)));
            if (lv > 0) out.ancient[k] = lv;
          });
        }
        if (raw.cosmetics && typeof raw.cosmetics === 'object') {
          Object.keys(raw.cosmetics).forEach((k) => {
            if (getCosmeticById(k) && raw.cosmetics[k]) out.cosmetics[k] = true;
          });
        }
        if (raw.equipped && typeof raw.equipped === 'object') {
          COSMETIC_SLOTS.forEach((s) => {
            const cid = raw.equipped[s.key];
            if (cid && out.cosmetics[cid] && getCosmeticById(cid)) {
              out.equipped[s.key] = cid;
            }
          });
        }
        return out;
      },

      load() {
        try {
          const raw = localStorage.getItem(this.activeStorageKey || RUBY_STORAGE_KEY);
          if (raw) {
            this.data = this.sanitizeData(JSON.parse(raw));
            return this.data;
          }
        } catch (e) {}
        this.data = this.defaultData();
        return this.data;
      },

      save(skipCloudSync = false) {
        this.data.rubies = Math.max(0, (this.data.rubiesEarned || 0) - (this.data.rubiesSpent || 0));
        this.data.shards = Math.max(0, (this.data.shardsEarned || 0) - (this.data.shardsSpent || 0));
        try {
          localStorage.setItem(this.activeStorageKey || RUBY_STORAGE_KEY, JSON.stringify(this.data));
        } catch (e) {}
        this.updateMenuRubyDisplay();
        if (!skipCloudSync && typeof RoyalAccountService !== 'undefined' && typeof RoyalAccountService.syncActiveVaultToCloud === 'function') {
          RoyalAccountService.syncActiveVaultToCloud();
        }
      },

      getDataForAccountId(accId) {
        if (typeof RoyalAccountService !== 'undefined' && accId === RoyalAccountService.activeId) {
          return this.sanitizeData(this.data);
        }
        try {
          const raw = localStorage.getItem(this.getStorageKeyForAccount(accId));
          if (raw) return this.sanitizeData(JSON.parse(raw));
        } catch (e) {}
        return this.defaultData();
      },

      // Monotonic Cloud Merge — prevents the Infinite Ruby Spend-Restore Glitch across devices!
      mergeRubyMetaObjects(baseObj, incomingObj) {
        const a = this.sanitizeData(baseObj);
        const b = this.sanitizeData(incomingObj);
        const merged = this.defaultData();
        merged.rubiesEarned = Math.max(a.rubiesEarned, b.rubiesEarned);
        merged.rubiesSpent = Math.max(a.rubiesSpent, b.rubiesSpent);
        merged.rubies = Math.max(0, merged.rubiesEarned - merged.rubiesSpent);
        merged.shardsEarned = Math.max(a.shardsEarned, b.shardsEarned);
        merged.shardsSpent = Math.max(a.shardsSpent, b.shardsSpent);
        merged.shards = Math.max(0, merged.shardsEarned - merged.shardsSpent);

        Object.keys(a.ancient).forEach((k) => { merged.ancient[k] = a.ancient[k]; });
        Object.keys(b.ancient).forEach((k) => {
          merged.ancient[k] = Math.max(merged.ancient[k] || 0, b.ancient[k]);
        });
        Object.keys(a.cosmetics).forEach((k) => { merged.cosmetics[k] = true; });
        Object.keys(b.cosmetics).forEach((k) => { merged.cosmetics[k] = true; });
        COSMETIC_SLOTS.forEach((s) => {
          const curEq = a.equipped[s.key] || b.equipped[s.key] || null;
          merged.equipped[s.key] = (curEq && merged.cosmetics[curEq]) ? curEq : null;
        });
        return merged;
      },

      mergeIncomingData(incoming, skipCloudSync = false) {
        if (!incoming || typeof incoming !== 'object') return false;
        const before = JSON.stringify(this.data);
        this.data = this.mergeRubyMetaObjects(this.data, incoming);
        if (JSON.stringify(this.data) !== before) {
          this.save(skipCloudSync);
          this.syncCosmetics3D(true);
          this.renderModal();
          if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
          return true;
        }
        return false;
      },

      mergeIncomingForAccountId(accId, incoming) {
        if (!accId || !incoming || typeof incoming !== 'object') return false;
        if (typeof RoyalAccountService !== 'undefined' && accId === RoyalAccountService.activeId) {
          return this.mergeIncomingData(incoming, true);
        }
        const key = this.getStorageKeyForAccount(accId);
        const prev = this.getDataForAccountId(accId);
        const merged = this.mergeRubyMetaObjects(prev, incoming);
        if (JSON.stringify(prev) !== JSON.stringify(merged)) {
          try { localStorage.setItem(key, JSON.stringify(merged)); } catch (e) {}
          return true;
        }
        return false;
      },

      hasGuestData() {
        try {
          const raw = localStorage.getItem(RUBY_STORAGE_KEY);
          if (!raw) return false;
          const d = this.sanitizeData(JSON.parse(raw));
          return d.rubies > 0 || d.shards > 0 || Object.keys(d.ancient).length > 0 || Object.keys(d.cosmetics).length > 0;
        } catch (e) { return false; }
      },

      claimGuestRubyMetaIntoActive() {
        try {
          if (this.activeStorageKey === RUBY_STORAGE_KEY) return false;
          const raw = localStorage.getItem(RUBY_STORAGE_KEY);
          if (!raw) return false;
          const guestD = this.sanitizeData(JSON.parse(raw));
          if (guestD.rubies > 0 || guestD.shards > 0 || Object.keys(guestD.ancient).length > 0 || Object.keys(guestD.cosmetics).length > 0) {
            const prevRubies = this.data.rubies || 0;
            const prevShards = this.data.shards || 0;
            this.data = this.mergeRubyMetaObjects(this.data, guestD);
            if (guestD.rubies > 0 && this.data.rubies < prevRubies + guestD.rubies) {
              this.data.rubiesEarned += (prevRubies + guestD.rubies) - this.data.rubies;
              this.data.rubies = Math.max(0, this.data.rubiesEarned - this.data.rubiesSpent);
            }
            if (guestD.shards > 0 && this.data.shards < prevShards + guestD.shards) {
              this.data.shardsEarned += (prevShards + guestD.shards) - this.data.shards;
              this.data.shards = Math.max(0, this.data.shardsEarned - this.data.shardsSpent);
            }
            localStorage.removeItem(RUBY_STORAGE_KEY);
            this.save(true);
            return true;
          }
        } catch (e) {}
        return false;
      },

      // =========================================================================
      // IN-RUN POINT SYSTEM & RUBY PAYOUT ENGINE
      // =========================================================================
      resetRunPoints() {
        this.runPoints = 0;
        this._runRewarded = false;
        this._bossDefeatedAwarded = { witch: false, godzilla: false, ghidorah: false, secretBoss: false };
        this._lastHudPoints = -1;
        this.updatePointsHUD();
        const vBox = document.getElementById('victory-ruby-box');
        const gBox = document.getElementById('gameover-ruby-box');
        if (vBox) vBox.classList.add('hidden');
        if (gBox) gBox.classList.add('hidden');
      },

      addRunPoints(pts, popupLabel = '') {
        const baseAmt = Number(pts) || 0;
        if (baseAmt <= 0) return;
        if (typeof gameState === 'undefined' || !gameState.started || gameState.victory || gameState.gameOver) return;
        const comboMult = (typeof window !== 'undefined' && window.ComboMeterSystem && typeof window.ComboMeterSystem.getPointMultiplier === 'function')
          ? window.ComboMeterSystem.getPointMultiplier()
          : 1.0;
        const amt = Math.max(1, Math.round(baseAmt * comboMult));
        this.runPoints += amt;
        this.updatePointsHUD();
        if (popupLabel && typeof spawnFloatingPopup === 'function' && typeof player !== 'undefined' && typeof THREE !== 'undefined') {
          const cTag = comboMult > 1.001 ? ` ×${comboMult.toFixed(2).replace(/0$/, '')}` : '';
          spawnFloatingPopup(new THREE.Vector3(player.x, player.y + 3.0, player.z), `${popupLabel} (+${amt} PTS${cTag})`, '#fda4af');
        }
      },

      updatePointsHUD() {
        const el = document.getElementById('hud-points');
        if (!el) return;
        if (this._lastHudPoints === this.runPoints) return;
        this._lastHudPoints = this.runPoints;
        el.textContent = this.runPoints.toLocaleString();
      },

      checkBossDefeatPoints() {
        if (typeof gameState === 'undefined' || !gameState.started) return;
        if (typeof witchBoss !== 'undefined' && witchBoss.defeated && !this._bossDefeatedAwarded.witch) {
          this._bossDefeatedAwarded.witch = true;
          this.addRunPoints(1500, '🧙‍♀️ WITCH SLAIN');
        }
        if (typeof boss !== 'undefined' && boss.defeated && !this._bossDefeatedAwarded.godzilla) {
          this._bossDefeatedAwarded.godzilla = true;
          this.addRunPoints(2000, '🦖 GODZILLA SLAIN');
        }
        if (typeof ghidorahBoss !== 'undefined' && ghidorahBoss.defeated && !this._bossDefeatedAwarded.ghidorah) {
          this._bossDefeatedAwarded.ghidorah = true;
          this.addRunPoints(2500, '🐲 GHIDORAH SLAIN');
        }
        if (typeof gameState !== 'undefined' && gameState.secretBossDefeated && !this._bossDefeatedAwarded.secretBoss) {
          this._bossDefeatedAwarded.secretBoss = true;
          this.addRunPoints(3500, '👑 VALDRIS VANQUISHED');
        }
      },

      calculateRubyPayout(isVictory, elapsedMs) {
        const pts = Math.max(0, Math.floor(this.runPoints || 0));
        const mins = Math.max(0, (Number(elapsedMs) || 0) / 60000);
        const isExt = typeof isExtremeMode === 'function' && isExtremeMode();
        const baseFromPts = Math.floor(pts / 80);

        let timeMult = 1.0;
        let timeLabel = 'Standard Clear';
        let clearBonus = 0;

        if (isVictory) {
          clearBonus = 25;
          if (mins < 6)       { timeMult = 2.0; timeLabel = '⚡ Speedrun (<6m) 2.0×'; }
          else if (mins < 10) { timeMult = 1.6; timeLabel = '🔥 Swift (<10m) 1.6×'; }
          else if (mins < 15) { timeMult = 1.3; timeLabel = '✨ Fast (<15m) 1.3×'; }
          else                { timeMult = 1.0; timeLabel = '🏆 Victory 1.0×'; }
        } else {
          timeMult = 0.35;
          timeLabel = '🕯️ Survival Payout 0.35×';
        }

        const isSecretWin = Boolean(isVictory && typeof gameState !== 'undefined' && gameState.secretBossDefeated);
        const secretRubyBonus = isSecretWin ? (isExt ? 350 : 250) : 0;
        const secretShardBonus = isSecretWin ? 150 : 0;
        const extMult = isExt ? 1.4 : 1.0;
        let total = Math.round((baseFromPts * timeMult + clearBonus) * extMult) + secretRubyBonus;
        if (isVictory) total = Math.max(30, total);
        else if (pts >= 80) total = Math.max(2, total);
        else total = 0;

        return { pts, baseFromPts, timeMult, timeLabel, clearBonus, extMult, isExt, isSecretWin, secretRubyBonus, secretShardBonus, total };
      },

      awardEndOfRunRubies(isVictory) {
        if (this._runRewarded) return null;
        this._runRewarded = true;
        this.checkBossDefeatPoints();
        const elapsed = (typeof gameState !== 'undefined' && gameState.elapsedMs) ? gameState.elapsedMs : 0;
        const res = this.calculateRubyPayout(isVictory, elapsed);
        if (res.total > 0 || res.secretShardBonus > 0) {
          this.data.rubiesEarned = (this.data.rubiesEarned || 0) + res.total;
          this.data.rubies = Math.max(0, this.data.rubiesEarned - (this.data.rubiesSpent || 0));
          if (res.secretShardBonus > 0) {
            this.data.shardsEarned = (this.data.shardsEarned || 0) + res.secretShardBonus;
            this.data.shards = Math.max(0, this.data.shardsEarned - (this.data.shardsSpent || 0));
          }
          this.save();
        }
        this.renderEndRunRubyBox(isVictory ? 'victory-ruby-box' : 'gameover-ruby-box', res);
        return res;
      },

      renderEndRunRubyBox(elId, res) {
        const box = document.getElementById(elId);
        if (!box || !res) return;
        box.classList.remove('hidden');
        const extPill = res.isExt ? '<span class="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[9px] font-black">💀 1.4× EXT</span>' : '';
        const secPill = res.isSecretWin ? '<span class="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[9px] font-black">👑 GREED SLAYER</span>' : '';
        const shardSub = res.secretShardBonus > 0 ? ` • +${res.secretShardBonus} 🔺 Shards` : '';
        box.innerHTML = `
          <div class="flex items-center justify-between gap-2 text-left">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1 text-[10px] font-black uppercase text-rose-700">
                <span>♦️ RUBY REWARD EARNED</span>${extPill}${secPill}
              </div>
              <div class="text-[11px] font-extrabold text-slate-600 truncate">
                ⭐ ${res.pts.toLocaleString()} Pts • ${res.timeLabel}${shardSub}
              </div>
            </div>
            <div class="shrink-0 text-right">
              <div class="font-display font-bold text-2xl text-rose-600 tabular-nums leading-none">+${res.total.toLocaleString()} ♦️</div>
              <div class="text-[10px] font-black text-slate-500 tabular-nums">Total: ${this.data.rubies.toLocaleString()} ♦️</div>
            </div>
          </div>
        `;
      },

      // =========================================================================
      // ANCIENT GOODS AGGREGATED STARTING & RUN BONUSES
      // =========================================================================
      getAncientBonuses() {
        const totals = {
          coinPct: 0, allDmgPct: 0, expPct: 0, speedPct: 0, atkSpdPct: 0,
          dragonHp: 0, firePct: 0, critPct: 0, magnet: 0, restPct: 0,
          bossDmgPct: 0, dmgRedPct: 0, startCoins: 0, startGems: 0,
          doubleMatPct: 0, ultCdrSec: 0
        };
        for (const item of ANCIENT_GOODS_CATALOG) {
          const lv = this.data.ancient[item.id] || 0;
          if (lv <= 0) continue;
          const val = item.perLv * lv;
          if (item.stat === 'startCoins' || item.stat === 'startGems') {
            totals[item.stat] += Math.max(1, Math.floor(val));
          } else {
            totals[item.stat] += val;
          }
        }
        return totals;
      },

      applyAncientBonusesToEquipment(res) {
        if (!res) return;
        const a = this.getAncientBonuses();
        if (a.coinPct > 0)      res.coinMult += a.coinPct / 100;
        if (a.allDmgPct > 0)    res.allDmgMult += a.allDmgPct / 100;
        if (a.expPct > 0)       res.expMult += a.expPct / 100;
        if (a.speedPct > 0)     res.speedMult += a.speedPct / 100;
        if (a.atkSpdPct > 0)    res.attackSpeedMult += a.atkSpdPct / 100;
        if (a.dragonHp > 0)     res.dragonHpBonus += Math.round(a.dragonHp);
        if (a.firePct > 0)      res.dragonFireMult += a.firePct / 100;
        if (a.critPct > 0)      res.critChance = Math.min(0.92, res.critChance + a.critPct / 100);
        if (a.magnet > 0)       res.magnetBonus += a.magnet;
        if (a.restPct > 0)      res.restHealMult += a.restPct / 100;
        if (a.bossDmgPct > 0)   res.bossBonusDmg += a.bossDmgPct / 100;
        if (a.dmgRedPct > 0)    res.dmgReduction = Math.min(0.60, res.dmgReduction + a.dmgRedPct / 100);
        if (a.doubleMatPct > 0) res.doubleMatChance = Math.min(1.0, res.doubleMatChance + a.doubleMatPct / 100);
        if (a.ultCdrSec > 0)    res.dragonSkillCdReduce += Math.min(4.0, a.ultCdrSec);
      },

      applyStartingRunAncientResources() {
        const a = this.getAncientBonuses();
        if (a.startCoins > 0 && typeof gameState !== 'undefined') {
          gameState.coins += a.startCoins;
          gameState.totalCoinsEarned = (gameState.totalCoinsEarned || 0) + a.startCoins;
        }
        if (a.startGems > 0 && typeof gameState !== 'undefined') {
          gameState.gems += a.startGems;
        }
        if ((a.startCoins > 0 || a.startGems > 0) && typeof updateHUD === 'function') {
          updateHUD();
        }
      },

      // =========================================================================
      // RUBY GACHA PULL ENGINE + 60 FPS SACRED ALTAR OFFERING CUTSCENE!
      // =========================================================================
      performRubyPull(kind, tierNum, count = 1) {
        if (this.altarCutscene.active && this.altarCutscene.stage !== 'revealed') return;
        const tierMeta = getRubyTierMeta(tierNum);
        if (!tierMeta) return;
        const unitCost = kind === 'cosmetic' ? tierMeta.cosmeticCost : tierMeta.ancientCost;
        const pulls = Math.max(1, Math.min(10, Math.floor(count)));
        const totalCost = unitCost * pulls;

        if (this.data.rubies < totalCost) {
          if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
          this.setModalStatus(`⚠️ Need ${totalCost.toLocaleString()} ♦️ Rubies for ${pulls}× Tier ${tierNum} ${kind === 'cosmetic' ? 'Cosmetic' : 'Ancient Good'} Offering!`, 'error');
          return;
        }

        const pool = kind === 'cosmetic'
          ? COSMETICS_CATALOG.filter((c) => c.tier === tierNum)
          : ANCIENT_GOODS_CATALOG.filter((a) => a.tier === tierNum);
        if (pool.length === 0) return;

        // Monotonic spend tracking!
        this.data.rubiesSpent = (this.data.rubiesSpent || 0) + totalCost;
        let totalRefund = 0;
        let totalShards = 0;
        const maxShardDrop = unitCost * 2; // Strictly 1 to double the pull cost!
        const results = [];

        for (let i = 0; i < pulls; i++) {
          const hitItem = Math.random() < RUBY_GACHA_ITEM_CHANCE;
          if (!hitItem) {
            const shardQty = 1 + Math.floor(Math.random() * maxShardDrop);
            totalShards += shardQty;
            results.push({ kind: 'shard', amount: shardQty, maxRange: maxShardDrop, isNew: false });
            continue;
          }

          const rolled = pool[Math.floor(Math.random() * pool.length)];
          if (kind === 'ancient') {
            const prevLv = this.data.ancient[rolled.id] || 0;
            if (prevLv === 0) {
              this.data.ancient[rolled.id] = 1;
              results.push({ kind: 'ancient', item: rolled, isNew: true, level: 1, refund: 0, maxed: false });
            } else {
              const refund = Math.max(1, Math.round(unitCost * 0.20));
              totalRefund += refund;
              if (prevLv < ANCIENT_MAX_LEVEL) {
                const nextLv = prevLv + 1;
                this.data.ancient[rolled.id] = nextLv;
                results.push({ kind: 'ancient', item: rolled, isNew: false, level: nextLv, refund, maxed: false });
              } else {
                results.push({ kind: 'ancient', item: rolled, isNew: false, level: ANCIENT_MAX_LEVEL, refund, maxed: true });
              }
            }
          } else {
            const owned = Boolean(this.data.cosmetics[rolled.id]);
            if (!owned) {
              this.data.cosmetics[rolled.id] = true;
              if (!this.data.equipped[rolled.slot]) {
                this.data.equipped[rolled.slot] = rolled.id;
              }
              results.push({ kind: 'cosmetic', item: rolled, isNew: true, refund: 0 });
            } else {
              const refund = Math.max(1, Math.round(unitCost * 0.80));
              totalRefund += refund;
              results.push({ kind: 'cosmetic', item: rolled, isNew: false, refund });
            }
          }
        }

        if (totalRefund > 0) {
          this.data.rubiesEarned = (this.data.rubiesEarned || 0) + totalRefund;
        }
        if (totalShards > 0) {
          this.data.shardsEarned = (this.data.shardsEarned || 0) + totalShards;
        }
        this.data.rubies = Math.max(0, (this.data.rubiesEarned || 0) - (this.data.rubiesSpent || 0));
        this.data.shards = Math.max(0, (this.data.shardsEarned || 0) - (this.data.shardsSpent || 0));
        this.save();
        if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
        if (kind === 'cosmetic') this.syncCosmetics3D(true);

        const itemHits = results.filter((r) => r.kind !== 'shard').length;
        const newCnt = results.filter((r) => r.isNew).length;
        const shardTxt = totalShards > 0 ? ` • +${totalShards.toLocaleString()} 🔺 Shards` : '';
        const refundTxt = totalRefund > 0 ? ` • +${totalRefund.toLocaleString()} ♦️ Refunded` : '';
        this.setModalStatus(`🏛️ Offered ${totalCost.toLocaleString()} ♦️ at Tier ${tierNum} Altar — ${itemHits} ${kind === 'cosmetic' ? 'Cosmetic' : 'Relic'}${itemHits === 1 ? '' : 's'} (${newCnt} New)${shardTxt}${refundTxt}`, 'success');
        this.renderModal();
        this.startAltarOfferingCutscene(results, tierMeta, kind, totalCost, totalRefund, totalShards);
      },

      getAncientMultiUpgradePlan(item, desiredSteps = 10) {
        if (!item) return { steps: 0, totalCost: 0 };
        const curLv = this.data.ancient[item.id] || 0;
        if (curLv <= 0 || curLv >= ANCIENT_MAX_LEVEL) return { steps: 0, totalCost: 0 };
        let avail = this.data.shards || 0;
        let lv = curLv;
        let steps = 0;
        let totalCost = 0;
        while (steps < desiredSteps && lv < ANCIENT_MAX_LEVEL) {
          const c = getAncientUpgradeShardCost(item, lv);
          if (avail < c) break;
          avail -= c;
          totalCost += c;
          lv++;
          steps++;
        }
        return { steps, totalCost, targetLv: lv };
      },

      upgradeAncientGoodWithShards(itemId, desiredSteps = 1) {
        const item = getAncientGoodById(itemId);
        if (!item) return;
        const curLv = this.data.ancient[itemId] || 0;
        if (curLv <= 0) {
          this.setModalStatus('⚠️ Discover this Ancient Good at the Altar first before upgrading it with Ruby Shards!', 'error');
          return;
        }
        if (curLv >= ANCIENT_MAX_LEVEL) {
          this.setModalStatus(`✨ ${item.icon} ${item.name} is already MAX Lv.${ANCIENT_MAX_LEVEL}!`, 'info');
          return;
        }
        const plan = this.getAncientMultiUpgradePlan(item, Math.max(1, Math.floor(desiredSteps)));
        if (plan.steps <= 0) {
          const nextCost = getAncientUpgradeShardCost(item, curLv);
          if (typeof sound !== 'undefined' && typeof sound.playFail === 'function') sound.playFail();
          this.setModalStatus(`⚠️ Need ${nextCost.toLocaleString()} 🔺 Ruby Shards to upgrade ${item.icon} ${item.name} to Lv.${curLv + 1}!`, 'error');
          return;
        }
        this.data.shardsSpent = (this.data.shardsSpent || 0) + plan.totalCost;
        this.data.shards = Math.max(0, (this.data.shardsEarned || 0) - (this.data.shardsSpent || 0));
        this.data.ancient[itemId] = curLv + plan.steps;
        this.save();
        if (typeof invalidateEquipmentBonusCache === 'function') invalidateEquipmentBonusCache();
        if (typeof sound !== 'undefined' && typeof sound.playPowerup === 'function') sound.playPowerup();
        this.setModalStatus(
          `🔺 Upgraded ${item.icon} ${item.name} to Lv.${this.data.ancient[itemId]} (${formatAncientValue(item, this.data.ancient[itemId])}) for ${plan.totalCost.toLocaleString()} Ruby Shards!`,
          'success'
        );
        this.renderModal();
      },

      // ---- 60 FPS SACRED ALTAR OFFERING CUTSCENE ----
      startAltarOfferingCutscene(results, tierMeta, kind, totalCost, totalRefund, totalShards = 0) {
        const cs = this.altarCutscene;
        if (cs.rafId) cancelAnimationFrame(cs.rafId);

        cs.active = true;
        cs.stage = 'offering';
        cs.startMs = performance.now();
        cs.tierMeta = tierMeta;
        cs.kind = kind;
        cs.results = results;
        cs.totalCost = totalCost;
        cs.totalRefund = totalRefund;
        cs.totalShards = totalShards;
        cs.flashAlpha = 0;
        cs.playedChimes = 0;
        cs.playedRadiance = false;
        cs.sparks = [];

        // Spawn flying Ruby crystals arcing from bottom into the Altar bowl!
        const rubyCount = Math.min(12, Math.max(4, results.length + 3));
        cs.offerings = [];
        for (let i = 0; i < rubyCount; i++) {
          const spread = (i / Math.max(1, rubyCount - 1) - 0.5) * 340;
          cs.offerings.push({
            startX: 260 + spread,
            startY: 232,
            ctrlX: 260 + spread * 0.45,
            ctrlY: 42 - Math.random() * 28,
            delay: i * 0.08,
            dur: 0.52,
            size: 10 + (i % 3) * 2
          });
        }

        const ov = document.getElementById('ruby-pull-overlay');
        const title = document.getElementById('ruby-pull-title');
        const sub = document.getElementById('ruby-pull-sub');
        const rewardsWrap = document.getElementById('ruby-pull-rewards-wrap');
        const skipBtn = document.getElementById('btn-skip-ruby-altar');

        if (title) title.textContent = `🏛️ Offering ${totalCost.toLocaleString()} ♦️ to the ${tierMeta.name} Altar...`;
        if (sub) sub.textContent = `Tier ${tierMeta.tier} ${kind === 'cosmetic' ? '3D Cosmetics' : 'Ancient Goods'} Ritual`;
        if (rewardsWrap) rewardsWrap.classList.add('hidden');
        if (skipBtn) skipBtn.classList.remove('hidden');
        if (ov) ov.classList.remove('hidden');

        if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
        cs.rafId = requestAnimationFrame((now) => this.renderAltarCutsceneFrame(now));
      },

      finishAltarCutsceneReveal() {
        const cs = this.altarCutscene;
        if (!cs.active || cs.stage === 'revealed') return;
        cs.stage = 'revealed';
        cs.flashAlpha = 1.0;

        // Burst glowing light sparks from the Altar!
        for (let i = 0; i < 42; i++) {
          const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
          const spd = 90 + Math.random() * 210;
          cs.sparks.push({
            x: 260, y: 122,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 45,
            r: 2.5 + Math.random() * 3.8,
            color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? cs.tierMeta.glow : '#fb7185'),
            life: 1.0
          });
        }

        if (typeof sound !== 'undefined') {
          if (cs.results.some((r) => r.isNew) && typeof sound.playAscension === 'function') sound.playAscension();
          else if (typeof sound.playPowerup === 'function') sound.playPowerup();
        }

        const title = document.getElementById('ruby-pull-title');
        const sub = document.getElementById('ruby-pull-sub');
        const rewardsWrap = document.getElementById('ruby-pull-rewards-wrap');
        const grid = document.getElementById('ruby-pull-grid');
        const skipBtn = document.getElementById('btn-skip-ruby-altar');

        if (skipBtn) skipBtn.classList.add('hidden');
        if (title) title.textContent = `✨ The ${cs.tierMeta.name} Altar Bestowed Your Reward!`;
        if (sub) {
          const itemCnt = cs.results.filter((r) => r.kind !== 'shard').length;
          const parts = [`Offered ${cs.totalCost.toLocaleString()} ♦️`];
          if (itemCnt > 0) parts.push(`${itemCnt} ${cs.kind === 'cosmetic' ? 'Cosmetic' : 'Ancient Good'}${itemCnt === 1 ? '' : 's'}`);
          if (cs.totalShards > 0) parts.push(`+${cs.totalShards.toLocaleString()} 🔺 Ruby Shards`);
          if (cs.totalRefund > 0) parts.push(`+${cs.totalRefund.toLocaleString()} ♦️ Dupe Refund`);
          sub.textContent = parts.join(' • ');
        }

        if (grid) {
          grid.innerHTML = cs.results.map((r) => {
            if (r.kind === 'shard') {
              return `
                <div class="rounded-2xl border-2 border-rose-500/70 bg-gradient-to-b from-rose-950/90 via-slate-900 to-slate-950 p-2.5 flex flex-col items-center justify-between gap-1 text-center shadow-md">
                  <div class="text-3xl drop-shadow-[0_0_10px_rgba(244,63,94,0.75)]">🔺</div>
                  <div class="font-display font-bold text-xs text-rose-100 leading-tight">+${r.amount.toLocaleString()} Ruby Shard${r.amount === 1 ? '' : 's'}</div>
                  <div class="text-[10px] font-extrabold text-rose-300/90">Range 1–${r.maxRange.toLocaleString()} 🔺</div>
                  <div><span class="px-2 py-0.5 rounded-full bg-rose-500/30 border border-rose-400/60 text-rose-200 text-[9px] font-black">🏺 UPGRADE FUEL</span></div>
                </div>
              `;
            }
            const it = r.item;
            const badge = r.isNew
              ? '<span class="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black animate-pulse">✨ NEW!</span>'
              : (r.kind === 'ancient'
                ? `<span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">${r.maxed ? 'MAX Lv.999' : `⬆️ Lv.${r.level}`} (+${r.refund} ♦️)</span>`
                : `<span class="px-2 py-0.5 rounded-full bg-rose-400 text-slate-950 text-[10px] font-black">DUPE +${r.refund} ♦️ (80%)</span>`);
            const detail = r.kind === 'ancient'
              ? `<div class="text-[11px] font-extrabold text-amber-200">${formatAncientValue(it, r.level)}</div>`
              : `<div class="text-[11px] font-extrabold text-cyan-200">${it.slot.toUpperCase()} • Visual Only</div>`;
            const isEq = r.kind === 'cosmetic' && this.data.equipped[it.slot] === it.id;
            const eqBtn = r.kind === 'cosmetic'
              ? `<button type="button" data-altar-eq="${it.id}" class="mt-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black ${isEq ? 'bg-cyan-400 text-slate-950' : 'bg-white/15 hover:bg-cyan-400 hover:text-slate-950 text-white'}">${isEq ? '★ EQUIPPED' : 'Equip Now'}</button>`
              : '';
            return `
              <div class="rounded-2xl border-2 ${cs.tierMeta.border} ring-2 ring-amber-300/65 bg-gradient-to-b ${cs.tierMeta.grad} p-2.5 flex flex-col items-center gap-1 text-center shadow-xl">
                <div class="text-3xl">${it.icon}</div>
                <div class="font-display font-bold text-xs text-white leading-tight">${escapeHtml(it.name)}</div>
                ${detail}
                <div>${badge}</div>
                ${eqBtn}
              </div>
            `;
          }).join('');

          grid.querySelectorAll('[data-altar-eq]').forEach((btn) => {
            btn.addEventListener('click', () => {
              this.toggleEquipCosmetic(btn.dataset.altarEq);
              const cid = btn.dataset.altarEq;
              const c = getCosmeticById(cid);
              const on = Boolean(c && this.data.equipped[c.slot] === cid);
              btn.textContent = on ? '★ EQUIPPED' : 'Equip Now';
              btn.className = `mt-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black ${on ? 'bg-cyan-400 text-slate-950' : 'bg-white/15 hover:bg-cyan-400 hover:text-slate-950 text-white'}`;
            });
          });
        }
        if (rewardsWrap) rewardsWrap.classList.remove('hidden');
      },

      closeAltarCutscene() {
        const cs = this.altarCutscene;
        cs.active = false;
        cs.stage = 'idle';
        if (cs.rafId) {
          cancelAnimationFrame(cs.rafId);
          cs.rafId = null;
        }
        const ov = document.getElementById('ruby-pull-overlay');
        if (ov) ov.classList.add('hidden');
      },

      renderAltarCutsceneFrame(now) {
        const cs = this.altarCutscene;
        if (!cs.active) return;
        const canvas = document.getElementById('ruby-altar-canvas');
        if (!canvas) {
          this.finishAltarCutsceneReveal();
          return;
        }
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const elapsed = (now - cs.startMs) / 1000;
        const t = now / 1000;
        const tierGlow = (cs.tierMeta && cs.tierMeta.glow) || '#fb7185';
        const tierCol = (cs.tierMeta && cs.tierMeta.color) || '#fde047';

        // Stage transitions
        if (cs.stage === 'offering' && elapsed >= 1.25) {
          cs.stage = 'shining';
          const title = document.getElementById('ruby-pull-title');
          if (title) title.textContent = '✨ THE SACRED ALTAR SHINES!! ✨';
          if (!cs.playedRadiance) {
            cs.playedRadiance = true;
            if (typeof sound !== 'undefined' && typeof sound.playTrophyUpgrade === 'function') sound.playTrophyUpgrade(Math.min(6, cs.tierMeta.tier));
            else if (typeof sound !== 'undefined' && typeof sound.playBigCoin === 'function') sound.playBigCoin();
          }
        } else if (cs.stage === 'shining' && elapsed >= 2.25) {
          this.finishAltarCutsceneReveal();
        }

        // Cosmic Sanctuary Backdrop
        const bg = ctx.createRadialGradient(cx, 122, 14, cx, 122, W * 0.65);
        if (cs.stage === 'shining' || cs.stage === 'revealed') {
          bg.addColorStop(0, tierGlow);
          bg.addColorStop(0.35, '#3b0764');
          bg.addColorStop(1, '#020617');
        } else {
          bg.addColorStop(0, '#4c0519');
          bg.addColorStop(0.55, '#0f172a');
          bg.addColorStop(1, '#020617');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Radiating God-Rays during Shining & Revealed stages!
        const shineP = cs.stage === 'shining' ? Math.min(1, (elapsed - 1.25) / 1.0) : (cs.stage === 'revealed' ? 1 : Math.min(0.25, elapsed * 0.2));
        if (shineP > 0.05) {
          ctx.save();
          ctx.translate(cx, 118);
          const rays = 16;
          for (let r = 0; r < rays; r++) {
            const ang = (r / rays) * Math.PI * 2 + t * (0.6 + shineP * 1.6);
            ctx.fillStyle = r % 2 === 0 ? tierGlow : '#fef08a';
            ctx.globalAlpha = shineP * (cs.stage === 'shining' ? 0.34 : 0.20);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang - 0.08) * 320, Math.sin(ang - 0.08) * 320);
            ctx.lineTo(Math.cos(ang + 0.08) * 320, Math.sin(ang + 0.08) * 320);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = 1;
        }

        // Vertical Sky Pillar of Light from the Altar during Shining!
        if (cs.stage === 'shining' || cs.stage === 'revealed') {
          const beamW = cs.stage === 'shining' ? (24 + shineP * 92) : 64;
          const beamG = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
          beamG.addColorStop(0, 'rgba(255,255,255,0)');
          beamG.addColorStop(0.5, cs.stage === 'shining' ? 'rgba(255,255,255,0.88)' : 'rgba(254,240,138,0.42)');
          beamG.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = beamG;
          ctx.fillRect(cx - beamW, 0, beamW * 2, 150);
        }

        // Altar Shake during Radiance charge
        const shake = cs.stage === 'shining' ? (2 + shineP * 8) : 0;
        const sx = (Math.random() - 0.5) * shake;
        const sy = (Math.random() - 0.5) * shake;

        // Draw Carved Obsidian & Gold Sacred Altar Pedestal
        ctx.save();
        ctx.translate(cx + sx, 166 + sy);

        // Stepped Base Platform
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = tierCol;
        ctx.lineWidth = 2.2;
        ctx.fillRect(-108, 36, 216, 18);
        ctx.strokeRect(-108, 36, 216, 18);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-82, 16, 164, 22);
        ctx.strokeRect(-82, 16, 164, 22);

        // Altar Pillar Column + Glowing Carved Runes
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-52, -26, 104, 44);
        ctx.strokeRect(-52, -26, 104, 44);

        ctx.strokeStyle = tierGlow;
        ctx.shadowColor = tierGlow;
        ctx.shadowBlur = 10 + shineP * 18;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-26, -16); ctx.lineTo(-26, 8);
        ctx.moveTo(0, -18);   ctx.lineTo(0, 10);
        ctx.moveTo(26, -16);  ctx.lineTo(26, 8);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Top Sacrificial Offering Bowl
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-66, -26);
        ctx.lineTo(66, -26);
        ctx.lineTo(84, -44);
        ctx.lineTo(-84, -44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Energy Pool inside the Altar Bowl
        const orbR = 18 + shineP * 28 + Math.sin(t * 14) * 3;
        const orbG = ctx.createRadialGradient(0, -50, 4, 0, -50, orbR);
        orbG.addColorStop(0, '#ffffff');
        orbG.addColorStop(0.42, cs.stage === 'offering' ? '#fb7185' : tierGlow);
        orbG.addColorStop(1, 'rgba(244,63,94,0)');
        ctx.fillStyle = orbG;
        ctx.beginPath();
        ctx.arc(0, -50, orbR, 0, Math.PI * 2);
        ctx.fill();

        // Levitating Sacred Rune Ring above Altar
        ctx.save();
        ctx.translate(0, -52);
        ctx.scale(1.0, 0.34);
        ctx.rotate(t * (2.2 + shineP * 4.5));
        ctx.strokeStyle = cs.stage === 'offering' ? '#fda4af' : '#fef08a';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 56 + shineP * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Revealed Emblem Floating Above Altar
        if (cs.stage === 'revealed') {
          ctx.font = '44px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const leadEntry = cs.results.find((r) => r && r.item) || null;
          const leadIcon = leadEntry ? leadEntry.item.icon : '🔺';
          ctx.fillText(leadIcon, 0, -68 + Math.sin(t * 4) * 6);
        }
        ctx.restore();

        // Phase 1: Flying Red Rubies (♦️) arcing into the Altar Bowl!
        if (cs.stage === 'offering') {
          let landedCount = 0;
          for (const rb of cs.offerings) {
            const p = (elapsed - rb.delay) / rb.dur;
            if (p >= 1) { landedCount++; continue; }
            if (p <= 0) continue;
            const u = 1 - p;
            const rx = u * u * rb.startX + 2 * u * p * rb.ctrlX + p * p * cx;
            const ry = u * u * rb.startY + 2 * u * p * rb.ctrlY + p * p * 116;
            const sz = rb.size * (1 - p * 0.25);

            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(p * 6);
            ctx.fillStyle = '#f43f5e';
            ctx.strokeStyle = '#fecdd3';
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 14;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.lineTo(sz * 0.72, 0);
            ctx.lineTo(0, sz);
            ctx.lineTo(-sz * 0.72, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          if (landedCount > cs.playedChimes) {
            cs.playedChimes = landedCount;
            if (typeof sound !== 'undefined' && typeof sound.playGemGain === 'function') sound.playGemGain();
          }
        }

        // Expanding Burst Sparks
        for (let i = cs.sparks.length - 1; i >= 0; i--) {
          const sp = cs.sparks[i];
          sp.x += sp.vx * 0.016;
          sp.y += sp.vy * 0.016;
          sp.vy += 220 * 0.016;
          sp.life -= 0.022;
          if (sp.life <= 0) { cs.sparks.splice(i, 1); continue; }
          ctx.globalAlpha = Math.max(0, sp.life);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Blinding Breakthrough Flash
        if (cs.flashAlpha > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${cs.flashAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
          cs.flashAlpha = Math.max(0, cs.flashAlpha - 0.045);
        }

        cs.rafId = requestAnimationFrame((ts) => this.renderAltarCutsceneFrame(ts));
      },

      toggleEquipCosmetic(cosId) {
        const cos = getCosmeticById(cosId);
        if (!cos || !this.data.cosmetics[cosId]) return;
        if (this.data.equipped[cos.slot] === cosId) {
          this.data.equipped[cos.slot] = null;
          this.setModalStatus(`Unequipped ${cos.icon} ${cos.name}.`, 'info');
        } else {
          this.data.equipped[cos.slot] = cosId;
          this.setModalStatus(`✨ Equipped ${cos.icon} ${cos.name} (${cos.slot.toUpperCase()} — Purely Visual, Visible in Co-op!)`, 'success');
        }
        if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
        this.save();
        this.syncCosmetics3D(true);
        this.renderModal();
      },

      // =========================================================================
      // CLEARLY VISIBLE 3D COSMETICS RENDERER (SOLO + CO-OP TEAMMATES + TRAILS!)
      // =========================================================================
      buildHatMesh(cos) {
        const g = new THREE.Group();
        const pMat = new THREE.MeshStandardMaterial({ color: cos.primary, emissive: cos.primary, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.35 });
        const aMat = new THREE.MeshStandardMaterial({ color: cos.accent, emissive: cos.accent, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.6 });

        if (cos.style === 'straw') {
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.10, 18), pMat);
          const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.45, 16), pMat);
          dome.position.y = 0.25;
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.71, 0.14, 16), aMat);
          band.position.y = 0.12;
          g.add(brim, dome, band);
        } else if (cos.style === 'tophat') {
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.09, 16), pMat);
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 0.96, 16), pMat);
          cyl.position.y = 0.50;
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.59, 0.16, 16), aMat);
          band.position.y = 0.15;
          g.add(brim, cyl, band);
        } else if (cos.style === 'wizard') {
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 0.09, 16), pMat);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.55, 14), pMat);
          cone.position.set(0, 0.78, -0.06);
          cone.rotation.x = -0.14;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), aMat);
          star.position.set(0, 0.48, 0.54);
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 6, 18), aMat);
          band.rotation.x = Math.PI / 2;
          band.position.y = 0.10;
          g.add(brim, cone, star, band);
        } else if (cos.style === 'viking') {
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), pMat);
          dome.position.y = -0.14;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 6, 18), aMat);
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 0.02;
          g.add(dome, rim);
          for (const side of [-1, 1]) {
            const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 8), aMat);
            h1.position.set(side * 0.92, 0.42, 0);
            h1.rotation.z = -side * 0.72;
            g.add(h1);
          }
        } else if (cos.style === 'jester') {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), pMat);
          cap.position.y = -0.12;
          g.add(cap);
          for (const side of [-1, 1]) {
            const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.15, 8), side < 0 ? pMat : aMat);
            horn.position.set(side * 0.65, 0.56, 0);
            horn.rotation.z = -side * 0.75;
            const bell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), aMat);
            bell.position.set(side * 1.12, 0.90, 0);
            g.add(horn, bell);
          }
        } else if (cos.style === 'horns') {
          const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 6, 18), aMat);
          circlet.rotation.x = Math.PI / 2;
          circlet.position.y = 0.06;
          g.add(circlet);
          for (const side of [-1, 1]) {
            const h = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 8), pMat);
            h.position.set(side * 0.62, 0.56, -0.08);
            h.rotation.z = -side * 0.45;
            h.rotation.x = -0.22;
            g.add(h);
          }
          const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          ember.position.set(0, 0.92, 0);
          ember.name = 'cosSpin';
          g.add(ember);
        } else if (cos.style === 'crown') {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.34, 14), pMat);
          band.position.y = 0.16;
          g.add(band);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 4), pMat);
            spire.position.set(Math.cos(ang) * 0.66, 0.52, Math.sin(ang) * 0.66);
            g.add(spire);
          }
          const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), aMat);
          ruby.position.set(0, 0.24, 0.74);
          g.add(ruby);
        } else {
          // cosmic singularity crown
          const bh = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), new THREE.MeshBasicMaterial({ color: 0x020617 }));
          bh.position.y = 0.72;
          const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 8, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          r1.rotation.x = Math.PI / 2.2;
          r1.position.y = 0.72;
          r1.name = 'cosSpin';
          const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
          r2.rotation.x = Math.PI / 3;
          r2.rotation.y = Math.PI / 4;
          r2.position.y = 0.72;
          r2.name = 'cosSpin2';
          g.add(bh, r1, r2);
        }
        return g;
      },

      buildGlassesMesh(cos) {
        const g = new THREE.Group();
        const frameMat = new THREE.MeshStandardMaterial({ color: cos.primary, emissive: cos.primary, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.65 });
        const lensMat = new THREE.MeshBasicMaterial({ color: cos.accent, transparent: true, opacity: 0.88 });

        if (cos.style === 'round') {
          for (const side of [-1, 1]) {
            const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 8, 18), frameMat);
            rim.position.set(side * 0.34, 0, 0);
            const lens = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.40, side: THREE.DoubleSide }));
            lens.position.set(side * 0.34, 0, 0.01);
            g.add(rim, lens);
          }
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), frameMat);
          g.add(bridge);
        } else if (cos.style === 'shades' || cos.style === 'prism') {
          const lMat = cos.style === 'prism'
            ? new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
            : new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.08, metalness: 0.9 });
          for (const side of [-1, 1]) {
            const lens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.09), lMat);
            lens.position.set(side * 0.34, 0, 0);
            if (cos.style === 'prism') lens.name = side < 0 ? 'cosPrismL' : 'cosPrismR';
            const border = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.32, 0.06), frameMat);
            border.position.set(side * 0.34, 0, -0.02);
            g.add(lens, border);
          }
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.07), frameMat);
          bridge.position.y = 0.07;
          g.add(bridge);
        } else if (cos.style === 'visor') {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.14), new THREE.MeshBasicMaterial({ color: cos.primary }));
          const core = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 0.16), new THREE.MeshBasicMaterial({ color: cos.accent }));
          g.add(bar, core);
        } else if (cos.style === 'star') {
          for (const side of [-1, 1]) {
            const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: cos.primary }));
            st.scale.set(1.0, 1.0, 0.28);
            st.position.set(side * 0.35, 0, 0);
            st.name = side < 0 ? 'cosSpin' : 'cosSpin2';
            g.add(st);
          }
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.06), lensMat);
          g.add(bridge);
        } else {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), frameMat);
          rim.position.set(0.35, 0, 0.02);
          const glass = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
          glass.position.set(0.35, 0, 0.03);
          const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 6), frameMat);
          chain.position.set(0.60, -0.22, 0);
          chain.rotation.z = 0.25;
          g.add(rim, glass, chain);
        }
        return g;
      },

      buildAuraMesh(cos) {
        const g = new THREE.Group();
        const pMat = new THREE.MeshBasicMaterial({ color: cos.primary, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const aMat = new THREE.MeshBasicMaterial({ color: cos.accent, transparent: true, opacity: 0.80, side: THREE.DoubleSide });

        if (cos.style === 'firefly') {
          const orbGroup = new THREE.Group();
          orbGroup.name = 'cosSpin';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), i % 2 === 0 ? pMat : aMat);
            dot.position.set(Math.cos(a) * 1.45, Math.sin(a * 2) * 0.35, Math.sin(a) * 1.45);
            orbGroup.add(dot);
          }
          g.add(orbGroup);
        } else if (cos.style === 'halo' || cos.style === 'rune') {
          const r = cos.style === 'rune' ? 1.85 : 1.45;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r, cos.style === 'rune' ? 0.12 : 0.09, 8, 28), pMat);
          ring.position.set(0, 0.35, -0.55);
          ring.name = 'cosSpinZ';
          g.add(ring);
          if (cos.style === 'rune') {
            const inner = new THREE.Mesh(new THREE.TorusGeometry(r * 0.65, 0.08, 6, 6), aMat);
            inner.position.set(0, 0.35, -0.55);
            inner.name = 'cosSpinZ2';
            g.add(inner);
          }
        } else if (cos.style === 'crystals') {
          const cg = new THREE.Group();
          cg.name = 'cosSpin';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), i % 2 === 0 ? pMat : aMat);
            sh.scale.set(0.7, 1.5, 0.7);
            sh.position.set(Math.cos(a) * 1.65, 0.35, Math.sin(a) * 1.65);
            cg.add(sh);
          }
          g.add(cg);
        } else {
          const wScale = cos.style === 'omniverse' ? 1.45 : (cos.style === 'angel' ? 1.3 : (cos.style === 'flamewings' ? 1.2 : 1.0));
          for (const side of [-1, 1]) {
            const wp = new THREE.Group();
            wp.position.set(side * 0.55, 0.45, -0.35);
            wp.name = side < 0 ? 'cosWingL' : 'cosWingR';
            const upper = new THREE.Mesh(new THREE.ConeGeometry(0.75 * wScale, 1.95 * wScale, 4), pMat);
            upper.scale.set(0.18, 1.0, 0.85);
            upper.rotation.z = -side * 1.15;
            upper.position.set(side * 0.92 * wScale, 0.45 * wScale, -0.15);
            const lower = new THREE.Mesh(new THREE.ConeGeometry(0.55 * wScale, 1.35 * wScale, 4), aMat);
            lower.scale.set(0.16, 1.0, 0.75);
            lower.rotation.z = -side * 1.85;
            lower.position.set(side * 0.68 * wScale, -0.18 * wScale, -0.18);
            wp.add(upper, lower);
            g.add(wp);
          }
          if (cos.style === 'angel' || cos.style === 'omniverse') {
            const backRing = new THREE.Mesh(new THREE.TorusGeometry(1.55 * wScale, 0.08, 8, 28), aMat);
            backRing.position.set(0, 0.65, -0.65);
            backRing.name = 'cosSpinZ';
            g.add(backRing);
          }
        }
        return g;
      },

      syncCosmetics3D(force = false) {
        if (typeof THREE === 'undefined' || typeof player === 'undefined') return;
        const eq = this.data.equipped || {};
        const key = `${eq.hat || ''}|${eq.glasses || ''}|${eq.aura || ''}|${player.activeDragonKey || ''}`;
        if (!force && key === this._mountedKey && this._mountedDragonGroup === player.dragonGroup) return;
        this._mountedKey = key;

        // 1. Mount on Local Worm Head & Body!
        if (player.wormGroup && player.wormSegments && player.wormSegments[0]) {
          if (this._mountedWormRig) {
            disposeRigCleanly(this._mountedWormRig.headRig);
            disposeRigCleanly(this._mountedWormRig.bodyRig);
          }
          const headRig = new THREE.Group();
          const bodyRig = new THREE.Group();
          if (eq.hat) {
            const cos = getCosmeticById(eq.hat);
            if (cos) { const m = this.buildHatMesh(cos); m.position.set(0, 0.82, 0.02); m.scale.setScalar(0.86); headRig.add(m); }
          }
          if (eq.glasses) {
            const cos = getCosmeticById(eq.glasses);
            if (cos) { const m = this.buildGlassesMesh(cos); m.position.set(0, 0.25, 0.85); m.scale.setScalar(0.95); headRig.add(m); }
          }
          if (eq.aura) {
            const cos = getCosmeticById(eq.aura);
            if (cos) { const m = this.buildAuraMesh(cos); m.position.set(0, 1.05, -0.95); m.scale.setScalar(1.0); bodyRig.add(m); }
          }
          player.wormSegments[0].add(headRig);
          player.wormGroup.add(bodyRig);
          this._mountedWormRig = { headRig, bodyRig };
        }

        // 2. Mount on Local Active Dragon Form!
        if (player.dragonGroup) {
          if (this._mountedDragonRig) disposeRigCleanly(this._mountedDragonRig);
          const dRig = new THREE.Group();
          if (eq.hat) {
            const cos = getCosmeticById(eq.hat);
            if (cos) { const m = this.buildHatMesh(cos); m.position.set(0, 4.98, 3.62); m.scale.setScalar(1.75); dRig.add(m); }
          }
          if (eq.glasses) {
            const cos = getCosmeticById(eq.glasses);
            if (cos) { const m = this.buildGlassesMesh(cos); m.position.set(0, 4.46, 4.55); m.scale.setScalar(1.95); dRig.add(m); }
          }
          if (eq.aura) {
            const cos = getCosmeticById(eq.aura);
            if (cos) { const m = this.buildAuraMesh(cos); m.position.set(0, 2.75, 0.0); m.scale.setScalar(2.35); dRig.add(m); }
          }
          player.dragonGroup.add(dRig);
          this._mountedDragonRig = dRig;
          this._mountedDragonGroup = player.dragonGroup;
        }
      },

      // ---- CO-OP MULTIPLAYER: MOUNT & ANIMATE REMOTE TEAMMATE 3D COSMETICS! ----
      syncRemoteTeammateCosmetics(av, cosObj, force = false) {
        if (!av || typeof THREE === 'undefined') return;
        const eq = (cosObj && typeof cosObj === 'object') ? cosObj : {};
        const key = `${eq.hat || ''}|${eq.glasses || ''}|${eq.aura || ''}|${eq.trail || ''}|${av.activeDragonKey || 'default'}`;
        av.cosTrailId = eq.trail || null;
        if (!force && av._cosKey === key && av._cosDragonTarget === av.dragonMesh) return;
        av._cosKey = key;
        av._cosDragonTarget = av.dragonMesh;

        if (av._cosWormHeadRig) disposeRigCleanly(av._cosWormHeadRig);
        if (av._cosWormBodyRig) disposeRigCleanly(av._cosWormBodyRig);
        if (av._cosDragonRig) disposeRigCleanly(av._cosDragonRig);
        av._cosWormHeadRig = null;
        av._cosWormBodyRig = null;
        av._cosDragonRig = null;

        // Mount 1:1 identically on Authentic Remote Worm Head & Body!
        const wormHead = (av.wormSegments && av.wormSegments[0]) || (av.wormMesh && av.wormMesh.children && av.wormMesh.children[0]);
        if (av.wormMesh && wormHead) {
          const wHeadRig = new THREE.Group();
          const wBodyRig = new THREE.Group();
          if (eq.hat) {
            const c = getCosmeticById(eq.hat);
            if (c) { const m = this.buildHatMesh(c); m.position.set(0, 0.82, 0.02); m.scale.setScalar(0.86); wHeadRig.add(m); }
          }
          if (eq.glasses) {
            const c = getCosmeticById(eq.glasses);
            if (c) { const m = this.buildGlassesMesh(c); m.position.set(0, 0.25, 0.85); m.scale.setScalar(0.95); wHeadRig.add(m); }
          }
          if (eq.aura) {
            const c = getCosmeticById(eq.aura);
            if (c) { const m = this.buildAuraMesh(c); m.position.set(0, 1.05, -0.95); m.scale.setScalar(1.0); wBodyRig.add(m); }
          }
          wormHead.add(wHeadRig);
          av.wormMesh.add(wBodyRig);
          av._cosWormHeadRig = wHeadRig;
          av._cosWormBodyRig = wBodyRig;
        }

        // Mount 1:1 identically on Authentic Remote Fierce 3D Dragon (all 8 Elemental Forms)!
        if (av.dragonMesh) {
          const dRig = new THREE.Group();
          if (eq.hat) {
            const c = getCosmeticById(eq.hat);
            if (c) { const m = this.buildHatMesh(c); m.position.set(0, 4.98, 3.62); m.scale.setScalar(1.75); dRig.add(m); }
          }
          if (eq.glasses) {
            const c = getCosmeticById(eq.glasses);
            if (c) { const m = this.buildGlassesMesh(c); m.position.set(0, 4.46, 4.55); m.scale.setScalar(1.95); dRig.add(m); }
          }
          if (eq.aura) {
            const c = getCosmeticById(eq.aura);
            if (c) { const m = this.buildAuraMesh(c); m.position.set(0, 2.75, 0.0); m.scale.setScalar(2.35); dRig.add(m); }
          }
          av.dragonMesh.add(dRig);
          av._cosDragonRig = dRig;
        }
      },

      updateRemoteTeammateCosmetics(av, dt, timeSec) {
        if (!av) return;
        if (av._cosWormHeadRig) this.animateCosmeticRig(av._cosWormHeadRig, timeSec);
        if (av._cosWormBodyRig) this.animateCosmeticRig(av._cosWormBodyRig, timeSec);
        if (av._cosDragonRig) this.animateCosmeticRig(av._cosDragonRig, timeSec);

        // Spawn remote teammate's 3D Motion Trail when they move!
        if (av.cosTrailId) {
          const cos = getCosmeticById(av.cosTrailId);
          if (cos) {
            const moved = av._lastTrailPos ? Math.hypot(av.x - av._lastTrailPos.x, av.z - av._lastTrailPos.z) : 0;
            av._lastTrailPos = { x: av.x, z: av.z };
            av._trailAccum = (av._trailAccum || 0) + dt;
            if (moved > 0.08 && av._trailAccum >= 0.085) {
              av._trailAccum = 0;
              this.spawnTrailParticleAt(cos, timeSec, av.x, av.y, av.z, Boolean(av.isDragon));
            }
          }
        }
      },

      animateCosmeticRig(rig, timeSec) {
        if (!rig) return;
        rig.traverse((obj) => {
          if (obj.name === 'cosSpin') obj.rotation.y = timeSec * 2.8;
          else if (obj.name === 'cosSpin2') { obj.rotation.y = -timeSec * 3.4; obj.rotation.z = timeSec * 2.0; }
          else if (obj.name === 'cosSpinZ') obj.rotation.z = timeSec * 2.4;
          else if (obj.name === 'cosSpinZ2') obj.rotation.z = -timeSec * 3.2;
          else if (obj.name === 'cosWingL') obj.rotation.y = 0.25 + Math.sin(timeSec * 8.5) * 0.35;
          else if (obj.name === 'cosWingR') obj.rotation.y = -0.25 - Math.sin(timeSec * 8.5) * 0.35;
          else if ((obj.name === 'cosPrismL' || obj.name === 'cosPrismR') && obj.material && obj.material.color) {
            obj.material.color.setHSL((timeSec * 0.45) % 1, 0.95, 0.60);
          }
        });
      },

      spawnTrailParticleAt(cos, timeSec, wx, wy, wz, isDragonForm) {
        if (typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
        if (this._trailParticles.length >= 64) {
          const old = this._trailParticles.shift();
          if (old && old.mesh) {
            scene.remove(old.mesh);
            if (old.mesh.geometry) old.mesh.geometry.dispose();
            if (old.mesh.material) old.mesh.material.dispose();
          }
        }
        const col = (Math.random() < 0.55) ? cos.primary : cos.accent;
        const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
        if (cos.style === 'rainbow') {
          mat.color.setHSL((timeSec * 0.65 + Math.random() * 0.15) % 1, 0.95, 0.62);
        }

        let geo;
        const sc = isDragonForm ? 1.65 : 1.0;
        if (cos.style === 'bubble' || cos.style === 'void') {
          geo = new THREE.SphereGeometry(0.28 * sc, 8, 8);
        } else if (cos.style === 'frost' || cos.style === 'starlight') {
          geo = new THREE.OctahedronGeometry(0.32 * sc, 0);
        } else if (cos.style === 'rainbow') {
          geo = new THREE.TorusGeometry(0.45 * sc, 0.10 * sc, 6, 14);
        } else if (cos.style === 'flame') {
          geo = new THREE.ConeGeometry(0.28 * sc, 0.72 * sc, 6);
        } else {
          geo = new THREE.BoxGeometry(0.34 * sc, 0.10 * sc, 0.34 * sc);
        }

        const mesh = new THREE.Mesh(geo, mat);
        const jitterX = (Math.random() - 0.5) * (isDragonForm ? 1.8 : 0.85);
        const jitterZ = (Math.random() - 0.5) * (isDragonForm ? 1.8 : 0.85);
        const baseY = wy + (isDragonForm ? 2.1 : 0.55) + Math.random() * 0.45;
        mesh.position.set(wx + jitterX, baseY, wz + jitterZ);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        scene.add(mesh);
        this._trailParticles.push({
          mesh,
          vy: (cos.style === 'flame' || cos.style === 'bubble') ? (1.4 + Math.random() * 1.2) : (0.35 + Math.random() * 0.5),
          life: 0.78,
          maxLife: 0.78
        });
      },

      updateCosmetics3D(dt, timeSec) {
        if (typeof player === 'undefined') return;
        if (player.dragonGroup && player.dragonGroup !== this._mountedDragonGroup) {
          this.syncCosmetics3D(true);
        }
        if (this._mountedWormRig) {
          this.animateCosmeticRig(this._mountedWormRig.headRig, timeSec);
          this.animateCosmeticRig(this._mountedWormRig.bodyRig, timeSec);
        }
        if (this._mountedDragonRig) {
          this.animateCosmeticRig(this._mountedDragonRig, timeSec);
        }

        this.checkBossDefeatPoints();

        const trailId = this.data.equipped && this.data.equipped.trail;
        if (trailId && typeof gameState !== 'undefined' && gameState.started && !gameState.modalOpen) {
          const cos = getCosmeticById(trailId);
          if (cos) {
            const moved = this._lastTrailPos
              ? Math.hypot(player.x - this._lastTrailPos.x, player.z - this._lastTrailPos.z)
              : 1;
            this._lastTrailPos = { x: player.x, z: player.z };
            this._trailAccum += dt;
            if (moved > 0.06 && this._trailAccum >= 0.055) {
              this._trailAccum = 0;
              this.spawnTrailParticleAt(cos, timeSec, player.x, player.y, player.z, Boolean(gameState.isDragon));
            }
          }
        }

        for (let i = this._trailParticles.length - 1; i >= 0; i--) {
          const p = this._trailParticles[i];
          p.life -= dt;
          if (p.life <= 0) {
            if (typeof scene !== 'undefined' && scene) scene.remove(p.mesh);
            if (p.mesh.geometry) p.mesh.geometry.dispose();
            if (p.mesh.material) p.mesh.material.dispose();
            this._trailParticles.splice(i, 1);
            continue;
          }
          p.mesh.position.y += p.vy * dt;
          p.mesh.rotation.y += dt * 3.2;
          const frac = p.life / p.maxLife;
          p.mesh.scale.setScalar(0.35 + frac * 0.85);
          if (p.mesh.material) p.mesh.material.opacity = frac * 0.88;
        }
      },

      // =========================================================================
      // MAIN MENU RUBY GACHA MODAL UI (COMPACT 2×4 NO-SCROLL + MYSTERY INDEX!)
      // =========================================================================
      setModalStatus(msg, tone = 'info') {
        const el = document.getElementById('ruby-modal-status');
        if (!el) return;
        el.textContent = msg;
        el.className = tone === 'error'
          ? 'text-xs sm:text-sm font-extrabold text-rose-300 mt-0.5'
          : (tone === 'success'
            ? 'text-xs sm:text-sm font-extrabold text-emerald-300 mt-0.5'
            : 'text-xs sm:text-sm font-bold text-amber-200/90 mt-0.5');
      },

      updateMenuRubyDisplay() {
        const badge = document.getElementById('menu-ruby-count');
        if (badge) badge.textContent = `♦️ ${this.data.rubies.toLocaleString()}`;
        const bal = document.getElementById('ruby-modal-balance');
        if (bal) bal.textContent = this.data.rubies.toLocaleString();
        const shEl = document.getElementById('ruby-modal-shards');
        if (shEl) shEl.textContent = (this.data.shards || 0).toLocaleString();
      },

      setTab(tab) {
        this._activeTab = tab;
        this.renderModal();
      },

      setIndexFilter(flt) {
        this._indexFilter = flt || 'all';
        this.renderModal();
      },

      openModal() {
        this.updateMenuRubyDisplay();
        this.renderModal();
        const m = document.getElementById('ruby-gacha-modal');
        if (m) m.classList.remove('hidden');
      },

      closeModal() {
        this.closeAltarCutscene();
        const m = document.getElementById('ruby-gacha-modal');
        if (m) m.classList.add('hidden');
      },

      renderModal() {
        this.updateMenuRubyDisplay();
        const tab = this._activeTab;

        const discAncient = ANCIENT_GOODS_CATALOG.filter((a) => (this.data.ancient[a.id] || 0) > 0).length;
        const discCos = COSMETICS_CATALOG.filter((c) => Boolean(this.data.cosmetics[c.id])).length;
        const totalDisc = discAncient + discCos;
        const idxTabBtn = document.querySelector('[data-ruby-tab="index"]');
        if (idxTabBtn) idxTabBtn.textContent = `📖 Index (${totalDisc}/64)`;

        document.querySelectorAll('[data-ruby-tab]').forEach((b) => {
          const active = b.dataset.rubyTab === tab;
          b.className = active
            ? 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-black bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 text-white border-2 border-yellow-100 shadow-lg'
            : 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-black bg-white/10 text-sky-100 border border-white/20 hover:bg-white/20';
        });

        const gachaView = document.getElementById('ruby-gacha-pools-view');
        const indexView = document.getElementById('ruby-index-view');
        const wardView = document.getElementById('ruby-wardrobe-view');
        if (gachaView) gachaView.classList.toggle('hidden', tab !== 'ancient' && tab !== 'cosmetic');
        if (indexView) indexView.classList.toggle('hidden', tab !== 'index');
        if (wardView) wardView.classList.toggle('hidden', tab !== 'wardrobe');

        if (tab === 'index') {
          this.renderIndexView(discAncient, discCos);
          return;
        }
        if (tab === 'wardrobe') {
          this.renderWardrobeView();
          return;
        }

        // COMPACT 2×4 MYSTERY TIER GRID (ZERO SCROLLING & ZERO SPOILERS!)
        const kind = tab === 'cosmetic' ? 'cosmetic' : 'ancient';
        const infoEl = document.getElementById('ruby-pool-rule-banner');
        if (infoEl) {
          infoEl.innerHTML = kind === 'ancient'
            ? '🏺 <b>Ancient Goods Altar (30% Relic • 70% 🔺 Ruby Shards [1–2× Cost]):</b> Use <b>🔺 Ruby Shards</b> to level up discovered Ancient Goods up to <b>Lv.999</b>! Duplicate Relics also <b>LvUp + 20% ♦️ Refund</b>.'
            : '✨ <b>3D Cosmetics Altar (30% Cosmetic • 70% 🔺 Ruby Shards [1–2× Cost] • 2× Price):</b> Purely visual 3D Hats, Glasses, Auras &amp; Trails (Co-op visible!). Duplicate Cosmetics refund <b>80% ♦️</b>!';
        }

        const tiersGrid = document.getElementById('ruby-tiers-grid');
        if (!tiersGrid) return;

        tiersGrid.innerHTML = RUBY_TIERS.map((tm) => {
          const cost1 = kind === 'cosmetic' ? tm.cosmeticCost : tm.ancientCost;
          const cost10 = cost1 * 10;
          const items = kind === 'cosmetic'
            ? COSMETICS_CATALOG.filter((c) => c.tier === tm.tier)
            : ANCIENT_GOODS_CATALOG.filter((a) => a.tier === tm.tier);
          const can1 = this.data.rubies >= cost1;
          const can10 = this.data.rubies >= cost10;
          const ownedCnt = items.filter((it) => kind === 'cosmetic' ? Boolean(this.data.cosmetics[it.id]) : (this.data.ancient[it.id] || 0) > 0).length;

          // 4 Mystery Silhouette Chips (Blackened '?' until discovered — never spoils unknown names!)
          const pipsHtml = items.map((it) => {
            const owned = kind === 'cosmetic' ? Boolean(this.data.cosmetics[it.id]) : (this.data.ancient[it.id] || 0) > 0;
            return owned
              ? `<span title="${escapeHtml(it.name)}" class="w-8 h-8 rounded-xl bg-slate-950/90 border-2 ${tm.border} flex items-center justify-center text-base shadow">${it.icon}</span>`
              : `<span title="??? Undiscovered" class="w-8 h-8 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center font-display font-bold text-sm text-slate-500 shadow-inner">?</span>`;
          }).join('');

          return `
            <div class="rounded-2xl border-2 ${tm.border} bg-gradient-to-b ${tm.grad} p-3 flex flex-col justify-between gap-2 shadow-xl text-center">
              <div class="flex items-center justify-between gap-1">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${tm.badge}">T${tm.tier}</span>
                <span class="text-[10px] font-black text-amber-200 tabular-nums">${ownedCnt}/4 Found</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-950/80 border border-rose-400/50 text-[10px] font-black text-rose-200 tabular-nums">${cost1.toLocaleString()} ♦️</span>
              </div>

              <div class="py-0.5">
                <div class="text-3xl leading-none mb-1 drop-shadow">${tm.icon}</div>
                <div class="font-display font-bold text-sm sm:text-base text-white leading-tight truncate">${tm.name}</div>
                <div class="text-[10px] font-bold text-rose-200/90">30% ${kind === 'cosmetic' ? 'Visual' : 'Relic'} • 1–${(cost1 * 2).toLocaleString()} 🔺</div>
              </div>

              <div class="flex items-center justify-center gap-1.5 py-0.5">${pipsHtml}</div>

              <div class="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-white/15">
                <button type="button" data-ruby-pull="${kind}:${tm.tier}:1" ${can1 ? '' : 'disabled'} class="btn-cartoon rounded-xl py-1.5 font-display font-bold text-[11px] ${can1 ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white' : 'bg-slate-800/90 text-slate-500 border border-slate-700'}">
                  ♦️ 1× (${cost1.toLocaleString()})
                </button>
                <button type="button" data-ruby-pull="${kind}:${tm.tier}:10" ${can10 ? '' : 'disabled'} class="btn-cartoon rounded-xl py-1.5 font-display font-bold text-[11px] ${can10 ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 text-slate-950' : 'bg-slate-800/90 text-slate-500 border border-slate-700'}">
                  ✨ 10×
                </button>
              </div>
            </div>
          `;
        }).join('');

        tiersGrid.querySelectorAll('[data-ruby-pull]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const [k, t, c] = btn.dataset.rubyPull.split(':');
            this.performRubyPull(k, Number(t), Number(c));
          });
        });
      },

      renderIndexView(discAncient, discCos) {
        const progEl = document.getElementById('ruby-index-progress');
        const barEl = document.getElementById('ruby-index-bar');
        const gridEl = document.getElementById('ruby-index-grid');
        if (!gridEl) return;

        const totalAll = ANCIENT_GOODS_CATALOG.length + COSMETICS_CATALOG.length;
        const totalDisc = discAncient + discCos;
        if (progEl) {
          progEl.textContent = `Discovered: ${totalDisc} / ${totalAll} (🏺 Ancient: ${discAncient}/32 • ✨ Cosmetics: ${discCos}/32)`;
        }
        if (barEl) barEl.style.width = `${Math.round((totalDisc / Math.max(1, totalAll)) * 100)}%`;

        document.querySelectorAll('[data-ruby-idx-filter]').forEach((b) => {
          const on = b.dataset.rubyIdxFilter === this._indexFilter;
          b.className = on
            ? 'px-3 py-1 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 border-2 border-yellow-100 shadow'
            : 'px-3 py-1 rounded-full text-[11px] font-black bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800';
        });

        const entries = [
          ...ANCIENT_GOODS_CATALOG.map((it) => ({
            kind: 'ancient',
            item: it,
            owned: (this.data.ancient[it.id] || 0) > 0,
            level: this.data.ancient[it.id] || 0
          })),
          ...COSMETICS_CATALOG.map((it) => ({
            kind: 'cosmetic',
            item: it,
            owned: Boolean(this.data.cosmetics[it.id]),
            equipped: this.data.equipped[it.slot] === it.id
          }))
        ].filter((e) => {
          if (this._indexFilter === 'ancient' && e.kind !== 'ancient') return false;
          if (this._indexFilter === 'cosmetic' && e.kind !== 'cosmetic') return false;
          if (this._indexFilter === 'owned' && !e.owned) return false;
          if (this._indexFilter === 'locked' && e.owned) return false;
          return true;
        });

        if (entries.length === 0) {
          gridEl.innerHTML = '<div class="col-span-full py-8 text-center text-xs font-bold text-slate-400">No items match this filter yet — offer Rubies at the Altar to discover new relics &amp; cosmetics!</div>';
          return;
        }

        gridEl.innerHTML = entries.map((e) => {
          const it = e.item;
          const tm = getRubyTierMeta(it.tier);

          // BLACKENED UNKNOWN SILHOUETTE (Just like the 30-Gem Trophy Vault!)
          if (!e.owned) {
            return `
              <div class="rounded-2xl border-2 border-slate-800 bg-slate-950/95 p-3 flex items-center gap-3 text-left opacity-95">
                <div class="w-12 h-12 rounded-2xl bg-black border-2 border-slate-700 flex items-center justify-center shrink-0 shadow-inner">
                  <span class="font-display font-bold text-2xl text-slate-500">?</span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <span class="px-2 py-0.2 rounded-full text-[9px] font-black uppercase bg-slate-800 text-slate-400">T${it.tier} • ${e.kind === 'ancient' ? '🏺 Ancient' : '✨ Cosmetic'}</span>
                    <span class="ml-auto px-1.5 py-0.2 rounded-full bg-slate-900 border border-slate-700 text-[9px] font-black text-slate-500">🔒 LOCKED</span>
                  </div>
                  <div class="font-display font-bold text-sm text-slate-400 truncate">??? Unknown ${e.kind === 'ancient' ? 'Relic' : 'Cosmetic'}</div>
                  <div class="text-[10px] font-bold text-slate-500 italic truncate">Offer ♦️ at Tier ${it.tier} (${tm.name}) Altar to unveil!</div>
                </div>
              </div>
            `;
          }

          // DISCOVERED / UNVEILED ITEM CARD
          if (e.kind === 'ancient') {
            const isMax = e.level >= ANCIENT_MAX_LEVEL;
            const cost1 = getAncientUpgradeShardCost(it, e.level);
            const can1 = !isMax && (this.data.shards || 0) >= cost1;
            const plan10 = this.getAncientMultiUpgradePlan(it, 10);
            const upgRow = isMax
              ? '<div class="mt-1.5"><span class="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black">✨ MAX Lv.999</span></div>'
              : `<div class="flex items-center gap-1.5 mt-1.5">
                  <button type="button" data-upg-ancient="${it.id}:1" ${can1 ? '' : 'disabled'} class="px-2 py-0.5 rounded-lg text-[10px] font-black ${can1 ? 'bg-rose-500 hover:bg-rose-400 text-white' : 'bg-slate-800 text-slate-500'}">⬆️ +1 (${cost1.toLocaleString()} 🔺)</button>
                  ${plan10.steps > 1 ? `<button type="button" data-upg-ancient="${it.id}:${plan10.steps}" class="px-2 py-0.5 rounded-lg text-[10px] font-black bg-amber-400 hover:bg-amber-300 text-slate-950">+${plan10.steps} (${plan10.totalCost.toLocaleString()} 🔺)</button>` : ''}
                </div>`;
            return `
              <div class="rounded-2xl border-2 ${tm.border} bg-gradient-to-br ${tm.grad} p-3 flex items-center gap-3 text-left shadow-lg">
                <div class="w-12 h-12 rounded-2xl bg-slate-950/90 border-2 ${tm.border} flex items-center justify-center text-2xl shrink-0">${it.icon}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <span class="px-2 py-0.2 rounded-full text-[9px] font-black uppercase ${tm.badge}">T${it.tier} 🏺 Ancient</span>
                    <span class="ml-auto px-2 py-0.2 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black">Lv.${e.level}</span>
                  </div>
                  <div class="font-display font-bold text-sm text-white truncate">${escapeHtml(it.name)}</div>
                  <div class="text-[11px] font-extrabold text-amber-200 truncate">${formatAncientValue(it, e.level)} <span class="text-slate-300 text-[10px]">(${formatAncientPerLv(it)})</span></div>
                  ${upgRow}
                </div>
              </div>
            `;
          } else {
            return `
              <div class="rounded-2xl border-2 ${e.equipped ? 'border-cyan-300 bg-cyan-950/55' : `${tm.border} bg-gradient-to-br ${tm.grad}`} p-3 flex items-center gap-3 text-left shadow-lg">
                <div class="w-12 h-12 rounded-2xl bg-slate-950/90 border-2 ${tm.border} flex items-center justify-center text-2xl shrink-0">${it.icon}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <span class="px-2 py-0.2 rounded-full text-[9px] font-black uppercase ${tm.badge}">T${it.tier} ${it.slot}</span>
                    <button type="button" data-idx-cos-eq="${it.id}" class="ml-auto px-2 py-0.2 rounded-full text-[10px] font-black ${e.equipped ? 'bg-cyan-400 text-slate-950' : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'}">${e.equipped ? '★ ON' : 'Equip'}</button>
                  </div>
                  <div class="font-display font-bold text-sm text-white truncate">${escapeHtml(it.name)}</div>
                  <div class="text-[10px] font-bold text-cyan-200/90 truncate">${escapeHtml(it.desc)}</div>
                </div>
              </div>
            `;
          }
        }).join('');

        gridEl.querySelectorAll('[data-idx-cos-eq]').forEach((btn) => {
          btn.addEventListener('click', () => this.toggleEquipCosmetic(btn.dataset.idxCosEq));
        });
        gridEl.querySelectorAll('[data-upg-ancient]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const [aid, stp] = btn.dataset.upgAncient.split(':');
            this.upgradeAncientGoodWithShards(aid, Number(stp) || 1);
          });
        });
      },

      renderWardrobeView() {
        const slotsEl = document.getElementById('ruby-wardrobe-slots');
        if (slotsEl) {
          slotsEl.innerHTML = COSMETIC_SLOTS.map((s) => {
            const cid = this.data.equipped[s.key];
            const cos = cid ? getCosmeticById(cid) : null;
            const tm = cos ? getRubyTierMeta(cos.tier) : null;
            if (cos) {
              return `
                <div class="rounded-2xl border-2 ${tm.border} bg-gradient-to-b ${tm.grad} p-3 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0 text-left">
                    <span class="text-2xl shrink-0">${cos.icon}</span>
                    <div class="min-w-0">
                      <div class="text-[10px] font-black uppercase text-amber-200">${s.icon} ${s.label} (Tier ${cos.tier})</div>
                      <div class="font-display font-bold text-xs sm:text-sm text-white truncate">${escapeHtml(cos.name)}</div>
                    </div>
                  </div>
                  <button type="button" data-ward-eq="${cos.id}" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-white text-[10px] font-black shrink-0">Remove</button>
                </div>
              `;
            }
            return `
              <div class="rounded-2xl border border-dashed border-white/20 bg-slate-950/50 p-3 flex items-center gap-2.5 text-left">
                <span class="text-xl opacity-45">${s.icon}</span>
                <div>
                  <div class="text-[10px] font-black uppercase text-slate-400">${s.label} Slot</div>
                  <div class="text-xs font-bold text-slate-500">None Equipped</div>
                </div>
              </div>
            `;
          }).join('');
          slotsEl.querySelectorAll('[data-ward-eq]').forEach((b) => {
            b.addEventListener('click', () => this.toggleEquipCosmetic(b.dataset.wardEq));
          });
        }

        const cosListEl = document.getElementById('ruby-wardrobe-cosmetics');
        if (cosListEl) {
          const ownedCos = COSMETICS_CATALOG.filter((c) => this.data.cosmetics[c.id]);
          if (ownedCos.length === 0) {
            cosListEl.innerHTML = '<div class="col-span-full py-5 text-center text-xs font-bold text-slate-400 bg-slate-950/60 rounded-2xl border border-dashed border-white/15">No Cosmetics unlocked yet — offer Rubies at the ✨ Cosmetics Altar!</div>';
          } else {
            cosListEl.innerHTML = ownedCos.map((c) => {
              const tm = getRubyTierMeta(c.tier);
              const isEq = this.data.equipped[c.slot] === c.id;
              return `
                <div class="rounded-2xl border-2 ${isEq ? 'border-cyan-300 bg-cyan-950/45' : `${tm.border} bg-slate-900/90`} p-3 flex flex-col justify-between gap-2 text-left">
                  <div class="flex items-start gap-2.5">
                    <span class="text-2xl shrink-0">${c.icon}</span>
                    <div class="min-w-0">
                      <div class="font-display font-bold text-xs sm:text-sm text-white truncate">${escapeHtml(c.name)}</div>
                      <div class="text-[10px] font-black text-amber-300 uppercase">Tier ${c.tier} • ${c.slot} • 0 Stats</div>
                      <div class="text-[10px] font-bold text-slate-300 mt-0.5 leading-snug">${escapeHtml(c.desc)}</div>
                    </div>
                  </div>
                  <button type="button" data-ward-eq="${c.id}" class="btn-cartoon w-full rounded-xl py-1.5 font-display font-bold text-xs ${isEq ? 'bg-slate-700 text-white' : 'bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950'}">
                    ${isEq ? '✓ EQUIPPED (Unequip)' : `EQUIP ${c.slot.toUpperCase()}`}
                  </button>
                </div>
              `;
            }).join('');
            cosListEl.querySelectorAll('[data-ward-eq]').forEach((b) => {
              b.addEventListener('click', () => this.toggleEquipCosmetic(b.dataset.wardEq));
            });
          }
        }

        const boostEl = document.getElementById('ruby-ancient-totals');
        if (boostEl) {
          const a = this.getAncientBonuses();
          const chips = [];
          if (a.coinPct > 0)      chips.push(`🪙 +${a.coinPct.toFixed(2)}% Coins`);
          if (a.allDmgPct > 0)    chips.push(`⚔️ +${a.allDmgPct.toFixed(2)}% All DMG`);
          if (a.expPct > 0)       chips.push(`⭐ +${a.expPct.toFixed(2)}% EXP`);
          if (a.speedPct > 0)     chips.push(`💨 +${a.speedPct.toFixed(2)}% Speed`);
          if (a.atkSpdPct > 0)    chips.push(`⚡ +${a.atkSpdPct.toFixed(2)}% AtkSpd`);
          if (a.dragonHp > 0)     chips.push(`🐉 +${Math.round(a.dragonHp)} Dragon HP`);
          if (a.firePct > 0)      chips.push(`🔥 +${a.firePct.toFixed(2)}% Dragon Fire`);
          if (a.critPct > 0)      chips.push(`🎯 +${a.critPct.toFixed(2)}% Crit`);
          if (a.magnet > 0)       chips.push(`🧲 +${a.magnet.toFixed(2)}m Magnet`);
          if (a.restPct > 0)      chips.push(`🌿 +${a.restPct.toFixed(2)}% [Z] Rest`);
          if (a.bossDmgPct > 0)   chips.push(`🦖 +${a.bossDmgPct.toFixed(2)}% Boss DMG`);
          if (a.dmgRedPct > 0)    chips.push(`🛡️ +${a.dmgRedPct.toFixed(2)}% DMG Red.`);
          if (a.startCoins > 0)   chips.push(`💰 +${a.startCoins} Start Coins`);
          if (a.startGems > 0)    chips.push(`💎 +${a.startGems} Start Gems`);
          if (a.doubleMatPct > 0) chips.push(`⚗️ +${a.doubleMatPct.toFixed(2)}% 2× Mats`);
          if (a.ultCdrSec > 0)    chips.push(`⏳ -${Math.min(4.0, a.ultCdrSec).toFixed(3)}s Ult CD`);
          boostEl.innerHTML = chips.length > 0
            ? chips.map((c) => `<span class="px-2.5 py-1 rounded-xl bg-amber-950/75 border border-amber-400/50 text-amber-200 text-xs font-extrabold">${c}</span>`).join('')
            : '<span class="text-xs font-bold text-slate-400">No Ancient Goods discovered yet — earn ♦️ Rubies from runs and offer them at the Altar!</span>';
        }

        const upgGridEl = document.getElementById('ruby-wardrobe-ancient-upgrade');
        if (upgGridEl) {
          const ownedAnc = ANCIENT_GOODS_CATALOG.filter((it) => (this.data.ancient[it.id] || 0) > 0);
          if (ownedAnc.length === 0) {
            upgGridEl.innerHTML = '<div class="col-span-full py-4 text-center text-xs font-bold text-slate-400 bg-slate-950/60 rounded-2xl border border-dashed border-white/15">Discover Ancient Goods at the 🏺 Altar first — then spend your 🔺 Ruby Shards here to level them up to Lv.999!</div>';
          } else {
            upgGridEl.innerHTML = ownedAnc.map((it) => {
              const lv = this.data.ancient[it.id] || 1;
              const tm = getRubyTierMeta(it.tier);
              const isMax = lv >= ANCIENT_MAX_LEVEL;
              const c1 = getAncientUpgradeShardCost(it, lv);
              const can1 = !isMax && (this.data.shards || 0) >= c1;
              const p10 = this.getAncientMultiUpgradePlan(it, 10);
              return `
                <div class="rounded-2xl border-2 ${tm.border} bg-gradient-to-br ${tm.grad} p-2.5 flex flex-col justify-between gap-2 text-left">
                  <div class="flex items-start gap-2">
                    <span class="text-2xl shrink-0">${it.icon}</span>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-1">
                        <span class="font-display font-bold text-xs text-white truncate">${escapeHtml(it.name)}</span>
                        <span class="px-1.5 py-0.2 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0">Lv.${lv}</span>
                      </div>
                      <div class="text-[10px] font-extrabold text-amber-200 truncate">${formatAncientValue(it, lv)}</div>
                      <div class="text-[9px] font-bold text-slate-300">T${it.tier} • ${formatAncientPerLv(it)}</div>
                    </div>
                  </div>
                  ${isMax
                    ? '<div class="text-center py-1 rounded-xl bg-amber-400 text-slate-950 text-[10px] font-black">✨ MAX Lv.999</div>'
                    : `<div class="grid ${p10.steps > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1">
                        <button type="button" data-ward-upg="${it.id}:1" ${can1 ? '' : 'disabled'} class="btn-cartoon rounded-xl py-1 font-display font-bold text-[10px] ${can1 ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white' : 'bg-slate-800 text-slate-500'}">⬆️ +1 (${c1.toLocaleString()} 🔺)</button>
                        ${p10.steps > 1 ? `<button type="button" data-ward-upg="${it.id}:${p10.steps}" class="btn-cartoon rounded-xl py-1 font-display font-bold text-[10px] bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950">⚡ +${p10.steps} (${p10.totalCost.toLocaleString()} 🔺)</button>` : ''}
                      </div>`
                  }
                </div>
              `;
            }).join('');
            upgGridEl.querySelectorAll('[data-ward-upg]').forEach((b) => {
              b.addEventListener('click', () => {
                const [aid, stp] = b.dataset.wardUpg.split(':');
                this.upgradeAncientGoodWithShards(aid, Number(stp) || 1);
              });
            });
          }
        }
      },

      // =========================================================================
      // NON-INVASIVE GAMEPLAY HOOKS (COINS, GEMS, KILLS, BOSSES, START, END!)
      // =========================================================================
      installHooks() {
        if (this._hooksInstalled) return;
        this._hooksInstalled = true;

        if (typeof window.modifyCoins === 'function' && !window.modifyCoins._rubyHooked) {
          const origMC = window.modifyCoins;
          const wrappedMC = function (delta) {
            const res = origMC.apply(this, arguments);
            if (delta > 0 && typeof gameState !== 'undefined' && gameState.started) {
              RubyMetaSystem.addRunPoints(Math.min(600, Math.round(delta * 2)));
            }
            return res;
          };
          wrappedMC._rubyHooked = true;
          window.modifyCoins = wrappedMC;
        }

        if (typeof window.modifyGems === 'function' && !window.modifyGems._rubyHooked) {
          const origMG = window.modifyGems;
          const wrappedMG = function (delta) {
            const res = origMG.apply(this, arguments);
            if (delta > 0 && typeof gameState !== 'undefined' && gameState.started) {
              RubyMetaSystem.addRunPoints(Math.min(900, Math.round(delta * 15)));
            }
            return res;
          };
          wrappedMG._rubyHooked = true;
          window.modifyGems = wrappedMG;
        }

        if (typeof window.damageEnemy === 'function' && !window.damageEnemy._rubyHooked) {
          const origDE = window.damageEnemy;
          const wrappedDE = function (enemy, index, dmg, knockX, knockZ, opts) {
            const wasAlive = Boolean(enemy && enemy.hp > 0);
            const eType = enemy ? enemy.type : null;
            const isElite = Boolean(enemy && enemy.eliteId);
            const isOver = Boolean(enemy && enemy.isOverleveled);
            const isRemote = Boolean(opts && opts._coopCreditPeerId);
            const res = origDE.apply(this, arguments);
            if (wasAlive && enemy && enemy.hp <= 0 && !isRemote) {
              const tier = (eType && typeof getEnemyTier === 'function') ? getEnemyTier(eType) : 'basic';
              let pts = tier === 'special' ? 160 : (tier === 'spirit' ? 85 : (tier === 'strong' ? 70 : 30));
              if (isElite) pts += 45;
              if (isOver) pts += 55;
              RubyMetaSystem.addRunPoints(pts);
            }
            return res;
          };
          wrappedDE._rubyHooked = true;
          window.damageEnemy = wrappedDE;
        }

        if (window.CoopMultiplayer && typeof window.CoopMultiplayer.applyRemoteEnemyDead === 'function' && !window.CoopMultiplayer.applyRemoteEnemyDead._rubyHooked) {
          const origRED = window.CoopMultiplayer.applyRemoteEnemyDead;
          const wrappedRED = function (deadMsg) {
            const res = origRED.apply(this, arguments);
            if (deadMsg && deadMsg.killerId === this.myId && !this.isHost) {
              const tier = deadMsg.tier || 'basic';
              const pts = tier === 'special' ? 160 : (tier === 'spirit' ? 85 : (tier === 'strong' ? 70 : 30));
              RubyMetaSystem.addRunPoints(pts);
            }
            return res;
          };
          wrappedRED._rubyHooked = true;
          window.CoopMultiplayer.applyRemoteEnemyDead = wrappedRED;
        }

        if (typeof window.getEquipmentBonuses === 'function' && !window.getEquipmentBonuses._rubyHooked) {
          const origGEB = window.getEquipmentBonuses;
          const wrappedGEB = function () {
            const res = origGEB.apply(this, arguments);
            if (res && !res._rubyApplied) {
              RubyMetaSystem.applyAncientBonusesToEquipment(res);
              res._rubyApplied = true;
            }
            return res;
          };
          wrappedGEB._rubyHooked = true;
          window.getEquipmentBonuses = wrappedGEB;
        }

        if (typeof window.resetRunState === 'function' && !window.resetRunState._rubyHooked) {
          const origRRS = window.resetRunState;
          const wrappedRRS = function () {
            const res = origRRS.apply(this, arguments);
            // Bug fix: guarantee Hold-[Z] Rest never stays sticky across runs!
            if (typeof player !== 'undefined') player.isResting = false;
            if (typeof input !== 'undefined') input.restHeld = false;
            RubyMetaSystem.resetRunPoints();
            RubyMetaSystem.applyStartingRunAncientResources();
            if (typeof syncDragonMaxHpFromGear === 'function') syncDragonMaxHpFromGear();
            RubyMetaSystem.syncCosmetics3D(true);
            return res;
          };
          wrappedRRS._rubyHooked = true;
          window.resetRunState = wrappedRRS;
        }

        if (typeof window.returnToMainMenu === 'function' && !window.returnToMainMenu._rubyHooked) {
          const origRMM = window.returnToMainMenu;
          const wrappedRMM = function () {
            if (typeof player !== 'undefined') player.isResting = false;
            if (typeof input !== 'undefined') input.restHeld = false;
            const res = origRMM.apply(this, arguments);
            RubyMetaSystem.syncCosmetics3D(true);
            RubyMetaSystem.updateMenuRubyDisplay();
            return res;
          };
          wrappedRMM._rubyHooked = true;
          window.returnToMainMenu = wrappedRMM;
        }

        if (typeof window.syncDragonElementModel === 'function' && !window.syncDragonElementModel._rubyHooked) {
          const origSDEM = window.syncDragonElementModel;
          const wrappedSDEM = function () {
            const res = origSDEM.apply(this, arguments);
            RubyMetaSystem.syncCosmetics3D(true);
            return res;
          };
          wrappedSDEM._rubyHooked = true;
          window.syncDragonElementModel = wrappedSDEM;
        }

        if (typeof window.triggerVictory === 'function' && !window.triggerVictory._rubyHooked) {
          const origTV = window.triggerVictory;
          const wrappedTV = function () {
            RubyMetaSystem.awardEndOfRunRubies(true);
            return origTV.apply(this, arguments);
          };
          wrappedTV._rubyHooked = true;
          window.triggerVictory = wrappedTV;
        }

        if (typeof window.triggerGameOver === 'function' && !window.triggerGameOver._rubyHooked) {
          const origTGO = window.triggerGameOver;
          const wrappedTGO = function () {
            const isCoopNotEnded = Boolean(window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && !window.CoopMultiplayer.matchEnded);
            if (!isCoopNotEnded) {
              RubyMetaSystem.awardEndOfRunRubies(false);
            }
            return origTGO.apply(this, arguments);
          };
          wrappedTGO._rubyHooked = true;
          window.triggerGameOver = wrappedTGO;
        }

        if (window.CoopMultiplayer && typeof window.CoopMultiplayer.openSquadMvpModal === 'function' && !window.CoopMultiplayer.openSquadMvpModal._rubyHooked) {
          const origMVP = window.CoopMultiplayer.openSquadMvpModal;
          const wrappedMVP = function (statsList, isWin, fromNetwork) {
            RubyMetaSystem.awardEndOfRunRubies(Boolean(isWin));
            return origMVP.apply(this, arguments);
          };
          wrappedMVP._rubyHooked = true;
          window.CoopMultiplayer.openSquadMvpModal = wrappedMVP;
        }
      },

      bindUI() {
        const bind = (id, fn) => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('click', fn);
        };
        bind('btn-menu-ruby-gacha', () => {
          if (typeof sound !== 'undefined') { sound.unlock(); if (typeof sound.playUiClick === 'function') sound.playUiClick(); }
          this.openModal();
        });
        bind('btn-close-ruby-modal', () => {
          if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
          this.closeModal();
        });
        bind('btn-skip-ruby-altar', () => {
          this.finishAltarCutsceneReveal();
        });
        bind('btn-close-ruby-pull-overlay', () => {
          this.closeAltarCutscene();
        });
        const modalOuter = document.getElementById('ruby-gacha-modal');
        if (modalOuter) {
          modalOuter.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'ruby-gacha-modal' && (!this.altarCutscene.active || this.altarCutscene.stage === 'revealed')) {
              this.closeModal();
            }
          });
        }
        document.querySelectorAll('[data-ruby-tab]').forEach((b) => {
          b.addEventListener('click', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.setTab(b.dataset.rubyTab || 'ancient');
          });
        });
        document.querySelectorAll('[data-ruby-idx-filter]').forEach((b) => {
          b.addEventListener('click', () => {
            if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
            this.setIndexFilter(b.dataset.rubyIdxFilter || 'all');
          });
        });
      },

      init() {
        this.load();
        this.bindUI();
        this.installHooks();
        this.updateMenuRubyDisplay();
      }
    };

    window.RubyMetaSystem = RubyMetaSystem;
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', () => RubyMetaSystem.init(), { once: true });
    } else {
      RubyMetaSystem.init();
    }
