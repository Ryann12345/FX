// 审问系统 - 管理审问流程和逻辑

class InterrogateSystem {
    constructor() {
        this.currentInterrogation = null;
    }

    // 开始审问
    startInterrogation(npcId) {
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
                message: `${npc.name}不在这里，无法进行审问。`
            };
        }

        // 获取审问选项
        const options = npcSystem.getInterrogateOptions(npcId);

        this.currentInterrogation = {
            npcId: npcId,
            npc: npc,
            options: options,
            history: [],
            startTime: Date.now()
        };

        // 推进时间
        timeSystem.advanceTime(5);

        return {
            success: true,
            npcId: npcId,
            npcName: npc.name,
            options: options,
            message: `你开始对${npc.name}进行审问。\n\n"你最好说实话。"你冷冷地说。`
        };
    }

    // 选择审问问题
    selectQuestion(optionId) {
        if (!this.currentInterrogation) {
            return {
                success: false,
                message: '没有正在进行的审问。'
            };
        }

        const result = npcSystem.executeInterrogate(
            this.currentInterrogation.npcId,
            optionId
        );

        if (result.success) {
            this.currentInterrogation.history.push({
                optionId: optionId,
                result: result,
                timestamp: Date.now()
            });

            // 更新选项列表
            this.currentInterrogation.options = npcSystem.getInterrogateOptions(
                this.currentInterrogation.npcId
            );
        }

        return result;
    }

    // 结束审问
    endInterrogation() {
        if (this.currentInterrogation) {
            this.currentInterrogation.endTime = Date.now();
            this.currentInterrogation = null;
        }

        return {
            success: true,
            message: '你结束了审问。'
        };
    }

    // 获取当前审问
    getCurrentInterrogation() {
        return this.currentInterrogation;
    }

    // 检查是否正在审问
    isInInterrogation() {
        return this.currentInterrogation !== null;
    }

    // 增加压力
    applyPressure() {
        if (!this.currentInterrogation) {
            return {
                success: false,
                message: '没有正在进行的审问。'
            };
        }

        const npcId = this.currentInterrogation.npcId;
        const npc = this.currentInterrogation.npc;

        // 增加压力值
        const newPressure = stateMachine.increasePressure(npcId, 1);

        // 推进时间
        timeSystem.advanceTime(3);

        // 根据压力生成反应
        let reaction = '';
        if (newPressure >= 3) {
            reaction = `"够了！"${npc.name}喊道，"你到底想知道什么？"`;
            
            // 高压可能导致关系恶化
            const currentRelationship = npcSystem.getNPCRelationship(npcId);
            if (currentRelationship !== 'hostile') {
                npcSystem.updateNPCRelationship(npcId, 'hostile');
            }
        } else if (newPressure >= 2) {
            reaction = `${npc.name}的脸色变得很难看。"你这样逼我是没用的..."`;
        } else {
            reaction = `"你在说什么？"${npc.name}不安地挪动着身体。`;
        }

        return {
            success: true,
            npcId: npcId,
            npcName: npc.name,
            pressureLevel: newPressure,
            reaction: reaction,
            message: `你加强了对${npc.name}的逼问压力。\n\n${reaction}`
        };
    }

    // 展示证据进行质问
    confrontWithEvidence(evidenceId) {
        if (!this.currentInterrogation) {
            return {
                success: false,
                message: '没有正在进行的审问。'
            };
        }

        const npcId = this.currentInterrogation.npcId;
        const npc = this.currentInterrogation.npc;
        const evidence = evidenceSystem.getEvidence(evidenceId);

        if (!evidence) {
            return {
                success: false,
                message: '证据不存在。'
            };
        }

        // 检查证据是否已发现
        const status = evidenceSystem.getEvidenceStatus(evidenceId);
        if (status === 'undiscovered') {
            return {
                success: false,
                message: '你还没有发现这个证据。'
            };
        }

        // 推进时间
        timeSystem.advanceTime(5);

        // 检查证据是否与NPC相关
        const isRelated = dialogueSystem.isEvidenceRelatedToNPC(evidenceId, npcId);
        
        let reaction = '';
        let success = false;

        if (isRelated) {
            // 相关证据 - NPC会有反应
            const relationship = npcSystem.getNPCRelationship(npcId);
            
            if (relationship === 'trusting' || relationship === 'friendly') {
                reaction = `"好吧..."${npc.name}叹了口气，"既然你已经掌握了证据，我也没什么好隐瞒的了。"`;
                success = true;
                
                // 增加压力
                stateMachine.increasePressure(npcId, 2);
                
                // 可能解锁新的审问选项或验证证据
                evidenceSystem.verifyEvidence(evidenceId);
            } else {
                reaction = `"这...这和我有什么关系？"${npc.name}的声音有些颤抖，但仍在否认。`;
                
                // 增加压力
                stateMachine.increasePressure(npcId, 1);
            }
        } else {
            // 不相关证据
            reaction = `"${evidence.name}？我不知道你在说什么。"${npc.name}困惑地看着你。`;
        }

        return {
            success: success,
            npcId: npcId,
            npcName: npc.name,
            evidenceId: evidenceId,
            evidenceName: evidence.name,
            reaction: reaction,
            message: `你拿出${evidence.name}质问${npc.name}："你怎么解释这个？"\n\n${reaction}`
        };
    }

    // 计算审问成功率
    calculateSuccessChance(npcId) {
        const relationship = npcSystem.getNPCRelationship(npcId);
        const state = stateMachine.getState();
        const pressureLevel = state.npcs.interrogateStatus[npcId]?.pressureLevel || 0;

        let baseChance = 0.4;

        // 关系影响
        switch (relationship) {
            case 'trusting':
                baseChance += 0.4;
                break;
            case 'friendly':
                baseChance += 0.2;
                break;
            case 'neutral':
                baseChance += 0;
                break;
            case 'distrusting':
                baseChance -= 0.15;
                break;
            case 'hostile':
                baseChance -= 0.3;
                break;
        }

        // 压力影响（适度压力有帮助，过高会适得其反）
        if (pressureLevel === 1) {
            baseChance += 0.1;
        } else if (pressureLevel === 2) {
            baseChance += 0.15;
        } else if (pressureLevel >= 3) {
            baseChance -= 0.2;
        }

        // 已验证证据加成
        const verifiedCount = evidenceSystem.getVerifiedEvidences().length;
        baseChance += verifiedCount * 0.05;

        return Math.max(0.1, Math.min(0.95, baseChance));
    }

    // 获取可用的质问证据列表
    getAvailableConfrontationEvidences(npcId) {
        const discovered = evidenceSystem.getDiscoveredEvidences();
        
        return discovered.map(evidence => ({
            ...evidence,
            isRelated: dialogueSystem.isEvidenceRelatedToNPC(evidence.id, npcId),
            credibility: evidenceSystem.analyzeEvidenceCredibility(evidence.id)?.credibility || 0.5
        })).sort((a, b) => {
            // 相关证据优先
            if (a.isRelated && !b.isRelated) return -1;
            if (!a.isRelated && b.isRelated) return 1;
            // 然后按可信度排序
            return b.credibility - a.credibility;
        });
    }

    // 审问策略建议
    getInterrogationStrategy(npcId) {
        const suggestions = [];
        const relationship = npcSystem.getNPCRelationship(npcId);
        const state = stateMachine.getState();
        const pressureLevel = state.npcs.interrogateStatus[npcId]?.pressureLevel || 0;
        const successChance = this.calculateSuccessChance(npcId);

        // 成功率评估
        if (successChance >= 0.7) {
            suggestions.push({
                type: 'success',
                text: `当前成功率较高（${Math.round(successChance * 100)}%），可以尝试直接质问。`
            });
        } else if (successChance >= 0.4) {
            suggestions.push({
                type: 'info',
                text: `当前成功率中等（${Math.round(successChance * 100)}%），建议先建立信任或展示证据。`
            });
        } else {
            suggestions.push({
                type: 'warning',
                text: `当前成功率较低（${Math.round(successChance * 100)}%），建议先缓和关系或收集更多证据。`
            });
        }

        // 关系建议
        if (relationship === 'hostile') {
            suggestions.push({
                type: 'warning',
                text: '这位NPC对你充满敌意，强硬策略可能适得其反。'
            });
        } else if (relationship === 'distrusting') {
            suggestions.push({
                type: 'info',
                text: '这位NPC不太信任你，尝试先进行一些友好对话。'
            });
        }

        // 压力建议
        if (pressureLevel === 0) {
            suggestions.push({
                type: 'info',
                text: '当前压力较低，可以适当施加压力增加成功率。'
            });
        } else if (pressureLevel >= 3) {
            suggestions.push({
                type: 'warning',
                text: '压力过高！继续施压可能导致NPC关闭沟通。'
            });
        }

        // 可用证据建议
        const availableEvidences = this.getAvailableConfrontationEvidences(npcId);
        const relatedEvidences = availableEvidences.filter(e => e.isRelated);

        if (relatedEvidences.length > 0) {
            suggestions.push({
                type: 'action',
                text: `有${relatedEvidences.length}个相关证据可以用来质问。`
            });
        }

        return suggestions;
    }
}

// 创建全局审问系统实例
const interrogateSystem = new InterrogateSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.interrogateSystem = interrogateSystem;
    window.InterrogateSystem = InterrogateSystem;
}