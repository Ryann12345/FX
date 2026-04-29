// NPC系统 - 管理NPC行为和交互

class NPCSystem {
    constructor() {
        this.npcs = GameData.npcs;
    }

    // 获取所有NPC
    getAllNPCs() {
        return this.npcs;
    }

    // 获取指定NPC
    getNPC(npcId) {
        return this.npcs[npcId] || null;
    }

    // 获取当前房间的NPC
    getCurrentRoomNPCs() {
        const state = stateMachine.getState();
        const currentRoomId = state.location.currentRoomId;
        return roomSystem.getNPCsInRoom(currentRoomId);
    }

    // 获取NPC当前位置
    getNPCLocation(npcId) {
        const state = stateMachine.getState();
        return state.npcs.currentLocations[npcId] || null;
    }

    // 移动NPC到指定房间
    moveNPC(npcId, roomId) {
        if (this.npcs[npcId] && GameData.rooms[roomId]) {
            stateMachine.updateState(`npcs.currentLocations.${npcId}`, roomId);
            return true;
        }
        return false;
    }

    // 获取NPC关系状态
    getNPCRelationship(npcId) {
        return stateMachine.getNpcRelationship(npcId);
    }

    // 更新NPC关系
    updateNPCRelationship(npcId, newRelationship) {
        return stateMachine.updateNpcRelationship(npcId, newRelationship);
    }

    // 获取NPC对话
    getDialogue(npcId, topicId) {
        const npc = this.getNPC(npcId);
        if (!npc) return null;

        if (topicId === 'greeting') {
            return npc.dialogue.greeting;
        }

        return npc.dialogue.topics[topicId] || null;
    }

    // 获取可用的对话话题
    getAvailableTopics(npcId) {
        const npc = this.getNPC(npcId);
        if (!npc) return [];

        const state = stateMachine.getState();
        const dialogueHistory = state.npcs.dialogueHistory[npcId] || [];
        const relationship = this.getNPCRelationship(npcId);
        const evidence = state.evidence.discovered;

        const availableTopics = [];
        const topics = npc.dialogue.topics;

        for (const topicId in topics) {
            // 检查话题解锁条件
            if (this.isTopicUnlocked(npcId, topicId, relationship, evidence)) {
                availableTopics.push({
                    id: topicId,
                    text: this.getTopicDisplayName(topicId),
                    discussed: dialogueHistory.includes(topicId)
                });
            }
        }

        return availableTopics;
    }

    // 检查话题是否解锁
    isTopicUnlocked(npcId, topicId, relationship, discoveredEvidence) {
        // 默认话题总是解锁
        const defaultTopics = ['about_family', 'about_medicine', 'about_law', 'about_work'];
        if (defaultTopics.includes(topicId)) {
            return true;
        }

        // 需要特定关系的话题
        const trustRequiredTopics = ['about_what_she_saw', 'secret'];
        if (trustRequiredTopics.includes(topicId)) {
            return relationship === 'friendly' || relationship === 'trusting';
        }

        // 需要特定证据的话题
        if (topicId === 'about_death') {
            return discoveredEvidence.includes('evidence_broken_watch') || 
                   discoveredEvidence.includes('evidence_drug_bottle');
        }

        if (topicId === 'about_lawyer' || topicId === 'about_doctor') {
            return true;
        }

        if (topicId === 'about_maid') {
            return true;
        }

        return true;
    }

    // 获取话题显示名称
    getTopicDisplayName(topicId) {
        const topicNames = {
            'about_family': '询问关于这个家族的事情',
            'about_medicine': '询问关于药物的事情',
            'about_law': '询问关于法律事务',
            'about_work': '询问关于工作的事情',
            'about_death': '询问关于当晚发生的事情',
            'about_lawyer': '询问关于哈珀律师',
            'about_doctor': '询问关于爱德华医生',
            'about_maid': '询问关于艾格尼丝',
            'about_what_she_saw': '询问她看到了什么',
            'secret': '逼问隐藏的秘密'
        };
        return topicNames[topicId] || topicId;
    }

    // 进行对话
    haveDialogue(npcId, topicId) {
        const npc = this.getNPC(npcId);
        if (!npc) {
            return {
                success: false,
                message: '这个NPC不存在。'
            };
        }

        const dialogue = this.getDialogue(npcId, topicId);
        if (!dialogue) {
            return {
                success: false,
                message: '没有这个话题的对话。'
            };
        }

        // 记录对话历史
        stateMachine.addDialogueHistory(npcId, topicId);

        // 推进时间
        timeSystem.advanceTime(5);

        // 检查是否触发事件
        const event = this.findDialogueEvent(npcId, topicId);
        if (event) {
            const eventResult = roomSystem.executeEvent(event);
            return {
                success: true,
                npcId: npcId,
                npcName: npc.name,
                topicId: topicId,
                dialogue: dialogue,
                eventTriggered: eventResult,
                message: `${npc.name}说：\n"${dialogue}"\n\n${eventResult.message}`
            };
        }

        // 检查对话对关系的影响
        const relationshipChange = this.calculateRelationshipChange(npcId, topicId);
        if (relationshipChange) {
            this.updateNPCRelationship(npcId, relationshipChange.newRelationship);
        }

        return {
            success: true,
            npcId: npcId,
            npcName: npc.name,
            topicId: topicId,
            dialogue: dialogue,
            relationshipChanged: relationshipChange ? true : false,
            newRelationship: relationshipChange ? relationshipChange.newRelationship : null,
            message: `${npc.name}说：\n"${dialogue}"`
        };
    }

