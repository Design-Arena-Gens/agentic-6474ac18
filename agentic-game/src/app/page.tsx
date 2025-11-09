"use client";

import { FormEvent, useMemo, useState } from "react";

type StatKey = "ninjutsu" | "taijutsu" | "genjutsu" | "tactics" | "speed";

type Stats = Record<StatKey, number>;

type ResourcePool = {
  chakra: number;
  stamina: number;
  health: number;
};

type Village = {
  id: string;
  name: string;
  description: string;
  passive: string;
  missionExpMultiplier?: number;
  missionReputationMultiplier?: number;
};

type Clan = {
  id: string;
  name: string;
  description: string;
  statBoost: Partial<Stats>;
  resourceBoost?: Partial<ResourcePool>;
  startingJutsu: string[];
};

type Specialization = {
  id: string;
  name: string;
  description: string;
  statBoost: Partial<Stats>;
  resourceBoost?: Partial<ResourcePool>;
  missionModifier?: Partial<Record<"success" | "reward", number>>;
  healingBonus?: number;
  startingJutsu: string[];
};

type MissionRank = "D" | "C" | "B" | "A" | "S";

type Mission = {
  id: string;
  rank: MissionRank;
  name: string;
  description: string;
  focus: StatKey;
  successRate: number;
  chakraCost: number;
  staminaCost: number;
  rewardExp: number;
  rewardCoins: number;
  rewardReputation: number;
  unlockLevel: number;
};

type ArenaOpponent = {
  id: string;
  name: string;
  title: string;
  level: number;
  stats: Stats;
  signature: string;
  rewardExp: number;
  rewardCoins: number;
  rewardReputation: number;
};

type MarketItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  effect: string;
  onUse: (player: Player) => Player;
};

type Player = {
  name: string;
  village: Village;
  clan: Clan;
  specialization: Specialization;
  level: number;
  rank: string;
  exp: number;
  nextLevelExp: number;
  stats: Stats;
  chakra: number;
  stamina: number;
  health: number;
  maxChakra: number;
  maxStamina: number;
  maxHealth: number;
  coins: number;
  reputation: number;
  jutsu: string[];
  inventory: string[];
  passives: string[];
};

type GamePhase = "intro" | "dashboard";

const statLabels: Record<StatKey, string> = {
  ninjutsu: "Ниндзюцу",
  taijutsu: "Тайдзюцу",
  genjutsu: "Гендзюцу",
  tactics: "Тактика",
  speed: "Скорость",
};

const baseStats: Stats = {
  ninjutsu: 10,
  taijutsu: 9,
  genjutsu: 8,
  tactics: 10,
  speed: 9,
};

const baseResources: ResourcePool = {
  chakra: 80,
  stamina: 80,
  health: 90,
};

const villages: Village[] = [
  {
    id: "leaf",
    name: "Коноха",
    description:
      "Центр мира шиноби, славится школой боевых искусств и дружеской атмосферой.",
    passive: "+5% к опыту за миссии и +3 к шансам успеха в заданиях низкого ранга.",
    missionExpMultiplier: 1.05,
  },
  {
    id: "sand",
    name: "Суна",
    description:
      "Жаркая пустынная крепость. Шиноби Суна известны точностью и стойкостью.",
    passive: "+1 к репутации за успешные миссии ранга C и выше.",
    missionReputationMultiplier: 1.2,
  },
  {
    id: "mist",
    name: "Киригакуре",
    description:
      "Туманный город клинков, где обучают монтажу и скрытности без компромиссов.",
    passive:
      "Оппоненты в арене получают -5% к шансу критических ударов против вас.",
  },
  {
    id: "cloud",
    name: "Кумогакуре",
    description:
      "Грозовые пики и бесконечные тренировки молний. Любят скорость и мощь.",
    passive: "+2 к скорости после каждого повышения ранга.",
  },
];

const clans: Clan[] = [
  {
    id: "uzumaki",
    name: "Узумаки",
    description:
      "Выдающиеся печатники и мастера чакры. Боевая выносливость легендарна.",
    statBoost: { ninjutsu: 2, tactics: 1 },
    resourceBoost: { chakra: 20, health: 10 },
    startingJutsu: ["Цепи Ада", "Печать Божественной Воронки"],
  },
  {
    id: "uchiha",
    name: "Учиха",
    description:
      "Шаринган, талант к иллюзиям и пламенная чакра делают их опасными соперниками.",
    statBoost: { ninjutsu: 3, genjutsu: 3 },
    resourceBoost: { chakra: 10 },
    startingJutsu: ["Огненная Тюрьма", "Шаринган: Чтение хода"],
  },
  {
    id: "hyuga",
    name: "Хьюга",
    description:
      "Бьякуган и мягкий кулак помогают контролировать чакру врагов и видеть сквозь стены.",
    statBoost: { taijutsu: 3, speed: 2 },
    resourceBoost: { stamina: 10 },
    startingJutsu: ["Небесная Пальма", "64 удара по точкам чакры"],
  },
  {
    id: "nara",
    name: "Нара",
    description:
      "Гении стратегии, владеющие тенями. Медлительны, но каждая атака просчитана.",
    statBoost: { tactics: 4, genjutsu: 2 },
    startingJutsu: ["Теневой Захват", "Теневой Штык"],
  },
  {
    id: "aburame",
    name: "Абураме",
    description:
      "Симбиотические насекомые помогают в разведке и ослабляют врага на дистанции.",
    statBoost: { tactics: 2, ninjutsu: 1, speed: 1 },
    startingJutsu: ["Рой Разрушителей", "Щит Хигари"],
  },
];

