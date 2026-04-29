// 状态机系统 - 统一管理游戏所有状态

class StateMachine {
    constructor() {
        this.gameState = null;
        this.previousState = null;
        this.stateChangeListeners = [];
    }

    // 初始化游戏状态
    initialize() {
        this.gameState = {
            // 时间状态
            time: {
                currentHour: 22,
                currentMinute: 0,
                currentPeriod: 'night',
                cycleCount: 1,
                totalTimePassed: 0
            },
            
            // 位置状态
            location: {
                currentRoomId: 'hall',
                previousRoomId: null
            },
            
            // 背包状态
            inventory: {
                items: [],
                maxSlots: 20,
                selectedItem: null
            },
            
            // 证据状态
            evidence: {
                discovered: [],
                verified: [],
                disputed: [],
                selectedEvidence: null
            },
            
            // NPC状态
            npcs: {
                relationships: {},
                dialogueHistory: {},
                interrogateStatus: {},
                currentLocations: {}
            },
            
            // 房间状态
            rooms: {
                unlocked: ['hall', 'study', 'dining_room', 'library'],
                visited: [],
                objectsDiscovered: {},
                objectsInteracted: {}
            },
            
            // 事件状态
            events: {
                triggered: [],
                currentEvent: null
            },
            
            // 结局状态
            endings: {
                unlocked: [],
                currentEnding: null,
                endingTriggered: false
            },
            
            // 线索墙状态
            clueWall: {
                nodesDiscovered: [],
                connectionsVerified: [],
                selectedNode: null
            },
            
            // 合成状态
            crafting: {
                craftSlots: [null, null],
                discoveredRecipes: []
            },
            
            // 游戏进度状态
            progress: {
                flags: {},
                choices: [],
                failedAttempts: 0
            },
            
            // 存档状态
            save: {
                lastSaveTime: null,
                saveSlots: {}
            }
        };

        // 初始化NPC位置
        Object.keys(GameData.npcs).forEach(npcId => {
            this.gameState.npcs.currentLocations[npcId] = GameData.npcs[npcId].initialLocation;
            this.gameState.npcs.relationships[npcId] = 'neutral';
            this.gameState.npcs.dialogueHistory[npcId] = [];
            this.gameState.npcs.interrogateStatus[npcId] = {
                optionsUsed: [],
                pressureLevel: 0
            };
        });

        // 初始化房间物体状态
        Object.keys(GameData.rooms).forEach(roomId => {
            const room = GameData.rooms[roomId];
            this.gameState.rooms.objectsDiscovered[roomId] = [];
            this.gameState.rooms.objectsInteracted[roomId] = [];
            
            room.objects.forEach(obj => {
                if (obj.discovered) {
                    this.gameState.rooms.objectsDiscovered[roomId].push(obj.id);
                }
            });
        });

        // 标记初始房间为已访问
        this.gameState.rooms.visited.push('hall');

        this.notifyStateChange('initialize');
        return this.gameState;
    }

    // 获取当前状态
    getState() {
        return this.gameState;
    }

    // 获取之前的状态
    getPreviousState() {
        return this.previousState;
    }

    // 保存当前状态快照
    saveStateSnapshot() {
        this.previousState = JSON.parse(JSON.stringify(this.gameState));
    }

    // 更新状态
    updateState(path, value) {
        this.saveStateSnapshot();
        
        const keys = path.split('.');
        let current = this.gameState;
        
        for (let i = 0; i < keys.length - 1; i++) {
            if (current[keys[i]] === undefined) {
                current[keys[i]] = {};
            }
            current = current[keys[i]];
        }
        
        current[keys[keys.length - 1]] = value;
        this.notifyStateChange(path);
    }

    // 深层合并状态
    mergeState(path, partialValue) {
        this.saveStateSnapshot();
        
        const keys = path.split('.');
        let current = this.gameState;
        
        for (let i = 0; i < keys.length; i++) {
            if (current[keys[i]] === undefined) {
                current[keys[i]] = {};
            }
            
            if (i === keys.length - 1) {
                current[keys[i]] = {
                    ...current[keys[i]],
                    ...partialValue
                };
            } else {
                current = current[keys[i]];
            }
        }
        
        this.notifyStateChange(path);
    }

    // 添加物品到背包
    addItem(itemId) {
        if (!this.gameState.inventory.items.includes(itemId)) {
            this.saveStateSnapshot();
            
            if (this.gameState.inventory.items.length < this.gameState.inventory.maxSlots) {
                this.gameState.inventory.items.push(itemId);
                this.notifyStateChange('inventory.items');
                return true;
            }
        }
        return false;
    }

