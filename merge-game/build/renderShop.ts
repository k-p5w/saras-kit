import {
    CONFIG, FACILITIES, MATERIALS, HERO_TYPES, GEAR, ENEMIES, BOSS, DIR_JP,
    gearOpen, facAvailable, unlockedMaterials, sideMats,
    inventory, gold, heroes, story, autoVanish, maxTile, SIZE,
    nation, NATION_CONFIG, NATION_FACILITIES, SETTLEMENT_TIERS, settlementName, population, leaderTitle,
} from './data';
import type { MaterialKey } from './types';
import { huntDone, winRate } from './story';
import { partyPower, gearTarget, buybackOf } from './party';

export function renderShop(): void {
    // 建国モード中はサイドパネルのGUIを切り替える
    const setDisplay = (id: string, value: string): void => { const el = document.getElementById(id); if (el) el.style.display = value; };
    for (const id of ['title-tavern', 'title-story', 'title-facility', 'title-gear', 'tavern-list', 'story-list', 'facility-list']) {
        setDisplay(id, nation.active ? 'none' : '');
    }
    setDisplay('gear-list', nation.active ? 'none' : 'contents');
    setDisplay('title-nation', nation.active ? '' : 'none');
    setDisplay('nation-list', nation.active ? '' : 'none');
    const nationList = document.getElementById('nation-list');
    if (nationList && nation.active) nationList.innerHTML = renderNationSection();

    renderStory();
    const full = heroes.length >= CONFIG.partyMax;
    const SHOW_ALL_LOCKED = false;

    // 施設リスト
    const facContainer = document.getElementById('facility-list');
    if (facContainer) {
        const costStr = (c: any) => Object.entries(c).map(([k, n]) => `${MATERIALS[k as keyof typeof MATERIALS].name}${n}`).join(' ');
        facContainer.innerHTML = Object.entries(FACILITIES).map(([k, f]) => {
            if (f.unlocked) return `<div style="font-size:0.75rem; color:#81c784; padding:2px;">✔ ${f.name}（稼働中）</div>`;
            const info = costStr(f.cost)
                + (f.adds ? '<br>' + Object.entries(f.adds).map(([d, m]) => `${DIR_JP[d as keyof typeof DIR_JP]}辺に${MATERIALS[m as keyof typeof MATERIALS].name}が混ざる`).join('、') : '')
                + (f.boardSize ? '<br>盤面が' + f.boardSize + '×' + f.boardSize + 'に広がる' : '');

            if (f.needs && !FACILITIES[f.needs].unlocked) {
                return `<div class="shop-item locked"><div><b>🔒 ${f.name}</b><br><small>${FACILITIES[f.needs].name}が必要<br>${info}</small></div><button disabled>未解放</button></div>`;
            }

            const lack = Object.entries(f.cost).find(([matKey, reqNum]) => (inventory[matKey as keyof typeof inventory] || 0) < (reqNum as number));
            const isLacked = !!lack;

            return `<div class="shop-item facility-item" ${isLacked ? 'style="opacity: 0.6;"' : ''}>
                <div><b>${f.name}の建築</b><br><small>${info}</small></div>
                <button onclick="buildFacility('${k}')" ${isLacked ? 'disabled' : ''}>${isLacked ? '資材不足' : '建築'}</button>
            </div>`;
        }).join('');
    }

    // 仲間雇用
    const tavernContainer = document.getElementById('tavern-list');
    if (tavernContainer) {
        let tavernHtml = '';
        for (const hData of Object.values(HERO_TYPES)) {
            if (hData.needs && !FACILITIES[hData.needs].unlocked) continue;
            const canBuy = gold >= hData.cost;
            const isTavernJob = hData.needs === 'tavern';

            tavernHtml += `
                <div class="shop-item" style="${isTavernJob ? 'border-left: 3px solid #ffb74d;' : ''} ${canBuy ? '' : 'opacity: 0.6;'}">
                    <div><b>${hData.name} (${hData.desc})</b><br><small>費用: ${hData.cost}G</small></div>
                    <button onclick="hireHero('${hData.type}', ${hData.cost}, '${hData.name}')" ${!canBuy || full ? 'disabled' : ''}>${!canBuy ? 'G不足' : full ? '満員' : '雇う'}</button>
                </div>
            `;
        }
        if (!FACILITIES.tavern.unlocked) {
            tavernHtml += `<div style="font-size:0.70rem; color:#aaa; margin-top:4px;">💡 酒場を建築すると他の仲間が雇えるようになります。</div>`;
        }
        tavernContainer.innerHTML = tavernHtml;
    }

    // 売却リスト
    const sellList = document.getElementById('sell-list');
    if (sellList) {
        sellList.innerHTML = unlockedMaterials().map(k => {
            const m = MATERIALS[k];
            return `<div class="shop-item"><div><b>${m.name}売却</b> (1個)<br><small>➔ ${m.sell} GOLD</small></div><button onclick="sellMaterial('${k}', 1)">売却</button></div>`;
        }).join('');
    }

    // 武具
    const gearList = document.getElementById('gear-list');
    if (gearList) {
        gearList.innerHTML = Object.entries(GEAR)
            .filter(([, g]) => gearOpen(g) || SHOW_ALL_LOCKED || facAvailable(FACILITIES[g.needs!]))
            .map(([k, g]) => {
                const cost = Object.entries(g.cost).map(([m, n]) => `${MATERIALS[m as keyof typeof MATERIALS].name}${n}`).join(' ');
                if (!gearOpen(g)) {
                    return `<div class="shop-item locked"><div><b>🔒 ${g.name}</b> (戦力+${g.power})<br><small>${g.needs ? FACILITIES[g.needs].name : ''}で解放<br>${cost}</small></div><button disabled>未解放</button></div>`;
                }

                const lackGear = Object.entries(g.cost).find(([matKey, reqNum]) => (inventory[matKey as keyof typeof inventory] || 0) < (reqNum as number));
                const t = gearTarget(g);
                const isDisabled = !t || !!lackGear;

                const note = !t ? '渡せる勇者がいません' : lackGear ? '資材が足りません' : t.gear ? `${t.name}の${GEAR[t.gear].name}を買い取り(+${buybackOf(t.gear)}G)` : `${t.name}に装備`;

                return `<div class="shop-item" ${isDisabled ? 'style="opacity: 0.6;"' : ''}>` +
                    `<div><b>${g.name}</b> (戦力+${g.power})<br><small>${cost}<br>${note}</small></div>` +
                    `<button onclick="craftGear('${k}')" ${isDisabled ? 'disabled' : ''}>${lackGear ? '資材不足' : !t ? '対象なし' : '作る'}</button></div>`;
            }).join('');
    }

    // 地脈調整（地脈調整炉を建てたあとに出現）
    let customContainer = document.getElementById('direction-custom-section');
    if (!customContainer) {
        const sideSec = document.getElementById('side-section');
        if (sideSec) {
            customContainer = document.createElement('div');
            customContainer.id = 'direction-custom-section';
            sideSec.appendChild(customContainer);
        }
    }
    if (customContainer) {
        customContainer.innerHTML = renderDirectionCustomizer() + renderEndlessMode();
    }
}