const specializations: Specialization[] = [
  {
    id: "strategist",
    name: "Полевая стратегия",
    description:
      "Ведёт бой из тени, усиливает команду и увеличивает шанс успеха в сложных миссиях.",
    statBoost: { tactics: 4, genjutsu: 1 },
    missionModifier: { success: 0.07 },
    startingJutsu: ["Печать Незримого Ордера"],
  },
  {
    id: "assassin",
    name: "Охотник АНБУ",
    description:
      "Спецоперации, скрытность и стремительные атаки. Значительный бонус к скорости.",
    statBoost: { speed: 4, ninjutsu: 2 },
    resourceBoost: { stamina: 10 },
    missionModifier: { success: 0.04, reward: 0.05 },
    startingJutsu: ["Техника Мгновенного шага", "Тайная Маска АНБУ"],
  },
  {
    id: "medic",
    name: "Медик-ниндзя",
    description:
      "Полевое лечение, поддержка союзников и невероятное чувство чакры.",
    statBoost: { ninjutsu: 2, genjutsu: 2, tactics: 1 },
    resourceBoost: { health: 10, chakra: 10 },
    healingBonus: 0.2,
    startingJutsu: ["Таинственное Рассечение Дьявола", "Медицинская Длань"],
  },
  {
    id: "sage",
    name: "Пути Отшельника",
    description:
      "Созерцание, энергия природы и глубокие знания о чакре. Сбалансированный рост.",
    statBoost: { ninjutsu: 2, tactics: 2, speed: 1 },
    resourceBoost: { chakra: 15, stamina: 5 },
    missionModifier: { reward: 0.08 },
    startingJutsu: ["Призыв Жабы", "Режим Отшельника: Основы"],
  },
];

const missions: Mission[] = [
  {
    id: "m1",
    rank: "D",
    name: "Патруль окраин",
    description: "Простая вылазка по периметру деревни, чтобы отпугнуть разбойников.",
    focus: "tactics",
    successRate: 0.62,
    chakraCost: 8,
    staminaCost: 12,
    rewardExp: 35,
    rewardCoins: 40,
    rewardReputation: 1,
    unlockLevel: 1,
  },
  {
    id: "m2",
    rank: "C",
    name: "Эскорт торговца",
    description: "Сопроводите караван через опасный район. Возможны засады.",
    focus: "ninjutsu",
    successRate: 0.55,
    chakraCost: 12,
    staminaCost: 18,
    rewardExp: 55,
    rewardCoins: 80,
    rewardReputation: 2,
    unlockLevel: 2,
  },
  {
    id: "m3",
    rank: "C",
    name: "Поиск пропавшего шиноби",
    description: "Нужно вычислить следы и вернуть беглеца. Сложность возросла.",
    focus: "genjutsu",
    successRate: 0.5,
    chakraCost: 14,
    staminaCost: 18,
    rewardExp: 70,
    rewardCoins: 95,
    rewardReputation: 3,
    unlockLevel: 3,
  },
  {
    id: "m4",
    rank: "B",
    name: "Скрытая операция",
    description:
      "Проникновение во вражеский лагерь, сбор данных и бесшумный уход.",
    focus: "speed",
    successRate: 0.45,
    chakraCost: 18,
    staminaCost: 24,
    rewardExp: 110,
    rewardCoins: 160,
    rewardReputation: 5,
    unlockLevel: 4,
  },
  {
    id: "m5",
    rank: "A",
    name: "Перехват посланника Акацки",
    description:
      "Высокий риск, но шанс сорвать планы преступной организации стоит этого.",
    focus: "ninjutsu",
    successRate: 0.38,
    chakraCost: 26,
    staminaCost: 28,
    rewardExp: 190,
    rewardCoins: 260,
    rewardReputation: 8,
    unlockLevel: 6,
  },
  {
    id: "m6",
    rank: "S",
    name: "Усмирение Зверя-Хвостатого",
    description:
      "Ваша команда должна сдержать разгневанного хвостатого, пока не прибудет подкрепление.",
    focus: "taijutsu",
    successRate: 0.27,
    chakraCost: 34,
    staminaCost: 32,
    rewardExp: 320,
    rewardCoins: 420,
    rewardReputation: 16,
    unlockLevel: 8,
  },
];

