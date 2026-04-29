// 结局系统 - 管理结局条件和触发

class EndingSystem {
    constructor() {
        this.endings = GameData.endings;
    }

    // 获取所有结局
    getAllEndings() {
        return this.endings;
    }

    // 获取结局数据
    getEnding(endingId) {
        return this.endings[endingId] || null;
    }

    // 检查结局条件
    checkEndingConditions(endingId) {
        const ending = this.getEnding(endingId);
        if (!ending) {
            return {
                conditionsMet: false,
                message: '结局不存在。'
            };
        }

        const requirements = ending.requirements;
        const results = {
            conditionsMet: true,
            conditions: [],
            failedConditions: []
        };

        // 检查证据条件
        if (requirements.evidences) {
            for (const evidenceId of requirements.evidences) {
                const status = evidenceSystem.getEvidenceStatus(evidenceId);
                const isMet = status === 'verified' || status === 'unverified';
                
                results.conditions.push({
                    type: 'evidence',
                    id: evidenceId,
                    name: evidenceSystem.getEvidence(evidenceId)?.name || evidenceId,
                    met: isMet
                });

                if (!isMet) {
                    results.conditionsMet = false;
                    results.failedConditions.push({
                        type: 'evidence',
                        id: evidenceId,
                        reason: '需要发现并验证此证据'
                    });
                }
            }
        }

        // 检查NPC关系条件
        if (requirements.npcRelationships) {
            for (const npcId in requirements.npcRelationships) {
                const requiredRelationship = requirements.npcRelationships[npcId];
                const currentRelationship = npcSystem.getNPCRelationship(npcId);
                
                // 关系层级：hostile < distrusting < neutral < friendly < trusting
                const relationshipHierarchy = ['hostile', 'distrusting', 'neutral', 'friendly', 'trusting'];
                const currentIndex = relationshipHierarchy.indexOf(currentRelationship);
                const requiredIndex = relationshipHierarchy.indexOf(requiredRelationship);
                
                const isMet = currentIndex >= requiredIndex;

                const npc = npcSystem.getNPC(npcId);
                results.conditions.push({
                    type: 'relationship',
                    npcId: npcId,
                    npcName: npc?.name || npcId,
                    required: requiredRelationship,
                    current: currentRelationship,
                    met: isMet
                });

                if (!isMet) {
                    results.conditionsMet = false;
                    results.failedConditions.push({
                        type: 'relationship',
                        npcId: npcId,
                        reason: `需要与${npc?.name || npcId}建立${requiredRelationship}关系`
                    });
                }
            }
        }

        // 检查循环次数条件
        if (requirements.cycleCount) {
            const state = stateMachine.getState();
            const currentCycle = state.time.cycleCount;
            const minCycle = requirements.cycleCount.min || 0;
            const maxCycle = requirements.cycleCount.max;
            
            const isMet = currentCycle >= minCycle && 
                          (maxCycle === undefined || currentCycle <= maxCycle);

            results.conditions.push({
                type: 'cycle_count',
                current: currentCycle,
                min: minCycle,
                max: maxCycle,
                met: isMet
            });

            if (!isMet) {
                results.conditionsMet = false;
                let reason = '';
                if (currentCycle < minCycle) {
                    reason = `需要至少经历 ${minCycle} 次循环`;
                } else if (maxCycle !== undefined && currentCycle > maxCycle) {
                    reason = `需要在 ${maxCycle} 次循环内完成`;
                }
                results.failedConditions.push({
                    type: 'cycle_count',
                    reason: reason
                });
            }
        }

        // 检查选择条件
        if (requirements.choices) {
            for (const choiceId of requirements.choices) {
                const isMet = stateMachine.hasMadeChoice(choiceId);

                results.conditions.push({
                    type: 'choice',
                    choiceId: choiceId,
                    met: isMet
                });

                if (!isMet) {
                    results.conditionsMet = false;
                    results.failedConditions.push({
                        type: 'choice',
                        choiceId: choiceId,
                        reason: '需要做出特定选择'
                    });
                }
            }
        }

        // 检查忽略的证据条件（用于坏结局）
        if (requirements.ignoredEvidences) {
            for (const evidenceId of requirements.ignoredEvidences) {
                const isVerified = evidenceSystem.getEvidenceStatus(evidenceId) === 'verified';
                // 对于忽略条件，需要证据被发现但未被验证
                const isDiscovered = evidenceSystem.getEvidenceStatus(evidenceId) !== 'undiscovered';
                const isIgnored = isDiscovered && !isVerified;

                results.conditions.push({
                    type: 'ignored_evidence',
                    id: evidenceId,
                    name: evidenceSystem.getEvidence(evidenceId)?.name || evidenceId,
                    met: isIgnored
                });

                if (!isIgnored) {
                    // 对于坏结局，这个条件需要被满足（即忽略证据）
                    results.conditionsMet = false;
                    results.failedConditions.push({
                        type: 'ignored_evidence',
                        id: evidenceId,
                        reason: '这个结局需要忽略某些证据'
                    });
                }
            }
        }

        return results;
    }

    // 检查所有可能的结局
    checkAllEndings() {
        const possibleEndings = [];

        for (const endingId in this.endings) {
            const result = this.checkEndingConditions(endingId);
            if (result.conditionsMet) {
                possibleEndings.push({
                    id: endingId,
                    ...this.getEnding(endingId),
                    conditions: result
                });
            }
        }

        // 按优先级排序（好结局优先）
        const typePriority = {
            'good': 4,
            'neutral': 3,
            'bad': 2,
            'secret': 1
        };

        possibleEndings.sort((a, b) => {
            return (typePriority[b.type] || 0) - (typePriority[a.type] || 0);
        });

        return possibleEndings;
    }

    // 获取最可能的结局
    getMostLikelyEnding() {
        const possibleEndings = this.checkAllEndings();
        return possibleEndings.length > 0 ? possibleEndings[0] : null;
    }

    // 触发结局
    triggerEnding(endingId) {
        const ending = this.getEnding(endingId);
        if (!ending) {
            return {
                success: false,
                message: '结局不存在。'
            };
        }

        // 检查条件
        const conditions = this.checkEndingConditions(endingId);
        if (!conditions.conditionsMet) {
            return {
                success: false,
                conditions: conditions,
                message: '结局条件未满足。'
            };
        }

        // 触发结局
        stateMachine.triggerEnding(endingId);

        return {
            success: true,
            endingId: endingId,
            ending: ending,
            message: `结局触发：${ending.name}`
        };
    }

    // 获取已解锁的结局
    getUnlockedEndings() {
        const state = stateMachine.getState();
        const unlockedIds = state.endings.unlocked;

        return unlockedIds.map(endingId => ({
            id: endingId,
            ...this.getEnding(endingId)
        }));
    }

    // 获取结局类型名称
    getEndingTypeName(type) {
        const typeNames = {
            'good': '好结局',
            'neutral': '普通结局',
            'bad': '坏结局',
            'secret': '隐藏结局'
        };
        return typeNames[type] || '未知类型';
    }

    // 生成结局提示
    generateEndingHints() {
        const hints = [];
        const state = stateMachine.getState();

        // 检查每个结局的条件进度
        for (const endingId in this.endings) {
            const ending = this.getEnding(endingId);
            const result = this.checkEndingConditions(endingId);
            
            if (result.conditionsMet) {
                hints.push({
                    type: 'success',
                    endingId: endingId,
                    endingName: ending.name,
                    endingType: this.getEndingTypeName(ending.type),
                    message: `"${ending.name}"的条件已全部满足！`
                });
            } else {
                // 计算进度
                const totalConditions = result.conditions.length;
                const metConditions = result.conditions.filter(c => c.met).length;
                
                if (totalConditions > 0 && metConditions > 0) {
                    const progress = Math.round((metConditions / totalConditions) * 100);
                    hints.push({
                        type: 'progress',
                        endingId: endingId,
                        endingName: ending.name,
                        endingType: this.getEndingTypeName(ending.type),
                        progress: progress,
                        metConditions: metConditions,
                        totalConditions: totalConditions,
                        message: `"${ending.name}"进度：${progress}% (${metConditions}/${totalConditions}条件)`
                    });
                }
            }
        }

        return hints;
    }

    // 获取当前结局进度
    getEndingProgress() {
        const progress = {
            totalEndings: Object.keys(this.endings).length,
            unlockedEndings: this.getUnlockedEndings().length,
            possibleEndings: this.checkAllEndings().length,
            hints: this.generateEndingHints()
        };

        return progress;
    }

    // 检查是否触发了结局
    isEndingTriggered() {
        const state = stateMachine.getState();
        return state.endings.endingTriggered;
    }

    // 获取当前触发的结局
    getCurrentEnding() {
        const state = stateMachine.getState();
        if (state.endings.currentEnding) {
            return this.getEnding(state.endings.currentEnding);
        }
        return null;
    }

    // 格式化结局叙述
    formatEndingNarrative(ending) {
        if (!ending || !ending.narrative) {
            return '';
        }

        // 可以在这里添加变量替换，比如玩家的选择等
        let narrative = ending.narrative.trim();
        
        // 替换循环次数
        const state = stateMachine.getState();
        narrative = narrative.replace(/\{cycle\}/g, state.time.cycleCount);
        
        // 替换已验证的证据数量
        const verifiedCount = evidenceSystem.getVerifiedEvidences().length;
        narrative = narrative.replace(/\{verified_evidence_count\}/g, verifiedCount);

        return narrative;
    }
}

// 创建全局结局系统实例
const endingSystem = new EndingSystem();

// 浏览器环境挂载到window
if (typeof window !== 'undefined') {
    window.endingSystem = endingSystem;
    window.EndingSystem = EndingSystem;
}