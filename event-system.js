// 事件系统 - 管理游戏事件触发和处理

class EventSystem {
    constructor() {
        this.events = GameData.events;
        this.activeEvent = null;
    }

    // 获取所有事件
    getAllEvents() {
        return this.events;
    }

    // 获取事件数据
    getEvent(eventId) {
        return this.events[eventId] || null;
    }

    // 检查事件是否已触发
    isEventTriggered(eventId) {
        return stateMachine.isEventTriggered(eventId);
    }

    // 触发事件
    triggerEvent(eventId) {
        const event = this.getEvent(eventId);
        if (!event) {
            return {
                success: false,
                message: '事件不存在。'
            };
        }

        // 检查是否是一次性事件且已触发
        if (event.oneTime && this.isEventTriggered(eventId)) {
            return {
                success: false,
                message: '这个事件已经触发过了。'
            };
        }

        // 检查事件条件
        if (event.conditions && !stateMachine.checkConditions(event.conditions)) {
            return {
                success: false,
                message: '事件条件不满足。'
            };
        }

        // 执行事件
        this.activeEvent = eventId;
        const result = this.executeEvent(event);

        // 标记事件已触发
        stateMachine.triggerEvent(eventId);

        this.activeEvent = null;
        return result;
    }

    // 执行事件
    executeEvent(event) {
        const outcomes = event.outcomes;
        const messages = [];
        const results = {};

        // 添加物品
        if (outcomes.addItem) {
            const itemId = outcomes.addItem;
            const result = inventorySystem.addItem(itemId);
            if (result.success) {
                messages.push(`你获得了：${GameData.items[itemId].name}`);
                results.addedItems = results.addedItems || [];
                results.addedItems.push(itemId);
            }
        }

        // 添加多个物品
        if (outcomes.addItems && Array.isArray(outcomes.addItems)) {
            outcomes.addItems.forEach(itemId => {
                const result = inventorySystem.addItem(itemId);
                if (result.success) {
                    messages.push(`你获得了：${GameData.items[itemId].name}`);
                    results.addedItems = results.addedItems || [];
                    results.addedItems.push(itemId);
                }
            });
        }

        // 添加证据
        if (outcomes.addEvidence) {
            const evidenceId = outcomes.addEvidence;
            const result = evidenceSystem.discoverEvidence(evidenceId);
            if (result.success) {
                messages.push(`你发现了证据：${GameData.evidences[evidenceId].name}`);
                results.addedEvidences = results.addedEvidences || [];
                results.addedEvidences.push(evidenceId);

                // 自动发现相关线索墙节点
                clueWallSystem.autoDiscoverNodesFromEvidence(evidenceId);
            }
        }

        // 添加多个证据
        if (outcomes.addEvidences && Array.isArray(outcomes.addEvidences)) {
            outcomes.addEvidences.forEach(evidenceId => {
                const result = evidenceSystem.discoverEvidence(evidenceId);
                if (result.success) {
                    messages.push(`你发现了证据：${GameData.evidences[evidenceId].name}`);
                    results.addedEvidences = results.addedEvidences || [];
                    results.addedEvidences.push(evidenceId);
                }
            });
        }

        // 解锁房间
        if (outcomes.unlockRoom) {
            const roomId = outcomes.unlockRoom;
            if (stateMachine.unlockRoom(roomId)) {
                const room = roomSystem.getRoom(roomId);
                if (room) {
                    messages.push(`${room.name}现在可以进入了。`);
                    results.unlockedRooms = results.unlockedRooms || [];
                    results.unlockedRooms.push(roomId);
                }
            }
        }

        // 解锁多个房间
        if (outcomes.unlockRooms && Array.isArray(outcomes.unlockRooms)) {
            outcomes.unlockRooms.forEach(roomId => {
                if (stateMachine.unlockRoom(roomId)) {
                    const room = roomSystem.getRoom(roomId);
                    if (room) {
                        messages.push(`${room.name}现在可以进入了。`);
                        results.unlockedRooms = results.unlockedRooms || [];
                        results.unlockedRooms.push(roomId);
                    }
                }
            });
        }

        // 设置标志
        if (outcomes.setFlag) {
            stateMachine.setFlag(outcomes.setFlag.name, outcomes.setFlag.value);
            results.flagSet = outcomes.setFlag;
        }

        // 推进时间
        if (outcomes.timeCost) {
            timeSystem.advanceTime(outcomes.timeCost);
            results.timeAdvanced = outcomes.timeCost;
        }

        // 触发结局
        if (outcomes.triggerEnding) {
            const endingId = outcomes.triggerEnding;
            stateMachine.triggerEnding(endingId);
            results.endingTriggered = endingId;
            messages.push(`结局触发：${GameData.endings[endingId]?.name || endingId}`);
        }

        // 重置循环
        if (outcomes.resetLoop) {
            const newCycle = stateMachine.resetLoop();
            results.loopReset = newCycle;
            messages.push(`循环重置。这是第 ${newCycle} 次循环。`);
        }

        // 推进时间（默认）
        if (outcomes.advanceTime && !outcomes.timeCost) {
            timeSystem.advanceTime(5);
        }

        // 构建返回消息
        let finalMessage = outcomes.message || '';
        if (messages.length > 0) {
            if (finalMessage) {
                finalMessage += '\n\n';
            }
            finalMessage += messages.join('\n');
        }

        return {
            success: true,
            eventId: event.id,
            eventName: event.name,
            results: results,
            message: finalMessage
        };
    }