const arenaOpponents: ArenaOpponent[] = [
  {
    id: "enemy1",
    name: "Инузика Кен",
    title: "Повелитель клана Инузика",
    level: 3,
    stats: { ninjutsu: 16, taijutsu: 17, genjutsu: 9, tactics: 14, speed: 16 },
    signature: "Комбо Зубов и Когтей",
    rewardExp: 70,
    rewardCoins: 95,
    rewardReputation: 4,
  },
  {
    id: "enemy2",
    name: "Каге Аой",
    title: "Палач Молний",
    level: 5,
    stats: { ninjutsu: 22, taijutsu: 19, genjutsu: 14, tactics: 18, speed: 21 },
    signature: "Техника Триады Молний",
    rewardExp: 140,
    rewardCoins: 160,
    rewardReputation: 7,
  },
  {
    id: "enemy3",
    name: "Мирай Учиха",
    title: "Багровый Шаринган",
    level: 7,
    stats: { ninjutsu: 28, taijutsu: 20, genjutsu: 26, tactics: 22, speed: 24 },
    signature: "Цукиёми: Лезвие Ночи",
    rewardExp: 210,
    rewardCoins: 230,
    rewardReputation: 11,
  },
  {
    id: "enemy4",
    name: "Жрец Бьякуго",
    title: "Вратарь Священного Дерева",
    level: 9,
    stats: { ninjutsu: 32, taijutsu: 30, genjutsu: 24, tactics: 28, speed: 27 },
    signature: "Ритуал Жизни Сэндзю",
    rewardExp: 320,
    rewardCoins: 360,
    rewardReputation: 16,
  },
];

const marketItems: MarketItem[] = [
  {
    id: "elixir-chakra",
    name: "Эликсир чакры",
    description: "Восстанавливает 35 ед. чакры и заряжает вас энергией природы.",
    price: 90,
    effect: "+35 чакры",
    onUse: (player) => ({
      ...player,
      chakra: Math.min(player.chakra + 35, player.maxChakra),
    }),
  },
  {
    id: "medkit",
    name: "Продвинутая аптечка",
    description:
      "Восстанавливает 40 ед. здоровья. Медики усиливают эффект на 20%.",
    price: 110,
    effect: "+40 здоровья",
    onUse: (player) => {
      const bonus =
        player.specialization.healingBonus !== undefined
          ? 1 + player.specialization.healingBonus
          : 1;
      const heal = Math.round(40 * bonus);
      return {
        ...player,
        health: Math.min(player.health + heal, player.maxHealth),
      };
    },
  },
  {
    id: "seal-scroll",
    name: "Свиток печатей",
    description:
      "Добавляет новую технику печатей. Улучшает тактику на +2 при первом использовании.",
    price: 160,
    effect: "Новая техника, +2 тактика",
    onUse: (player) => {
      const alreadyHave = player.jutsu.includes("Печать Вихря Конохи");
      return {
        ...player,
        stats: {
          ...player.stats,
          tactics: player.stats.tactics + (alreadyHave ? 0 : 2),
        },
        jutsu: alreadyHave
          ? player.jutsu
          : [...player.jutsu, "Печать Вихря Конохи"],
      };
    },
  },
];

const rankByLevel = (level: number): string => {
  if (level >= 12) return "АНБУ-капитан";
  if (level >= 9) return "Джонин";
  if (level >= 6) return "Тёнин";
  if (level >= 3) return "Чуунин";
  return "Генин";
};

const experienceForLevel = (level: number): number =>
  Math.round(120 + Math.pow(level + 1, 1.85) * 55);

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const getMissionColor = (rank: MissionRank): string => {
  switch (rank) {
    case "D":
      return "bg-emerald-500/10 border-emerald-500/40";
    case "C":
      return "bg-sky-500/10 border-sky-500/40";
    case "B":
      return "bg-violet-500/10 border-violet-500/40";
    case "A":
      return "bg-amber-500/10 border-amber-500/40";
    case "S":
      return "bg-rose-500/10 border-rose-500/40";
    default:
      return "bg-zinc-800/60 border-zinc-700";
  }
};

const statScore = (stats: Stats): number =>
  stats.ninjutsu +
  stats.taijutsu +
  stats.genjutsu +
  stats.tactics +
  stats.speed;

const createRng = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rng = createRng(Date.now());