    // 从背包移除物品
    removeItem(itemId) {
        const index = this.gameState.inventory.items.indexOf(itemId);
        if (index !== -1) {
            this.saveStateSnapshot();
            this.gameState.inventory.items.splice(index, 1);
            
            if (this.gameState.inventory.selectedItem === itemId) {
                this.gameState.inventory.selectedItem = null;
            }
            
            this.notifyStateChange('inventory.items');
            return true;
        }
        return false;
    }

    // 检查是否拥有物品
    hasItem(itemId) {
        return this.gameState.inventory.items.includes(itemId);
    }

    // 发现证据
    discoverEvidence(evidenceId) {
        if (!this.gameState.evidence.discovered.includes(evidenceId)) {
            this.saveStateSnapshot();
            this.gameState.evidence.discovered.push(evidenceId);
            this.notifyStateChange('evidence.discovered');
            return true;
        }
        return false;
    }

    // 验证证据
    verifyEvidence(evidenceId) {
        if (this.gameState.evidence.discovered.includes(evidenceId) && 
            !this.gameState.evidence.verified.includes(evidenceId)) {
            this.saveStateSnapshot();
            this.gameState.evidence.verified.push(evidenceId);
            
            // 从争议列表移除（如果存在）
            const disputedIndex = this.gameState.evidence.disputed.indexOf(evidenceId);
            if (disputedIndex !== -1) {
                this.gameState.evidence.disputed.splice(disputedIndex, 1);
            }
            
            this.notifyStateChange('evidence.verified');
            return true;
        }
        return false;
    }

    // 争议证据
    disputeEvidence(evidenceId) {
        if (this.gameState.evidence.discovered.includes(evidenceId) && 
            !this.gameState.evidence.disputed.includes(evidenceId)) {
            this.saveStateSnapshot();
            this.gameState.evidence.disputed.push(evidenceId);
            this.notifyStateChange('evidence.disputed');
            return true;
        }
        return false;
    }

    // 检查证据状态
    getEvidenceStatus(evidenceId) {
        if (!this.gameState.evidence.discovered.includes(evidenceId)) {
            return 'undiscovered';
        }
        if (this.gameState.evidence.verified.includes(evidenceId)) {
            return 'verified';
        }
        if (this.gameState.evidence.disputed.includes(evidenceId)) {
            return 'disputed';
        }
        return 'unverified';
    }

    // 解锁房间
    unlockRoom(roomId) {
        if (!this.gameState.rooms.unlocked.includes(roomId)) {
            this.saveStateSnapshot();
            this.gameState.rooms.unlocked.push(roomId);
            this.notifyStateChange('rooms.unlocked');
            return true;
        }
        return false;
    }

    // 检查房间是否解锁
    isRoomUnlocked(roomId) {
        return this.gameState.rooms.unlocked.includes(roomId);
    }

    // 标记房间为已访问
    markRoomVisited(roomId) {
        if (!this.gameState.rooms.visited.includes(roomId)) {
            this.saveStateSnapshot();
            this.gameState.rooms.visited.push(roomId);
            this.notifyStateChange('rooms.visited');
            return true;
        }
        return false;
    }

    // 发现房间物体
    discoverObject(roomId, objectId) {
        if (!this.gameState.rooms.objectsDiscovered[roomId]) {
            this.gameState.rooms.objectsDiscovered[roomId] = [];
        }
        
        if (!this.gameState.rooms.objectsDiscovered[roomId].includes(objectId)) {
            this.saveStateSnapshot();
            this.gameState.rooms.objectsDiscovered[roomId].push(objectId);
            this.notifyStateChange('rooms.objectsDiscovered.' + roomId);
            return true;
        }
        return false;
    }

    // 标记物体为已交互
    markObjectInteracted(roomId, objectId, action = '') {
        if (!this.gameState.rooms.objectsInteracted[roomId]) {
            this.gameState.rooms.objectsInteracted[roomId] = {};
        }
        
        if (!this.gameState.rooms.objectsInteracted[roomId][objectId]) {
            this.gameState.rooms.objectsInteracted[roomId][objectId] = [];
        }
        
        if (!this.gameState.rooms.objectsInteracted[roomId][objectId].includes(action)) {
            this.saveStateSnapshot();
            this.gameState.rooms.objectsInteracted[roomId][objectId].push(action);
            this.notifyStateChange('rooms.objectsInteracted.' + roomId + '.' + objectId);
            return true;
        }
        return false;
    }

