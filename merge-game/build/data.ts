import type { MaterialKey, DirectionKey, FacilityConfig, GearConfig, EnemyConfig, StoryState, MaterialConfig, NationState, NationFacilityConfig } from './types';

export const CONFIG = {
    completeBonus: 1000,
    harvestRate: 16,
    cardMax: 16,
    partyMax: 6,
    staminaMax: 3,
    regenDays: 2,
};

export const SAVE_KEY = 'xyz';
export const CONFIG_GEAR = { buybackRate: 0.5, heroPower: 10 };

export const GEAR: Record<string, GearConfig> = {
    wood_sword: { needs: null, name: '木の武具', power: 3, cost: { wood: 10 } },
    stone_sword: { needs: null, name: '石の武具', power: 6, cost: { stone: 15, wood: 5 } },
    copper_sword: { needs: 'copper_mine', name: '銅の武具', power: 10, cost: { copper: 15, wood: 5 } },
    iron_sword: { needs: 'iron_mine', name: '鉄の武具', power: 16, cost: { iron: 20, wood: 5 } },
};

export const HERO_TYPES: Record<string, { name: string; desc: string; cost: number; type: string; needs?: string }> = {
    single: { name: '新人勇者', desc: '外征1回', cost: 25, type: 'single' },
    permanent: { name: '勇者', desc: '永久雇用', cost: 100, type: 'permanent' },
    soldier: { name: '傭兵', desc: '酒場仲間', cost: 50, type: 'soldier', needs: 'tavern' },
    mage: { name: '魔法使い', desc: '酒場仲間', cost: 75, type: 'mage', needs: 'tavern' },
    priest: { name: '僧侶', desc: '酒場仲間', cost: 120, type: 'priest', needs: 'tavern' },
};

export const MATERIALS: Record<MaterialKey, MaterialConfig> = {
    wood: { name: '木材', sell: 2, cardBg: '#8d5524', cardBd: '#ffcc99', matBg: '#5c3a21', matFg: '#ffe0b2', matBd: '#ffb74d' },
    stone: { name: '石材', sell: 3, cardBg: '#708090', cardBd: '#dcdcdc', matBg: '#3b4c5c', matFg: '#e0f7fa', matBd: '#4dd0e1' },
    copper: { name: '銅', sell: 5, start: [2], cardBg: '#d4552b', cardBd: '#ffb199', matBg: '#8a2a14', matFg: '#ffd6c9', matBd: '#ff6b4a' },
    iron: { name: '鉄', sell: 8, start: [2], cardBg: '#3f3d9e', cardBd: '#b9b4ff', matBg: '#1e1b4b', matFg: '#e0deff', matBd: '#8b7cf6' },
    water: { name: '水', sell: 2, start: [1, 2], cardBg: '#1565c0', cardBd: '#90caf9', matBg: '#0d2f52', matFg: '#d6ecff', matBd: '#42a5f5' },
    crop: { name: '農作物', sell: 2, start: [1, 2], cardBg: '#7c9420', cardBd: '#dce775', matBg: '#33450f', matFg: '#f4ffd6', matBd: '#c0ca33' },
    cloth: { name: '布', sell: 5, start: [1], cardBg: '#8e3aa8', cardBd: '#e1bee7', matBg: '#3d1547', matFg: '#f6e3fb', matBd: '#ba68c8' },
};

export const BASE_SIDES: Record<DirectionKey, MaterialKey[]> = {
    up: ['wood'],
    down: ['wood'],
    left: ['stone'],
    right: ['stone'],
};

export const DIR_JP: Record<DirectionKey, string> = { up: '上', down: '下', left: '左', right: '右' };

export const FACILITIES: Record<string, FacilityConfig> = {
    tavern: { name: '酒場', cost: { wood: 100, stone: 60 }, unlocked: false, desc: '他の仲間を雇用できるようになる' },
    copper_mine: { name: '採掘所（銅）', cost: { wood: 120, stone: 80 }, unlocked: false, boardSize: 6, desc: '銅資源の解放', adds: { down: 'copper', up: 'copper' } },
    iron_mine: { name: '採掘所（鉄）', cost: { copper: 60, stone: 150 }, unlocked: false, desc: '鉄資源の解放', adds: { right: 'iron', left: 'iron' }, needs: 'copper_mine' },
    direction_altar: { name: '地脈調整炉', cost: { stone: 200, copper: 100 }, unlocked: false, desc: '方角ごとの資材をカスタマイズ', needs: 'copper_mine' },
};

export const gearOpen = (g: GearConfig): boolean => !g.needs || FACILITIES[g.needs].unlocked;
export const facAvailable = (f: FacilityConfig): boolean => !f.unlocked && (!f.needs || FACILITIES[f.needs].unlocked);

export const ENEMIES: Record<string, EnemyConfig> = {
    ume: { name: '下位の魔物', power: 15, need: 5, reward: 10, needs: null },
    take: { name: '上位の魔物', power: 40, need: 3, reward: 30, needs: 'copper_mine' },
    matsu: { name: '最上位の魔物', power: 90, need: 1, reward: 80, needs: 'iron_mine' },
};

export const BOSS = { name: '魔王', power: 150 };

export const newStory = (): StoryState => ({ kills: { ume: 0, take: 0, matsu: 0 }, cleared: false, clearDay: null });

export function newNation(): NationState { return { active: false, introSeen: false, houses: 0, stage: 1, built: {}, mode: 'normal', manor: 0 }; }

// ===== 建国モード（エンドレス）設定：数値はここで一括調整する =====
// kingEarlyFactor: ハードモードでは王様軍の第一波までの日数にこの係数を掛ける（Phase 3で使用）
export const NATION_CONFIG = { houseCostWood: 100, housePopulation: 5, weaveCostCrop: 5, weaveGainCloth: 2, kingPowerPerDay: 10, kingWaveRate: 0.1, kingEarlyFactor: 0.5, villagerChance: 0.5, villagerYieldMin: 2, villagerYieldMax: 5 };

// 建国施設：拠点施設（FACILITIES）と同じ作法で建てる。建てた施設が盤面素材の解放も担う
export const NATION_FACILITIES: Record<string, NationFacilityConfig> = {
    lumber: { name: '伐採場', cost: {}, desc: '木材が盤面（上・下）に出るようになる。王の支援はない。自分の手で切り開く。', stage: 1 },
    quarry: { name: '採石場', cost: {}, desc: '石材が盤面（左・右）に出るようになる。王の支援はない。自分の手で切り開く。', stage: 1 },
    well: { name: '井戸', cost: { stone: 50 }, desc: '水が盤面に出るようになる。水の確保、生存の要。', stage: 1 },
    farm: { name: '農園', cost: { wood: 50 }, desc: '農作物が盤面に出るようになる。生存の要。', stage: 1 },
    loom: { name: '織物小屋', cost: { wood: 80, stone: 40 }, desc: '農作物を布に加工できる。', stage: 2 },
    office: { name: '役所', cost: { wood: 100, stone: 100 }, desc: '行政機関。どの方角から何を運び込むか、流通の割り当てを決められる。', stage: 2 },
};

// 長の肩書き：集落の段階だけで決まる（村になれば村長、町になれば町長）
export function leaderTitle(): string {
    const rank = SETTLEMENT_TIERS.findIndex(t => t.name === settlementName(nation.houses));
    if (rank >= 2) return '町長';
    if (rank >= 1) return '村長';
    return '開拓者';
}

export const SETTLEMENT_TIERS: { houses: number; name: string }[] = [
    { houses: 0, name: '集落' },
    { houses: 10, name: '村' },
    { houses: 25, name: '町' },
    { houses: 50, name: '都市' },
    { houses: 100, name: '城塞都市' },
];

export function settlementName(houses: number): string {
    let name = SETTLEMENT_TIERS[0].name;
    for (const t of SETTLEMENT_TIERS) if (houses >= t.houses) name = t.name;
    return name;
}

export function population(): number { return nation.houses * NATION_CONFIG.housePopulation; }

// ===== ゲーム状態 =====
// 他のファイルからは代入できない（import は読み取り専用）ので、
// 数値・真偽値・board の差し替えは下のセッター関数を使うこと。
export const story: StoryState = newStory();
export const nation: NationState = newNation();
export const inventory: Partial<Record<MaterialKey, number>> = {};
export const heroes: any[] = [];
export const customSideMats: Record<DirectionKey, MaterialKey[] | null> = {
    up: null, down: null, left: null, right: null,
};

export let SIZE = 5;
export let board: any[] = Array(SIZE * SIZE).fill(null);
export let gold = 100;
export let turn = 0;
export let isGameOver = false;
export let allResting = false;
/** 最大の漢数字タイルが上限でボーナスになって消えるか（魔王討伐後だけ OFF にできる） */
export let autoVanish = true;
/** 大冒険モードなどで作った、漢数字タイルの最大の値 */
export let maxTile = 0;

export function setAutoVanish(val: boolean): void { autoVanish = val; }
export function setMaxTile(val: number): void { maxTile = val; }
export function setGold(val: number): void { gold = val; }
export function addGold(amount: number): void { gold += amount; }
export function setTurn(val: number): void { turn = val; }
export function nextTurn(): void { turn++; }
export function setGameOver(val: boolean): void { isGameOver = val; }
export function setAllResting(val: boolean): void { allResting = val; }

