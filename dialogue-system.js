// 对话系统 - 管理NPC对话和交互

class DialogueSystem {
    constructor() {
        this.currentDialogue = null;
        this.dialogueHistory = [];
    }

    // 开始与NPC对话
    startDialogue(npcId) {
        const npc = npcSystem.getNPC(npcId);
        if (!npc) {
            return {
                success: false,
                message: '这个NPC不存在。'
            };
        }

        // 检查NPC是否在当前房间
        if (!npcSystem.isNPCInCurrentRoom(npcId)) {
            return {
                success: false,
                message: `${npc.name}不在这里。`
            };
        }

        // 获取问候语
        const greeting = npcSystem.getDialogue(npcId, 'greeting');
        
        // 获取可用话题
        const availableTopics = npcSystem.getAvailableTopics(npcId);

        this.currentDialogue = {
            npcId: npcId,
            npc: npc,
            topics: availableTopics,
            history: []
        };

        return {
            success: true,
            npcId: npcId,
            npcName: npc.name,
            greeting: greeting,
            availableTopics: availableTopics,
            message: `${npc.name}说：\n"${greeting}"`
        };
    }

    // 选择对话话题
    selectTopic(topicId) {
        if (!this.currentDialogue) {
            return {
                success: false,
                message: '没有正在进行的对话。'
            };
        }

        const result = npcSystem.haveDialogue(this.currentDialogue.npcId, topicId);

        if (result.success) {
            this.currentDialogue.history.push({
                topicId: topicId,
                response: result.dialogue,
                timestamp: Date.now()
            });

            // 更新可用话题
            this.currentDialogue.topics = npcSystem.getAvailableTopics(this.currentDialogue.npcId);
        }

        return result;
    }

    // 结束对话
    endDialogue() {
        if (this.currentDialogue) {
            this.dialogueHistory.push({
                ...this.currentDialogue,
                endTime: Date.now()
            });
            this.currentDialogue = null;
        }

        return {
            success: true,
            message: '你结束了对话。'
        };
    }

    // 获取当前对话
    getCurrentDialogue() {
        return this.currentDialogue;
    }

    // 检查是否正在对话
    isInDialogue() {
        return this.currentDialogue !== null;
    }

    // 获取对话历史
    getDialogueHistory() {
        return this.dialogueHistory;
    }

    // 快速对话（一次性）
    quickDialogue(npcId, topicId) {
        const startResult = this.startDialogue(npcId);
        if (!startResult.success) {
            return startResult;
        }

        const topicResult = this.selectTopic(topicId);
        this.endDialogue();

        return topicResult;
    }

    // 根据上下文生成对话选项
    generateContextualOptions(npcId) {
        const npc = npcSystem.getNPC(npcId);
        if (!npc) return [];

        const state = stateMachine.getState();
        const options = [];

        // 基础问候
        options.push({
            type: 'greet',
            text: '打招呼',
            action: () => this.startDialogue(npcId)
        });

        // 审问选项
        const interrogateOptions = npcSystem.getInterrogateOptions(npcId);
        const availableInterrogate = interrogateOptions.filter(o => o.available);

        if (availableInterrogate.length > 0) {
            options.push({
                type: 'interrogate',
                text: `开始审问 (${availableInterrogate.length}个问题)`,
                action: () => {
                    // 切换到审问面板
                    return {
                        openPanel: 'interrogate',
                        targetNPC: npcId,
                        message: `你决定对${npc.name}进行审问。`
                    };
                }
            });
        }

        // 展示证据选项
        const discoveredEvidences = evidenceSystem.getDiscoveredEvidences();
        if (discoveredEvidences.length > 0) {
            options.push({
                type: 'show_evidence',
                text: '展示证据',
                subOptions: discoveredEvidences.slice(0, 5).map(e => ({
                    text: `展示: ${e.name}`,
                    action: () => this.showEvidenceToNPC(npcId, e.id)
                }))
            });
        }

        return options;
    }