export function renderDirectionCustomizer(): string {
    if (nation.active) {
        // 建国モードでは、役所（行政機関）ができると流通の割り当てが使える。候補は盤面に出る素材だけ
        if (!nation.built.office) return '';
        const mats: MaterialKey[] = [];
        if (nation.built.lumber) mats.push('wood');
        if (nation.built.quarry) mats.push('stone');
        if (nation.built.well) mats.push('water');
        if (nation.built.farm) mats.push('crop');
        return renderSideCustomizer(mats, '🏛️ 流通の割り当て（役所）');
    }
    const altFacility = FACILITIES.direction_altar;
    if (!altFacility || !altFacility.unlocked) return '';
    return renderSideCustomizer(unlockedMaterials(), '🧭 地脈調整');
}

function renderSideCustomizer(mats: MaterialKey[], title: string): string {
    let html = `<div class="shop-title" style="margin-top: 10px;">${title}</div>`;
    const dirNames: Record<string, string> = { up: '上辺', down: '下辺', left: '左辺', right: '右辺' };

    for (const dir of ['up', 'down', 'left', 'right'] as const) {
        const currentMats = sideMats(dir);
        html += `<div class="shop-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="font-weight: bold;">${dirNames[dir]} の排出資材: <span style="color: #4dd0e1;">${currentMats.map(m => MATERIALS[m].name).join(', ')}</span></div>
            <div style="display: flex; gap: 4px; flex-wrap: wrap;">`;
        for (const matKey of mats) {
            const isIncluded = currentMats.includes(matKey);
            html += `<button onclick="toggleSideMat('${dir}', '${matKey}')" style="background: ${isIncluded ? '#4CAF50' : '#444'}; font-size: 0.65rem; padding: 2px 6px;">${isIncluded ? '✔ ' : ''}${MATERIALS[matKey].name}</button>`;
        }
        html += `</div></div>`;
    }
    return html;
}