const createPlayer = ({
  name,
  village,
  clan,
  specialization,
}: {
  name: string;
  village: Village;
  clan: Clan;
  specialization: Specialization;
}): Player => {
  const stats: Stats = { ...baseStats };
  const applyStatBoost = (boost: Partial<Stats>) => {
    (Object.keys(boost) as StatKey[]).forEach((key) => {
      const value = boost[key];
      if (value) {
        stats[key] += value;
      }
    });
  };

  applyStatBoost(clan.statBoost);
  applyStatBoost(specialization.statBoost);

  const resources: ResourcePool = { ...baseResources };
  const applyResources = (boost?: Partial<ResourcePool>) => {
    if (!boost) return;
    resources.chakra += boost.chakra ?? 0;
    resources.stamina += boost.stamina ?? 0;
    resources.health += boost.health ?? 0;
  };

  applyResources(clan.resourceBoost);
  applyResources(specialization.resourceBoost);

  const jutsu = Array.from(
    new Set([
      ...clan.startingJutsu,
      ...specialization.startingJutsu,
      "Техника Теневого Клона",
    ])
  );

  const passives = [
    village.passive,
    `Натренирован ${clan.name} (+${Object.values(clan.statBoost).reduce(
      (acc, curr) => acc + (curr ?? 0),
      0
    )} к параметрам)`,
  ];

  return {
    name,
    village,
    clan,
    specialization,
    level: 1,
    rank: rankByLevel(1),
    exp: 0,
    nextLevelExp: experienceForLevel(1),
    stats,
    chakra: resources.chakra,
    stamina: resources.stamina,
    health: resources.health,
    maxChakra: resources.chakra,
    maxStamina: resources.stamina,
    maxHealth: resources.health,
    coins: 160,
    reputation: 0,
    jutsu,
    inventory: ["Кунай", "Шурикен", "Свиток Подзарядки"],
    passives,
  };
};

const applyExperience = (player: Player, amount: number): Player => {
  let exp = player.exp + Math.round(amount);
  let level = player.level;
  let nextLevelExp = player.nextLevelExp;
  let stats = { ...player.stats };
  let maxChakra = player.maxChakra;
  let maxStamina = player.maxStamina;
  let maxHealth = player.maxHealth;
  let chakra = player.chakra;
  let stamina = player.stamina;
  let health = player.health;

  while (exp >= nextLevelExp) {
    exp -= nextLevelExp;
    level += 1;
    stats = {
      ninjutsu: stats.ninjutsu + 3,
      taijutsu: stats.taijutsu + 3,
      genjutsu: stats.genjutsu + 2,
      tactics: stats.tactics + 3,
      speed: stats.speed + 3,
    };
    maxChakra += 6;
    maxStamina += 5;
    maxHealth += 6;
    chakra = Math.min(maxChakra, chakra + 6);
    stamina = Math.min(maxStamina, stamina + 5);
    health = Math.min(maxHealth, health + 6);
    nextLevelExp = experienceForLevel(level);
  }

  const nextRank = rankByLevel(level);
  return {
    ...player,
    exp,
    level,
    nextLevelExp,
    stats,
    maxChakra,
    maxStamina,
    maxHealth,
    chakra,
    stamina,
    health,
    rank: nextRank,
  };
};

const mergeLog = (prev: string[], entry: string) => {
  const next = [entry, ...prev];
  if (next.length > 30) next.pop();
  return next;
};

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

const shouldUnlockOpponent = (player: Player, opponent: ArenaOpponent) =>
  player.level >= opponent.level - 1;

