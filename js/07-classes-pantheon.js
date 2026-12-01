    'use strict';

    // -------------------------------------------------------------------------
    // 10A-4. 8 HERO CLASSES (BASE + ASCENSION BLESSING) & 16 SOVEREIGN PANTHEON GODS
    // -------------------------------------------------------------------------
    const CLASS_CATALOG = [
      {
        id: 'knight',
        name: 'Vanguard Knight',
        archetype: 'Iron Fortress',
        icon: '🛡️',
        themeBorder: 'border-sky-400',
        themeBg: 'from-sky-950/90 to-slate-900',
        accentText: 'text-sky-300',
        passiveLabel: 'Iron Aegis',
        passiveIcon: '🛡️',
        wormStatsDesc: '12% Damage Reduction against all hits & +1 Worm DMG.',
        dragonStatsDesc: '+45 Dragon Max HP, +15% Dragon Fire & +8 Collision Slam DMG.',
        passiveDesc: 'Every 6.5s, Iron Aegis blocks 50% of the next hit, pulses nearby foes, AND fires a 320% Golden Shield Lance at the nearest Boss/enemy (-1.5s Ult CD)!',
        baseDesc: '12% DMG Red., +45 🐉 HP, +15% 🐉 Fire & [6.5s] Iron Aegis (50% block + 320% Counter-Lance)!',
        baseEffects: { dmgReduction: 0.12, wormDmg: 1, dragonFirePct: 15, dragonHpBonus: 45, aegisBlockCd: 6.5, aegisBlockPct: 0.50, collisionDmgFlat: 8 },
        blessingName: 'Aegis of the Knight',
        conditionType: 'damage_taken',
        conditionTarget: 140,
        conditionLabel: 'Take 140 total Damage (Coins/HP)',
        blessingStatsDesc: '25% DMG Red., +3 Worm DMG, +30% Dragon Fire, +95 Dragon Max HP, +0.30s Shield, +16 Collision DMG & 45% Collision Shockwave.',
        blessingPassiveDesc: 'Iron Aegis CD drops to 5.5s, blocks 65% of the next hit, and retaliates with a 450% Golden Shield Lance (-1.5s Ult CD)!',
        blessingDesc: '25% DMG Red., +30% 🐉 Fire, +95 🐉 HP & [5.5s] Iron Aegis (65% block + 450% Counter-Lance)!',
        blessingEffects: { dmgReduction: 0.25, wormDmg: 3, dragonFirePct: 30, dragonHpBonus: 95, invulnBonus: 0.30, aegisBlockCd: 5.5, aegisBlockPct: 0.65, collisionDmgFlat: 16, collisionShockwavePct: 0.45, collisionShockwaveRadius: 7.5 }
      },
      {
        id: 'ranger',
        name: 'Gale Ranger',
        archetype: 'Volley Marksman',
        icon: '🏹',
        themeBorder: 'border-emerald-400',
        themeBg: 'from-emerald-950/90 to-slate-900',
        accentText: 'text-emerald-300',
        passiveLabel: 'Wind Volley',
        passiveIcon: '🏹',
        wormStatsDesc: '+15% Attack Speed, +25% Shot Speed & every 4th shot pierces through enemies.',
        dragonStatsDesc: '+25% Dragon Fire Speed/Range & -1.5s Dragon Ultimate Cooldown.',
        passiveDesc: 'Auto-casts every 5.5s: Launches 3 Homing Wind Arrows that curve automatically toward nearby enemies or Godzilla for 85% DMG each.',
        baseDesc: '+15% Atk Spd, Pierce /4th shot, -1.5s 🐉 Ult CD & [5.5s] Wind Volley fires 3 Homing Arrows (85% DMG).',
        baseEffects: { attackSpeedPct: 15, projSpeedMult: 1.25, pierceEveryN: 4, dragonSkillCdReduce: 1.5, classPassiveCd: 5.5, rangerHomingCount: 3, rangerHomingMult: 0.85 },
        blessingName: "Windrunner's Quiver",
        conditionType: 'proj_hit',
        conditionTarget: 260,
        conditionLabel: 'Hit enemies with 260 shots',
        blessingStatsDesc: '+30% Attack Speed, +15% Move Speed, +35% Shot Range, -3.0s Dragon Ult CD, Pierce /3rd shot & Twin Side Shots every 2nd attack.',
        blessingPassiveDesc: 'Wind Volley CD reduced by -1.0s (4.5s) and fires 5 Homing Wind Arrows dealing 110% DMG each!',
        blessingDesc: '+30% Atk Spd, +15% Spd, -3.0s 🐉 Ult CD, Twin Shots /2nd & [4.5s, -1s] Wind Volley fires 5 Homing Arrows (110% DMG)!',
        blessingEffects: { attackSpeedPct: 30, speedPct: 15, projSpeedMult: 1.35, pierceEveryN: 3, twinArrowEveryN: 2, twinArrowDmg: 0.65, dragonSkillCdReduce: 3.0, classPassiveCd: 4.5, rangerHomingCount: 5, rangerHomingMult: 1.10 }
      },
      {
        id: 'assassin',
        name: 'Phantom Assassin',
        archetype: 'Shadow Crit',
        icon: '🗡️',
        themeBorder: 'border-purple-400',
        themeBg: 'from-purple-950/90 to-slate-900',
        accentText: 'text-purple-300',
        passiveLabel: 'Shadow Ambush',
        passiveIcon: '🗡️',
        wormStatsDesc: '+18% Crit Chance (1.85x Crit DMG), +12% Move Speed & -0.12s Hop-Dash CD.',
        dragonStatsDesc: '+25% Dragon Ultimate Burst DMG & -1.0s Dragon Ultimate Cooldown.',
        passiveDesc: 'Auto-casts every 5.0s: Chains 3 Phantom Slashes across up to 3 nearby enemies (or stacks all 3 hits onto Godzilla!), dealing 260% guaranteed Crit DMG per slash with 50% Armor Pierce + 2.2s speed burst.',
        baseDesc: '+18% Crit (1.85x), +12% Spd, +25% 🐉 Ult DMG & [5.0s] Shadow Ambush chains 3× 260% Crit Slashes (50% Armor Pierce).',
        baseEffects: { critChance: 0.18, critMult: 1.85, speedPct: 12, hopCdReduce: 0.12, dragonUltDmgPct: 0.25, dragonSkillCdReduce: 1.0, classPassiveCd: 5.0, assassinAmbushMult: 2.60, assassinAmbushHits: 3, assassinAmbushPierce: 0.50 },
        blessingName: 'Shadow Sovereign',
        conditionType: 'crit',
        conditionTarget: 95,
        conditionLabel: 'Land 95 Critical Hits',
        blessingStatsDesc: '+35% Crit (2.25x DMG), +25% Move Speed, -0.20s Hop CD, Post-Hop Guaranteed Crit, +45% Dragon Ult DMG & -2.5s Dragon Ult CD.',
        blessingPassiveDesc: 'Shadow Ambush CD reduced by -1.0s (4.0s), chains 4 Slashes for 380% guaranteed Crit DMG with 100% Armor Pierce, and shaves -1.5s off Dragon Ult CDs on kill!',
        blessingDesc: '+35% Crit (2.25x), Post-Hop Crit, +45% 🐉 Ult DMG & [4.0s, -1s] Shadow Ambush chains 4× 380% Crit Slashes (100% Pierce)!',
        blessingEffects: { critChance: 0.35, critMult: 2.25, speedPct: 25, hopCdReduce: 0.20, hopShockwaveDmg: 1.50, postHopCrit: 2.25, dragonUltDmgPct: 0.45, dragonSkillCdReduce: 2.5, classPassiveCd: 4.0, assassinAmbushMult: 3.80, assassinAmbushHits: 4, assassinAmbushPierce: 1.00 }
      },
      {
        id: 'thief',
        name: 'Shadow Thief',
        archetype: 'Gilded Plunderer',
        icon: '💰',
        themeBorder: 'border-amber-400',
        themeBg: 'from-amber-950/90 to-slate-900',
        accentText: 'text-amber-300',
        passiveLabel: 'Golden Snatch',
        passiveIcon: '💰',
        wormStatsDesc: '+35% Coins, +4 Magnet, 30% Pickpocket (+2 🪙/hit) & GILDED HOARD: scales DMG, Atk Spd & Move Spd from held OR lifetime Coins earned!',
        dragonStatsDesc: '+50% Big Coin Heal, +15% Dragon Fire & Gilded Hoard keeps 45% of lifetime gold power even after spending on Gacha!',
        passiveDesc: 'Auto-casts every 6.5s: Vacuums coins within 24m, steals +8 🪙, and hurls Golden Coin Blades at up to 3 foes (or Godzilla) for 160% DMG (+1% bonus per 25 🪙 held)!',
        baseDesc: '+35% Coins, Gilded Hoard (Gold→DMG/Spd/AtkSpd), 30% Pickpocket (+2 🪙) & [6.5s] Golden Snatch (+8 🪙 + Coin Blades).',
        baseEffects: { coinPct: 35, magnetBonus: 4, bigCoinHealMult: 0.50, dragonFirePct: 15, pickpocketChance: 0.30, pickpocketCoins: 2, goldScaleTier: 1, classPassiveCd: 6.5, thiefSnatchCoins: 8, thiefBladeMult: 1.60 },
        blessingName: 'King of Thieves',
        conditionType: 'coins_earned',
        conditionTarget: 650,
        conditionLabel: 'Earn 650 total Coins',
        blessingStatsDesc: '+65% Coins, +8 Magnet, +100% Big Coin Heal, -2.0s Dragon Ult CD, 45% Pickpocket (+4 🪙), +35% Double Mats & Super Gilded Hoard (+0.035% DMG, +0.025% Atk Spd, +0.015% Spd per 1 🪙)!',
        blessingPassiveDesc: 'Golden Snatch CD reduced by -1.0s (5.5s), steals +16 🪙, and hurls 3 Royal Coin Blades for 240% DMG (+1% per 25 🪙 held)!',
        blessingDesc: '+65% Coins, Super Gilded Hoard, -2.0s 🐉 Ult CD, 45% Pickpocket (+4 🪙) & [5.5s, -1s] Golden Snatch (+16 🪙 + 240% Blades)!',
        blessingEffects: { coinPct: 65, magnetBonus: 8, bigCoinHealMult: 1.00, dragonFirePct: 25, dragonSkillCdReduce: 2.0, pickpocketChance: 0.45, pickpocketCoins: 4, doubleMatChance: 0.35, goldScaleTier: 2, classPassiveCd: 5.5, thiefSnatchCoins: 16, thiefBladeMult: 2.40 }
      },
      {
        id: 'mage',
        name: 'Arcane Mage',
        archetype: 'AoE Spellcaster',
        icon: '🔮',
        themeBorder: 'border-indigo-400',
        themeBg: 'from-indigo-950/90 to-slate-900',
        accentText: 'text-indigo-300',
        passiveLabel: 'Arcane Meteor',
        passiveIcon: '🔮',
        wormStatsDesc: '+20% All DMG, +15% EXP Gain & every 5th attack explodes in an Arcane Nova.',
        dragonStatsDesc: '-2.0s Dragon Ultimate Cooldown & +20% wider Dragon Ultimate AoE Size.',
        passiveDesc: 'Auto-casts every 7.0s: Drops an Arcane Meteor onto the nearest target, blasting all enemies within 9.5m for 210% AoE DMG and slowing them for 2.8s.',
        baseDesc: '+20% All DMG, +15% EXP, Nova /5th shot, -2.0s 🐉 Ult CD & [7.0s] Arcane Meteor (210% AoE + Slow).',
        baseEffects: { allDmgPct: 20, expPct: 15, arcaneNovaEveryN: 5, arcaneNovaDmg: 0.85, dragonSkillCdReduce: 2.0, dragonUltRangePct: 0.20, classPassiveCd: 6.5, mageMeteorMult: 2.40 },
        blessingName: 'Archmage Ascension',
        conditionType: 'level',
        conditionTarget: 12,
        conditionLabel: 'Reach Player Level 12',
        blessingStatsDesc: '+40% All DMG, +35% EXP, -4.0s Dragon Ult CD, +35% Dragon Ult Size & Arcane Nova every 3rd shot.',
        blessingPassiveDesc: 'Arcane Meteor CD reduced to 5.5s and crashes down as a Grand Meteor dealing 370% AoE DMG + 3.2s Slow!',
        blessingDesc: '+40% All DMG, +35% EXP, -4.0s 🐉 Ult CD, Nova /3rd & [5.5s] Grand Meteor (370% AoE + Slow)!',
        blessingEffects: { allDmgPct: 40, expPct: 35, arcaneNovaEveryN: 3, arcaneNovaDmg: 1.30, arcaneNovaSlow: 2.0, dragonSkillCdReduce: 4.0, dragonUltRangePct: 0.35, classPassiveCd: 5.5, mageMeteorMult: 3.70 }
      },
      {
        id: 'berserker',
        name: 'Crimson Berserker',
        archetype: 'Frenzy Brawler',
        icon: '🪓',
        themeBorder: 'border-rose-500',
        themeBg: 'from-rose-950/90 to-slate-900',
        accentText: 'text-rose-300',
        passiveLabel: 'Bloodrage Surge',
        passiveIcon: '🪓',
        wormStatsDesc: '+2 Worm DMG, +12% Attack Speed & +18% Rage DMG when below 30 Coins or 60% Dragon HP.',
        dragonStatsDesc: '+25% Dragon Fire DMG, +35 Dragon Max HP & +10 Dragon Collision Slam DMG.',
        passiveDesc: 'Auto-casts every 6.0s: Erupts a 14m Crimson Bloodwave dealing 260% DMG (+60% more at low HP/coins!), stuns foes 0.9s, grants 4.5s Blood Frenzy & heals +12 🐉 HP (or +4 🪙 leech in Worm form).',
        baseDesc: '+2 DMG, +12% Atk Spd, +25% 🐉 Fire, +35 🐉 HP & [6.0s] Bloodrage Surge (14m 260% Bloodwave + Stun + Frenzy + Heal).',
        baseEffects: { wormDmg: 2, attackSpeedPct: 12, dragonFirePct: 25, dragonHpBonus: 45, collisionDmgFlat: 10, lowCoinBerserkBonus: 0.18, classPassiveCd: 6.0, berserkSurgeMult: 2.60, berserkSurgeRadius: 14.0, berserkSurgeStun: 0.9, berserkSurgeHeal: 22, berserkSurgeCoins: 4 },
        blessingName: 'Bloodlust Juggernaut',
        conditionType: 'kills',
        conditionTarget: 50,
        conditionLabel: 'Defeat 50 Enemies',
        blessingStatsDesc: '+5 Worm DMG, +25% Atk Spd, +45% Dragon Fire, +85 Dragon Max HP, +18 Collision DMG & 3.5s Blood Frenzy on every kill.',
        blessingPassiveDesc: 'Bloodrage Surge CD drops to 5.0s, widens to 17m for 380% DMG (+80% low-HP/coin bonus!), stuns 1.3s, ignites Burn, and heals +36 🐉 HP (or +8 🪙)!',
        blessingDesc: '+5 DMG, +25% Atk Spd, +45% 🐉 Fire, Kill Frenzy & [5.0s] Bloodrage Surge (17m 380% Burn Wave + +36 🐉 HP)!',
        blessingEffects: { wormDmg: 5, attackSpeedPct: 25, dragonFirePct: 45, dragonHpBonus: 85, collisionDmgFlat: 18, lowCoinBerserkBonus: 0.30, frenzyOnKillSec: 3.5, classPassiveCd: 5.0, berserkSurgeMult: 3.80, berserkSurgeRadius: 17.0, berserkSurgeStun: 1.3, berserkSurgeHeal: 36, berserkSurgeCoins: 8, berserkSurgeBurn: true }
      },
      {
        id: 'gambler',
        name: 'Fortune Gambler',
        archetype: 'Gem High-Roller',
        icon: '🎰',
        themeBorder: 'border-fuchsia-400',
        themeBg: 'from-fuchsia-950/90 to-slate-900',
        accentText: 'text-fuchsia-300',
        passiveLabel: 'Loaded Dice',
        passiveIcon: '🎲',
        wormStatsDesc: '+12% Coins, +10% Crit (1.75x) & 30% chance on every Coin Gacha spin for +1 bonus Gem 💎.',
        dragonStatsDesc: '+15% Dragon Fire, -1.5s Dragon Ult CD & 30% chance on Ult cast to halve its cooldown immediately.',
        passiveDesc: 'Auto-casts every 6.5s: Rolls Loaded Dice — +6 🪙 (& +18 🐉 HP), +1 💎 (& 220% Diamond Laser in Dragon), 3.5s Overcharge (boosts Worm & Dragon!), or 310% Jackpot Bolt!',
        baseDesc: '+12% Coins, +15% 🐉 Fire, 30% +1 💎/Spin & [6.5s] Loaded Dice (Coins+Heal, Gem+Laser, Overcharge, or 310% Bolt)!',
        baseEffects: { coinPct: 12, critChance: 0.12, critMult: 1.80, dragonFirePct: 15, dragonSkillCdReduce: 1.5, gamblerUltResetChance: 0.30, gamblerExtraGemChance: 0.30, classPassiveCd: 6.5, gamblerDicePower: 1 },
        blessingName: 'Jackpot Sovereign',
        conditionType: 'coin_spins',
        conditionTarget: 65,
        conditionLabel: 'Spin Coin Gacha 65 times',
        blessingStatsDesc: '+25% Coins & XP, +30% Dragon Fire, +22% Crit (2.05x), -3.0s Ult CD, 50% Ult Half-Reset, 50% +1 💎/Spin & bonus Mat every 5 spins.',
        blessingPassiveDesc: 'Super Loaded Dice (5.5s): +12 🪙 (& +32 🐉 HP), +2 💎 (& 320% Diamond Laser), 5.0s Overcharge, or 440% Crit Jackpot Bolt!',
        blessingDesc: '+30% 🐉 Fire, 50% Ult Reset, 50% +1 💎/Spin & [5.5s] Super Loaded Dice!',
        blessingEffects: { coinPct: 25, expPct: 25, critChance: 0.22, critMult: 2.05, dragonFirePct: 30, dragonSkillCdReduce: 3.0, gamblerUltResetChance: 0.50, gamblerExtraGemChance: 0.50, gamblerMatEveryNSpins: 5, classPassiveCd: 5.5, gamblerDicePower: 2 }
      },
      {
        id: 'alchemist',
        name: 'Verdant Alchemist',
        archetype: 'Venom Master',
        icon: '🌿',
        themeBorder: 'border-lime-400',
        themeBg: 'from-lime-950/90 to-slate-900',
        accentText: 'text-lime-300',
        passiveLabel: 'Plague Flask',
        passiveIcon: '🧪',
        wormStatsDesc: '35% Debuff Resist, +25% Buff Dur. & Venom Poison (20% DMG/s, 1.4× vs Bosses & cuts Boss healing by 35%!).',
        dragonStatsDesc: '+16 Dragon HP Regen every 5s & +2.0s longer Dragon Fire Breath burning trail.',
        passiveDesc: 'Auto-casts every 6.0s: Hurls a Plague Flask exploding in an 8.5m toxic pool for 200% AoE DMG + 3.5s Slow + 6s Anti-Heal Boss Venom!',
        baseDesc: '35% Resist, Anti-Heal Venom (-35% Boss Heal), +16 🐉 Regen/5s & [6.0s] Plague Flask (200% AoE)!',
        baseEffects: { debuffResist: 0.35, buffDurationMult: 0.25, dragonRegenPer5s: 16, dragonBreathTrailBonus: 2.0, attackPoisonDpsPct: 0.20, classPassiveCd: 6.0, alchemistFlaskMult: 2.00 },
        blessingName: 'Grand Apothecary',
        conditionType: 'materials_collected',
        conditionTarget: 65,
        conditionLabel: 'Gather 65 Crafting Materials & Orbs',
        blessingStatsDesc: '75% Resist, +45% Buff Dur., +28 Dragon HP Regen/5s, +3.5s Fire Trail, -2.0s Ult CD, 40% Anti-Heal Venom & +30% DMG vs Poisoned!',
        blessingPassiveDesc: 'Grand Plague Flask (5.0s) explodes for 310% Venom AoE DMG + Heavy Anti-Heal Boss Poison & Slow!',
        blessingDesc: '75% Resist, +28 🐉 Regen/5s, +30% vs Poisoned & [5.0s] Grand Plague Flask (310% Venom AoE)!',
        blessingEffects: { debuffResist: 0.75, buffDurationMult: 0.45, dragonRegenPer5s: 28, dragonBreathTrailBonus: 3.5, dragonSkillCdReduce: 2.0, attackPoisonDpsPct: 0.40, vsPoisonedBonus: 0.30, classPassiveCd: 5.0, alchemistFlaskMult: 3.10 }
      }
    ];

    // 16 Blessings of the Sovereign Pantheon (3 randomly offered before each run!)
    const PANTHEON_CATALOG = [
      {
        id: 'god_zeus',
        god: 'Zeus',
        title: 'King of Olympus',
        name: 'Blessing of Zeus',
        icon: '⚡',
        gradient: 'from-sky-900 via-blue-950 to-slate-950',
        border: 'border-yellow-300',
        desc: '+18% All DMG, +12% Speed, 15% Attack Stun (0.8s) & -1.5s Dragon Active Skill Cooldown.',
        effects: { allDmgPct: 18, speedPct: 12, enemyStunChance: 0.15, dragonSkillCdReduce: 1.5 }
      },
      {
        id: 'god_hades',
        god: 'Hades',
        title: 'Lord of the Underworld',
        name: 'Blessing of Hades',
        icon: '💀',
        gradient: 'from-slate-900 via-purple-950 to-rose-950',
        border: 'border-rose-400',
        desc: '+25% DMG vs Strong, Special & Boss foes, executes enemies under 12% HP & +1 🪙 per kill.',
        effects: { strongAndBossBonusDmg: 0.25, executePct: 0.12, hadesKillCoins: 1 }
      },
      {
        id: 'god_athena',
        god: 'Athena',
        title: 'Goddess of Wisdom',
        name: 'Blessing of Athena',
        icon: '🦉',
        gradient: 'from-indigo-900 via-slate-900 to-sky-950',
        border: 'border-sky-300',
        desc: '+30% EXP Gain, 10% DMG Reduction & 35% Armor Pierce against armored enemies.',
        effects: { expPct: 30, dmgReduction: 0.10, armorPierce: 0.35 }
      },
      {
        id: 'god_poseidon',
        god: 'Poseidon',
        title: 'Ruler of the Seas',
        name: 'Blessing of Poseidon',
        icon: '⚓',
        gradient: 'from-cyan-900 via-blue-950 to-slate-950',
        border: 'border-cyan-300',
        desc: '+18% Attack Speed, +50 Dragon Max HP & attacks slow enemies for 1.8s.',
        effects: { attackSpeedPct: 18, dragonHpBonus: 50, attackSlowSec: 1.8 }
      },
      {
        id: 'god_ares',
        god: 'Ares',
        title: 'God of War',
        name: 'Blessing of Ares',
        icon: '🔥',
        gradient: 'from-red-950 via-rose-900 to-slate-950',
        border: 'border-red-400',
        desc: '+3 Worm DMG, +22% Dragon Fire DMG & 20% chance for attacks to Double-Hit (+50% DMG).',
        effects: { wormDmg: 3, dragonFirePct: 22, doubleHitChance: 0.20, doubleHitMult: 0.50 }
      },
      {
        id: 'god_hermes',
        god: 'Hermes',
        title: 'Swift Messenger',
        name: 'Blessing of Hermes',
        icon: '🕊️',
        gradient: 'from-teal-900 via-emerald-950 to-slate-950',
        border: 'border-emerald-300',
        desc: '+22% Movement Speed, -0.18s Hop-Dash Cooldown & +4 Coin Magnet Radius.',
        effects: { speedPct: 22, hopCdReduce: 0.18, magnetBonus: 4 }
      },
      {
        id: 'god_apollo',
        god: 'Apollo',
        title: 'God of the Sun',
        name: 'Blessing of Apollo',
        icon: '☀️',
        gradient: 'from-amber-900 via-orange-950 to-slate-950',
        border: 'border-amber-300',
        desc: '+15% Crit (1.85x), +15% EXP, +4 Dragon HP Regen/5s & -1.5s Dragon Active Skill Cooldown.',
        effects: { critChance: 0.15, critMult: 1.85, expPct: 15, dragonRegenPer5s: 4, dragonSkillCdReduce: 1.5 }
      },
      {
        id: 'god_artemis',
        god: 'Artemis',
        title: 'Goddess of the Hunt',
        name: 'Blessing of Artemis',
        icon: '🌙',
        gradient: 'from-slate-900 via-indigo-950 to-emerald-950',
        border: 'border-teal-300',
        desc: '+20% Crit Chance (1.75x), +12% Atk Spd & every 4th shot fires Twin Hunter Arrows (65% DMG).',
        effects: { critChance: 0.20, critMult: 1.75, attackSpeedPct: 12, twinArrowEveryN: 4, twinArrowDmg: 0.65 }
      },
      {
        id: 'god_hephaestus',
        god: 'Hephaestus',
        title: 'God of the Forge',
        name: 'Blessing of Hephaestus',
        icon: '🔨',
        gradient: 'from-orange-950 via-amber-950 to-slate-950',
        border: 'border-orange-400',
        desc: '40% chance for Double Material & Orb Drops, +35% DMG vs Armored foes & +2 Worm DMG.',
        effects: { doubleMatChance: 0.40, vsArmorMult: 0.35, wormDmg: 2 }
      },
      {
        id: 'god_demeter',
        god: 'Demeter',
        title: 'Goddess of Harvest',
        name: 'Blessing of Demeter',
        icon: '🌾',
        gradient: 'from-lime-950 via-emerald-950 to-slate-950',
        border: 'border-lime-300',
        desc: '+25% Coin Gain, +40% Big Coin Dragon Heal & +35% Power-Up Buff Duration.',
        effects: { coinPct: 25, bigCoinHealMult: 0.40, buffDurationMult: 0.35 }
      },
      {
        id: 'god_dionysus',
        god: 'Dionysus',
        title: 'God of Revelry',
        name: 'Blessing of Dionysus',
        icon: '🍷',
        gradient: 'from-fuchsia-950 via-purple-950 to-slate-950',
        border: 'border-fuchsia-300',
        desc: '+20% Coin Gain, +20% EXP Gain & 25% chance on enemy kill for +1 bonus Blue Gem 💎.',
        effects: { coinPct: 20, expPct: 20, killBonusGemChance: 0.25 }
      },
      {
        id: 'god_hera',
        god: 'Hera',
        title: 'Queen of Olympus',
        name: 'Blessing of Hera',
        icon: '🦚',
        gradient: 'from-violet-950 via-indigo-950 to-slate-950',
        border: 'border-violet-300',
        desc: '15% DMG Reduction, 40% Debuff Resistance & +0.35s Shield Invulnerability after hits.',
        effects: { dmgReduction: 0.15, debuffResist: 0.40, invulnBonus: 0.35 }
      },
      {
        id: 'god_chronos',
        god: 'Chronos',
        title: 'Titan of Time',
        name: 'Blessing of Chronos',
        icon: '⏳',
        gradient: 'from-slate-900 via-cyan-950 to-indigo-950',
        border: 'border-sky-300',
        desc: '+15% Atk Spd, -0.20s Hop CD, +30% Buff Dur., 0.4s Hop Invuln & -2.5s Dragon Active Skill Cooldown!',
        effects: { attackSpeedPct: 15, hopCdReduce: 0.20, buffDurationMult: 0.30, hopInvuln: 0.40, dragonSkillCdReduce: 2.5 }
      },
      {
        id: 'god_thor',
        god: 'Thor',
        title: 'God of Thunder',
        name: 'Blessing of Thor',
        icon: '🌩️',
        gradient: 'from-blue-950 via-indigo-900 to-slate-950',
        border: 'border-blue-300',
        desc: '+20% All DMG, -50% Stun, Hop-Dash Thunder Wave (140%) & Dragon collisions unleash a 55% AoE Thunder Shockwave (+20% Collision DMG)!',
        effects: { allDmgPct: 20, hopShockwaveDmg: 1.40, stunResist: 0.50, collisionDmgBonusPct: 0.20, collisionShockwavePct: 0.55, collisionShockwaveRadius: 8.5 }
      },
      {
        id: 'god_loki',
        god: 'Loki',
        title: 'God of Mischief',
        name: 'Blessing of Loki',
        icon: '🦊',
        gradient: 'from-emerald-950 via-slate-900 to-amber-950',
        border: 'border-emerald-400',
        desc: '+18% Movement Speed, +15% Crit, +15% Coins & 20% chance on attack for 2 Shadow Bolts.',
        effects: { speedPct: 18, critChance: 0.15, critMult: 1.75, coinPct: 15, shadowVolleyChance: 0.20 }
      },
      {
        id: 'god_odin',
        god: 'Odin',
        title: 'Allfather of Wisdom',
        name: 'Blessing of Odin',
        icon: '👁️',
        gradient: 'from-amber-950 via-slate-900 to-indigo-950',
        border: 'border-yellow-400',
        desc: '+25% EXP, +15% All DMG, 30% Double Mats, +15% Boss DMG & -2.0s Dragon Active Skill Cooldown!',
        effects: { expPct: 25, allDmgPct: 15, doubleMatChance: 0.30, bossBonusDmg: 0.15, dragonSkillCdReduce: 2.0 }
      }
    ];

    const runBuildState = {
      classId: null,
      pantheonId: null,
      blessingUnlocked: false,
      progress: 0,
      gamblerSpinCounter: 0,
      pendingClassId: null,
      offeredPantheonIds: [],
      codexTab: 'classes'
    };

    function getActiveClass() {
      return CLASS_CATALOG.find((c) => c.id === runBuildState.classId) || null;
    }

    function getActivePantheon() {
      return PANTHEON_CATALOG.find((g) => g.id === runBuildState.pantheonId) || null;
    }

    function updateBuildHUD() {
      const cls = getActiveClass();
      const god = getActivePantheon();
      const clsLbl = document.getElementById('hud-class-label');
      const progTxt = document.getElementById('hud-class-prog-text');
      const progBar = document.getElementById('hud-class-prog-bar');
      const godLbl = document.getElementById('hud-pantheon-label');

      if (cls && clsLbl && progTxt && progBar) {
        clsLbl.textContent = `${cls.icon} ${cls.name}`;
        if (runBuildState.blessingUnlocked) {
          progTxt.textContent = '✨ ASCENDED';
          progTxt.className = 'px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black tabular-nums shrink-0';
          progBar.style.width = '100%';
          progBar.className = 'h-full bg-gradient-to-r from-yellow-300 via-amber-400 to-emerald-400 transition-all duration-300';
        } else {
          const cur = Math.min(cls.conditionTarget, Math.floor(runBuildState.progress));
          const pct = Math.min(100, (cur / cls.conditionTarget) * 100);
          progTxt.textContent = `${cur}/${cls.conditionTarget}`;
          progTxt.className = 'px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-700 tabular-nums shrink-0';
          progBar.style.width = `${pct}%`;
          progBar.className = 'h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-200';
        }
      }
      if (god && godLbl) {
        godLbl.textContent = `${god.icon} ${god.name}`;
      }
    }

    function triggerClassBlessingUnlock(cls) {
      if (!cls || runBuildState.blessingUnlocked) return;
      runBuildState.blessingUnlocked = true;
      runBuildState.progress = cls.conditionTarget;
      syncDragonMaxHpFromGear();
      sound.playAscension();

      if (scene) {
        createShockwaveRing(player.x, player.y + 0.4, player.z, 0xfacc15, 9.0);
        createParticleBurst(player.x, player.y + 1.8, player.z, 0xfde047, 26, 1.5);
        createParticleBurst(player.x, player.y + 1.8, player.z, 0x38bdf8, 16, 1.3);
      }

      const banner = document.getElementById('ascension-banner');
      const card = document.getElementById('ascension-banner-card');
      if (banner && card) {
        document.getElementById('ascension-banner-icon').textContent = `${cls.icon}✨`;
        document.getElementById('ascension-banner-title').textContent = `${cls.blessingName.toUpperCase()} UNLOCKED!`;
        document.getElementById('ascension-banner-desc').textContent = cls.blessingDesc;
        banner.classList.remove('hidden');
        card.classList.remove('animate-ascension-banner');
        void card.offsetWidth;
        card.classList.add('animate-ascension-banner');
        clearTimeout(banner._hideT);
        banner._hideT = setTimeout(() => banner.classList.add('hidden'), 3250);
      }

      showToast(`✨ CLASS BLESSING AWAKENED: ${cls.icon} ${cls.blessingName}!`, 'success');
      updateBuildHUD();
      updateHUD();
    }

    function recordClassProgress(type, amount = 1) {
      const cls = getActiveClass();
      if (!cls || runBuildState.blessingUnlocked || !gameState.started || gameState.gameOver || gameState.victory) return;
      if (cls.conditionType !== type) return;
      if (type === 'level') {
        runBuildState.progress = Math.max(runBuildState.progress, amount);
      } else {
        runBuildState.progress += amount;
      }
      if (runBuildState.progress >= cls.conditionTarget) {
        triggerClassBlessingUnlock(cls);
      } else {
        updateBuildHUD();
      }
    }

    function applyEffectBundleToRes(res, eff) {
      if (!eff) return;
      if (eff.wormDmg) res.wormDmg += eff.wormDmg;
      if (eff.dragonFirePct) res.dragonFireMult += eff.dragonFirePct / 100;
      if (eff.expPct) res.expMult += eff.expPct / 100;
      if (eff.magnetBonus) res.magnetBonus += eff.magnetBonus;
      if (eff.dragonHpBonus) res.dragonHpBonus += eff.dragonHpBonus;
      if (eff.invulnBonus) res.invulnBonus += eff.invulnBonus;
      if (eff.speedPct) res.speedMult += eff.speedPct / 100;
      if (eff.hopCdReduce) res.hopCdReduce += eff.hopCdReduce;
      if (eff.attackSpeedPct) res.attackSpeedMult += eff.attackSpeedPct / 100;
      if (eff.coinPct) res.coinMult += eff.coinPct / 100;
      if (eff.allDmgPct) res.allDmgMult += eff.allDmgPct / 100;
      if (eff.dmgReduction) res.dmgReduction = Math.min(0.60, res.dmgReduction + eff.dmgReduction);
      if (eff.debuffResist) res.debuffResist = Math.min(0.85, res.debuffResist + eff.debuffResist);
      if (eff.stunResist) res.stunResist = Math.max(res.stunResist, eff.stunResist);
      if (eff.attackPoisonDpsPct) res.attackPoisonDpsPct += eff.attackPoisonDpsPct;
      if (eff.vsPoisonedBonus) res.vsPoisonedBonus += eff.vsPoisonedBonus;
      if (eff.vsArmorMult) res.vsArmorMult += eff.vsArmorMult;
      if (eff.armorPierce) res.armorPierce = Math.min(1.0, res.armorPierce + eff.armorPierce);
      if (eff.enemyStunChance) res.enemyStunChance = Math.min(0.6, res.enemyStunChance + eff.enemyStunChance);
      if (eff.attackSlowSec) res.attackSlowSec = Math.max(res.attackSlowSec, eff.attackSlowSec);
      if (eff.doubleHitChance) {
        res.doubleHitChance = Math.min(0.85, res.doubleHitChance + eff.doubleHitChance);
        res.doubleHitMult = Math.max(res.doubleHitMult, eff.doubleHitMult || 0.50);
      }
      if (eff.critChance) {
        res.critChance = Math.min(0.85, res.critChance + eff.critChance);
        res.critMult = Math.max(res.critMult, eff.critMult || 1.75);
      }
      if (eff.shadowVolleyChance) res.shadowVolleyChance = Math.min(0.75, res.shadowVolleyChance + eff.shadowVolleyChance);
      if (eff.hopShockwaveDmg) res.hopShockwaveDmg = Math.max(res.hopShockwaveDmg, eff.hopShockwaveDmg);
      if (eff.hopInvuln) res.hopInvuln = Math.max(res.hopInvuln, eff.hopInvuln);
      if (eff.postHopCrit) res.postHopCrit = Math.max(res.postHopCrit, eff.postHopCrit);
      if (eff.dragonRegenPer5s) res.dragonRegenPer5s += eff.dragonRegenPer5s;
      if (eff.bigCoinHealMult) res.bigCoinHealMult += eff.bigCoinHealMult;
      if (eff.doubleMatChance) res.doubleMatChance = Math.min(1.0, res.doubleMatChance + eff.doubleMatChance);
      if (eff.executePct) res.executePct = Math.max(res.executePct, eff.executePct);
      if (eff.buffDurationMult) res.buffDurationMult += eff.buffDurationMult;
      if (eff.bossBonusDmg) res.bossBonusDmg += eff.bossBonusDmg;
      if (eff.strongAndBossBonusDmg) res.strongAndBossBonusDmg += eff.strongAndBossBonusDmg;
      if (eff.aegisBlockCd) res.aegisBlockCd = res.aegisBlockCd > 0 ? Math.min(res.aegisBlockCd, eff.aegisBlockCd) : eff.aegisBlockCd;
      if (eff.aegisBlockPct) res.aegisBlockPct = Math.max(res.aegisBlockPct, eff.aegisBlockPct);
      if (eff.collisionDmgFlat) res.collisionDmgFlat += eff.collisionDmgFlat;
      if (eff.collisionDmgBonusPct) res.collisionDmgBonusPct += eff.collisionDmgBonusPct;
      if (eff.collisionShockwavePct) res.collisionShockwavePct = Math.max(res.collisionShockwavePct, eff.collisionShockwavePct);
      if (eff.collisionShockwaveRadius) res.collisionShockwaveRadius = Math.max(res.collisionShockwaveRadius, eff.collisionShockwaveRadius);
      if (eff.projSpeedMult) res.projSpeedMult = Math.max(res.projSpeedMult, eff.projSpeedMult);
      if (eff.pierceEveryN) res.pierceEveryN = res.pierceEveryN > 0 ? Math.min(res.pierceEveryN, eff.pierceEveryN) : eff.pierceEveryN;
      if (eff.twinArrowEveryN) {
        res.twinArrowEveryN = res.twinArrowEveryN > 0 ? Math.min(res.twinArrowEveryN, eff.twinArrowEveryN) : eff.twinArrowEveryN;
        res.twinArrowDmg = Math.max(res.twinArrowDmg, eff.twinArrowDmg || 0.65);
      }
      if (eff.pickpocketChance) {
        res.pickpocketChance = Math.min(0.85, res.pickpocketChance + eff.pickpocketChance);
        res.pickpocketCoins = Math.max(res.pickpocketCoins, eff.pickpocketCoins || 1);
      }
      if (eff.arcaneNovaEveryN) {
        res.arcaneNovaEveryN = res.arcaneNovaEveryN > 0 ? Math.min(res.arcaneNovaEveryN, eff.arcaneNovaEveryN) : eff.arcaneNovaEveryN;
        res.arcaneNovaDmg = Math.max(res.arcaneNovaDmg, eff.arcaneNovaDmg || 0.75);
        if (eff.arcaneNovaSlow) res.arcaneNovaSlow = Math.max(res.arcaneNovaSlow, eff.arcaneNovaSlow);
      }
      if (eff.lowCoinBerserkBonus) res.lowCoinBerserkBonus += eff.lowCoinBerserkBonus;
      if (eff.frenzyOnKillSec) res.frenzyOnKillSec = Math.max(res.frenzyOnKillSec, eff.frenzyOnKillSec);
      if (eff.gamblerExtraGemChance) res.gamblerExtraGemChance = Math.min(1.0, res.gamblerExtraGemChance + eff.gamblerExtraGemChance);
      if (eff.gamblerMatEveryNSpins) res.gamblerMatEveryNSpins = eff.gamblerMatEveryNSpins;
      if (eff.hadesKillCoins) res.hadesKillCoins += eff.hadesKillCoins;
      if (eff.killBonusGemChance) res.killBonusGemChance = Math.min(1.0, res.killBonusGemChance + eff.killBonusGemChance);
      if (eff.dragonSkillCdReduce) res.dragonSkillCdReduce += eff.dragonSkillCdReduce;
      if (eff.dragonSkillCdPct) res.dragonSkillCdPct = Math.min(0.45, res.dragonSkillCdPct + eff.dragonSkillCdPct);
      if (eff.dragonUltDmgPct) res.dragonUltDmgPct += eff.dragonUltDmgPct;
      if (eff.dragonUltRangePct) res.dragonUltRangePct += eff.dragonUltRangePct;
      if (eff.dragonBreathTrailBonus) res.dragonBreathTrailBonus += eff.dragonBreathTrailBonus;
      if (eff.gamblerUltResetChance) res.gamblerUltResetChance = Math.min(0.80, res.gamblerUltResetChance + eff.gamblerUltResetChance);
      if (eff.classPassiveCd) res.classPassiveCd = res.classPassiveCd > 0 ? Math.min(res.classPassiveCd, eff.classPassiveCd) : eff.classPassiveCd;
      if (eff.rangerHomingCount) { res.rangerHomingCount = Math.max(res.rangerHomingCount, eff.rangerHomingCount); res.rangerHomingMult = Math.max(res.rangerHomingMult, eff.rangerHomingMult || 0.85); }
      if (eff.assassinAmbushMult) res.assassinAmbushMult = Math.max(res.assassinAmbushMult, eff.assassinAmbushMult);
      if (eff.assassinAmbushHits) res.assassinAmbushHits = Math.max(res.assassinAmbushHits, eff.assassinAmbushHits);
      if (eff.assassinAmbushPierce) res.assassinAmbushPierce = Math.max(res.assassinAmbushPierce, eff.assassinAmbushPierce);
      if (eff.thiefSnatchCoins) res.thiefSnatchCoins = Math.max(res.thiefSnatchCoins, eff.thiefSnatchCoins);
      if (eff.thiefBladeMult) res.thiefBladeMult = Math.max(res.thiefBladeMult, eff.thiefBladeMult);
      if (eff.goldScaleTier) res.goldScaleTier = Math.max(res.goldScaleTier, eff.goldScaleTier);
      if (eff.mageMeteorMult) res.mageMeteorMult = Math.max(res.mageMeteorMult, eff.mageMeteorMult);
      if (eff.berserkSurgeMult) res.berserkSurgeMult = Math.max(res.berserkSurgeMult, eff.berserkSurgeMult);
      if (eff.berserkSurgeRadius) res.berserkSurgeRadius = Math.max(res.berserkSurgeRadius, eff.berserkSurgeRadius);
      if (eff.berserkSurgeStun) res.berserkSurgeStun = Math.max(res.berserkSurgeStun, eff.berserkSurgeStun);
      if (eff.berserkSurgeHeal) res.berserkSurgeHeal = Math.max(res.berserkSurgeHeal, eff.berserkSurgeHeal);
      if (eff.berserkSurgeCoins) res.berserkSurgeCoins = Math.max(res.berserkSurgeCoins, eff.berserkSurgeCoins);
      if (eff.berserkSurgeBurn) res.berserkSurgeBurn = true;
      if (eff.gamblerDicePower) res.gamblerDicePower = Math.max(res.gamblerDicePower, eff.gamblerDicePower);
      if (eff.alchemistFlaskMult) res.alchemistFlaskMult = Math.max(res.alchemistFlaskMult, eff.alchemistFlaskMult);
    }

    function openClassSelectionModal() {
      gameState.modalOpen = true;
      input.attackHeld = false;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && typeof window.CoopMultiplayer.reportPreRunStage === 'function') {
        window.CoopMultiplayer.reportPreRunStage('class');
      }
      runBuildState.pendingClassId = runBuildState.classId || CLASS_CATALOG[0].id;

      document.getElementById('start-modal').classList.add('hidden');
      document.getElementById('victory-modal').classList.add('hidden');
      document.getElementById('gameover-modal').classList.add('hidden');
      document.getElementById('pantheon-select-modal').classList.add('hidden');

      const modal = document.getElementById('class-select-modal');
      const cardWrap = document.getElementById('class-select-card');
      const grid = document.getElementById('class-select-grid');
      if (!modal || !grid) return;

      cardWrap.classList.remove('animate-pantheon-modal');
      void cardWrap.offsetWidth;
      cardWrap.classList.add('animate-pantheon-modal');

      const buildClassTags = (eff) => {
        const tags = [];
        if (eff.dmgReduction) tags.push(`🛡️ -${Math.round(eff.dmgReduction * 100)}% DMG`);
        if (eff.aegisBlockCd) tags.push(`🏰 ${eff.aegisBlockCd}s Aegis`);
        if (eff.dragonHpBonus) tags.push(`🐉 +${eff.dragonHpBonus} HP`);
        if (eff.collisionDmgFlat) tags.push(`💥 +${eff.collisionDmgFlat} Slam`);
        if (eff.attackSpeedPct) tags.push(`⚡ +${eff.attackSpeedPct}% Atk Spd`);
        if (eff.pierceEveryN) tags.push(`🎯 Pierce /${eff.pierceEveryN}`);
        if (eff.critChance) tags.push(`💥 +${Math.round(eff.critChance * 100)}% Crit`);
        if (eff.speedPct) tags.push(`💨 +${eff.speedPct}% Speed`);
        if (eff.coinPct) tags.push(`🪙 +${eff.coinPct}% Coins`);
        if (eff.pickpocketChance) tags.push(`💰 Steal +${eff.pickpocketCoins}🪙`);
        if (eff.allDmgPct) tags.push(`✨ +${eff.allDmgPct}% All DMG`);
        if (eff.arcaneNovaEveryN) tags.push(`🌀 Nova /${eff.arcaneNovaEveryN}`);
        if (eff.wormDmg) tags.push(`⚔️ +${eff.wormDmg} DMG`);
        if (eff.dragonFirePct) tags.push(`🔥 +${eff.dragonFirePct}% Fire`);
        if (eff.gamblerExtraGemChance) tags.push(`💎 ${Math.round(eff.gamblerExtraGemChance * 100)}% +1 Gem`);
        if (eff.debuffResist) tags.push(`🧪 -${Math.round(eff.debuffResist * 100)}% Debuff`);
        if (eff.attackPoisonDpsPct) tags.push(`☠️ ${Math.round(eff.attackPoisonDpsPct * 100)}% Poison`);
        if (eff.dragonSkillCdReduce) tags.push(`⏱️ -${eff.dragonSkillCdReduce}s 🐉 CD`);
        if (eff.classPassiveCd) tags.push(`⚡ ${eff.classPassiveCd}s Skill`);
        return tags.slice(0, 4).map((t) =>
          `<span class="px-2 py-0.5 rounded-lg bg-white/12 border border-white/20 text-[11px] font-extrabold text-white">${t}</span>`
        ).join('');
      };

      grid.innerHTML = '';
      CLASS_CATALOG.forEach((cls, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.dataset.classId = cls.id;
        card.style.animationDelay = `${idx * 45}ms`;
        card.className = `animate-class-card text-left rounded-3xl border-2 ${cls.themeBorder} bg-gradient-to-br ${cls.themeBg} p-4 flex flex-col justify-between gap-3 transition duration-200 hover:-translate-y-1 hover:brightness-105 focus:outline-none shadow-xl`;
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between gap-3 mb-2.5">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-14 h-14 rounded-2xl bg-white/10 border-2 ${cls.themeBorder} flex items-center justify-center text-4xl shadow-inner shrink-0">
                  ${cls.icon}
                </div>
                <div class="min-w-0">
                  <div class="font-display font-bold text-lg sm:text-xl text-white leading-tight truncate">${cls.name}</div>
                  <span class="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-black/35 border border-white/15 text-[11px] font-black uppercase tracking-wide ${cls.accentText}">${cls.archetype}</span>
                </div>
              </div>
              <span class="class-picked-badge hidden px-2.5 py-1 rounded-full bg-yellow-300 text-slate-950 font-display font-bold text-xs shadow shrink-0">★ SELECTED</span>
            </div>

            <div class="flex flex-wrap gap-1.5 mb-2.5">${buildClassTags(cls.baseEffects)}</div>

            <div class="space-y-2">
              <div class="rounded-2xl bg-black/35 border border-emerald-400/35 px-3 py-2 text-xs font-bold text-slate-100 leading-snug space-y-1">
                <div><span class="text-emerald-300 font-black uppercase text-[11px]">📊 Stats &amp; Trait:</span> ${cls.wormStatsDesc}</div>
                <div><span class="text-orange-300 font-black uppercase text-[11px]">🐉 Dragon Boost:</span> ${cls.dragonStatsDesc}</div>
              </div>

              <div class="rounded-2xl bg-indigo-950/65 border border-sky-400/45 px-3 py-2 text-xs font-bold text-sky-50 leading-snug">
                <div class="text-[11px] font-black uppercase tracking-wide text-sky-300 mb-0.5">${cls.passiveIcon} Unique Skill — ${cls.passiveLabel}</div>
                ${cls.passiveDesc}
              </div>
            </div>
          </div>

          <div class="rounded-2xl bg-gradient-to-r from-amber-500/20 to-orange-500/15 border border-amber-300/50 px-3 py-2.5 text-xs font-bold text-amber-50 leading-snug space-y-1">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="text-xs font-black uppercase tracking-wide text-amber-300">✨ ${cls.blessingName}</span>
              <span class="px-2 py-0.5 rounded-full bg-sky-400/25 border border-sky-300/50 text-[11px] font-black text-sky-200">🎯 ${cls.conditionLabel}</span>
            </div>
            <div>${cls.blessingStatsDesc}</div>
            <div class="text-yellow-200"><span class="font-black uppercase text-[11px]">⬆️ Skill Upgrade (-1s CD):</span> ${cls.blessingPassiveDesc}</div>
          </div>
        `;
        card.addEventListener('click', () => selectPendingClass(cls.id));
        card.addEventListener('dblclick', () => {
          selectPendingClass(cls.id);
          openPantheonSelectionModal();
        });
        grid.appendChild(card);
      });

      selectPendingClass(runBuildState.pendingClassId, true);
      modal.classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function selectPendingClass(classId, silent = false) {
      runBuildState.pendingClassId = classId;
      const cls = CLASS_CATALOG.find((c) => c.id === classId);
      if (!cls) return;
      if (!silent) sound.playSlotTick();

      document.querySelectorAll('#class-select-grid [data-class-id]').forEach((el) => {
        const picked = el.dataset.classId === classId;
        el.classList.toggle('class-card-selected', picked);
        const badge = el.querySelector('.class-picked-badge');
        if (badge) badge.classList.toggle('hidden', !picked);
      });

      const sum = document.getElementById('class-selected-summary');
      const btn = document.getElementById('btn-confirm-class');
      if (sum) {
        sum.innerHTML = `<span class="text-base text-amber-300 font-display font-bold">${cls.icon} ${cls.name}</span> <span class="text-emerald-200 font-extrabold">— ${cls.baseDesc}</span>`;
      }
      if (btn) btn.disabled = false;
    }

    function openPantheonSelectionModal() {
      if (!runBuildState.pendingClassId) return;
      const cls = CLASS_CATALOG.find((c) => c.id === runBuildState.pendingClassId);
      if (!cls) return;

      sound.playPowerup();
      document.getElementById('class-select-modal').classList.add('hidden');
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched && typeof window.CoopMultiplayer.reportPreRunStage === 'function') {
        window.CoopMultiplayer.reportPreRunStage('pantheon');
      }

      // Draw 3 unique random gods from the 16-God Sovereign Pantheon
      const pool = [...PANTHEON_CATALOG];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const offered = pool.slice(0, 3);
      runBuildState.offeredPantheonIds = offered.map((g) => g.id);

      const pill = document.getElementById('pantheon-chosen-class-pill');
      if (pill) pill.textContent = `Chosen Class: ${cls.icon} ${cls.name} (${cls.archetype})`;

      const modal = document.getElementById('pantheon-select-modal');
      const cardWrap = document.getElementById('pantheon-select-card');
      const grid = document.getElementById('pantheon-cards-grid');
      if (!modal || !grid) return;

      cardWrap.classList.remove('animate-pantheon-modal');
      void cardWrap.offsetWidth;
      cardWrap.classList.add('animate-pantheon-modal');

      grid.innerHTML = '';
      offered.forEach((god, idx) => {
        const wrap = document.createElement('div');
        wrap.className = 'god-card-wrap animate-god-card h-full';
        wrap.style.animationDelay = `${100 + idx * 125}ms`;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `god-card-hover w-full h-full rounded-3xl border-4 ${god.border} bg-gradient-to-b ${god.gradient} p-5 flex flex-col items-center justify-between gap-3 cursor-pointer text-center`;
        card.innerHTML = `
          <div class="w-full flex items-center justify-between text-[10px] font-black uppercase text-amber-200/80">
            <span>🏛️ Pantheon</span>
            <span>Choice #${idx + 1}</span>
          </div>
          <div class="god-card-icon w-20 h-20 rounded-full bg-white/10 border-2 ${god.border} flex items-center justify-center text-5xl shadow-inner my-1">
            ${god.icon}
          </div>
          <div>
            <div class="font-display font-bold text-xl text-yellow-200 leading-tight">${god.name}</div>
            <div class="text-[11px] font-black uppercase tracking-wide text-sky-300 mt-0.5">${god.title}</div>
          </div>
          <div class="w-full rounded-2xl bg-black/35 border border-white/15 p-3 text-xs font-bold text-white leading-relaxed">
            ${god.desc}
          </div>
          <div class="god-card-cta w-full rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 py-2 font-display font-bold text-sm text-slate-950 shadow">
            ✨ ACCEPT BLESSING &amp; PLAY!
          </div>
        `;
        card.addEventListener('click', () => finalizePreRunAndStart(cls.id, god.id));
        wrap.appendChild(card);
        grid.appendChild(wrap);
      });

      modal.classList.remove('hidden');
    }

    function finalizePreRunAndStart(classId, pantheonId) {
      runBuildState.classId = classId;
      runBuildState.pantheonId = pantheonId;
      runBuildState.blessingUnlocked = false;
      runBuildState.progress = 0;
      runBuildState.gamblerSpinCounter = 0;

      document.getElementById('class-select-modal').classList.add('hidden');
      document.getElementById('pantheon-select-modal').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');

      sound.unlock();
      sound.playDivinePick();
      gameState.started = true;
      resetRunState();

      const cls = getActiveClass();
      const god = getActivePantheon();
      if (cls && god) {
        showToast(`${cls.icon} ${cls.name} + ${god.icon} ${god.name} — Let the hunt begin!`, 'success');
      }
    }

    function renderCodexModal() {
      const activeEl = document.getElementById('codex-active-build');
      const gridEl = document.getElementById('codex-catalog-grid');
      const tabCls = document.getElementById('btn-codex-tab-classes');
      const tabGod = document.getElementById('btn-codex-tab-pantheon');
      if (!activeEl || !gridEl) return;

      const cls = getActiveClass();
      const god = getActivePantheon();
      const clsHtml = cls ? `
        <div class="rounded-2xl border-2 ${cls.themeBorder} bg-gradient-to-b ${cls.themeBg} p-4">
          <div class="flex items-center justify-between gap-2 mb-2">
            <div class="flex items-center gap-2.5">
              <span class="w-11 h-11 rounded-xl bg-white/10 border ${cls.themeBorder} flex items-center justify-center text-3xl">${cls.icon}</span>
              <div>
                <div class="font-display font-bold text-lg text-white leading-tight">${cls.name}</div>
                <div class="text-[11px] font-black uppercase ${cls.accentText}">${cls.archetype}</div>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-black ${runBuildState.blessingUnlocked ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-sky-200'}">
              ${runBuildState.blessingUnlocked ? '✨ ASCENDED' : `🎯 ${Math.min(cls.conditionTarget, Math.floor(runBuildState.progress))}/${cls.conditionTarget}`}
            </span>
          </div>
          <div class="space-y-1.5 text-xs font-bold leading-snug">
            <div class="text-emerald-200">📊 <b>Stats:</b> ${cls.wormStatsDesc}</div>
            <div class="text-orange-200">🐉 <b>Dragon:</b> ${cls.dragonStatsDesc}</div>
            <div class="text-sky-200">${cls.passiveIcon} <b>${cls.passiveLabel}:</b> ${runBuildState.blessingUnlocked ? cls.blessingPassiveDesc : cls.passiveDesc}</div>
            <div class="text-amber-200 pt-1 border-t border-white/10">✨ <b>${cls.blessingName}</b> (${cls.conditionLabel}): ${cls.blessingStatsDesc}</div>
          </div>
        </div>
      ` : '';
      const godHtml = god ? `
        <div class="rounded-2xl border-2 ${god.border} bg-gradient-to-b ${god.gradient} p-4">
          <div class="flex items-center justify-between gap-2 mb-2">
            <div class="flex items-center gap-2.5">
              <span class="w-11 h-11 rounded-xl bg-white/10 border ${god.border} flex items-center justify-center text-3xl">${god.icon}</span>
              <div>
                <div class="font-display font-bold text-lg text-yellow-200 leading-tight">${god.name}</div>
                <div class="text-[11px] font-black uppercase text-sky-300">${god.title}</div>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-black bg-yellow-300 text-slate-950">ACTIVE</span>
          </div>
          <div class="text-xs sm:text-sm font-bold text-white leading-relaxed">${god.desc}</div>
        </div>
      ` : '';
      activeEl.innerHTML = clsHtml + godHtml;

      const isClasses = runBuildState.codexTab === 'classes';
      if (tabCls && tabGod) {
        tabCls.className = isClasses
          ? 'px-5 py-2 rounded-xl text-xs sm:text-sm font-black border-2 border-amber-300 bg-amber-400 text-slate-950'
          : 'px-5 py-2 rounded-xl text-xs sm:text-sm font-black border-2 border-white/25 bg-white/10 text-sky-200';
        tabGod.className = !isClasses
          ? 'px-5 py-2 rounded-xl text-xs sm:text-sm font-black border-2 border-amber-300 bg-amber-400 text-slate-950'
          : 'px-5 py-2 rounded-xl text-xs sm:text-sm font-black border-2 border-white/25 bg-white/10 text-sky-200';
      }

      if (isClasses) {
        gridEl.innerHTML = CLASS_CATALOG.map((c) => `
          <div class="rounded-2xl border-2 ${c.id === runBuildState.classId ? 'border-yellow-300 ring-2 ring-yellow-300/60' : c.themeBorder} bg-gradient-to-b ${c.themeBg} p-3.5 flex flex-col justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="w-10 h-10 rounded-xl bg-white/10 border ${c.themeBorder} flex items-center justify-center text-2xl shrink-0">${c.icon}</span>
              <div>
                <div class="font-display font-bold text-sm sm:text-base text-white leading-tight">${c.name}</div>
                <div class="text-[11px] font-black uppercase ${c.accentText}">${c.archetype}</div>
              </div>
            </div>
            <div class="text-xs font-bold text-slate-100 leading-snug bg-black/30 rounded-xl p-2.5 space-y-1">
              <div><span class="text-emerald-300 font-black">📊 Stats:</span> ${c.wormStatsDesc}</div>
              <div><span class="text-orange-300 font-black">🐉 Dragon:</span> ${c.dragonStatsDesc}</div>
              <div><span class="text-sky-300 font-black">${c.passiveIcon} ${c.passiveLabel}:</span> ${c.passiveDesc}</div>
            </div>
            <div class="text-xs font-bold text-amber-100 leading-snug bg-amber-500/15 rounded-xl p-2.5 border border-amber-300/30 space-y-1">
              <div class="text-[11px] font-black text-amber-300">✨ ${c.blessingName} • 🎯 ${c.conditionLabel}</div>
              <div>${c.blessingStatsDesc}</div>
              <div class="text-yellow-200">⬆️ <b>Skill (-1s CD):</b> ${c.blessingPassiveDesc}</div>
            </div>
          </div>
        `).join('');
      } else {
        gridEl.innerHTML = PANTHEON_CATALOG.map((g) => `
          <div class="rounded-2xl border-2 ${g.id === runBuildState.pantheonId ? 'border-yellow-300 ring-2 ring-yellow-300/60' : g.border} bg-gradient-to-b ${g.gradient} p-3.5 flex flex-col justify-between gap-1.5">
            <div class="flex items-center gap-2.5">
              <span class="w-10 h-10 rounded-xl bg-white/10 border ${g.border} flex items-center justify-center text-2xl shrink-0">${g.icon}</span>
              <div>
                <div class="font-display font-bold text-sm sm:text-base text-yellow-200 leading-tight">${g.name}</div>
                <div class="text-[11px] font-black uppercase text-sky-300">${g.title}</div>
              </div>
            </div>
            <div class="text-xs font-bold text-white/95 leading-relaxed bg-black/30 rounded-xl p-2.5">${g.desc}</div>
          </div>
        `).join('');
      }
    }

    function openCodexModal() {
      if (!gameState.started || gameState.gameOver || gameState.victory) return;
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && (window.CoopMultiplayer.myDowned || window.CoopMultiplayer.matchEnded)) return;
      if (isAnyGachaSpinning() || chestCutscene.active) return;
      ['gacha-modal', 'gem-gacha-modal', 'gear-modal', 'gear-index-modal', 'craft-modal', 'help-modal', 'leaderboard-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      gameState.modalOpen = true;
      input.attackHeld = false;
      renderCodexModal();
      document.getElementById('codex-modal').classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function closeCodexModal() {
      gameState.modalOpen = false;
      document.getElementById('codex-modal').classList.add('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }


