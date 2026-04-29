// UI系统 - 管理游戏界面和用户交互

class UISystem {
    constructor() {
        this.currentTab = 'inventory';
        this.messageQueue = [];
        this.isProcessingMessage = false;
    }

    // 初始化UI
    initialize() {
        this.bindEvents();
        this.updateAllUI();
        
        // 监听午夜重置事件
        window.addEventListener('midnightReset', (e) => {
            this.showMidnightReset(e.detail.cycle, e.detail.message);
        });

        // 监听状态变化
        stateMachine.addStateChangeListener((path, newState, oldState) => {
            this.onStateChange(path, newState, oldState);
        });
    }

    // 绑定事件
    bindEvents() {
        // 开始屏幕
        document.getElementById('btn-new-game')?.addEventListener('click', () => this.startNewGame());
        document.getElementById('btn-load-game')?.addEventListener('click', () => this.showLoadGameMenu());

        // 游戏控制
        document.getElementById('btn-save')?.addEventListener('click', () => this.showSaveMenu());
        document.getElementById('btn-load')?.addEventListener('click', () => this.showLoadMenu());
        document.getElementById('btn-menu')?.addEventListener('click', () => this.showGameMenu());

        // 命令输入
        document.getElementById('btn-execute')?.addEventListener('click', () => this.executeCommand());
        document.getElementById('command-input')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.executeCommand();
        });

        // 面板标签切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.dataset.tab;
                this.switchTab(tabId);
            });
        });

        // 合成按钮
        document.getElementById('btn-craft')?.addEventListener('click', () => this.performCraft());
        document.getElementById('btn-dismantle')?.addEventListener('click', () => this.performDismantle());

        // 模态框
        document.getElementById('modal-close')?.addEventListener('click', () => this.closeModal());
        document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') this.closeModal();
        });

        // 结局屏幕
        document.getElementById('btn-restart')?.addEventListener('click', () => this.restartGame());
        document.getElementById('btn-continue')?.addEventListener('click', () => this.hideEndingScreen());
    }

    // 开始新游戏
    startNewGame() {
        stateMachine.initialize();
        this.hideStartScreen();
        this.updateAllUI();
        this.addLog('你醒来发现自己在一座古老庄园的大厅里。', 'event');
        this.addLog('四周一片寂静，只有时钟滴答作响。', 'event');
        this.addLog('你看了看时间：22:00。一种奇怪的感觉告诉你，今晚有些不对劲...', 'event');
    }

    // 隐藏开始屏幕
    hideStartScreen() {
        const startScreen = document.getElementById('start-screen');
        if (startScreen) {
            startScreen.classList.add('hidden');
        }
    }

    // 显示开始屏幕
    showStartScreen() {
        const startScreen = document.getElementById('start-screen');
        if (startScreen) {
            startScreen.classList.remove('hidden');
        }
    }

    // 显示存档菜单
    showSaveMenu() {
        const saves = saveSystem.getAllSaves();
        let content = '<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">';

        for (let i = 1; i <= saveSystem.maxSlots; i++) {
            const save = saves[i];
            if (save) {
                content += `
                    <div style="padding: 10px; border: 1px solid var(--border-color); border-radius: 4px; cursor: pointer;" 
                         onclick="uiSystem.confirmSave(${i})">
                        <div style="font-weight: bold;">存档位 ${i}: ${save.slotName}</div>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            ${save.dateTime}
                        </div>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">
                            ${save.summary?.currentRoom?.name || '未知房间'} | 
                            第${save.summary?.cycle || 1}次循环
                        </div>
                    </div>
                `;
            } else {
                content += `
                    <div style="padding: 10px; border: 1px dashed var(--border-color); border-radius: 4px; cursor: pointer; text-align: center; color: var(--text-muted);"
                         onclick="uiSystem.saveToSlot(${i})">
                        <div>存档位 ${i}</div>
                        <div style="font-size: 12px;">（空）</div>
                    </div>
                `;
            }
        }

        content += '</div>';

        this.showModal('保存游戏', content, [
            { text: '取消', action: () => this.closeModal(), primary: false },
            { text: '快速保存', action: () => this.quickSave(), primary: true }
        ]);
    }

    // 显示读档菜单
    showLoadMenu() {
        const saves = saveSystem.getAllSaves();
        const saveList = Object.values(saves);

        if (saveList.length === 0) {
            this.showModal('读取存档', '<div style="text-align: center; padding: 20px; color: var(--text-muted);">没有可用的存档</div>', [
                { text: '确定', action: () => this.closeModal(), primary: true }
            ]);
            return;
        }

        let content = '<div style="display: flex; flex-direction: column; gap: 10px;">';

        saveList.sort((a, b) => b.timestamp - a.timestamp).forEach(save => {
            content += `
                <div style="padding: 12px; border: 1px solid var(--border-color); border-radius: 4px; cursor: pointer;"
                     onclick="uiSystem.loadFromSlot(${save.slotId})">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="font-weight: bold;">${save.slotName}</div>
                        <div style="font-size: 12px; color: var(--text-secondary);">${save.dateTime}</div>
                    </div>
                    <div style="font-size: 12px; color: var(--text-muted); margin-top: 6px;">
                        房间: ${save.summary?.currentRoom?.name || '未知'} | 
                        循环: 第${save.summary?.cycle || 1}次 | 
                        证据: ${save.summary?.evidence?.discovered || 0}/${save.summary?.evidence?.verified || 0}
                    </div>
                    <div style="display: flex; gap: 10px; margin-top: 8px;">
                        <button style="padding: 4px 12px; font-size: 12px;" onclick="event.stopPropagation(); uiSystem.loadFromSlot(${save.slotId})">读取</button>
                        <button style="padding: 4px 12px; font-size: 12px; background: var(--accent-primary);" 
                                onclick="event.stopPropagation(); uiSystem.confirmDeleteSave(${save.slotId})">删除</button>
                    </div>
                </div>
            `;
        });

        content += '</div>';

        this.showModal('读取存档', content, [
            { text: '取消', action: () => this.closeModal(), primary: false }
        ]);
    }

    // 保存到指定槽位
    saveToSlot(slotId) {
        const result = saveSystem.saveGame(slotId, `存档 ${slotId} - ${new Date().toLocaleTimeString('zh-CN')}`);
        this.closeModal();
        this.addLog(result.message, 'event');
    }

    // 确认覆盖存档
    confirmSave(slotId) {
        this.showModal('确认覆盖', 
            `<div>存档位 ${slotId} 已有存档。确定要覆盖吗？</div>`,
            [
                { text: '取消', action: () => this.closeModal(), primary: false },
                { text: '覆盖', action: () => {
                    this.saveToSlot(slotId);
                }, primary: true }
            ]
        );
    }

    // 从指定槽位读取
    loadFromSlot(slotId) {
        const result = saveSystem.loadGame(slotId);
        this.closeModal();
        
        if (result.success) {
            this.hideStartScreen();
            this.updateAllUI();
            this.addLog(result.message, 'event');
            this.addLog('存档已读取。', 'event');
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 确认删除存档
    confirmDeleteSave(slotId) {
        this.showModal('确认删除', 
            '<div>确定要删除这个存档吗？此操作无法撤销。</div>',
            [
                { text: '取消', action: () => this.closeModal(), primary: false },
                { text: '删除', action: () => {
                    const result = saveSystem.deleteSave(slotId);
                    this.closeModal();
                    this.addLog(result.message, 'event');
                }, primary: true }
            ]
        );
    }

    // 快速保存
    quickSave() {
        const result = saveSystem.quickSave();
        this.closeModal();
        this.addLog(result.message, 'event');
    }

    // 显示游戏菜单
    showGameMenu() {
        const content = `
            <div style="display: flex; flex-direction: column; gap: 10px; text-align: center;">
                <button style="padding: 10px;" onclick="uiSystem.showSaveMenu()">保存游戏</button>
                <button style="padding: 10px;" onclick="uiSystem.showLoadMenu()">读取存档</button>
                <button style="padding: 10px;" onclick="uiSystem.showHelp()">游戏帮助</button>
                <button style="padding: 10px;" onclick="uiSystem.showEndingProgress()">结局进度</button>
                <button style="padding: 10px; background: var(--accent-primary);" onclick="uiSystem.confirmRestart()">重新开始</button>
            </div>
        `;

        this.showModal('游戏菜单', content, [
            { text: '关闭', action: () => this.closeModal(), primary: false }
        ]);
    }

    // 显示帮助
    showHelp() {
        const content = `
            <div style="line-height: 1.8;">
                <h4 style="color: var(--accent-secondary); margin-bottom: 10px;">基本操作</h4>
                <ul style="list-style: none; padding: 0; margin-bottom: 15px;">
                    <li>• 点击左侧房间列表移动到其他房间</li>
                    <li>• 点击场景中的物体进行交互</li>
                    <li>• 使用命令输入框执行行动</li>
                </ul>
                
                <h4 style="color: var(--accent-secondary); margin-bottom: 10px;">游戏提示</h4>
                <ul style="list-style: none; padding: 0; margin-bottom: 15px;">
                    <li>• 收集证据并验证其真实性</li>
                    <li>• 注意证据之间的因果关系和互斥性</li>
                    <li>• 在线索墙中建立证据之间的联系</li>
                    <li>• 审问NPC时注意观察他们的反应</li>
                    <li>• 时间有限，午夜时分会重置循环</li>
                    <li>• 证据有真有假，仔细辨别</li>
                </ul>
                
                <h4 style="color: var(--accent-secondary); margin-bottom: 10px;">常用命令</h4>
                <ul style="list-style: none; padding: 0;">
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">look</code> - 查看当前房间</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">go [房间名]</code> - 移动到指定房间</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">examine [物体]</code> - 仔细观察物体</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">search [物体]</code> - 搜索物体</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">inventory</code> - 查看背包</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">talk [NPC名]</code> - 与NPC对话</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">save</code> - 快速保存</li>
                    <li><code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 3px;">load</code> - 快速读取</li>
                </ul>
            </div>
        `;

        this.showModal('游戏帮助', content, [
            { text: '知道了', action: () => this.closeModal(), primary: true }
        ]);
    }

    // 显示结局进度
    showEndingProgress() {
        const progress = endingSystem.getEndingProgress();
        const hints = progress.hints;

        let content = `
            <div style="margin-bottom: 15px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <span>已解锁结局</span>
                    <span style="color: var(--accent-secondary);">${progress.unlockedEndings}/${progress.totalEndings}</span>
                </div>
                <div style="background: var(--bg-tertiary); height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: var(--accent-secondary); height: 100%; width: ${(progress.unlockedEndings / progress.totalEndings) * 100}%;"></div>
                </div>
            </div>
        `;

        if (hints.length > 0) {
            content += '<div style="border-top: 1px solid var(--border-color); padding-top: 15px;">';
            content += '<h4 style="color: var(--accent-secondary); margin-bottom: 10px;">结局提示</h4>';
            
            hints.forEach(hint => {
                let borderColor = 'var(--border-color)';
                if (hint.type === 'success') borderColor = 'var(--success)';
                else if (hint.type === 'progress') borderColor = 'var(--warning)';

                content += `
                    <div style="padding: 10px; margin-bottom: 8px; border-left: 3px solid ${borderColor}; background: var(--bg-tertiary); border-radius: 0 4px 4px 0;">
                        <div style="font-weight: bold; margin-bottom: 4px;">${hint.endingName} (${hint.endingType})</div>
                        <div style="font-size: 13px; color: var(--text-secondary);">${hint.message}</div>
                    </div>
                `;
            });

            content += '</div>';
        }

        this.showModal('结局进度', content, [
            { text: '关闭', action: () => this.closeModal(), primary: true }
        ]);
    }

    // 确认重新开始
    confirmRestart() {
        this.showModal('确认重新开始', 
            '<div>确定要重新开始游戏吗？当前进度将丢失。</div>',
            [
                { text: '取消', action: () => this.closeModal(), primary: false },
                { text: '重新开始', action: () => {
                    this.restartGame();
                }, primary: true }
            ]
        );
    }

    // 重新开始游戏
    restartGame() {
        this.closeModal();
        this.showStartScreen();
        this.addLog('游戏已重置。', 'event');
    }

    // 显示模态框
    showModal(title, content, buttons = []) {
        const modal = document.getElementById('modal-overlay');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const modalFooter = document.getElementById('modal-footer');

        if (modalTitle) modalTitle.textContent = title;
        if (modalBody) modalBody.innerHTML = content;
        
        // 生成按钮
        if (modalFooter) {
            modalFooter.innerHTML = '';
            buttons.forEach(btn => {
                const button = document.createElement('button');
                button.textContent = btn.text;
                button.className = btn.primary ? 'control-btn' : '';
                button.style.cssText = btn.primary ? 
                    'background: var(--accent-primary); border-color: var(--accent-secondary);' : '';
                button.addEventListener('click', btn.action);
                modalFooter.appendChild(button);
            });
        }

        if (modal) modal.classList.remove('hidden');
    }

    // 关闭模态框
    closeModal() {
        const modal = document.getElementById('modal-overlay');
        if (modal) modal.classList.add('hidden');
    }

    // 切换标签
    switchTab(tabId) {
        // 更新按钮状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabId) {
                btn.classList.add('active');
            }
        });

        // 更新内容显示
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
            if (content.id === `${tabId}-tab`) {
                content.classList.add('active');
            }
        });

        this.currentTab = tabId;
        this.updateTabContent(tabId);
    }

    // 更新标签内容
    updateTabContent(tabId) {
        switch (tabId) {
            case 'inventory':
                this.updateInventoryUI();
                break;
            case 'evidence':
                this.updateEvidenceUI();
                break;
            case 'clue-wall':
                this.updateClueWallUI();
                break;
            case 'interrogate':
                this.updateInterrogateUI();
                break;
        }
    }

    // 更新所有UI
    updateAllUI() {
        this.updateTimeDisplay();
        this.updateRoomList();
        this.updateSceneView();
        this.updateNPCPanel();
        this.updateTabContent(this.currentTab);
    }

    // 更新时间显示
    updateTimeDisplay() {
        const time = timeSystem.getCurrentTime();
        const timeStr = timeSystem.getCurrentTimeString();
        const periodName = timeSystem.getTimePeriodName(time.period);

        const timePeriod = document.getElementById('time-period');
        const timeValue = document.getElementById('time-value');
        const cycleCounter = document.getElementById('cycle-counter');

        if (timePeriod) {
            timePeriod.textContent = periodName;
            timePeriod.className = `time-period ${time.period}`;
        }
        if (timeValue) timeValue.textContent = timeStr;
        if (cycleCounter) cycleCounter.textContent = `第 ${time.cycle} 次循环`;
    }

    // 更新房间列表
    updateRoomList() {
        const roomList = document.getElementById('room-list');
        if (!roomList) return;

        const state = stateMachine.getState();
        const currentRoomId = state.location.currentRoomId;
        const rooms = roomSystem.getAllRooms();

        let html = '';

        for (const roomId in rooms) {
            const room = rooms[roomId];
            const isUnlocked = stateMachine.isRoomUnlocked(roomId);
            const isCurrent = roomId === currentRoomId;
            const isVisited = state.rooms.visited.includes(roomId);

            let classes = 'room-item';
            if (isCurrent) classes += ' current';
            if (!isUnlocked) classes += ' locked';

            let displayName = room.name;
            if (!isUnlocked) displayName = '???';
            else if (!isVisited) displayName = room.name + ' (未探索)';

            html += `
                <div class="${classes}" data-room-id="${roomId}" onclick="uiSystem.moveToRoom('${roomId}')">
                    <span>${room.icon}</span>
                    <span>${displayName}</span>
                </div>
            `;
        }

        roomList.innerHTML = html;
    }

    // 更新场景视图
    updateSceneView() {
        const currentRoom = roomSystem.getCurrentRoom();
        if (!currentRoom) return;

        const state = stateMachine.getState();

        // 更新描述
        const sceneDesc = document.getElementById('scene-description');
        if (sceneDesc) {
            sceneDesc.innerHTML = `
                <div class="scene-title">${currentRoom.icon} ${currentRoom.name}</div>
                <p>${currentRoom.description}</p>
            `;
        }

        // 更新物体列表
        const objects = roomSystem.getRoomObjects(state.location.currentRoomId);
        const objList = document.getElementById('scene-objects');
        
        if (objList) {
            let html = '';

            objects.forEach(obj => {
                const isInteracted = stateMachine.hasObjectBeenInteracted(
                    state.location.currentRoomId, obj.id
                );

                html += `
                    <div class="scene-object ${isInteracted ? 'interacted' : ''}" 
                         data-object-id="${obj.id}"
                         onclick="uiSystem.interactWithObject('${obj.id}')">
                        <div class="object-icon">${obj.icon}</div>
                        <div class="object-name">${obj.name}</div>
                        <div class="object-desc">${obj.description.substring(0, 30)}${obj.description.length > 30 ? '...' : ''}</div>
                    </div>
                `;
            });

            objList.innerHTML = html;
        }
    }

    // 更新NPC面板
    updateNPCPanel() {
        const npcInfo = document.getElementById('npc-info');
        if (!npcInfo) return;

        const npcs = npcSystem.getCurrentRoomNPCs();

        if (npcs.length === 0) {
            npcInfo.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 20px;">这里没有其他人</div>';
            return;
        }

        let html = '';
        npcs.forEach(npc => {
            const relationship = npcSystem.getNPCRelationship(npc.id);
            const relationshipNames = {
                'hostile': '敌对',
                'distrusting': '不信任',
                'neutral': '中立',
                'friendly': '友好',
                'trusting': '信任'
            };

            html += `
                <div class="npc-profile" data-npc-id="${npc.id}" onclick="uiSystem.talkToNPC('${npc.id}')">
                    <div class="npc-avatar">${npc.icon}</div>
                    <div class="npc-details">
                        <div class="npc-name">${npc.name}</div>
                        <div class="npc-status">关系: ${relationshipNames[relationship] || relationship}</div>
                    </div>
                </div>
            `;
        });

        npcInfo.innerHTML = html;
    }

    // 更新背包UI
    updateInventoryUI() {
        const inventorySlots = document.getElementById('inventory-slots');
        if (!inventorySlots) return;

        const items = inventorySystem.getInventoryItems();
        const state = stateMachine.getState();
        const selectedItem = state.inventory.selectedItem;

        let html = '';

        // 填充空槽位
        const maxSlots = state.inventory.maxSlots;
        for (let i = 0; i < maxSlots; i++) {
            const item = items[i];
            
            if (item) {
                const isSelected = selectedItem === item.id;
                html += `
                    <div class="inventory-slot ${isSelected ? 'selected' : ''} tooltip" 
                         data-tooltip="${item.name}\n${item.description}"
                         onclick="uiSystem.selectInventoryItem('${item.id}')"
                         ondblclick="uiSystem.useInventoryItem('${item.id}')">
                        <div class="item-icon">${item.icon}</div>
                    </div>
                `;
            } else {
                html += `<div class="inventory-slot"></div>`;
            }
        }

        inventorySlots.innerHTML = html;

        // 更新合成槽位
        this.updateCraftSlots();
    }

    // 更新合成槽位
    updateCraftSlots() {
        const state = stateMachine.getState();
        const craftSlots = state.crafting.craftSlots;

        document.querySelectorAll('.craft-slot').forEach((slot, index) => {
            const itemId = craftSlots[index];
            if (itemId) {
                const item = inventorySystem.getItem(itemId);
                slot.innerHTML = `<div class="item-icon">${item?.icon || '?'}</div>`;
                slot.classList.add('has-item');
                slot.onclick = () => this.removeFromCraftSlot(index);
            } else {
                slot.innerHTML = '';
                slot.classList.remove('has-item');
                slot.onclick = () => this.addToCraftSlot(index);
            }
        });
    }

    // 更新证据UI
    updateEvidenceUI() {
        const evidenceList = document.getElementById('evidence-list');
        if (!evidenceList) return;

        const evidences = evidenceSystem.getDiscoveredEvidences();

        if (evidences.length === 0) {
            evidenceList.innerHTML = '<div style="color: var(--text-muted); text-align: center; padding: 20px;">还没有发现任何证据</div>';
            return;
        }

        let html = '';
        evidences.forEach(evidence => {
            const analysis = evidenceSystem.analyzeEvidenceCredibility(evidence.id);
            const credibilityPercent = Math.round((analysis?.credibility || 0.5) * 100);
            
            let statusClass = '';
            let statusText = '';
            
            switch (evidence.status) {
                case 'verified':
                    statusClass = 'verified';
                    statusText = '已验证 ✓';
                    break;
                case 'disputed':
                    statusClass = 'fake';
                    statusText = '有争议 ✗';
                    break;
                default:
                    statusClass = 'unverified';
                    statusText = '未验证 ?';
            }

            html += `
                <div class="evidence-item ${statusClass}" 
                     onclick="uiSystem.selectEvidence('${evidence.id}')">
                    <div class="evidence-name">${evidence.icon} ${evidence.name}</div>
                    <div class="evidence-desc">${evidence.description}</div>
                    <div class="evidence-status ${statusClass}">
                        ${statusText} | 可信度: ${credibilityPercent}%
                    </div>
                </div>
            `;
        });

        evidenceList.innerHTML = html;
    }

    // 更新线索墙UI
    updateClueWallUI() {
        const clueBoard = document.getElementById('clue-board');
        if (!clueBoard) return;

        const nodes = clueWallSystem.getDiscoveredNodes();
        const selectedNodes = clueWallSystem.getSelectedNodes();
        const verifiedConnections = clueWallSystem.getVerifiedConnections();

        let html = '';

        // 绘制连接线SVG
        let svgHtml = '<svg style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;">';
        
        // 已验证的连接
        verifiedConnections.forEach(conn => {
            const fromNode = clueWallSystem.getNode(conn.from);
            const toNode = clueWallSystem.getNode(conn.to);
            if (fromNode && toNode) {
                const x1 = fromNode.position.x + 30;
                const y1 = fromNode.position.y + 30;
                const x2 = toNode.position.x + 30;
                const y2 = toNode.position.y + 30;
                
                svgHtml += `<line class="connection-line verified" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
            }
        });

        // 选中节点之间的临时连接线
        if (selectedNodes.length === 2) {
            const node1 = selectedNodes[0];
            const node2 = selectedNodes[1];
            const x1 = node1.position.x + 30;
            const y1 = node1.position.y + 30;
            const x2 = node2.position.x + 30;
            const y2 = node2.position.y + 30;
            
            svgHtml += `<line class="connection-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-dasharray="5,5" />`;
        }

        svgHtml += '</svg>';
        html += svgHtml;

        // 绘制节点
        nodes.forEach(node => {
            const isSelected = selectedNodes.some(n => n.id === node.id);
            
            html += `
                <div class="clue-node ${isSelected ? 'selected' : ''}"
                     style="left: ${node.position.x}px; top: ${node.position.y}px;"
                     onclick="uiSystem.selectClueNode('${node.id}')"
                     title="${node.name}">
                    <div class="node-icon">${node.icon}</div>
                </div>
            `;
        });

        clueBoard.innerHTML = html;
    }

    // 更新审问UI
    updateInterrogateUI() {
        const targetDiv = document.getElementById('interrogate-target');
        const optionsDiv = document.getElementById('interrogate-options');
        const responseDiv = document.getElementById('interrogate-response');

        // 检查当前是否有正在进行的审问
        const currentInterrogation = interrogateSystem.getCurrentInterrogation();
        
        if (!currentInterrogation) {
            // 显示可审问的NPC
            const npcs = npcSystem.getCurrentRoomNPCs();
            
            if (npcs.length === 0) {
                if (targetDiv) targetDiv.textContent = '当前房间没有可以审问的NPC';
                if (optionsDiv) optionsDiv.innerHTML = '';
                if (responseDiv) responseDiv.textContent = '移动到有NPC的房间来开始审问。';
                return;
            }

            if (targetDiv) targetDiv.textContent = '选择审问目标';
            
            if (optionsDiv) {
                let html = '';
                npcs.forEach(npc => {
                    const options = npcSystem.getInterrogateOptions(npc.id);
                    const available = options.filter(o => o.available).length;
                    
                    html += `
                        <div class="interrogate-option" onclick="uiSystem.startInterrogation('${npc.id}')">
                            ${npc.icon} 审问 ${npc.name} (${available}个可用问题)
                        </div>
                    `;
                });
                optionsDiv.innerHTML = html;
            }
            
            if (responseDiv) responseDiv.textContent = '选择一个NPC开始审问。';
            return;
        }

        // 显示当前审问
        const npc = currentInterrogation.npc;
        const options = currentInterrogation.options;

        if (targetDiv) {
            targetDiv.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 24px;">${npc.icon}</span>
                    <span>正在审问: ${npc.name}</span>
                </div>
            `;
        }

        if (optionsDiv) {
            let html = '';
            
            options.forEach(option => {
                let classes = 'interrogate-option';
                if (option.alreadyUsed) classes += ' used';
                
                html += `
                    <div class="${classes}" 
                         ${option.available ? `onclick="uiSystem.askQuestion('${option.id}')"` : ''}>
                        ${option.text}
                        ${option.requirementMet === false ? ' (需要更多证据)' : ''}
                        ${option.alreadyUsed ? ' (已询问)' : ''}
                    </div>
                `;
            });

            // 添加施压选项
            html += `
                <div class="interrogate-option" style="border-left: 3px solid var(--warning);" 
                     onclick="uiSystem.applyPressure()">
                    🔴 加大逼问压力
                </div>
            `;

            // 添加结束审问选项
            html += `
                <div class="interrogate-option" onclick="uiSystem.endInterrogation()">
                    结束审问
                </div>
            `;

            optionsDiv.innerHTML = html;
        }
    }

    // 添加日志消息
    addLog(message, type = 'action') {
        const actionLog = document.getElementById('action-log');
        if (!actionLog) return;

        const entry = document.createElement('div');
        entry.className = `log-entry ${type} fade-in`;
        
        // 格式化消息
        const formattedMessage = message.split('\n').join('<br>');
        entry.innerHTML = formattedMessage;
        
        actionLog.appendChild(entry);
        
        // 滚动到底部
        actionLog.scrollTop = actionLog.scrollHeight;

        // 限制日志数量
        while (actionLog.children.length > 100) {
            actionLog.removeChild(actionLog.firstChild);
        }
    }

    // 移动到房间
    moveToRoom(roomId) {
        const result = roomSystem.moveToRoom(roomId);
        
        if (result.success) {
            this.addLog(result.message, 'event');
            this.updateAllUI();
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 与物体交互
    interactWithObject(objectId) {
        const state = stateMachine.getState();
        const currentRoomId = state.location.currentRoomId;
        
        // 检查可能的交互类型
        const room = roomSystem.getRoom(currentRoomId);
        const obj = room?.objects.find(o => o.id === objectId);
        
        if (!obj) return;

        // 显示交互选项
        let actions = obj.actions || ['examine'];
        
        if (actions.length === 1) {
            // 只有一个动作，直接执行
            this.executeInteraction(currentRoomId, objectId, actions[0]);
        } else {
            // 多个动作，显示选择
            this.showInteractionMenu(obj, currentRoomId, objectId, actions);
        }
    }

    // 显示交互菜单
    showInteractionMenu(obj, roomId, objectId, actions) {
        const actionNames = {
            'examine': '仔细观察',
            'search': '搜索',
            'read': '阅读',
            'try_open': '尝试打开',
            'try_unlock': '尝试解锁',
            'interact': '交互'
        };

        let content = `<div style="margin-bottom: 10px; font-weight: bold;">${obj.icon} ${obj.name}</div>`;
        content += '<div style="display: flex; flex-direction: column; gap: 8px;">';

        actions.forEach(action => {
            content += `
                <button style="padding: 8px; text-align: left;" 
                        onclick="uiSystem.executeInteraction('${roomId}', '${objectId}', '${action}'); uiSystem.closeModal();">
                    ${actionNames[action] || action}
                </button>
            `;
        });

        content += '</div>';

        this.showModal('选择行动', content, [
            { text: '取消', action: () => this.closeModal(), primary: false }
        ]);
    }

    // 执行交互
    executeInteraction(roomId, objectId, action) {
        const result = eventSystem.handleInteraction(roomId, objectId, action);
        this.addLog(result.message, result.success ? 'action' : 'error');
        
        // 推进时间
        timeSystem.advanceTime(3);
        
        this.updateAllUI();
        this.checkEndingConditions();
    }

    // 选择背包物品
    selectInventoryItem(itemId) {
        const result = inventorySystem.selectItem(itemId);
        this.addLog(result.message, 'action');
        this.updateInventoryUI();
    }

    // 使用背包物品
    useInventoryItem(itemId) {
        const result = inventorySystem.useItem(itemId);
        this.addLog(result.message, result.success ? 'action' : 'error');
        
        if (result.openPanel) {
            this.switchTab(result.openPanel);
        }
        
        this.updateInventoryUI();
    }

    // 添加到合成槽
    addToCraftSlot(slotIndex) {
        const selectedItem = inventorySystem.getSelectedItem();
        if (!selectedItem) {
            this.addLog('请先选择一个物品。', 'error');
            return;
        }

        const result = inventorySystem.putInCraftSlot(slotIndex, selectedItem.id);
        this.addLog(result.message, 'action');
        this.updateCraftSlots();
    }

    // 从合成槽移除
    removeFromCraftSlot(slotIndex) {
        const result = inventorySystem.takeFromCraftSlot(slotIndex);
        this.addLog(result.message, 'action');
        this.updateCraftSlots();
    }

    // 执行合成
    performCraft() {
        const result = inventorySystem.performCraft();
        
        if (result.success) {
            this.addLog(result.message, 'evidence');
            // 如果合成了证据物品，同时添加到证据
            if (result.result?.type === 'document') {
                // 检查是否有对应的证据
                const evidenceId = 'evidence_' + result.result.id;
                if (GameData.evidences[evidenceId]) {
                    evidenceSystem.discoverEvidence(evidenceId);
                    clueWallSystem.autoDiscoverNodesFromEvidence(evidenceId);
                }
            }
        } else {
            this.addLog(result.message, 'error');
        }
        
        this.updateAllUI();
        this.checkEndingConditions();
    }

    // 执行拆解
    performDismantle() {
        const selectedItem = inventorySystem.getSelectedItem();
        if (!selectedItem) {
            this.addLog('请先选择一个要拆解的物品。', 'error');
            return;
        }

        const result = inventorySystem.performDismantle(selectedItem.id);
        this.addLog(result.message, result.success ? 'action' : 'error');
        this.updateAllUI();
    }

    // 选择证据
    selectEvidence(evidenceId) {
        const result = evidenceSystem.selectEvidence(evidenceId);
        
        if (result.success) {
            // 显示证据详情
            const evidence = evidenceSystem.getEvidence(evidenceId);
            const analysis = evidenceSystem.analyzeEvidenceCredibility(evidenceId);
            
            let content = `
                <div style="margin-bottom: 15px;">
                    <div style="font-size: 18px; font-weight: bold; color: var(--accent-secondary); margin-bottom: 8px;">
                        ${evidence.icon} ${evidence.name}
                    </div>
                    <div style="color: var(--text-secondary); margin-bottom: 10px;">
                        可信度: ${Math.round((analysis?.credibility || 0.5) * 100)}%
                    </div>
                </div>
                <div style="margin-bottom: 15px; padding: 10px; background: var(--bg-tertiary); border-radius: 4px;">
                    ${evidence.description}
                </div>
            `;

            // 显示关系
            if (evidence.dependencies && evidence.dependencies.length > 0) {
                content += '<div style="margin-bottom: 10px;"><strong>依赖证据:</strong><br>';
                evidence.dependencies.forEach(depId => {
                    const dep = evidenceSystem.getEvidence(depId);
                    content += `• ${dep?.name || depId}<br>`;
                });
                content += '</div>';
            }

            if (evidence.contradicts && evidence.contradicts.length > 0) {
                content += '<div style="margin-bottom: 10px; color: var(--danger);"><strong>矛盾证据:</strong><br>';
                evidence.contradicts.forEach(contId => {
                    const cont = evidenceSystem.getEvidence(contId);
                    content += `• ${cont?.name || contId}<br>`;
                });
                content += '</div>';
            }

            if (evidence.supports && evidence.supports.length > 0) {
                content += '<div style="margin-bottom: 10px; color: var(--success);"><strong>支持证据:</strong><br>';
                evidence.supports.forEach(supId => {
                    const sup = evidenceSystem.getEvidence(supId);
                    content += `• ${sup?.name || supId}<br>`;
                });
                content += '</div>';
            }

            // 验证选项
            const status = evidenceSystem.getEvidenceStatus(evidenceId);
            const buttons = [];

            if (status !== 'verified' && status !== 'disputed') {
                buttons.push({
                    text: '验证真实性',
                    action: () => {
                        const verifyResult = evidenceSystem.verifyEvidence(evidenceId);
                        this.closeModal();
                        this.addLog(verifyResult.message, verifyResult.success ? 'evidence' : 'error');
                        this.updateEvidenceUI();
                    },
                    primary: true
                });
            }

            buttons.push({
                text: '关闭',
                action: () => this.closeModal(),
                primary: false
            });

            this.showModal('证据详情', content, buttons);
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 选择线索节点
    selectClueNode(nodeId) {
        const result = clueWallSystem.selectNode(nodeId);
        const selectedNodes = clueWallSystem.getSelectedNodes();

        if (selectedNodes.length === 2) {
            // 尝试连接两个节点
            const connectResult = clueWallSystem.tryConnectNodes(selectedNodes[0].id, selectedNodes[1].id);
            this.addLog(connectResult.message, connectResult.isCorrect ? 'evidence' : 'action');
            
            if (connectResult.isVerified) {
                timeSystem.advanceTime(3);
            }
            
            clueWallSystem.clearSelection();
        } else {
            this.addLog(result.message, 'action');
        }

        this.updateClueWallUI();
        this.checkEndingConditions();
    }

    // 与NPC对话
    talkToNPC(npcId) {
        const result = dialogueSystem.startDialogue(npcId);
        
        if (result.success) {
            this.addLog(result.message, 'dialogue');
            
            // 显示对话选项
            this.showDialogueMenu(npcId, result.availableTopics);
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 显示对话菜单
    showDialogueMenu(npcId, topics) {
        const npc = npcSystem.getNPC(npcId);
        
        let content = `<div style="margin-bottom: 15px;"><strong>与${npc.name}对话</strong></div>`;
        content += '<div style="display: flex; flex-direction: column; gap: 8px;">';

        // 添加问候
        content += `
            <button style="padding: 8px; text-align: left;"
                    onclick="uiSystem.haveDialogue('${npcId}', 'greeting')">
                打招呼
            </button>
        `;

        // 添加话题
        topics.forEach(topic => {
            const discussedClass = topic.discussed ? 'opacity: 0.6;' : '';
            content += `
                <button style="padding: 8px; text-align: left; ${discussedClass}"
                        onclick="uiSystem.haveDialogue('${npcId}', '${topic.id}')">
                    ${topic.discussed ? '✓ ' : ''}${topic.text}
                </button>
            `;
        });

        // 添加审问选项
        content += `
            <button style="padding: 8px; text-align: left; background: var(--accent-primary);"
                    onclick="uiSystem.startInterrogation('${npcId}')">
                🔴 开始审问
            </button>
        `;

        content += '</div>';

        this.showModal('对话', content, [
            { text: '结束对话', action: () => {
                dialogueSystem.endDialogue();
                this.closeModal();
            }, primary: false }
        ]);
    }

    // 进行对话
    haveDialogue(npcId, topicId) {
        const result = eventSystem.handleDialogue(npcId, topicId);
        
        if (result.success) {
            this.addLog(result.message, 'dialogue');
            
            // 如果是话题对话，刷新对话菜单
            if (topicId !== 'greeting') {
                const topics = npcSystem.getAvailableTopics(npcId);
                this.showDialogueMenu(npcId, topics);
            }
            
            this.updateAllUI();
            this.checkEndingConditions();
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 开始审问
    startInterrogation(npcId) {
        this.closeModal();
        const result = interrogateSystem.startInterrogation(npcId);
        
        if (result.success) {
            this.addLog(result.message, 'event');
            this.switchTab('interrogate');
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 询问问题
    askQuestion(optionId) {
        const currentInterrogation = interrogateSystem.getCurrentInterrogation();
        if (!currentInterrogation) return;

        const result = interrogateSystem.selectQuestion(optionId);
        
        if (result.success) {
            this.addLog(result.message, result.success ? 'evidence' : 'dialogue');
            
            // 如果获得了证据
            if (result.evidenceAdded) {
                clueWallSystem.autoDiscoverNodesFromEvidence(result.evidenceAdded);
            }
        } else {
            this.addLog(result.message, 'error');
        }

        this.updateInterrogateUI();
        this.updateAllUI();
        this.checkEndingConditions();
    }

    // 施加压力
    applyPressure() {
        const result = interrogateSystem.applyPressure();
        this.addLog(result.message, 'event');
        this.updateInterrogateUI();
    }

    // 结束审问
    endInterrogation() {
        const result = interrogateSystem.endInterrogation();
        this.addLog(result.message, 'event');
        this.updateInterrogateUI();
    }

    // 执行命令
    executeCommand() {
        const input = document.getElementById('command-input');
        if (!input) return;

        const command = input.value.trim().toLowerCase();
        if (!command) return;

        input.value = '';

        // 解析命令
        const parts = command.split(' ');
        const action = parts[0];
        const target = parts.slice(1).join(' ');

        switch (action) {
            case 'look':
            case '查看':
            case 'l':
                this.addLog('你仔细观察了周围的环境。', 'action');
                this.updateSceneView();
                break;

            case 'go':
            case '移动':
            case '去':
                if (target) {
                    // 查找匹配的房间
                    const rooms = roomSystem.getAllRooms();
                    let foundRoom = null;
                    
                    for (const roomId in rooms) {
                        const room = rooms[roomId];
                        if (room.name.includes(target) || roomId.includes(target)) {
                            foundRoom = roomId;
                            break;
                        }
                    }

                    if (foundRoom) {
                        this.moveToRoom(foundRoom);
                    } else {
                        this.addLog(`找不到"${target}"这个房间。`, 'error');
                    }
                } else {
                    this.addLog('你想移动到哪里？', 'error');
                }
                break;

            case 'examine':
            case '观察':
            case '看':
            case 'e':
                if (target) {
                    this.interactWithObjectByName(target, 'examine');
                } else {
                    this.addLog('你想观察什么？', 'error');
                }
                break;

            case 'search':
            case '搜索':
            case 's':
                if (target) {
                    this.interactWithObjectByName(target, 'search');
                } else {
                    this.addLog('你想搜索什么？', 'error');
                }
                break;

            case 'inventory':
            case '背包':
            case '物品':
            case 'i':
                const items = inventorySystem.getInventoryItems();
                if (items.length === 0) {
                    this.addLog('你的背包是空的。', 'action');
                } else {
                    this.addLog('背包物品:', 'action');
                    items.forEach(item => {
                        this.addLog(`  ${item.icon} ${item.name}: ${item.description}`, 'action');
                    });
                }
                this.switchTab('inventory');
                break;

            case 'talk':
            case '对话':
            case '和':
            case 't':
                if (target) {
                    this.talkToNPCByName(target);
                } else {
                    this.addLog('你想和谁对话？', 'error');
                }
                break;

            case 'save':
            case '保存':
                const saveResult = saveSystem.quickSave();
                this.addLog(saveResult.message, 'event');
                break;

            case 'load':
            case '读取':
                const loadResult = saveSystem.quickLoad();
                if (loadResult.success) {
                    this.hideStartScreen();
                    this.updateAllUI();
                    this.addLog(loadResult.message, 'event');
                } else {
                    this.addLog(loadResult.message, 'error');
                }
                break;

            case 'help':
            case '帮助':
            case '?':
                this.showHelp();
                break;

            case 'menu':
            case '菜单':
                this.showGameMenu();
                break;

            default:
                this.addLog(`不认识的命令: ${action}。输入"help"查看可用命令。`, 'error');
        }
    }

    // 通过名称与物体交互
    interactWithObjectByName(name, defaultAction) {
        const state = stateMachine.getState();
        const currentRoomId = state.location.currentRoomId;
        const room = roomSystem.getRoom(currentRoomId);
        
        if (!room) return;

        // 查找匹配的物体
        const obj = room.objects.find(o => 
            o.name.toLowerCase().includes(name.toLowerCase()) ||
            o.id.toLowerCase().includes(name.toLowerCase())
        );

        if (obj) {
            const action = obj.actions?.includes(defaultAction) ? defaultAction : (obj.actions?.[0] || 'examine');
            this.executeInteraction(currentRoomId, obj.id, action);
        } else {
            this.addLog(`这里没有"${name}"这个东西。`, 'error');
        }
    }

    // 通过名称与NPC对话
    talkToNPCByName(name) {
        const npcs = npcSystem.getCurrentRoomNPCs();
        
        const npc = npcs.find(n => 
            n.name.toLowerCase().includes(name.toLowerCase()) ||
            n.id.toLowerCase().includes(name.toLowerCase())
        );

        if (npc) {
            this.talkToNPC(npc.id);
        } else {
            this.addLog(`这里没有"${name}"这个人。`, 'error');
        }
    }

    // 检查结局条件
    checkEndingConditions() {
        // 检查是否已经触发结局
        if (endingSystem.isEndingTriggered()) {
            return;
        }

        const possibleEndings = endingSystem.checkAllEndings();
        
        if (possibleEndings.length > 0) {
            // 选择优先级最高的结局
            const ending = possibleEndings[0];
            
            // 显示结局确认
            this.showModal('发现结局', 
                `<div style="text-align: center;">
                    <div style="font-size: 20px; color: var(--accent-secondary); margin-bottom: 15px;">
                        ${ending.name}
                    </div>
                    <div style="margin-bottom: 15px;">
                        类型: ${endingSystem.getEndingTypeName(ending.type)}
                    </div>
                    <div style="color: var(--text-secondary); margin-bottom: 20px;">
                        ${ending.description}
                    </div>
                    <div>是否查看这个结局？</div>
                </div>`,
                [
                    { 
                        text: '继续探索', 
                        action: () => this.closeModal(), 
                        primary: false 
                    },
                    { 
                        text: '查看结局', 
                        action: () => {
                            this.closeModal();
                            this.triggerEnding(ending.id);
                        }, 
                        primary: true 
                    }
                ]
            );
        }
    }

    // 触发结局
    triggerEnding(endingId) {
        const result = endingSystem.triggerEnding(endingId);
        
        if (result.success) {
            this.showEndingScreen(endingId);
        } else {
            this.addLog(result.message, 'error');
        }
    }

    // 显示结局屏幕
    showEndingScreen(endingId) {
        const ending = endingSystem.getEnding(endingId);
        if (!ending) return;

        const endingScreen = document.getElementById('ending-screen');
        const endingTitle = document.getElementById('ending-title');
        const endingDesc = document.getElementById('ending-description');

        if (endingTitle) {
            endingTitle.textContent = ending.name;
            endingTitle.style.color = ending.type === 'good' ? 'var(--success)' : 
                                       ending.type === 'bad' ? 'var(--danger)' : 
                                       'var(--warning)';
        }
        
        if (endingDesc) {
            endingDesc.innerHTML = endingSystem.formatEndingNarrative(ending).split('\n').join('<br><br>');
        }

        if (endingScreen) {
            endingScreen.classList.remove('hidden');
        }
    }

    // 隐藏结局屏幕
    hideEndingScreen() {
        const endingScreen = document.getElementById('ending-screen');
        if (endingScreen) {
            endingScreen.classList.add('hidden');
        }
    }

    // 显示午夜重置
    showMidnightReset(cycle, message) {
        this.addLog(message, 'event');
        
        // 添加视觉效果
        const gameContainer = document.getElementById('game-container');
        if (gameContainer) {
            gameContainer.classList.add('time-reset');
            setTimeout(() => {
                gameContainer.classList.remove('time-reset');
            }, 1000);
        }

        // 更新UI
        this.updateAllUI();
    }

    // 状态变化处理
    onStateChange(path, newState, oldState) {
        // 根据变化的路径更新相应的UI
        if (path.startsWith('time')) {
            this.updateTimeDisplay();
        } else if (path.startsWith('location')) {
            this.updateRoomList();
            this.updateSceneView();
            this.updateNPCPanel();
        } else if (path.startsWith('inventory')) {
            this.updateInventoryUI();
        } else if (path.startsWith('evidence')) {
            this.updateEvidenceUI();
        } else if (path.startsWith('npcs')) {
            this.updateNPCPanel();
        } else if (path.startsWith('rooms')) {
            this.updateRoomList();
            this.updateSceneView();
        } else if (path.startsWith('clueWall')) {
            this.updateClueWallUI();
        }
    }

    // 显示加载游戏菜单（从开始屏幕）
    showLoadGameMenu() {
        this.showLoadMenu();
    }
}

// 创建全局UI系统实例
const uiSystem = new UISystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.uiSystem = uiSystem;
    window.UISystem = UISystem;
}