/** 盤面を丸ごと差し替える。サイズは配列の長さから決める（正方形でなければ5×5で作り直し） */
export function setBoard(cells: any[]): void {
    const n = Math.round(Math.sqrt(cells.length));
    if (!n || n * n !== cells.length) {
        SIZE = 5;
        board = Array(25).fill(null);
        return;
    }
    SIZE = n;
    board = cells;
}

export function resetBoardTo(n: number): void {
    setBoard(Array(n * n).fill(null));
}

// 盤面に出るパネルの種類数（建国モード）。施設が素材を解放するたびに増える
export function nationPanelTypes(): number {
    const s = new Set<string>();
    if (nation.built.lumber) s.add('wood');
    if (nation.built.quarry) s.add('stone');
    if (nation.built.well) s.add('water');
    if (nation.built.farm) s.add('crop');
    return s.size;
}

export function targetBoardSize(): number {
    // 建国モードの盤面は、出るパネルが増えたタイミングで広がる（基本2種=5×5、3種=6×6、4種=7×7、上限8×8）
    if (nation.active) return Math.min(8, 5 + Math.max(0, nationPanelTypes() - 2));
    let n = 5;
    for (const f of Object.values(FACILITIES)) if (f.unlocked && f.boardSize) n = Math.max(n, f.boardSize);
    return n;
}

export function syncBoardSize(): boolean {
    const n = targetBoardSize();
    if (n === SIZE && board.length === n * n) return false;
    const old = SIZE;
    const nb: any[] = Array(n * n).fill(null);
    for (let r = 0; r < Math.min(old, n); r++) {
        for (let c = 0; c < Math.min(old, n); c++) {
            nb[r * n + c] = board[r * old + c] || null;
        }
    }
    SIZE = n;
    board = nb;
    return true;
}

export function sideMats(dir: DirectionKey): MaterialKey[] {
    if (nation.active) {
        // 建国モードの盤面は空から始まる。王の支援がないので、木材・石材も含め建てた施設が素材を解放していく
        const lists: Record<DirectionKey, MaterialKey[]> = {
            up: [],
            down: [],
            left: [],
            right: [],
        };
        if (nation.built.lumber) { lists.up.push('wood'); lists.down.push('wood'); }
        if (nation.built.quarry) { lists.left.push('stone'); lists.right.push('stone'); }
        if (nation.built.well) { lists.up.push('water'); lists.down.push('water'); }
        if (nation.built.farm) { lists.left.push('crop'); lists.right.push('crop'); }
        if (nation.built.office) {
            // 役所（行政機関）ができたら、方角ごとの流通の割り当てが効く（解放済み素材だけに限る）
            const available = [...new Set(Object.values(lists).flat())];
            const custom = customSideMats[dir];
            if (custom && custom.length > 0) {
                const filtered = custom.filter(m => available.includes(m));
                if (filtered.length > 0) return filtered;
            }
        }
        return [...new Set(lists[dir])];
    }
    const custom = customSideMats[dir];
    if (FACILITIES.direction_altar.unlocked && custom && custom.length > 0) {
        return custom;
    }
    const list = [...BASE_SIDES[dir]];
    for (const f of Object.values(FACILITIES)) {
        if (f.unlocked && f.adds && f.adds[dir]) list.push(f.adds[dir]!);
    }
    return [...new Set(list)];
}

/** いま盤面に出ている資材 */
export function activeMaterials(): MaterialKey[] {
    return [...new Set((['up', 'down', 'left', 'right'] as DirectionKey[]).flatMap(sideMats))];
}

/** ステータスバーに表示する資材一覧（建国モード中は施設で解放した素材も含む） */
export function displayMaterials(): MaterialKey[] {
    if (!nation.active) return ['wood', 'stone', 'copper', 'iron'];
    const mats: MaterialKey[] = [];
    if (nation.built.lumber) mats.push('wood');
    if (nation.built.quarry) mats.push('stone');
    if (nation.built.well) mats.push('water');
    if (nation.built.farm) mats.push('crop');
    if (nation.built.loom) mats.push('cloth');
    mats.push('copper', 'iron');
    return mats;
}

/** 施設で解放済みの資材（地脈調整で外しても消えない） */
export function unlockedMaterials(): MaterialKey[] {
    const set = new Set<MaterialKey>();
    for (const list of Object.values(BASE_SIDES)) for (const m of list) set.add(m);
    for (const f of Object.values(FACILITIES)) {
        if (f.unlocked && f.adds) for (const m of Object.values(f.adds)) set.add(m as MaterialKey);
    }
    return [...set];
}

export function rollSupply(dir: DirectionKey): { type: MaterialKey; val: number } {
    const mats = sideMats(dir);
    const type = mats[Math.floor(Math.random() * mats.length)];
    const vals = MATERIALS[type].start || (mats.length === 1 ? [1, 2] : (type === mats[0] ? [2] : [1]));
    return { type, val: vals[Math.floor(Math.random() * vals.length)] };
}