export default function Home() {
  const [phase, setPhase] = useState<GamePhase>("intro");
  const [player, setPlayer] = useState<Player | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [day, setDay] = useState(1);

  const availableMissions = useMemo(() => {
    if (!player) return missions.filter((mission) => mission.unlockLevel === 1);
    return missions.filter((mission) => mission.unlockLevel <= player.level + 1);
  }, [player]);

  const handleCreatePlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = (formData.get("name") as string)?.trim() || "Безымянный";
    const villageId = formData.get("village") as string;
    const clanId = formData.get("clan") as string;
    const specializationId = formData.get("specialization") as string;

    const village =
      villages.find((item) => item.id === villageId) ?? villages[0];
    const clan = clans.find((item) => item.id === clanId) ?? clans[0];
    const specialization =
      specializations.find((item) => item.id === specializationId) ??
      specializations[0];

    const newPlayer = createPlayer({ name, village, clan, specialization });
    setPlayer(newPlayer);
    setPhase("dashboard");
    setLog([
      `День ${day}. ${newPlayer.name} из ${newPlayer.village.name} вступает на путь шиноби.`,
      `${newPlayer.clan.name} приветствуют нового ученика. Ранг: ${newPlayer.rank}.`,
    ]);
  };

  const pushLog = (entry: string) => {
    setLog((prev) => mergeLog(prev, `День ${day}: ${entry}`));
  };

  const handleTrain = (stat: StatKey) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      if (prev.stamina < 15 || prev.chakra < 10) {
        pushLog("Недостаточно энергии для тренировки. Отдохните или восстановитесь.");
        return prev;
      }

      const masteryBonus =
        prev.specialization.id === "strategist" && stat === "tactics" ? 2 : 0;
      const gain = 3 + masteryBonus;

      const updated: Player = {
        ...prev,
        stats: {
          ...prev.stats,
          [stat]: prev.stats[stat] + gain,
        },
        stamina: Math.max(prev.stamina - 15, 0),
        chakra: Math.max(prev.chakra - 10, 0),
        reputation: prev.reputation + (stat === "tactics" ? 0.5 : 0),
      };

      pushLog(
        `Тренировка ${statLabels[stat]} завершена. +${gain} к параметру, выносливость ${updated.stamina}/${updated.maxStamina}.`
      );
      return updated;
    });
  };

  const calculateMissionChance = (mission: Mission, hero: Player): number => {
    const base = mission.successRate;
    const statImpact = hero.stats[mission.focus] * 0.015;
    const levelImpact = hero.level * 0.01;
    const reputationImpact = hero.reputation * 0.004;
    const specializationBonus =
      hero.specialization.missionModifier?.success ?? 0;
    const villageBonus = hero.village.id === "leaf" && mission.rank === "D" ? 0.03 : 0;
    const difficultyPenalty =
      mission.rank === "A"
        ? 0.05
        : mission.rank === "S"
        ? 0.1
        : mission.rank === "B"
        ? 0.03
        : 0;

    const finalChance = clamp(
      base + statImpact + levelImpact + reputationImpact + specializationBonus + villageBonus - difficultyPenalty,
      0.15,
      0.93
    );
    return finalChance;
  };

  const handleMission = (mission: Mission) => {
    if (!player) return;
    if (player.stamina < mission.staminaCost || player.chakra < mission.chakraCost) {
      pushLog("Вы слишком устали для этой миссии. Попробуйте что-то проще или восстановитесь.");
      return;
    }

    const chance = calculateMissionChance(mission, player);
    const roll = rng();
    const success = roll < chance;
    const rewardExp =
      mission.rewardExp *
      (player.village.missionExpMultiplier ?? 1) *
      (1 + (player.specialization.missionModifier?.reward ?? 0));
    const rewardCoins =
      mission.rewardCoins *
      (1 + (player.specialization.missionModifier?.reward ?? 0));
    const rewardReputation =
      mission.rewardReputation *
      (player.village.missionReputationMultiplier ?? 1);

    setPlayer((prev) => {
      if (!prev) return prev;
      const updatedBase: Player = {
        ...prev,
        chakra: clamp(prev.chakra - mission.chakraCost, 0, prev.maxChakra),
        stamina: clamp(prev.stamina - mission.staminaCost, 0, prev.maxStamina),
      };

      if (success) {
        let updated = applyExperience(updatedBase, rewardExp);
        updated = {
          ...updated,
          coins: updated.coins + Math.round(rewardCoins),
          reputation: updated.reputation + rewardReputation,
        };
        if (mission.rank === "A" && rng() < 0.35) {
          const newJutsu = "Боевой Клон из Тени";
          if (!updated.jutsu.includes(newJutsu)) {
            updated = { ...updated, jutsu: [...updated.jutsu, newJutsu] };
            pushLog(
              `${mission.name}: вы изучили новую технику "${newJutsu}".`
            );
          }
        }
        pushLog(
          `${mission.rank}-ранг "${mission.name}" выполнена. Награды: ${Math.round(
            rewardExp
          )} опыта, ${Math.round(rewardCoins)} рё, +${Math.round(
            rewardReputation
          )} репутации. Шанс успеха был ${formatPercent(chance)}.`
        );
        return updated;
      }

      const damage = mission.rank === "S" ? 25 : mission.rank === "A" ? 20 : 12;
      const updated = {
        ...updatedBase,
        health: clamp(updatedBase.health - damage, 1, updatedBase.maxHealth),
        coins: Math.max(updatedBase.coins - Math.round(rewardCoins / 3), 0),
        reputation: Math.max(updatedBase.reputation - 2, 0),
      };
      pushLog(
        `${mission.rank}-ранг "${mission.name}" провалена (${formatPercent(
          chance
        )} шанс). Потеряно ${damage} здоровья и ${Math.round(
          rewardCoins / 3
        )} рё.`
      );
      return updated;
    });
  };

  const handleRest = () => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const chakraRecovery = Math.round(prev.maxChakra * 0.35);
      const staminaRecovery = Math.round(prev.maxStamina * 0.45);
      const healthRecovery = Math.round(prev.maxHealth * 0.25);

      const updated: Player = {
        ...prev,
        chakra: clamp(prev.chakra + chakraRecovery, 0, prev.maxChakra),
        stamina: clamp(prev.stamina + staminaRecovery, 0, prev.maxStamina),
        health: clamp(prev.health + healthRecovery, 0, prev.maxHealth),
      };

      pushLog(
        `Отдых приносит +${chakraRecovery} чакры, +${staminaRecovery} выносливости, +${healthRecovery} здоровья.`
      );
      return updated;
    });
    setDay((prev) => prev + 1);
  };

  const handleAdvanceDay = () => {
    setDay((prev) => prev + 1);
    pushLog("Новый день приносит свежие возможности. Проверьте рынок и миссии.");
    setPlayer((prev) => {
      if (!prev) return prev;
      const regen = {
        chakra: Math.round(prev.maxChakra * 0.15),
        stamina: Math.round(prev.maxStamina * 0.2),
        health: Math.round(prev.maxHealth * 0.12),
      };
      return {
        ...prev,
        chakra: clamp(prev.chakra + regen.chakra, 0, prev.maxChakra),
        stamina: clamp(prev.stamina + regen.stamina, 0, prev.maxStamina),
        health: clamp(prev.health + regen.health, 0, prev.maxHealth),
      };
    });
  };

  const simulateArena = (opponent: ArenaOpponent) => {
    if (!player) return;
    if (player.chakra < 25 || player.stamina < 25) {
      pushLog("Для арены требуется минимум 25 чакры и выносливости.");
      return;
    }

    setPlayer((prev) => {
      if (!prev) return prev;
      const heroPower =
        statScore(prev.stats) * 1.1 +
        prev.level * 12 +
        prev.reputation * 2 +
        rng() * 22;
      const enemyPower =
        statScore(opponent.stats) * 1.08 +
        opponent.level * 14 +
        rng() * 20;

      const success = heroPower > enemyPower;
      const healthCost = success ? 16 : 28;

      const updatedBase: Player = {
        ...prev,
        chakra: Math.max(prev.chakra - 24, 0),
        stamina: Math.max(prev.stamina - 24, 0),
        health: clamp(prev.health - healthCost, 1, prev.maxHealth),
      };

      if (success) {
        const reward = applyExperience(updatedBase, opponent.rewardExp);
        const final: Player = {
          ...reward,
          coins: reward.coins + opponent.rewardCoins,
          reputation: reward.reputation + opponent.rewardReputation,
        };
        pushLog(
          `Победа над ${opponent.title} ${opponent.name}. Трофеи: ${opponent.rewardExp} опыта, ${opponent.rewardCoins} рё, +${opponent.rewardReputation} репутации.`
        );
        return final;
      }

      const penaltyCoins = Math.round(opponent.rewardCoins / 2);
      const final: Player = {
        ...updatedBase,
        coins: Math.max(updatedBase.coins - penaltyCoins, 0),
        reputation: Math.max(updatedBase.reputation - 3, 0),
      };
      pushLog(
        `Арена проиграна против ${opponent.name}. Потери: ${penaltyCoins} рё и урон ${healthCost}.`
      );
      return final;
    });
  };

  const handleItemPurchase = (item: MarketItem) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      if (prev.coins < item.price) {
        pushLog("Недостаточно средств для покупки этого предмета.");
        return prev;
      }
      const updated = item.onUse({
        ...prev,
        coins: prev.coins - item.price,
      });
      pushLog(
        `Приобретено "${item.name}" за ${item.price} рё. Эффект: ${item.effect}.`
      );
      return {
        ...updated,
        inventory: updated.inventory.includes(item.name)
          ? updated.inventory
          : [...updated.inventory, item.name],
      };
    });
  };

  const renderResourceBar = (
    label: string,
    current: number,
    max: number,
    color: string
  ) => {
    const percentage = Math.round((current / max) * 100);
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm text-zinc-300">
          <span>{label}</span>
          <span>
            {current}/{max} ({percentage}%)
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full ${color}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  };

  const renderIntro = () => (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-16 md:px-8">
      <header className="space-y-4 text-center md:text-left">
        <p className="text-sm uppercase tracking-[0.3em] text-amber-400/80">
          Naruto · Shadow Web
        </p>
        <h1 className="text-4xl font-semibold text-white sm:text-5xl">
          Мир Теней: Возрождение в эпохе Наруто
        </h1>
        <p className="text-lg text-zinc-300 md:max-w-2xl">
          Создай собственного шиноби, развивай деревню и брось вызов легендам.
          Классическая WAP-формула с современным интерфейсом и богатой
          историей.
        </p>
      </header>

      <form
        onSubmit={handleCreatePlayer}
        className="grid gap-8 rounded-3xl border border-amber-500/20 bg-zinc-900/50 p-6 shadow-xl shadow-amber-500/5 backdrop-blur md:grid-cols-2 md:p-10"
      >
        <div className="space-y-6">
          <div>
            <label className="text-sm uppercase tracking-wide text-amber-300/80">
              Имя шиноби
            </label>
            <input
              name="name"
              maxLength={20}
              placeholder="Например, Кэнджи"
              className="mt-2 w-full rounded-xl border border-amber-500/20 bg-zinc-950 px-4 py-3 text-base text-zinc-100 outline-none ring-amber-400/30 transition focus:ring-2"
              required
            />
          </div>
          <div>
            <label className="text-sm uppercase tracking-wide text-amber-300/80">
              Деревня
            </label>
            <div className="mt-2 space-y-2">
              {villages.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer flex-col gap-1 rounded-xl border border-amber-500/10 bg-zinc-950/80 px-4 py-3 hover:border-amber-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="village"
                        value={item.id}
                        defaultChecked={item.id === villages[0].id}
                      />
                      <span className="text-lg font-medium text-zinc-100">
                        {item.name}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-400">{item.description}</p>
                  <p className="text-xs text-amber-300/80">{item.passive}</p>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="text-sm uppercase tracking-wide text-amber-300/80">
              Клан
            </label>
            <div className="mt-2 flex flex-col gap-2">
              {clans.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer flex-col gap-1 rounded-xl border border-violet-500/10 bg-zinc-950/80 px-4 py-3 hover:border-violet-500/40"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="clan"
                      value={item.id}
                      defaultChecked={item.id === clans[0].id}
                    />
                    <span className="text-lg font-medium text-zinc-100">
                      {item.name}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400">{item.description}</p>
                  <p className="text-xs text-violet-300/80">
                    Стартовые техники: {item.startingJutsu.join(", ")}
                  </p>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm uppercase tracking-wide text-amber-300/80">
              Специализация
            </label>
            <div className="mt-2 flex flex-col gap-2">
              {specializations.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer flex-col gap-1 rounded-xl border border-emerald-500/10 bg-zinc-950/80 px-4 py-3 hover:border-emerald-500/40"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="specialization"
                      value={item.id}
                      defaultChecked={item.id === specializations[0].id}
                    />
                    <span className="text-lg font-medium text-zinc-100">
                      {item.name}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400">{item.description}</p>
                </label>
              ))}
            </div>
          </div>
        </div>
        <button
          type="submit"
          className="md:col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3 text-lg font-semibold text-zinc-950 transition hover:bg-amber-400"
        >
          Начать путь шиноби
        </button>
      </form>
    </div>
  );

  const renderStatsCard = () => {
    if (!player) return null;
    return (
      <div className="flex flex-col gap-6 rounded-3xl border border-amber-500/20 bg-zinc-900/60 p-6 backdrop-blur">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-white">
              {player.name} · {player.rank}
            </h2>
            <p className="text-sm text-zinc-400">
              {player.village.name} · Клан {player.clan.name}
            </p>
            <p className="mt-1 text-sm text-amber-400/90">
              Специализация: {player.specialization.name}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 px-3 py-2 text-right">
            <p className="text-sm uppercase text-amber-300/80">Уровень</p>
            <p className="text-3xl font-semibold text-amber-400">
              {player.level}
            </p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {renderResourceBar("Чакра", player.chakra, player.maxChakra, "bg-sky-500")}
          {renderResourceBar(
            "Выносливость",
            player.stamina,
            player.maxStamina,
            "bg-emerald-500"
          )}
          {renderResourceBar(
            "Здоровье",
            player.health,
            player.maxHealth,
            "bg-rose-500"
          )}
          <div className="space-y-2 rounded-2xl border border-zinc-700/60 bg-zinc-950/50 p-4">
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Опыт</span>
              <span>
                {player.exp}/{player.nextLevelExp}
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-amber-400"
                style={{
                  width: `${clamp(
                    (player.exp / player.nextLevelExp) * 100,
                    0,
                    100
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-sm text-amber-300/80">
              <span>Репутация: {Math.round(player.reputation)}</span>
              <span>Монет: {player.coins}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/20 bg-zinc-950/40 p-4">
            <p className="text-sm uppercase tracking-widest text-emerald-300/80">
              Параметры
            </p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-200">
              {(Object.keys(player.stats) as StatKey[]).map((stat) => (
                <li className="flex justify-between" key={stat}>
                  <span>{statLabels[stat]}</span>
                  <span className="font-semibold text-emerald-300">
                    {player.stats[stat]}
                  </span>
                </li>
              ))}
              <li className="flex justify-between border-t border-emerald-500/10 pt-2 text-xs text-zinc-400">
                <span>Суммарный рейтинг</span>
                <span>{statScore(player.stats)}</span>
              </li>
            </ul>
          </div>
          <div className="rounded-2xl border border-violet-500/20 bg-zinc-950/40 p-4">
            <p className="text-sm uppercase tracking-widest text-violet-300/80">
              Техники и пассивы
            </p>
            <div className="mt-3 space-y-2 text-sm text-zinc-200">
              <div>
                <p className="text-xs text-zinc-400">Техники:</p>
                <p>{player.jutsu.join(", ")}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Пассивы:</p>
                <ul className="space-y-1">
                  {player.passives.map((item) => (
                    <li key={item} className="text-xs text-zinc-300">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderActions = () => {
    if (!player) return null;
    return (
      <div className="grid gap-6 lg:grid-cols-[2fr,3fr] xl:grid-cols-[1.3fr,2fr,1.2fr]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-emerald-500/20 bg-zinc-900/60 p-5">
            <h3 className="text-lg font-semibold text-white">Тренировки</h3>
            <p className="text-sm text-zinc-400">
              Выберите направление, чтобы увеличить параметры и получить
              дополнительную репутацию.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {(Object.keys(player.stats) as StatKey[]).map((stat) => (
                <button
                  key={stat}
                  onClick={() => handleTrain(stat)}
                  className="rounded-xl border border-emerald-500/10 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-200 transition hover:border-emerald-400/40 hover:bg-emerald-400/10"
                >
                  {statLabels[stat]}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-sky-500/20 bg-zinc-900/60 p-5">
            <h3 className="text-lg font-semibold text-white">Арена легенд</h3>
            <p className="text-sm text-zinc-400">
              Испытайте себя против ярких шиноби. Победа приносит редкие награды.
            </p>
            <div className="mt-4 space-y-3">
              {arenaOpponents.map((opponent) => {
                const available =
                  player && shouldUnlockOpponent(player, opponent);
                return (
                  <button
                    key={opponent.id}
                    disabled={!available}
                    onClick={() => simulateArena(opponent)}
                    className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                      available
                        ? "border-sky-500/30 bg-sky-500/10 hover:border-sky-400/60 hover:bg-sky-400/10"
                        : "cursor-not-allowed border-zinc-700/50 bg-zinc-800/40 text-zinc-500"
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-sky-200">
                        {opponent.title}
                      </span>
                      <span className="text-xs text-zinc-300">
                        Уровень {opponent.level}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      {opponent.name} · {opponent.signature}
                    </p>
                    <p className="text-xs text-zinc-400">
                      Награда: {opponent.rewardExp} опыта · {opponent.rewardCoins} рё
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-400/20 bg-zinc-900/60 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Миссии</h3>
              <button
                onClick={handleAdvanceDay}
                className="rounded-full border border-amber-400/40 px-3 py-1 text-xs text-amber-300 transition hover:bg-amber-500/10"
              >
                Обновить день
              </button>
            </div>
            <p className="text-sm text-zinc-400">
              Выбирайте задание, учитывая свою выносливость и уровень. Шанс успеха
              зависит от параметров и репутации.
            </p>
            <div className="mt-4 grid gap-4">
              {availableMissions.map((mission) => {
                const chance = player
                  ? formatPercent(calculateMissionChance(mission, player))
                  : "0%";
                return (
                  <div
                    key={mission.id}
                    className={`rounded-2xl border ${getMissionColor(
                      mission.rank
                    )} p-4`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-amber-300 font-semibold">
                        {mission.rank}-ранг · {mission.name}
                      </span>
                      <span className="text-xs text-zinc-300">
                        Требует: {mission.staminaCost} вын., {mission.chakraCost} чакры
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-zinc-200">
                      {mission.description}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
                      <span>Фокус: {statLabels[mission.focus]}</span>
                      <span>Шанс успеха: {chance}</span>
                      <span>
                        Награда: {mission.rewardExp} опыта · {mission.rewardCoins} рё ·
                        +{mission.rewardReputation} реп.
                      </span>
                    </div>
                    <button
                      onClick={() => handleMission(mission)}
                      className="mt-3 w-full rounded-xl bg-amber-400/80 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
                    >
                      Выполнить миссию
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-3xl border border-emerald-400/20 bg-zinc-900/60 p-5">
            <h3 className="text-lg font-semibold text-white">Рынок снабжения</h3>
            <p className="text-sm text-zinc-400">
              Используйте рё, чтобы приобрести полезные предметы. Эффект применяется
              сразу.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {marketItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleItemPurchase(item)}
                  className="flex h-full flex-col justify-between rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-left transition hover:border-emerald-300/50 hover:bg-emerald-400/10"
                >
                  <div>
                    <div className="flex items-center justify-between text-sm text-emerald-200">
                      <span className="font-semibold">{item.name}</span>
                      <span>{item.price} рё</span>
                    </div>
                    <p className="mt-2 text-xs text-zinc-200">
                      {item.description}
                    </p>
                  </div>
                  <p className="mt-3 text-xs uppercase tracking-[0.2em] text-emerald-300/80">
                    {item.effect}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-rose-400/10 bg-zinc-900/60 p-5">
            <h3 className="text-lg font-semibold text-white">Отдых и хроники</h3>
            <button
              onClick={handleRest}
              className="mt-2 w-full rounded-xl border border-rose-400/20 bg-rose-500/80 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              Отдохнуть в деревне
            </button>
            <div className="mt-4 space-y-3 text-xs text-zinc-300">
              <p>
                День:{" "}
                <span className="font-semibold text-rose-200">{day}</span>
              </p>
              <p>Суммарные задания: {log.length}</p>
              <p>Инвентарь: {player.inventory.join(", ")}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-700/60 bg-zinc-950/50 p-5">
            <h3 className="text-lg font-semibold text-white">Лента событий</h3>
            <div className="mt-3 h-64 space-y-3 overflow-y-auto pr-2 text-sm text-zinc-300">
              {log.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Здесь появятся отчёты о миссиях, тренировках и событиях арены.
                </p>
              ) : (
                log.map((entry, index) => (
                  <p
                    key={`${entry}-${index}`}
                    className="rounded-xl border border-zinc-700/40 bg-zinc-900/60 px-3 py-2"
                  >
                    {entry}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 pb-20 font-sans text-zinc-100">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(251,191,36,0.12),_rgba(24,24,27,0)_55%)]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_bottom,_rgba(59,130,246,0.14),_rgba(24,24,27,0)_60%)]" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 md:px-8">
        {phase === "intro" ? (
          renderIntro()
        ) : (
          <>
            {renderStatsCard()}
            {renderActions()}
          </>
        )}
      </main>
    </div>
  );
}
