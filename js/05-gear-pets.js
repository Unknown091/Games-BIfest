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

    const EQUIPMENT_SETS_CATALOG = {
      set_c_meadow:  { id: 'set_c_meadow',  name: 'Meadow Sprout',      icon: '🌿', rarity: 'common',    b2Desc: '+15% EXP & +25 🐉 HP',                           b2: { expPct: 15, dragonHpBonus: 25 },                                                 b4Desc: '+2 Worm DMG, +12% Speed & +20% [Z] Nature Rest Heal',             b4: { wormDmg: 2, speedPct: 12, restHealMult: 0.20 } },
      set_c_spark:   { id: 'set_c_spark',   name: 'Wild Spark',         icon: '⚡', rarity: 'common',    b2Desc: '+12% Atk Spd & +1 Worm DMG',                     b2: { attackSpeedPct: 12, wormDmg: 1 },                                                b4Desc: '+18% Dragon Fire & +12% Crit Chance',                             b4: { dragonFirePct: 18, critChance: 0.12 } },
      set_c_copper:  { id: 'set_c_copper',  name: 'Copper Prospector',  icon: '🪙', rarity: 'common',    b2Desc: '+18% Coins & +3 Magnet',                         b2: { coinPct: 18, magnetBonus: 3 },                                                   b4Desc: '-8% All Gacha Costs & +15% EXP',                                  b4: { gachaCostDiscount: 0.08, expPct: 15 } },
      set_c_druid:   { id: 'set_c_druid',   name: 'Forest Druid',       icon: '🌳', rarity: 'common',    b2Desc: '+25 Flat & +18% [Z] Nature Rest Heal',           b2: { restHealFlat: 25, restHealMult: 0.18 },                                          b4Desc: '+12 🐉 Regen/5s, -2.0s [Z] Rest CD & +35 🐉 HP',                  b4: { dragonRegenPer5s: 12, restCdReduce: 2.0, dragonHpBonus: 35 } },
      set_r_tide:    { id: 'set_r_tide',    name: 'Sapphire Tide',      icon: '🌊', rarity: 'rare',      b2Desc: '+20% EXP & +55 🐉 HP',                           b2: { expPct: 20, dragonHpBonus: 55 },                                                 b4Desc: '+18% All DMG, -1.5s Ult CD & +20% [Z] Rest Heal',                 b4: { allDmgPct: 18, dragonSkillCdReduce: 1.5, restHealMult: 0.20 } },
      set_r_magma:   { id: 'set_r_magma',   name: 'Viper Magma',        icon: '🌋', rarity: 'rare',      b2Desc: '+18% Atk Spd & +18% Dragon Fire',                b2: { attackSpeedPct: 18, dragonFirePct: 18 },                                         b4Desc: '+25% Burn DPS, +3 Worm DMG & +15% Crit',                          b4: { burnDpsPct: 0.25, wormDmg: 3, critChance: 0.15 } },
      set_r_plunder: { id: 'set_r_plunder', name: 'Corsair Plunder',    icon: '🏴‍☠️', rarity: 'rare',    b2Desc: '+28% Coins & +4 Magnet',                         b2: { coinPct: 28, magnetBonus: 4 },                                                   b4Desc: '+25% Double Mats, +25% EXP & 20% Pickpocket (+2 🪙)',             b4: { doubleMatChance: 0.25, expPct: 25, pickpocketChance: 0.20, pickpocketCoins: 2 } },
      set_r_alch:    { id: 'set_r_alch',    name: 'Plague Apothecary',  icon: '🧪', rarity: 'rare',      b2Desc: '+25% Poison DPS & +30% Debuff Resist',           b2: { attackPoisonDpsPct: 0.25, debuffResist: 0.30 },                                  b4Desc: '+25% DMG vs Poisoned, -50% Boss Heal & +30% [Z] Rest Heal',       b4: { vsPoisonedBonus: 0.25, alchemistAntiHealPct: 0.50, restHealMult: 0.30 } },
      set_r_gambler: { id: 'set_r_gambler', name: 'Lucky Highroller',   icon: '🎲', rarity: 'rare',      b2Desc: '-10% All Gacha Costs & +18% Coins',              b2: { gachaCostDiscount: 0.10, coinPct: 18 },                                          b4Desc: '-16% Gacha Costs, +15% Gacha Luck, +20% Crit & 25% +1 💎/Spin',   b4: { gachaCostDiscount: 0.16, gamblerLuckBoost: 0.15, critChance: 0.20, gamblerExtraGemChance: 0.25 } },
      set_e_storm:   { id: 'set_e_storm',   name: 'Storm Crystal',      icon: '💠', rarity: 'epic',      b2Desc: '+90 🐉 HP & -1.5s Dragon Ult CD',                b2: { dragonHpBonus: 90, dragonSkillCdReduce: 1.5 },                                   b4Desc: '+24% All DMG, +25% Ult DMG & +25% [Z] Rest Heal',                 b4: { allDmgPct: 24, dragonUltDmgPct: 0.25, restHealMult: 0.25 } },
      set_e_crimson: { id: 'set_e_crimson', name: 'Crimson Oni',        icon: '👹', rarity: 'epic',      b2Desc: '+24% Atk Spd & +28% Dragon Fire',                b2: { attackSpeedPct: 24, dragonFirePct: 28 },                                         b4Desc: '+22% Crit (2.15x) & +28% Boss DMG',                               b4: { critChance: 0.22, critMult: 2.15, bossBonusDmg: 0.28 } },
      set_e_midas:   { id: 'set_e_midas',   name: 'Midas Vault',        icon: '👑', rarity: 'epic',      b2Desc: '+42% Coins & +6 Magnet',                         b2: { coinPct: 42, magnetBonus: 6 },                                                   b4Desc: '-14% All Gacha Costs, +1 Gem/Kill & +35% EXP',                    b4: { gachaCostDiscount: 0.14, killBonusGem: 1, expPct: 35 } },
      set_e_bastion: { id: 'set_e_bastion', name: 'Paladin Bastion',    icon: '🛡️', rarity: 'epic',      b2Desc: '+16% DMG Red. & +110 🐉 HP',                     b2: { dmgReduction: 0.16, dragonHpBonus: 110 },                                        b4Desc: '+22% Boss DMG Red., +25 Collision DMG & +40% [Z] Rest Heal',      b4: { bossDmgRed: 0.22, collisionDmgFlat: 25, restHealMult: 0.40, restDamageRed: 0.45 } },
      set_e_element: { id: 'set_e_element', name: 'Elemental Conduit',  icon: '🔮', rarity: 'epic',      b2Desc: '+22% All DMG & -2.0s Dragon Ult CD',             b2: { allDmgPct: 22, dragonSkillCdReduce: 2.0 },                                       b4Desc: '+35% Dragon Fire, +30% Ult DMG & +20% Double-Hit',                b4: { dragonFirePct: 35, dragonUltDmgPct: 0.30, doubleHitChance: 0.20, doubleHitMult: 0.65 } },
      set_l_wyrm:    { id: 'set_l_wyrm',    name: 'Solar Wyrm',         icon: '☄️', rarity: 'legendary', b2Desc: '+140 🐉 HP, +35% Dragon Fire & -2.0s Ult CD',    b2: { dragonHpBonus: 140, dragonFirePct: 35, dragonSkillCdReduce: 2.0 },               b4Desc: '+35% All DMG, +40% Ult DMG & +30% [Z] Rest Heal',                 b4: { allDmgPct: 35, dragonUltDmgPct: 0.40, restHealMult: 0.30 } },
      set_l_kaiju:   { id: 'set_l_kaiju',   name: 'Kaiju Slayer',       icon: '🦖', rarity: 'legendary', b2Desc: '+30% Boss DMG & +28% Atk Spd',                   b2: { bossBonusDmg: 0.30, attackSpeedPct: 28 },                                        b4Desc: '+45% Boss DMG, +25% Boss DMG Red. & +25% Crit (2.3x)',            b4: { bossBonusDmg: 0.45, bossDmgRed: 0.25, critChance: 0.25, critMult: 2.30 } },
      set_l_emperor: { id: 'set_l_emperor', name: 'Emperor Fortune',    icon: '🔱', rarity: 'legendary', b2Desc: '+60% Coins, -15% Gacha Costs & +8 Magnet',       b2: { coinPct: 60, gachaCostDiscount: 0.15, magnetBonus: 8 },                          b4Desc: '-22% Gacha Costs, +20% Gacha Luck, +45% All DMG & +1 Gem/Kill',   b4: { gachaCostDiscount: 0.22, gamblerLuckBoost: 0.20, allDmgPct: 45, killBonusGem: 1 } },
      set_l_gaia:    { id: 'set_l_gaia',    name: 'Worldtree Sovereign',icon: '🌸', rarity: 'legendary', b2Desc: '+160 🐉 HP, +90 Flat & +45% [Z] Rest Heal',      b2: { dragonHpBonus: 160, restHealFlat: 90, restHealMult: 0.45 },                      b4Desc: '-4.0s [Z] Rest CD, +30 🐉 Regen/5s, +32% All DMG & 55% Rest DR',  b4: { restCdReduce: 4.0, dragonRegenPer5s: 30, allDmgPct: 32, restDamageRed: 0.55 } }
    };

    function getEquipmentSetMeta(setId) {
      return (setId && EQUIPMENT_SETS_CATALOG[setId]) ? EQUIPMENT_SETS_CATALOG[setId] : null;
    }

    const EQUIPMENT_CATALOG = [
      // ===================== WEAPONS (18 Variants across 4 Tiers) =====================
      { id: 'wpn_common',       name: 'Pebble Slingshot',        slot: 'weapon', rarity: 'common',    setId: 'set_c_meadow',  icon: '🪵', stats: { wormDmg: 1, dragonFirePct: 8 } },
      { id: 'wpn_common_spd',   name: 'Bamboo Blowdart',         slot: 'weapon', rarity: 'common',    setId: 'set_c_spark',   icon: '🎋', stats: { wormDmg: 1, attackSpeedPct: 10, dragonFirePct: 5 } },
      { id: 'wpn_common_gre',   name: 'Copper Coin Wand',        slot: 'weapon', rarity: 'common',    setId: 'set_c_copper',  icon: '🪄', stats: { wormDmg: 1, coinPct: 12, expPct: 10 } },
      { id: 'wpn_common_druid', name: 'Rootwood Staff',          slot: 'weapon', rarity: 'common',    setId: 'set_c_druid',   icon: '🌿', stats: { wormDmg: 1, dragonFirePct: 8, restHealFlat: 18 } },
      { id: 'wpn_rare',         name: 'Sapphire Fang',           slot: 'weapon', rarity: 'rare',      setId: 'set_r_tide',    icon: '🌊', stats: { wormDmg: 2, dragonFirePct: 18 } },
      { id: 'wpn_rare_spd',     name: 'Twin Viper Spitters',     slot: 'weapon', rarity: 'rare',      setId: 'set_r_magma',   icon: '🐍', stats: { wormDmg: 2, attackSpeedPct: 18, dragonFirePct: 12 } },
      { id: 'wpn_rare_gre',     name: 'Gilded Hunter Lance',     slot: 'weapon', rarity: 'rare',      setId: 'set_r_plunder', icon: '🪝', stats: { wormDmg: 2, coinPct: 22, expPct: 18 } },
      { id: 'wpn_rare_alch',    name: 'Venom Injector',          slot: 'weapon', rarity: 'rare',      setId: 'set_r_alch',    icon: '💉', stats: { wormDmg: 3, dragonFirePct: 16, restHealPct: 0.04 } },
      { id: 'wpn_rare_gamb',    name: 'Loaded Dice Launcher',    slot: 'weapon', rarity: 'rare',      setId: 'set_r_gambler', icon: '🎲', stats: { wormDmg: 2, coinPct: 20, attackSpeedPct: 12 } },
      { id: 'wpn_epic',         name: 'Stormfang Blaster',       slot: 'weapon', rarity: 'epic',      setId: 'set_e_storm',   icon: '🔋', stats: { wormDmg: 4, dragonFirePct: 32, dragonSkillCdReduce: 1.0 } },
      { id: 'wpn_epic_spd',     name: 'Crimson Dual Katana',     slot: 'weapon', rarity: 'epic',      setId: 'set_e_crimson', icon: '⚔️', stats: { wormDmg: 3, attackSpeedPct: 28, dragonFirePct: 22 } },
      { id: 'wpn_epic_gre',     name: 'Midas Dragon Scepter',    slot: 'weapon', rarity: 'epic',      setId: 'set_e_midas',   icon: '🏺', stats: { wormDmg: 3, coinPct: 35, expPct: 30, dragonFirePct: 18 } },
      { id: 'wpn_epic_bast',    name: 'Sunhammer Greatsword',    slot: 'weapon', rarity: 'epic',      setId: 'set_e_bastion', icon: '🔨', stats: { wormDmg: 5, dragonFirePct: 28, dragonHpBonus: 55 } },
      { id: 'wpn_epic_elem',    name: 'Prismatic Catalyst',      slot: 'weapon', rarity: 'epic',      setId: 'set_e_element', icon: '🔮', stats: { wormDmg: 4, dragonFirePct: 34, dragonSkillCdReduce: 1.4 } },
      { id: 'wpn_leg',          name: 'Solar Wyrm Cannon',       slot: 'weapon', rarity: 'legendary', setId: 'set_l_wyrm',    icon: '☄️', stats: { wormDmg: 7, dragonFirePct: 50, dragonSkillCdReduce: 2.0 } },
      { id: 'wpn_leg_spd',      name: 'Hypernova Railfang',      slot: 'weapon', rarity: 'legendary', setId: 'set_l_kaiju',   icon: '💥', stats: { wormDmg: 5, attackSpeedPct: 40, dragonFirePct: 38 } },
      { id: 'wpn_leg_gre',      name: 'Emperor Greedblade',      slot: 'weapon', rarity: 'legendary', setId: 'set_l_emperor', icon: '🔱', stats: { wormDmg: 6, coinPct: 50, expPct: 45, dragonFirePct: 30 } },
      { id: 'wpn_leg_gaia',     name: 'Yggdrasil Bloom Staff',   slot: 'weapon', rarity: 'legendary', setId: 'set_l_gaia',    icon: '🌸', stats: { wormDmg: 6, dragonFirePct: 46, restHealFlat: 60, restHealPct: 0.08 } },

      // ===================== HEADGEAR (18 Variants across 4 Tiers) =====================
      { id: 'hd_common',        name: 'Clover Cap',              slot: 'head',   rarity: 'common',    setId: 'set_c_meadow',  icon: '🍀', stats: { expPct: 15, magnetBonus: 2 } },
      { id: 'hd_common_coin',   name: 'Miner Coin Helmet',       slot: 'head',   rarity: 'common',    setId: 'set_c_copper',  icon: '⛑️', stats: { coinPct: 14, magnetBonus: 3 } },
      { id: 'hd_common_war',    name: 'Sprout Bandana',          slot: 'head',   rarity: 'common',    setId: 'set_c_spark',   icon: '🎀', stats: { expPct: 10, wormDmg: 1, attackSpeedPct: 6 } },
      { id: 'hd_common_druid',  name: 'Mossleaf Hood',           slot: 'head',   rarity: 'common',    setId: 'set_c_druid',   icon: '🍃', stats: { expPct: 12, dragonHpBonus: 18, restHealPct: 0.03 } },
      { id: 'hd_rare',          name: 'Mystic Visor',            slot: 'head',   rarity: 'rare',      setId: 'set_r_tide',    icon: '🥽', stats: { expPct: 30, magnetBonus: 4 } },
      { id: 'hd_rare_coin',     name: 'Pirate Captain Hat',      slot: 'head',   rarity: 'rare',      setId: 'set_r_plunder', icon: '🏴‍☠️', stats: { coinPct: 24, magnetBonus: 5 } },
      { id: 'hd_rare_war',      name: 'Cobalt Battle Helm',      slot: 'head',   rarity: 'rare',      setId: 'set_r_magma',   icon: '🪖', stats: { expPct: 20, wormDmg: 2, attackSpeedPct: 12 } },
      { id: 'hd_rare_alch',     name: 'Apothecary Beak Mask',    slot: 'head',   rarity: 'rare',      setId: 'set_r_alch',    icon: '🎭', stats: { expPct: 24, dragonHpBonus: 32, restHealFlat: 26 } },
      { id: 'hd_rare_gamb',     name: 'Velvet Casino Tophat',    slot: 'head',   rarity: 'rare',      setId: 'set_r_gambler', icon: '🎩', stats: { coinPct: 26, expPct: 22, magnetBonus: 4 } },
      { id: 'hd_epic',          name: 'Royal Sapphire Crown',    slot: 'head',   rarity: 'epic',      setId: 'set_e_storm',   icon: '👑', stats: { expPct: 50, magnetBonus: 6, dragonSkillCdReduce: 1.0 } },
      { id: 'hd_epic_coin',     name: 'Vaultkeeper Monocle',     slot: 'head',   rarity: 'epic',      setId: 'set_e_midas',   icon: '🧐', stats: { coinPct: 38, magnetBonus: 8 } },
      { id: 'hd_epic_war',      name: 'Obsidian Oni Mask',       slot: 'head',   rarity: 'epic',      setId: 'set_e_crimson', icon: '👹', stats: { expPct: 32, wormDmg: 3, attackSpeedPct: 20 } },
      { id: 'hd_epic_bast',     name: 'Templar Visor',           slot: 'head',   rarity: 'epic',      setId: 'set_e_bastion', icon: '🛡️', stats: { dragonHpBonus: 65, invulnBonus: 0.25, restHealPct: 0.05 } },
      { id: 'hd_epic_elem',     name: 'Aether Rune Circlet',     slot: 'head',   rarity: 'epic',      setId: 'set_e_element', icon: '💫', stats: { expPct: 45, dragonFirePct: 22, dragonSkillCdReduce: 1.5 } },
      { id: 'hd_leg',           name: 'Astral Dragon Halo',      slot: 'head',   rarity: 'legendary', setId: 'set_l_wyrm',    icon: '🌟', stats: { expPct: 80, magnetBonus: 10, dragonSkillCdReduce: 2.0 } },
      { id: 'hd_leg_coin',      name: 'Sovereign Gold Tiara',    slot: 'head',   rarity: 'legendary', setId: 'set_l_emperor', icon: '💍', stats: { coinPct: 55, magnetBonus: 12, expPct: 35 } },
      { id: 'hd_leg_war',       name: 'Apex Kaiju Crest',        slot: 'head',   rarity: 'legendary', setId: 'set_l_kaiju',   icon: '🐉', stats: { expPct: 45, wormDmg: 5, attackSpeedPct: 28, dragonFirePct: 25 } },
      { id: 'hd_leg_gaia',      name: 'Crown of Verdancy',       slot: 'head',   rarity: 'legendary', setId: 'set_l_gaia',    icon: '🌺', stats: { expPct: 60, dragonHpBonus: 95, restHealFlat: 55, restHealPct: 0.08 } },

      // ===================== ARMOR (18 Variants across 4 Tiers) =====================
      { id: 'arm_common',       name: 'Leaf Vest',               slot: 'armor',  rarity: 'common',    setId: 'set_c_meadow',  icon: '🍃', stats: { dragonHpBonus: 25, invulnBonus: 0.15 } },
      { id: 'arm_common_atk',   name: 'Thornbark Tunic',         slot: 'armor',  rarity: 'common',    setId: 'set_c_spark',   icon: '🌵', stats: { dragonHpBonus: 18, wormDmg: 1, dragonFirePct: 6 } },
      { id: 'arm_common_spd',   name: 'Meadow Windcloak',        slot: 'armor',  rarity: 'common',    setId: 'set_c_copper',  icon: '🧥', stats: { dragonHpBonus: 15, invulnBonus: 0.12, speedPct: 6 } },
      { id: 'arm_common_druid', name: 'Barkskin Mantle',         slot: 'armor',  rarity: 'common',    setId: 'set_c_druid',   icon: '🪵', stats: { dragonHpBonus: 32, restHealFlat: 22, restHealPct: 0.03 } },
      { id: 'arm_rare',         name: 'Coral Shellplate',        slot: 'armor',  rarity: 'rare',      setId: 'set_r_tide',    icon: '🐚', stats: { dragonHpBonus: 55, invulnBonus: 0.30 } },
      { id: 'arm_rare_atk',     name: 'Magma Spike Cuirass',     slot: 'armor',  rarity: 'rare',      setId: 'set_r_magma',   icon: '🌋', stats: { dragonHpBonus: 40, wormDmg: 2, dragonFirePct: 14 } },
      { id: 'arm_rare_spd',     name: 'Aero Silk Mantle',        slot: 'armor',  rarity: 'rare',      setId: 'set_r_plunder', icon: '🪁', stats: { dragonHpBonus: 38, invulnBonus: 0.22, speedPct: 12 } },
      { id: 'arm_rare_alch',    name: 'Blight Chemist Coat',     slot: 'armor',  rarity: 'rare',      setId: 'set_r_alch',    icon: '🥼', stats: { dragonHpBonus: 52, invulnBonus: 0.24, restHealPct: 0.05 } },
      { id: 'arm_rare_gamb',    name: 'Velvet Casino Tuxedo',    slot: 'armor',  rarity: 'rare',      setId: 'set_r_gambler', icon: '🤵', stats: { dragonHpBonus: 44, coinPct: 22, speedPct: 10 } },
      { id: 'arm_epic',         name: 'Crystal Scale Mail',      slot: 'armor',  rarity: 'epic',      setId: 'set_e_storm',   icon: '💠', stats: { dragonHpBonus: 95, invulnBonus: 0.45 } },
      { id: 'arm_epic_atk',     name: 'Crimson Berserk Plate',   slot: 'armor',  rarity: 'epic',      setId: 'set_e_crimson', icon: '👺', stats: { dragonHpBonus: 72, wormDmg: 3, dragonFirePct: 24 } },
      { id: 'arm_epic_spd',     name: 'Phantom Shadow Shroud',   slot: 'armor',  rarity: 'epic',      setId: 'set_e_midas',   icon: '🥷', stats: { dragonHpBonus: 68, invulnBonus: 0.36, speedPct: 20 } },
      { id: 'arm_epic_bast',    name: 'Aegis Bulwark Plate',     slot: 'armor',  rarity: 'epic',      setId: 'set_e_bastion', icon: '🏰', stats: { dragonHpBonus: 125, invulnBonus: 0.48, restHealFlat: 45 } },
      { id: 'arm_epic_elem',    name: 'Aetherweave Robes',       slot: 'armor',  rarity: 'epic',      setId: 'set_e_element', icon: '🌌', stats: { dragonHpBonus: 82, dragonFirePct: 26, dragonSkillCdReduce: 1.4 } },
      { id: 'arm_leg',          name: 'Eternal Wyrm Aegis',      slot: 'armor',  rarity: 'legendary', setId: 'set_l_wyrm',    icon: '⚜️', stats: { dragonHpBonus: 160, invulnBonus: 0.65 } },
      { id: 'arm_leg_atk',      name: 'Godzilla Slayer Mail',    slot: 'armor',  rarity: 'legendary', setId: 'set_l_kaiju',   icon: '🦖', stats: { dragonHpBonus: 120, wormDmg: 5, dragonFirePct: 38 } },
      { id: 'arm_leg_spd',      name: 'Celestial Tempest Robe',  slot: 'armor',  rarity: 'legendary', setId: 'set_l_emperor', icon: '🌌', stats: { dragonHpBonus: 115, invulnBonus: 0.50, speedPct: 28, hopCdReduce: 0.16, dragonSkillCdReduce: 1.5 } },
      { id: 'arm_leg_gaia',     name: 'Worldtree Heartplate',    slot: 'armor',  rarity: 'legendary', setId: 'set_l_gaia',    icon: '🌳', stats: { dragonHpBonus: 185, invulnBonus: 0.58, restHealFlat: 75, restHealPct: 0.10 } },

      // ===================== BOOTS (18 Variants across 4 Tiers) =====================
      { id: 'bt_common',        name: 'Dewdrop Boots',           slot: 'boots',  rarity: 'common',    setId: 'set_c_meadow',  icon: '👟', stats: { speedPct: 8,  hopCdReduce: 0.06 } },
      { id: 'bt_common_mag',    name: 'Magnet Slippers',         slot: 'boots',  rarity: 'common',    setId: 'set_c_copper',  icon: '🥿', stats: { speedPct: 6,  magnetBonus: 2, coinPct: 10 } },
      { id: 'bt_common_atk',    name: 'Spark Step Sandals',      slot: 'boots',  rarity: 'common',    setId: 'set_c_spark',   icon: '🩴', stats: { speedPct: 6,  hopCdReduce: 0.05, attackSpeedPct: 8 } },
      { id: 'bt_common_druid',  name: 'Fernstep Boots',          slot: 'boots',  rarity: 'common',    setId: 'set_c_druid',   icon: '🌱', stats: { speedPct: 9,  hopCdReduce: 0.06, restHealFlat: 15 } },
      { id: 'bt_rare',          name: 'Gale Striders',           slot: 'boots',  rarity: 'rare',      setId: 'set_r_tide',    icon: '💨', stats: { speedPct: 16, hopCdReduce: 0.14 } },
      { id: 'bt_rare_mag',      name: 'Treasure Runner Greaves', slot: 'boots',  rarity: 'rare',      setId: 'set_r_plunder', icon: '🪙', stats: { speedPct: 12, magnetBonus: 4, coinPct: 20 } },
      { id: 'bt_rare_atk',      name: 'Tempest Kick Treads',     slot: 'boots',  rarity: 'rare',      setId: 'set_r_magma',   icon: '🥾', stats: { speedPct: 13, hopCdReduce: 0.10, attackSpeedPct: 14 } },
      { id: 'bt_rare_alch',     name: 'Acid Stride Treads',      slot: 'boots',  rarity: 'rare',      setId: 'set_r_alch',    icon: '🧪', stats: { speedPct: 15, hopCdReduce: 0.12, restHealFlat: 24 } },
      { id: 'bt_rare_gamb',     name: 'Ace Roller Striders',     slot: 'boots',  rarity: 'rare',      setId: 'set_r_gambler', icon: '🃏', stats: { speedPct: 15, coinPct: 18, magnetBonus: 3 } },
      { id: 'bt_epic',          name: 'Volt Wingboots',          slot: 'boots',  rarity: 'epic',      setId: 'set_e_storm',   icon: '🛼', stats: { speedPct: 25, hopCdReduce: 0.22 } },
      { id: 'bt_epic_mag',      name: 'Golden Comet Boots',      slot: 'boots',  rarity: 'epic',      setId: 'set_e_midas',   icon: '🌠', stats: { speedPct: 20, magnetBonus: 6, coinPct: 32 } },
      { id: 'bt_epic_atk',      name: 'Shadow Blitz Sabatons',   slot: 'boots',  rarity: 'epic',      setId: 'set_e_crimson', icon: '🌪️', stats: { speedPct: 22, hopCdReduce: 0.16, attackSpeedPct: 22 } },
      { id: 'bt_epic_bast',     name: 'Ironmarch Greaves',       slot: 'boots',  rarity: 'epic',      setId: 'set_e_bastion', icon: '⚔️', stats: { speedPct: 19, dragonHpBonus: 55, hopCdReduce: 0.16 } },
      { id: 'bt_epic_elem',     name: 'Astral Slippers',         slot: 'boots',  rarity: 'epic',      setId: 'set_e_element', icon: '✨', stats: { speedPct: 24, dragonSkillCdReduce: 1.4, hopCdReduce: 0.18 } },
      { id: 'bt_leg',           name: 'Skyfire Pinions',         slot: 'boots',  rarity: 'legendary', setId: 'set_l_wyrm',    icon: '🪽', stats: { speedPct: 36, hopCdReduce: 0.32 } },
      { id: 'bt_leg_mag',       name: 'Fortune Starwalkers',     slot: 'boots',  rarity: 'legendary', setId: 'set_l_emperor', icon: '✨', stats: { speedPct: 28, magnetBonus: 10, coinPct: 48 } },
      { id: 'bt_leg_atk',       name: 'Chrono Flash Thrusters',  slot: 'boots',  rarity: 'legendary', setId: 'set_l_kaiju',   icon: '🚀', stats: { speedPct: 32, hopCdReduce: 0.26, attackSpeedPct: 32, dragonSkillCdReduce: 2.0 } },
      { id: 'bt_leg_gaia',      name: 'Roots of Eternity',       slot: 'boots',  rarity: 'legendary', setId: 'set_l_gaia',    icon: '🌿', stats: { speedPct: 30, hopCdReduce: 0.24, dragonHpBonus: 70, restHealPct: 0.08 } }
    ];

    const equipmentState = {
      owned: {}, // itemId -> { level: number }
      equipped: { weapon: null, head: null, armor: null, boots: null }
    };
    // -------------------------------------------------------------------------
    // 10A-2. COMPANION PET WORMS SYSTEM (MAX 2 EQUIPPED • 8 VARIANTS • 5% GEM GACHA)
    // -------------------------------------------------------------------------
    const MAX_EQUIPPED_PETS = 2;

    const PET_SETS_CATALOG = {
      pset_plunder:   { id: 'pset_plunder',   name: 'Golden Hoarders',    icon: '💰', b2Desc: '+25% Coins, -10% All Gacha Costs & +5 Magnet',              b2: { coinPct: 25, gachaCostDiscount: 0.10, magnetBonus: 5 } },
      pset_vanguard:  { id: 'pset_vanguard',  name: 'Iron Phalanx',       icon: '🛡️', b2Desc: '+12% DMG Red., +85 🐉 HP & +25% [Z] Nature Rest Heal',       b2: { dmgReduction: 0.12, dragonHpBonus: 85, restHealMult: 0.25 } },
      pset_tempest:   { id: 'pset_tempest',   name: 'Storm Volley',       icon: '🏹', b2Desc: '+18% Atk Spd, +16% Move Spd & +15% All DMG',                b2: { attackSpeedPct: 18, speedPct: 16, allDmgPct: 15 } },
      pset_arcane:    { id: 'pset_arcane',    name: 'Arcane Frost',       icon: '❄️', b2Desc: '+30% EXP, -2.0s Dragon Ult CD & +20% Boss DMG',             b2: { expPct: 30, dragonSkillCdReduce: 2.0, bossBonusDmg: 0.20 } },
      pset_nature:    { id: 'pset_nature',    name: 'Verdant Grove',      icon: '🌿', b2Desc: '+45% [Z] Nature Rest Heal, +18 🐉 Regen/5s & -2.5s Rest CD', b2: { restHealMult: 0.45, dragonRegenPer5s: 18, restCdReduce: 2.5 } },
      pset_inferno:   { id: 'pset_inferno',   name: 'Ember Legion',       icon: '🔥', b2Desc: '+24% Dragon Fire, +25% Burn DPS & +25% Double Mats',         b2: { dragonFirePct: 24, burnDpsPct: 0.25, doubleMatChance: 0.25 } },
      pset_shadow:    { id: 'pset_shadow',    name: 'Eclipse Stalkers',   icon: '🗡️', b2Desc: '+18% Crit (2.15x), +18% Speed & +24% Dragon Ult DMG',        b2: { critChance: 0.18, critMult: 2.15, speedPct: 18, dragonUltDmgPct: 0.24 } },
      pset_alch:      { id: 'pset_alch',      name: 'Toxic Alchemists',   icon: '🧪', b2Desc: '+35% Poison DPS, +25% vs Poisoned & +25% [Z] Rest Heal',     b2: { attackPoisonDpsPct: 0.35, vsPoisonedBonus: 0.25, restHealMult: 0.25 } },
      pset_gambler:   { id: 'pset_gambler',   name: 'Royal Highrollers',  icon: '🎲', b2Desc: '-14% Gacha Costs, +15% Gacha Luck, +25% Coins & +15% Crit',  b2: { gachaCostDiscount: 0.14, gamblerLuckBoost: 0.15, coinPct: 25, critChance: 0.15 } },
      pset_celestial: { id: 'pset_celestial', name: 'Astral Sovereigns',  icon: '🌟', b2Desc: '+22% All DMG, +110 🐉 HP, -2.0s Ult CD & +18% Boss DMG',     b2: { allDmgPct: 22, dragonHpBonus: 110, dragonSkillCdReduce: 2.0, bossBonusDmg: 0.18 } }
    };

    function getPetSetMeta(setId) {
      return (setId && PET_SETS_CATALOG[setId]) ? PET_SETS_CATALOG[setId] : null;
    }

    const PET_CATALOG = [
      { id: 'pet_miner',    name: 'Miner Worm',          rarity: 'pet', setId: 'pset_plunder',   icon: '⛏️', role: 'miner',    colors: [0xfacc15, 0xf59e0b, 0xfde047, 0xd97706], accent: 0xfef08a, activeDesc: 'Actively hunts & collects coins on the map for you', passiveBase: { coinPct: 20 }, passivePerLv: { coinPct: 4 } },
      { id: 'pet_fighter',  name: 'Fighter Worm',        rarity: 'pet', setId: 'pset_vanguard',  icon: '🥊', role: 'fighter',  colors: [0xef4444, 0xf97316, 0xdc2626, 0xb91c1c], accent: 0xfca5a5, dmgRatio: 0.50, activeDesc: 'Charges enemies with melee strikes (50% player DMG)', passiveBase: { dmgReductionPct: 5 }, passivePerLv: { dmgReductionPct: 1.5 } },
      { id: 'pet_archer',   name: 'Archer Worm',         rarity: 'pet', setId: 'pset_tempest',   icon: '🎯', role: 'archer',   colors: [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d], accent: 0xbef264, dmgRatio: 0.30, activeDesc: 'Fires ranged arrow bolts at enemies (30% player DMG)', passiveBase: { attackSpeedPct: 10 }, passivePerLv: { attackSpeedPct: 2 } },
      { id: 'pet_scholar',  name: 'Scholar Worm',        rarity: 'pet', setId: 'pset_arcane',    icon: '🎓', role: 'scholar',  colors: [0x6366f1, 0x818cf8, 0xa855f7, 0x4f46e5], accent: 0xfde047, dmgRatio: 0.25, activeDesc: 'Fires star bolts (25% DMG) & generates +6 XP every 6s', passiveBase: { expPct: 25, dragonSkillCdReduce: 1.5 }, passivePerLv: { expPct: 5, dragonSkillCdReduce: 0.3 } },
      { id: 'pet_magnet',   name: 'Magnet Worm',         rarity: 'pet', setId: 'pset_tempest',   icon: '🧲', role: 'magnet',   colors: [0x06b6d4, 0x38bdf8, 0x0284c7, 0x0891b2], accent: 0xef4444, activeDesc: 'Orbits you & pulses magnetic waves pulling nearby coins', passiveBase: { magnetBonus: 6, speedPct: 12 }, passivePerLv: { magnetBonus: 1.5, speedPct: 2 } },
      { id: 'pet_frost',    name: 'Frostbite Worm',      rarity: 'pet', setId: 'pset_arcane',    icon: '❄️', role: 'frost',    colors: [0x7dd3fc, 0xe0f2fe, 0x38bdf8, 0x0ea5e9], accent: 0xffffff, dmgRatio: 0.28, activeDesc: 'Fires frost shards (28% DMG) slowing enemies by 35%', passiveBase: { debuffResistPct: 25, dragonSkillCdReduce: 1.0 }, passivePerLv: { debuffResistPct: 5, dragonSkillCdReduce: 0.25 } },
      { id: 'pet_guardian', name: 'Guardian Worm',       rarity: 'pet', setId: 'pset_vanguard',  icon: '👼', role: 'guardian', colors: [0xf8fafc, 0xfef08a, 0xfacc15, 0xe2e8f0], accent: 0xfde047, dmgRatio: 0.35, activeDesc: 'Knocks back close threats (35% DMG) & heals Dragon/Debt', passiveBase: { dragonHpBonus: 40, invulnBonus: 0.25, dragonSkillCdReduce: 1.2 }, passivePerLv: { dragonHpBonus: 12, invulnBonus: 0.05, dragonSkillCdReduce: 0.25 } },
      { id: 'pet_treasure', name: 'Treasure Worm',       rarity: 'pet', setId: 'pset_plunder',   icon: '💎', role: 'treasure', colors: [0x2563eb, 0x38bdf8, 0x1d4ed8, 0xf59e0b], accent: 0x7dd3fc, activeDesc: 'Hunts Big Coins/Power-Ups & digs up +1 💎 every 22s', passiveBase: { allDmgPct: 10 }, passivePerLv: { allDmgPct: 3 } },
      // ==================== 12 BRAND-NEW COMPANION PET WORMS ====================
      { id: 'pet_druid',    name: 'Sproutling Druid',    rarity: 'pet', setId: 'pset_nature',    icon: '🌿', role: 'druid',    colors: [0x22c55e, 0x4ade80, 0x15803d, 0x86efac], accent: 0xfde047, dmgRatio: 0.25, activeDesc: 'Pulses healing nature blooms every 5.5s & supercharges [Z] Rest!', passiveBase: { restHealPct: 6, restHealFlat: 28, dragonHpBonus: 35 }, passivePerLv: { restHealPct: 1.5, restHealFlat: 8, dragonHpBonus: 10 } },
      { id: 'pet_nectar',   name: 'Honeybee Worm',       rarity: 'pet', setId: 'pset_nature',    icon: '🐝', role: 'miner',    colors: [0xfacc15, 0x18181b, 0xfde047, 0x27272a], accent: 0xfef08a, activeDesc: 'Zips to harvest coins & nectar, boosting [Z] Rest & Speed!', passiveBase: { coinPct: 16, speedPct: 10, restHealFlat: 24 }, passivePerLv: { coinPct: 3, speedPct: 2, restHealFlat: 7 } },
      { id: 'pet_ember',    name: 'Pyro Wyrmling',       rarity: 'pet', setId: 'pset_inferno',   icon: '🔥', role: 'ember',    colors: [0xf97316, 0xef4444, 0xfb923c, 0xb91c1c], accent: 0xfef08a, dmgRatio: 0.36, activeDesc: 'Launches burning ember fireballs (36% DMG + Burn)!', passiveBase: { dragonFirePct: 18, allDmgPct: 8 }, passivePerLv: { dragonFirePct: 4, allDmgPct: 2 } },
      { id: 'pet_vulcan',   name: 'Forge Imp Worm',      rarity: 'pet', setId: 'pset_inferno',   icon: '⚒️', role: 'fighter',  colors: [0xb45309, 0xd97706, 0x78350f, 0xf59e0b], accent: 0xf97316, dmgRatio: 0.52, activeDesc: 'Smashes foes with molten blows (52% DMG) & boosts mat drops!', passiveBase: { doubleMatPct: 18, dragonHpBonus: 38 }, passivePerLv: { doubleMatPct: 4, dragonHpBonus: 10 } },
      { id: 'pet_ninja',    name: 'Shinobi Worm',        rarity: 'pet', setId: 'pset_shadow',    icon: '🥷', role: 'archer',   colors: [0x1e1b4b, 0x4c1d95, 0x0f172a, 0x7c3aed], accent: 0xf43f5e, dmgRatio: 0.34, activeDesc: 'Throws rapid shadow shurikens (34% DMG) & boosts Crit!', passiveBase: { critChancePct: 10, speedPct: 12 }, passivePerLv: { critChancePct: 2, speedPct: 2 } },
      { id: 'pet_phantom',  name: 'Wisp Worm',           rarity: 'pet', setId: 'pset_shadow',    icon: '👻', role: 'scholar',  colors: [0x8b5cf6, 0xc084fc, 0x6d28d9, 0xe879f9], accent: 0x38bdf8, dmgRatio: 0.32, activeDesc: 'Fires spectral bolts (32% DMG) & harvests bonus Soul XP!', passiveBase: { allDmgPct: 12, dragonSkillCdReduce: 1.4 }, passivePerLv: { allDmgPct: 3, dragonSkillCdReduce: 0.3 } },
      { id: 'pet_venom',    name: 'Viperling Worm',      rarity: 'pet', setId: 'pset_alch',      icon: '🐍', role: 'venom',    colors: [0x84cc16, 0x4d7c0f, 0xa3e635, 0x365314], accent: 0xd9f99d, dmgRatio: 0.34, activeDesc: 'Spits corrosive venom bolts (34% DMG + Poison)!', passiveBase: { allDmgPct: 10, debuffResistPct: 20 }, passivePerLv: { allDmgPct: 2.5, debuffResistPct: 4 } },
      { id: 'pet_slime',    name: 'Oozeling Worm',       rarity: 'pet', setId: 'pset_alch',      icon: '🫧', role: 'frost',    colors: [0x10b981, 0x34d399, 0x059669, 0x6ee7b7], accent: 0xa7f3d0, dmgRatio: 0.30, activeDesc: 'Lobs sticky mire globs (30% DMG + Slow) & boosts Rest!', passiveBase: { dragonHpBonus: 42, restHealPct: 5 }, passivePerLv: { dragonHpBonus: 12, restHealPct: 1.5 } },
      { id: 'pet_dice',     name: 'Dice Goblin Worm',    rarity: 'pet', setId: 'pset_gambler',   icon: '🎲', role: 'gambler',  colors: [0xd946ef, 0xa21caf, 0xf0abfc, 0x701a75], accent: 0xfde047, activeDesc: 'Rolls a tiny lucky die every 8s for free Coins, XP or Gems!', passiveBase: { gachaDiscountPct: 8, coinPct: 16 }, passivePerLv: { gachaDiscountPct: 1.5, coinPct: 3.5 } },
      { id: 'pet_clover',   name: 'Lucky Sprite Worm',   rarity: 'pet', setId: 'pset_gambler',   icon: '🍀', role: 'magnet',   colors: [0x16a34a, 0x4ade80, 0x22c55e, 0xfacc15], accent: 0xfde047, activeDesc: 'Orbits & vacuums coins while boosting Crit & Gacha Luck!', passiveBase: { critChancePct: 9, magnetBonus: 5, coinPct: 15 }, passivePerLv: { critChancePct: 2, magnetBonus: 1, coinPct: 3 } },
      { id: 'pet_star',     name: 'Starlight Seraph',    rarity: 'pet', setId: 'pset_celestial', icon: '🌟', role: 'guardian', colors: [0xfef08a, 0x38bdf8, 0xfde047, 0xe0f2fe], accent: 0xffffff, dmgRatio: 0.42, activeDesc: 'Radiant guardian pulse (42% DMG) + heals Dragon & shields!', passiveBase: { dragonHpBonus: 55, dmgReductionPct: 7, restHealFlat: 25 }, passivePerLv: { dragonHpBonus: 14, dmgReductionPct: 1.5, restHealFlat: 7 } },
      { id: 'pet_dragon',   name: 'Mini Sovereign Drake',rarity: 'pet', setId: 'pset_celestial', icon: '🐉', role: 'ember',    colors: [0x059669, 0x10b981, 0xf59e0b, 0x047857], accent: 0xfde047, dmgRatio: 0.44, activeDesc: 'Breathes mini dragon fireballs (44% DMG) at foes & Bosses!', passiveBase: { dragonFirePct: 22, dragonSkillCdReduce: 1.5 }, passivePerLv: { dragonFirePct: 5, dragonSkillCdReduce: 0.3 } }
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
        out[k] = (k === 'invulnBonus' || k === 'dmgReductionPct' || k === 'dragonSkillCdReduce' || k === 'restHealPct' || k === 'gachaDiscountPct')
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
      if (s.dragonFirePct) parts.push(`+${s.dragonFirePct}% 🐉 Fire`);
      if (s.critChancePct) parts.push(`+${s.critChancePct}% Crit`);
      if (s.doubleMatPct) parts.push(`+${s.doubleMatPct}% 2x Mats`);
      if (s.gachaDiscountPct) parts.push(`-${s.gachaDiscountPct}% Gacha Cost`);
      if (s.restHealFlat) parts.push(`+${s.restHealFlat} [Z] Rest HP`);
      if (s.restHealPct) parts.push(`+${s.restHealPct}% [Z] Rest HP`);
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
      } else if (pet.role === 'druid') {
        const crown = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 16), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        crown.rotation.x = Math.PI / 2;
        crown.position.y = 0.48;
        head.add(crown);
        const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
        bloom.position.set(0, 0.72, 0.14);
        head.add(bloom);
      } else if (pet.role === 'ember') {
        for (const side of [-1, 1]) {
          const flameHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 5), accentMat);
          flameHorn.position.set(side * 0.28, 0.56, -0.05);
          flameHorn.rotation.z = -side * 0.35;
          head.add(flameHorn);
        }
      } else if (pet.role === 'venom') {
        const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.44, 8), accentMat);
        vial.position.y = 0.68;
        head.add(vial);
      } else if (pet.role === 'gambler') {
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), accentMat);
        die.position.y = 0.74;
        die.rotation.set(0.4, 0.6, 0.3);
        head.add(die);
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
                const rawHeal = 6 + (lv - 1) * 2;
                const heal = typeof healDragonHp === 'function' ? healDragonHp(rawHeal) : rawHeal;
                createParticleBurst(player.x, player.y + 2.5, player.z, 0x4ade80, 10, 0.9);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), `🛡️ +${heal.toFixed(heal % 1 ? 1 : 0)} HP 💚`, player.grievousTimer > 0 ? '#fda4af' : '#4ade80');
              } else if (!gameState.isDragon && gameState.coins < 0) {
                modifyCoins(2);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.6, p.z), '🛡️ +2 🪙 AID', '#fde047');
              }
            }
          } else if (pet.role === 'druid') {
            const target = findNearestThreat(26);
            if (target && p.actionCooldown <= 0) {
              p.actionCooldown = 1.10;
              const nx = (target.x - p.x) / (target.dist || 1);
              const nz = (target.z - p.z) / (target.dist || 1);
              const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.25) * lvDmgScale);
              spawnPetProjectile(p, nx, nz, dmg, 0x4ade80, false);
            }
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 5.5;
              if (gameState.isDragon && player.dragonHp < player.dragonMaxHp) {
                const rawHeal = 8 + (lv - 1) * 2.5;
                const heal = typeof healDragonHp === 'function' ? healDragonHp(rawHeal) : rawHeal;
                createShockwaveRing(player.x, player.y + 0.5, player.z, 0x4ade80, 5.5);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), `🌿 +${heal.toFixed(heal % 1 ? 1 : 0)} HP BLOOM!`, '#4ade80');
              } else {
                const cAid = 2 + Math.floor((lv - 1) * 0.5);
                modifyCoins(cAid);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.6, p.z), `🌿 +${cAid} 🪙 BLOOM`, '#86efac');
              }
            }
          } else if (pet.role === 'ember' || pet.role === 'venom') {
            const target = findNearestThreat(34);
            if (target) {
              if (target.dist > 14) { goalX = target.x; goalZ = target.z; desiredDist = 11; }
              if (p.actionCooldown <= 0) {
                p.actionCooldown = 0.90;
                const nx = (target.x - p.x) / (target.dist || 1);
                const nz = (target.z - p.z) / (target.dist || 1);
                const dmg = Math.max(1, playerRefDmg * (pet.dmgRatio || 0.36) * lvDmgScale);
                p.yaw = Math.atan2(nx, nz);
                spawnPetProjectile(p, nx, nz, dmg, pet.role === 'ember' ? 0xf97316 : 0xa3e635, false);
                if (target.kind === 'enemy' && target.enemy) {
                  if (pet.role === 'ember') { target.enemy.burnTimer = Math.max(target.enemy.burnTimer || 0, 3.0); target.enemy.burnDps = Math.max(target.enemy.burnDps || 0, Math.max(1, dmg * 0.45)); }
                  else { target.enemy.poisonTimer = Math.max(target.enemy.poisonTimer || 0, 4.0); target.enemy.poisonDps = Math.max(target.enemy.poisonDps || 0, Math.max(1, dmg * 0.45)); }
                }
                sound.playSpit();
              }
            }
          } else if (pet.role === 'gambler') {
            const orbAng = timeSec * 2.2 + p.phase;
            goalX = player.x + Math.cos(orbAng) * 4.2;
            goalZ = player.z + Math.sin(orbAng) * 4.2;
            if (p.utilityTimer <= 0) {
              p.utilityTimer = 8.0;
              const r = Math.random();
              if (r < 0.25) {
                modifyGems(1);
                sound.playGemGain();
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), '🎲 +1 💎 LUCKY ROLL!', '#38bdf8');
              } else if (r < 0.68) {
                const cg = 4 + (lv - 1) * 2;
                modifyCoins(cg);
                sound.playCoin();
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), `🎲 +${cg} 🪙 ROLL!`, '#fde047');
              } else {
                const xg = 10 + (lv - 1) * 3;
                gainPlayerExp(xg);
                spawnFloatingPopup(new THREE.Vector3(p.x, p.y + 1.8, p.z), `🎲 +${xg} XP ROLL!`, '#c084fc');
              }
              createParticleBurst(p.x, p.y + 1.1, p.z, 0xfde047, 8, 0.9);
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