/** 第3のエンドレスモード（魔王討伐後に出現）：建国への入口と、最大タイルの自動消滅ON/OFF */
export function renderEndlessMode(): string {
    if (!story.cleared) return '';
    if (nation.active) return '';
    const best = maxTile > 0 ? String(maxTile) : 'まだなし';
    return `<div class="shop-title" style="margin-top: 10px;">🌌 第3のエンドレスモード</div>
        <div class="shop-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="font-weight: bold;">タイルの自動消滅: <span style="color: ${autoVanish ? '#ffd700' : '#4dd0e1'};">${autoVanish ? 'ON' : 'OFF'}</span></div>
            <small>${autoVanish ? '漢数字タイルが上限まで育つと、完走ボーナスをもらって消えます。' : '数字タイルが漢数字に昇格せず、16、32、64…と数字のまま育ち続けます。'}</small>
            <small>これまでの最大タイル: <b>${best}</b></small>
            <button onclick="toggleAutoVanish()" style="background: ${autoVanish ? '#4CAF50' : '#444'}; font-size: 0.7rem; padding: 3px 8px;">${autoVanish ? 'OFFにする' : 'ONに戻す'}</button>
        </div>
        <div class="shop-item">
            <div><b>🏘️ ハード：餞別を受けて出立</b><br><small>資材・ゴールドそのまま。王に居場所が知られており、敵が早く来る</small></div>
            <button onclick="enterEndless('hard')">出立する</button>
        </div>
        <div class="shop-item">
            <div><b>🏘️ ノーマル：静かに出立</b><br><small>資材・ゴールドはリセット。王は居場所を知らない</small></div>
            <button onclick="enterEndless('normal')">出立する</button>
        </div>
        <div style="font-size:0.70rem; color:#aaa;">※ どちらのモードでも勇者・施設・盤面はリセットされます。</div>`;
}