    // 向NPC展示证据
    showEvidenceToNPC(npcId, evidenceId) {
        const npc = npcSystem.getNPC(npcId);
        const evidence = evidenceSystem.getEvidence(evidenceId);

        if (!npc || !evidence) {
            return {
                success: false,
                message: 'NPC或证据不存在。'
            };
        }

        // 推进时间
        timeSystem.advanceTime(5);

        // 根据NPC和证据生成不同反应
        let reaction = '';
        let relationshipChange = null;

        // 检查证据是否与NPC相关
        const isRelated = this.isEvidenceRelatedToNPC(evidenceId, npcId);

        if (isRelated) {
            // 相关证据的反应
            const currentRelationship = npcSystem.getNPCRelationship(npcId);

            if (currentRelationship === 'hostile' || currentRelationship === 'distrusting') {
                reaction = `"${evidence.name}？我不知道你在说什么。"${npc.name}冷冷地说，眼神中闪过一丝慌乱。`;
                npcSystem.updateNPCRelationship(npcId, 'hostile');
                relationshipChange = 'hostile';
            } else if (currentRelationship === 'neutral') {
                reaction = `"这个..."${npc.name}犹豫了一下，"我确实知道一些事情，但我不能说。"`;
            } else {
                // 友好或信任关系
                reaction = `"既然你已经知道了..."${npc.name}叹了口气，"好吧，我告诉你我知道的一切。"`;
                npcSystem.updateNPCRelationship(npcId, 'trusting');
                relationshipChange = 'trusting';

                // 可能解锁更多话题或证据
                stateMachine.setFlag(`evidence_shown_${evidenceId}_to_${npcId}`, true);
            }
        } else {
            // 不相关证据的反应
            reaction = `"${evidence.name}？这个和我有什么关系？"${npc.name}疑惑地看着你。`;
        }

        return {
            success: true,
            npcId: npcId,
            npcName: npc.name,
            evidenceId: evidenceId,
            evidenceName: evidence.name,
            reaction: reaction,
            relationshipChanged: relationshipChange !== null,
            newRelationship: relationshipChange,
            message: `你向${npc.name}展示了证据：${evidence.name}\n\n${reaction}`
        };
    }

    // 检查证据是否与NPC相关
    isEvidenceRelatedToNPC(evidenceId, npcId) {
        const evidence = evidenceSystem.getEvidence(evidenceId);
        if (!evidence) return false;

        // 检查证据名称或描述是否包含NPC相关信息
        const npc = npcSystem.getNPC(npcId);
        if (!npc) return false;

        // 基于NPC ID的简单关联
        if (evidenceId.includes(npcId)) {
            return true;
        }

        // 检查证据描述
        if (evidence.description) {
            const npcNames = [npc.name, npc.fullName];
            for (const name of npcNames) {
                if (evidence.description.includes(name)) {
                    return true;
                }
            }
        }

        // 检查证据来源
        if (evidence.source === npcId) {
            return true;
        }

        return false;
    }

    // 获取对话建议
    getDialogueSuggestions(npcId) {
        const suggestions = [];
        const state = stateMachine.getState();
        const relationship = npcSystem.getNPCRelationship(npcId);

        // 根据关系给出建议
        if (relationship === 'hostile') {
            suggestions.push({
                type: 'warning',
                text: '这位NPC对你充满敌意，可能需要先缓和关系。'
            });
        } else if (relationship === 'distrusting') {
            suggestions.push({
                type: 'info',
                text: '这位NPC不太信任你，尝试先进行一些友好的对话。'
            });
        } else if (relationship === 'trusting') {
            suggestions.push({
                type: 'success',
                text: '这位NPC信任你，可能会透露更多信息。'
            });
        }

        // 检查是否有未使用的审问选项
        const interrogateOptions = npcSystem.getInterrogateOptions(npcId);
        const available = interrogateOptions.filter(o => o.available);
        
        if (available.length > 0) {
            suggestions.push({
                type: 'action',
                text: `有${available.length}个审问问题可以尝试。`
            });
        }

        // 检查是否有相关证据
        const discovered = evidenceSystem.getDiscoveredEvidences();
        const related = discovered.filter(e => this.isEvidenceRelatedToNPC(e.id, npcId));
        
        if (related.length > 0) {
            suggestions.push({
                type: 'action',
                text: `有${related.length}个可能与这位NPC相关的证据。`
            });
        }

        return suggestions;
    }
}

// 创建全局对话系统实例
const dialogueSystem = new DialogueSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.dialogueSystem = dialogueSystem;
    window.DialogueSystem = DialogueSystem;
}