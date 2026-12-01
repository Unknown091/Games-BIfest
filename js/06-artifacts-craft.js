    'use strict';

    // -------------------------------------------------------------------------
    // 10A-3. MATERIALS (8 ENEMY DROPS + 3 TIER ORBS) & 24 CRAFTABLE ARTIFACTS
    // -------------------------------------------------------------------------
    const MAX_EQUIPPED_ARTIFACTS = 2;

    const MATERIAL_CATALOG = [
      // 4 Tier Orbs
      { id: 'orb_basic',            name: 'Basic Orb',              shortName: 'Basic Orb',     icon: '🟢', kind: 'orb', source: 'All Basic Units (Crimson Squire, Bog Archer, Violet Lancer)' },
      { id: 'orb_strong',           name: 'Strong Orb',             shortName: 'Strong Orb',    icon: '🔵', kind: 'orb', source: 'All Strong Units (Mirage Duelist, Sun Paladin, Nightblade)' },
      { id: 'orb_spirit',           name: 'Spirit Orb',             shortName: 'Spirit Orb',    icon: '✨', kind: 'orb', source: 'All 5 Elemental Champions (Warlock, Cleric, Longbowman, Geomancer, Inquisitor)' },
      { id: 'orb_special',          name: 'Special Orb',            shortName: 'Special Orb',   icon: '🏮', kind: 'orb', source: 'All Special Boss Units (Plague Doctor, Crimson Dread-Knight)' },
      // 8 Classic Medieval Enemy Materials
      { id: 'mat_red',              name: 'Crimson Squire Crest',   shortName: 'Squire Crest',  icon: '🔴', kind: 'mat', enemyType: 'slime',      source: 'Basic Crimson Squire' },
      { id: 'mat_yellow',           name: 'Jade Mire Core',         shortName: 'Mire Core',     icon: '🫧', kind: 'mat', enemyType: 'chocolate',  source: 'Basic Bog Archer (Pale Green)' },
      { id: 'mat_purple',           name: 'Violet Lancer Plate',    shortName: 'Lancer Plate',  icon: '🟣', kind: 'mat', enemyType: 'beetle',     source: 'Basic Violet Lancer' },
      { id: 'mat_blue',             name: 'Mirage Duelist Sigil',   shortName: 'Mirage Sigil',  icon: '🧊', kind: 'mat', enemyType: 'phantom',    source: 'Strong Sapphire Mirage Duelist' },
      { id: 'mat_orange',           name: 'Sun Paladin Heart',      shortName: 'Paladin Heart', icon: '🟠', kind: 'mat', enemyType: 'orange',     source: 'Strong Sun-Forged Paladin' },
      { id: 'mat_black',            name: 'Nightblade Shadow Shard',shortName: 'Shadow Shard',  icon: '⚫', kind: 'mat', enemyType: 'black',      source: 'Strong Nightblade Crossbowman' },
      { id: 'mat_salamander',       name: 'Plague Vial Essence',    shortName: 'Plague Vial',   icon: '🧪', kind: 'mat', enemyType: 'salamander', source: 'Special Plague Doctor Phantom' },
      { id: 'mat_crimson',          name: 'Dread-Blade Fragment',   shortName: 'Dread Frag.',   icon: '🔪', kind: 'mat', enemyType: 'crimson',    source: 'Special Crimson Dread-Knight' },
      // 5 Elemental Champion Materials (Used to craft the 5 Elemental Orbs!)
      { id: 'mat_spirit_fire',      name: 'Ember Core',             shortName: 'Ember Core',    icon: '🔥', kind: 'mat', enemyType: 'spirit_fire',      source: 'Pyromancer Warlock' },
      { id: 'mat_spirit_water',     name: 'Tidal Pearl',            shortName: 'Tidal Pearl',   icon: '💧', kind: 'mat', enemyType: 'spirit_water',     source: 'Tidecaller Cleric' },
      { id: 'mat_spirit_wind',      name: 'Gale Feather',           shortName: 'Gale Feather',  icon: '🌪️', kind: 'mat', enemyType: 'spirit_wind',      source: 'Gale Longbowman' },
      { id: 'mat_spirit_earth',     name: 'Terra Crystal',          shortName: 'Terra Crystal', icon: '🪨', kind: 'mat', enemyType: 'spirit_earth',     source: 'Siege Geomancer' },
      { id: 'mat_spirit_lightning', name: 'Volt Essence',           shortName: 'Volt Essence',  icon: '⚡', kind: 'mat', enemyType: 'spirit_lightning', source: 'Stormcaller Inquisitor' }
    ];

    const ENEMY_MATERIAL_MAP = {
      slime:            'mat_red',
      chocolate:        'mat_yellow',
      beetle:           'mat_purple',
      phantom:          'mat_blue',
      orange:           'mat_orange',
      black:            'mat_black',
      spirit_fire:      'mat_spirit_fire',
      spirit_water:     'mat_spirit_water',
      spirit_wind:      'mat_spirit_wind',
      spirit_earth:     'mat_spirit_earth',
      spirit_lightning: 'mat_spirit_lightning',
      salamander:       'mat_salamander',
      crimson:          'mat_crimson'
    };

    const TIER_ORB_MAP = {
      basic:   'orb_basic',
      strong:  'orb_strong',
      spirit:  'orb_spirit',
      special: 'orb_special'
    };

    // 24 Craftable Artifacts across all 4 Tiers (6 Common, 6 Rare, 6 Epic, 6 Legendary)
    const ARTIFACT_CATALOG = [
      // ==================== COMMON TIER (6 Artifacts) ====================
      {
        id: 'art_c_slime_bounce',
        name: 'Slime Bounce Charm',
        rarity: 'common',
        icon: '🎈',
        stats: { speedPct: 5 },
        passiveName: 'Elastic Impact',
        passiveDesc: 'Hop-Dash blasts nearby foes (100% DMG) & Dragon collisions unleash a 35% AoE Shockwave with knockback!',
        passive: { hopShockwaveDmg: 1.0, collisionShockwavePct: 0.35, collisionShockwaveRadius: 7.0 },
        recipe: { coins: 30, materials: { mat_red: 3, orb_basic: 3 } }
      },
      {
        id: 'art_c_spark_bead',
        name: 'Static Spark Bead',
        rarity: 'common',
        icon: '📿',
        stats: { attackSpeedPct: 6 },
        passiveName: 'Grounded Core',
        passiveDesc: 'Reduces Stun by 60%, 15% attack stun (0.8s) & -1.0s Dragon Active Skill Cooldown.',
        passive: { stunResist: 0.60, enemyStunChance: 0.15, dragonSkillCdReduce: 1.0 },
        recipe: { coins: 30, materials: { mat_yellow: 3, orb_basic: 3 } }
      },
      {
        id: 'art_c_carapace_token',
        name: 'Carapace Shell Token',
        rarity: 'common',
        icon: '🪲',
        stats: { dragonHpBonus: 20 },
        passiveName: 'Spiked Carapace',
        passiveDesc: 'Reflects 150% DMG to melee attackers, -30% Basic enemy DMG & +10 Bonus Dragon Collision DMG!',
        passive: { thornsMult: 1.5, basicDmgRed: 0.30, collisionDmgFlat: 10 },
        recipe: { coins: 30, materials: { mat_purple: 3, orb_basic: 3 } }
      },
      {
        id: 'art_c_gel_volt',
        name: 'Gel-Volt Pendant',
        rarity: 'common',
        icon: '🔌',
        stats: { wormDmg: 1, hopCdReduce: 0.10 },
        passiveName: 'Bouncy Volt',
        passiveDesc: 'Killing a Basic enemy grants a +15% Speed surge for 2.0s.',
        passive: { killSpeedBurst: 2.0 },
        recipe: { coins: 40, materials: { mat_red: 2, mat_yellow: 2, orb_basic: 3 } }
      },
      {
        id: 'art_c_thunderhorn',
        name: 'Thunderhorn Brooch',
        rarity: 'common',
        icon: '🦏',
        stats: { expPct: 8 },
        passiveName: 'Armor Cracker',
        passiveDesc: 'Deals +20% bonus damage to enemies wearing Iron Armor.',
        passive: { vsArmorMult: 0.20 },
        recipe: { coins: 40, materials: { mat_yellow: 2, mat_purple: 2, orb_basic: 3 } }
      },
      {
        id: 'art_c_red_beetle',
        name: 'Scavenger Slime Trinket',
        rarity: 'common',
        icon: '🧿',
        stats: { coinPct: 8 },
        passiveName: 'Basic Plunder',
        passiveDesc: 'Killing Basic enemies grants +2 instant bonus coins.',
        passive: { basicKillBonusCoins: 2 },
        recipe: { coins: 40, materials: { mat_red: 2, mat_purple: 2, orb_basic: 3 } }
      },

      // ==================== RARE TIER (6 Artifacts) ====================
      {
        id: 'art_r_phantom_prism',
        name: 'Phantom Mirror Prism',
        rarity: 'rare',
        icon: '🔷',
        stats: { speedPct: 8 },
        passiveName: 'Mirage Split',
        passiveDesc: 'Every 3rd Worm shot fires a bonus twin mirror spitball (60% DMG).',
        passive: { mirrorSplit: 0.60 },
        recipe: { coins: 80, materials: { mat_blue: 4, orb_strong: 4 } }
      },
      {
        id: 'art_r_magma_amulet',
        name: 'Magma Core Amulet',
        rarity: 'rare',
        icon: '🏵️',
        stats: { dragonHpBonus: 35 },
        passiveName: 'Molten Regen',
        passiveDesc: 'Restores +3 Dragon HP every 5s & -25% Strong enemy coin damage.',
        passive: { dragonRegenPer5s: 3, strongDmgRed: 0.25 },
        recipe: { coins: 80, materials: { mat_orange: 4, orb_strong: 4 } }
      },
      {
        id: 'art_r_shadow_clasp',
        name: 'Shadow Step Clasp',
        rarity: 'rare',
        icon: '🗝️',
        stats: { attackSpeedPct: 8 },
        passiveName: 'Shadow Volley',
        passiveDesc: '20% chance on attack to launch 2 extra shadow darts (40% DMG each).',
        passive: { shadowVolleyChance: 0.20 },
        recipe: { coins: 80, materials: { mat_black: 4, orb_strong: 4 } }
      },
      {
        id: 'art_r_mirage_ram',
        name: 'Mirage Ram Crest',
        rarity: 'rare',
        icon: '🐏',
        stats: { wormDmg: 2 },
        passiveName: 'Phantom Ram',
        passiveDesc: 'Hop-Dash grants 0.5s invuln + 150% Wave, +25% Dragon Collision DMG & 45% AoE Collision Shockwave!',
        passive: { hopInvuln: 0.5, hopShockwaveDmg: 1.5, collisionDmgBonusPct: 0.25, collisionShockwavePct: 0.45, collisionShockwaveRadius: 8.0 },
        recipe: { coins: 95, materials: { mat_blue: 3, mat_purple: 4, orb_strong: 4 } }
      },
      {
        id: 'art_r_volcanic_vial',
        name: 'Volcanic Slime Vial',
        rarity: 'rare',
        icon: '🍶',
        stats: { coinPct: 12 },
        passiveName: 'Burning Gel',
        passiveDesc: 'Attacks ignite enemies, burning them for 15% Worm DMG/s for 4s.',
        passive: { burnDpsPct: 0.15 },
        recipe: { coins: 95, materials: { mat_orange: 3, mat_red: 4, orb_strong: 4 } }
      },
      {
        id: 'art_r_nightspark_lens',
        name: 'Nightspark Lens',
        rarity: 'rare',
        icon: '🔭',
        stats: { expPct: 12 },
        passiveName: 'Assassin Crit',
        passiveDesc: '20% Crit Chance (1.75x DMG) & -1.5s Dragon Active Skill Cooldown.',
        passive: { critChance: 0.20, critMult: 1.75, dragonSkillCdReduce: 1.5 },
        recipe: { coins: 95, materials: { mat_black: 3, mat_yellow: 4, orb_strong: 4 } }
      },

      // ==================== EPIC TIER (6 Artifacts) ====================
      {
        id: 'art_e_salamander_fang',
        name: 'Salamander Fang',
        rarity: 'epic',
        icon: '🦷',
        stats: { wormDmg: 3, dragonFirePct: 8 },
        passiveName: 'Venom Fang',
        passiveDesc: 'Decreases Poison effect by 80% & attacks deal Poison DMG (20% of Worm DMG/s for 5s).',
        passive: { poisonResist: 0.80, attackPoisonDpsPct: 0.20 },
        recipe: { coins: 195, materials: { mat_salamander: 4, orb_special: 4, orb_strong: 3 } }
      },
      {
        id: 'art_e_crimson_seal',
        name: 'Crimson Duelist Seal',
        rarity: 'epic',
        icon: '🔖',
        stats: { attackSpeedPct: 10, wormDmg: 2 },
        passiveName: 'Double Cut & Guard',
        passiveDesc: 'Decreases Paralyze duration by 80% & 25% chance for attacks to Double-Hit (+60% DMG).',
        passive: { paralyzeResist: 0.80, doubleHitChance: 0.25, doubleHitMult: 0.60 },
        recipe: { coins: 195, materials: { mat_crimson: 4, orb_special: 4, orb_strong: 3 } }
      },
      {
        id: 'art_e_eclipse_sigil',
        name: 'Eclipse Assassin Sigil',
        rarity: 'epic',
        icon: '🌑',
        stats: { speedPct: 10, attackSpeedPct: 8 },
        passiveName: 'Phantom Ambush',
        passiveDesc: 'First shot after Hop-Dash deals 2.2x DMG & pierces 50% of enemy Iron Armor.',
        passive: { postHopCrit: 2.2, armorPierce: 0.50 },
        recipe: { coins: 165, materials: { mat_blue: 4, mat_black: 4, orb_strong: 6 } }
      },
      {
        id: 'art_e_geothermal_core',
        name: 'Geothermal Core',
        rarity: 'epic',
        icon: '♨️',
        stats: { dragonHpBonus: 55, dragonFirePct: 10 },
        passiveName: 'Overheat Aura',
        passiveDesc: 'Burns nearby foes (7m) for 35% DMG/s, +35% Big Coin Heal & -2.0s Dragon Active Skill CD!',
        passive: { auraBurnPct: 0.35, bigCoinHealMult: 0.35, dragonSkillCdReduce: 2.0 },
        recipe: { coins: 165, materials: { mat_orange: 4, mat_blue: 4, orb_strong: 6 } }
      },
      {
        id: 'art_e_obsidian_furnace',
        name: 'Obsidian Furnace Relic',
        rarity: 'epic',
        icon: '🪔',
        stats: { wormDmg: 3, coinPct: 15 },
        passiveName: 'Molten Bounty',
        passiveDesc: 'Killing Strong or Special enemies drops +1 extra Big Coin (+5 🪙) & +1 bonus Gem 💎.',
        passive: { strongKillBonusBigCoin: 1 },
        recipe: { coins: 165, materials: { mat_black: 4, mat_orange: 4, orb_strong: 6 } }
      },
      {
        id: 'art_e_toxic_volt',
        name: 'Toxic Volt Gland',
        rarity: 'epic',
        icon: '🧪',
        stats: { expPct: 15, magnetBonus: 4 },
        passiveName: 'Neurotoxin Surge',
        passiveDesc: 'Attacks slow enemies for 2s & inflict 12% Worm DMG/s Poison.',
        passive: { attackPoisonDpsPct: 0.12, attackSlowSec: 2.0 },
        recipe: { coins: 185, materials: { mat_salamander: 3, mat_yellow: 6, orb_special: 3, orb_strong: 4 } }
      },

      // ==================== LEGENDARY TIER (6 Artifacts) ====================
      {
        id: 'art_l_venom_sovereign',
        name: 'Sovereign Venom Crown',
        rarity: 'legendary',
        icon: '🦂',
        stats: { wormDmg: 5, dragonFirePct: 18 },
        passiveName: 'Apex Venom',
        passiveDesc: '90% Poison resist, attacks deal 35% Worm DMG/s Poison & +25% DMG to poisoned foes.',
        passive: { poisonResist: 0.90, attackPoisonDpsPct: 0.35, vsPoisonedBonus: 0.25 },
        recipe: { coins: 380, materials: { mat_salamander: 6, orb_special: 6, orb_strong: 5 } }
      },
      {
        id: 'art_l_crimson_warlord',
        name: 'Crimson Warlord Crest',
        rarity: 'legendary',
        icon: '🩸',
        stats: { attackSpeedPct: 16, wormDmg: 4 },
        passiveName: 'Unstoppable Duelist',
        passiveDesc: '90% Paralyze resist, 100% Armor Pierce & 35% chance to Double-Hit (+75% DMG).',
        passive: { paralyzeResist: 0.90, armorPierce: 1.0, doubleHitChance: 0.35, doubleHitMult: 0.75 },
        recipe: { coins: 380, materials: { mat_crimson: 6, orb_special: 6, orb_strong: 5 } }
      },
      {
        id: 'art_l_chimera_idol',
        name: 'Chimera War Idol',
        rarity: 'legendary',
        icon: '🗿',
        stats: { wormDmg: 6, dragonFirePct: 20 },
        passiveName: 'Toxic Executioner',
        passiveDesc: '25% Worm DMG/s Poison, -20% enemy DMG taken & executes enemies under 15% HP.',
        passive: { attackPoisonDpsPct: 0.25, dmgReduction: 0.20, executePct: 0.15 },
        recipe: { coins: 420, materials: { mat_salamander: 5, mat_crimson: 5, orb_special: 8 } }
      },
      {
        id: 'art_l_triforce_relic',
        name: 'Tri-Force Strong Relic',
        rarity: 'legendary',
        icon: '🔺',
        stats: { speedPct: 12, dragonHpBonus: 75 },
        passiveName: 'Apex Surge',
        passiveDesc: '25% Crit (2.0x DMG), +5 Dragon HP/5s & 50% chance for Double Material & Orb drops!',
        passive: { critChance: 0.25, critMult: 2.0, dragonRegenPer5s: 5, doubleMatChance: 0.50 },
        recipe: { coins: 340, materials: { mat_blue: 6, mat_orange: 6, mat_black: 6, orb_strong: 9 } }
      },
      {
        id: 'art_l_prismatic_heart',
        name: 'Prismatic Orb Heart',
        rarity: 'legendary',
        icon: '🌈',
        stats: { coinPct: 25, expPct: 25 },
        passiveName: 'Orb Resonator',
        passiveDesc: '+1 bonus Gem 💎 per kill, +20% Buff Duration & -2.5s Dragon Active Skill Cooldown!',
        passive: { killBonusGem: 1, buffDurationMult: 0.20, dragonSkillCdReduce: 2.5 },
        recipe: { coins: 390, materials: { orb_basic: 10, orb_strong: 8, orb_special: 6 } }
      },
      {
        id: 'art_l_kaiju_totem',
        name: 'Kaiju Slayer Totem',
        rarity: 'legendary',
        icon: '🐲',
        stats: { dragonFirePct: 30, dragonHpBonus: 90 },
        passiveName: 'Godzilla Bane',
        passiveDesc: '+30% DMG vs Specials & Godzilla, -20% Godzilla DMG taken & -3.0s Dragon Active Skill CD!',
        passive: { bossBonusDmg: 0.30, bossDmgRed: 0.20, dragonSkillCdReduce: 3.0 },
        recipe: { coins: 440, materials: { mat_crimson: 5, mat_orange: 6, mat_salamander: 5, orb_special: 8 } }
      }
    ];

    const materialState = {}; // matId -> count
    const artifactState = {
      owned: {},    // artId -> { level: number }
      equipped: []  // Array of up to MAX_EQUIPPED_ARTIFACTS (2) artIds
    };

    // Register Elemental Orb & Mythic Apex Dragon Orb visual rarity meta
    if (typeof RARITY_META !== 'undefined') {
      RARITY_META.elemental = {
        label: 'Elemental Orb',
        rank: 5,
        border: 'border-cyan-400',
        bg: 'bg-cyan-50',
        darkBg: 'from-cyan-950 via-indigo-950 to-slate-900',
        badge: 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white',
        glowHex: '#22d3ee'
      };
      RARITY_META.apex = {
        label: 'Mythic Dragon Orb',
        rank: 6,
        border: 'border-fuchsia-400',
        bg: 'bg-purple-50',
        darkBg: 'from-purple-950 via-slate-950 to-amber-950',
        badge: 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-amber-500 text-white',
        glowHex: '#facc15'
      };
    }

    const BASE_FIVE_ELEMENT_ORB_IDS = ['orb_el_fire', 'orb_el_water', 'orb_el_earth', 'orb_el_wind', 'orb_el_lightning'];

    // 5 Craftable Elemental Orbs (Crafted from the 5 Elemental Spirit Drops + Spirit Orbs!)
    const ELEMENTAL_ORB_CATALOG = [
      {
        id: 'orb_el_fire',
        element: 'fire',
        name: 'Solaris Fire Orb',
        wormTitle: 'Fire Worm',
        dragonTitle: 'Fire Dragon',
        rarity: 'elemental',
        icon: '🔥',
        projHex: 0xef4444,
        projCoreHex: 0xfef08a,
        auraHex: 0xf97316,
        wormColors: [0xef4444, 0xf97316, 0xdc2626, 0xfb923c, 0xef4444, 0xfacc15],
        popupHex: '#fb923c',
        bannerGrad: 'from-red-900 via-orange-700 to-amber-500',
        cardBorder: 'border-orange-400',
        cardBg: 'bg-orange-50',
        stats: { wormDmg: 2, dragonFirePct: 16 },
        passiveName: 'Blazing Shots (Burn)',
        passiveDesc: 'Projectiles turn fiery red & ignite enemies/Godzilla with Burn (22% DMG every 0.5s for 3.0s).',
        dragonSkillName: '☄️ Meteor Cataclysm [R]',
        dragonSkillDesc: 'Rains 8 giant flaming meteors across the battlefield, scorching craters & applying 0.5s Burn.',
        recipe: { coins: 90, materials: { mat_spirit_fire: 3, orb_spirit: 3 } }
      },
      {
        id: 'orb_el_water',
        element: 'water',
        name: 'Abyssal Water Orb',
        wormTitle: 'Water Worm',
        dragonTitle: 'Water Dragon',
        rarity: 'elemental',
        icon: '💧',
        projHex: 0x0ea5e9,
        projCoreHex: 0xe0f2fe,
        auraHex: 0x38bdf8,
        wormColors: [0x0ea5e9, 0x38bdf8, 0x0284c7, 0x7dd3fc, 0x0ea5e9, 0xbae6fd],
        popupHex: '#38bdf8',
        bannerGrad: 'from-blue-900 via-sky-700 to-cyan-500',
        cardBorder: 'border-sky-400',
        cardBg: 'bg-sky-50',
        stats: { attackSpeedPct: 12, dragonHpBonus: 45, dragonFirePct: 10 },
        passiveName: 'Riptide Current',
        passiveDesc: 'Pierce +3 foes, 38% Hydro Splash + Slow, AND deal +16% Riptide Crush bonus DMG on every Boss hit!',
        dragonSkillName: '🌊 Abyssal Tsunami [R]',
        dragonSkillDesc: 'Cleanses debuffs & Wound, heals Dragon, clears enemy shots & double-hits Bosses with Surge + Undertow!',
        recipe: { coins: 90, materials: { mat_spirit_water: 3, orb_spirit: 3 } }
      },
      {
        id: 'orb_el_earth',
        element: 'earth',
        name: 'Tectonic Earth Orb',
        wormTitle: 'Earth Worm',
        dragonTitle: 'Earth Dragon',
        rarity: 'elemental',
        icon: '🪨',
        projHex: 0xd97706,
        projCoreHex: 0xfef3c7,
        auraHex: 0xf59e0b,
        wormColors: [0xb45309, 0x78716c, 0xd97706, 0x57534e, 0xa16207, 0xf59e0b],
        popupHex: '#fbbf24',
        bannerGrad: 'from-stone-800 via-amber-800 to-yellow-600',
        cardBorder: 'border-amber-500',
        cardBg: 'bg-amber-50',
        stats: { wormDmg: 3, dragonHpBonus: 75, dragonFirePct: 12 },
        passiveName: 'Seismic Fracture',
        passiveDesc: 'Heavy Knockback + Stagger, +22% Fracture DMG on ALL Bosses (+35% vs shields/ult) & +8 Terra Shield every 3rd hit!',
        dragonSkillName: '🌋 Tectonic Earthquake [R]',
        dragonSkillDesc: 'Erupts 16 jagged stone pillars & triple seismic shockwaves, stunning minions & granting a massive Terra Shield.',
        recipe: { coins: 90, materials: { mat_spirit_earth: 3, orb_spirit: 3 } }
      },
      {
        id: 'orb_el_wind',
        element: 'wind',
        name: 'Tempest Wind Orb',
        wormTitle: 'Wind Worm',
        dragonTitle: 'Wind Dragon',
        rarity: 'elemental',
        icon: '🌪️',
        projHex: 0x10b981,
        projCoreHex: 0xd1fae5,
        auraHex: 0x34d399,
        wormColors: [0x10b981, 0x34d399, 0x059669, 0x6ee7b7, 0x10b981, 0xa7f3d0],
        popupHex: '#34d399',
        bannerGrad: 'from-emerald-900 via-teal-700 to-emerald-500',
        cardBorder: 'border-emerald-400',
        cardBg: 'bg-emerald-50',
        stats: { speedPct: 14, attackSpeedPct: 14, dragonFirePct: 10 },
        passiveName: 'Gale Razor & Momentum',
        passiveDesc: '55% Cyclone AoE, +20% Razor Slash directly on Bosses & stacking Wind Momentum (+3% Spd/AtkSpd per hit, up to +18%)!',
        dragonSkillName: '🌪️ Tempest Tornado [R]',
        dragonSkillDesc: 'Summons a fast-shredding 3D vortex tornado that pulls enemies inward, destroys enemy shots & shreds Bosses!',
        recipe: { coins: 90, materials: { mat_spirit_wind: 3, orb_spirit: 3 } }
      },
      {
        id: 'orb_el_lightning',
        element: 'lightning',
        name: 'Stormcaller Lightning Orb',
        wormTitle: 'Lightning Worm',
        dragonTitle: 'Lightning Dragon',
        rarity: 'elemental',
        icon: '⚡',
        projHex: 0xfacc15,
        projCoreHex: 0xe0e7ff,
        auraHex: 0x818cf8,
        wormColors: [0x6366f1, 0xfacc15, 0x4f46e5, 0xfde047, 0x4338ca, 0xc4b5fd],
        popupHex: '#fde047',
        bannerGrad: 'from-indigo-900 via-violet-800 to-amber-500',
        cardBorder: 'border-yellow-400',
        cardBg: 'bg-indigo-50',
        stats: { attackSpeedPct: 12, dragonFirePct: 15, critChance: 0.08 },
        passiveName: 'Overload Chain Lightning',
        passiveDesc: 'Chains 3D lightning to 3 nearby foes (50%) — or boomerangs +32% Overload sky-bolt into solo Bosses!',
        dragonSkillName: '🌩️ Skybreaker Thunderstorm [R]',
        dragonSkillDesc: 'Calls rapid storm-cloud lightning bolts with chain arcs, minion stun & heavy Godzilla Ultimate interrupt.',
        recipe: { coins: 90, materials: { mat_spirit_lightning: 3, orb_spirit: 3 } }
      },
      {
        id: 'orb_el_darkness',
        element: 'darkness',
        dragonOnly: true,
        name: 'Eclipse Darkness Orb',
        wormTitle: 'Dragon-Only Relic',
        dragonTitle: 'Abyssal Shadow Dragon',
        rarity: 'apex',
        icon: '🌑',
        projHex: 0x9333ea,
        projCoreHex: 0xf43f5e,
        auraHex: 0xa855f7,
        wormColors: [0x18181b, 0x581c87, 0x09090b, 0x7e22ce, 0x18181b, 0xe11d48],
        popupHex: '#c084fc',
        bannerGrad: 'from-slate-950 via-purple-950 to-rose-900',
        cardBorder: 'border-fuchsia-500',
        cardBg: 'bg-gradient-to-br from-purple-100 via-fuchsia-50 to-rose-50',
        stats: { dragonFirePct: 38, attackSpeedPct: 18, critChance: 0.18, dragonHpBonus: 120, dragonSkillCdReduce: 2.5 },
        passiveName: 'Abyssal Devour (Dragon-Only)',
        passiveDesc: 'Void Orbs inflict 0.5s Decay (28%), 7.5m Gravity Implosion (65%), Soul Leech (+4 HP/Boss hit) & +25% Execute DMG below 40% HP!',
        dragonSkillName: '🕳️ Singularity Cataclysm [R]',
        dragonSkillDesc: 'Spawns a 4.5s 3D Black Hole pulling foes & shots, shredding (135%/0.3s), healing Dragon, interrupting Godzilla & detonating for 520% Supernova!',
        recipe: {
          coins: 250,
          orbs: ['orb_el_fire', 'orb_el_water', 'orb_el_earth', 'orb_el_wind', 'orb_el_lightning'],
          materials: { orb_special: 2, mat_black: 2 }
        },
        upgradeMaterials: { mat_spirit_fire: 2, mat_spirit_water: 2, mat_spirit_earth: 2, mat_spirit_wind: 2, mat_spirit_lightning: 2, orb_special: 3 }
      },
      {
        id: 'orb_el_light',
        element: 'light',
        dragonOnly: true,
        name: 'Celestial Light Orb',
        wormTitle: 'Dragon-Only Relic',
        dragonTitle: 'Seraphim Light Dragon',
        rarity: 'apex',
        icon: '✨',
        projHex: 0xfde047,
        projCoreHex: 0xffffff,
        auraHex: 0xfef08a,
        wormColors: [0xfef08a, 0xffffff, 0xfde047, 0xe0f2fe, 0xfef08a, 0xf59e0b],
        popupHex: '#fef08a',
        bannerGrad: 'from-amber-600 via-yellow-500 to-sky-400',
        cardBorder: 'border-amber-400',
        cardBg: 'bg-gradient-to-br from-amber-100 via-yellow-50 to-sky-50',
        stats: { dragonFirePct: 35, speedPct: 20, attackSpeedPct: 20, dragonHpBonus: 180, dragonSkillCdReduce: 3.0 },
        passiveName: 'Radiant Judgment (Dragon-Only)',
        passiveDesc: 'Solar Orbs pierce +4 targets, smite Bosses with +28% Holy True-DMG (50% Hex Pierce!) & every 3rd hit heals +10 HP, grants +12 Aegis Shield & cleanses Wound!',
        dragonSkillName: '☀️ Seraphim Judgment [R]',
        dragonSkillDesc: 'Grants 3.5s Golden Immunity + Full Cleanse + 30% Max HP Heal, erases shots, shatters Hex Totems & rains 6 Orbital Solar Pillars (480% DMG)!',
        recipe: {
          coins: 250,
          orbs: ['orb_el_fire', 'orb_el_water', 'orb_el_earth', 'orb_el_wind', 'orb_el_lightning'],
          materials: { orb_special: 2, mat_orange: 2 }
        },
        upgradeMaterials: { mat_spirit_fire: 2, mat_spirit_water: 2, mat_spirit_earth: 2, mat_spirit_wind: 2, mat_spirit_lightning: 2, orb_special: 3 }
      }
    ];

    const elementalOrbState = {
      owned: {},      // orbId -> { level: number }
      equipped: null  // single active orbId or null
    };

    function getElementalOrb(orbId) {
      return ELEMENTAL_ORB_CATALOG.find((o) => o.id === orbId) || null;
    }

    function getActiveElementalOrb() {
      if (!elementalOrbState.equipped) return null;
      const orb = getElementalOrb(elementalOrbState.equipped);
      if (!orb) return null;
      // Darkness & Light Orbs are strictly Dragon-Only!
      if (orb.dragonOnly && !gameState.isDragon) return null;
      return orb;
    }

    function getElementalOrbCraftCost(orb) {
      const owned = elementalOrbState.owned[orb.id];
      const isUpgrade = Boolean(owned);
      const scale = isUpgrade ? Math.min(3.0, 1 + owned.level * 0.65) : 1;
      const coins = Math.round(orb.recipe.coins * (isUpgrade && orb.dragonOnly ? (1 + owned.level * 0.45) : scale));
      const materials = {};
      const srcMats = (isUpgrade && orb.upgradeMaterials) ? orb.upgradeMaterials : (orb.recipe.materials || {});
      for (const [mId, qty] of Object.entries(srcMats)) {
        materials[mId] = Math.max(1, Math.ceil(qty * (isUpgrade && orb.upgradeMaterials ? (1 + (owned.level - 1) * 0.45) : scale)));
      }
      const requiredOrbs = (!isUpgrade && Array.isArray(orb.recipe.orbs)) ? [...orb.recipe.orbs] : [];
      return { coins, materials, requiredOrbs, isUpgrade, nextLevel: isUpgrade ? owned.level + 1 : 1 };
    }

    function canCraftElementalOrb(orb) {
      const cost = getElementalOrbCraftCost(orb);
      if (gameState.coins < cost.coins) return false;
      for (const reqOrbId of cost.requiredOrbs) {
        if (!elementalOrbState.owned[reqOrbId] || (elementalOrbState.owned[reqOrbId].level || 0) < 1) return false;
      }
      for (const [mId, qty] of Object.entries(cost.materials)) {
        if (getMaterialCount(mId) < qty) return false;
      }
      return true;
    }

    function triggerElementalPopUp(orb, isDragonForm) {
      if (!orb) return;
      const banner = document.getElementById('ascension-banner');
      const card = document.getElementById('ascension-banner-card');
      if (banner && card) {
        card.className = `bg-gradient-to-r ${orb.bannerGrad} border-4 border-yellow-300 rounded-3xl px-6 py-3.5 text-center shadow-2xl max-w-lg text-white`;
        document.getElementById('ascension-banner-icon').textContent = isDragonForm ? `${orb.icon}🐉` : `${orb.icon}🪱`;
        document.getElementById('ascension-banner-title').textContent = isDragonForm
          ? `${orb.dragonTitle.toUpperCase()} AWAKENED!`
          : `${orb.wormTitle.toUpperCase()} AWAKENED!`;
        document.getElementById('ascension-banner-desc').textContent = isDragonForm
          ? `${orb.passiveName} + ${orb.dragonSkillName} unlocked!`
          : `Passive active: ${orb.passiveName} (Active skill unlocks in Dragon Form!)`;
        banner.classList.remove('hidden');
        card.classList.remove('animate-ascension-banner');
        void card.offsetWidth;
        card.classList.add('animate-ascension-banner');
        clearTimeout(banner._hideT);
        banner._hideT = setTimeout(() => banner.classList.add('hidden'), 3250);
      }

      if (scene) {
        createShockwaveRing(player.x, player.y + 0.45, player.z, orb.projHex, isDragonForm ? 12.0 : 7.5);
        createParticleBurst(player.x, player.y + (isDragonForm ? 3.2 : 1.4), player.z, orb.projHex, 24, 1.5);
        createParticleBurst(player.x, player.y + (isDragonForm ? 3.2 : 1.4), player.z, orb.auraHex, 16, 1.3);
      }
    }

    function applyPlayerElementVisuals() {
      const orb = getActiveElementalOrb();

      if (player.wormGroup && player.wormSegments && player.wormSegments.length > 0) {
        player.wormSegments.forEach((seg, idx) => {
          if (seg.userData.origColor === undefined) {
            seg.userData.origColor = seg.material.color.getHex();
          }
          if (orb) {
            seg.material.color.setHex(orb.wormColors[idx % orb.wormColors.length]);
            seg.material.emissive.setHex(orb.auraHex);
            seg.material.emissiveIntensity = idx === 0 ? 0.32 : 0.22;
          } else {
            seg.material.color.setHex(seg.userData.origColor);
            seg.material.emissive.setHex(0x000000);
            seg.material.emissiveIntensity = 0;
          }
        });

        if (!player.wormElementRig) {
          const rig = new THREE.Group();
          const orbCore = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.36, 1),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          orbCore.name = 'wormElCore';
          const orbShell = new THREE.Mesh(
            new THREE.SphereGeometry(0.50, 12, 10),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
          );
          orbShell.name = 'wormElShell';
          const orbHolder = new THREE.Group();
          orbHolder.name = 'wormElOrbit';
          orbHolder.add(orbCore);
          orbHolder.add(orbShell);
          orbHolder.position.set(1.25, 1.55, 0.35);
          rig.add(orbHolder);

          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(1.42, 0.08, 8, 26),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
          );
          halo.rotation.x = Math.PI / 2;
          halo.position.y = 0.28;
          halo.name = 'wormElHalo';
          rig.add(halo);

          rig.visible = false;
          player.wormGroup.add(rig);
          player.wormElementRig = rig;
        }

        if (orb) {
          player.wormElementRig.visible = true;
          const core = player.wormElementRig.getObjectByName('wormElCore');
          const shell = player.wormElementRig.getObjectByName('wormElShell');
          const halo = player.wormElementRig.getObjectByName('wormElHalo');
          if (core) core.material.color.setHex(orb.projCoreHex);
          if (shell) shell.material.color.setHex(orb.projHex);
          if (halo) halo.material.color.setHex(orb.auraHex);
        } else {
          player.wormElementRig.visible = false;
        }
      }

      if (typeof syncDragonElementModel === 'function') {
        syncDragonElementModel(orb);
      }

      const avatarEl = document.getElementById('hud-avatar');
      if (avatarEl) {
        avatarEl.textContent = gameState.isDragon ? (orb ? orb.icon : '🐉') : (orb ? orb.icon : '🪱');
      }
      const atkIconEl = document.getElementById('attack-btn-icon');
      if (atkIconEl) {
        atkIconEl.textContent = gameState.isDragon ? (orb ? orb.icon : '🔥') : (orb ? orb.icon : '💥');
      }

      if (typeof updateDragonSkillButtonsUI === 'function') {
        updateDragonSkillButtonsUI();
      }
    }

    function craftElementalOrb(orbId) {
      const orb = getElementalOrb(orbId);
      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (!orb || gameState.gameOver || gameState.victory || coopBlocked) return;
      if (!canCraftElementalOrb(orb)) {
        sound.playFail();
        showToast(
          orb.dragonOnly
            ? '🐉 Requires ALL 5 Elemental Orbs (🔥💧🪨🌪️⚡), Special Orbs & Coins to fuse!'
            : '🔮 Not enough Spirit Materials, Spirit Orbs, or Coins!',
          'warn'
        );
        return;
      }
      const cost = getElementalOrbCraftCost(orb);
      modifyCoins(-cost.coins);
      for (const [mId, qty] of Object.entries(cost.materials)) {
        addMaterial(mId, -qty);
      }
      // Consume 1 level of each fused base Elemental Orb when forging Darkness or Light!
      for (const reqOrbId of cost.requiredOrbs) {
        const cur = elementalOrbState.owned[reqOrbId];
        if (!cur) continue;
        if (cur.level > 1) {
          cur.level -= 1;
        } else {
          delete elementalOrbState.owned[reqOrbId];
          if (elementalOrbState.equipped === reqOrbId) elementalOrbState.equipped = null;
        }
      }

      const wasOwned = Boolean(elementalOrbState.owned[orb.id]);
      if (wasOwned) {
        elementalOrbState.owned[orb.id].level += 1;
        showToast(`🔮 Upgraded ${orb.icon} ${orb.name} to Lv.${elementalOrbState.owned[orb.id].level}!`, 'success');
      } else {
        elementalOrbState.owned[orb.id] = { level: 1 };
        if (orb.dragonOnly && !gameState.isDragon) {
          // Forged early while still a Worm — store safely and auto-awaken upon Dragon Transformation!
          showToast(
            `${orb.icon} FORGED ${orb.name.toUpperCase()}! (🐉 Dragon-Only — will awaken automatically when you become a Dragon!)`,
            'success',
            true
          );
        } else {
          elementalOrbState.equipped = orb.id;
          triggerElementalPopUp(orb, gameState.isDragon);
          showToast(
            gameState.isDragon
              ? `${orb.icon} ASCENDED INTO ${orb.dragonTitle.toUpperCase()}!! (${orb.dragonSkillName})`
              : `${orb.icon} You became a ${orb.wormTitle}! (${orb.passiveName})`,
            'success',
            Boolean(orb.dragonOnly)
          );
        }
      }

      sound.playCraft();
      sound.playAscension();
      syncDragonMaxHpFromGear();
      applyPlayerElementVisuals();
      renderCraftModal();
      renderGearModal();
      updateHUD();
    }

    function toggleEquipElementalOrb(orbId) {
      const orb = getElementalOrb(orbId);
      if (!orb || !elementalOrbState.owned[orbId]) return;

      if (orb.dragonOnly && !gameState.isDragon && elementalOrbState.equipped !== orbId) {
        sound.playFail();
        showToast(`${orb.icon} ${orb.name} is DRAGON-ONLY! Transform into a Dragon first to awaken it!`, 'warn');
        return;
      }

      if (elementalOrbState.equipped === orbId) {
        elementalOrbState.equipped = null;
        sound.playPowerup();
        showToast(`🔮 Unequipped ${orb.name} — returned to Standard form.`, 'info');
      } else {
        elementalOrbState.equipped = orbId;
        sound.playAscension();
        triggerElementalPopUp(orb, gameState.isDragon);
        showToast(
          gameState.isDragon
            ? `${orb.icon} Morphed into ${orb.dragonTitle}! (${orb.dragonSkillName})`
            : `${orb.icon} Awakened ${orb.wormTitle}! (${orb.passiveName})`,
          'success',
          Boolean(orb.dragonOnly)
        );
      }

      syncDragonMaxHpFromGear();
      applyPlayerElementVisuals();
      renderGearModal();
      renderCraftModal();
      updateHUD();
    }

    function getMaterialMeta(matId) {
      return MATERIAL_CATALOG.find((m) => m.id === matId) || null;
    }

    function getMaterialCount(matId) {
      return materialState[matId] || 0;
    }

    function addMaterial(matId, amount = 1) {
      materialState[matId] = Math.max(0, (materialState[matId] || 0) + amount);
      if (amount > 0 && typeof recordClassProgress === 'function') {
        recordClassProgress('materials_collected', amount);
      }
    }

    function grantEnemyKillMaterials(enemyType, doubleChance = 0) {
      const matId = ENEMY_MATERIAL_MAP[enemyType];
      const tier = getEnemyTier(enemyType);
      const orbId = TIER_ORB_MAP[tier];
      if (!matId || !orbId) return null;
      const qty = (doubleChance > 0 && Math.random() < doubleChance) ? 2 : 1;
      addMaterial(matId, qty);
      addMaterial(orbId, qty);
      return {
        qty,
        mat: getMaterialMeta(matId),
        orb: getMaterialMeta(orbId)
      };
    }

    function getArtifactItem(artId) {
      return ARTIFACT_CATALOG.find((a) => a.id === artId) || null;
    }

    function getArtifactPowerScore(art, level = 1) {
      return RARITY_META[art.rarity].rank * 120 + (level - 1) * 32;
    }

    function getArtifactCraftCost(art) {
      const owned = artifactState.owned[art.id];
      const scale = owned ? Math.min(3.5, 1 + owned.level * 0.60) : 1;
      const coins = Math.round(art.recipe.coins * scale);
      const materials = {};
      for (const [mId, qty] of Object.entries(art.recipe.materials)) {
        materials[mId] = Math.max(1, Math.ceil(qty * scale));
      }
      return { coins, materials, isUpgrade: Boolean(owned), nextLevel: owned ? owned.level + 1 : 1 };
    }

    function canCraftArtifact(art) {
      const cost = getArtifactCraftCost(art);
      if (gameState.coins < cost.coins) return false;
      for (const [mId, qty] of Object.entries(cost.materials)) {
        if (getMaterialCount(mId) < qty) return false;
      }
      return true;
    }

    function countCraftableNewArtifacts() {
      const newArts = ARTIFACT_CATALOG.filter((a) => !artifactState.owned[a.id] && canCraftArtifact(a)).length;
      const newOrbs = ELEMENTAL_ORB_CATALOG.filter((o) => !elementalOrbState.owned[o.id] && canCraftElementalOrb(o)).length;
      return newArts + newOrbs;
    }

    function formatArtifactRecipeSummary(art) {
      const parts = [];
      if (Array.isArray(art.recipe.orbs) && art.recipe.orbs.length > 0) {
        parts.push('All 5 Elemental Orbs (🔥💧🪨🌪️⚡)');
      }
      Object.entries(art.recipe.materials || {}).forEach(([mId, qty]) => {
        const m = getMaterialMeta(mId);
        parts.push(`${qty}× ${m ? m.icon + ' ' + m.shortName : mId}`);
      });
      parts.push(`${art.recipe.coins} 🪙`);
      return parts.join(' + ');
    }

    function craftArtifact(artId) {
      const art = getArtifactItem(artId);
      const coopBlocked = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded));
      if (!art || gameState.gameOver || gameState.victory || coopBlocked) return;
      if (!canCraftArtifact(art)) {
        sound.playFail();
        showToast('🔨 Not enough materials or coins to craft this Artifact!', 'warn');
        return;
      }
      const cost = getArtifactCraftCost(art);
      modifyCoins(-cost.coins);
      for (const [mId, qty] of Object.entries(cost.materials)) {
        addMaterial(mId, -qty);
      }

      if (artifactState.owned[art.id]) {
        artifactState.owned[art.id].level += 1;
        showToast(`🔨 Upgraded ${art.icon} ${art.name} to Lv.${artifactState.owned[art.id].level}!`, 'success');
      } else {
        artifactState.owned[art.id] = { level: 1 };
        if (artifactState.equipped.length < MAX_EQUIPPED_ARTIFACTS) {
          artifactState.equipped.push(art.id);
        }
        showToast(`🏺 Crafted ${art.icon} ${art.name}! (${art.passiveName} unlocked!)`, 'success');
      }

      sound.playCraft();
      syncDragonMaxHpFromGear();
      renderCraftModal();
      renderGearModal();
      updateHUD();
    }

    function toggleEquipArtifact(artId) {
      const art = getArtifactItem(artId);
      if (!art || !artifactState.owned[artId]) return;
      const idx = artifactState.equipped.indexOf(artId);
      if (idx >= 0) {
        artifactState.equipped.splice(idx, 1);
      } else {
        if (artifactState.equipped.length >= MAX_EQUIPPED_ARTIFACTS) {
          sound.playFail();
          showToast(`🏺 Max ${MAX_EQUIPPED_ARTIFACTS} Artifacts equipped! Remove one first to swap.`, 'warn');
          return;
        }
        artifactState.equipped.push(artId);
      }
      syncDragonMaxHpFromGear();
      sound.playPowerup();
      renderGearModal();
      renderCraftModal();
      updateHUD();
    }

    const craftFilter = {
      tier: 'all',
      onlyReady: false
    };

    function renderCraftModal() {
      const pouchEl = document.getElementById('craft-materials-pouch');
      const gridEl = document.getElementById('craft-artifacts-grid');
      const coinsEl = document.getElementById('craft-coins-display');
      if (!pouchEl || !gridEl) return;

      if (coinsEl) coinsEl.textContent = `${gameState.coins} 🪙`;

      // Render 11-item Material Pouch (3 Orbs + 8 Enemy Materials)
      pouchEl.innerHTML = MATERIAL_CATALOG.map((m) => {
        const cnt = getMaterialCount(m.id);
        const cls = m.kind === 'orb'
          ? 'border-sky-400/70 bg-sky-950/85 text-sky-50'
          : 'border-slate-600 bg-slate-800/90 text-slate-100';
        return `
          <div class="rounded-xl border-2 ${cls} px-2.5 py-1.5 flex items-center justify-between gap-1.5" title="${m.name} — Dropped by ${m.source}">
            <span class="truncate font-extrabold flex items-center gap-1"><span class="text-base">${m.icon}</span><span class="truncate">${m.shortName}</span></span>
            <span class="px-1.5 py-0.5 rounded-lg bg-black/40 font-display font-bold text-xs tabular-nums ${cnt > 0 ? 'text-amber-300' : 'text-slate-400'}">${cnt}</span>
          </div>
        `;
      }).join('');

      // Sync Craft Filter Button Visuals
      document.querySelectorAll('[data-craft-tier]').forEach((btn) => {
        const active = btn.dataset.craftTier === craftFilter.tier;
        btn.classList.toggle('ring-2', active);
        btn.classList.toggle('ring-slate-900', active);
        btn.classList.toggle('scale-105', active);
      });
      const readyBtn = document.getElementById('btn-craft-only-ready');
      if (readyBtn) {
        readyBtn.classList.toggle('bg-emerald-600', craftFilter.onlyReady);
        readyBtn.classList.toggle('text-white', craftFilter.onlyReady);
        readyBtn.classList.toggle('bg-emerald-50', !craftFilter.onlyReady);
        readyBtn.classList.toggle('text-emerald-800', !craftFilter.onlyReady);
      }

      // Render Featured 5 Elemental Orbs Section
      const orbsSec = document.getElementById('craft-orbs-section');
      const orbsGrid = document.getElementById('craft-orbs-grid');
      const showOrbs = craftFilter.tier === 'all' || craftFilter.tier === 'elemental';
      if (orbsSec && orbsGrid) {
        orbsSec.classList.toggle('hidden', !showOrbs);
        if (showOrbs) {
          const orbList = ELEMENTAL_ORB_CATALOG.filter((o) => !craftFilter.onlyReady || canCraftElementalOrb(o));
          orbsGrid.innerHTML = '';
          if (orbList.length === 0) {
            orbsGrid.innerHTML = `
              <div class="col-span-full py-5 text-center text-xs font-bold text-slate-400 bg-white rounded-2xl border-2 border-dashed border-cyan-200">
                Hunt the 5 Elemental Champions (Warlock, Cleric, Longbowman, Geomancer &amp; Inquisitor) for Spirit Materials &amp; ✨ Spirit Orbs!
              </div>
            `;
          } else {
            orbList.forEach((orb) => {
              const owned = elementalOrbState.owned[orb.id];
              const lv = owned ? owned.level : 1;
              const isEq = elementalOrbState.equipped === orb.id;
              const cost = getElementalOrbCraftCost(orb);
              const affordable = canCraftElementalOrb(orb);

              const orbPillsHtml = (cost.requiredOrbs || []).map((reqId) => {
                const reqOrb = getElementalOrb(reqId);
                const haveOrb = Boolean(elementalOrbState.owned[reqId]);
                return `<span class="px-2.5 py-1 rounded-xl text-xs font-black border-2 ${haveOrb ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-rose-50 border-rose-300 text-rose-700'}">${reqOrb ? reqOrb.icon + ' ' + reqOrb.name.replace(' Orb', '') : reqId} <span class="tabular-nums">${haveOrb ? '1/1' : '0/1'}</span></span>`;
              }).join('');
              const matPillsHtml = orbPillsHtml + Object.entries(cost.materials).map(([mId, need]) => {
                const m = getMaterialMeta(mId);
                const have = getMaterialCount(mId);
                const ok = have >= need;
                return `<span class="px-2.5 py-1 rounded-xl text-xs font-black border-2 ${ok ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-rose-50 border-rose-300 text-rose-700'}">${m ? m.icon + ' ' + m.shortName : mId} <span class="tabular-nums">${have}/${need}</span></span>`;
              }).join('') + `<span class="px-2.5 py-1 rounded-xl text-xs font-black border-2 ${gameState.coins >= cost.coins ? 'bg-amber-50 border-amber-400 text-amber-900' : 'bg-rose-50 border-rose-300 text-rose-700'}">🪙 <span class="tabular-nums">${cost.coins}</span></span>`;

              const isApex = Boolean(orb.dragonOnly);
              const badgeHtml = isApex
                ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-gradient-to-r from-fuchsia-600 via-purple-600 to-amber-500 text-white shadow">🐉 MYTHIC DRAGON-ONLY</span>'
                : '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-gradient-to-r from-cyan-500 to-indigo-600 text-white">🔮 Elemental Orb</span>';
              const forgeBtnCls = affordable
                ? (isApex ? 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-amber-500 text-white shadow-lg' : 'bg-gradient-to-b from-cyan-400 to-indigo-600 text-white')
                : 'bg-slate-300 text-slate-600';
              const eqDisabled = isApex && !gameState.isDragon && !isEq;
              const card = document.createElement('div');
              card.className = `rpg-card-lift rounded-3xl border-2 ${isApex ? 'border-[3px] shadow-xl' : ''} ${orb.cardBorder} ${orb.cardBg} p-4 flex flex-col justify-between gap-2.5 shadow-md`;
              card.innerHTML = `
                <div>
                  <div class="flex items-start justify-between gap-2.5 mb-2">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-14 h-14 rounded-2xl bg-white border-2 ${orb.cardBorder} flex items-center justify-center text-3xl shadow-sm shrink-0">${orb.icon}</div>
                      <div class="min-w-0">
                        <div class="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate">${orb.name}</div>
                        <div class="flex flex-wrap items-center gap-1.5 mt-1">
                          ${badgeHtml}
                          ${owned ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black">Lv.${lv}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    ${isEq
                      ? '<span class="px-2.5 py-1 rounded-full bg-cyan-600 text-white text-[11px] font-black shadow shrink-0">★ EQUIPPED</span>'
                      : (owned ? '<span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow shrink-0">✓ OWNED</span>' : '')}
                  </div>

                  <div class="flex flex-wrap gap-1.5 mb-2">${renderStatPillsHtml(orb, lv)}</div>

                  <div class="rounded-2xl bg-white border-l-4 ${isApex ? 'border-l-fuchsia-600 border-fuchsia-200' : 'border-l-cyan-500 border-cyan-200'} border px-3 py-2 shadow-sm mb-1.5">
                    <div class="text-xs font-black uppercase tracking-wide ${isApex ? 'text-fuchsia-700' : 'text-cyan-700'} mb-0.5">${isApex ? '🐉 Dragon Passive:' : '🪱+🐉 Passive:'} ${orb.passiveName}</div>
                    <div class="text-xs font-bold text-slate-700 leading-snug">${orb.passiveDesc}</div>
                  </div>
                  <div class="rounded-xl bg-slate-900/92 text-amber-200 px-3 py-1.5 text-[11px] font-bold leading-snug">
                    <span class="text-amber-300 font-black">🐉 ${orb.dragonTitle} Skill:</span> ${orb.dragonSkillName} — ${orb.dragonSkillDesc}
                  </div>
                </div>

                <div class="space-y-2 pt-1">
                  ${isApex && !cost.isUpgrade ? '<div class="text-[11px] font-black uppercase text-purple-800">⚡ 5-ELEMENT FUSION (Consumes 1 Lv of all 5 Base Orbs):</div>' : ''}
                  <div class="flex flex-wrap gap-1.5">${matPillsHtml}</div>
                  <div class="flex gap-2">
                    <button type="button" data-craft-orb-go="${orb.id}" ${affordable ? '' : 'disabled'} class="btn-cartoon flex-1 rounded-2xl py-2 font-display font-bold text-xs sm:text-sm ${forgeBtnCls}">
                      ${cost.isUpgrade ? `⬆️ UPGRADE TO Lv.${cost.nextLevel}` : (isApex ? '🐉 FUSE 5 ELEMENTS → FORGE APEX ORB' : '🔮 FORGE ELEMENTAL ORB')}
                    </button>
                    ${owned ? `<button type="button" data-craft-orb-eq="${orb.id}" class="btn-cartoon px-4 rounded-2xl py-2 font-display font-bold text-xs sm:text-sm ${isEq ? 'bg-slate-700 text-white' : (eqDisabled ? 'bg-slate-400 text-slate-100' : 'bg-emerald-500 text-white')}">${isEq ? 'Unequip' : (eqDisabled ? '🐉 Dragon Only' : 'Equip')}</button>` : ''}
                  </div>
                </div>
              `;
              card.querySelector(`[data-craft-orb-go="${orb.id}"]`).addEventListener('click', () => craftElementalOrb(orb.id));
              const eqBtn = card.querySelector(`[data-craft-orb-eq="${orb.id}"]`);
              if (eqBtn) eqBtn.addEventListener('click', () => toggleEquipElementalOrb(orb.id));
              orbsGrid.appendChild(card);
            });
          }
        }
      }

      if (craftFilter.tier === 'elemental') {
        gridEl.innerHTML = '';
        return;
      }

      const list = ARTIFACT_CATALOG.filter((art) => {
        if (craftFilter.tier !== 'all' && art.rarity !== craftFilter.tier) return false;
        if (craftFilter.onlyReady && !canCraftArtifact(art)) return false;
        return true;
      }).sort((a, b) => {
        const readyDiff = Number(canCraftArtifact(b)) - Number(canCraftArtifact(a));
        if (readyDiff !== 0) return readyDiff;
        return RARITY_META[b.rarity].rank - RARITY_META[a.rarity].rank;
      });

      gridEl.innerHTML = '';
      if (list.length === 0) {
        gridEl.innerHTML = `
          <div class="col-span-full py-8 text-center text-xs font-bold text-slate-400 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
            No artifacts match this filter right now — defeat enemies to gather more materials &amp; orbs!
          </div>
        `;
        return;
      }

      list.forEach((art) => {
        const owned = artifactState.owned[art.id];
        const lv = owned ? owned.level : 1;
        const eqIdx = artifactState.equipped.indexOf(art.id);
        const isEq = eqIdx >= 0;
        const meta = RARITY_META[art.rarity];
        const cost = getArtifactCraftCost(art);
        const affordable = canCraftArtifact(art);

        const matPillsHtml = Object.entries(cost.materials).map(([mId, need]) => {
          const m = getMaterialMeta(mId);
          const have = getMaterialCount(mId);
          const ok = have >= need;
          return `<span class="px-2.5 py-1 rounded-xl text-xs font-black border-2 ${ok ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-rose-50 border-rose-300 text-rose-700'}">${m ? m.icon + ' ' + m.shortName : mId} <span class="tabular-nums">${have}/${need}</span></span>`;
        }).join('') + `<span class="px-2.5 py-1 rounded-xl text-xs font-black border-2 ${gameState.coins >= cost.coins ? 'bg-amber-50 border-amber-400 text-amber-900' : 'bg-rose-50 border-rose-300 text-rose-700'}">🪙 <span class="tabular-nums">${cost.coins}</span></span>`;

        const card = document.createElement('div');
        card.className = `rpg-card-lift rounded-3xl border-2 ${meta.border} ${meta.bg} p-4 flex flex-col justify-between gap-2.5 shadow-md`;
        card.innerHTML = `
          <div>
            <div class="flex items-start justify-between gap-2.5 mb-2">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-14 h-14 rounded-2xl bg-white border-2 ${meta.border} flex items-center justify-center text-3xl shadow-sm shrink-0">${art.icon}</div>
                <div class="min-w-0">
                  <div class="font-display font-bold text-base sm:text-lg text-slate-900 leading-tight truncate">${art.name}</div>
                  <div class="flex flex-wrap items-center gap-1.5 mt-1">
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${meta.badge}">${meta.label}</span>
                    ${owned ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black">Lv.${lv}</span>` : ''}
                  </div>
                </div>
              </div>
              ${isEq
                ? `<span class="px-2.5 py-1 rounded-full bg-orange-600 text-white text-[11px] font-black shadow shrink-0">★ SLOT #${eqIdx + 1}</span>`
                : (owned ? `<span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black shadow shrink-0">✓ OWNED</span>` : '')}
            </div>

            <div class="flex flex-wrap gap-1.5 mb-2.5">${renderStatPillsHtml(art, lv)}</div>

            <div class="rounded-2xl bg-white border-l-4 border-l-orange-500 border border-orange-200 px-3 py-2.5 shadow-sm">
              <div class="text-xs font-black uppercase tracking-wide text-orange-700 mb-0.5">✨ ${art.passiveName}</div>
              <div class="text-xs sm:text-[13px] font-bold text-slate-700 leading-snug">${art.passiveDesc}</div>
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <div class="flex flex-wrap gap-1.5">${matPillsHtml}</div>
            <div class="flex gap-2">
              <button type="button" data-craft-go="${art.id}" ${affordable ? '' : 'disabled'} class="btn-cartoon flex-1 rounded-2xl py-2 font-display font-bold text-xs sm:text-sm ${affordable ? 'bg-gradient-to-b from-orange-400 to-rose-600 text-white' : 'bg-slate-300 text-slate-600'}">
                ${cost.isUpgrade ? `⬆️ UPGRADE TO Lv.${cost.nextLevel}` : '🔨 FORGE ARTIFACT'}
              </button>
              ${owned ? `<button type="button" data-craft-eq="${art.id}" class="btn-cartoon px-4 rounded-2xl py-2 font-display font-bold text-xs sm:text-sm ${isEq ? 'bg-slate-700 text-white' : 'bg-emerald-500 text-white'}">${isEq ? 'Unequip' : 'Equip'}</button>` : ''}
            </div>
          </div>
        `;
        card.querySelector(`[data-craft-go="${art.id}"]`).addEventListener('click', () => craftArtifact(art.id));
        const eqBtn = card.querySelector(`[data-craft-eq="${art.id}"]`);
        if (eqBtn) eqBtn.addEventListener('click', () => toggleEquipArtifact(art.id));
        gridEl.appendChild(card);
      });
    }

    function openCraftModal() {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (isAnyGachaSpinning() || chestCutscene.active) return;
      ['gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal', 'codex-modal', 'help-modal', 'leaderboard-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      gameState.modalOpen = true;
      input.attackHeld = false;
      renderCraftModal();
      document.getElementById('craft-modal').classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeCraftModal() {
      gameState.modalOpen = false;
      document.getElementById('craft-modal').classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }


