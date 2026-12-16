import {
    SAVE_KEY, SIZE, FACILITIES, MATERIALS, inventory, heroes, story, newStory, customSideMats,
    isGameOver, gold, setGold, addGold, setTurn, setAllResting, setGameOver, setAutoVanish, setMaxTile,
    resetBoardTo, syncBoardSize, nation, newNation, NATION_CONFIG, NATION_FACILITIES, SETTLEMENT_TIERS,
} from './data';
import { spawnTile, handleMove } from './puzzle';
import { updateView, updateDirectionGuides } from './ui';
import { renderShop } from './renderShop';
import {
    saveGame, loadGame, addLog, showKingModal,
    openGuideModal, closeGuideModal, switchTab, closeKingModal, toggleSideMat, toggleAutoVanish,
    showNationModal, closeNationModal,
} from './system';
import { bossChallenge, closeClearModal } from './story';
import { hireHero, craftGear } from './party';

export function resetBoardWithPenalty(): void {
    for (const k in inventory) {
        const key = k as keyof typeof inventory;
        inventory[key] = Math.floor((inventory[key] || 0) / 2);
        if (inventory[key]! <= 0) delete inventory[key];
    }
    resetBoardTo(SIZE);
    setGameOver(false);
    spawnTile('up');
    spawnTile('left');
    updateView();
    saveGame();
    addLog('⚠️ 代償として資材が半分になりましたが、盤面がリセットされ冒険を継続します！', 'warning');
}

export function buildFacility(facKey: string): void {
    const fac = FACILITIES[facKey];
    if (!fac) return;
    const lack = Object.entries(fac.cost).find(([k, n]) => (inventory[k as keyof typeof inventory] || 0) < (n as number));
    if (lack) { addLog(`資材が足りません！`, 'danger'); return; }
    for (const [k, n] of Object.entries(fac.cost)) {
        inventory[k as keyof typeof inventory]! -= (n as number);
    }
    fac.unlocked = true;
    if (syncBoardSize()) addLog(`🗺️ 盤面が${SIZE}×${SIZE}に広がりました！`, 'event');
    addLog(`🏗️ 【施設建築】${fac.name}を建築しました！`, 'event');
    renderShop();
    updateDirectionGuides();
    updateView();
    saveGame();
}

export function sellMaterial(type: string, amount: number): void {
    const mat = MATERIALS[type as keyof typeof MATERIALS];
    const price = mat.sell * amount;
    if ((inventory[type as keyof typeof inventory] || 0) >= amount) {
        inventory[type as keyof typeof inventory]! -= amount;
        addGold(price);
        addLog(`【売却】${mat.name}x${amount} を売却 (+${price}G)`);
        updateView();
        renderShop();
        saveGame();
    } else {
        addLog(`資材が足りません。`);
    }
}

export function initGame(isReset: boolean = false): void {
    if (isReset) {
        localStorage.removeItem(SAVE_KEY);
    }

    if (!isReset && loadGame()) {
        updateDirectionGuides();
        renderShop();
        updateView();
        addLog('前回のセーブデータからゲームを再開しました。', 'event');
        return;
    }

    // 新規開始
    resetBoardTo(5);
    for (const k in inventory) delete inventory[k as keyof typeof inventory];
    for (const k of Object.keys(MATERIALS)) inventory[k as keyof typeof inventory] = 0;
    setGold(100);
    heroes.length = 0;
    setTurn(0);
    setAllResting(false);
    setGameOver(false);
    setAutoVanish(true);
    setMaxTile(0);
    Object.assign(story, newStory());
    Object.assign(nation, newNation());
    Object.assign(customSideMats, { up: null, down: null, left: null, right: null });
    for (const f of Object.values(FACILITIES)) f.unlocked = false;

    renderShop();
    updateDirectionGuides();

    spawnTile('up');
    spawnTile('left');
    updateView();

    addLog('👑 王様：「あなたは王様です。まず、勇者を雇い、冒険に出てもらいましょう！」', 'event');
    showKingModal();
    saveGame();
}

export function resetGame(): void {
    initGame(true);
    addLog('【リセット】盤面とステータスを初期化しました。', 'event');
}

export function enterEndless(mode: 'hard' | 'normal'): void {
    if (!story.cleared || nation.active) return;
    heroes.length = 0;
    for (const f of Object.values(FACILITIES)) f.unlocked = false;
    Object.assign(customSideMats, { up: null, down: null, left: null, right: null });
    // 盤面（パネル）はリセットする：出現タイルは施設と紐づくため持ち越さない
    resetBoardTo(5);
    setGameOver(false);
    setAllResting(false);
    nation.stage = 1;
    nation.houses = 0;
    nation.built = {};
    nation.manor = 0;
    nation.mode = mode;
    if (mode === 'normal') {
        // ノーマル：静かな出立。資材とゴールドは置いていく
        for (const k in inventory) inventory[k as keyof typeof inventory] = 0;
        setGold(100);
    }
    // ハード：餞別として資材・ゴールドをそのまま持ち出す（王に居場所が知られている）
    // 初期タイルは、建国モードの出現リスト（全方向空）が有効になる前に置く。有効後は出現ガードで置けなくなるため
    spawnTile('up');
    spawnTile('left');
    nation.active = true;
    if (mode === 'hard') {
        addLog('🏘️ 【建国】餞別を受け、王都を出立した。王はこの地を知っている――', 'goddess');
    } else {
        addLog('🏘️ 【建国】静かに王都を発ち、辺境の地で国づくりを始めた。', 'goddess');
    }
    if (!nation.introSeen) {
        nation.introSeen = true;
        const modeLine = document.getElementById('nation-modal-mode');
        if (modeLine) modeLine.textContent = mode === 'hard'
            ? '餞別として渡された資材が手元にある。だが、この地のことは王の耳にも届いている。'
            : '手元には何もない。だが、この地のことは王も知らない。';
        showNationModal();
    }
    updateDirectionGuides();
    renderShop();
    updateView();
    saveGame();
}

export function buildNationFacility(id: string): void {
    if (!nation.active) return;
    const fac = NATION_FACILITIES[id];
    if (!fac || nation.built[id]) return;
    if (fac.stage > nation.stage) { addLog('まだ解放されていない施設です。'); return; }
    const lack = Object.entries(fac.cost).find(([k, n]) => (inventory[k as keyof typeof inventory] || 0) < (n as number));
    if (lack) { addLog(`資材が足りません。${lack[0]}が不足しています。`); return; }
    for (const [k, n] of Object.entries(fac.cost)) {
        inventory[k as keyof typeof inventory] = (inventory[k as keyof typeof inventory] || 0) - (n as number);
    }
    nation.built[id] = true;
    addLog(`🏘️ 【建国】${fac.name}が完成した！`);
    if ((id === 'well' || id === 'farm') && nation.built.well && nation.built.farm && nation.stage === 1) {
        nation.stage = 2;
        addLog('🧣 水と農作物が確保できた。保温の段階へ進んだ（盤面の素材が変化・家が建てられる）', 'goddess');
    }
    if (syncBoardSize()) addLog(`🗺️ 出るパネルが増えて、盤面が${SIZE}×${SIZE}に広がりました！`, 'event');
    renderShop();
    updateDirectionGuides();
    updateView();
    saveGame();
}

export function weaveCloth(): void {
    if (!nation.active || !nation.built.loom) return;
    const cost = NATION_CONFIG.weaveCostCrop;
    const gain = NATION_CONFIG.weaveGainCloth;
    if ((inventory.crop || 0) < cost) {
        addLog(`素材が足りません（${MATERIALS.crop.name}${cost}個）。`, 'danger');
        return;
    }
    inventory.crop = (inventory.crop || 0) - cost;
    inventory.cloth = (inventory.cloth || 0) + gain;
    addLog(`🧵 農作物×${cost}を織って、布×${gain}を得た。`, 'reward');
    renderShop();
    updateView();
    saveGame();
}

export function weaveClothMax(): void {
    if (!nation.active || !nation.built.loom) return;
    const cost = NATION_CONFIG.weaveCostCrop;
    const gain = NATION_CONFIG.weaveGainCloth;
    const times = Math.floor((inventory.crop || 0) / cost);
    if (times <= 0) {
        addLog(`素材が足りません（${MATERIALS.crop.name}${cost}個）。`, 'danger');
        return;
    }
    inventory.crop = (inventory.crop || 0) - times * cost;
    inventory.cloth = (inventory.cloth || 0) + times * gain;
    addLog(`🧵 農作物×${times * cost}をまとめて織って、布×${times * gain}を得た。`, 'reward');
    renderShop();
    updateView();
    saveGame();
}

export function buildHouse(): void {
    if (!nation.active) return;
    if (nation.stage < 2) { addLog('家は保温の段階（井戸と農園の完成後）に建てられる。'); return; }
    const cost = NATION_CONFIG.houseCostWood;
    if ((inventory.wood || 0) < cost) { addLog('資材が足りません。木材が不足しています。'); return; }
    inventory.wood = (inventory.wood || 0) - cost;
    nation.houses++;
    addLog(`🏠 家を建てた（${nation.houses}軒目）`);
    const tier = SETTLEMENT_TIERS.find(t => t.houses === nation.houses);
    if (tier) addLog(`🏘️ 家が${nation.houses}軒に増え、「${tier.name}」と呼べるようになった！`, 'goddess');
    renderShop();
    updateView();
    saveGame();
}

// ===== イベントリスナー =====
let touchStartX = 0, touchStartY = 0;
document.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
    if (isGameOver) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    handleMove(dir);
}, { passive: true });

document.addEventListener('keydown', e => {
    if (isGameOver) return;
    const dirs: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (dirs[e.key]) handleMove(dirs[e.key]);
});

// ===== index.html の onclick="..." から呼べるように window へ登録 =====
Object.assign(window as any, {
    resetBoardWithPenalty,
    buildFacility,
    sellMaterial,
    resetGame,
    openGuideModal,
    closeGuideModal,
    switchTab,
    closeKingModal,
    closeClearModal,
    bossChallenge,
    hireHero,
    craftGear,
    toggleSideMat,
    toggleAutoVanish,
    enterEndless,
    buildNationFacility,
    weaveCloth,
    weaveClothMax,
    buildHouse,
    closeNationModal,
});

initGame();
