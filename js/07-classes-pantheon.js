    'use strict';

    // -------------------------------------------------------------------------
    // 10A-4. 8 HERO CLASSES (BASE + ASCENSION BLESSING) & 16 SOVEREIGN PANTHEON GODS
    // -------------------------------------------------------------------------
    const CLASS_CATALOG = [
      {
        id: 'knight',
        briefCore: 'Tanky counter-fighter: reflects 220% DMG + stuns attackers, stacks up to +45% Dragon DMG when hit.',
        briefSkill: 'Every 5s: Blocks 60% of a hit, grants Shield, stuns nearby foes & fires a Shield Lance.',
        briefAscend: 'Take 120 DMG → 360% Thorns, 75% Block Shield & +67.5% stacking Dragon power!',
        name: 'Vanguard Knight',
        archetype: 'Thorns & Stun Fortress',
        icon: '🛡️',
        themeBorder: 'border-sky-400',
        themeBg: 'from-sky-950/90 to-slate-900',
        accentText: 'text-sky-300',
        passiveLabel: 'Aegis Thorns',
        passiveIcon: '🛡️',
        wormStatsDesc: '20% DMG Red., +2 DMG & THORNS SHIELD: taking a hit reflects 220% DMG back and stuns nearby foes for 1.4s!',
        dragonStatsDesc: '+100 🐉 HP, +30% 🐉 Fire, BASTION RESOLVE (+3% Fire/Slam/[Z] Rest per hit blocked, max 15 stacks = +45%!) & 50% Poise DR during [Z] Rest!',
        passiveDesc: 'Every 5.0s, Iron Aegis blocks 60% of the next hit, grants a +55 Absorb Shield, STUNS enemies in 11m for 2.0s & fires a 420% Shield Lance (-1.5s Ult CD)!',
        baseDesc: 'Thorns (220% Reflect + 1.4s Stun), Bastion Resolve (+45% scaling), 20% DMG Red., +100 🐉 HP & [5s] Iron Aegis Stun Shield!',
        baseEffects: { dmgReduction: 0.20, wormDmg: 2, thornsMult: 2.20, knightThornsStunSec: 1.4, knightResolvePerStack: 0.03, dragonFirePct: 30, dragonHpBonus: 100, aegisBlockCd: 5.0, aegisBlockPct: 0.60, aegisShieldAmt: 55, aegisStunSec: 2.0, collisionDmgFlat: 16, restHealMult: 0.25, restDamageRed: 0.50 },
        blessingName: 'Aegis of the Knight',
        conditionType: 'damage_taken',
        conditionTarget: 120,
        conditionLabel: 'Take 120 total Damage (Coins/HP)',
        blessingStatsDesc: '34% DMG Red., +5 DMG, 360% Thorns Reflect + 2.2s Stun, +190 🐉 HP, +50% 🐉 Fire, +32 Collision (65% Shockwave) & Super Bastion Resolve (+4.5%/stack = +67.5% Fire/Slam/[Z] Rest)!',
        blessingPassiveDesc: 'Iron Aegis CD drops to 4.0s, blocks 75%, grants a +110 Shield, STUNS foes in 13m for 2.6s & fires a 580% Shield Lance (-2.0s Ult CD)!',
        blessingDesc: '360% Thorns + 2.2s Stun, Super Resolve (+67.5%), 34% DMG Red., +190 🐉 HP & [4s] Iron Aegis (75% Block + 110 Shield)!',
        blessingEffects: { dmgReduction: 0.34, wormDmg: 5, thornsMult: 3.60, knightThornsStunSec: 2.2, knightResolvePerStack: 0.045, dragonFirePct: 50, dragonHpBonus: 190, invulnBonus: 0.35, aegisBlockCd: 4.0, aegisBlockPct: 0.75, aegisShieldAmt: 110, aegisStunSec: 2.6, collisionDmgFlat: 32, collisionShockwavePct: 0.65, collisionShockwaveRadius: 9.0, restHealMult: 0.45, restDamageRed: 0.65 }
      },
      {
        id: 'ranger',
        briefCore: 'Fast sniper: every 3rd shot launches a Homing Missile that stacks up to +40% Speed & shaves Ult CDs.',
        briefSkill: 'Every 4.8s: Fires 5 curved Homing Wind Missiles that hunt enemies & Bosses automatically.',
        briefAscend: 'Hit 240 shots → Homing Missile EVERY 2nd shot + Twin Shots + 7-Missile Salvo!',
        name: 'Gale Ranger',
        archetype: 'Homing Missile Ace',
        icon: '🏹',
        themeBorder: 'border-emerald-400',
        themeBg: 'from-emerald-950/90 to-slate-900',
        accentText: 'text-emerald-300',
        passiveLabel: 'Homing Missiles',
        passiveIcon: '🚀',
        wormStatsDesc: '+20% Atk Spd, Pierce /3rd shot & LOCK-ON MISSILE: every 3rd attack launches a curved Homing Wind Missile (105% DMG)!',
        dragonStatsDesc: '+18% 🐉 Fire, -2.0s Ult CD & WINDLOCK MOMENTUM: Homing Missile hits stack +4% Move & Atk Spd (max 10 = +40%) + shave -0.25s off Ult CDs!',
        passiveDesc: 'Auto-casts every 4.8s: Fires a full 5-Missile Homing Salvo that bends mid-air to hunt nearby enemies & Final Bosses for 110% DMG each!',
        baseDesc: 'Every 3rd shot fires Homing Missile, Windlock (+40% Spd/AtkSpd + Ult CDR) & [4.8s] 5-Missile Homing Salvo!',
        baseEffects: { attackSpeedPct: 20, speedPct: 10, dragonFirePct: 18, projSpeedMult: 1.32, pierceEveryN: 3, rangerAttackMissileEveryN: 3, rangerMomentumPerStack: 0.04, dragonSkillCdReduce: 2.0, classPassiveCd: 4.8, rangerHomingCount: 5, rangerHomingMult: 1.10 },
        blessingName: "Windrunner's Quiver",
        conditionType: 'proj_hit',
        conditionTarget: 240,
        conditionLabel: 'Hit enemies with 240 shots',
        blessingStatsDesc: '+35% Atk Spd, +18% Spd, +35% 🐉 Fire, -3.5s Ult CD, Pierce /2nd shot, Twin Side Shots /2nd & Homing Missile on EVERY 2nd attack + Super Windlock (+5%/stack = +50%)!',
        blessingPassiveDesc: 'Homing Salvo CD drops to 3.8s and unleashes 7 Homing Wind Missiles dealing 135% DMG each!',
        blessingDesc: 'Homing Missile EVERY 2nd shot, Super Windlock (+50%), Twin Shots & [3.8s] 7-Missile Homing Salvo (135% DMG)!',
        blessingEffects: { attackSpeedPct: 35, speedPct: 18, dragonFirePct: 35, projSpeedMult: 1.42, pierceEveryN: 2, twinArrowEveryN: 2, twinArrowDmg: 0.80, rangerAttackMissileEveryN: 2, rangerMomentumPerStack: 0.05, dragonSkillCdReduce: 3.5, classPassiveCd: 3.8, rangerHomingCount: 7, rangerHomingMult: 1.35 }
      },
      {
        id: 'assassin',
        briefCore: 'High-speed crit reaper: Hop-Dash explodes a shadow clone, kills reset Hop & Crits cut ALL Dragon CDs!',
        briefSkill: 'Every 4.5s: Chains 3 guaranteed-Crit shadow slashes across foes & Bosses (70% Armor Pierce).',
        briefAscend: 'Land 90 Crits → 42% Crit, 340% Shadow Clone & 4× 450% full-pierce Ambush!',
        name: 'Phantom Assassin',
        archetype: 'Blink & CD Reaper',
        icon: '🗡️',
        themeBorder: 'border-purple-400',
        themeBg: 'from-purple-950/90 to-slate-900',
        accentText: 'text-purple-300',
        passiveLabel: 'Shadow Ambush',
        passiveIcon: '🗡️',
        wormStatsDesc: '+22% Speed, -0.22s Hop CD, +22% Crit (2.0x) & PHANTOM AFTERIMAGE: every Hop-Dash leaves a shadow clone exploding for 220% Crit DMG!',
        dragonStatsDesc: '+35% 🐉 Ult DMG & REAPER TEMPO: every Critical Hit shaves -0.25s off ALL Dragon Skill CDs ([Q]/[E]/[R]/[Z]) + kills reset Hop-Dash!',
        passiveDesc: 'Auto-casts every 4.5s: Chains 3 Phantom Slashes across enemies (or stacks onto Bosses!) for 310% guaranteed Crit DMG with 70% Armor Pierce!',
        baseDesc: '+22% Spd, Hop Shadow Afterimage (220% Crit), Crits shave -0.25s ALL Dragon CDs & [4.5s] 3× 310% Ambush!',
        baseEffects: { critChance: 0.22, critMult: 2.00, speedPct: 22, hopCdReduce: 0.22, hopShockwaveDmg: 2.20, assassinCritCdr: 0.25, assassinKillResetHop: true, dragonFirePct: 16, dragonUltDmgPct: 0.35, dragonSkillCdReduce: 1.5, classPassiveCd: 4.5, assassinAmbushMult: 3.10, assassinAmbushHits: 3, assassinAmbushPierce: 0.70 },
        blessingName: 'Shadow Sovereign',
        conditionType: 'crit',
        conditionTarget: 90,
        conditionLabel: 'Land 90 Critical Hits',
        blessingStatsDesc: '+35% Speed, -0.32s Hop CD, +42% Crit (2.45x), Post-Hop Guaranteed Crit, 340% Shadow Afterimage, +60% 🐉 Ult DMG & Crits shave -0.40s off ALL Dragon CDs!',
        blessingPassiveDesc: 'Shadow Ambush CD drops to 3.5s, chains 4 Slashes for 450% guaranteed Crit DMG (100% Pierce) & shaves -2.0s off Ult CDs on kill!',
        blessingDesc: '+35% Spd, 340% Shadow Clone, Crits shave -0.40s ALL Dragon CDs & [3.5s] 4× 450% Shadow Ambush!',
        blessingEffects: { critChance: 0.42, critMult: 2.45, speedPct: 35, hopCdReduce: 0.32, hopShockwaveDmg: 3.40, postHopCrit: 2.45, assassinCritCdr: 0.40, assassinKillResetHop: true, dragonFirePct: 32, dragonUltDmgPct: 0.60, dragonSkillCdReduce: 3.0, classPassiveCd: 3.5, assassinAmbushMult: 4.50, assassinAmbushHits: 4, assassinAmbushPierce: 1.00 }
      },
      {
        id: 'thief',
        briefCore: 'Rich gold-scaler: steals Coins, scales DMG/Speed/[Z] Heal from your Gold & fires Coin Bombs /6th shot!',
        briefSkill: 'Every 6s: Vacuums nearby coins, steals +8 🪙 & throws 3 gold-scaled Coin Blades.',
        briefAscend: 'Earn 650 🪙 → +65% Coins, huge Gold scaling, Payday Bomb /5th & +16 🪙 Snatch!',
        name: 'Shadow Thief',
        archetype: 'Gilded Plunderer',
        icon: '💰',
        themeBorder: 'border-amber-400',
        themeBg: 'from-amber-950/90 to-slate-900',
        accentText: 'text-amber-300',
        passiveLabel: 'Golden Snatch',
        passiveIcon: '💰',
        wormStatsDesc: '+35% Coins, +4 Magnet, 30% Pickpocket (+2 🪙/hit), GILDED HOARD (Gold→DMG/Spd/AtkSpd) & PAYDAY BOMB: every 6th shot blasts a Coin Bomb (+2 🪙 + gold-scaled AoE)!',
        dragonStatsDesc: '+50% Big Coin Heal, +18% 🐉 Fire, Gilded Hoard keeps 45% lifetime gold power AND scales [Z] Nature Rest Heal (+1% per 60 lifetime 🪙, up to +40%)!',
        passiveDesc: 'Auto-casts every 6.0s: Vacuums coins within 24m, steals +8 🪙, and hurls 3 Golden Coin Blades at foes/Bosses for 180% DMG (+1% per 25 🪙 held)!',
        baseDesc: '+35% Coins, Gilded Hoard (Gold→DMG/Spd/[Z] Rest), Payday Coin Bomb /6th shot & [6.0s] Golden Snatch (+8 🪙)!',
        baseEffects: { coinPct: 35, magnetBonus: 4, bigCoinHealMult: 0.50, dragonFirePct: 18, pickpocketChance: 0.30, pickpocketCoins: 2, goldScaleTier: 1, thiefBombEveryN: 6, thiefBombMult: 1.85, classPassiveCd: 6.0, thiefSnatchCoins: 8, thiefBladeMult: 1.80 },
        blessingName: 'King of Thieves',
        conditionType: 'coins_earned',
        conditionTarget: 650,
        conditionLabel: 'Earn 650 total Coins',
        blessingStatsDesc: '+65% Coins, +8 Magnet, +100% Big Coin Heal, -2.0s Ult CD, 45% Pickpocket (+4 🪙), +35% Double Mats, Payday Coin Bomb /5th shot (260% AoE +4 🪙) & Super Gilded Hoard!',
        blessingPassiveDesc: 'Golden Snatch CD drops to 5.0s, steals +16 🪙, and hurls 3 Royal Coin Blades for 260% DMG (+1% per 25 🪙 held)!',
        blessingDesc: '+65% Coins, Super Gilded Hoard, Payday Coin Bomb /5th shot (260%) & [5.0s] Royal Snatch (+16 🪙)!',
        blessingEffects: { coinPct: 65, magnetBonus: 8, bigCoinHealMult: 1.00, dragonFirePct: 30, dragonSkillCdReduce: 2.0, pickpocketChance: 0.45, pickpocketCoins: 4, doubleMatChance: 0.35, goldScaleTier: 2, thiefBombEveryN: 5, thiefBombMult: 2.60, classPassiveCd: 5.0, thiefSnatchCoins: 16, thiefBladeMult: 2.60 }
      },
      {
        id: 'mage',
        briefCore: 'Level-scaling blaster: faster EXP, +2% All DMG per Level, Arcane Nova /4th shot & shorter Dragon Ult CDs.',
        briefSkill: 'Every 6.2s: Launches a GIANT growing Spirit Bomb that pulls enemies in & explodes for 340% AoE!',
        briefAscend: 'Reach Lv.11 → +3.2% DMG/Lv, -4.5s Ult CD & a COLOSSAL 18m 500% Gaia Spirit Bomb!',
        name: 'Arcane Mage',
        archetype: 'Spirit Bomb Archmage',
        icon: '🔮',
        themeBorder: 'border-indigo-400',
        themeBg: 'from-indigo-950/90 to-slate-900',
        accentText: 'text-indigo-300',
        passiveLabel: 'Nature Spirit Bomb',
        passiveIcon: '🟢',
        wormStatsDesc: '+25% EXP Gain, Arcane Nova /4th shot & ARCANE MASTERY: gains +2% All DMG & bigger Energy Bomb radius per Player Level!',
        dragonStatsDesc: '-2.5s Dragon Ult & [Z] Rest CD, +25% Ult Size, +25% [Z] Nature Rest Heal & massive Spirit Bombs crush all 3 Final Bosses!',
        passiveDesc: 'Auto-casts every 6.2s: Conjures a GIANT glowing Nature-Arcane Energy Bomb that grows as it flies, pulls foes inward & detonates (14m) for 340% AoE DMG + 3.5s Slow!',
        baseDesc: 'Level-Scaling DMG (+2%/Lv), +25% EXP, Nova /4th & [6.2s] GIANT Nature-Arcane Spirit Bomb (340% AoE + Pull)!',
        baseEffects: { allDmgPct: 16, expPct: 25, mageLevelScalePct: 0.02, arcaneNovaEveryN: 4, arcaneNovaDmg: 1.15, dragonSkillCdReduce: 2.5, dragonUltRangePct: 0.25, restHealMult: 0.25, classPassiveCd: 6.2, mageSpiritBombMult: 3.40, mageSpiritBombRadius: 14.0 },
        blessingName: 'Archmage Ascension',
        conditionType: 'level',
        conditionTarget: 11,
        conditionLabel: 'Reach Player Level 11',
        blessingStatsDesc: '+45% EXP, Super Arcane Mastery (+3.2% All DMG/Lv!), -4.5s Dragon Ult & [Z] Rest CD, +40% Ult Size, +40% [Z] Rest Heal & Arcane Nova /3rd shot!',
        blessingPassiveDesc: 'Spirit Bomb CD drops to 5.0s and unleashes a COLOSSAL 18m Gaia Spirit Bomb dealing 500% AoE DMG + 4.0s Gravity Slow!',
        blessingDesc: 'Super Level Scaling (+3.2%/Lv), -4.5s Ult/Rest CD, Nova /3rd & [5.0s] COLOSSAL 18m Gaia Spirit Bomb (500%)!',
        blessingEffects: { allDmgPct: 30, expPct: 45, mageLevelScalePct: 0.032, arcaneNovaEveryN: 3, arcaneNovaDmg: 1.55, arcaneNovaSlow: 2.5, dragonSkillCdReduce: 4.5, dragonUltRangePct: 0.40, restHealMult: 0.40, classPassiveCd: 5.0, mageSpiritBombMult: 5.00, mageSpiritBombRadius: 18.0 }
      },
      {
        id: 'berserker',
        briefCore: 'Low-HP rage monster: the lower your HP (or Coins), the harder & faster you hit (up to +108% DMG)!',
        briefSkill: 'Every 5.5s: Blasts a 15m Bloodwave that stuns foes & lifesteals huge Dragon HP (scales with missing HP).',
        briefAscend: 'Defeat 45 foes → Up to +162% low-HP Rage DMG & 18m burning Bloodwave with massive lifesteal!',
        name: 'Crimson Berserker',
        archetype: 'Low-HP Bloodlust',
        icon: '🪓',
        themeBorder: 'border-rose-500',
        themeBg: 'from-rose-950/90 to-slate-900',
        accentText: 'text-rose-300',
        passiveLabel: 'Bloodrage Surge',
        passiveIcon: '🪓',
        wormStatsDesc: '+3 Worm DMG, +15% Atk Spd & DYNAMIC BLOODLUST: the lower your Coins (<100 🪙), the stronger you hit (up to +85% All DMG & +40% Atk Spd)!',
        dragonStatsDesc: '+80 🐉 HP, +16 Slam DMG & TRUE MISSING-HP RAGE: gains +1.2% All DMG & +0.6% Atk Spd for EVERY 1% Missing Dragon HP (up to +108% DMG at low HP)!',
        passiveDesc: 'Auto-casts every 5.5s: Erupts a 15m Bloodwave dealing 300% DMG (scales with missing HP!), stuns 1.0s, grants Blood Frenzy & leeches +24–55 🐉 HP (or +6 🪙)!',
        baseDesc: 'Missing-HP Rage (+1.2% DMG & +0.6% AtkSpd per 1% missing HP!), +80 🐉 HP & [5.5s] Bloodrage Leech Wave!',
        baseEffects: { wormDmg: 3, attackSpeedPct: 15, dragonFirePct: 22, dragonHpBonus: 80, collisionDmgFlat: 16, berserkMissingHpDmg: 1.20, berserkMissingHpAtkSpd: 0.60, classPassiveCd: 5.5, berserkSurgeMult: 3.00, berserkSurgeRadius: 15.0, berserkSurgeStun: 1.0, berserkSurgeHeal: 24, berserkSurgeCoins: 6 },
        blessingName: 'Bloodlust Juggernaut',
        conditionType: 'kills',
        conditionTarget: 45,
        conditionLabel: 'Defeat 45 Enemies',
        blessingStatsDesc: '+6 DMG, +28% Atk Spd, +145 🐉 HP, +28 Slam DMG, Kill Frenzy (4s) & UNDYING BLOODLUST: +1.8% All DMG & +0.9% Atk Spd per 1% Missing Dragon HP (up to +162% DMG)!',
        blessingPassiveDesc: 'Bloodrage Surge CD drops to 4.5s, widens to 18m for 430% Burn DMG & leeches +42–95 🐉 HP (scales with missing HP!) or +10 🪙!',
        blessingDesc: 'UNDYING RAGE (+1.8% DMG/1% missing HP!), +145 🐉 HP & [4.5s] 18m Bloodrage Burn Wave (+42–95 🐉 HP Leech)!',
        blessingEffects: { wormDmg: 6, attackSpeedPct: 28, dragonFirePct: 40, dragonHpBonus: 145, collisionDmgFlat: 28, berserkMissingHpDmg: 1.80, berserkMissingHpAtkSpd: 0.90, frenzyOnKillSec: 4.0, classPassiveCd: 4.5, berserkSurgeMult: 4.30, berserkSurgeRadius: 18.0, berserkSurgeStun: 1.4, berserkSurgeHeal: 42, berserkSurgeCoins: 10, berserkSurgeBurn: true }
      },
      {
        id: 'gambler',
        briefCore: 'Gacha VIP: 20% cheaper spins, +25% higher Jackpot/Rare+ odds & every spin permanently boosts DMG & Crit!',
        briefSkill: 'Every 5.6s: Rolls Loaded Dice for bonus Coins/HP, Gems + Laser, Overcharge, or a 390% Jackpot Bolt!',
        briefAscend: 'Spin 55 times → 30% OFF + +40% Luck in ALL Gacha, up to +100% spin DMG & 55% Ult Reset!',
        name: 'Fortune Gambler',
        archetype: 'Rigged House VIP',
        icon: '🎰',
        themeBorder: 'border-fuchsia-400',
        themeBg: 'from-fuchsia-950/90 to-slate-900',
        accentText: 'text-fuchsia-300',
        passiveLabel: 'Loaded Dice',
        passiveIcon: '🎲',
        wormStatsDesc: '20% CHEAPER Coin & Gem Gacha (4/8/12 🪙 & 8/80 💎), +25% HIGHER Gacha Jackpot/Rare+ Odds (halves curses!), 40% +1 💎/Spin & HIGH-ROLLER STREAK (+0.8% DMG & +0.35% Crit per Spin)!',
        dragonStatsDesc: 'Spin-powered DMG & Crit carry into Dragon (up to +65% DMG & +28% Crit!), -2.0s Ult CD, 35% Ult Half-Reset & Loaded Dice blasts Bosses!',
        passiveDesc: 'Auto-casts every 5.6s: Rolls Loaded Dice — +8 🪙 (& +28 🐉 HP), +1 💎 (& 290% Diamond Laser), 4.5s Overcharge, or 390% Jackpot Bolt!',
        baseDesc: '20% OFF + +25% LUCK in ALL Gacha, Spin-Scaling DMG/Crit (+0.8%/Spin) & [5.6s] Loaded Dice!',
        baseEffects: { gachaCostDiscount: 0.20, gamblerLuckBoost: 0.25, gamblerSpinDmgPct: 0.008, gamblerSpinCritPct: 0.0035, coinPct: 18, critChance: 0.14, critMult: 1.90, dragonFirePct: 20, dragonSkillCdReduce: 2.0, gamblerUltResetChance: 0.35, gamblerExtraGemChance: 0.40, classPassiveCd: 5.6, gamblerDicePower: 1 },
        blessingName: 'Jackpot Sovereign',
        conditionType: 'coin_spins',
        conditionTarget: 55,
        conditionLabel: 'Spin Coin Gacha 55 times',
        blessingStatsDesc: '30% CHEAPER ALL Gacha (4/7/11 🪙 & 7/70 💎), +40% HIGHER Jackpot/Dragon/Leg Odds, 60% +1 💎/Spin, Bonus Mat /4 Spins, 55% Ult Reset & SUPER HIGH-ROLLER (+1.2% DMG & +0.5% Crit per Spin, up to +100% DMG)!',
        blessingPassiveDesc: 'Super Loaded Dice (4.6s): +16 🪙 (& +48 🐉 HP), +2 💎 (& 420% Diamond Laser), 6.0s Overcharge, or 560% Crit Jackpot Bolt!',
        blessingDesc: '30% OFF + +40% LUCK in ALL Gacha, Super Spin Scaling (up to +100% DMG!), 55% Ult Reset & [4.6s] Super Dice!',
        blessingEffects: { gachaCostDiscount: 0.30, gamblerLuckBoost: 0.40, gamblerSpinDmgPct: 0.012, gamblerSpinCritPct: 0.005, coinPct: 34, expPct: 30, critChance: 0.24, critMult: 2.25, dragonFirePct: 38, dragonSkillCdReduce: 3.5, gamblerUltResetChance: 0.55, gamblerExtraGemChance: 0.60, gamblerMatEveryNSpins: 4, classPassiveCd: 4.6, gamblerDicePower: 2 }
      },
      {
        id: 'alchemist',
        briefCore: 'Venom & sustain master: cuts Boss heals by 55%, detonates Poison /5th hit & scales DMG + [Z] Rest from Materials!',
        briefSkill: 'Every 5s: Throws a Plague Cauldron blasting 290% Venom AoE while HEALING your Dragon (+18 HP).',
        briefAscend: 'Gather 55 Mats → -70% Boss Heal, 360% Venom Detonate /4th, +80% Mat DMG & +32 HP Cauldron!',
        name: 'Verdant Alchemist',
        archetype: 'Venom & Elixir Sage',
        icon: '🌿',
        themeBorder: 'border-lime-400',
        themeBg: 'from-lime-950/90 to-slate-900',
        accentText: 'text-lime-300',
        passiveLabel: 'Plague Elixir',
        passiveIcon: '🧪',
        wormStatsDesc: '45% Resist, +35% Buff Dur., Acidic Venom (35% DMG/s + DETONATES every 5th hit for 240% AoE!) & TRANSMUTATION: every Material gathered adds +0.5% DMG & +1.5 [Z] Rest HP!',
        dragonStatsDesc: 'Cuts Witch & Ghidorah Healing by -55%, +40% [Z] Nature Rest Heal (-3s Rest CD!), +24 🐉 Regen/5s & Transmutation scales up to +50% DMG & +150 Rest HP!',
        passiveDesc: 'Auto-casts every 5.0s: Throws an Elixir-Plague Cauldron blasting enemies for 290% AoE + Slow + Anti-Heal Venom while HEALING your Dragon (+18 HP) & cleansing debuffs!',
        baseDesc: 'Venom Detonate /5th (240%), -55% Boss Heal, Material→DMG/Heal Scaling, +40% [Z] Rest (-3s CD) & [5s] Healing Plague Cauldron!',
        baseEffects: { allDmgPct: 16, debuffResist: 0.45, buffDurationMult: 0.35, dragonRegenPer5s: 24, dragonBreathTrailBonus: 2.5, restHealMult: 0.40, restCdReduce: 3.0, alchemistMatDmgPct: 0.005, alchemistMatRestFlat: 1.5, attackPoisonDpsPct: 0.35, vsPoisonedBonus: 0.24, alchemistAntiHealPct: 0.55, alchemistDetonateEveryN: 5, alchemistDetonateMult: 2.40, alchemistFlaskHeal: 18, classPassiveCd: 5.0, alchemistFlaskMult: 2.90 },
        blessingName: 'Grand Apothecary',
        conditionType: 'materials_collected',
        conditionTarget: 55,
        conditionLabel: 'Gather 55 Crafting Materials & Orbs',
        blessingStatsDesc: '85% Resist, +55% Buff Dur., 55% Venom (-70% Boss Heal!), +45% DMG vs Poisoned, Venom Detonation /4th hit (360% AoE!), +65% [Z] Rest (-5s CD!) & Super Transmutation (+0.8% DMG & +2.5 Rest HP per Mat, up to +80% DMG)!',
        blessingPassiveDesc: 'Grand Elixir Cauldron (4.0s) explodes in an 11m pool for 430% Venom AoE + HEALS your Dragon (+32 HP) & cleanses all wounds!',
        blessingDesc: 'Venom Detonate /4th (360%), -70% Boss Heal, Super Mat Scaling (+80% DMG), +65% [Z] Rest (-5s CD) & [4s] Grand Cauldron!',
        blessingEffects: { allDmgPct: 30, debuffResist: 0.85, buffDurationMult: 0.55, dragonRegenPer5s: 42, dragonBreathTrailBonus: 4.0, dragonSkillCdReduce: 2.5, restHealMult: 0.65, restCdReduce: 5.0, alchemistMatDmgPct: 0.008, alchemistMatRestFlat: 2.5, attackPoisonDpsPct: 0.55, vsPoisonedBonus: 0.45, alchemistAntiHealPct: 0.70, alchemistDetonateEveryN: 4, alchemistDetonateMult: 3.60, alchemistFlaskHeal: 32, classPassiveCd: 4.0, alchemistFlaskMult: 4.30 }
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

      if (typeof runBuildState.briefClassMode !== 'boolean') {
        runBuildState.briefClassMode = true; // Clean Brief View ON by default — toggle ON/OFF anytime!
      }

      cardWrap.classList.remove('animate-pantheon-modal');
      void cardWrap.offsetWidth;
      cardWrap.classList.add('animate-pantheon-modal');

      renderClassSelectionCards();
      selectPendingClass(runBuildState.pendingClassId, true);
      modal.classList.remove('hidden');
      if (typeof syncCursorVisibility === 'function') syncCursorVisibility();
    }

    function toggleClassDescriptionMode() {
      runBuildState.briefClassMode = !Boolean(runBuildState.briefClassMode);
      if (typeof sound !== 'undefined' && typeof sound.playUiClick === 'function') sound.playUiClick();
      renderClassSelectionCards();
      selectPendingClass(runBuildState.pendingClassId || CLASS_CATALOG[0].id, true);
    }

    const CLASS_ROLE_TAGS = {
      knight:    { label: 'TANK / COUNTER', cls: 'bg-sky-400/25 border-sky-300/60 text-sky-200' },
      ranger:    { label: 'HOMING DPS',     cls: 'bg-emerald-400/25 border-emerald-300/60 text-emerald-200' },
      assassin:  { label: 'CRIT / BURST',   cls: 'bg-purple-400/25 border-purple-300/60 text-purple-200' },
      thief:     { label: 'GOLD SCALER',    cls: 'bg-amber-400/25 border-amber-300/60 text-amber-200' },
      mage:      { label: 'AOE / ULT CDR',  cls: 'bg-indigo-400/25 border-indigo-300/60 text-indigo-200' },
      berserker: { label: 'LOW-HP RAGE',    cls: 'bg-rose-400/25 border-rose-300/60 text-rose-200' },
      gambler:   { label: 'GACHA VIP',      cls: 'bg-fuchsia-400/25 border-fuchsia-300/60 text-fuchsia-200' },
      alchemist: { label: 'VENOM / HEAL',   cls: 'bg-lime-400/25 border-lime-300/60 text-lime-200' }
    };

    function buildPantheonStatPills(eff) {
      if (!eff) return '';
      const pills = [];
      if (eff.allDmgPct) pills.push(`💥 +${eff.allDmgPct}% All DMG`);
      if (eff.wormDmg) pills.push(`⚔️ +${eff.wormDmg} Worm DMG`);
      if (eff.dragonFirePct) pills.push(`🔥 +${eff.dragonFirePct}% Fire`);
      if (eff.attackSpeedPct) pills.push(`⚡ +${eff.attackSpeedPct}% AtkSpd`);
      if (eff.speedPct) pills.push(`💨 +${eff.speedPct}% Spd`);
      if (eff.critChance) pills.push(`🎯 +${Math.round(eff.critChance * 100)}% Crit`);
      if (eff.dmgReduction) pills.push(`🛡️ -${Math.round(eff.dmgReduction * 100)}% DMG`);
      if (eff.debuffResist) pills.push(`❄️ -${Math.round(eff.debuffResist * 100)}% Debuff`);
      if (eff.dragonHpBonus) pills.push(`🐉 +${eff.dragonHpBonus} HP`);
      if (eff.dragonSkillCdReduce) pills.push(`⏱️ -${eff.dragonSkillCdReduce}s Ult CD`);
      if (eff.coinPct) pills.push(`🪙 +${eff.coinPct}% Coins`);
      if (eff.expPct) pills.push(`⭐ +${eff.expPct}% XP`);
      if (eff.doubleMatChance) pills.push(`🧪 ${Math.round(eff.doubleMatChance * 100)}% 2× Mats`);
      if (eff.armorPierce) pills.push(`🗡️ ${Math.round(eff.armorPierce * 100)}% Pierce`);
      if (eff.executePct) pills.push(`💀 Execute <${Math.round(eff.executePct * 100)}%`);
      if (eff.strongAndBossBonusDmg) pills.push(`👹 +${Math.round(eff.strongAndBossBonusDmg * 100)}% Boss/Strong`);
      if (eff.bossBonusDmg) pills.push(`👑 +${Math.round(eff.bossBonusDmg * 100)}% Boss`);
      if (eff.doubleHitChance) pills.push(`⚔️ ${Math.round(eff.doubleHitChance * 100)}% 2× Hit`);
      if (eff.enemyStunChance) pills.push(`⚡ ${Math.round(eff.enemyStunChance * 100)}% Stun`);
      if (eff.attackSlowSec) pills.push(`💧 ${eff.attackSlowSec}s Slow`);
      if (eff.hopCdReduce) pills.push(`🌀 -${eff.hopCdReduce}s Hop`);
      if (eff.killBonusGemChance) pills.push(`💎 ${Math.round(eff.killBonusGemChance * 100)}% +1 Gem`);
      if (eff.bigCoinHealMult) pills.push(`💚 +${Math.round(eff.bigCoinHealMult * 100)}% Coin Heal`);
      if (eff.collisionShockwavePct) pills.push(`🌊 ${Math.round(eff.collisionShockwavePct * 100)}% Slam Wave`);
      return pills.slice(0, 5).map((t) =>
        `<span class="px-2 py-0.5 rounded-lg bg-white/12 border border-white/20 text-[11px] font-extrabold text-amber-100">${t}</span>`
      ).join('');
    }

    function getPantheonClassSynergyHint(clsId, god) {
      if (!clsId || !god || !god.effects) return '';
      const e = god.effects;
      if (clsId === 'knight' && (e.dmgReduction || e.collisionShockwavePct || e.dragonHpBonus)) return '🔥 Great Knight Synergy: Tank & Slam!';
      if (clsId === 'ranger' && (e.attackSpeedPct || e.twinArrowEveryN || e.dragonSkillCdReduce)) return '🔥 Great Ranger Synergy: Rapid Volley!';
      if (clsId === 'assassin' && (e.critChance || e.speedPct || e.hopShockwaveDmg || e.shadowVolleyChance)) return '🔥 Great Assassin Synergy: Crit Blitz!';
      if (clsId === 'thief' && (e.coinPct || e.hadesKillCoins || e.magnetBonus)) return '🔥 Great Thief Synergy: Gold Scaling!';
      if (clsId === 'mage' && (e.expPct || e.dragonSkillCdReduce || e.allDmgPct)) return '🔥 Great Mage Synergy: Level & Ult Spam!';
      if (clsId === 'berserker' && (e.dragonFirePct || e.doubleHitChance || e.allDmgPct || e.executePct)) return '🔥 Great Berserker Synergy: Max Burst!';
      if (clsId === 'gambler' && (e.coinPct || e.killBonusGemChance || e.critChance)) return '🔥 Great Gambler Synergy: Spin Fuel!';
      if (clsId === 'alchemist' && (e.doubleMatChance || e.debuffResist || e.buffDurationMult || e.dragonRegenPer5s)) return '🔥 Great Alchemist Synergy: Mats & Sustain!';
      return '';
    }

    function renderClassSelectionCards() {
      const grid = document.getElementById('class-select-grid');
      if (!grid) return;
      const isBrief = Boolean(runBuildState.briefClassMode);

      // Brief Mode fits ALL 8 classes cleanly in a 4x2 desktop grid (no scrolling!); Long Mode uses roomy 2 columns!
      grid.className = isBrief
        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-left mb-3.5'
        : 'grid grid-cols-1 lg:grid-cols-2 gap-3 text-left mb-3.5';

      const tBtn = document.getElementById('btn-toggle-class-desc');
      const tPill = document.getElementById('class-desc-mode-pill');
      const tLbl = document.getElementById('class-desc-mode-label');
      if (tBtn && tPill && tLbl) {
        tBtn.setAttribute('aria-pressed', isBrief ? 'true' : 'false');
        tLbl.textContent = isBrief ? '⚡ Quick Grid (All 8 Visible)' : '📚 Full Stats View';
        tPill.textContent = isBrief ? 'BRIEF: ON' : 'LONG: ON';
        tPill.className = isBrief
          ? 'px-3 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-display font-bold text-[11px] shadow'
          : 'px-3 py-0.5 rounded-full bg-amber-300 text-slate-950 font-display font-bold text-[11px] shadow';
      }

      const buildClassTags = (eff) => {
        const tags = [];
        if (eff.dmgReduction) tags.push(`🛡️ -${Math.round(eff.dmgReduction * 100)}% DMG`);
        if (eff.aegisBlockCd) tags.push(`🏰 ${eff.aegisBlockCd}s Aegis`);
        if (eff.dragonHpBonus) tags.push(`🐉 +${eff.dragonHpBonus} HP`);
        if (eff.attackSpeedPct) tags.push(`⚡ +${eff.attackSpeedPct}% AtkSpd`);
        if (eff.critChance) tags.push(`💥 +${Math.round(eff.critChance * 100)}% Crit`);
        if (eff.speedPct) tags.push(`💨 +${eff.speedPct}% Spd`);
        if (eff.coinPct) tags.push(`🪙 +${eff.coinPct}% Coins`);
        if (eff.gachaCostDiscount) tags.push(`🎰 -${Math.round(eff.gachaCostDiscount * 100)}% Cost`);
        if (eff.allDmgPct) tags.push(`✨ +${eff.allDmgPct}% DMG`);
        if (eff.wormDmg) tags.push(`⚔️ +${eff.wormDmg} DMG`);
        if (eff.dragonFirePct) tags.push(`🔥 +${eff.dragonFirePct}% Fire`);
        if (eff.debuffResist) tags.push(`🧪 -${Math.round(eff.debuffResist * 100)}% Debuff`);
        if (eff.dragonSkillCdReduce) tags.push(`⏱️ -${eff.dragonSkillCdReduce}s CD`);
        return tags.slice(0, isBrief ? 3 : 5).map((t) =>
          `<span class="px-1.5 py-0.5 rounded-md bg-white/12 border border-white/18 text-[10px] font-extrabold text-white">${t}</span>`
        ).join('');
      };

      grid.innerHTML = '';
      CLASS_CATALOG.forEach((cls, idx) => {
        const role = CLASS_ROLE_TAGS[cls.id] || { label: cls.archetype, cls: 'bg-white/15 text-white border-white/25' };
        const card = document.createElement('button');
        card.type = 'button';
        card.dataset.classId = cls.id;
        card.style.animationDelay = `${idx * 35}ms`;
        card.className = `animate-class-card text-left rounded-2xl border-2 ${cls.themeBorder} bg-gradient-to-br ${cls.themeBg} ${isBrief ? 'p-3 gap-2' : 'p-3.5 gap-2.5'} flex flex-col justify-between transition duration-200 hover:-translate-y-1 hover:brightness-105 focus:outline-none shadow-xl`;
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="${isBrief ? 'w-11 h-11 text-3xl' : 'w-12 h-12 text-3xl'} rounded-xl bg-white/10 border ${cls.themeBorder} flex items-center justify-center shadow-inner shrink-0">
                  ${cls.icon}
                </div>
                <div class="min-w-0">
                  <div class="font-display font-bold ${isBrief ? 'text-base' : 'text-lg'} text-white leading-tight truncate">${cls.name}</div>
                  <span class="inline-block mt-0.5 px-2 py-0.2 rounded-full border text-[10px] font-black uppercase tracking-wide ${role.cls}">${role.label}</span>
                </div>
              </div>
              <span class="class-picked-badge hidden px-2 py-0.5 rounded-full bg-yellow-300 text-slate-950 font-display font-bold text-[10px] shadow shrink-0">★ PICKED</span>
            </div>

            <div class="flex flex-wrap gap-1 mb-2">${buildClassTags(cls.baseEffects)}</div>

            ${isBrief ? `
              <div class="space-y-1.5">
                <div class="rounded-xl bg-black/35 border border-emerald-400/30 px-2.5 py-1.5 text-[11px] font-bold text-slate-100 leading-snug">
                  <span class="text-emerald-300 font-black">⚡ Core:</span> ${cls.briefCore || cls.baseDesc}
                </div>
                <div class="rounded-xl bg-indigo-950/70 border border-sky-400/35 px-2.5 py-1.5 text-[11px] font-bold text-sky-50 leading-snug">
                  <span class="text-sky-300 font-black">${cls.passiveIcon} ${cls.passiveLabel}:</span> ${cls.briefSkill || cls.passiveDesc}
                </div>
              </div>
            </div>

            <div class="rounded-xl bg-amber-500/15 border border-amber-300/45 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 leading-snug">
              <span class="text-amber-300 font-black">✨ Ascend:</span> ${cls.briefAscend || cls.blessingDesc}
            </div>
            ` : `
              <div class="space-y-1.5">
                <div class="rounded-xl bg-black/35 border border-emerald-400/35 px-3 py-2 text-xs font-bold text-slate-100 leading-snug space-y-1">
                  <div><span class="text-emerald-300 font-black uppercase text-[10px]">📊 Stats &amp; Trait:</span> ${cls.wormStatsDesc}</div>
                  <div><span class="text-orange-300 font-black uppercase text-[10px]">🐉 Dragon Boost:</span> ${cls.dragonStatsDesc}</div>
                </div>

                <div class="rounded-xl bg-indigo-950/65 border border-sky-400/45 px-3 py-2 text-xs font-bold text-sky-50 leading-snug">
                  <span class="text-[10px] font-black uppercase tracking-wide text-sky-300">${cls.passiveIcon} ${cls.passiveLabel}:</span> ${cls.passiveDesc}
                </div>
              </div>
            </div>

            <div class="rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/15 border border-amber-300/50 px-3 py-2 text-xs font-bold text-amber-50 leading-snug space-y-1">
              <div class="flex flex-wrap items-center justify-between gap-1">
                <span class="text-[11px] font-black uppercase tracking-wide text-amber-300">✨ ${cls.blessingName}</span>
                <span class="px-2 py-0.2 rounded-full bg-sky-400/25 border border-sky-300/50 text-[10px] font-black text-sky-200">🎯 ${cls.conditionLabel}</span>
              </div>
              <div>${cls.blessingStatsDesc}</div>
              <div class="text-yellow-200"><span class="font-black uppercase text-[10px]">⬆️ Skill Upgrade:</span> ${cls.blessingPassiveDesc}</div>
            </div>
            `}
        `;
        card.addEventListener('click', () => selectPendingClass(cls.id));
        card.addEventListener('dblclick', () => {
          selectPendingClass(cls.id);
          openPantheonSelectionModal();
        });
        grid.appendChild(card);
      });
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
        sum.innerHTML = `<span class="text-base text-amber-300 font-display font-bold">${cls.icon} ${cls.name}</span> <span class="text-emerald-200 font-extrabold">— ${cls.briefCore || cls.baseDesc}</span> <span class="text-[11px] text-sky-300 font-bold">(Double-click any class to launch fast!)</span>`;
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
        const synergy = getPantheonClassSynergyHint(cls.id, god);
        const wrap = document.createElement('div');
        wrap.className = 'god-card-wrap animate-god-card h-full';
        wrap.style.animationDelay = `${80 + idx * 105}ms`;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `god-card-hover w-full h-full rounded-3xl border-[3px] ${god.border} bg-gradient-to-b ${god.gradient} p-4 sm:p-5 flex flex-col items-center justify-between gap-2.5 cursor-pointer text-center`;
        card.innerHTML = `
          <div class="w-full flex items-center justify-between text-[10px] font-black uppercase text-amber-200/85">
            <span>🏛️ Pantheon</span>
            <span>Choice #${idx + 1}</span>
          </div>
          <div class="god-card-icon w-16 h-16 rounded-full bg-white/12 border-2 ${god.border} flex items-center justify-center text-4xl shadow-inner">
            ${god.icon}
          </div>
          <div>
            <div class="font-display font-bold text-xl text-yellow-200 leading-tight">${god.name}</div>
            <div class="text-[11px] font-black uppercase tracking-wide text-sky-300 mt-0.5">${god.title}</div>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-1">${buildPantheonStatPills(god.effects)}</div>
          ${synergy ? `<div class="w-full rounded-xl bg-emerald-500/20 border border-emerald-300/60 px-2.5 py-1 text-[11px] font-black text-emerald-200">${synergy}</div>` : ''}
          <div class="w-full rounded-2xl bg-black/35 border border-white/15 p-2.5 text-xs font-bold text-white/95 leading-snug">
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
      const pctProg = cls ? Math.min(100, (Math.floor(runBuildState.progress) / Math.max(1, cls.conditionTarget)) * 100) : 0;
      const clsHtml = cls ? `
        <div class="rounded-2xl border-2 ${cls.themeBorder} bg-gradient-to-br ${cls.themeBg} p-3.5">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-10 h-10 rounded-xl bg-white/10 border ${cls.themeBorder} flex items-center justify-center text-2xl shrink-0">${cls.icon}</span>
              <div class="min-w-0">
                <div class="font-display font-bold text-base text-white leading-tight truncate">${cls.name}</div>
                <div class="text-[10px] font-black uppercase ${cls.accentText}">${cls.archetype}</div>
              </div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black shrink-0 ${runBuildState.blessingUnlocked ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-sky-200'}">
              ${runBuildState.blessingUnlocked ? '✨ ASCENDED' : `🎯 ${Math.min(cls.conditionTarget, Math.floor(runBuildState.progress))}/${cls.conditionTarget}`}
            </span>
          </div>
          <div class="w-full h-1.5 bg-black/40 rounded-full overflow-hidden mb-2">
            <div class="h-full ${runBuildState.blessingUnlocked ? 'bg-amber-300' : 'bg-gradient-to-r from-amber-400 to-rose-500'}" style="width:${runBuildState.blessingUnlocked ? 100 : pctProg}%"></div>
          </div>
          <div class="space-y-1 text-[11px] font-bold leading-snug">
            <div class="text-emerald-200">⚡ <b>Playstyle:</b> ${cls.briefCore || cls.wormStatsDesc}</div>
            <div class="text-sky-200">${cls.passiveIcon} <b>${cls.passiveLabel}:</b> ${runBuildState.blessingUnlocked ? cls.blessingPassiveDesc : (cls.briefSkill || cls.passiveDesc)}</div>
            <div class="text-amber-200">✨ <b>${cls.blessingName}</b> (${cls.conditionLabel}): ${cls.briefAscend || cls.blessingStatsDesc}</div>
          </div>
        </div>
      ` : '';
      const godHtml = god ? `
        <div class="rounded-2xl border-2 ${god.border} bg-gradient-to-br ${god.gradient} p-3.5 flex flex-col justify-between gap-2">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-10 h-10 rounded-xl bg-white/10 border ${god.border} flex items-center justify-center text-2xl shrink-0">${god.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-base text-yellow-200 leading-tight truncate">${god.name}</div>
                  <div class="text-[10px] font-black uppercase text-sky-300">${god.title}</div>
                </div>
              </div>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-yellow-300 text-slate-950 shrink-0">ACTIVE GOD</span>
            </div>
            <div class="flex flex-wrap gap-1 mb-1.5">${buildPantheonStatPills(god.effects)}</div>
          </div>
          <div class="text-xs font-bold text-white/95 leading-snug bg-black/30 rounded-xl px-2.5 py-1.5">${god.desc}</div>
        </div>
      ` : '';
      activeEl.innerHTML = clsHtml + godHtml;

      const isClasses = runBuildState.codexTab === 'classes';
      if (tabCls && tabGod) {
        tabCls.className = isClasses
          ? 'px-4 py-1.5 rounded-xl text-xs font-black border-2 border-amber-300 bg-amber-400 text-slate-950'
          : 'px-4 py-1.5 rounded-xl text-xs font-black border border-white/25 bg-white/10 text-sky-200';
        tabGod.className = !isClasses
          ? 'px-4 py-1.5 rounded-xl text-xs font-black border-2 border-amber-300 bg-amber-400 text-slate-950'
          : 'px-4 py-1.5 rounded-xl text-xs font-black border border-white/25 bg-white/10 text-sky-200';
      }

      if (isClasses) {
        gridEl.className = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 text-left';
        gridEl.innerHTML = CLASS_CATALOG.map((c) => `
          <div class="rounded-2xl border-2 ${c.id === runBuildState.classId ? 'border-yellow-300 ring-2 ring-yellow-300/50' : c.themeBorder} bg-gradient-to-b ${c.themeBg} p-3 flex flex-col justify-between gap-1.5">
            <div>
              <div class="flex items-center gap-2 mb-1.5">
                <span class="w-9 h-9 rounded-xl bg-white/10 border ${c.themeBorder} flex items-center justify-center text-xl shrink-0">${c.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-sm text-white leading-tight truncate">${c.name}</div>
                  <div class="text-[10px] font-black uppercase ${c.accentText} truncate">${c.archetype}</div>
                </div>
              </div>
              <div class="text-[11px] font-bold text-slate-100 leading-snug bg-black/30 rounded-xl p-2 space-y-1">
                <div><span class="text-emerald-300 font-black">⚡ Core:</span> ${c.briefCore || c.baseDesc}</div>
                <div><span class="text-sky-300 font-black">${c.passiveIcon} ${c.passiveLabel}:</span> ${c.briefSkill || c.passiveDesc}</div>
              </div>
            </div>
            <div class="text-[11px] font-bold text-amber-100 leading-snug bg-amber-500/15 rounded-xl p-2 border border-amber-300/30">
              <span class="text-amber-300 font-black">✨ Ascend:</span> ${c.briefAscend || c.blessingDesc}
            </div>
          </div>
        `).join('');
      } else {
        gridEl.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-left';
        gridEl.innerHTML = PANTHEON_CATALOG.map((g) => `
          <div class="rounded-2xl border-2 ${g.id === runBuildState.pantheonId ? 'border-yellow-300 ring-2 ring-yellow-300/50' : g.border} bg-gradient-to-b ${g.gradient} p-3 flex flex-col justify-between gap-1.5">
            <div>
              <div class="flex items-center gap-2 mb-1.5">
                <span class="w-9 h-9 rounded-xl bg-white/10 border ${g.border} flex items-center justify-center text-xl shrink-0">${g.icon}</span>
                <div class="min-w-0">
                  <div class="font-display font-bold text-sm text-yellow-200 leading-tight truncate">${g.name}</div>
                  <div class="text-[10px] font-black uppercase text-sky-300 truncate">${g.title}</div>
                </div>
              </div>
              <div class="flex flex-wrap gap-1 mb-1.5">${buildPantheonStatPills(g.effects)}</div>
            </div>
            <div class="text-[11px] font-bold text-white/95 leading-snug bg-black/30 rounded-xl p-2">${g.desc}</div>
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