    // 检查交互触发的事件
    checkInteractionEvent(roomId, objectId, action) {
        for (const eventId in this.events) {
            const event = this.events[eventId];
            
            // 检查是否是交互类型的事件
            if (event.trigger.type !== 'interact') {
                continue;
            }

            // 检查是否已触发（一次性事件）
            if (event.oneTime && this.isEventTriggered(eventId)) {
                continue;
            }

            // 检查触发条件
            if (event.trigger.roomId === roomId &&
                event.trigger.objectId === objectId &&
                event.trigger.action === action) {
                
                // 检查额外条件
                if (stateMachine.checkConditions(event.conditions)) {
                    return event;
                }
            }
        }

        return null;
    }

    // 检查对话触发的事件
    checkDialogueEvent(npcId, topicId) {
        for (const eventId in this.events) {
            const event = this.events[eventId];
            
            if (event.trigger.type !== 'dialogue') {
                continue;
            }

            if (event.oneTime && this.isEventTriggered(eventId)) {
                continue;
            }

            if (event.trigger.npcId === npcId && event.trigger.topic === topicId) {
                if (stateMachine.checkConditions(event.conditions)) {
                    return event;
                }
            }
        }

        return null;
    }

    // 检查时间触发的事件
    checkTimeEvent(hour, minute) {
        const triggeredEvents = [];

        for (const eventId in this.events) {
            const event = this.events[eventId];
            
            if (event.trigger.type !== 'time_reached') {
                continue;
            }

            if (event.oneTime && this.isEventTriggered(eventId)) {
                continue;
            }

            // 检查时间
            if (event.trigger.hour === hour && event.trigger.minute === minute) {
                if (stateMachine.checkConditions(event.conditions)) {
                    triggeredEvents.push(event);
                }
            }
        }

        return triggeredEvents;
    }

    // 检查任意行动触发的事件
    checkAnyActionEvent() {
        const triggeredEvents = [];

        for (const eventId in this.events) {
            const event = this.events[eventId];
            
            if (event.trigger.type !== 'any_action') {
                continue;
            }

            if (event.oneTime && this.isEventTriggered(eventId)) {
                continue;
            }

            if (stateMachine.checkConditions(event.conditions)) {
                triggeredEvents.push(event);
            }
        }

        return triggeredEvents;
    }

    // 处理交互
    handleInteraction(roomId, objectId, action) {
        // 检查是否触发事件
        const event = this.checkInteractionEvent(roomId, objectId, action);
        
        if (event) {
            return this.triggerEvent(event.id);
        }

        // 没有事件，执行默认交互
        return roomSystem.interactWithObject(roomId, objectId, action);
    }

    // 处理对话
    handleDialogue(npcId, topicId) {
        // 检查是否触发事件
        const event = this.checkDialogueEvent(npcId, topicId);
        
        if (event) {
            return this.triggerEvent(event.id);
        }

        // 没有事件，执行默认对话
        return npcSystem.haveDialogue(npcId, topicId);
    }

    // 处理时间变化
    handleTimeChange(hour, minute) {
        const events = this.checkTimeEvent(hour, minute);
        const results = [];

        for (const event of events) {
            const result = this.triggerEvent(event.id);
            results.push(result);
        }

        return results;
    }

    // 获取当前活动事件
    getActiveEvent() {
        return this.activeEvent;
    }

    // 获取已触发的事件列表
    getTriggeredEvents() {
        const state = stateMachine.getState();
        return state.events.triggered.map(eventId => ({
            id: eventId,
            ...this.getEvent(eventId)
        }));
    }

    // 验证事件条件
    validateEventConditions(eventId) {
        const event = this.getEvent(eventId);
        if (!event) {
            return { valid: false, message: '事件不存在。' };
        }

        if (!event.conditions || event.conditions.length === 0) {
            return { valid: true, message: '事件无条件限制。' };
        }

        const failedConditions = [];
        const passedConditions = [];

        for (const condition of event.conditions) {
            const isMet = stateMachine.checkCondition(condition);
            if (isMet) {
                passedConditions.push(condition);
            } else {
                failedConditions.push(condition);
            }
        }

        return {
            valid: failedConditions.length === 0,
            passedCount: passedConditions.length,
            failedCount: failedConditions.length,
            failedConditions: failedConditions,
            message: failedConditions.length === 0 
                ? '所有条件已满足。' 
                : `有 ${failedConditions.length} 个条件未满足。`
        };
    }
}

// 创建全局事件系统实例
const eventSystem = new EventSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.eventSystem = eventSystem;
    window.EventSystem = EventSystem;
}