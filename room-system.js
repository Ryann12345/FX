// 房间系统 - 管理场景和房间导航

class RoomSystem {
    constructor() {
        this.rooms = GameData.rooms;
    }

    // 获取当前房间
    getCurrentRoom() {
        const state = stateMachine.getState();
        const roomId = state.location.currentRoomId;
        return this.getRoom(roomId);
    }

    // 获取房间数据
    getRoom(roomId) {
        return this.rooms[roomId] || null;
    }

    // 获取所有房间
    getAllRooms() {
        return this.rooms;
    }

    // 检查房间是否解锁
    isRoomUnlocked(roomId) {
        return stateMachine.isRoomUnlocked(roomId);
    }

    // 检查房间是否已访问
    isRoomVisited(roomId) {
        const state = stateMachine.getState();
        return state.rooms.visited.includes(roomId);
    }

    // 获取房间的连接
    getRoomConnections(roomId) {
        const room = this.getRoom(roomId);
        return room ? room.connections : [];
    }

    // 获取可访问的相邻房间
    getAccessibleRooms(roomId) {
        const connections = this.getRoomConnections(roomId);
        return connections.filter(connId => this.isRoomUnlocked(connId));
    }

    // 移动到指定房间
    moveToRoom(roomId) {
        const state = stateMachine.getState();
        const currentRoomId = state.location.currentRoomId;

        // 检查是否已经在该房间
        if (currentRoomId === roomId) {
            return {
                success: false,
                reason: 'already_in_room',
                message: '你已经在这个房间了。'
            };
        }

        // 检查房间是否解锁
        if (!this.isRoomUnlocked(roomId)) {
            const room = this.getRoom(roomId);
            return {
                success: false,
                reason: 'locked',
                message: room ? `${room.name}被锁住了，无法进入。` : '这个房间无法进入。'
            };
        }

        // 检查是否有连接
        const connections = this.getRoomConnections(currentRoomId);
        if (!connections.includes(roomId)) {
            return {
                success: false,
                reason: 'not_connected',
                message: '无法从当前位置直接到达那个房间。'
            };
        }

        // 保存当前房间为上一个房间
        stateMachine.updateState('location.previousRoomId', currentRoomId);

        // 更新当前房间
        stateMachine.updateState('location.currentRoomId', roomId);

        // 标记为已访问
        stateMachine.markRoomVisited(roomId);

        // 推进时间
        timeSystem.advanceTime(5);

        // 获取新房间数据
        const newRoom = this.getRoom(roomId);

        return {
            success: true,
            roomId: roomId,
            room: newRoom,
            message: `你来到了${newRoom.name}。\n${newRoom.description}`
        };
    }

    // 尝试使用钥匙解锁房间
    tryUnlockRoom(roomId, keyItemId) {
        const room = this.getRoom(roomId);
        
        if (!room) {
            return {
                success: false,
                message: '房间不存在。'
            };
        }

        if (this.isRoomUnlocked(roomId)) {
            return {
                success: false,
                message: '这个房间已经解锁了。'
            };
        }

        // 检查解锁条件
        if (!room.unlockCondition) {
            return {
                success: false,
                message: '这个房间无法被解锁。'
            };
        }

        if (room.unlockCondition.type === 'item') {
            if (room.unlockCondition.itemId === keyItemId && stateMachine.hasItem(keyItemId)) {
                // 解锁房间
                stateMachine.unlockRoom(roomId);
                
                // 消耗钥匙（可选，这里选择保留钥匙）
                // stateMachine.removeItem(keyItemId);

                return {
                    success: true,
                    message: `你用${GameData.items[keyItemId].name}打开了${room.name}。`,
                    roomUnlocked: roomId
                };
            }
        } else if (room.unlockCondition.type === 'puzzle') {
            // 谜题解锁由事件系统处理
            return {
                success: false,
                message: '这个房间需要解开某个谜题才能进入。'
            };
        }

        return {
            success: false,
            message: '这把钥匙无法打开这个房间。'
        };
    }

    // 获取房间内的物体
    getRoomObjects(roomId) {
        const room = this.getRoom(roomId);
        if (!room) return [];

        const state = stateMachine.getState();
        const discoveredObjects = state.rooms.objectsDiscovered[roomId] || [];

        return room.objects.filter(obj => {
            // 检查是否隐藏直到某个条件
            if (obj.hiddenUntil) {
                // 检查是否发现了相关证据或物品
                if (obj.hiddenUntil.startsWith('clue_')) {
                    // 检查是否有相关证据
                    const evidenceId = 'evidence_' + obj.hiddenUntil;
                    return state.evidence.discovered.includes(evidenceId);
                }
                return discoveredObjects.includes(obj.id);
            }
            return discoveredObjects.includes(obj.id);
        });
    }

    // 获取房间内的物体（包括隐藏但已满足条件的）
    getAllRoomObjects(roomId) {
        const room = this.getRoom(roomId);
        return room ? room.objects : [];
    }