    // 检查物体是否已交互
    hasObjectBeenInteracted(roomId, objectId, action = null) {
        if (!this.gameState.rooms.objectsInteracted[roomId]) {
            return false;
        }
        
        if (!this.gameState.rooms.objectsInteracted[roomId][objectId]) {
            return false;
        }
        
        if (action !== null) {
            return this.gameState.rooms.objectsInteracted[roomId][objectId].includes(action);
        }
        
        return this.gameState.rooms.objectsInteracted[roomId][objectId].length > 0;
    }

    // 触发事件
    triggerEvent(eventId) {
        if (!this.gameState.events.triggered.includes(eventId)) {
            this.saveStateSnapshot();
            this.gameState.events.triggered.push(eventId);
            this.gameState.events.currentEvent = eventId;
            this.notifyStateChange('events.triggered');
            return true;
        }
        return false;
    }

    // 检查事件是否已触发
    isEventTriggered(eventId) {
        return this.gameState.events.triggered.includes(eventId);
    }

    // 解锁结局
    unlockEnding(endingId) {
        if (!this.gameState.endings.unlocked.includes(endingId)) {
            this.saveStateSnapshot();
            this.gameState.endings.unlocked.push(endingId);
            this.notifyStateChange('endings.unlocked');
            return true;
        }
        return false;
    }

    // 触发结局
    triggerEnding(endingId) {
        this.saveStateSnapshot();
        this.gameState.endings.currentEnding = endingId;
        this.gameState.endings.endingTriggered = true;
        this.unlockEnding(endingId);
        this.notifyStateChange('endings.currentEnding');
    }

    // 更新NPC关系
    updateNpcRelationship(npcId, newRelationship) {
        const validRelationships = ['hostile', 'distrusting', 'neutral', 'friendly', 'trusting'];
        if (validRelationships.includes(newRelationship)) {
            this.saveStateSnapshot();
            this.gameState.npcs.relationships[npcId] = newRelationship;
            this.notifyStateChange('npcs.relationships.' + npcId);
            return true;
        }
        return false;
    }

    // 获取NPC关系
    getNpcRelationship(npcId) {
        return this.gameState.npcs.relationships[npcId] || 'neutral';
    }

    // 记录对话历史
    addDialogueHistory(npcId, topicId) {
        if (!this.gameState.npcs.dialogueHistory[npcId]) {
            this.gameState.npcs.dialogueHistory[npcId] = [];
        }
        
        if (!this.gameState.npcs.dialogueHistory[npcId].includes(topicId)) {
            this.saveStateSnapshot();
            this.gameState.npcs.dialogueHistory[npcId].push(topicId);
            this.notifyStateChange('npcs.dialogueHistory.' + npcId);
            return true;
        }
        return false;
    }

    // 检查是否已对话过某个话题
    hasDialogued(npcId, topicId) {
        if (!this.gameState.npcs.dialogueHistory[npcId]) {
            return false;
        }
        return this.gameState.npcs.dialogueHistory[npcId].includes(topicId);
    }

    // 标记审问选项已使用
    markInterrogateOptionUsed(npcId, optionId) {
        if (!this.gameState.npcs.interrogateStatus[npcId]) {
            this.gameState.npcs.interrogateStatus[npcId] = {
                optionsUsed: [],
                pressureLevel: 0
            };
        }
        
        if (!this.gameState.npcs.interrogateStatus[npcId].optionsUsed.includes(optionId)) {
            this.saveStateSnapshot();
            this.gameState.npcs.interrogateStatus[npcId].optionsUsed.push(optionId);
            this.notifyStateChange('npcs.interrogateStatus.' + npcId);
            return true;
        }
        return false;
    }

    // 检查审问选项是否已使用
    isInterrogateOptionUsed(npcId, optionId) {
        if (!this.gameState.npcs.interrogateStatus[npcId]) {
            return false;
        }
        return this.gameState.npcs.interrogateStatus[npcId].optionsUsed.includes(optionId);
    }

    // 增加压力值
    increasePressure(npcId, amount = 1) {
        if (!this.gameState.npcs.interrogateStatus[npcId]) {
            this.gameState.npcs.interrogateStatus[npcId] = {
                optionsUsed: [],
                pressureLevel: 0
            };
        }
        
        this.saveStateSnapshot();
        this.gameState.npcs.interrogateStatus[npcId].pressureLevel += amount;
        this.notifyStateChange('npcs.interrogateStatus.' + npcId + '.pressureLevel');
        return this.gameState.npcs.interrogateStatus[npcId].pressureLevel;
    }

    // 设置游戏进度标志
    setFlag(flagName, value = true) {
        this.saveStateSnapshot();
        this.gameState.progress.flags[flagName] = value;
        this.notifyStateChange('progress.flags.' + flagName);
    }

