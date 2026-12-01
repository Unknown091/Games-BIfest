    'use strict';

    /* =========================================================================
       10. COIN GACHA (GEMS FARMING) + GEM GACHA (CHEST CUTSCENE, 80 PITY & GEAR)
       ========================================================================= */
    const GACHA_COSTS = {
      classic: 5,
      mega: 10,
      roulette: 15
    };

    const COIN_GACHA_GEM_REWARDS = {
      classic: 3,   // 3-slot Diamond jackpot gives 3 Gems
      mega: 5,      // 5-slot Diamond jackpot gives 5 Gems
      roulette: 10  // Roulette Diamond pocket gives 10 Gems
    };

    const COIN_GACHA_SPIN_GEM_BONUS = {
      classic: 1,   // Every 3-slot spin gives +1 Gem
      mega: 1,      // Every 5-slot spin gives +1 Gem
      roulette: 2   // Every Roulette spin gives +2 Gems
    };

    // 19 Casino Roulette Pockets: ONE Green x3 section, TWO Blue Diamond (+10 Gems) pockets, NO Dragon!
    const ROULETTE_POCKETS = [
      { label: 'x3', color: '#10b981', type: 'green_x3' },       // Single Green x3 section
      { label: '🪙', color: '#dc2626', type: 'coins_big' },
      { label: '✖',  color: '#1e293b', type: 'miss' },
      { label: '⭐', color: '#dc2626', type: 'star' },
      { label: '🪙', color: '#1e293b', type: 'coins_small' },
      { label: '🍀', color: '#dc2626', type: 'clover' },
      { label: '✖',  color: '#1e293b', type: 'miss' },
      { label: '💎', color: '#0284c7', type: 'diamond' },        // Blue Gem Pocket (+10 Gems)
      { label: '🃏', color: '#1e293b', type: 'joker' },
      { label: '⚡', color: '#dc2626', type: 'lightning' },
      { label: '🪙', color: '#1e293b', type: 'coins_small' },
      { label: '💎', color: '#0284c7', type: 'diamond' },        // Second Blue Gem Pocket (+10 Gems)
      { label: '✖',  color: '#1e293b', type: 'miss' },
      { label: '🪙', color: '#dc2626', type: 'coins_big' },
      { label: '⭐', color: '#1e293b', type: 'star' },
      { label: '🍀', color: '#dc2626', type: 'clover' },
      { label: '⚔️', color: '#991b1b', type: 'crimson' },        // Dual Sword Pocket: Summons Crimson Warrior!
      { label: '⚡', color: '#dc2626', type: 'lightning' },
      { label: '🪙', color: '#1e293b', type: 'coins_small' }
    ];

    // Independent state for all 3 Coin Gacha machines
    const gachaMachines = {
      classic: { isSpinning: false, timers: [], tickInterval: null },
      mega:    { isSpinning: false, timers: [], tickInterval: null },
      roulette: {
        isSpinning: false,
        rafId: null,
        wheelAngle: -Math.PI / 2,
        ballAngle: -Math.PI / 2,
        ballRadius: 84,
        lastTickAt: 0
      }
    };

    // -------------------------------------------------------------------------
    // 10A. EQUIPMENT CATALOG & INVENTORY SYSTEM (EQUIPPABLE GEM GACHA REWARDS)
    // -------------------------------------------------------------------------
    const RARITY_META = {
      common:    { label: 'Common',    rank: 1, border: 'border-emerald-400', bg: 'bg-emerald-50',   darkBg: 'from-emerald-950 to-slate-900', badge: 'bg-emerald-500 text-white', glowHex: '#34d399' },
      rare:      { label: 'Rare',      rank: 2, border: 'border-sky-400',     bg: 'bg-sky-50',       darkBg: 'from-sky-950 to-slate-900',     badge: 'bg-sky-500 text-white',     glowHex: '#38bdf8' },
      epic:      { label: 'Epic',      rank: 3, border: 'border-fuchsia-400', bg: 'bg-fuchsia-50',   darkBg: 'from-fuchsia-950 to-slate-900', badge: 'bg-fuchsia-600 text-white', glowHex: '#e879f9' },
      legendary: { label: 'Legendary', rank: 4, border: 'border-amber-400',   bg: 'bg-amber-50',     darkBg: 'from-amber-950 to-slate-900',   badge: 'bg-amber-400 text-slate-950', glowHex: '#facc15' },
      pet:       { label: 'Pet Worm',  rank: 4, border: 'border-pink-400',    bg: 'bg-pink-50',      darkBg: 'from-pink-950 via-rose-950 to-slate-900', badge: 'bg-gradient-to-r from-pink-500 to-amber-400 text-white', glowHex: '#f472b6' },
      mythic:    { label: 'MYTHIC',    rank: 5, border: 'border-yellow-300',  bg: 'bg-emerald-100',  darkBg: 'from-emerald-800 via-teal-900 to-amber-900', badge: 'bg-gradient-to-r from-emerald-400 to-amber-300 text-slate-950', glowHex: '#fde047' }
    };

    const EQUIPMENT_SLOTS = [
      { key: 'weapon', label: 'Weapon',   icon: '⚔️' },
      { key: 'head',   label: 'Headgear', icon: '👑' },
      { key: 'armor',  label: 'Armor',    icon: '🛡️' },
      { key: 'boots',  label: 'Boots',    icon: '🪽' }
    ];

    const EQUIPMENT_CATALOG = [
      // ===================== WEAPONS (12 Variants: 3 per Tier) =====================
      // Common Weapons
      { id: 'wpn_common',     name: 'Pebble Slingshot',      slot: 'weapon', rarity: 'common',    icon: '🪵', stats: { wormDmg: 1, dragonFirePct: 8 } },
      { id: 'wpn_common_spd', name: 'Bamboo Blowdart',       slot: 'weapon', rarity: 'common',    icon: '🎋', stats: { wormDmg: 1, attackSpeedPct: 10, dragonFirePct: 5 } },
      { id: 'wpn_common_gre', name: 'Copper Coin Wand',      slot: 'weapon', rarity: 'common',    icon: '🪄', stats: { wormDmg: 1, coinPct: 12, expPct: 10 } },
      // Rare Weapons
      { id: 'wpn_rare',       name: 'Sapphire Fang',         slot: 'weapon', rarity: 'rare',      icon: '🌊', stats: { wormDmg: 2, dragonFirePct: 18 } },
      { id: 'wpn_rare_spd',   name: 'Twin Viper Spitters',   slot: 'weapon', rarity: 'rare',      icon: '🐍', stats: { wormDmg: 2, attackSpeedPct: 18, dragonFirePct: 12 } },
      { id: 'wpn_rare_gre',   name: 'Gilded Hunter Lance',   slot: 'weapon', rarity: 'rare',      icon: '🪝', stats: { wormDmg: 2, coinPct: 22, expPct: 18 } },
      // Epic Weapons
      { id: 'wpn_epic',       name: 'Stormfang Blaster',     slot: 'weapon', rarity: 'epic',      icon: '🔋', stats: { wormDmg: 4, dragonFirePct: 32, dragonSkillCdReduce: 1.0 } },
      { id: 'wpn_epic_spd',   name: 'Crimson Dual Katana',   slot: 'weapon', rarity: 'epic',      icon: '⚔️', stats: { wormDmg: 3, attackSpeedPct: 28, dragonFirePct: 22 } },
      { id: 'wpn_epic_gre',   name: 'Midas Dragon Scepter',  slot: 'weapon', rarity: 'epic',      icon: '🏺', stats: { wormDmg: 3, coinPct: 35, expPct: 30, dragonFirePct: 18 } },
      // Legendary Weapons
      { id: 'wpn_leg',        name: 'Solar Wyrm Cannon',     slot: 'weapon', rarity: 'legendary', icon: '☄️', stats: { wormDmg: 7, dragonFirePct: 50, dragonSkillCdReduce: 2.0 } },
      { id: 'wpn_leg_spd',    name: 'Hypernova Railfang',    slot: 'weapon', rarity: 'legendary', icon: '💥', stats: { wormDmg: 5, attackSpeedPct: 40, dragonFirePct: 38 } },
      { id: 'wpn_leg_gre',    name: 'Emperor Greedblade',    slot: 'weapon', rarity: 'legendary', icon: '🔱', stats: { wormDmg: 6, coinPct: 50, expPct: 45, dragonFirePct: 30 } },

      // ===================== HEADGEAR (12 Variants: 3 per Tier) =====================
      // Common Headgear
      { id: 'hd_common',      name: 'Clover Cap',            slot: 'head',   rarity: 'common',    icon: '🍀', stats: { expPct: 15, magnetBonus: 2 } },
      { id: 'hd_common_coin', name: 'Miner Coin Helmet',     slot: 'head',   rarity: 'common',    icon: '⛑️', stats: { coinPct: 14, magnetBonus: 3 } },
      { id: 'hd_common_war',  name: 'Sprout Bandana',        slot: 'head',   rarity: 'common',    icon: '🎀', stats: { expPct: 10, wormDmg: 1, attackSpeedPct: 6 } },
      // Rare Headgear
      { id: 'hd_rare',        name: 'Mystic Visor',          slot: 'head',   rarity: 'rare',      icon: '🥽', stats: { expPct: 30, magnetBonus: 4 } },
      { id: 'hd_rare_coin',   name: 'Pirate Captain Hat',    slot: 'head',   rarity: 'rare',      icon: '🏴‍☠️', stats: { coinPct: 24, magnetBonus: 5 } },
      { id: 'hd_rare_war',    name: 'Cobalt Battle Helm',    slot: 'head',   rarity: 'rare',      icon: '🪖', stats: { expPct: 20, wormDmg: 2, attackSpeedPct: 12 } },
      // Epic Headgear
      { id: 'hd_epic',        name: 'Royal Sapphire Crown',  slot: 'head',   rarity: 'epic',      icon: '👑', stats: { expPct: 50, magnetBonus: 6, dragonSkillCdReduce: 1.0 } },
      { id: 'hd_epic_coin',   name: 'Vaultkeeper Monocle',   slot: 'head',   rarity: 'epic',      icon: '🧐', stats: { coinPct: 38, magnetBonus: 8 } },
      { id: 'hd_epic_war',    name: 'Obsidian Oni Mask',     slot: 'head',   rarity: 'epic',      icon: '👹', stats: { expPct: 32, wormDmg: 3, attackSpeedPct: 20 } },
      // Legendary Headgear
      { id: 'hd_leg',         name: 'Astral Dragon Halo',    slot: 'head',   rarity: 'legendary', icon: '🌟', stats: { expPct: 80, magnetBonus: 10, dragonSkillCdReduce: 2.0 } },
      { id: 'hd_leg_coin',    name: 'Sovereign Gold Tiara',  slot: 'head',   rarity: 'legendary', icon: '💍', stats: { coinPct: 55, magnetBonus: 12, expPct: 35 } },
      { id: 'hd_leg_war',     name: 'Apex Kaiju Crest',      slot: 'head',   rarity: 'legendary', icon: '🐉', stats: { expPct: 45, wormDmg: 5, attackSpeedPct: 28, dragonFirePct: 25 } },

      // ===================== ARMOR (12 Variants: 3 per Tier) =====================
      // Common Armor
      { id: 'arm_common',     name: 'Leaf Vest',             slot: 'armor',  rarity: 'common',    icon: '🍃', stats: { dragonHpBonus: 25, invulnBonus: 0.15 } },
      { id: 'arm_common_atk', name: 'Thornbark Tunic',       slot: 'armor',  rarity: 'common',    icon: '🌵', stats: { dragonHpBonus: 18, wormDmg: 1, dragonFirePct: 6 } },
      { id: 'arm_common_spd', name: 'Meadow Windcloak',      slot: 'armor',  rarity: 'common',    icon: '🧥', stats: { dragonHpBonus: 15, invulnBonus: 0.12, speedPct: 6 } },
      // Rare Armor
      { id: 'arm_rare',       name: 'Coral Shellplate',      slot: 'armor',  rarity: 'rare',      icon: '🐚', stats: { dragonHpBonus: 55, invulnBonus: 0.30 } },
      { id: 'arm_rare_atk',   name: 'Magma Spike Cuirass',   slot: 'armor',  rarity: 'rare',      icon: '🌋', stats: { dragonHpBonus: 40, wormDmg: 2, dragonFirePct: 14 } },
      { id: 'arm_rare_spd',   name: 'Aero Silk Mantle',      slot: 'armor',  rarity: 'rare',      icon: '🪁', stats: { dragonHpBonus: 38, invulnBonus: 0.22, speedPct: 12 } },
      // Epic Armor
      { id: 'arm_epic',       name: 'Crystal Scale Mail',    slot: 'armor',  rarity: 'epic',      icon: '💠', stats: { dragonHpBonus: 95, invulnBonus: 0.45 } },
      { id: 'arm_epic_atk',   name: 'Crimson Berserk Plate', slot: 'armor',  rarity: 'epic',      icon: '👺', stats: { dragonHpBonus: 72, wormDmg: 3, dragonFirePct: 24 } },
      { id: 'arm_epic_spd',   name: 'Phantom Shadow Shroud', slot: 'armor',  rarity: 'epic',      icon: '🥷', stats: { dragonHpBonus: 68, invulnBonus: 0.36, speedPct: 20 } },
      // Legendary Armor
      { id: 'arm_leg',        name: 'Eternal Wyrm Aegis',    slot: 'armor',  rarity: 'legendary', icon: '⚜️', stats: { dragonHpBonus: 160, invulnBonus: 0.65 } },
      { id: 'arm_leg_atk',    name: 'Godzilla Slayer Mail',  slot: 'armor',  rarity: 'legendary', icon: '🦖', stats: { dragonHpBonus: 120, wormDmg: 5, dragonFirePct: 38 } },
      { id: 'arm_leg_spd',    name: 'Celestial Tempest Robe',slot: 'armor',  rarity: 'legendary', icon: '🌌', stats: { dragonHpBonus: 115, invulnBonus: 0.50, speedPct: 28, hopCdReduce: 0.16, dragonSkillCdReduce: 1.5 } },

      // ===================== BOOTS (12 Variants: 3 per Tier) =====================
      // Common Boots
      { id: 'bt_common',      name: 'Dewdrop Boots',         slot: 'boots',  rarity: 'common',    icon: '👟', stats: { speedPct: 8,  hopCdReduce: 0.06 } },
      { id: 'bt_common_mag',  name: 'Magnet Slippers',       slot: 'boots',  rarity: 'common',    icon: '🥿', stats: { speedPct: 6,  magnetBonus: 2, coinPct: 10 } },
      { id: 'bt_common_atk',  name: 'Spark Step Sandals',    slot: 'boots',  rarity: 'common',    icon: '🩴', stats: { speedPct: 6,  hopCdReduce: 0.05, attackSpeedPct: 8 } },
      // Rare Boots
      { id: 'bt_rare',        name: 'Gale Striders',         slot: 'boots',  rarity: 'rare',      icon: '💨', stats: { speedPct: 16, hopCdReduce: 0.14 } },
      { id: 'bt_rare_mag',    name: 'Treasure Runner Greaves',slot: 'boots', rarity: 'rare',      icon: '🪙', stats: { speedPct: 12, magnetBonus: 4, coinPct: 20 } },
      { id: 'bt_rare_atk',    name: 'Tempest Kick Treads',   slot: 'boots',  rarity: 'rare',      icon: '🥾', stats: { speedPct: 13, hopCdReduce: 0.10, attackSpeedPct: 14 } },
      // Epic Boots
      { id: 'bt_epic',        name: 'Volt Wingboots',        slot: 'boots',  rarity: 'epic',      icon: '🛼', stats: { speedPct: 25, hopCdReduce: 0.22 } },
      { id: 'bt_epic_mag',    name: 'Golden Comet Boots',    slot: 'boots',  rarity: 'epic',      icon: '🌠', stats: { speedPct: 20, magnetBonus: 6, coinPct: 32 } },
      { id: 'bt_epic_atk',    name: 'Shadow Blitz Sabatons', slot: 'boots',  rarity: 'epic',      icon: '🌪️', stats: { speedPct: 22, hopCdReduce: 0.16, attackSpeedPct: 22 } },
      // Legendary Boots
      { id: 'bt_leg',         name: 'Skyfire Pinions',       slot: 'boots',  rarity: 'legendary', icon: '🪽', stats: { speedPct: 36, hopCdReduce: 0.32 } },
      { id: 'bt_leg_mag',     name: 'Fortune Starwalkers',   slot: 'boots',  rarity: 'legendary', icon: '✨', stats: { speedPct: 28, magnetBonus: 10, coinPct: 48 } },
      { id: 'bt_leg_atk',     name: 'Chrono Flash Thrusters',slot: 'boots',  rarity: 'legendary', icon: '🚀', stats: { speedPct: 32, hopCdReduce: 0.26, attackSpeedPct: 32, dragonSkillCdReduce: 2.0 } }
    ];

    const equipmentState = {
      owned: {}, // itemId -> { level: number }
      equipped: { weapon: null, head: null, armor: null, boots: null }
    };
    // -------------------------------------------------------------------------
    // 10A-2. COMPANION PET WORMS SYSTEM (MAX 2 EQUIPPED • 8 VARIANTS • 5% GEM GACHA)
    // -------------------------------------------------------------------------
    const MAX_EQUIPPED_PETS = 2;

    const PET_CATALOG = [
      // 1. User-Specified: Miner Worm
      {
        id: 'pet_miner',
        name: 'Miner Worm',
        rarity: 'pet',
        icon: '⛏️',
        role: 'miner',
        colors: [0xfacc15, 0xf59e0b, 0xfde047, 0xd97706],
        accent: 0xfef08a,
        activeDesc: 'Actively hunts & collects coins on the map for you',
        passiveBase: { coinPct: 20 }, // 1.2x coin gain at Lv.1
        passivePerLv: { coinPct: 4 }
      },
      // 2. User-Specified: Fighter Worm
      {
        id: 'pet_fighter',
        name: 'Fighter Worm',
        rarity: 'pet',
        icon: '🥊',
        role: 'fighter',
        colors: [0xef4444, 0xf97316, 0xdc2626, 0xb91c1c],
        accent: 0xfca5a5,
        dmgRatio: 0.50, // 50% of player's damage (melee)
        activeDesc: 'Charges enemies with melee strikes (50% player DMG)',
        passiveBase: { dmgReductionPct: 5 }, // 5% damage reduction at Lv.1
        passivePerLv: { dmgReductionPct: 1.5 }
      },
      // 3. User-Specified: Archer Worm
      {
        id: 'pet_archer',
        name: 'Archer Worm',
        rarity: 'pet',
        icon: '🎯',
        role: 'archer',
        colors: [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d],
        accent: 0xbef264,
        dmgRatio: 0.30, // 30% of player's damage (projectile)
        activeDesc: 'Fires ranged arrow bolts at enemies (30% player DMG)',
        passiveBase: { attackSpeedPct: 10 }, // +10% attack speed at Lv.1
        passivePerLv: { attackSpeedPct: 2 }
      },
      // 4. Original Pet #1: Scholar Worm
      {
        id: 'pet_scholar',
        name: 'Scholar Worm',
        rarity: 'pet',
        icon: '🎓',
        role: 'scholar',
        colors: [0x6366f1, 0x818cf8, 0xa855f7, 0x4f46e5],
        accent: 0xfde047,
        dmgRatio: 0.25,
        activeDesc: 'Fires star bolts (25% DMG) & generates +6 XP every 6s',
        passiveBase: { expPct: 25, dragonSkillCdReduce: 1.5 }, // +25% EXP & -1.5s Dragon Ult CD at Lv.1
        passivePerLv: { expPct: 5, dragonSkillCdReduce: 0.3 }
      },
      // 5. Original Pet #2: Magnet Worm
      {
        id: 'pet_magnet',
        name: 'Magnet Worm',
        rarity: 'pet',
        icon: '🧲',
        role: 'magnet',
        colors: [0x06b6d4, 0x38bdf8, 0x0284c7, 0x0891b2],
        accent: 0xef4444,
        activeDesc: 'Orbits you & pulses magnetic waves pulling nearby coins',
        passiveBase: { magnetBonus: 6, speedPct: 12 },
        passivePerLv: { magnetBonus: 1.5, speedPct: 2 }
      },
      // 6. Original Pet #3: Frostbite Worm
      {
        id: 'pet_frost',
        name: 'Frostbite Worm',
        rarity: 'pet',
        icon: '❄️',
        role: 'frost',
        colors: [0x7dd3fc, 0xe0f2fe, 0x38bdf8, 0x0ea5e9],
        accent: 0xffffff,
        dmgRatio: 0.28,
        activeDesc: 'Fires frost shards (28% DMG) slowing enemies by 35%',
        passiveBase: { debuffResistPct: 25, dragonSkillCdReduce: 1.0 }, // -25% Debuff & -1.0s Dragon Ult CD
        passivePerLv: { debuffResistPct: 5, dragonSkillCdReduce: 0.25 }
      },
      // 7. Original Pet #4: Guardian Worm
      {
        id: 'pet_guardian',
        name: 'Guardian Worm',
        rarity: 'pet',
        icon: '👼',
        role: 'guardian',
        colors: [0xf8fafc, 0xfef08a, 0xfacc15, 0xe2e8f0],
        accent: 0xfde047,
        dmgRatio: 0.35,
        activeDesc: 'Knocks back close threats (35% DMG) & heals Dragon/Debt',
        passiveBase: { dragonHpBonus: 40, invulnBonus: 0.25, dragonSkillCdReduce: 1.2 },
        passivePerLv: { dragonHpBonus: 12, invulnBonus: 0.05, dragonSkillCdReduce: 0.25 }
      },
      // 8. Original Pet #5: Treasure Worm
      {
        id: 'pet_treasure',
        name: 'Treasure Worm',
        rarity: 'pet',
        icon: '💎',
        role: 'treasure',
        colors: [0x2563eb, 0x38bdf8, 0x1d4ed8, 0xf59e0b],
        accent: 0x7dd3fc,
        activeDesc: 'Hunts Big Coins/Power-Ups & digs up +1 💎 every 22s',
        passiveBase: { allDmgPct: 10 }, // +10% Worm & Dragon DMG
        passivePerLv: { allDmgPct: 3 }
      }
    ];

    const petState = {
      owned: {},    // petId -> { level: number }
      equipped: []  // Array of up to MAX_EQUIPPED_PETS (2) petIds
    };

    function getPetItem(petId) {
      return PET_CATALOG.find((p) => p.id === petId) || null;
    }

    function pickRandomPet() {
      return PET_CATALOG[Math.floor(Math.random() * PET_CATALOG.length)];
    }

    function getScaledPetPassive(pet, level = 1) {
      const extra = Math.max(0, level - 1);
      const out = {};
      for (const [k, baseVal] of Object.entries(pet.passiveBase)) {
        const step = (pet.passivePerLv && pet.passivePerLv[k]) || 0;
        const val = baseVal + extra * step;
        out[k] = (k === 'invulnBonus' || k === 'dmgReductionPct' || k === 'dragonSkillCdReduce')
          ? Number(val.toFixed(2))
          : Math.round(val);
      }
      return out;
    }

    function formatPetPassiveShort(pet, level = 1) {
      const s = getScaledPetPassive(pet, level);
      const parts = [];
      if (s.coinPct) {
        const mult = (1 + s.coinPct / 100).toFixed(2).replace(/0$/, '');
        parts.push(`${mult}x Coins (+${s.coinPct}%)`);
      }
      if (s.dmgReductionPct) parts.push(`-${s.dmgReductionPct}% DMG Taken`);
      if (s.attackSpeedPct) parts.push(`+${s.attackSpeedPct}% Atk Spd`);
      if (s.expPct) parts.push(`+${s.expPct}% XP`);
      if (s.magnetBonus) parts.push(`+${s.magnetBonus} 🧲`);
      if (s.speedPct) parts.push(`+${s.speedPct}% Speed`);
      if (s.debuffResistPct) parts.push(`-${s.debuffResistPct}% Debuff Dur.`);
      if (s.dragonHpBonus) parts.push(`+${s.dragonHpBonus} 🐉 HP`);
      if (s.invulnBonus) parts.push(`+${s.invulnBonus}s Shield`);
      if (s.allDmgPct) parts.push(`+${s.allDmgPct}% All DMG`);
      if (s.dragonSkillCdReduce) parts.push(`-${s.dragonSkillCdReduce}s 🐉 Ult CD`);
      return parts.join(' • ');
    }

    function getPetPowerScore(pet, level = 1) {
      return 450 + (level - 1) * 40;
    }

    function grantPetItem(pet) {
      const existing = petState.owned[pet.id];
      if (existing) {
        existing.level += 1;
        syncDragonMaxHpFromGear();
        syncActivePetEntities();
        return { isNew: false, level: existing.level };
      }
      petState.owned[pet.id] = { level: 1 };
      if (petState.equipped.length < MAX_EQUIPPED_PETS && !petState.equipped.includes(pet.id)) {
        petState.equipped.push(pet.id);
      }
      syncDragonMaxHpFromGear();
      syncActivePetEntities();
      return { isNew: true, level: 1 };
    }

    function toggleEquipPet(petId) {
      const pet = getPetItem(petId);
      if (!pet || !petState.owned[petId]) return;
      const idx = petState.equipped.indexOf(petId);
      if (idx >= 0) {
        petState.equipped.splice(idx, 1);
      } else {
        if (petState.equipped.length >= MAX_EQUIPPED_PETS) {
          sound.playFail();
          showToast(`🐾 Max ${MAX_EQUIPPED_PETS} Pets equipped! Unequip a pet first to swap.`, 'warn');
          return;
        }
        petState.equipped.push(petId);
      }
      syncDragonMaxHpFromGear();
      syncActivePetEntities();
      sound.playPowerup();
      renderGearModal();
      updateHUD();
    }

    function buildPetWormMesh(pet) {
      const group = new THREE.Group();
      const segRadii = [0.54, 0.47, 0.41, 0.32];
      const segments = [];

      for (let i = 0; i < segRadii.length; i++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(segRadii[i], 12, 10),
          new THREE.MeshStandardMaterial({
            color: pet.colors[i % pet.colors.length],
            emissive: pet.colors[i % pet.colors.length],
            emissiveIntensity: 0.14,
            roughness: 0.35
          })
        );
        seg.castShadow = true;
        seg.position.set(0, segRadii[i], -i * 0.58);
        group.add(seg);
        segments.push(seg);
      }

      // Cute Pet Eyes on Head
      const head = segments[0];
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
      const accentMat = new THREE.MeshStandardMaterial({
        color: pet.accent,
        emissive: pet.accent,
        emissiveIntensity: 0.45,
        roughness: 0.25
      });

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), whiteMat);
        eye.position.set(side * 0.23, 0.16, 0.43);
        head.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), darkMat);
        pupil.position.set(side * 0.24, 0.17, 0.55);
        head.add(pupil);
      }

      // Unique 3D Headwear / Accessory per Pet Role
      if (pet.role === 'miner') {
        const helmet = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.3 })
        );
        helmet.position.y = 0.22;
        head.add(helmet);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(0, 0.45, 0.45);
        head.add(lamp);
      } else if (pet.role === 'fighter') {
        const ironMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
        const helm = new THREE.Mesh(new THREE.SphereGeometry(0.49, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), ironMat);
        helm.position.y = 0.22;
        head.add(helm);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), accentMat);
          horn.position.set(side * 0.42, 0.5, 0);
          horn.rotation.z = -side * 0.65;
          head.add(horn);
        }
      } else if (pet.role === 'archer') {
        const hood = new THREE.Mesh(
          new THREE.ConeGeometry(0.48, 0.62, 8),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
        );
        hood.position.set(0, 0.65, -0.05);
        hood.rotation.x = -0.2;
        head.add(hood);
        const feather = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.14), accentMat);
        feather.position.set(0.28, 0.72, -0.08);
        feather.rotation.z = -0.38;
        head.add(feather);
      } else if (pet.role === 'scholar') {
        const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x1e1b4b }));
        capBase.position.y = 0.48;
        head.add(capBase);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.82), new THREE.MeshStandardMaterial({ color: 0x312e81 }));
        board.position.y = 0.6;
        head.add(board);
        const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), accentMat);
        tassel.position.set(0.36, 0.52, 0.36);
        head.add(tassel);
      } else if (pet.role === 'magnet') {
        const mag = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 16, Math.PI), accentMat);
        mag.position.set(0, 0.55, 0);
        head.add(mag);
      } else if (pet.role === 'frost') {
        for (let k = 0; k < 3; k++) {
          const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
          spike.position.set((k - 1) * 0.24, 0.56 + (k === 1 ? 0.14 : 0), 0);
          head.add(spike);
        }
      } else if (pet.role === 'guardian') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), accentMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.88;
        head.add(halo);
      } else if (pet.role === 'treasure') {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentMat);
        gem.position.y = 0.72;
        head.add(gem);
      }

      // Soft Floating Ground Ring so Pets are easy to spot
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.06, 6, 20),
        new THREE.MeshBasicMaterial({ color: pet.colors[0], transparent: true, opacity: 0.6 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.16;
      group.add(ring);

      return { group, segments };
    }

    function syncActivePetEntities() {
      // Remove & dispose existing active pet meshes cleanly (zero GPU leak)
      for (const ap of activePetsList) {
        if (ap.mesh) {
          if (typeof removeAndDispose === 'function') removeAndDispose(ap.mesh);
          else if (scene) scene.remove(ap.mesh);
        }
      }
      activePetsList.length = 0;
      if (!scene) return;

      petState.equipped.forEach((petId, slotIdx) => {
        const pet = getPetItem(petId);
        if (!pet) return;
        const { group, segments } = buildPetWormMesh(pet);
        const sideSign = slotIdx === 0 ? -1 : 1;
        const px = player.x + sideSign * 3.0;
        const pz = player.z - 2.0;
        const py = getTerrainHeight(px, pz);
        group.position.set(px, py, pz);
        scene.add(group);

        activePetsList.push({
          petId,
          pet,
          slotIdx,
          mesh: group,
          segments,
          x: px,
          y: py,
          z: pz,
          yaw: player.yaw,
          moveDist: 0,
          actionCooldown: 0.4,
          utilityTimer: 3.0,
          phase: slotIdx * Math.PI
        });
      });
    }

    function spawnPetProjectile(petEntity, dirX, dirZ, dmg, colorHex, isFrost = false) {
      const proj = new THREE.Mesh(
        new THREE.SphereGeometry(isFrost ? 0.34 : 0.28, 8, 8),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      const ox = petEntity.x + dirX * 0.95;
      const oy = petEntity.y + 0.75;
      const oz = petEntity.z + dirZ * 0.95;
      proj.position.set(ox, oy, oz);
      scene.add(proj);

      playerProjectiles.push({
        mesh: proj,
        x: ox,
        y: oy,
        z: oz,
        vx: dirX * 34,
        vz: dirZ * 34,
        damage: Math.max(1, dmg),
        radius: 0.85,
        life: 1.05,
        isFire: Boolean(gameState.isDragon),
        isFrost
      });
    }

    function petCollectCoinForPlayer(petEntity, coinIndex) {
      const c = coinsList[coinIndex];
      if (!c) return;
      const mult = player.luckyTimer > 0 ? 2 : 1;
      const gain = Math.max(1, Math.round(c.value * mult * getEquipmentBonuses().coinMult));
      modifyCoins(gain);
      gainPlayerExp(c.isBig ? 14 : 4);

      if (c.isBig) {
        sound.playBigCoin();
        createParticleBurst(c.x, c.y, c.z, 0xf59e0b, 14, 1.15);
        if (gameState.isDragon) {
          const petCoinHeals = typeof getEffectiveDragonCoinHeals === 'function' ? getEffectiveDragonCoinHeals() : { small: DRAGON_SMALL_COIN_HEAL, big: DRAGON_BIG_COIN_HEAL };
          const rawBig = petCoinHeals.big * (1 + (getEquipmentBonuses().bigCoinHealMult || 0));
          const pHeal = typeof healDragonHp === 'function' ? healDragonHp(rawBig) : rawBig;
          spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 1, c.z), `${petEntity.pet.icon} +${gain} 🪙 +${pHeal.toFixed(pHeal % 1 ? 1 : 0)} HP`, player.grievousTimer > 0 ? '#fda4af' : '#4ade80');
        } else {
          spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 1, c.z), `${petEntity.pet.icon} +${gain} 🪙 BIG!`, '#fbbf24');
        }
      } else {
        sound.playCoin();
        createParticleBurst(c.x, c.y, c.z, 0xfde047, 6, 0.75);
        if (gameState.isDragon) {
          const petCoinHeals = typeof getEffectiveDragonCoinHeals === 'function' ? getEffectiveDragonCoinHeals() : { small: DRAGON_SMALL_COIN_HEAL, big: DRAGON_BIG_COIN_HEAL };
          const sHeal = typeof healDragonHp === 'function' ? healDragonHp(petCoinHeals.small) : petCoinHeals.small;
          spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 0.9, c.z), `${petEntity.pet.icon} +${gain} 🪙 +${sHeal.toFixed(sHeal % 1 ? 1 : 0)} HP`, player.grievousTimer > 0 ? '#fda4af' : '#86efac');
        } else {
          spawnFloatingPopup(new THREE.Vector3(c.x, c.y + 0.9, c.z), `${petEntity.pet.icon} +${gain} 🪙`, '#fde047');
        }
      }

      const coopPetC = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      if (coopPetC && !coopPetC.isHost && c.netId) {
        coopPetC.sendToHost({ type: 'coop_pickup_coin', netId: c.netId });
      }
      scene.remove(c.mesh);
      coinsList.splice(coinIndex, 1);
    }

    function updatePets(dt, timeSec) {
      if (activePetsList.length === 0) return;
      const coopPet = (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched)
        ? window.CoopMultiplayer : null;
      const isCoopEnded = Boolean(coopPet && coopPet.matchEnded);
      const isDownedPet = Boolean(coopPet && coopPet.myDowned);
      const pause = !gameState.started || gameState.gameOver || gameState.victory || isCoopEnded || isDownedPet || (!coopPet && gameState.modalOpen);
      const playerRefDmg = getPetReferencePlayerDamage();

      for (const p of activePetsList) {
        const pet = p.pet;
        const lv = (petState.owned[p.petId] && petState.owned[p.petId].level) || 1;
        const lvDmgScale = 1 + (lv - 1) * 0.12;

        if (!pause) {
          if (p.actionCooldown > 0) p.actionCooldown = Math.max(0, p.actionCooldown - dt);
          if (p.utilityTimer > 0) p.utilityTimer = Math.max(0, p.utilityTimer - dt);
        }

        // Default follow anchor beside/behind player
        const sideSign = p.slotIdx === 0 ? -1 : 1;
        const anchorAng = player.yaw + (sideSign * 1.15) + Math.PI;
        let goalX = player.x + Math.sin(anchorAng) * 3.4;
        let goalZ = player.z + Math.cos(anchorAng) * 3.4;
        let petSpeed = 20.5 * getEquipmentBonuses().speedMult;
        let desiredDist = 0.6;

        // Teleport back smoothly if player zoomed very far away
        if (Math.hypot(player.x - p.x, player.z - p.z) > 46) {
          p.x = goalX;
          p.z = goalZ;
        }

        if (!pause) {
          // Helper: find nearest visible enemy (or Godzilla)
          const findNearestThreat = (maxRange) => {
            let best = null;
            let bestD = maxRange;
            for (let idx = 0; idx < enemiesList.length; idx++) {
              const en = enemiesList[idx];
              if (en.invisibleTimer > 0) continue;
              const d = Math.hypot(en.x - p.x, en.z - p.z);
              if (d < bestD) {
                bestD = d;
                best = { kind: 'enemy', enemy: en, index: idx, x: en.x, z: en.z, dist: d };
              }
            }
            if (typeof getActiveFinalBossTargets === 'function') {
              for (const fb of getActiveFinalBossTargets()) {
                const bd = Math.hypot(fb.x - p.x, fb.z - p.z);
                if (bd < Math.max(maxRange, 44) && (!best || bd < bestD + 8)) {
                  bestD = bd;
                  best = { kind: 'boss', bossKey: fb.key, x: fb.x, z: fb.z, dist: bd };
                }
              }
            }
            return best;
          };

          if (pet.role === 'miner') {
            // MINER WORM: Actively seeks coins & Big Coins on the map!
            petSpeed = 24.0 * getEquipmentBonuses().speedMult;
            let bestIdx = -1;
            let bestScore = Infinity;
            for (let i = 0; i < coinsList.length; i++) {
              const c = coinsList[i];
              if (c.pickupDelay > 0) continue;
              const dPet = Math.hypot(c.x - p.x, c.z - p.z);
              const dPlayer = Math.hypot(c.x - player.x, c.z - player.z);
              if (dPlayer > 44) continue;
              const score = dPet - (c.isBig ? 14 : 0);
              if (score < bestScore) {
                bestScore = score;
                bestIdx = i;
              }
            }
            if (bestIdx >= 0) {
              const c = coinsList[bestIdx];
              goalX = c.x;
              goalZ = c.z;
              desiredDist = 0.2;
              if (Math.hypot(c.x - p.x, c.z - p.z) < 2.0) {
                petCollectCoinForPlayer(p, bestIdx);
              }
            }
          } else if (pet.role === 'treasure') {
            // TREASURE WORM: Hunts Big Coins & Power-Ups + digs up +1 Blue Gem every 22s!
            petSpeed = 23.5 * getEquipmentBonuses().speedMult;
            let targetSet = false;
            // Prioritize Power-Ups first
            let bestPu = -1;
            let bestPuD = 38;
            for (let i = 0; i < powerupsList.length; i++) {
              const pu = powerupsList[i];
              const d = Math.hypot(pu.x - p.x, pu.z - p.z);
              if (d < bestPuD) { bestPuD = d; bestPu = i; }
            }
            if (bestPu >= 0) {
              const pu = powerupsList[bestPu];
              goalX = pu.x;
              goalZ = pu.z;
              desiredDist = 0.2;
              targetSet = true;
              if (bestPuD < 2.2) {
                sound.playPowerup();
                const durScale = 1 + (getEquipmentBonuses().buffDurationMult || 0);
                if (pu.type === 'magnet') {
                  const dSec = Number((8.0 * durScale).toFixed(1));
                  player.magnetTimer = Math.max(player.magnetTimer, dSec);
                  spawnFloatingPopup(new THREE.Vector3(pu.x, pu.y + 1, pu.z), `💎🧲 PET MAGNET (${dSec}s)!`, '#22d3ee');
                } else {
                  const dSec = Number((7.0 * durScale).toFixed(1));
                  player.turboTimer = Math.max(player.turboTimer, dSec);
                  spawnFloatingPopup(new THREE.Vector3(pu.x, pu.y + 1, pu.z), `💎🚀 PET TURBO (${dSec}s)!`, '#fb923c');
                }
                if (coopPet && !coopPet.isHost && pu.netId) {
                  coopPet.sendToHost({ type: 'coop_pickup_powerup', netId: pu.netId });
                }
                if (typeof removeAndDispose === 'function') removeAndDispose(pu.mesh);
                else scene.remove(pu.mesh);
                powerupsList.splice(bestPu, 1);
              }
            }
            if (!targetSet) {
              let bestBig = -1;
              let bestBigD = 48;
              for (let i = 0; i < coinsList.length; i++) {
                const c = coinsList[i];
                if (!c.isBig || c.pickupDelay > 0) continue;
                const d = Math.hypot(c.x - p.x, c.z - p.z);
                if (d < bestBigD) { bestBigD = d; bestBig = i; }
              }
              if (bestBig >= 0) {
                goalX = coinsList[bestBig].x;
                goalZ = coinsList[bestBig].z;
                desiredDist = 0.2;
                if (bestBigD < 2.2) petCollectCoinForPlayer(p, bestBig);
              }
            }
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 22.0;
              modifyGems(1);
              sound.playGemGain();
              createParticleBurst(p.x, p.y + 1.0, p.z, 0x38bdf8, 12, 1.0);
              spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.7, p.z), '💎 +1 GEM DUG UP!', '#38bdf8');
            }
          } else if (pet.role === 'fighter') {
            // FIGHTER WORM: Melee attacks enemies for 50% of player's damage!
            petSpeed = 23.0 * getEquipmentBonuses().speedMult;
            const target = findNearestThreat(34);
            if (target) {
              goalX = target.x;
              goalZ = target.z;
              desiredDist = target.kind === 'boss' ? 5.6 : 1.55;
              const hitRange = target.kind === 'boss' ? 7.2 : 2.55;
              if (target.dist < hitRange && p.actionCooldown <= 0) {
                p.actionCooldown = 0.72;
                const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.50) * lvDmgScale);
                const nx = (target.x - p.x) / (target.dist || 1);
                const nz = (target.z - p.z) / (target.dist || 1);
                if (target.kind === 'boss') {
                  applyDamageToFinalBoss(target.bossKey || 'godzilla', dmg, { label: '⚔️', color: '#fca5a5', fxColor: 0xef4444 });
                } else {
                  damageEnemy(target.enemy, target.index, dmg, nx, nz, { isDragonAttack: gameState.isDragon });
                  createParticleBurst(target.x, getTerrainHeight(target.x, target.z) + 1.2, target.z, 0xef4444, 6, 0.9);
                }
              }
            }
          } else if (pet.role === 'archer' || pet.role === 'frost') {
            // ARCHER (30% DMG projectile) & FROSTBITE (28% DMG slowing projectile)
            const target = findNearestThreat(32);
            if (target) {
              if (target.dist > 14) {
                goalX = target.x;
                goalZ = target.z;
                desiredDist = 11;
              }
              if (p.actionCooldown <= 0) {
                p.actionCooldown = pet.role === 'archer' ? 0.82 : 1.05;
                const nx = (target.x - p.x) / (target.dist || 1);
                const nz = (target.z - p.z) / (target.dist || 1);
                const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.30) * lvDmgScale);
                p.yaw = Math.atan2(nx, nz);
                spawnPetProjectile(p, nx, nz, dmg, pet.role === 'frost' ? 0x7dd3fc : 0x4ade80, pet.role === 'frost');
                sound.playSpit();
              }
            }
          } else if (pet.role === 'scholar') {
            // SCHOLAR WORM: Fires star bolts (25% DMG) + grants +6 XP every 6s!
            const target = findNearestThreat(24);
            if (target && p.actionCooldown <= 0) {
              p.actionCooldown = 1.15;
              const nx = (target.x - p.x) / (target.dist || 1);
              const nz = (target.z - p.z) / (target.dist || 1);
              const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.25) * lvDmgScale);
              spawnPetProjectile(p, nx, nz, dmg, 0xa855f7, false);
            }
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 6.0;
              const xpGain = 6 + (lv - 1) * 2;
              gainPlayerExp(xpGain);
              createParticleBurst(p.x, p.y + 1.0, p.z, 0x818cf8, 8, 0.8);
              spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.6, p.z), `🎓 +${xpGain} XP`, '#a5b4fc');
            }
          } else if (pet.role === 'magnet') {
            // MAGNET WORM: Orbits player & pulls nearby coins directly into player!
            const orbAng = timeSec * 2.6 + p.phase;
            goalX = player.x + Math.cos(orbAng) * 4.5;
            goalZ = player.z + Math.sin(orbAng) * 4.5;
            for (const c of coinsList) {
              if (c.pickupDelay > 0) continue;
              const d = Math.hypot(p.x - c.x, p.z - c.z);
              if (d < 13 && d > 0.2) {
                c.x += ((player.x - c.x) / (Math.hypot(player.x - c.x, player.z - c.z) || 1)) * 18 * dt;
                c.z += ((player.z - c.z) / (Math.hypot(player.x - c.x, player.z - c.z) || 1)) * 18 * dt;
              }
            }
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 4.0;
              createShockwaveRing(p.x, p.y + 0.3, p.z, 0x22d3ee, 5.5);
            }
          } else if (pet.role === 'guardian') {
            // GUARDIAN WORM: Guards player, pushes close threats back & heals Dragon HP / Debt!
            const threat = findNearestThreat(8.5);
            if (threat && threat.kind === 'enemy' && p.actionCooldown <= 0) {
              p.actionCooldown = 1.35;
              const nx = (threat.x - player.x) / (Math.hypot(threat.x - player.x, threat.z - player.z) || 1);
              const nz = (threat.z - player.z) / (Math.hypot(threat.x - player.x, threat.z - player.z) || 1);
              const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.35) * lvDmgScale);
              damageEnemy(threat.enemy, threat.index, dmg, nx * 1.8, nz * 1.8, { isDragonAttack: gameState.isDragon });
              createShockwaveRing(p.x, p.y + 0.4, p.z, 0xfde047, 5.0);
              spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.6, p.z), '🛡️ GUARD PULSE!', '#fef08a');
            }
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 6.0;
              if (gameState.isDragon && player.dragonHp < player.dragonMaxHp) {
                const rawHeal = 5 + (lv - 1) * 2;
                const heal = typeof healDragonHp === 'function' ? healDragonHp(rawHeal) : rawHeal;
                createParticleBurst(player.x, player.y + 2.5, player.z, 0x4ade80, 10, 0.9);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), `🛡️ +${heal.toFixed(heal % 1 ? 1 : 0)} HP 💚`, player.grievousTimer > 0 ? '#fda4af' : '#4ade80');
              } else if (!gameState.isDragon && gameState.coins < 0) {
                modifyCoins(2);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.6, p.z), '🛡️ +2 🪙 AID', '#fde047');
              }
            }
          }
        }

        // Move smoothly toward goal
        const dx = goalX - p.x;
        const dz = goalZ - p.z;
        const dGoal = Math.hypot(dx, dz);
        let moving = false;
        if (!pause && dGoal > desiredDist) {
          moving = true;
          const step = Math.min(dGoal - desiredDist, petSpeed * dt);
          p.x += (dx / dGoal) * step;
          p.z += (dz / dGoal) * step;
          p.moveDist += step;

          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - p.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.yaw += diff * Math.min(1, dt * 14);
        }

        const lim = WORLD_HALF - 2.5;
        p.x = THREE.MathUtils.clamp(p.x, -lim, lim);
        p.z = THREE.MathUtils.clamp(p.z, -lim, lim);
        p.y = getTerrainHeight(p.x, p.z);

        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = p.yaw;

        // Cute Wiggling Segmented Worm Animation
        for (let s = 0; s < p.segments.length; s++) {
          const seg = p.segments[s];
          const wig = moving ? Math.sin(p.moveDist * 2.1 - s * 0.95) * 0.19 : Math.sin(timeSec * 3.5 + p.phase - s * 0.7) * 0.04;
          const bob = moving ? Math.abs(Math.sin(p.moveDist * 2.1 - s * 0.8)) * 0.14 : 0;
          seg.position.x = wig * (s === 0 ? 0.3 : 1);
          seg.position.y = (0.54 - s * 0.065) + bob;
        }
      }
    }