    // 与房间物体交互
    interactWithObject(roomId, objectId, action) {
        const room = this.getRoom(roomId);
        if (!room) {
            return {
                success: false,
                message: '房间不存在。'
            };
        }

        const objects = this.getAllRoomObjects(roomId);
        const obj = objects.find(o => o.id === objectId);

        if (!obj) {
            return {
                success: false,
                message: '这里没有那个物体。'
            };
        }

        if (!obj.interactable) {
            return {
                success: false,
                message: '你无法与这个物体交互。'
            };
        }

        if (obj.actions && !obj.actions.includes(action)) {
            return {
                success: false,
                message: `你无法对${obj.name}执行这个操作。`
            };
        }

        // 标记为已交互
        stateMachine.markObjectInteracted(roomId, objectId, action);

        // 推进时间
        timeSystem.advanceTime(3);

        // 检查是否触发事件
        const event = this.findTriggeringEvent(roomId, objectId, action);
        if (event) {
            return this.executeEvent(event);
        }

        // 默认交互结果
        return this.getDefaultInteractionResult(obj, action);
    }

    // 查找触发的事件
    findTriggeringEvent(roomId, objectId, action) {
        const events = GameData.events;
        
        for (const eventId in events) {
            const event = events[eventId];
            
            // 检查事件是否已经触发过（一次性事件）
            if (event.oneTime && stateMachine.isEventTriggered(eventId)) {
                continue;
            }

            // 检查触发条件
            if (event.trigger.type === 'interact') {
                if (event.trigger.roomId === roomId &&
                    event.trigger.objectId === objectId &&
                    event.trigger.action === action) {
                    
                    // 检查额外条件
                    if (stateMachine.checkConditions(event.conditions)) {
                        return event;
                    }
                }
            }
        }
        
        return null;
    }

    // 执行事件
    executeEvent(event) {
        const outcomes = event.outcomes;
        const messages = [];

        // 添加物品
        if (outcomes.addItem) {
            const itemId = outcomes.addItem;
            if (stateMachine.addItem(itemId)) {
                messages.push(`你获得了: ${GameData.items[itemId].name}`);
            }
        }

        // 添加证据
        if (outcomes.addEvidence) {
            const evidenceId = outcomes.addEvidence;
            if (stateMachine.discoverEvidence(evidenceId)) {
                const evidence = GameData.evidences[evidenceId];
                messages.push(`你发现了证据: ${evidence.name}`);
                
                // 同时如果是物品形式的证据，也添加到背包
                if (evidenceId.startsWith('evidence_')) {
                    const itemId = evidenceId.replace('evidence_', '');
                    if (GameData.items[itemId]) {
                        stateMachine.addItem(itemId);
                    }
                }
            }
        }

        // 解锁房间
        if (outcomes.unlockRoom) {
            stateMachine.unlockRoom(outcomes.unlockRoom);
            const room = this.getRoom(outcomes.unlockRoom);
            if (room) {
                messages.push(`${room.name}现在可以进入了。`);
            }
        }

        // 推进时间
        if (outcomes.timeCost) {
            timeSystem.advanceTime(outcomes.timeCost);
        }

        // 触发事件记录
        stateMachine.triggerEvent(event.id);

        // 构建返回消息
        let finalMessage = outcomes.message || '';
        if (messages.length > 0) {
            finalMessage += '\n\n' + messages.join('\n');
        }

        return {
            success: true,
            eventTriggered: event.id,
            message: finalMessage,
            outcomes: outcomes
        };
    }

    // 获取默认交互结果
    getDefaultInteractionResult(obj, action) {
        switch (action) {
            case 'examine':
                return {
                    success: true,
                    message: obj.description || `你仔细观察了${obj.name}。`
                };
            
            case 'search':
                return {
                    success: true,
                    message: `你仔细搜索了${obj.name}，但没有发现什么特别的东西。`
                };
            
            case 'read':
                return {
                    success: true,
                    message: `上面写着：${obj.description || '没有文字。'}`
                };
            
            case 'try_open':
                return {
                    success: false,
                    message: `${obj.name}似乎打不开，或者被锁住了。`
                };
            
            case 'try_unlock':
                return {
                    success: false,
                    message: `你需要找到正确的钥匙或密码。`
                };
            
            case 'interact':
                return {
                    success: true,
                    message: `你与${obj.name}交互了。`
                };
            
            default:
                return {
                    success: true,
                    message: `你对${obj.name}做了些什么。`
                };
        }
    }

    // 发现隐藏物体
    discoverObject(roomId, objectId) {
        return stateMachine.discoverObject(roomId, objectId);
    }

    // 获取房间内的NPC
    getNPCsInRoom(roomId) {
        const state = stateMachine.getState();
        const npcs = [];

        for (const npcId in state.npcs.currentLocations) {
            if (state.npcs.currentLocations[npcId] === roomId) {
                // 检查NPC是否在当前时间段可用
                const npc = GameData.npcs[npcId];
                if (timeSystem.isInAvailableTime(npc.availableAtTimes)) {
                    npcs.push(npc);
                }
            }
        }

        return npcs;
    }

    // 检查物体是否已交互过
    hasObjectBeenInteracted(roomId, objectId, action = null) {
        return stateMachine.hasObjectBeenInteracted(roomId, objectId, action);
    }
}

// 创建全局房间系统实例
const roomSystem = new RoomSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.roomSystem = roomSystem;
    window.RoomSystem = RoomSystem;
}