    // 获取游戏进度标志
    getFlag(flagName, defaultValue = false) {
        return this.gameState.progress.flags[flagName] !== undefined 
            ? this.gameState.progress.flags[flagName] 
            : defaultValue;
    }

    // 记录玩家选择
    recordChoice(choiceId) {
        if (!this.gameState.progress.choices.includes(choiceId)) {
            this.saveStateSnapshot();
            this.gameState.progress.choices.push(choiceId);
            this.notifyStateChange('progress.choices');
            return true;
        }
        return false;
    }

    // 检查玩家是否做出过某个选择
    hasMadeChoice(choiceId) {
        return this.gameState.progress.choices.includes(choiceId);
    }

    // 增加失败次数
    incrementFailedAttempts() {
        this.saveStateSnapshot();
        this.gameState.progress.failedAttempts++;
        this.notifyStateChange('progress.failedAttempts');
        return this.gameState.progress.failedAttempts;
    }

    // 发现线索墙节点
    discoverClueNode(nodeId) {
        if (!this.gameState.clueWall.nodesDiscovered.includes(nodeId)) {
            this.saveStateSnapshot();
            this.gameState.clueWall.nodesDiscovered.push(nodeId);
            this.notifyStateChange('clueWall.nodesDiscovered');
            return true;
        }
        return false;
    }

    // 验证线索墙连接
    verifyConnection(fromNodeId, toNodeId) {
        const connectionKey = `${fromNodeId}-${toNodeId}`;
        const reverseKey = `${toNodeId}-${fromNodeId}`;
        
        if (!this.gameState.clueWall.connectionsVerified.includes(connectionKey) &&
            !this.gameState.clueWall.connectionsVerified.includes(reverseKey)) {
            this.saveStateSnapshot();
            this.gameState.clueWall.connectionsVerified.push(connectionKey);
            this.notifyStateChange('clueWall.connectionsVerified');
            return true;
        }
        return false;
    }

    // 设置合成槽位
    setCraftSlot(slotIndex, itemId) {
        if (slotIndex >= 0 && slotIndex < this.gameState.crafting.craftSlots.length) {
            this.saveStateSnapshot();
            this.gameState.crafting.craftSlots[slotIndex] = itemId;
            this.notifyStateChange('crafting.craftSlots');
            return true;
        }
        return false;
    }

    // 清空合成槽位
    clearCraftSlots() {
        this.saveStateSnapshot();
        this.gameState.crafting.craftSlots = [null, null];
        this.notifyStateChange('crafting.craftSlots');
    }

    // 检查条件
    checkCondition(condition) {
        if (!condition) return true;

        switch (condition.type) {
            case 'item':
                return this.hasItem(condition.itemId);
            
            case 'evidence':
                return this.gameState.evidence.discovered.includes(condition.evidenceId);
            
            case 'room_unlocked':
                return this.isRoomUnlocked(condition.roomId);
            
            case 'room_visited':
                return this.gameState.rooms.visited.includes(condition.roomId);
            
            case 'event_triggered':
                return this.isEventTriggered(condition.eventId);
            
            case 'npc_relationship':
                return this.getNpcRelationship(condition.npcId) === condition.relationship;
            
            case 'flag':
                return this.getFlag(condition.flagName) === condition.value;
            
            case 'time':
                return this.gameState.time.currentPeriod === condition.timePeriod ||
                       (condition.hour !== undefined && this.gameState.time.currentHour === condition.hour);
            
            case 'cycle_count':
                return this.gameState.time.cycleCount >= (condition.min || 0) &&
                       (condition.max === undefined || this.gameState.time.cycleCount <= condition.max);
            
            case 'choice':
                return this.hasMadeChoice(condition.choiceId);
            
            case 'interrogate_used':
                return this.isInterrogateOptionUsed(condition.npcId, condition.optionId);
            
            case 'dialogued':
                return this.hasDialogued(condition.npcId, condition.topicId);
            
            case 'not':
                return !this.checkCondition(condition.condition);
            
            case 'and':
                return condition.conditions.every(c => this.checkCondition(c));
            
            case 'or':
                return condition.conditions.some(c => this.checkCondition(c));
            
            default:
                console.warn('Unknown condition type:', condition.type);
                return false;
        }
    }

    // 检查多个条件
    checkConditions(conditions) {
        if (!conditions || conditions.length === 0) return true;
        return conditions.every(condition => this.checkCondition(condition));
    }

    // 序列化状态（用于存档）
    serialize() {
        return JSON.stringify(this.gameState);
    }

