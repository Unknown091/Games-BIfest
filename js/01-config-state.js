    'use strict';

    /* =========================================================================
       1. CONSTANTS & BALANCING
       ========================================================================= */
    const SOLO_WORLD_HALF = 128;        // Solo: 256x256 (~1.7x area) spacious playfield
    let WORLD_HALF = SOLO_WORLD_HALF;   // Scales up to 352x352 (3.2x area) / 392x392 (4.0x area) in Co-op!
    const GACHA_COST = 5;
    const BASE_DRAGON_CHANCE = 0.01;    // 1.0% starting Dragon chance at Level 1
    const LEVEL_DRAGON_BONUS = 0.0008;  // +0.08% Dragon chance per Player Level up
    const PITY_SPINS = 100;
    const GEM_PITY_PULLS = 80;          // 100% guaranteed Dragon on Gem Pull #80 (800 Gems!)
    const HIDDEN_MIN_DRAGON_PULL = 30;  // Silent guard: first 30 Gem pulls cannot roll Dragon
    const DRAGON_VS_ENEMY_DMG_MULT = 0.13; // Dragon Fireballs deal 17% damage to non-boss enemies (keeps late-game hordes dangerous!)
    const DRAGON_BASE_COLLISION_DMG = 15;  // Rebalanced Dragon collision damage (nerfed 22 -> 15 so flight alone doesn't melt bosses)
    const DRAGON_BASE_MAX_HP = 460;        // Balanced 460 Base Dragon HP (scales to ~620-850 HP with Gear, Pets & Artifacts)
    const DRAGON_SMALL_COIN_HEAL = 0.70;   // -25% Coin Heal (was 0.94) — encourages [Z] Nature Rest!
    const DRAGON_BIG_COIN_HEAL = 2.81;      // -25% Big Coin Heal (was 3.75)
    const DRAGON_DIAMOND_HEAL = 1.41;       // -25% Gem/Diamond Heal (was 1.88)
    const DRAGON_REST_BASE_CD = 1.0;       // [Z] Nature's Respite Release Cooldown (1.0s after releasing Z)
    const DRAGON_REST_RELEASE_CD = 1.0;    // Cooldown applied when releasing Hold-[Z]
    const DRAGON_REST_TICK_SEC = 1.0;      // 1 balanced heal tick per full second held rooted
    const DRAGON_REST_DURATION = 1.0;
    const BOSS_DAMAGE_BUFF_MULT = 1.76;    // -20% Boss Damage across Solo, Co-op & Extreme (was 2.20)
    const BOSS_DRAGON_DMG_RESIST = 0.40;   // Balanced 40% Titan Scales / Arcane Ward resist (was 0.46)
    const ENEMY_ATTACK_SPEED_MULT = 1.66;  // +15% faster enemy attack & skill tempo to match buffed classes & sets
    const WORM_PHASE_ENEMY_SPEED_MULT = 1.27; // Rebalanced Worm-phase enemy pressure (+15% overall feel)
    const WORM_PHASE_AGGRO_BONUS = 6.5;    // +4.0m enemy aggro awareness while still a Worm
    const WITCH_PHASE3_MAP_DMG_RED = 0.28; // Witch Phase 3 grants all map enemies 28% DMG Reduction
    const DRAGON_BREATH_BASE_CD = 16.0;    // [Q] Solaris Cataclysm Breath base cooldown
    const DRAGON_ROAR_BASE_CD = 12.0;      // [E] Sovereign Roar base cooldown
    const DRAGON_ELEMENT_BASE_CDS = {      // [R] Dragon-Only Elemental Active Skill base cooldowns
      fire: 18.0,
      water: 16.0,
      earth: 17.0,
      wind: 18.0,
      lightning: 17.0,
      darkness: 20.0,                      // Apex Dragon-Only: Singularity Cataclysm [R]
      light: 19.0,                         // Apex Dragon-Only: Seraphim Judgment [R]
      galaxy: 22.0                         // Transcendent Galaxy Dragon-Only: Supernova Big Bang [R]
    };
    let DRAGON_BATTLE_MAX_ENEMIES = 14;    // Scales in Co-op while keeping smooth FPS!
    const MAX_BOSS_SUMMON_SPECIALS = 6;    // Controlled Special escort cap (prevents overwhelming lag)
    const MAX_WITCH_SUMMON_SPIRITS = 6;    // Controlled Witch Spirit summon cap (smooth FPS)
    const MAX_PARTICLES = 135;             // Optimized particle cap for silky-smooth 60 FPS
    const MAX_RINGS = 12;                  // Optimized shockwave ring cap
    const MAX_FLOATING_POPUPS = 14;        // Optimized DOM floating popup cap
    const BOSS_DMG_RED_CAP = 0.38;         // Max DMG Reduction vs Final Bosses (keeps Dragon HP precious!)
    const BOSS_HIT_INVULN_BASE = 0.44;     // Balanced 0.44s post-hit invuln vs Bosses (prevents 3-boss frame-traps)
    const BOSS_MAGNET_JAM_MULT = 0.38;     // Final Boss aura jams Coin Magnet by 62% (fly for coins!)
    const GEM_PULL_1_COST = 10;
    const GEM_PULL_10_COST = 100;
    const MINUS_COIN_LIMIT = 30.0;      // 30 seconds in debt => Game Over
    const INSTANT_BANKRUPTCY_COINS = -50; // Reaching -50 coins or below => Instant Game Over
    const BAILOUT_COOLDOWN = 20.0;      // 20 seconds cooldown on emergency bailout
    let MAX_ENEMIES = 28;               // Scales up in Co-op (up to 64 on the 4x Giant Arena!)
    let MAX_SPIRIT_ENEMIES = 4;         // Scales up in Co-op (up to 10 Elemental Spirits!)
    const SPIRIT_SPAWN_CHANCE = 0.016;  // Steady Spirit spawn rate until 4 are active
    const SPIRIT_TYPES = ['spirit_fire', 'spirit_water', 'spirit_wind', 'spirit_earth', 'spirit_lightning'];

    function isSpiritEnemyType(type) {
      return SPIRIT_TYPES.includes(type);
    }
    const MAX_PHANTOM_CLONES = 2;       // Max 2 weaker Strong Blue clones alive at once
    let TARGET_REGULAR_ENEMIES = 18;    // Scales up in Co-op!
    const ENEMY_SPAWN_CHANCE = 0.062;   // Balanced frequent spawns
    const ENEMY_ARMOR_CHANCE = 0.48;    // 38% chance to spawn wearing Iron Armor (-20% dmg taken)
    const ENEMY_ARMOR_MITIGATION = 0.75;// 20% damage reduction when armored
    const ENEMY_LEVEL_MIN_OFFSET = 3;   // Lower bound = max(1, playerLv - 3)
    const ENEMY_LEVEL_MAX_OFFSET = 4;   // Normal upper bound = playerLv + 4
    const OVERLEVEL_SPAWN_CHANCE = 0.13;// 8% chance for Overleveled Apex enemy (+10 to +13 Lv, unlocked at Lv.3+)
    const ENEMY_ELITE_CHANCE = 0.34;    // 22% equal chance on ALL enemies for 1 of 8 Elite Skills (Medium difficulty!)
    const WORLD_EVENT_INTERVAL = 90.0;  // World Event triggers every 90 seconds!
    const WORLD_EVENT_DURATION = 30.0;  // Each World Event lasts 30 seconds!
    let TARGET_COINS = 72;
    let TARGET_BIG_COINS = 9;
    let TARGET_MAP_DIAMONDS = 3;        // Spawnable Blue Diamonds on map (rarer than Big Coins!)
    let TARGET_POWERUPS = 6;

    // Dynamic Solo vs 2-4P Co-op Arena & Density Scaler (3.0x - 4.0x Bigger Map in Co-op!)
    function getCoopScaleConfig(playerCount = 1) {
      const n = Math.max(1, Math.min(4, Math.floor(Number(playerCount) || 1)));
      if (n <= 1) {
        return {
          players: 1,
          worldHalf: 128,
          areaLabel: '1.5× (256×256)',
          maxEnemies: 28,
          targetRegularEnemies: 18,
          dragonBattleMaxEnemies: 18,
          maxSpirits: 4,
          targetCoins: 72,
          targetBigCoins: 9,
          targetMapDiamonds: 3,
          targetPowerups: 7,
          bossHpMult: 1.0,
          enemyHpMult: 1.0
        };
      }
      if (n === 2) {
        return {
          players: 2,
          worldHalf: 196,          // 392x392 Giant Co-op Arena!
          areaLabel: '2.4× (392×392)',
          maxEnemies: 48,
          targetRegularEnemies: 32,
          dragonBattleMaxEnemies: 26,
          maxSpirits: 7,
          targetCoins: 145,
          targetBigCoins: 18,
          targetMapDiamonds: 6,
          targetPowerups: 13,
          bossHpMult: 2.05,
          enemyHpMult: 1.55
        };
      }
      if (n === 3) {
        return {
          players: 3,
          worldHalf: 214,          // 428x428 Giant Co-op Arena!
          areaLabel: '2.8× (428×428)',
          maxEnemies: 60,
          targetRegularEnemies: 40,
          dragonBattleMaxEnemies: 32,
          maxSpirits: 9,
          targetCoins: 180,
          targetBigCoins: 22,
          targetMapDiamonds: 8,
          targetPowerups: 16,
          bossHpMult: 2.85,
          enemyHpMult: 1.90
        };
      }
      return {
        players: 4,
        worldHalf: 230,            // 460x460 Giant Co-op Arena!
        areaLabel: '3.2× (460×460)',
        maxEnemies: 72,
        targetRegularEnemies: 48,
        dragonBattleMaxEnemies: 38,
        maxSpirits: 11,
        targetCoins: 215,
        targetBigCoins: 27,
        targetMapDiamonds: 10,
        targetPowerups: 20,
        bossHpMult: 3.65,
        enemyHpMult: 2.25
      };
    }

    function getActiveCoopPlayerCount() {
      if (typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.runLaunched) {
        return Math.max(2, window.CoopMultiplayer.playerOrder.length || 2);
      }
      return 1;
    }

    // Extreme Mode Constants & Helpers (Zero Safety Net, Tactical Healing, Zero Grace Period & Apex Bosses!)
    const EXTREME_MINUS_COIN_LIMIT = 15.0;          // 15s Debt Timer instead of 30s!
    const EXTREME_INSTANT_BANKRUPTCY_COINS = -25;   // Instant Bankruptcy at -25 coins instead of -50!
    const EXTREME_WORLD_EVENT_INTERVAL = 55.0;      // World Events strike every 55s instead of 90s!
    const EXTREME_DRAGON_BASE_MAX_HP = 400;         // Tighter 400 Base Dragon HP (vs 460)!
    const EXTREME_DRAGON_SMALL_COIN_HEAL = 0.29;     // -25% Extreme Coin Heal (was 0.38)
    const EXTREME_DRAGON_BIG_COIN_HEAL = 1.41;       // -25% Extreme Big Coin Heal (was 1.88)
    const EXTREME_DRAGON_DIAMOND_HEAL = 0.70;       // -25% Extreme Gem/Diamond Heal (was 0.94)

    function isExtremeMode() {
      if (
        typeof window !== 'undefined' &&
        window.CoopMultiplayer &&
        window.CoopMultiplayer.isCoop &&
        !window.CoopMultiplayer.isHost &&
        typeof window.CoopMultiplayer.syncedExtremeMode === 'boolean'
      ) {
        return window.CoopMultiplayer.syncedExtremeMode;
      }
      return Boolean(typeof gameState !== 'undefined' && gameState.extremeMode);
    }

    function getEffectiveMinusCoinLimit() {
      return isExtremeMode() ? EXTREME_MINUS_COIN_LIMIT : MINUS_COIN_LIMIT;
    }

    function getEffectiveBankruptcyCoins() {
      return isExtremeMode() ? EXTREME_INSTANT_BANKRUPTCY_COINS : INSTANT_BANKRUPTCY_COINS;
    }

    function getEffectiveWorldEventInterval() {
      return isExtremeMode() ? EXTREME_WORLD_EVENT_INTERVAL : WORLD_EVENT_INTERVAL;
    }

    function getEffectiveDragonBaseMaxHp() {
      return isExtremeMode() ? EXTREME_DRAGON_BASE_MAX_HP : DRAGON_BASE_MAX_HP;
    }

    function getEffectiveDragonCoinHeals() {
      return isExtremeMode()
        ? { small: EXTREME_DRAGON_SMALL_COIN_HEAL, big: EXTREME_DRAGON_BIG_COIN_HEAL, diamond: EXTREME_DRAGON_DIAMOND_HEAL }
        : { small: DRAGON_SMALL_COIN_HEAL, big: DRAGON_BIG_COIN_HEAL, diamond: DRAGON_DIAMOND_HEAL };
    }

    // Mode Challenge Tuning (-20% Rebalance across Solo, Co-op & Extreme Mode!)
    function getModeDifficultyMultipliers() {
      const isCoopRun = getActiveCoopPlayerCount() >= 2;
      const isExt = isExtremeMode();
      const base = isCoopRun
        ? {
            isCoop: true,
            enemyHpMult: 2.12,    // -20% Co-op Raid Enemy HP (was 2.65)
            enemyDmgMult: 2.08,   // -20% Co-op Raid Enemy DMG (was 2.60)
            enemySpeedMult: 1.27, // -20% excess Co-op pursuit speed (was 1.34)
            enemyTempoMult: 1.26, // -20% Co-op skill cadence (was 1.58)
            bossHpMult: 1.77,     // -15% Co-op Boss HP (was 2.08)
            bossDmgMult: 1.67     // -15% Co-op Boss DMG (was 1.96)
          }
        : {
            isCoop: false,
            enemyHpMult: 1.76,    // -20% Solo Enemy HP (was 2.20)
            enemyDmgMult: 1.76,   // -20% Solo Enemy DMG (was 2.20)
            enemySpeedMult: 1.23, // -20% excess Solo speed (was 1.29)
            enemyTempoMult: 1.18, // -20% Solo enemy skill cadence (was 1.48)
            bossHpMult: 1.46,     // -15% Solo Final Boss HP (was 1.72)
            bossDmgMult: 1.43     // -15% Solo Final Boss DMG (was 1.68)
          };
      if (isExt) {
        // Extreme Mode inherits the exact -20% base reduction across Solo & Co-op Extreme!
        return {
          isCoop: base.isCoop,
          isExtreme: true,
          enemyHpMult: Number((base.enemyHpMult * 1.58).toFixed(3)),
          enemyDmgMult: Number((base.enemyDmgMult * 1.58).toFixed(3)),
          enemySpeedMult: Number((base.enemySpeedMult * 1.15).toFixed(3)),
          enemyTempoMult: Number((base.enemyTempoMult * 1.25).toFixed(3)),
          bossHpMult: Number((base.bossHpMult * 1.58).toFixed(3)),
          bossDmgMult: Number((base.bossDmgMult * 1.48).toFixed(3))
        };
      }
      return Object.assign({ isExtreme: false }, base);
    }

    function applyArenaScaleConfig(playerCount = 1) {
      const cfg = getCoopScaleConfig(playerCount);
      WORLD_HALF = cfg.worldHalf;
      MAX_ENEMIES = cfg.maxEnemies;
      TARGET_REGULAR_ENEMIES = cfg.targetRegularEnemies;
      DRAGON_BATTLE_MAX_ENEMIES = cfg.dragonBattleMaxEnemies;
      MAX_SPIRIT_ENEMIES = cfg.maxSpirits;
      TARGET_COINS = cfg.targetCoins;
      TARGET_BIG_COINS = cfg.targetBigCoins;
      TARGET_MAP_DIAMONDS = cfg.targetMapDiamonds || 3;
      TARGET_POWERUPS = cfg.targetPowerups;
      return cfg;
    }

    // 30 Pure-Cosmetic Victory Trophy Gems across 12 Prestige Tiers (Ultra-Rare down to 0.02% = 1 in 5,000!)
    // Exact drop rate sum = 100.00% | Preserves all 10 original IDs for existing saves!
    const VICTORY_TROPHY_GEMS = [
      // TIER 1: COMMON (3 Gems • 40.00% Total)
      {
        id: 'trophy_quartz', tier: 1, rarity: 'Common', name: 'Meadow Quartz', chance: 15.0, shape: 'pear',
        colorMain: '#4ade80', colorLight: '#dcfce7', colorDark: '#166534', glowHex: '#86efac',
        badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300', cardBorder: 'border-emerald-300',
        lore: 'Crystallized morning dew from the grassy meadow where every cursed king begins.'
      },
      {
        id: 'trophy_cloverstone', tier: 1, rarity: 'Common', name: 'Clover Peridot', chance: 13.5, shape: 'pebble',
        colorMain: '#84cc16', colorLight: '#ecfccb', colorDark: '#3f6212', glowHex: '#bef264',
        badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300', cardBorder: 'border-emerald-300',
        lore: 'A humble four-leaf pebble whispered to bless reckless gamblers with tiny luck.'
      },
      {
        id: 'trophy_dewdrop', tier: 1, rarity: 'Common', name: 'Dewdrop Agate', chance: 11.5, shape: 'teardrop',
        colorMain: '#2dd4bf', colorLight: '#ccfbf1', colorDark: '#115e59', glowHex: '#5eead4',
        badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300', cardBorder: 'border-emerald-300',
        lore: 'Formed from a single tear shed beneath the stormy sky after the throne fell.'
      },

      // TIER 2: UNCOMMON (3 Gems • 24.00% Total)
      {
        id: 'trophy_amber', tier: 2, rarity: 'Uncommon', name: 'Amber Sunstone', chance: 9.5, shape: 'oval',
        colorMain: '#f59e0b', colorLight: '#fef3c7', colorDark: '#92400e', glowHex: '#fcd34d',
        badgeCls: 'bg-amber-100 text-amber-800 border-amber-300', cardBorder: 'border-amber-300',
        lore: 'Traps a warm golden spark from the very first coin you ever chased.'
      },
      {
        id: 'trophy_citrine', tier: 2, rarity: 'Uncommon', name: 'Honey Citrine', chance: 8.0, shape: 'hex',
        colorMain: '#eab308', colorLight: '#fef9c3', colorDark: '#854d0e', glowHex: '#fde047',
        badgeCls: 'bg-amber-100 text-amber-800 border-amber-300', cardBorder: 'border-amber-300',
        lore: 'Warm golden resin polished by the endless clinking of roulette chips.'
      },
      {
        id: 'trophy_mossjade', tier: 2, rarity: 'Uncommon', name: 'Moss Aventurine', chance: 6.5, shape: 'shield',
        colorMain: '#10b981', colorLight: '#d1fae5', colorDark: '#065f46', glowHex: '#34d399',
        badgeCls: 'bg-amber-100 text-amber-800 border-amber-300', cardBorder: 'border-amber-300',
        lore: 'A resilient forest-green charm carried by worms who survived the first ambush.'
      },

      // TIER 3: FINE (3 Gems • 14.50% Total)
      {
        id: 'trophy_cobalt', tier: 3, rarity: 'Fine', name: 'Cobalt Waveguard', chance: 5.8, shape: 'cushion',
        colorMain: '#0ea5e9', colorLight: '#e0f2fe', colorDark: '#075985', glowHex: '#38bdf8',
        badgeCls: 'bg-sky-100 text-sky-800 border-sky-300', cardBorder: 'border-sky-300',
        lore: 'Polished smooth by surging tides beneath the sunlit meadow hills.'
      },
      {
        id: 'trophy_aquamarine', tier: 3, rarity: 'Fine', name: 'Frost Aquamarine', chance: 4.8, shape: 'kite',
        colorMain: '#06b6d4', colorLight: '#cffafe', colorDark: '#155e75', glowHex: '#22d3ee',
        badgeCls: 'bg-sky-100 text-sky-800 border-sky-300', cardBorder: 'border-sky-300',
        lore: 'Cold as midnight ice; hums softly whenever a Frostbound Elite draws near.'
      },
      {
        id: 'trophy_coral', tier: 3, rarity: 'Fine', name: 'Reef Coralite', chance: 3.9, shape: 'trillion',
        colorMain: '#fb7185', colorLight: '#ffe4e6', colorDark: '#9f1239', glowHex: '#fda4af',
        badgeCls: 'bg-sky-100 text-sky-800 border-sky-300', cardBorder: 'border-sky-300',
        lore: 'Rosy sea-carved crystal honoring the Tidecaller spirits of the meadow.'
      },

      // TIER 4: RARE (3 Gems • 9.00% Total)
      {
        id: 'trophy_amethyst', tier: 4, rarity: 'Rare', name: 'Amethyst Hexcore', chance: 3.6, shape: 'marquise',
        colorMain: '#a855f7', colorLight: '#f3e8ff', colorDark: '#581c87', glowHex: '#c084fc',
        badgeCls: 'bg-purple-100 text-purple-800 border-purple-300', cardBorder: 'border-purple-400',
        lore: 'A resonant arcane shard left behind by the Crimson Witch.'
      },
      {
        id: 'trophy_garnet', tier: 4, rarity: 'Rare', name: 'Velvet Garnet', chance: 3.0, shape: 'radiant',
        colorMain: '#be123c', colorLight: '#fecdd3', colorDark: '#4c0519', glowHex: '#fb7185',
        badgeCls: 'bg-purple-100 text-purple-800 border-purple-300', cardBorder: 'border-purple-400',
        lore: 'Deep wine-red jewel salvaged from the torn velvet of the fallen King’s robe.'
      },
      {
        id: 'trophy_moonstone', tier: 4, rarity: 'Rare', name: 'Mist Moonstone', chance: 2.4, shape: 'crescent',
        colorMain: '#818cf8', colorLight: '#e0e7ff', colorDark: '#312e81', glowHex: '#a5b4fc',
        badgeCls: 'bg-purple-100 text-purple-800 border-purple-300', cardBorder: 'border-purple-400',
        lore: 'Shimmers like pale moonlight over the cursed crescent die.'
      },

      // TIER 5: SUPERIOR (3 Gems • 5.20% Total)
      {
        id: 'trophy_ruby', tier: 5, rarity: 'Superior', name: 'Crimson Emberheart', chance: 2.1, shape: 'heart',
        colorMain: '#f43f5e', colorLight: '#ffe4e6', colorDark: '#881337', glowHex: '#fb7185',
        badgeCls: 'bg-rose-100 text-rose-800 border-rose-300', cardBorder: 'border-rose-400',
        lore: 'Beats softly with the searing pulse of a newly awakened Dragon.'
      },
      {
        id: 'trophy_peridot_flame', tier: 5, rarity: 'Superior', name: 'Solar Flame-Spinel', chance: 1.7, shape: 'diamond',
        colorMain: '#f97316', colorLight: '#ffedd5', colorDark: '#9a3412', glowHex: '#fb923c',
        badgeCls: 'bg-rose-100 text-rose-800 border-rose-300', cardBorder: 'border-rose-400',
        lore: 'Forged in the scorching aftermath of Solaris Cataclysm Breath.'
      },
      {
        id: 'trophy_lapis', tier: 5, rarity: 'Superior', name: 'Sovereign Lapis', chance: 1.4, shape: 'shield',
        colorMain: '#2563eb', colorLight: '#dbeafe', colorDark: '#1e3a8a', glowHex: '#60a5fa',
        badgeCls: 'bg-rose-100 text-rose-800 border-rose-300', cardBorder: 'border-rose-400',
        lore: 'Gold-flecked royal stone inlaid into the gates of the reclaimed palace.'
      },

      // TIER 6: EPIC (3 Gems • 3.30% Total)
      {
        id: 'trophy_jade', tier: 6, rarity: 'Epic', name: 'Atomic Kaiju Jade', chance: 1.35, shape: 'emerald',
        colorMain: '#14b8a6', colorLight: '#ccfbf1', colorDark: '#115e59', glowHex: '#2dd4bf',
        badgeCls: 'bg-teal-100 text-teal-900 border-teal-400', cardBorder: 'border-teal-400',
        lore: 'Carved from the luminous atomic dorsal spine of a fallen Titan.'
      },
      {
        id: 'trophy_tourmaline', tier: 6, rarity: 'Epic', name: 'Storm Tourmaline', chance: 1.10, shape: 'kite',
        colorMain: '#10b981', colorLight: '#fef08a', colorDark: '#064e3b', glowHex: '#34d399',
        badgeCls: 'bg-teal-100 text-teal-900 border-teal-400', cardBorder: 'border-teal-400',
        lore: 'Crackles with emerald wind-shear born inside a raging Tempest Tornado.'
      },
      {
        id: 'trophy_onyx', tier: 6, rarity: 'Epic', name: 'Nightblade Onyx', chance: 0.85, shape: 'hex',
        colorMain: '#334155', colorLight: '#fda4af', colorDark: '#020617', glowHex: '#f43f5e',
        badgeCls: 'bg-teal-100 text-teal-900 border-teal-400', cardBorder: 'border-teal-400',
        lore: 'Pitch-black obsidian edge stolen from a fallen Dread-Knight captain.'
      },

      // TIER 7: ANCIENT (3 Gems • 2.00% Total)
      {
        id: 'trophy_topaz', tier: 7, rarity: 'Ancient', name: 'Stormgold Topaz', chance: 0.82, shape: 'octagon',
        colorMain: '#eab308', colorLight: '#fef9c3', colorDark: '#713f12', glowHex: '#fde047',
        badgeCls: 'bg-yellow-100 text-yellow-900 border-yellow-400', cardBorder: 'border-yellow-400',
        lore: 'Crackles silently with three-headed thunder from above the storm clouds.'
      },
      {
        id: 'trophy_bloodstone', tier: 7, rarity: 'Ancient', name: 'Bloodmoon Alexandrite', chance: 0.65, shape: 'lotus',
        colorMain: '#dc2626', colorLight: '#fde047', colorDark: '#450a0a', glowHex: '#f87171',
        badgeCls: 'bg-yellow-100 text-yellow-900 border-yellow-400', cardBorder: 'border-yellow-400',
        lore: 'Shifts from emerald to crimson under the Blood Moon Eclipse.'
      },
      {
        id: 'trophy_celestite', tier: 7, rarity: 'Ancient', name: 'Skybreaker Celestite', chance: 0.53, shape: 'prism',
        colorMain: '#38bdf8', colorLight: '#ffffff', colorDark: '#1e3a8a', glowHex: '#7dd3fc',
        badgeCls: 'bg-yellow-100 text-yellow-900 border-yellow-400', cardBorder: 'border-yellow-400',
        lore: 'A weightless sky-shard fallen from the golden Pantheon heavens.'
      },

      // TIER 8: LEGENDARY (3 Gems • 1.15% Total)
      {
        id: 'trophy_eclipse', tier: 8, rarity: 'Legendary', name: 'Obsidian Eclipse Opal', chance: 0.48, shape: 'star',
        colorMain: '#7e22ce', colorLight: '#f43f5e', colorDark: '#09090b', glowHex: '#e879f9',
        badgeCls: 'bg-fuchsia-100 text-fuchsia-950 border-fuchsia-400', cardBorder: 'border-fuchsia-500',
        lore: 'A razor-cut eclipse stone that drinks starlight and bleeds nebula fire.'
      },
      {
        id: 'trophy_phoenix', tier: 8, rarity: 'Legendary', name: 'Phoenix Sunfire Ruby', chance: 0.38, shape: 'nova',
        colorMain: '#ea580c', colorLight: '#fef08a', colorDark: '#7c2d12', glowHex: '#fb923c',
        badgeCls: 'bg-fuchsia-100 text-fuchsia-950 border-fuchsia-400', cardBorder: 'border-fuchsia-500',
        lore: 'Burns forever without ash — the blazing rebirth of a fallen monarch.'
      },
      {
        id: 'trophy_leviathan', tier: 8, rarity: 'Legendary', name: 'Abyssal Leviathan Sapphire', chance: 0.29, shape: 'teardrop',
        colorMain: '#1d4ed8', colorLight: '#67e8f9', colorDark: '#020617', glowHex: '#38bdf8',
        badgeCls: 'bg-fuchsia-100 text-fuchsia-950 border-fuchsia-400', cardBorder: 'border-fuchsia-500',
        lore: 'Condenses an entire abyssal ocean into one blinding royal tear.'
      },

      // TIER 9: MYTHIC (2 Gems • 0.50% Total — 1 in 333 / 1 in 500!)
      {
        id: 'trophy_seraphim', tier: 9, rarity: 'Mythic', name: 'Seraphim Astral Diamond', chance: 0.30, shape: 'crown',
        colorMain: '#f8fafc', colorLight: '#fef08a', colorDark: '#0284c7', glowHex: '#fef08a',
        badgeCls: 'bg-gradient-to-r from-amber-200 via-yellow-100 to-sky-200 text-slate-900 border-amber-400', cardBorder: 'border-amber-400',
        lore: '1 in 333. Radiates six-winged celestial light; only relentless Dragon Slayers behold it.'
      },
      {
        id: 'trophy_chronos', tier: 9, rarity: 'Mythic', name: 'Chronos Hourglass Tanzanite', chance: 0.20, shape: 'eclipse',
        colorMain: '#6366f1', colorLight: '#e0e7ff', colorDark: '#1e1b4b', glowHex: '#818cf8',
        badgeCls: 'bg-gradient-to-r from-indigo-200 via-fuchsia-100 to-cyan-200 text-slate-900 border-indigo-400', cardBorder: 'border-indigo-400',
        lore: '1 in 500. Sands of frozen time drift inside — a relic of impossible speedruns.'
      },

      // TIER 10: SOVEREIGN (2 Gems • 0.25% Total — 1 in 667 / 1 in 1,000!)
      {
        id: 'trophy_sovereign', tier: 10, rarity: 'Sovereign', name: 'Eternal Singularity Prism', chance: 0.15, shape: 'singularity',
        colorMain: '#ec4899', colorLight: '#fef08a', colorDark: '#1e1b4b', glowHex: '#f472b6', prismatic: true,
        badgeCls: 'bg-gradient-to-r from-fuchsia-600 via-amber-400 to-cyan-400 text-slate-950 border-yellow-300', cardBorder: 'border-yellow-400',
        lore: '1 in 667. A living crystallized galaxy forged from absolute triumph.'
      },
      {
        id: 'trophy_dragonheart', tier: 10, rarity: 'Sovereign', name: 'Primordial Dragonheart', chance: 0.10, shape: 'lotus',
        colorMain: '#f43f5e', colorLight: '#fef08a', colorDark: '#3b0764', glowHex: '#fde047', prismatic: true,
        badgeCls: 'bg-gradient-to-r from-rose-500 via-amber-300 to-emerald-400 text-slate-950 border-yellow-300', cardBorder: 'border-yellow-400',
        lore: '1 in 1,000. The beating prismatic core of the First Dragon before the curse began.'
      },

      // TIER 11: CELESTIAL (1 Gem • 0.08% — 1 in 1,250!)
      {
        id: 'trophy_gambit_crown', tier: 11, rarity: 'Celestial', name: 'Crown of the Cursed Gambit', chance: 0.08, shape: 'crown',
        colorMain: '#f59e0b', colorLight: '#ffffff', colorDark: '#581c87', glowHex: '#fde047', prismatic: true,
        badgeCls: 'bg-gradient-to-r from-amber-300 via-rose-400 to-purple-500 text-white border-yellow-200', cardBorder: 'border-amber-300',
        lore: '1 in 1,250. The true gilded crown reclaimed from fate itself — radiant beyond mortal gold.'
      },

      // TIER 12: TRANSCENDENT (1 Gem • 0.02% — 1 in 5,000!! ULTIMATE GRAIL!)
      {
        id: 'trophy_omniverse', tier: 12, rarity: 'Transcendent', name: 'Omniverse Infinity Shard', chance: 0.02, shape: 'infinity',
        colorMain: '#ffffff', colorLight: '#fef08a', colorDark: '#09090b', glowHex: '#38bdf8', prismatic: true,
        badgeCls: 'bg-gradient-to-r from-cyan-300 via-white via-fuchsia-400 to-amber-300 text-slate-950 border-white', cardBorder: 'border-cyan-300',
        lore: '1 in 5,000. Beyond Mythic, beyond Sovereign — a one-in-a-lifetime shard of eternity itself.'
      }
    ];

    // Extreme Mode Trophy Table: Eliminates Common/Uncommon (Fine Tier 3+ Guaranteed!) & boosts Epic–Transcendent up to 6.5x!
    const EXTREME_TROPHY_TIER_MULTS = {
      1: 0, 2: 0,
      3: 1.0, 4: 1.6, 5: 2.2, 6: 2.8, 7: 3.5,
      8: 4.5, 9: 5.2, 10: 5.8, 11: 6.0, 12: 6.5
    };

    function rollVictoryTrophyGem(forceExtreme = null) {
      const extreme = forceExtreme !== null ? Boolean(forceExtreme) : isExtremeMode();
      const pool = extreme
        ? VICTORY_TROPHY_GEMS.filter((g) => g.tier >= 3).map((g) => ({
            gem: g,
            weight: g.chance * (EXTREME_TROPHY_TIER_MULTS[g.tier] || 1.0)
          }))
        : VICTORY_TROPHY_GEMS.map((g) => ({ gem: g, weight: g.chance }));

      const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
      let roll = Math.random() * totalWeight;
      for (let i = 0; i < pool.length; i++) {
        roll -= pool[i].weight;
        if (roll <= 0) return pool[i].gem;
      }
      return pool[0].gem;
    }

    // 8 Enemy Elite Modifiers (Equal chance on Basic, Strong, and Special Enemies!)
    const ELITE_MODIFIERS = [
      { id: 'antiburst',  name: 'Anti-Burst',  icon: '🧱', color: 0xf59e0b, hex: '#fbbf24', desc: 'Caps single hits to 24% Max HP' },
      { id: 'mirror',     name: 'Mirror',      icon: '🪞', color: 0xe879f9, hex: '#f0abfc', desc: 'Reflects every 4th hit back at the Worm' },
      { id: 'lifesteal',  name: 'Lifesteal',   icon: '🩸', color: 0xe11d48, hex: '#fb7185', desc: 'Heals 14% Max HP whenever it hits you' },
      { id: 'enraged',    name: 'Enraged',     icon: '🔥', color: 0xf97316, hex: '#fb923c', desc: 'Below 50% HP: +32% Spd, +25% Skills, +20% DMG' },
      { id: 'blinker',    name: 'Blinker',     icon: '⚡', color: 0xa855f7, hex: '#c084fc', desc: 'Teleports near the Worm every 6.5s' },
      { id: 'frostbound', name: 'Frostbound',  icon: '🧊', color: 0x38bdf8, hex: '#7dd3fc', desc: '7.5m chilling aura slows Worm by 22%' },
      { id: 'volatile',   name: 'Volatile',    icon: '💥', color: 0xef4444, hex: '#fca5a5', desc: 'Explodes 1.35s after death (7.2m AoE)' },
      { id: 'bastion',    name: 'Bastion',     icon: '💠', color: 0x06b6d4, hex: '#67e8f9', desc: '26% Max HP regenerating Energy Shield' }
    ];

    // 4 World Events (Triggered every 90s — challenges the player AND buffs the Worm!)
    const WORLD_EVENTS = [
      {
        id: 'blood_moon',
        name: 'Blood Moon Eclipse',
        icon: '🩸',
        skyHex: 0x450a0a,
        fogHex: 0x7f1d1d,
        borderCls: 'border-rose-400',
        bgCls: 'bg-rose-950/92',
        dangerText: '⚠️ Enemies +22% Spd, +25% Skills & 1.65× Elite Rate!',
        blessingText: '✨ Worm +40% All DMG, +15% Crit, 2× Materials & +1 💎/Kill!'
      },
      {
        id: 'thunder_storm',
        name: 'Thunderstruck Overdrive',
        icon: '⚡',
        skyHex: 0x1e3a8a,
        fogHex: 0x1d4ed8,
        borderCls: 'border-sky-300',
        bgCls: 'bg-sky-950/92',
        dangerText: '⚠️ Sky Lightning Strikes target near you & Enemies +15% Spd!',
        blessingText: '✨ Worm +35% Atk Spd, +25% Spd, -35% Hop CD & 20% Stun!'
      },
      {
        id: 'midas_frenzy',
        name: 'Midas Frenzy',
        icon: '💰',
        skyHex: 0x78350f,
        fogHex: 0xb45309,
        borderCls: 'border-amber-300',
        bgCls: 'bg-amber-950/92',
        dangerText: '⚠️ 2 Overleveled Guardians & Enemies deal +15% Coin Damage!',
        blessingText: '✨ Worm 2× Coins, +10 Magnet & Golden Rain (+4 Big, +10 Coins)!'
      },
      {
        id: 'void_rift',
        name: 'Void Rift Surge',
        icon: '🌌',
        skyHex: 0x3b0764,
        fogHex: 0x581c87,
        borderCls: 'border-fuchsia-400',
        bgCls: 'bg-purple-950/92',
        dangerText: '⚠️ Special Invader + 2 Strong Foes & new spawns +18% Max HP!',
        blessingText: '✨ Worm 2× EXP, +30% DMG, +35% Buff Dur. & +2 Power-Ups!'
      }
    ];

    const worldEventState = {
      activeEvent: null,
      timeUntilNext: WORLD_EVENT_INTERVAL,
      remaining: 0,
      lastEventId: null,
      strikeAccum: 0
    };

    // 24 Colorful Coin Gacha Slot Symbols (includes ⚔️ Dual Sword for Crimson Warrior; Dragon is Gem Gacha exclusive!)
    const SLOT_SYMBOLS = [
      '💎', '⭐', '🪙', '🍀', '⚡', '🃏', '⚔️', '👑',
      '🔥', '🍒', '🍎', '🍉', '🍇', '🍓', '🍄', '🐛',
      '🔔', '🎁', '🌈', '🌶️', '🦎', '🦖', '🍍', '🍋'
    ];
    const NORMAL_SYMBOLS = [
      '👑', '🔥', '🍒', '🍎', '🍉', '🍇', '🍓', '🍄',
      '🐛', '🔔', '🎁', '🌈', '🌶️', '🦎', '🦖', '🍍', '🍋'
    ];

    function formatTime(ms) {
      const safeMs = Math.max(0, Math.floor(ms));
      const totalSeconds = Math.floor(safeMs / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      const centis = Math.floor((safeMs % 1000) / 10);
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
    }

    function getEnemyTier(type) {
      if (type === 'slime' || type === 'chocolate' || type === 'beetle') return 'basic';
      if (type === 'salamander' || type === 'crimson') return 'special';
      if (isSpiritEnemyType(type)) return 'spirit';
      return 'strong';
    }

    function calculateCoinDamage(flat, pct) {
      // Percentage portion scales off current positive coin balance so debt never heals the player
      const pctLoss = Math.round(Math.max(0, gameState.coins) * pct);
      const rawTotal = flat + pctLoss;
      const dmgRed = typeof getEquipmentBonuses === 'function' ? (getEquipmentBonuses().dmgReduction || 0) : 0;
      const reducedTotal = dmgRed > 0 ? Math.max(1, Math.round(rawTotal * (1 - dmgRed))) : rawTotal;
      return {
        flat,
        pct,
        pctLoss,
        total: reducedTotal
      };
    }

    // Minute-by-Minute Escalation ("World Threat Level"):
    // - 0:00 to 1:15 (Early Game): 1.00x baseline so opening feels fair & fun!
    // - Every minute after 1:15: Enemy HP, Speed, Aggro, Skill Tempo, Damage, Armor & Elite rates escalate!
    // - Mid-Game Orb Resonance: Equipping an Elemental Orb empowers enemies so mid-game stays thrilling!
    function getTimeDifficultyScale() {
      // In Co-op Client mode, use Host's exact authoritative World Threat snapshot so Host & ALL Clients match 100%!
      if (
        typeof window !== 'undefined' &&
        window.CoopMultiplayer &&
        window.CoopMultiplayer.isCoop &&
        !window.CoopMultiplayer.isHost &&
        window.CoopMultiplayer.arenaLaunched &&
        window.CoopMultiplayer.syncedThreat
      ) {
        return window.CoopMultiplayer.syncedThreat;
      }

      const elapsedSec = (gameState && gameState.started) ? Math.max(0, (gameState.elapsedMs || 0) / 1000) : 0;
      const fullMinutes = Math.floor(elapsedSec / 60);
      const isExt = isExtremeMode();
      // Extra -5% World Threat reduction (0.76x total scale) across Solo, Co-op & Extreme Mode!
      const isCoopScale = getActiveCoopPlayerCount() >= 2;
      const effectiveMins = isExt
        ? (elapsedSec / 60) * (isCoopScale ? 0.825 : 0.798)
        : Math.max(0, (elapsedSec - 79) / 60) * 0.612;
      const threatTier = isExt
        ? Math.max(1, 1 + Math.floor(elapsedSec / 66))
        : (elapsedSec < 79 ? 0 : Math.max(1, 1 + Math.floor((elapsedSec - 79) / 92)));

      // Mid-game Orb Resonance: enemies adapt once ANY squadmate equips an Elemental or Apex Orb!
      const activeOrb = (typeof getActiveElementalOrb === 'function') ? getActiveElementalOrb() : null;
      let orbTier = activeOrb ? (activeOrb.isCosmic ? 3 : (activeOrb.dragonOnly ? 2 : 1)) : 0;
      if (
        typeof window !== 'undefined' &&
        window.CoopMultiplayer &&
        window.CoopMultiplayer.isCoop &&
        typeof window.CoopMultiplayer.getSquadMaxOrbTier === 'function'
      ) {
        orbTier = Math.max(orbTier, window.CoopMultiplayer.getSquadMaxOrbTier());
      }
      const orbHpMult = orbTier >= 2 ? 1.30 : (orbTier === 1 ? 1.20 : 1.0);
      const orbSpdMult = orbTier > 0 ? 1.075 : 1.0;
      const orbTempoMult = orbTier > 0 ? 1.11 : 1.0;

      const modeDiff = getModeDifficultyMultipliers();
      const threatScale = 0.76;
      const hpMult = Math.max(1.0, Math.pow(isExt ? 1.42 : 1.34, effectiveMins) * orbHpMult * modeDiff.enemyHpMult * threatScale);
      const dmgMult = Math.max(1.0, Math.min(isExt ? 3.95 : 2.80, (1 + effectiveMins * (isExt ? 0.137 : 0.106)) * modeDiff.enemyDmgMult * threatScale));
      const rawSpeed = (1 + effectiveMins * (isExt ? 0.061 : 0.049)) * orbSpdMult * modeDiff.enemySpeedMult;
      const speedMult = Math.min(isExt ? 1.74 : 1.57, 1 + (rawSpeed - 1) * threatScale);
      const rawTempo = (1 + effectiveMins * (isExt ? 0.106 : 0.084)) * orbTempoMult * modeDiff.enemyTempoMult;
      const skillTempoMult = Math.min(isExt ? 2.21 : 1.88, 1 + (rawTempo - 1) * threatScale);
      const aggroBonus = Math.min(isExt ? 19.8 : 15.2, (effectiveMins * (isExt ? 2.2 : 1.8) + (modeDiff.isCoop ? 4.5 : 2.5) + (isExt ? 6.0 : 0)) * threatScale);
      const levelBonus = Math.min(isExt ? 10 : 7, (isExt ? 1 : 0) + Math.floor(effectiveMins / (isExt ? 1.52 : 1.90)));
      const armorChance = Math.min(0.88, ENEMY_ARMOR_CHANCE + ((modeDiff.isCoop ? 0.12 : 0.08) + (isExt ? 0.16 : 0) + effectiveMins * 0.06) * threatScale);
      const eliteChance = Math.min(0.78, ENEMY_ELITE_CHANCE + ((modeDiff.isCoop ? 0.12 : 0.07) + (isExt ? 0.16 : 0) + effectiveMins * 0.055) * threatScale);
      const bossFortitudeMult = Math.max(1.0, (1 + effectiveMins * (isExt ? 0.152 : 0.114)) * modeDiff.bossHpMult * threatScale);

      return {
        elapsedSec,
        fullMinutes,
        effectiveMins,
        threatTier,
        hasOrbResonance: orbTier > 0,
        hpMult,
        dmgMult,
        speedMult,
        skillTempoMult,
        aggroBonus,
        levelBonus,
        armorChance,
        eliteChance,
        bossFortitudeMult
      };
    }

    function getEnemyCoinDamage(type, isProjectile = false, sourceEnemy = null) {
      let base;
      if (type === 'crimson') {
        base = isProjectile ? calculateCoinDamage(10, 0.03) : calculateCoinDamage(5, 0.05);
      } else if (type === 'salamander') {
        base = calculateCoinDamage(5, 0.03);
      } else if (type === 'spirit_earth') {
        base = isProjectile ? calculateCoinDamage(6, 0.04) : calculateCoinDamage(5, 0.03);
      } else if (type === 'spirit_water') {
        base = isProjectile ? calculateCoinDamage(5, 0.04) : calculateCoinDamage(4, 0.03);
      } else if (type === 'spirit_wind') {
        base = isProjectile ? calculateCoinDamage(3, 0.02) : calculateCoinDamage(4, 0.03);
      } else if (type === 'spirit_fire' || type === 'spirit_lightning') {
        base = calculateCoinDamage(4, 0.03);
      } else if (getEnemyTier(type) === 'basic') {
        base = calculateCoinDamage(3, 0.025);
      } else {
        base = calculateCoinDamage(6, 0.045);
      }
      const ts = getTimeDifficultyScale();
      let mult = ts.dmgMult;
      if (worldEventState.activeEvent && worldEventState.activeEvent.id === 'midas_frenzy') mult *= 1.15;
      if (boss.active && boss.phase === 3) mult *= 1.35; // Phase 3 Apocalyptic Enemy Frenzy (+35% DMG!)
      if (sourceEnemy) {
        if (sourceEnemy.isOverleveled) mult *= 1.22;
        if (sourceEnemy.eliteId === 'enraged' && sourceEnemy.hp <= sourceEnemy.maxHp * 0.5) mult *= 1.22;
      }
      if (mult !== 1.0) {
        return { ...base, total: Math.max(1, Math.round(base.total * mult)) };
      }
      return base;
    }

    function getEnemyLevelRange(playerLevel = gameState.level) {
      const pLv = Math.max(1, Math.floor(playerLevel));
      const lvBonus = getTimeDifficultyScale().levelBonus;
      return {
        min: Math.max(1, pLv - ENEMY_LEVEL_MIN_OFFSET + Math.floor(lvBonus * 0.5)),
        max: pLv + ENEMY_LEVEL_MAX_OFFSET + lvBonus
      };
    }

    function rollEnemySpawnLevel(isSpecial = false, allowOverlevel = true) {
      const { min, max } = getEnemyLevelRange(gameState.level);
      const ts = getTimeDifficultyScale();
      const baseOv = OVERLEVEL_SPAWN_CHANCE + Math.min(0.14, ts.effectiveMins * 0.018);
      const ovChance = (worldEventState.activeEvent && (worldEventState.activeEvent.id === 'midas_frenzy' || worldEventState.activeEvent.id === 'blood_moon'))
        ? baseOv * 1.65
        : baseOv;
      // Overleveled (+10 to +14 Lv) Apex spawns begin once Worm reaches Lv.3+ or Threat Lv.2+ (fair early opening!)
      if (allowOverlevel && (gameState.level >= 3 || ts.threatTier >= 2) && Math.random() < ovChance) {
        return {
          level: Math.floor(gameState.level) + 10 + Math.floor(ts.levelBonus * 0.5) + Math.floor(Math.random() * 4),
          isOverleveled: true
        };
      }
      const low = isSpecial ? Math.max(min, Math.floor(gameState.level)) : min;
      return {
        level: low + Math.floor(Math.random() * (max - low + 1)),
        isOverleveled: false
      };
    }

    function getEnemyStats(type, level, isClone = false) {
      const lv = Math.max(1, Math.floor(level));
      const ts = getTimeDifficultyScale();
      // EXPONENTIAL HP SCALING + Minute-by-Minute World Threat Multiplier!
      const expHp = Math.pow(1.138, Math.max(0, lv - 1));
      const linHp = (lv - 1);
      const spdLv = Math.min(lv - 1, 24) + Math.max(0, lv - 25) * 0.35;
      const voidHpMult = (worldEventState.activeEvent && worldEventState.activeEvent.id === 'void_rift') ? 1.18 : 1.0;
      const totalHpMult = voidHpMult * ts.hpMult;

      const coopMult = (typeof getActiveCoopPlayerCount === 'function')
        ? getCoopScaleConfig(getActiveCoopPlayerCount()).enemyHpMult
        : 1.0;
      const calcHp = (base, step) => Math.max(8, Math.round((base * 1.32 * expHp + linHp * step * 1.35) * totalHpMult * coopMult));

      const wrap = (maxHp, baseSpd, baseAggro, scale) => ({
        maxHp,
        speed: baseSpd * ts.speedMult,
        aggro: baseAggro + ts.aggroBonus,
        scale
      });

      if (type === 'crimson') {
        return wrap(calcHp(18, 4.0), 11.5 + spdLv * 0.34, 32, 2.12 + Math.min(0.56, (lv - 1) * 0.024));
      }
      if (type === 'orange') {
        return wrap(calcHp(23, 5.2), 4.0 + spdLv * 0.16, 23, 1.84 + Math.min(0.46, (lv - 1) * 0.020));
      }
      if (type === 'black') {
        return wrap(calcHp(11.0, 2.8), 8.48 + spdLv * 0.288, 28, 1.58 + Math.min(0.42, (lv - 1) * 0.019));
      }
      if (type === 'phantom') {
        const rawHp = calcHp(10.2, 2.6);
        return wrap(
          isClone ? Math.max(5, Math.round(rawHp * 0.55)) : rawHp,
          (isClone ? 6.9 : 7.6) + spdLv * 0.29,
          26,
          (isClone ? 1.32 : 1.64) + Math.min(0.44, (lv - 1) * 0.020)
        );
      }
      if (type === 'salamander') {
        return wrap(calcHp(12.0, 3.0), 7.0 + spdLv * 0.29, 30, 2.15 + Math.min(0.56, (lv - 1) * 0.024));
      }
      if (type === 'beetle') {
        return wrap(calcHp(6.4, 1.8), 6.4 + spdLv * 0.25, 22, 1.54 + Math.min(0.40, (lv - 1) * 0.018));
      }
      if (type === 'spirit_fire') {
        return wrap(calcHp(10.5, 2.6), 7.2 + spdLv * 0.27, 27, 1.66 + Math.min(0.44, (lv - 1) * 0.020));
      }
      if (type === 'spirit_water') {
        return wrap(calcHp(11.5, 2.8), 6.9 + spdLv * 0.26, 26, 1.68 + Math.min(0.44, (lv - 1) * 0.020));
      }
      if (type === 'spirit_wind') {
        return wrap(calcHp(9.5, 2.4), 8.8 + spdLv * 0.30, 28, 1.60 + Math.min(0.42, (lv - 1) * 0.019));
      }
      if (type === 'spirit_earth') {
        return wrap(calcHp(15.5, 3.6), 5.5 + spdLv * 0.21, 25, 1.82 + Math.min(0.46, (lv - 1) * 0.020));
      }
      if (type === 'spirit_lightning') {
        return wrap(calcHp(10.0, 2.5), 8.0 + spdLv * 0.28, 27, 1.64 + Math.min(0.44, (lv - 1) * 0.020));
      }
      if (type === 'chocolate') {
        return wrap(calcHp(5.4, 1.5), 5.8 + spdLv * 0.23, 25, 1.48 + Math.min(0.38, (lv - 1) * 0.018));
      }
      return wrap(calcHp(4.2, 1.3), 5.6 + spdLv * 0.24, 19, 1.50 + Math.min(0.40, (lv - 1) * 0.018));
    }

    /* =========================================================================
       2. PROCEDURAL WEB AUDIO SOUND & MUSIC ENGINE (ZERO EXTERNAL URLS)
       ========================================================================= */
    class SoundEngine {
      constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this._noiseBuffer = null;
        this._activeVoices = 0;
        this._maxVoices = 28;
        this._lastNoiseMs = 0;
        this._lastResumeTryMs = 0;
        this._lastCtxTime = -1;
        this._stalledTicks = 0;
        this.muted = false;
        this.bgmTimer = null;
        this.bgmStep = 0;
        this.menuMusicTimer = null;
        this.menuMusicStep = 0;
        this.storyMusicTimer = null;
        this.storyMusicMood = null;
        this.storyMusicStep = 0;
        this.coinStreak = 0;
        this.lastCoinTime = 0;
      }

      _initAudioContext(forceRebuild = false) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (forceRebuild && this.ctx) {
          try { this.ctx.close().catch(() => {}); } catch (e) {}
          this.ctx = null;
          this.masterGain = null;
          this.compressor = null;
          this._noiseBuffer = null;
          this._activeVoices = 0;
        }
        if (!this.ctx || this.ctx.state === 'closed') {
          this.ctx = new AudioCtx();
          this._activeVoices = 0;
          this._lastCtxTime = -1;
          this._stalledTicks = 0;

          // Master Limiter/Compressor prevents audio-thread clipping/lockup during chaotic boss fights!
          try {
            const comp = this.ctx.createDynamicsCompressor();
            comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
            comp.knee.setValueAtTime(18, this.ctx.currentTime);
            comp.ratio.setValueAtTime(8, this.ctx.currentTime);
            comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
            comp.release.setValueAtTime(0.14, this.ctx.currentTime);

            const master = this.ctx.createGain();
            master.gain.setValueAtTime(this.muted ? 0.0001 : 0.92, this.ctx.currentTime);
            comp.connect(master);
            master.connect(this.ctx.destination);
            this.compressor = comp;
            this.masterGain = master;
          } catch (e) {
            this.compressor = null;
            this.masterGain = null;
          }

          // Pre-generate ONE shared 1.5s white noise buffer (zero per-SFX buffer allocation / GC stalls!)
          try {
            const sr = this.ctx.sampleRate || 44100;
            const bufLen = Math.floor(sr * 1.5);
            const buf = this.ctx.createBuffer(1, bufLen, sr);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
            this._noiseBuffer = buf;
          } catch (e) {
            this._noiseBuffer = null;
          }

          // Auto-recover if OS / browser suspends or interrupts audio (Alt-Tab, earphones, sleep)
          this.ctx.onstatechange = () => {
            if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') && !document.hidden) {
              this.resumeIfNeeded();
            }
          };
        }
        return this.ctx;
      }

      resumeIfNeeded() {
        if (!this.ctx || this.ctx.state === 'closed') {
          this._initAudioContext(false);
        }
        if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
          const nowMs = performance.now();
          if (nowMs - this._lastResumeTryMs > 180) {
            this._lastResumeTryMs = nowMs;
            this.ctx.resume().catch(() => {});
          }
        }
      }

      unlock() {
        this._initAudioContext(false);
        this.resumeIfNeeded();
        this.startBGM();
        this.startMenuMusic();
      }

      toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain && this.ctx && this.ctx.state === 'running') {
          try {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.92, this.ctx.currentTime, 0.015);
          } catch (e) {}
        }
        const icon = this.muted ? '🔇' : '🔊';
        ['btn-mute', 'btn-menu-mute', 'btn-story-mute', 'btn-credits-mute'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.textContent = icon;
        });
      }

      playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, volume = 0.12, delay = 0 }) {
        if (this.muted) return;
        if (!this.ctx || this.ctx.state === 'closed') this._initAudioContext(false);
        if (!this.ctx) return;
        if (this.ctx.state !== 'running') {
          this.resumeIfNeeded();
          return;
        }
        if (this._activeVoices >= this._maxVoices) return;
        try {
          const safeDur = Math.max(0.032, Number(duration) || 0.14);
          const safeDelay = Math.max(0, Number(delay) || 0);
          const safeFreq = Math.max(24, Math.min(14000, Number(freq) || 440));
          const safeVol = Math.max(0.001, Math.min(0.45, Number(volume) || 0.1));
          const now = this.ctx.currentTime + safeDelay;
          const attackEnd = now + Math.min(0.012, safeDur * 0.35);

          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(safeFreq, now);
          if (endFreq !== null && Number.isFinite(endFreq)) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(24, Math.min(14000, endFreq)), now + safeDur);
          }
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(safeVol, attackEnd);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

          osc.connect(gain);
          gain.connect(this.compressor || this.ctx.destination);
          this._activeVoices++;
          let cleaned = false;
          const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            this._activeVoices = Math.max(0, this._activeVoices - 1);
            try { osc.disconnect(); } catch (e) {}
            try { gain.disconnect(); } catch (e) {}
          };
          osc.onended = cleanup;
          osc.start(now);
          osc.stop(now + safeDur + 0.025);
        } catch (e) {}
      }

      playNoise({ duration = 0.25, volume = 0.12, filterFreq = 800, delay = 0 }) {
        if (this.muted) return;
        if (!this.ctx || this.ctx.state === 'closed') this._initAudioContext(false);
        if (!this.ctx) return;
        if (this.ctx.state !== 'running') {
          this.resumeIfNeeded();
          return;
        }
        const nowMs = performance.now();
        if (nowMs - this._lastNoiseMs < 24 && this._activeVoices > 14) return;
        if (this._activeVoices >= this._maxVoices) return;
        this._lastNoiseMs = nowMs;
        try {
          const safeDur = Math.max(0.04, Math.min(1.4, Number(duration) || 0.25));
          const safeDelay = Math.max(0, Number(delay) || 0);
          const safeVol = Math.max(0.001, Math.min(0.42, Number(volume) || 0.12));
          const now = this.ctx.currentTime + safeDelay;

          if (!this._noiseBuffer) {
            const sr = this.ctx.sampleRate || 44100;
            const buf = this.ctx.createBuffer(1, Math.floor(sr * 1.5), sr);
            const data = buf.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            this._noiseBuffer = buf;
          }

          const src = this.ctx.createBufferSource();
          src.buffer = this._noiseBuffer;

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(Math.max(80, Math.min(12000, Number(filterFreq) || 800)), now);

          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(safeVol, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.compressor || this.ctx.destination);
          this._activeVoices++;
          let cleaned = false;
          const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            this._activeVoices = Math.max(0, this._activeVoices - 1);
            try { src.disconnect(); } catch (e) {}
            try { filter.disconnect(); } catch (e) {}
            try { gain.disconnect(); } catch (e) {}
          };
          src.onended = cleanup;
          src.start(now, Math.random() * Math.max(0, 1.45 - safeDur), safeDur + 0.02);
          src.stop(now + safeDur + 0.025);
        } catch (e) {}
      }

      startBGM() {
        if (this.bgmTimer) return;
        const happyMelody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33];
        const bossMelody = [196.0, 233.08, 261.63, 233.08, 196.0, 174.61, 185.0, 233.08];
        this.bgmTimer = setInterval(() => {
          // Self-healing Web Audio Watchdog: recovers automatically if audio clock stalls or context suspends!
          if (!this.muted && !document.hidden && this.ctx) {
            if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
              this.resumeIfNeeded();
            } else if (this.ctx.state === 'running') {
              const ct = this.ctx.currentTime;
              if (this._lastCtxTime >= 0 && Math.abs(ct - this._lastCtxTime) < 0.001) {
                this._stalledTicks++;
                if (this._stalledTicks >= 10) {
                  // Audio hardware stalled >2.4s — cleanly rebuild AudioContext!
                  this._initAudioContext(true);
                  this.resumeIfNeeded();
                }
              } else {
                this._stalledTicks = 0;
              }
              this._lastCtxTime = ct;
            }
          }
          const coopMatchOver = Boolean(typeof window !== 'undefined' && window.CoopMultiplayer && window.CoopMultiplayer.isCoop && window.CoopMultiplayer.matchEnded);
          if (this.muted || !this.ctx || document.hidden || !gameState.started || gameState.gameOver || gameState.victory || gameState.storyActive || gameState.creditsActive || coopMatchOver) return;
          if (isAnyFinalBossActive()) {
            const note = bossMelody[this.bgmStep % bossMelody.length];
            this.playTone({ freq: note, type: 'sawtooth', duration: 0.16, volume: 0.032 });
            if (this.bgmStep % 2 === 0) {
              this.playTone({ freq: note * 0.5, type: 'triangle', duration: 0.2, volume: 0.045 });
            }
          } else {
            const note = happyMelody[this.bgmStep % happyMelody.length];
            this.playTone({ freq: note, type: 'triangle', duration: 0.16, volume: 0.03 });
            if (this.bgmStep % 4 === 0) {
              this.playTone({ freq: note * 0.25, type: 'sine', duration: 0.24, volume: 0.038 });
            }
          }
          this.bgmStep++;
        }, 240);
      }

      startMenuMusic() {
        if (this.menuMusicTimer) return;
        // Warm Royal Meadow & Golden Crown Main Menu Theme (shifts darker when Extreme Mode is armed!)
        const royalArp = [
          392.00, 493.88, 587.33, 739.99, 783.99, 739.99, 587.33, 493.88,
          329.63, 392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 392.00,
          261.63, 329.63, 392.00, 493.88, 523.25, 493.88, 392.00, 329.63,
          293.66, 369.99, 440.00, 587.33, 659.25, 587.33, 440.00, 369.99
        ];
        const royalBass = [196.00, 164.81, 130.81, 146.83];
        const extremeArp = [
          293.66, 349.23, 440.00, 554.37, 587.33, 554.37, 440.00, 349.23,
          233.08, 293.66, 349.23, 440.00, 466.16, 440.00, 349.23, 293.66,
          261.63, 311.13, 392.00, 466.16, 523.25, 466.16, 392.00, 311.13,
          220.00, 277.18, 329.63, 440.00, 466.16, 440.00, 329.63, 277.18
        ];
        const extremeBass = [146.83, 116.54, 130.81, 110.00];

        const playMenuStep = () => {
          if (this.muted || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
          if (typeof gameState === 'undefined' || gameState.started || gameState.storyActive || gameState.creditsActive) return;
          const step = this.menuMusicStep++;
          const isExt = typeof isExtremeMode === 'function' && isExtremeMode();
          const arp = isExt ? extremeArp : royalArp;
          const bassArr = isExt ? extremeBass : royalBass;
          const note = arp[step % arp.length];

          // Gentle lute / harp melody
          this.playTone({
            freq: note,
            type: isExt ? 'triangle' : 'sine',
            duration: 0.44,
            volume: isExt ? 0.044 : 0.048
          });
          // Soft sparkling celesta shimmer on accented beats
          if (step % 4 === 0 || step % 8 === 4) {
            this.playTone({
              freq: note * 2,
              type: 'sine',
              duration: 0.30,
              volume: 0.018,
              delay: 0.06
            });
          }
          // Warm sustained harmonic bass pad every 8 steps (1 bar)
          if (step % 8 === 0) {
            const root = bassArr[Math.floor(step / 8) % bassArr.length];
            this.playTone({ freq: root, type: 'triangle', duration: 1.95, volume: isExt ? 0.058 : 0.052 });
            this.playTone({ freq: root * 1.498, type: 'sine', duration: 1.85, volume: 0.028, delay: 0.04 });
          }
        };

        this.menuMusicTimer = setInterval(playMenuStep, 310);
      }

      stopMenuMusic() {
        if (this.menuMusicTimer) {
          clearInterval(this.menuMusicTimer);
          this.menuMusicTimer = null;
        }
      }

      _vary(val, pct = 0.07) {
        return val * (1 + (Math.random() * 2 - 1) * pct);
      }

      playCoin() {
        const now = performance.now();
        this.coinStreak = (now - this.lastCoinTime < 900) ? Math.min(8, this.coinStreak + 1) : 0;
        this.lastCoinTime = now;
        const base = this._vary(740 + this.coinStreak * 55, 0.045);
        const wave = (this.coinStreak % 2 === 0) ? 'sine' : 'triangle';
        this.playTone({ freq: base, endFreq: base * 1.46, type: wave, duration: 0.125, volume: 0.105 });
        if (this.coinStreak >= 3) {
          this.playTone({ freq: base * 1.5, endFreq: base * 2.0, type: 'sine', duration: 0.09, volume: 0.055, delay: 0.035 });
        }
      }

      playBigCoin() {
        const chords = [
          [659, 880, 1175, 1568],
          [587, 784, 1175, 1480],
          [698, 880, 1046, 1568]
        ];
        const pick = chords[Math.floor(Math.random() * chords.length)];
        pick.forEach((f, idx) => {
          this.playTone({ freq: this._vary(f, 0.025), type: idx % 2 === 0 ? 'triangle' : 'sine', duration: 0.18, volume: 0.125, delay: idx * 0.048 });
        });
      }

      playDiamondPickup() {
        const scales = [
          [988, 1318, 1568, 2093],
          [1046, 1397, 1760, 2349],
          [880, 1175, 1568, 1976]
        ];
        const notes = scales[Math.floor(Math.random() * scales.length)];
        notes.forEach((f, idx) => {
          this.playTone({ freq: this._vary(f, 0.02), endFreq: f * 1.06, type: 'sine', duration: 0.22, volume: 0.115, delay: idx * 0.042 });
        });
      }

      playBossWarning() {
        const root = this._vary(195, 0.06);
        this.playTone({ freq: root * 2, endFreq: root * 1.5, type: 'sawtooth', duration: 0.24, volume: 0.11 });
        this.playTone({ freq: root * 2.5, endFreq: root * 1.75, type: 'triangle', duration: 0.28, volume: 0.12, delay: 0.16 });
        this.playNoise({ duration: 0.22, volume: 0.07, filterFreq: 900, delay: 0.06 });
      }

      playNatureRestStart() {
        [261.6, 329.6, 392.0, 523.3].forEach((f, idx) => {
          this.playTone({ freq: this._vary(f, 0.02), endFreq: f * 1.05, type: 'sine', duration: 0.34, volume: 0.10, delay: idx * 0.055 });
        });
      }

      playNatureRestTick() {
        const f = this._vary(587.3, 0.04);
        this.playTone({ freq: f, endFreq: f * 1.33, type: 'sine', duration: 0.18, volume: 0.085 });
        this.playTone({ freq: f * 1.5, endFreq: f * 1.75, type: 'triangle', duration: 0.14, volume: 0.065, delay: 0.04 });
      }

      playNatureRestComplete() {
        [392.0, 493.9, 587.3, 784.0, 987.8].forEach((f, idx) => {
          this.playTone({ freq: f, endFreq: f * 1.04, type: 'triangle', duration: 0.34, volume: 0.11, delay: idx * 0.048 });
        });
      }

      playVenomDetonate() {
        this.playTone({ freq: 195, endFreq: 68, type: 'sawtooth', duration: 0.24, volume: 0.13 });
        this.playTone({ freq: 620, endFreq: 980, type: 'triangle', duration: 0.16, volume: 0.10, delay: 0.03 });
        this.playNoise({ duration: 0.16, volume: 0.09, filterFreq: 1400 });
      }

      playSpiritBomb() {
        this.playTone({ freq: 140, endFreq: 420, type: 'sine', duration: 0.38, volume: 0.13 });
        this.playTone({ freq: 280, endFreq: 560, type: 'triangle', duration: 0.34, volume: 0.11, delay: 0.06 });
        this.playNoise({ duration: 0.28, volume: 0.10, filterFreq: 1100, delay: 0.08 });
      }

      playSetBonus() {
        [523.3, 659.3, 784.0, 1046.5].forEach((f, idx) => {
          this.playTone({ freq: f, endFreq: f * 1.02, type: 'sine', duration: 0.22, volume: 0.095, delay: idx * 0.05 });
        });
      }

      playGodzillaLeap() {
        this.playTone({ freq: 110, endFreq: 290, type: 'sawtooth', duration: 0.36, volume: 0.14 });
        this.playNoise({ duration: 0.32, volume: 0.13, filterFreq: 380 });
      }

      playWitchHexNova() {
        [587.3, 440.0, 311.1, 220.0].forEach((f, idx) => {
          this.playTone({ freq: f, endFreq: f * 0.85, type: 'sawtooth', duration: 0.28, volume: 0.11, delay: idx * 0.045 });
        });
        this.playNoise({ duration: 0.30, volume: 0.12, filterFreq: 1350, delay: 0.05 });
      }

      playAncientChestSpawn() {
        this.playNoise({ duration: 0.60, volume: 0.14, filterFreq: 1200 });
        [261.6, 329.6, 392.0, 523.3, 659.3, 784.0, 1046.5].forEach((f, idx) => {
          this.playTone({ freq: f, endFreq: f * 1.04, type: 'triangle', duration: 0.45, volume: 0.12, delay: idx * 0.055 });
        });
      }

      // ---- UNIQUE [R] ULTIMATE CUTSCENE + IMPACT FRAME SIGNATURE SFX (ALL 8 ELEMENTS!) ----
      playUltImpactFrame() {
        this.playNoise({ duration: 0.16, volume: 0.22, filterFreq: 2400 });
        this.playTone({ freq: 110, endFreq: 32, type: 'sawtooth', duration: 0.24, volume: 0.20 });
        this.playTone({ freq: 1320, endFreq: 440, type: 'square', duration: 0.09, volume: 0.11 });
      }

      playUltFire() {
        this.playNoise({ duration: 0.62, volume: 0.20, filterFreq: 480 });
        this.playTone({ freq: 185, endFreq: 52, type: 'sawtooth', duration: 0.58, volume: 0.18 });
        [293.7, 370.0, 440.0, 587.3].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.72, type: 'sawtooth', duration: 0.34, volume: 0.11, delay: 0.14 + i * 0.055 });
        });
      }

      playUltWater() {
        this.playNoise({ duration: 0.72, volume: 0.19, filterFreq: 760 });
        this.playTone({ freq: 523.3, endFreq: 196.0, type: 'sine', duration: 0.55, volume: 0.15 });
        [392.0, 493.9, 587.3, 784.0, 987.8].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.12, type: 'sine', duration: 0.32, volume: 0.10, delay: 0.12 + i * 0.05 });
        });
      }

      playUltEarth() {
        this.playNoise({ duration: 0.78, volume: 0.22, filterFreq: 195 });
        this.playTone({ freq: 98, endFreq: 34, type: 'sawtooth', duration: 0.72, volume: 0.21 });
        [146.8, 110.0, 82.4].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.65, type: 'triangle', duration: 0.42, volume: 0.16, delay: 0.14 + i * 0.09 });
        });
      }

      playUltWind() {
        this.playNoise({ duration: 0.68, volume: 0.17, filterFreq: 1550 });
        [523.3, 659.3, 784.0, 1046.5, 1318.5, 1568.0].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.24, type: 'sine', duration: 0.26, volume: 0.11, delay: i * 0.042 });
        });
      }

      playUltLightning() {
        this.playTone({ freq: 240, endFreq: 1680, type: 'sawtooth', duration: 0.18, volume: 0.12 });
        this.playNoise({ duration: 0.65, volume: 0.22, filterFreq: 2200, delay: 0.14 });
        this.playTone({ freq: 1480, endFreq: 140, type: 'sawtooth', duration: 0.45, volume: 0.16, delay: 0.15 });
        [880, 1175, 1760].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.42, type: 'square', duration: 0.18, volume: 0.09, delay: 0.18 + i * 0.07 });
        });
      }

      playUltDarkness() {
        // Eerie Void Gravity-Well Implosion + Sub-Bass Dimensional Tear!
        this.playTone({ freq: 520, endFreq: 42, type: 'sawtooth', duration: 0.68, volume: 0.18 });
        this.playTone({ freq: 260, endFreq: 36, type: 'triangle', duration: 0.78, volume: 0.17, delay: 0.06 });
        this.playNoise({ duration: 0.72, volume: 0.18, filterFreq: 280, delay: 0.12 });
        [311.1, 293.7, 233.1, 155.6].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.78, type: 'sawtooth', duration: 0.36, volume: 0.09, delay: 0.16 + i * 0.07 });
        });
      }

      playUltLight() {
        this.playNoise({ duration: 0.56, volume: 0.14, filterFreq: 2600 });
        [523.3, 659.3, 784.0, 1046.5, 1318.5, 1568.0, 2093.0].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.03, type: 'triangle', duration: 0.52, volume: 0.12, delay: i * 0.042 });
        });
        this.playTone({ freq: 261.6, endFreq: 523.3, type: 'sine', duration: 0.65, volume: 0.14, delay: 0.14 });
      }

      playUltGalaxy() {
        // COSMIC SYMPHONY: Space-Warp Sweep -> Starlight Arpeggio -> Singularity Sub-Drop -> Big Bang Chord!
        this.playTone({ freq: 110, endFreq: 660, type: 'sine', duration: 0.22, volume: 0.14 });
        this.playNoise({ duration: 0.85, volume: 0.21, filterFreq: 1800, delay: 0.14 });
        this.playTone({ freq: 165, endFreq: 34, type: 'sawtooth', duration: 0.90, volume: 0.22, delay: 0.16 });
        [523.3, 659.3, 784.0, 987.8, 1174.7, 1568.0, 2093.0, 2637.0].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.05, type: i % 2 === 0 ? 'triangle' : 'sine', duration: 0.58, volume: 0.11, delay: 0.10 + i * 0.045 });
        });
      }

      playHop() {
        const f0 = this._vary(240, 0.10);
        this.playTone({ freq: f0, endFreq: f0 * 2.25, type: Math.random() < 0.5 ? 'sine' : 'triangle', duration: 0.145, volume: 0.105 });
      }

      playSpit() {
        const f0 = this._vary(480, 0.12);
        const t = Math.random() < 0.55 ? 'triangle' : 'sine';
        this.playTone({ freq: f0, endFreq: f0 * 0.44, type: t, duration: 0.095, volume: 0.095 });
      }

      playFireBreath() {
        this.playNoise({ duration: this._vary(0.24, 0.12), volume: 0.125, filterFreq: this._vary(680, 0.18) });
        const f0 = this._vary(180, 0.12);
        this.playTone({ freq: f0, endFreq: f0 * 0.52, type: 'sawtooth', duration: 0.2, volume: 0.08 });
      }

      playHitEnemy() {
        const now = performance.now();
        if (this._lastHitSfxMs && now - this._lastHitSfxMs < 32) return;
        this._lastHitSfxMs = now;
        const f0 = this._vary(340, 0.15);
        const w = Math.random() < 0.55 ? 'square' : 'triangle';
        this.playTone({ freq: f0, endFreq: f0 * 0.46, type: w, duration: 0.085, volume: 0.085 });
      }

      playEnemyDefeat() {
        const variants = [
          [380, 520],
          [420, 610],
          [340, 490]
        ];
        const [a, b] = variants[Math.floor(Math.random() * variants.length)];
        this.playTone({ freq: this._vary(a, 0.06), endFreq: a * 2.0, type: 'triangle', duration: 0.12, volume: 0.115 });
        this.playTone({ freq: this._vary(b, 0.06), endFreq: b * 2.0, type: 'sine', duration: 0.16, volume: 0.105, delay: 0.055 });
      }

      playPlayerHurt() {
        const f0 = this._vary(220, 0.12);
        this.playTone({ freq: f0, endFreq: f0 * 0.41, type: 'sawtooth', duration: 0.21, volume: 0.13 });
        this.playNoise({ duration: 0.11, volume: 0.07, filterFreq: 520 });
      }

      playClone() {
        this.playTone({ freq: 310, endFreq: 920, type: 'triangle', duration: 0.16, volume: 0.12 });
        this.playTone({ freq: 460, endFreq: 1220, type: 'sine', duration: 0.2, volume: 0.11, delay: 0.07 });
      }

      playPoisonTick() {
        this.playTone({ freq: 260, endFreq: 175, type: 'sawtooth', duration: 0.12, volume: 0.09 });
      }

      playBurnTick() {
        this.playNoise({ duration: 0.11, volume: 0.09, filterFreq: 1300 });
        this.playTone({ freq: 340, endFreq: 210, type: 'sawtooth', duration: 0.09, volume: 0.07 });
      }

      playSlow() {
        this.playTone({ freq: 320, endFreq: 115, type: 'sine', duration: 0.24, volume: 0.11 });
      }

      playWaterWave() {
        this.playNoise({ duration: 0.34, volume: 0.15, filterFreq: 620 });
        this.playTone({ freq: 420, endFreq: 190, type: 'sine', duration: 0.26, volume: 0.09 });
      }

      playBoulderThrow() {
        this.playNoise({ duration: 0.22, volume: 0.14, filterFreq: 280 });
        this.playTone({ freq: 160, endFreq: 65, type: 'triangle', duration: 0.24, volume: 0.14 });
      }

      playMeteorImpact() {
        this.playNoise({ duration: 0.36, volume: 0.18, filterFreq: 340 });
        this.playTone({ freq: 175, endFreq: 48, type: 'sawtooth', duration: 0.34, volume: 0.14 });
      }

      playEarthquake() {
        this.playNoise({ duration: 0.62, volume: 0.20, filterFreq: 210 });
        this.playTone({ freq: 110, endFreq: 42, type: 'triangle', duration: 0.58, volume: 0.17 });
      }

      playTornado() {
        this.playNoise({ duration: 0.50, volume: 0.14, filterFreq: 1050 });
        this.playTone({ freq: 360, endFreq: 640, type: 'sine', duration: 0.42, volume: 0.08 });
      }

      playVoidSingularity() {
        this.playNoise({ duration: 0.72, volume: 0.18, filterFreq: 240 });
        this.playTone({ freq: 145, endFreq: 38, type: 'sawtooth', duration: 0.75, volume: 0.16 });
        this.playTone({ freq: 290, endFreq: 74, type: 'triangle', duration: 0.65, volume: 0.11, delay: 0.08 });
      }

      playRadiantJudgment() {
        this.playNoise({ duration: 0.48, volume: 0.14, filterFreq: 2200 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.04, type: 'triangle', duration: 0.40, volume: 0.12, delay: i * 0.045 });
        });
      }

      playStun() {
        this.playTone({ freq: 920, endFreq: 320, type: 'sawtooth', duration: 0.22, volume: 0.13 });
        this.playTone({ freq: 680, endFreq: 240, type: 'square', duration: 0.18, volume: 0.09, delay: 0.06 });
      }

      playArmorClink() {
        this.playTone({ freq: 1180, endFreq: 760, type: 'triangle', duration: 0.07, volume: 0.09 });
      }

      playVanish() {
        this.playNoise({ duration: 0.22, volume: 0.1, filterFreq: 1100 });
        this.playTone({ freq: 520, endFreq: 160, type: 'sine', duration: 0.22, volume: 0.09 });
      }

      playSwordSlash() {
        this.playNoise({ duration: 0.13, volume: 0.14, filterFreq: 1950 });
        this.playTone({ freq: 720, endFreq: 210, type: 'sawtooth', duration: 0.11, volume: 0.11 });
      }

      playParalyze() {
        this.playTone({ freq: 640, endFreq: 190, type: 'sawtooth', duration: 0.24, volume: 0.12 });
        this.playTone({ freq: 410, endFreq: 140, type: 'square', duration: 0.22, volume: 0.09, delay: 0.07 });
      }

      playWarriorSummon() {
        this.playNoise({ duration: 0.32, volume: 0.16, filterFreq: 1400 });
        [220, 277.18, 329.63, 440].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.94, type: 'sawtooth', duration: 0.22, volume: 0.11, delay: i * 0.08 });
        });
      }

      playLevelUp() {
        [523, 659, 784, 1046].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.2, volume: 0.12, delay: i * 0.07 });
        });
      }

      playPowerup() {
        [440, 660, 880, 1100].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sine', duration: 0.15, volume: 0.11, delay: i * 0.05 });
        });
      }

      playSlotTick() {
        const now = performance.now();
        if (this._lastTickMs && now - this._lastTickMs < 48) return;
        this._lastTickMs = now;
        const t = Math.random() < 0.5 ? 'triangle' : 'square';
        this.playTone({ freq: 580 + Math.random() * 210, type: t, duration: 0.028, volume: 0.042 });
      }

      playReelStop(isSpecial, idx) {
        if (isSpecial) {
          const f = this._vary(580 + idx * 175, 0.035);
          this.playTone({ freq: f, endFreq: f * 1.48, type: 'triangle', duration: 0.18, volume: 0.13 });
        } else {
          const f = this._vary(260, 0.08);
          this.playTone({ freq: f, endFreq: f * 0.68, type: 'sine', duration: 0.1, volume: 0.1 });
        }
      }

      playLightning() {
        this.playNoise({ duration: this._vary(0.45, 0.12), volume: 0.19, filterFreq: this._vary(1600, 0.18) });
        const f = this._vary(1200, 0.12);
        this.playTone({ freq: f, endFreq: f * 0.12, type: 'sawtooth', duration: 0.36, volume: 0.135 });
      }

      playJokerLaugh() {
        const laughs = [540, 480, 560, 440, 520, 390];
        laughs.forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.82, type: 'sawtooth', duration: 0.11, volume: 0.12, delay: i * 0.095 });
        });
      }

      playFail() {
        this.playTone({ freq: 310, endFreq: 270, type: 'triangle', duration: 0.18, volume: 0.1 });
        this.playTone({ freq: 250, endFreq: 180, type: 'triangle', duration: 0.26, volume: 0.1, delay: 0.16 });
      }

      playDragonRoar() {
        this.playNoise({ duration: 0.75, volume: 0.18, filterFreq: 420 });
        this.playTone({ freq: 210, endFreq: 72, type: 'sawtooth', duration: 0.75, volume: 0.16 });
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.3, volume: 0.12, delay: 0.15 + i * 0.09 });
        });
      }

      playBossRoar() {
        this.playNoise({ duration: 0.85, volume: 0.2, filterFreq: 300 });
        this.playTone({ freq: 140, endFreq: 52, type: 'sawtooth', duration: 0.85, volume: 0.18 });
      }

      playBossBeam() {
        this.playNoise({ duration: 0.55, volume: 0.16, filterFreq: 1250 });
        this.playTone({ freq: 620, endFreq: 190, type: 'sawtooth', duration: 0.5, volume: 0.13 });
      }

      playWitchCast() {
        [660, 880, 1174.66].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.18, type: 'sine', duration: 0.16, volume: 0.10, delay: i * 0.04 });
        });
      }

      playWitchHeal() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sine', duration: 0.24, volume: 0.11, delay: i * 0.05 });
        });
      }

      playGhidorahRoar() {
        this.playNoise({ duration: 0.95, volume: 0.20, filterFreq: 860 });
        [480, 390, 560].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.34, type: 'sawtooth', duration: 0.72, volume: 0.11, delay: i * 0.09 });
        });
      }

      playGhidorahLaser() {
        this.playNoise({ duration: 0.60, volume: 0.17, filterFreq: 1750 });
        this.playTone({ freq: 880, endFreq: 260, type: 'sawtooth', duration: 0.55, volume: 0.12 });
        this.playTone({ freq: 640, endFreq: 190, type: 'square', duration: 0.50, volume: 0.08, delay: 0.05 });
      }

      playCoinBurn() {
        this.playNoise({ duration: 0.16, volume: 0.11, filterFreq: 2100 });
        this.playTone({ freq: 520, endFreq: 140, type: 'sawtooth', duration: 0.14, volume: 0.08 });
      }

      playVictory() {
        const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
        notes.forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.26, volume: 0.15, delay: i * 0.11 });
        });
      }

      playGameOver() {
        [330, 293, 247, 185].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sawtooth', duration: 0.28, volume: 0.12, delay: i * 0.17 });
        });
      }

      playGemGain() {
        [784, 1046.5, 1318.5, 1568].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sine', duration: 0.18, volume: 0.13, delay: i * 0.055 });
        });
      }

      playDig() {
        this.playNoise({ duration: 0.12, volume: 0.14, filterFreq: 420 });
        this.playTone({ freq: 185, endFreq: 95, type: 'triangle', duration: 0.12, volume: 0.13 });
      }

      playChestRattle() {
        this.playTone({ freq: 290 + Math.random() * 80, endFreq: 190, type: 'square', duration: 0.06, volume: 0.07 });
      }

      playCraft() {
        // Metallic forge hammer ring + triumphant chime
        this.playTone({ freq: 920, endFreq: 680, type: 'triangle', duration: 0.12, volume: 0.14 });
        this.playTone({ freq: 1180, endFreq: 900, type: 'triangle', duration: 0.14, volume: 0.13, delay: 0.11 });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sine', duration: 0.22, volume: 0.12, delay: 0.2 + i * 0.055 });
        });
      }

      playDivinePick() {
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.28, volume: 0.12, delay: i * 0.05 });
        });
      }

      playAscension() {
        this.playNoise({ duration: 0.42, volume: 0.14, filterFreq: 1350 });
        [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.34, volume: 0.14, delay: i * 0.065 });
        });
      }

      playChestOpen(tier = 'rare') {
        const chord = tier === 'mythic'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
          : (tier === 'legendary'
            ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
            : (tier === 'epic' ? [440, 554.37, 659.25, 880] : [392, 493.88, 587.33, 784]));
        chord.forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.34, volume: 0.14, delay: i * 0.06 });
        });
        this.playNoise({ duration: 0.28, volume: 0.11, filterFreq: 1450 });
      }

      // ---- POLISHED WORM, DRAGON, BOSS & UI SIGNATURE SOUND EFFECTS ----
      playWormLand() {
        this.playTone({ freq: 180, endFreq: 110, type: 'sine', duration: 0.09, volume: 0.08 });
        this.playNoise({ duration: 0.05, volume: 0.04, filterFreq: 520 });
      }

      playWormTwirl() {
        this.playTone({ freq: 587.33, endFreq: 880, type: 'sine', duration: 0.10, volume: 0.07 });
        this.playTone({ freq: 880, endFreq: 1174.66, type: 'triangle', duration: 0.10, volume: 0.06, delay: 0.045 });
      }

      playDebtTick() {
        this.playTone({ freq: 165, endFreq: 120, type: 'triangle', duration: 0.09, volume: 0.08 });
        this.playTone({ freq: 145, endFreq: 105, type: 'sine', duration: 0.08, volume: 0.06, delay: 0.11 });
      }

      playDragonWingFlap() {
        this.playNoise({ duration: 0.24, volume: 0.055, filterFreq: 260 });
        this.playTone({ freq: 92, endFreq: 58, type: 'sine', duration: 0.20, volume: 0.045 });
      }

      playDragonCharge() {
        this.playTone({ freq: 140, endFreq: 480, type: 'sawtooth', duration: 0.32, volume: 0.10 });
        this.playNoise({ duration: 0.28, volume: 0.09, filterFreq: 950 });
      }

      playDragonSlam() {
        this.playNoise({ duration: 0.22, volume: 0.15, filterFreq: 310 });
        this.playTone({ freq: 135, endFreq: 48, type: 'triangle', duration: 0.22, volume: 0.15 });
      }

      playShieldAbsorb() {
        this.playTone({ freq: 720, endFreq: 1080, type: 'triangle', duration: 0.12, volume: 0.09 });
        this.playTone({ freq: 980, endFreq: 660, type: 'sine', duration: 0.11, volume: 0.07, delay: 0.03 });
      }

      playLowHpHeartbeat() {
        this.playTone({ freq: 76, endFreq: 52, type: 'sine', duration: 0.13, volume: 0.12 });
        this.playTone({ freq: 68, endFreq: 46, type: 'sine', duration: 0.15, volume: 0.10, delay: 0.16 });
      }

      playOrbMorph() {
        [440, 587.33, 880, 1174.66, 1567.98].forEach((f, i) => {
          this.playTone({ freq: f, type: 'sine', duration: 0.26, volume: 0.10, delay: i * 0.045 });
        });
      }

      playBossStomp() {
        this.playNoise({ duration: 0.38, volume: 0.18, filterFreq: 190 });
        this.playTone({ freq: 95, endFreq: 36, type: 'sawtooth', duration: 0.38, volume: 0.16 });
      }

      playBossPhaseShift() {
        this.playNoise({ duration: 0.65, volume: 0.17, filterFreq: 420 });
        [146.83, 174.61, 220.0, 293.66].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.92, type: 'sawtooth', duration: 0.50, volume: 0.11, delay: i * 0.07 });
        });
      }

      playBossUltCharge() {
        this.playTone({ freq: 110, endFreq: 440, type: 'sawtooth', duration: 0.68, volume: 0.13 });
        this.playTone({ freq: 220, endFreq: 660, type: 'triangle', duration: 0.62, volume: 0.09, delay: 0.08 });
      }

      playBossShieldBreak() {
        this.playNoise({ duration: 0.35, volume: 0.18, filterFreq: 2100 });
        [1046.5, 880, 1318.5, 1567.98].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.72, type: 'triangle', duration: 0.20, volume: 0.12, delay: i * 0.04 });
        });
      }

      playBossDefeat() {
        this.playNoise({ duration: 0.72, volume: 0.20, filterFreq: 320 });
        this.playTone({ freq: 130, endFreq: 38, type: 'sawtooth', duration: 0.70, volume: 0.16 });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.34, volume: 0.12, delay: 0.18 + i * 0.07 });
        });
      }

      playWitchBlink() {
        this.playTone({ freq: 980, endFreq: 420, type: 'sine', duration: 0.16, volume: 0.10 });
        this.playTone({ freq: 640, endFreq: 1240, type: 'triangle', duration: 0.14, volume: 0.08, delay: 0.05 });
      }

      playHexTotemSpawn() {
        [329.63, 392.0, 493.88, 622.25].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 0.96, type: 'triangle', duration: 0.28, volume: 0.10, delay: i * 0.06 });
        });
      }

      playHexTotemBreak() {
        this.playNoise({ duration: 0.22, volume: 0.14, filterFreq: 2400 });
        this.playTone({ freq: 1180, endFreq: 520, type: 'triangle', duration: 0.20, volume: 0.13 });
        this.playTone({ freq: 880, endFreq: 1480, type: 'sine', duration: 0.20, volume: 0.10, delay: 0.06 });
      }

      playRuneChime(step = 1) {
        const base = 587.33 * Math.pow(1.18, Math.max(0, step - 1));
        this.playTone({ freq: base, endFreq: base * 1.25, type: 'triangle', duration: 0.22, volume: 0.13 });
        this.playTone({ freq: base * 1.5, type: 'sine', duration: 0.22, volume: 0.09, delay: 0.05 });
      }

      playStormRedirect() {
        this.playNoise({ duration: 0.55, volume: 0.20, filterFreq: 1750 });
        this.playTone({ freq: 1480, endFreq: 220, type: 'sawtooth', duration: 0.48, volume: 0.14 });
        [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
          this.playTone({ freq: f, type: 'triangle', duration: 0.28, volume: 0.11, delay: 0.10 + i * 0.05 });
        });
      }

      playUiClick() {
        this.playTone({ freq: 680, endFreq: 860, type: 'sine', duration: 0.055, volume: 0.055 });
      }

      // ---- VICTORY TROPHY GEM PRIZE CEREMONY SFX ----
      playTrophyTap() {
        this.playTone({ freq: 440, endFreq: 880, type: 'triangle', duration: 0.18, volume: 0.14 });
        this.playTone({ freq: 659.25, endFreq: 1318.5, type: 'sine', duration: 0.22, volume: 0.11, delay: 0.05 });
        this.playNoise({ duration: 0.16, volume: 0.09, filterFreq: 1650 });
      }

      playTrophyTick(progress = 0) {
        const freq = 340 + progress * 420;
        this.playTone({ freq, endFreq: freq * 1.15, type: 'triangle', duration: 0.045, volume: 0.075 });
      }

      playTrophyCrack(intensity = 1) {
        this.playNoise({ duration: 0.14, volume: 0.10 + intensity * 0.03, filterFreq: 2200 + intensity * 350 });
        this.playTone({ freq: 220 + intensity * 140, endFreq: 520 + intensity * 200, type: 'sawtooth', duration: 0.16, volume: 0.09 });
      }

      playTrophyUpgrade(step = 1) {
        const root = 392 * Math.pow(1.19, step);
        [root, root * 1.25, root * 1.5].forEach((f, i) => {
          this.playTone({ freq: f, endFreq: f * 1.06, type: 'triangle', duration: 0.24, volume: 0.12, delay: i * 0.04 });
        });
        this.playNoise({ duration: 0.22, volume: 0.11, filterFreq: 1900 });
      }

      playTrophyReveal(tier = 1) {
        if (tier >= 11) {
          // Celestial / Transcendent Omniverse Grail Fanfare!
          this.playNoise({ duration: 0.90, volume: 0.20, filterFreq: 2800 });
          [196.0, 261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0, 2637.0].forEach((f, i) => {
            this.playTone({ freq: f, type: i % 2 === 0 ? 'triangle' : 'sine', duration: 0.72, volume: 0.14, delay: i * 0.048 });
          });
        } else if (tier >= 9) {
          // Mythic / Sovereign Cosmic Fanfare!
          this.playNoise({ duration: 0.65, volume: 0.18, filterFreq: 2400 });
          [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
            this.playTone({ freq: f, type: i % 2 === 0 ? 'triangle' : 'sine', duration: 0.55, volume: 0.13, delay: i * 0.045 });
          });
        } else if (tier >= 6) {
          // Epic / Ancient / Legendary Grand Fanfare!
          this.playNoise({ duration: 0.42, volume: 0.14, filterFreq: 1950 });
          [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
            this.playTone({ freq: f, type: 'triangle', duration: 0.42, volume: 0.13, delay: i * 0.055 });
          });
        } else if (tier >= 4) {
          // Rare / Superior Sparkle Fanfare!
          this.playNoise({ duration: 0.26, volume: 0.10, filterFreq: 1650 });
          [440.0, 554.37, 659.25, 880.0, 1108.73].forEach((f, i) => {
            this.playTone({ freq: f, type: 'triangle', duration: 0.32, volume: 0.12, delay: i * 0.055 });
          });
        } else {
          // Common / Uncommon / Fine Crystal Chime!
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone({ freq: f, type: 'sine', duration: 0.28, volume: 0.12, delay: i * 0.06 });
          });
        }
      }

      // ---- DRAMATIC STORY SLIDESHOW BACKSOUND & CINEMATIC TRANSITION SFX ----
      playStoryTransition(kind = 'intro') {
        this.unlock();
        if (kind === 'victory') {
          this.playNoise({ duration: 0.75, volume: 0.12, filterFreq: 1850 });
          [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone({ freq: f, type: 'triangle', duration: 0.65, volume: 0.10, delay: i * 0.065 });
          });
        } else if (kind === 'defeat') {
          this.playNoise({ duration: 0.85, volume: 0.13, filterFreq: 380 });
          [220.0, 207.65, 174.61, 146.83, 110.0].forEach((f, i) => {
            this.playTone({ freq: f, endFreq: f * 0.94, type: 'sawtooth', duration: 0.62, volume: 0.075, delay: i * 0.11 });
          });
        } else {
          this.playNoise({ duration: 0.55, volume: 0.09, filterFreq: 980 });
          [293.66, 349.23, 440.0, 587.33].forEach((f, i) => {
            this.playTone({ freq: f, type: 'sine', duration: 0.45, volume: 0.09, delay: i * 0.07 });
          });
        }
      }

      playStoryNext() {
        this.playTone({ freq: 523.25, endFreq: 659.25, type: 'sine', duration: 0.12, volume: 0.06 });
        this.playNoise({ duration: 0.07, volume: 0.035, filterFreq: 1800 });
      }

      playStoryThunder() {
        this.playNoise({ duration: 0.85, volume: 0.18, filterFreq: 420 });
        this.playTone({ freq: 115, endFreq: 38, type: 'sawtooth', duration: 0.78, volume: 0.13 });
        this.playTone({ freq: 622.25, endFreq: 293.66, type: 'triangle', duration: 0.35, volume: 0.08, delay: 0.04 });
      }

      setStoryMusicMood(mood) {
        if (this.storyMusicMood === mood && this.storyMusicTimer) return;
        this.storyMusicMood = mood;
        this.storyMusicStep = 0;
        if (!this.storyMusicTimer) {
          this.startStoryMusic(mood);
        }
      }

      startStoryMusic(mood = 'royal') {
        this.unlock();
        this.storyMusicMood = mood;
        if (this.storyMusicTimer) {
          clearInterval(this.storyMusicTimer);
          this.storyMusicTimer = null;
        }
        this.storyMusicStep = 0;

        const playStep = () => {
          if (this.muted || !this.ctx || document.hidden || (!gameState.storyActive && !gameState.creditsActive)) return;
          const step = this.storyMusicStep++;
          const m = this.storyMusicMood || 'royal';

          if (m === 'royal') {
            // Opulent Golden Casino Palace: Regal D-minor harp arpeggio & velvet brass swells
            const melody = [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63, 440.0, 523.25, 659.25, 587.33, 440.0, 349.23, 329.63];
            const bass = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 110.0, 110.0];
            const note = melody[step % melody.length];
            this.playTone({ freq: note, type: 'triangle', duration: 0.52, volume: 0.055 });
            this.playTone({ freq: note * 2, type: 'sine', duration: 0.28, volume: 0.022, delay: 0.05 });
            if (step % 2 === 0) {
              const bNote = bass[Math.floor(step / 2) % bass.length];
              this.playTone({ freq: bNote, type: 'sine', duration: 0.95, volume: 0.068 });
            }
          } else if (m === 'curse') {
            // Witch's Betrayal: Dark trembling cello drone, ominous tritone bells & tension pulse
            const eerie = [293.66, 311.13, 415.30, 311.13, 277.18, 293.66, 415.30, 220.0];
            const drone = [73.42, 73.42, 69.30, 65.41];
            const note = eerie[step % eerie.length];
            this.playTone({ freq: note, endFreq: note * 0.97, type: 'sawtooth', duration: 0.58, volume: 0.042 });
            if (step % 2 === 0) {
              const dNote = drone[Math.floor(step / 2) % drone.length];
              this.playTone({ freq: dNote, type: 'triangle', duration: 1.05, volume: 0.085 });
              this.playTone({ freq: dNote * 1.498, type: 'sine', duration: 0.95, volume: 0.045 });
            }
            if (step % 4 === 0) {
              this.playNoise({ duration: 0.42, volume: 0.045, filterFreq: 340 });
            }
          } else if (m === 'resolve') {
            // Heartfelt Lonely Piano -> Rising Heroic Determination in the Meadow!
            const piano = [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 392.0, 440.0, 349.23, 440.0, 523.25, 659.25, 587.33, 659.25, 698.46, 880.0];
            const chords = [146.83, 116.54, 130.81, 110.0];
            const note = piano[step % piano.length];
            this.playTone({ freq: note, type: 'sine', duration: 0.65, volume: 0.065 });
            this.playTone({ freq: note * 0.5, type: 'triangle', duration: 0.72, volume: 0.036 });
            if (step % 4 === 0) {
              const root = chords[Math.floor(step / 4) % chords.length];
              this.playTone({ freq: root, type: 'triangle', duration: 1.55, volume: 0.065 });
              this.playTone({ freq: root * 1.5, type: 'sine', duration: 1.45, volume: 0.042, delay: 0.04 });
            }
          } else if (m === 'victory') {
            // Emotional Redemption & Royal Triumph (Warm Major-Key Orchestral Swell + Shimmering Chimes!)
            const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 783.99, 587.33, 698.46, 880.0, 1174.66, 1046.5, 987.77, 783.99, 1046.5];
            const bass = [130.81, 174.61, 196.0, 130.81];
            const note = melody[step % melody.length];
            this.playTone({ freq: note, type: 'triangle', duration: 0.68, volume: 0.062 });
            this.playTone({ freq: note * 0.5, type: 'sine', duration: 0.75, volume: 0.042 });
            if (step % 4 === 0) {
              const root = bass[Math.floor(step / 4) % bass.length];
              this.playTone({ freq: root, type: 'sine', duration: 1.65, volume: 0.072 });
              this.playTone({ freq: root * 1.259, type: 'triangle', duration: 1.55, volume: 0.038, delay: 0.05 });
              this.playTone({ freq: root * 1.498, type: 'sine', duration: 1.55, volume: 0.038, delay: 0.10 });
            }
          } else {
            // Melancholic Defeat: Slow rain hiss, solitary weeping piano notes & distant tolling bell
            const sadPiano = [440.0, 392.0, 349.23, 329.63, 293.66, 0, 329.63, 293.66, 261.63, 246.94, 220.0, 0, 261.63, 293.66, 329.63, 220.0];
            const note = sadPiano[step % sadPiano.length];
            if (note > 0) {
              this.playTone({ freq: note, type: 'sine', duration: 0.92, volume: 0.060 });
              this.playTone({ freq: note * 0.5, type: 'triangle', duration: 1.05, volume: 0.032 });
            }
            if (step % 4 === 0) {
              this.playTone({ freq: 110.0, endFreq: 106.0, type: 'sine', duration: 1.85, volume: 0.065 });
              this.playNoise({ duration: 1.45, volume: 0.022, filterFreq: 1150 });
            }
          }
        };

        playStep();
        this.storyMusicTimer = setInterval(playStep, 430);
      }

      stopStoryMusic() {
        if (this.storyMusicTimer) {
          clearInterval(this.storyMusicTimer);
          this.storyMusicTimer = null;
        }
        this.storyMusicMood = null;
      }
    }

    const sound = new SoundEngine();

    /* =========================================================================
       3. GAME STATE & ENTITY CONTAINERS
       ========================================================================= */
    const gameState = {
      started: false,
      username: 'WormHero',
      coins: 0,
      totalCoinsEarned: 0,
      gems: 0,
      attempts: 0,
      gemPulls: 0,
      level: 1,
      exp: 0,
      expToNext: 30,
      isDragon: false,
      isSpinning: false,
      victory: false,
      gameOver: false,
      startTimeMs: 0,
      elapsedMs: 0,
      debtTimer: MINUS_COIN_LIMIT,
      bailoutCooldown: 0,
      modalOpen: false,
      finalBattleStarted: false,
      storyActive: false,
      creditsActive: false,
      extremeMode: false,
      lastDefeatReason: '',
      lastDefeatEmoji: '💀💸',
      lastThreatTierNotified: 0,
      pendingGachaSummons: { salamander: 0, crimson: 0 }
    };

    const player = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vz: 0,
      moveDist: 0,
      hopTimer: 0,
      hopCooldown: 0,
      twirlTimer: 0,
      attackCooldown: 0,
      invulnTimer: 0,
      magnetTimer: 0,
      turboTimer: 0,
      luckyTimer: 0,
      lightningTimer: 0,
      poisonTimer: 0,
      poisonAccum: 0,
      burnTimer: 0,
      burnAccum: 0,
      slowTimer: 0,
      stunTimer: 0,
      paralyzeTimer: 0,
      shotCount: 0,
      postHopAttackReady: false,
      killSpeedTimer: 0,
      frenzyTimer: 0,
      aegisTimer: 0,
      classPassiveTimer: 2.5,
      dragonBreathCd: 0,
      dragonRoarCd: 0,
      breathAnimTimer: 0,
      breathAnimMax: 0.90,
      breathAnimYaw: 0,
      roarAnimTimer: 0,
      roarAnimMax: 0.85,
      dragonElementCd: 0,
      elementAnimTimer: 0,
      elementAnimMax: 0.75,
      dragonRestCd: 0,
      restChannelTimer: 0,
      isResting: false,
      restChannelMax: 2.4,
      restPulseAccum: 0,
      restHealTotal: 0,
      restHealedSoFar: 0,
      restVisualGroup: null,
      knightResolveStacks: 0,
      rangerMomentumStacks: 0,
      rangerMomentumTimer: 0,
      alchemistHitCounter: 0,
      thiefBombCounter: 0,
      terraShieldTimer: 0,
      terraShieldAmount: 0,
      windMomentumTimer: 0,
      windMomentumStacks: 0,
      earthHitCounter: 0,
      lightHitCounter: 0,
      galaxyHitCounter: 0,
      seraphimInvulnTimer: 0,
      wasHopping: false,
      wingFlapAccum: 0,
      heartbeatAccum: 0,
      debtTickAccum: 0,
      grievousTimer: 0,      // -50% Healing for 4.0s after taking Final Boss damage
      exposedTimer: 0,       // Taking repeat boss hits within 3.5s adds +20%/stack (max +60%)
      exposedStacks: 0,
      counterSurgeTimer: 0,  // +40% Dragon DMG reward from Sanctuary Dome / Hex Totem shatter!
      dragonMouthOrb: null,
      dragonModels: {},
      activeDragonKey: null,
      dragonJaw: null,
      dragonTailSegments: [],
      dragonElementRig: null,
      dragonParticleHex: 0x34d399,
      wormElementRig: null,
      wormGearRig: null,
      wormGearItems: [],
      dragonRegenAccum: 0,
      auraBurnAccum: 0,
      dragonHp: DRAGON_BASE_MAX_HP,
      dragonMaxHp: DRAGON_BASE_MAX_HP,
      wormGroup: null,
      dragonGroup: null,
      electricAura: null,
      wormSegments: [],
      sproutGroup: null,
      dragonWings: []
    };

    const boss = {
      active: false,
      defeated: false,
      awakened: false,
      group: null,
      x: 0,
      y: 0,
      z: -36,
      yaw: 0,
      hp: 39100,
      maxHp: 39100,
      shield: 0,
      maxShield: 0,
      rapidHitCount: 0,
      rapidHitWindow: 0,
      adaptiveArmorTimer: 0,
      phase: 1,       // 1 (100-65%), 2 Enraged (65-30%), 3 Apex Meltdown (<30%)
      enraged: false,
      state: 'chase', // 'chase' | 'beam_charge' | 'beam_fire' | 'stomp_charge' | 'orb_barrage' | 'meteor_barrage' | 'dash_charge' | 'dash_active' | 'nova_pulse' | 'ult_charge' | 'stunned'
      stateTimer: 0,
      attackCooldown: 1.8,
      ultCooldown: 15.0,
      ultInterruptHp: 0,
      ultInterruptMax: 1200,
      specialSummonAccum: 0,
      dashDirX: 0,
      dashDirZ: 1,
      leapStartX: 0,
      leapStartZ: 0,
      leapTargetX: 0,
      leapTargetZ: 0,
      leapDur: 0.78,
      leapBlastRadius: 26,
      leapVisualMesh: null,
      bigCoinSpawnAccum: 0,
      beamMesh: null,
      stunVisualGroup: null,
      ultDomeMesh: null,
      beamYaw: 0,
      beamHitCooldown: 0,
      dorsalFins: [],
      legs: [],
      tail: null,
      hitFlash: 0,
      poisonTimer: 0,
      poisonDps: 0,
      poisonAccum: 0,
      burnTimer: 0,
      burnDps: 0,
      burnAccum: 0,
      dragonColCd: 0,
      burnInterval: 1.0
    };

    const witchBoss = {
      active: false,
      defeated: false,
      awakened: false,
      group: null,
      x: 0,
      y: 0,
      z: -32,
      yaw: 0,
      hp: 34000,
      maxHp: 34000,
      rapidHitCount: 0,
      rapidHitWindow: 0,
      adaptiveArmorTimer: 0,
      phase: 1,         // 1: 3-fan poison + spirits, 2: Godzilla + 5-fan + 2%/s regen + 5% heal, 3: Ghidorah + 10% heal + giant coin-destroying fireball
      orbitSign: 1,
      orbitSwitchTimer: 3.5,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 0,
      attackCooldown: 1.8,
      summonCooldown: 6.5,
      bossHealCooldown: 9.5,
      fireballCooldown: 7.5,
      hexTotemCooldown: 11.5,
      hexNovaCooldown: 7.5,
      stunnedTimer: 0,
      regenAccum: 0,
      hitFlash: 0,
      poisonTimer: 0,
      poisonDps: 0,
      poisonAccum: 0,
      burnTimer: 0,
      burnDps: 0,
      burnAccum: 0,
      burnInterval: 1.0,
      dragonColCd: 0,
      twinTails: [],
      staffGroup: null,
      auraRing: null,
      runesGroup: null,
      wingsGroup: null,
      broomGroup: null,
      eyeMeshes: []
    };

    const ghidorahBoss = {
      active: false,
      defeated: false,
      awakened: false,
      group: null,
      x: 0,
      y: 0,
      z: 36,
      yaw: 0,
      hp: 48300,
      maxHp: 48300,
      shield: 0,
      maxShield: 0,
      rapidHitCount: 0,
      rapidHitWindow: 0,
      adaptiveArmorTimer: 0,
      phase: 1,           // 1: lasers+barrage+poison/burn+chase+2% regen, 2: live player Element mirror + 3% regen, 3: ALL 5 Elements + 4% regen
      activeElement: null, // null | 'fire' | 'water' | 'earth' | 'wind' | 'lightning' | 'omni'
      state: 'hover',     // 'hover' | 'laser_charge' | 'laser_fire' | 'barrage' | 'fly_chase' | 'regen_cast'
      stateTimer: 0,
      attackCooldown: 1.8,
      regenCooldown: 10.0,
      stormConduitCooldown: 12.5,
      barrageLeft: 0,
      barrageTimer: 0,
      pursuitBoltAccum: 0,
      beamYaw: 0,
      beamHitCooldown: 0,
      flyAltitude: 2.5,
      hitFlash: 0,
      poisonTimer: 0,
      poisonDps: 0,
      poisonAccum: 0,
      burnTimer: 0,
      burnDps: 0,
      burnAccum: 0,
      burnInterval: 1.0,
      dragonColCd: 0,
      necks: [],
      wings: [],
      legs: [],
      tails: [],
      beams: [],
      eyeMeshes: [],
      elementRig: null
    };

    const bossMechanics = {
      hexTotems: [],        // Witch Phase 2/3 Blood Hex Totems (grants all Bosses 75% DMG Shield until shattered!)
      hexExposedTimer: 0,   // 5.0s +35% Boss Vulnerability after breaking all Hex Totems
      sanctuaryDome: null,  // Godzilla Atomic Extinction Golden Sanctuary Dome (safe shelter + Counter-Surge!)
      stormConduit: null    // Ghidorah 4.5s Sky-Storm Countdown + 3 Grounding Runes to redirect lightning!
    };

    function isAnyFinalBossActive() {
      const secretActive = Boolean(typeof window !== 'undefined' && window.SecretBossSystem && typeof window.SecretBossSystem.isValdrisFightActive === 'function' && window.SecretBossSystem.isValdrisFightActive());
      return Boolean(boss.active || witchBoss.active || ghidorahBoss.active || secretActive);
    }

    const cameraState = {
      yaw: 0,
      pitch: 0.36,
      distance: 13.5,
      dragging: false,
      lastX: 0,
      lastY: 0,
      hoverLastX: null,
      hoverLastY: null,
      dragDist: 0,
      shake: 0,
      ultZoomTimer: 0,
      shiftLock: false
    };

    const input = {
      keys: {},
      joyX: 0,
      joyY: 0,
      joyActive: false,
      joyTouchId: null,
      attackHeld: false,
      restHeld: false,
      altHeld: false
    };

    // World collections
    let scene, camera, renderer;
    const coinsList = [];
    const mapDiamondsList = [];
    const powerupsList = [];
    const enemiesList = [];
    const activePetsList = [];
    const playerProjectiles = [];
    const enemyProjectiles = [];
    const particlesList = [];
    const ringsList = [];
    const hazardsList = []; // Telegraphed AoE ground hazards (Volatile death bomb, Thunderstruck lightning, Godzilla meteors)
    const fireTrailsList = []; // Fan-shaped Dragon Solaris Cataclysm burning trails (ticks every 0.5s!)
    const enemyFireTrailsList = []; // Witch Phase 3 Coin-Destroying Fireball burning trails on the map!
    const skillVfxList = [];   // Dynamic 3D sweeping fire cones, roar sonic domes & wind-slash animations!
    const elementSkillsList = []; // Active multi-second Dragon [R] Elemental Skills
    const cloudsList = [];
    const ambientFirefliesList = []; // Scenic floating golden sun-motes / fireflies in the meadow
    let transformBeamMesh = null;
    let transformBeamTimer = 0;

    // Performance Frame Counter (powers per-frame getEquipmentBonuses() memoization!)
    let perfFrameId = 0;

    // Shared Three.js Geometries & Materials
    let coinGeo, coinMat, coinInnerGeo, coinInnerMat;
    let bigCoinGeo, bigCoinMat, bigCoinCoreGeo, bigCoinCoreMat, bigCoinHaloGeo, bigCoinHaloMat;
    let mapDiamondGeo, mapDiamondMat, mapDiamondHaloGeo, mapDiamondHaloMat;