    // 查找对话触发的事件
    findDialogueEvent(npcId, topicId) {
        const events = GameData.events;

        for (const eventId in events) {
            const event = events[eventId];

            if (event.oneTime && stateMachine.isEventTriggered(eventId)) {
                continue;
            }

            if (event.trigger.type === 'dialogue') {
                if (event.trigger.npcId === npcId && event.trigger.topic === topicId) {
                    if (stateMachine.checkConditions(event.conditions)) {
                        return event;
                    }
                }
            }
        }

        return null;
    }

    // 计算对话对关系的影响
    calculateRelationshipChange(npcId, topicId) {
        const currentRelationship = this.getNPCRelationship(npcId);
        const relationshipHierarchy = ['hostile', 'distrusting', 'neutral', 'friendly', 'trusting'];
        const currentIndex = relationshipHierarchy.indexOf(currentRelationship);

        // 某些话题会影响关系
        const positiveTopics = ['about_family', 'about_work'];
        const negativeTopics = ['secret'];

        if (positiveTopics.includes(topicId) && currentIndex < relationshipHierarchy.length - 1) {
            // 首次讨论正面话题提升关系
            if (!stateMachine.hasDialogued(npcId, topicId)) {
                return {
                    newRelationship: relationshipHierarchy[currentIndex + 1]
                };
            }
        }

        if (negativeTopics.includes(topicId) && currentIndex > 0) {
            // 逼问可能降低关系
            return {
                newRelationship: relationshipHierarchy[currentIndex - 1]
            };
        }

        return null;
    }

    // 获取NPC审问选项
    getInterrogateOptions(npcId) {
        const npc = this.getNPC(npcId);
        if (!npc) return [];

        const options = npc.interrogateOptions || [];
        const availableOptions = [];

        for (const option of options) {
            // 检查选项是否已使用
            const alreadyUsed = stateMachine.isInterrogateOptionUsed(npcId, option.id);
            
            // 检查需求条件
            let requirementMet = true;
            if (option.requirement) {
                requirementMet = stateMachine.checkCondition({
                    type: 'evidence',
                    evidenceId: option.requirement
                });
            }

            availableOptions.push({
                ...option,
                available: !alreadyUsed && requirementMet,
                alreadyUsed: alreadyUsed,
                requirementMet: requirementMet
            });
        }

        return availableOptions;
    }

    // 执行审问
    executeInterrogate(npcId, optionId) {
        const npc = this.getNPC(npcId);
        if (!npc) {
            return {
                success: false,
                message: '这个NPC不存在。'
            };
        }

        const options = this.getInterrogateOptions(npcId);
        const option = options.find(o => o.id === optionId);

        if (!option) {
            return {
                success: false,
                message: '没有这个审问选项。'
            };
        }

        if (option.alreadyUsed) {
            return {
                success: false,
                message: '你已经问过这个问题了。'
            };
        }

        if (!option.requirementMet) {
            return {
                success: false,
                message: '你需要先找到相关证据才能问这个问题。'
            };
        }

        // 标记为已使用
        stateMachine.markInterrogateOptionUsed(npcId, optionId);

        // 推进时间
        timeSystem.advanceTime(option.timeCost || 15);

        // 检查审问成功率（基于关系和压力）
        const relationship = this.getNPCRelationship(npcId);
        const state = stateMachine.getState();
        const pressureLevel = state.npcs.interrogateStatus[npcId]?.pressureLevel || 0;

        // 计算成功率
        let successChance = 0.5;

        // 关系影响
        if (relationship === 'trusting') successChance += 0.3;
        else if (relationship === 'friendly') successChance += 0.15;
        else if (relationship === 'distrusting') successChance -= 0.15;
        else if (relationship === 'hostile') successChance -= 0.3;

        // 压力影响
        successChance += pressureLevel * 0.1;

        // 有成功证据的加成
        if (option.successEvidence) {
            successChance += 0.2;
        }

        // 随机判定
        const success = Math.random() < successChance;

        // 获取响应
        const response = success ? option.responses.success : option.responses.failure;

        // 如果成功，添加证据
        if (success && option.successEvidence) {
            stateMachine.discoverEvidence(option.successEvidence);
            stateMachine.verifyEvidence(option.successEvidence);
        }

        // 增加压力值（下次更容易成功）
        stateMachine.increasePressure(npcId, 1);

        // 更新关系（审问可能使关系恶化）
        if (success) {
            // 成功审问但可能破坏关系
            const currentRelationship = this.getNPCRelationship(npcId);
            const relationshipHierarchy = ['hostile', 'distrusting', 'neutral', 'friendly', 'trusting'];
            const currentIndex = relationshipHierarchy.indexOf(currentRelationship);
            
            if (currentIndex > 1) {
                // 从friendly/trusting降到neutral
                this.updateNPCRelationship(npcId, 'neutral');
            }
        }

        return {
            success: success,
            npcId: npcId,
            npcName: npc.name,
            optionId: optionId,
            optionText: option.text,
            response: response,
            evidenceAdded: success ? option.successEvidence : null,
            message: `你质问${npc.name}："${option.text}"\n\n${npc.name}回答：\n"${response}"${success && option.successEvidence ? '\n\n你获得了关键证据！' : ''}`
        };
    }

    // 检查NPC是否在当前房间
    isNPCInCurrentRoom(npcId) {
        const currentRoomNPCs = this.getCurrentRoomNPCs();
        return currentRoomNPCs.some(npc => npc.id === npcId);
    }

    // 获取NPC的动机描述
    getNPCMotives(npcId) {
        const npc = this.getNPC(npcId);
        return npc ? npc.motives : [];
    }

    // 获取NPC的关系描述
    getNPCRelationships(npcId) {
        const npc = this.getNPC(npcId);
        return npc ? npc.relationships : {};
    }
}

// 创建全局NPC系统实例
const npcSystem = new NPCSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.npcSystem = npcSystem;
    window.NPCSystem = NPCSystem;
}