    // 反序列化状态（用于读档）
    deserialize(serializedState) {
        try {
            const parsedState = JSON.parse(serializedState);
            this.saveStateSnapshot();
            this.gameState = parsedState;
            this.notifyStateChange('deserialize');
            return true;
        } catch (e) {
            console.error('Failed to deserialize state:', e);
            return false;
        }
    }

    // 创建状态快照（用于回溯）
    createSnapshot() {
        return JSON.parse(JSON.stringify(this.gameState));
    }

    // 恢复到快照状态
    restoreSnapshot(snapshot) {
        this.saveStateSnapshot();
        this.gameState = JSON.parse(JSON.stringify(snapshot));
        this.notifyStateChange('restore_snapshot');
    }

    // 重置循环（失败回溯）
    resetLoop() {
        this.saveStateSnapshot();
        
        const previousCycle = this.gameState.time.cycleCount;
        
        // 保留已解锁的结局和一些永久进度
        const unlockedEndings = [...this.gameState.endings.unlocked];
        const discoveredEvidences = [...this.gameState.evidence.discovered];
        const visitedRooms = [...this.gameState.rooms.visited];
        const flags = { ...this.gameState.progress.flags };
        
        // 重新初始化，但保留某些进度
        const initialState = {
            time: {
                currentHour: 22,
                currentMinute: 0,
                currentPeriod: 'night',
                cycleCount: previousCycle + 1,
                totalTimePassed: 0
            },
            location: {
                currentRoomId: 'hall',
                previousRoomId: null
            },
            inventory: {
                items: [],
                maxSlots: 20,
                selectedItem: null
            },
            evidence: {
                discovered: discoveredEvidences,
                verified: [],
                disputed: [],
                selectedEvidence: null
            },
            npcs: {
                relationships: {},
                dialogueHistory: {},
                interrogateStatus: {},
                currentLocations: {}
            },
            rooms: {
                unlocked: ['hall', 'study', 'dining_room', 'library'],
                visited: visitedRooms,
                objectsDiscovered: {},
                objectsInteracted: {}
            },
            events: {
                triggered: [],
                currentEvent: null
            },
            endings: {
                unlocked: unlockedEndings,
                currentEnding: null,
                endingTriggered: false
            },
            clueWall: {
                nodesDiscovered: [...this.gameState.clueWall.nodesDiscovered],
                connectionsVerified: [...this.gameState.clueWall.connectionsVerified],
                selectedNode: null
            },
            crafting: {
                craftSlots: [null, null],
                discoveredRecipes: [...this.gameState.crafting.discoveredRecipes]
            },
            progress: {
                flags: flags,
                choices: [...this.gameState.progress.choices],
                failedAttempts: this.gameState.progress.failedAttempts + 1
            },
            save: {
                ...this.gameState.save
            }
        };

        // 重新初始化NPC位置
        Object.keys(GameData.npcs).forEach(npcId => {
            initialState.npcs.currentLocations[npcId] = GameData.npcs[npcId].initialLocation;
            initialState.npcs.relationships[npcId] = 'neutral';
            initialState.npcs.dialogueHistory[npcId] = [];
            initialState.npcs.interrogateStatus[npcId] = {
                optionsUsed: [],
                pressureLevel: 0
            };
        });

        // 重新初始化房间物体状态
        Object.keys(GameData.rooms).forEach(roomId => {
            const room = GameData.rooms[roomId];
            initialState.rooms.objectsDiscovered[roomId] = [];
            initialState.rooms.objectsInteracted[roomId] = {};
            
            room.objects.forEach(obj => {
                if (obj.discovered) {
                    initialState.rooms.objectsDiscovered[roomId].push(obj.id);
                }
            });
        });

        this.gameState = initialState;
        this.notifyStateChange('reset_loop');
        
        return this.gameState.time.cycleCount;
    }

    // 添加状态变化监听器
    addStateChangeListener(listener) {
        this.stateChangeListeners.push(listener);
    }

    // 移除状态变化监听器
    removeStateChangeListener(listener) {
        const index = this.stateChangeListeners.indexOf(listener);
        if (index !== -1) {
            this.stateChangeListeners.splice(index, 1);
        }
    }

    // 通知状态变化
    notifyStateChange(changedPath) {
        this.stateChangeListeners.forEach(listener => {
            try {
                listener(changedPath, this.gameState, this.previousState);
            } catch (e) {
                console.error('State change listener error:', e);
            }
        });
    }
}

// 创建全局状态机实例
const stateMachine = new StateMachine();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.stateMachine = stateMachine;
    window.StateMachine = StateMachine;
}