/** 建国モードのセクション（サイドパネル上部の nation-list に描画する） */
export function renderNationSection(): string {
    const name = settlementName(nation.houses);
    const cost = NATION_CONFIG.houseCostWood;
    const lack = (inventory.wood || 0) < cost;
    const nextTier = SETTLEMENT_TIERS.find(t => t.houses > nation.houses);
    const stageName = nation.stage === 1 ? '1. 生存' : '2. 保温';
    const best = maxTile > 0 ? String(maxTile) : 'まだなし';
    const costStr = (c: Record<string, number>) => {
        const entries = Object.entries(c);
        return entries.length === 0 ? 'コストなし' : entries.map(([k, n]) => `${MATERIALS[k as keyof typeof MATERIALS].name}${n}`).join(' ');
    };

    let html = `<div class="shop-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="font-weight: bold;">現在の段階: <span style="color: #ffd700;">${name}</span>（人口 ${population()}人 / 家 ${nation.houses}軒）</div>
            <small>長: ${leaderTitle()}</small>
            <small>発展段階: ${stageName}</small>
            <small>モード: ${nation.mode === 'hard' ? 'ハード（王に知られている）' : 'ノーマル'}</small>
            ${nextTier ? `<small>次の「${nextTier.name}」まであと${nextTier.houses - nation.houses}軒</small>` : '<small>最大の段階に到達しています</small>'}
            ${nation.stage === 1 ? `<small>次の段階まで： 伐採場（${nation.built.lumber ? '済' : '未'}）・採石場（${nation.built.quarry ? '済' : '未'}）・井戸（${nation.built.well ? '済' : '未'}）・農園（${nation.built.farm ? '済' : '未'}）</small>
            <small>施設を建てると、その施設に応じた素材が盤面に出るようになります（伐採場で木材、採石場で石材、井戸で水、農園で農作物）。</small>` : `<small>布は織物小屋で農作物を加工して得ます。</small>`}
        </div>`;

    // 建国施設リスト（拠点施設と同じ作法）
    for (const [id, f] of Object.entries(NATION_FACILITIES)) {
        if (f.stage > nation.stage) continue;
        if (nation.built[id]) {
            html += `<div class="shop-item owned">✅ ${f.name}（建設済み）</div>`;
        } else {
            const fLack = Object.entries(f.cost).find(([mk, reqNum]) => (inventory[mk as keyof typeof inventory] || 0) < (reqNum as number));
            html += `<div class="shop-item facility-item" ${fLack ? 'style="opacity: 0.6;"' : ''}>
                <div><b>${f.name}の建築</b><br><small>${f.desc}<br>${costStr(f.cost)}</small></div>
                <button onclick="buildNationFacility('${id}')" ${fLack ? 'disabled' : ''}>${fLack ? '資材不足' : '建築'}</button>
            </div>`;
        }
    }
    if (nation.stage === 1) {
        html += `<div class="shop-item locked"><div><b>🔒 ？？？</b><br><small>保温の段階で新たな施設が解放される</small></div><button disabled>未解放</button></div>`;
    }

    // 織物小屋の加工アクション
    if (nation.built.loom) {
        const wCost = NATION_CONFIG.weaveCostCrop;
        const wGain = NATION_CONFIG.weaveGainCloth;
        const wLack = (inventory.crop || 0) < wCost;
        html += `<div class="shop-item" ${wLack ? 'style="opacity: 0.6;"' : ''}>
            <div><b>布を織る</b><br><small>農作物×${wCost} → 布×${wGain}</small></div>
            <span><button onclick="weaveCloth()" ${wLack ? 'disabled' : ''}>${wLack ? '資材不足' : '織る'}</button> <button onclick="weaveClothMax()" ${wLack ? 'disabled' : ''}>まとめて</button></span>
        </div>`;
    }

    // 家（保温の段階から）
    if (nation.stage >= 2) {
        html += `<div class="shop-item facility-item" ${lack ? 'style="opacity: 0.6;"' : ''}>
            <div><b>家を建てる</b><br><small>木材${cost}</small></div>
            <button onclick="buildHouse()" ${lack ? 'disabled' : ''}>${lack ? '資材不足' : '建築'}</button>
        </div>`;
    } else {
        html += `<div class="shop-item locked"><div><b>🔒 家を建てる</b><br><small>木材${cost}<br>保温の段階で解放</small></div><button disabled>未解放</button></div>`;
    }

    html += `<div class="shop-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="font-weight: bold;">タイルの自動消滅: <span style="color: ${autoVanish ? '#ffd700' : '#4dd0e1'};">${autoVanish ? 'ON' : 'OFF'}</span></div>
            <small>${autoVanish ? '漢数字タイルが上限まで育つと、完走ボーナスをもらって消えます。' : '数字タイルが漢数字に昇格せず、16、32、64…と数字のまま育ち続けます。'}</small>
            <small>これまでの最大タイル: <b>${best}</b></small>
            <button onclick="toggleAutoVanish()" style="background: ${autoVanish ? '#4CAF50' : '#444'}; font-size: 0.7rem; padding: 3px 8px;">${autoVanish ? 'OFFにする' : 'ONに戻す'}</button>
        </div>`;
    return html;
}

export function renderStory(): void {
    const box = document.getElementById('story-list');
    if (!box) return;
    const power = partyPower();
    let html = '<div style="font-size:0.75rem; padding:2px; line-height:1.6;">' + Object.keys(ENEMIES).map(k => {
        const e = ENEMIES[k];
        const locked = !!e.needs && !FACILITIES[e.needs].unlocked;
        const kills = story.kills[k] || 0;
        const done = kills >= e.need;
        const color = done ? '#81c784' : locked ? '#777' : '#eee';
        const mark = done ? '✔' : locked ? '🔒' : '⚔️';
        const hint = locked ? ` 〔${e.needs ? FACILITIES[e.needs].name : ''}で解放〕` : '';
        return `<div style="color:${color}">${mark} ${e.name}（戦力${e.power}）: ${kills}/${e.need}${hint}</div>`;
    }).join('') + '</div>';

    if (story.cleared) {
        html += `<div style="font-size:0.75rem; color:#ffd700; padding:2px;">🏆 ${BOSS.name}討伐済み（Day ${story.clearDay}）</div>`;
    } else if (huntDone()) {
        const rate = Math.round(winRate(power, BOSS.power) * 100);
        html += `<div class="shop-item era-item"><div><b>👹 ${BOSS.name}に挑む</b><br><small>戦力${power} vs ${BOSS.power} 勝率${rate}%</small></div><button onclick="bossChallenge()">挑む</button></div>`;
    } else {
        html += `<div style="font-size:0.7rem; color:#aaa; padding:2px;">全員を倒すと「${BOSS.name}」に挑めます。（現在の戦力: ${power}）</div>`;
    }
    box.innerHTML = html;
}
